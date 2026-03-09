import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type Status = "approved" | "rejected";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return new Response(JSON.stringify({ error: "Server misconfigured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const authedClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await authedClient.auth.getUser();
    const user = userData?.user;
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const paymentId = body?.paymentId as string | undefined;
    const status = body?.status as Status | undefined;

    if (!paymentId || (status !== "approved" && status !== "rejected")) {
      return new Response(JSON.stringify({ error: "paymentId and valid status are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: isAdmin, error: roleErr } = await authedClient.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });

    if (roleErr) {
      console.error("has_role rpc error:", roleErr);
      return new Response(JSON.stringify({ error: "Permission check failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const service = createClient(supabaseUrl, serviceKey);

    const { data: payment, error: payErr } = await service
      .from("payments")
      .select("*")
      .eq("id", paymentId)
      .maybeSingle();

    if (payErr) {
      console.error("payment fetch error:", payErr);
      return new Response(JSON.stringify({ error: "Failed to load payment" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!payment) {
      return new Response(JSON.stringify({ error: "Payment not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Idempotent: if already in desired status, just return.
    if (payment.status === status) {
      return new Response(JSON.stringify({ payment, alreadyProcessed: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const updates: Record<string, unknown> = {
      status,
      ...(status === "approved"
        ? { paid_at: new Date().toISOString(), received_at: new Date().toISOString() }
        : {}),
    };

    const { data: updatedPayment, error: updErr } = await service
      .from("payments")
      .update(updates)
      .eq("id", paymentId)
      .select("*")
      .single();

    if (updErr) {
      console.error("payment update error:", updErr);
      return new Response(JSON.stringify({ error: "Failed to update payment" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let enrolled = false;

    // If it's a course purchase approval, auto-enroll buyer and credit creator
    if (status === "approved" && updatedPayment?.note?.includes("Course Purchase")) {
      try {
        const note = String(updatedPayment.note || "");
        const noteParts = note.split(" | ");
        const courseIdPart = noteParts.find((p) => p.trim().startsWith("CourseID:"));
        const creatorIdPart = noteParts.find((p) => p.trim().startsWith("CreatorID:"));
        const courseId = courseIdPart?.replace("CourseID:", "").trim();
        const creatorId = creatorIdPart?.replace("CreatorID:", "").trim();

        if (courseId && updatedPayment.user_id) {
          const { error: enrollErr } = await service.from("course_enrollments").upsert(
            {
              course_id: courseId,
              user_id: updatedPayment.user_id,
            },
            { onConflict: "course_id,user_id" },
          );

          if (enrollErr) {
            console.error("enroll upsert error:", enrollErr);
          } else {
            enrolled = true;
          }
        }

        if (creatorId && courseId && updatedPayment.user_id) {
          const amount = Number(updatedPayment.amount || 0);
          const commissionRate = 20;
          const commissionAmount = amount * (commissionRate / 100);
          const netAmount = amount - commissionAmount;

          // Avoid duplicates
          const { data: existingEarning, error: existingErr } = await service
            .from("creator_earnings")
            .select("id")
            .eq("creator_id", creatorId)
            .eq("buyer_id", updatedPayment.user_id)
            .eq("course_id", courseId)
            .eq("amount", amount)
            .eq("source", "course")
            .limit(1)
            .maybeSingle();

          if (existingErr) {
            console.error("creator_earnings check error:", existingErr);
          }

          if (!existingEarning) {
            const { error: earnErr } = await service.from("creator_earnings").insert({
              creator_id: creatorId,
              buyer_id: updatedPayment.user_id,
              course_id: courseId,
              amount,
              commission_rate: commissionRate,
              commission_amount: commissionAmount,
              net_amount: netAmount,
              source: "course",
            });

            if (earnErr) console.error("creator_earnings insert error:", earnErr);
          }
        }
      } catch (e) {
        console.error("Auto-enroll/credit failed:", e);
      }
    }

    return new Response(JSON.stringify({ payment: updatedPayment, enrolled }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("payment-approve error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
