import { useState, useEffect } from "react";
import { Sparkles, Languages, TrendingUp, Scissors, BarChart3, Users, Trophy, Activity, Shield, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const FEATURES = [
  { key: "ai_translation_dubbing", label: "AI Translation & Dubbing", desc: "Auto-translate and dub videos", icon: Languages },
  { key: "revenue_forecast", label: "Creator Revenue Forecast", desc: "AI-powered revenue predictions", icon: TrendingUp },
  { key: "video_clip_sharing", label: "Video Clip Sharing", desc: "Share specific video moments", icon: Scissors },
  { key: "interactive_polls", label: "Interactive Polls & Quizzes", desc: "In-video polls and quiz questions", icon: BarChart3 },
  { key: "smart_creator_recs", label: "Smart Creator Recommendations", desc: "AI-based creator discovery", icon: Users },
  { key: "creator_milestones", label: "Creator Milestone Celebrations", desc: "Achievement badges and celebrations", icon: Trophy },
  { key: "audience_heatmap", label: "Audience Heatmap Analytics", desc: "Viewer engagement visualization", icon: Activity },
  { key: "ai_copyright_detection", label: "AI Copyright Detection", desc: "Duplicate content detection", icon: Shield },
];

const AdminAdvancedEngagement = () => {
  const [settings, setSettings] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [pollCount, setPollCount] = useState(0);
  const [clipCount, setClipCount] = useState(0);
  const [milestoneCount, setMilestoneCount] = useState(0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [{ data: sData }, { data: polls }, { data: clips }, { data: milestones }] = await Promise.all([
        supabase.from("platform_settings").select("key, value").like("key", "engagement_%"),
        supabase.from("video_polls").select("id", { count: "exact", head: true }),
        supabase.from("video_clips").select("id", { count: "exact", head: true }),
        supabase.from("creator_milestones").select("id", { count: "exact", head: true }),
      ]);
      const s: Record<string, boolean> = {};
      FEATURES.forEach((f) => { s[f.key] = true; });
      (sData || []).forEach((d) => { s[d.key.replace("engagement_", "")] = d.value === "true"; });
      setSettings(s);
      setPollCount(polls?.length || 0);
      setClipCount(clips?.length || 0);
      setMilestoneCount(milestones?.length || 0);
      setLoading(false);
    };
    load();
  }, []);

  const toggle = async (key: string) => {
    const newVal = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: newVal }));
    const dbKey = `engagement_${key}`;
    const { data: existing } = await supabase.from("platform_settings").select("id").eq("key", dbKey).maybeSingle();
    if (existing) {
      await supabase.from("platform_settings").update({ value: String(newVal) }).eq("key", dbKey);
    } else {
      await supabase.from("platform_settings").insert({ key: dbKey, value: String(newVal) });
    }
    toast.success(`${key.replace(/_/g, " ")} ${newVal ? "enabled" : "disabled"}`);
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Sparkles className="h-6 w-6 text-primary" /> Advanced Engagement Systems
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Manage AI, engagement, and creator growth features</p>
      </div>

      {/* Quick stats */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Active Polls/Quizzes", value: pollCount, icon: BarChart3 },
          { label: "Video Clips Created", value: clipCount, icon: Scissors },
          { label: "Milestones Awarded", value: milestoneCount, icon: Trophy },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <s.icon className="h-5 w-5 text-primary" />
            <div>
              <p className="text-xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Feature toggles */}
      <div className="grid gap-3 sm:grid-cols-2">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          const enabled = settings[f.key] !== false;
          return (
            <div key={f.key} className={`rounded-xl border p-4 flex items-center justify-between transition-all ${enabled ? "border-primary/30 bg-primary/5" : "border-border bg-card"}`}>
              <div className="flex items-center gap-3">
                <Icon className={`h-5 w-5 ${enabled ? "text-primary" : "text-muted-foreground"}`} />
                <div>
                  <p className="text-sm font-medium text-foreground">{f.label}</p>
                  <p className="text-xs text-muted-foreground">{f.desc}</p>
                </div>
              </div>
              <button onClick={() => toggle(f.key)} className={`relative h-6 w-11 rounded-full transition-colors ${enabled ? "bg-primary" : "bg-muted"}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminAdvancedEngagement;
