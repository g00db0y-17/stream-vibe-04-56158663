import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { video_id } = await req.json();
    if (!video_id) throw new Error("video_id is required");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    
    if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get video info
    const { data: video, error: vErr } = await supabase
      .from("videos")
      .select("id, title, description, duration, category")
      .eq("id", video_id)
      .single();

    if (vErr || !video) throw new Error("Video not found");

    // Parse duration to seconds
    const durationParts = (video.duration || "10:00").split(":").map(Number);
    const totalSeconds = durationParts.length === 3 
      ? durationParts[0] * 3600 + durationParts[1] * 60 + durationParts[2]
      : durationParts[0] * 60 + (durationParts[1] || 0);

    // Use AI to generate chapters
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: "You are a video chapter generator. Generate logical chapter breakdowns for videos based on their metadata."
          },
          {
            role: "user",
            content: `Generate chapters for this video:
Title: ${video.title}
Description: ${video.description || "No description"}
Category: ${video.category || "General"}
Total Duration: ${totalSeconds} seconds

Generate 3-8 chapters that logically divide this video. Each chapter needs a title and start_time_seconds.`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "generate_chapters",
            description: "Generate video chapters with timestamps",
            parameters: {
              type: "object",
              properties: {
                chapters: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      start_time_seconds: { type: "number" }
                    },
                    required: ["title", "start_time_seconds"],
                    additionalProperties: false
                  }
                }
              },
              required: ["chapters"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_chapters" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiResult = await response.json();
    const toolCall = aiResult.choices?.[0]?.message?.tool_calls?.[0];
    
    let chapters: { title: string; start_time_seconds: number }[] = [];
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      chapters = parsed.chapters || [];
    }

    if (chapters.length === 0) {
      // Fallback: generate basic chapters
      const chapterCount = Math.min(Math.max(Math.floor(totalSeconds / 120), 3), 8);
      const interval = Math.floor(totalSeconds / chapterCount);
      chapters = Array.from({ length: chapterCount }, (_, i) => ({
        title: `Chapter ${i + 1}`,
        start_time_seconds: i * interval,
      }));
    }

    // Delete existing AI chapters for this video
    await supabase.from("video_chapters").delete().eq("video_id", video_id).eq("is_ai_generated", true);

    // Insert new chapters
    const inserts = chapters.map((ch, i) => ({
      video_id,
      title: ch.title,
      start_time_seconds: ch.start_time_seconds,
      position: i,
      is_ai_generated: true,
      is_edited: false,
    }));

    const { error: insertErr } = await supabase.from("video_chapters").insert(inserts);
    if (insertErr) throw insertErr;

    return new Response(JSON.stringify({ chapters: inserts }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-chapters error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
