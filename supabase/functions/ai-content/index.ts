import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { type, prompt } = await req.json();
    if (!prompt?.trim()) {
      return new Response(JSON.stringify({ error: "Prompt is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let systemPrompt = "You are a helpful AI assistant for content creators.";
    
    if (type === "ideas") {
      systemPrompt = `You are a creative video content strategist. Generate exactly 5 unique video ideas. 
Return ONLY a valid JSON array with objects containing "title" (string), "description" (1-2 sentences string), and "tags" (array of 3-4 strings). 
No markdown, no code blocks, just the JSON array.`;
    } else if (type === "optimization") {
      systemPrompt = `You are a video SEO and optimization expert. Provide actionable suggestions in these sections:
1. **SEO Improvements** - Title, tags, description tips
2. **Best Upload Times** - When to publish for maximum reach
3. **Thumbnail Tips** - How to improve click-through rate
4. **Engagement Strategies** - How to boost comments, likes, shares
5. **Performance Recommendations** - Overall channel growth tips
Keep it concise and actionable with bullet points.`;
    } else if (type === "translate") {
      systemPrompt = `You are a professional subtitle translator. Translate the given subtitle text accurately while maintaining timing context and natural language flow. Return only the translated text.`;
    } else if (type === "sentiment") {
      systemPrompt = `You are a sentiment analysis expert for video content creators. Analyze video comments and provide sentiment breakdowns. Return ONLY valid JSON (no markdown, no code blocks) with this structure:
{"sentiments": [{"videoTitle": "...", "videoId": "...", "positive": 70, "neutral": 20, "negative": 10, "totalComments": 5}], "insights": ["insight1", "insight2", "insight3", "insight4", "insight5"]}
Percentages must add up to 100 for each video. Provide 5 specific, actionable insights based on the sentiment patterns.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
        temperature: type === "ideas" ? 0.8 : 0.4,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service temporarily unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await response.json();
    const content = aiData.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ result: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-content error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
