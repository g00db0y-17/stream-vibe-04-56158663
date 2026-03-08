import { useState, useEffect } from "react";
import { Brain, Clock, Target, GitBranch, ShieldAlert, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const FEATURES = [
  { key: "ai_interest_map", label: "AI Interest Map", desc: "User behavior intelligence and audience analytics", icon: Brain },
  { key: "time_capsule", label: "Video Time Capsule", desc: "Time-locked video publishing system", icon: Clock },
  { key: "content_gap_finder", label: "AI Content Gap Finder", desc: "Identify high-demand low-supply content opportunities", icon: Target },
  { key: "interactive_stories", label: "Interactive Story Mode", desc: "Branching video paths with viewer choices", icon: GitBranch },
  { key: "fake_engagement_detection", label: "AI Fake Engagement Detection", desc: "Bot traffic and fake view/like filtering", icon: ShieldAlert },
];

const AdminIntelligenceSystems = () => {
  const [settings, setSettings] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from("platform_settings").select("key, value").like("key", "intel_%");
      const s: Record<string, boolean> = {};
      FEATURES.forEach((f) => { s[f.key] = true; });
      (data || []).forEach((d) => { s[d.key.replace("intel_", "")] = d.value === "true"; });
      setSettings(s);
      setLoading(false);
    };
    load();
  }, []);

  const toggle = async (key: string) => {
    const newVal = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: newVal }));
    const dbKey = `intel_${key}`;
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
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Brain className="h-6 w-6 text-primary" /> Advanced Intelligence Systems</h1>
        <p className="text-sm text-muted-foreground mt-1">Enable or disable AI-powered intelligence features</p>
      </div>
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

export default AdminIntelligenceSystems;
