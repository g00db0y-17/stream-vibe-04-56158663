import { useState, useEffect } from "react";
import { Tv, DollarSign, BarChart3, Settings2, Loader2, Play, Clock, ArrowUpRight, ToggleLeft, ToggleRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const StudioAdManager = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    ads_enabled: true, max_ads_per_video: 3, allow_preroll: true,
    allow_midroll: true, allow_postroll: true, min_interval_seconds: 300,
  });
  const [performance, setPerformance] = useState<any[]>([]);
  const [totals, setTotals] = useState({ impressions: 0, completions: 0, clicks: 0, revenue: 0 });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const [{ data: s }, { data: perf }] = await Promise.all([
        supabase.from("creator_ad_settings").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("ad_performance").select("*").eq("creator_id", user.id).order("created_at", { ascending: false }).limit(30),
      ]);
      if (s) setSettings({
        ads_enabled: s.ads_enabled, max_ads_per_video: s.max_ads_per_video,
        allow_preroll: s.allow_preroll, allow_midroll: s.allow_midroll,
        allow_postroll: s.allow_postroll, min_interval_seconds: s.min_interval_seconds,
      });
      setPerformance(perf || []);
      const t = (perf || []).reduce((acc, p) => ({
        impressions: acc.impressions + p.impressions,
        completions: acc.completions + p.completions,
        clicks: acc.clicks + p.clicks,
        revenue: acc.revenue + Number(p.revenue),
      }), { impressions: 0, completions: 0, clicks: 0, revenue: 0 });
      setTotals(t);
      setLoading(false);
    };
    load();
  }, [user]);

  const saveSettings = async () => {
    if (!user) return;
    const { data: existing } = await supabase.from("creator_ad_settings").select("id").eq("user_id", user.id).maybeSingle();
    if (existing) {
      await supabase.from("creator_ad_settings").update(settings).eq("user_id", user.id);
    } else {
      await supabase.from("creator_ad_settings").insert({ user_id: user.id, ...settings });
    }
    toast.success("Ad settings saved");
  };

  const completionRate = totals.impressions > 0 ? ((totals.completions / totals.impressions) * 100).toFixed(1) : "0.0";
  const ctr = totals.impressions > 0 ? ((totals.clicks / totals.impressions) * 100).toFixed(2) : "0.00";

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Tv className="h-6 w-6 text-primary" /> AI Smart Ad Manager
        </h1>
        <p className="text-sm text-muted-foreground mt-1">AI automatically places ads at optimal moments for maximum revenue</p>
      </div>

      {/* Revenue overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Revenue", value: `$${totals.revenue.toFixed(2)}`, icon: DollarSign, color: "text-green-500" },
          { label: "Impressions", value: totals.impressions.toLocaleString(), icon: BarChart3, color: "text-blue-500" },
          { label: "Completion Rate", value: `${completionRate}%`, icon: Play, color: "text-primary" },
          { label: "Click-Through Rate", value: `${ctr}%`, icon: ArrowUpRight, color: "text-orange-500" },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-4">
            <m.icon className={`h-5 w-5 ${m.color} mb-2`} />
            <p className="text-2xl font-bold text-foreground">{m.value}</p>
            <p className="text-xs text-muted-foreground">{m.label}</p>
          </div>
        ))}
      </div>

      {/* AI placement info */}
      <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10 p-5">
        <h3 className="font-semibold text-foreground mb-2">🤖 AI Ad Optimization Active</h3>
        <p className="text-sm text-muted-foreground">
          Our AI analyzes viewer retention, engagement peaks, and drop-off points to place ads where viewers are least likely to leave.
          Ads are automatically positioned to maximize completion rates and revenue.
        </p>
      </div>

      {/* Ad settings */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Settings2 className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Ad Preferences</h3>
        </div>

        <div className="space-y-4">
          {/* Master toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg border border-border">
            <div>
              <p className="text-sm font-medium text-foreground">Enable Ads</p>
              <p className="text-xs text-muted-foreground">Allow ads on your videos to generate revenue</p>
            </div>
            <button onClick={() => setSettings({ ...settings, ads_enabled: !settings.ads_enabled })} className="text-primary">
              {settings.ads_enabled ? <ToggleRight className="h-8 w-8" /> : <ToggleLeft className="h-8 w-8 text-muted-foreground" />}
            </button>
          </div>

          {/* Ad types */}
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { key: "allow_preroll" as const, label: "Pre-roll", desc: "Before video" },
              { key: "allow_midroll" as const, label: "Mid-roll", desc: "During video" },
              { key: "allow_postroll" as const, label: "Post-roll", desc: "After video" },
            ].map((t) => (
              <div key={t.key} className={`rounded-lg border p-3 cursor-pointer transition-all ${settings[t.key] ? "border-primary/30 bg-primary/5" : "border-border"}`}
                onClick={() => setSettings({ ...settings, [t.key]: !settings[t.key] })}>
                <p className="text-sm font-medium text-foreground">{t.label}</p>
                <p className="text-xs text-muted-foreground">{t.desc}</p>
                <div className={`mt-2 h-1.5 w-8 rounded-full ${settings[t.key] ? "bg-primary" : "bg-muted"}`} />
              </div>
            ))}
          </div>

          {/* Max ads & interval */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-foreground">Max Ads Per Video</label>
              <input type="number" min="1" max="10" value={settings.max_ads_per_video}
                onChange={(e) => setSettings({ ...settings, max_ads_per_video: parseInt(e.target.value) || 1 })}
                className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Min Interval (seconds)</label>
              <input type="number" min="60" max="1800" step="30" value={settings.min_interval_seconds}
                onChange={(e) => setSettings({ ...settings, min_interval_seconds: parseInt(e.target.value) || 300 })}
                className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            </div>
          </div>

          <button onClick={saveSettings} className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Save Settings
          </button>
        </div>
      </div>

      {/* How it works */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-lg font-semibold text-foreground mb-3">📊 How AI Placement Works</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { step: "1", title: "Analyze Retention", desc: "AI maps viewer retention patterns across your video" },
            { step: "2", title: "Find Low-Engagement Zones", desc: "Identifies moments where viewers are least engaged" },
            { step: "3", title: "Avoid Critical Moments", desc: "Skips engagement peaks and important content sections" },
            { step: "4", title: "Optimize Revenue", desc: "Places ads for maximum completion rate and revenue" },
          ].map((s) => (
            <div key={s.step} className="flex items-start gap-3 rounded-lg border border-border p-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{s.step}</span>
              <div>
                <p className="text-sm font-medium text-foreground">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudioAdManager;
