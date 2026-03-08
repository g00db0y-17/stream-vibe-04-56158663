import { useState, useEffect } from "react";
import { Flame, TrendingUp, Shield, Sliders, Trash2, Loader2, Save, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const METRIC_WEIGHTS = [
  { key: "weight_views", label: "View Count", desc: "Weight for total views" },
  { key: "weight_velocity", label: "View Velocity", desc: "How fast views increase" },
  { key: "weight_likes", label: "Like Ratio", desc: "Likes relative to views" },
  { key: "weight_comments", label: "Comment Activity", desc: "Comment engagement" },
  { key: "weight_retention", label: "Watch Time", desc: "Audience retention score" },
  { key: "weight_shares", label: "Shares", desc: "Share count impact" },
];

const AdminTrendingSettings = () => {
  const [enabled, setEnabled] = useState(true);
  const [weights, setWeights] = useState<Record<string, number>>({
    weight_views: 20, weight_velocity: 30, weight_likes: 15,
    weight_comments: 15, weight_retention: 10, weight_shares: 10,
  });
  const [trendingVideos, setTrendingVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      // Load settings
      const { data: settings } = await supabase.from("platform_settings").select("key, value").like("key", "trending_%");
      (settings || []).forEach((s: any) => {
        if (s.key === "trending_enabled") setEnabled(s.value === "true");
        else if (s.key.startsWith("trending_")) {
          const wKey = s.key.replace("trending_", "");
          if (weights[wKey] !== undefined) {
            setWeights((prev) => ({ ...prev, [wKey]: parseFloat(s.value) || 0 }));
          }
        }
      });

      // Load trending videos
      const { data: trending } = await supabase
        .from("trending_scores")
        .select("*, videos(title, views, likes, thumbnail_url)")
        .eq("is_trending", true)
        .order("trending_score", { ascending: false })
        .limit(20);
      setTrendingVideos(trending || []);
      setLoading(false);
    };
    load();
  }, []);

  const saveSetting = async (key: string, value: string) => {
    const dbKey = `trending_${key}`;
    const { data: existing } = await supabase.from("platform_settings").select("id").eq("key", dbKey).maybeSingle();
    if (existing) {
      await supabase.from("platform_settings").update({ value }).eq("key", dbKey);
    } else {
      await supabase.from("platform_settings").insert({ key: dbKey, value });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    await saveSetting("enabled", String(enabled));
    for (const [k, v] of Object.entries(weights)) {
      await saveSetting(k, String(v));
    }
    toast.success("Trending settings saved");
    setSaving(false);
  };

  const removeFromTrending = async (id: string) => {
    await supabase.from("trending_scores").update({ is_trending: false }).eq("id", id);
    setTrendingVideos((prev) => prev.filter((t) => t.id !== id));
    toast.success("Removed from trending");
  };

  const flagFraud = async (id: string) => {
    await supabase.from("trending_scores").update({ is_fraud_flagged: true, is_trending: false }).eq("id", id);
    setTrendingVideos((prev) => prev.filter((t) => t.id !== id));
    toast.success("Flagged as fraudulent and removed");
  };

  const recalculate = async () => {
    toast.info("Recalculating trending scores...");
    // Trigger recalculation by fetching all published videos and updating scores
    const { data: vids } = await supabase.from("videos").select("id, views, likes, category, created_at").eq("status", "published").order("views", { ascending: false }).limit(200);
    if (!vids) return;

    for (const v of vids) {
      const age = (Date.now() - new Date(v.created_at).getTime()) / 3600000; // hours
      const velocity = age > 0 ? (v.views / age) : 0;
      const likeRatio = v.views > 0 ? (v.likes / v.views) : 0;
      const score = (v.views * (weights.weight_views / 100)) + (velocity * (weights.weight_velocity / 100) * 100) + (likeRatio * (weights.weight_likes / 100) * 1000);
      const isTrending = score > 5;

      const { data: existing } = await supabase.from("trending_scores").select("id").eq("video_id", v.id).maybeSingle();
      if (existing) {
        await supabase.from("trending_scores").update({
          trending_score: Math.round(score * 100) / 100,
          view_velocity: Math.round(velocity * 100) / 100,
          engagement_rate: Math.round(likeRatio * 10000) / 100,
          like_ratio: Math.round(likeRatio * 10000) / 100,
          category: v.category || "Uncategorized",
          is_trending: isTrending,
          calculated_at: new Date().toISOString(),
        }).eq("id", existing.id);
      } else {
        await supabase.from("trending_scores").insert({
          video_id: v.id,
          trending_score: Math.round(score * 100) / 100,
          view_velocity: Math.round(velocity * 100) / 100,
          engagement_rate: Math.round(likeRatio * 10000) / 100,
          like_ratio: Math.round(likeRatio * 10000) / 100,
          category: v.category || "Uncategorized",
          is_trending: isTrending,
        });
      }
    }

    // Reload
    const { data: trending } = await supabase
      .from("trending_scores")
      .select("*, videos(title, views, likes, thumbnail_url)")
      .eq("is_trending", true)
      .order("trending_score", { ascending: false })
      .limit(20);
    setTrendingVideos(trending || []);
    toast.success("Trending scores recalculated");
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Flame className="h-6 w-6 text-orange-500" /> Trending Algorithm Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Configure trending detection, weights, and fraud protection</p>
        </div>
        <div className="flex gap-2">
          <button onClick={recalculate} className="flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80">
            <RefreshCw className="h-4 w-4" /> Recalculate
          </button>
          <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          </button>
        </div>
      </div>

      {/* Enable/Disable */}
      <div className="rounded-xl border border-border bg-card p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <TrendingUp className="h-5 w-5 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">Automatic Trending Detection</p>
            <p className="text-xs text-muted-foreground">Automatically detect and promote high-performing content</p>
          </div>
        </div>
        <button onClick={() => setEnabled(!enabled)} className={`relative h-6 w-11 rounded-full transition-colors ${enabled ? "bg-primary" : "bg-muted"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : "translate-x-0.5"}`} />
        </button>
      </div>

      {/* Metric Weights */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sliders className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Engagement Metric Weights</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Adjust how much each metric contributes to the trending score (total should be ~100%)</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {METRIC_WEIGHTS.map((m) => (
            <div key={m.key} className="rounded-lg border border-border p-3">
              <label className="text-sm font-medium text-foreground">{m.label}</label>
              <p className="text-xs text-muted-foreground mb-2">{m.desc}</p>
              <div className="flex items-center gap-2">
                <input
                  type="range" min="0" max="50"
                  value={weights[m.key]}
                  onChange={(e) => setWeights((prev) => ({ ...prev, [m.key]: parseInt(e.target.value) }))}
                  className="flex-1 accent-primary"
                />
                <span className="text-sm font-mono text-foreground w-10 text-right">{weights[m.key]}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Currently Trending */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="h-5 w-5 text-orange-500" />
          <h2 className="text-lg font-semibold text-foreground">Currently Trending ({trendingVideos.length})</h2>
        </div>
        {trendingVideos.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No trending videos. Click "Recalculate" to analyze.</p>
        ) : (
          <div className="space-y-2">
            {trendingVideos.map((t, i) => (
              <div key={t.id} className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-secondary/30">
                <span className="text-lg font-bold text-muted-foreground w-8">#{i + 1}</span>
                <img src={t.videos?.thumbnail_url || "/placeholder.svg"} alt="" className="h-12 w-20 rounded object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{t.videos?.title || "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">
                    Score: {t.trending_score} · Velocity: {t.view_velocity}/hr · Views: {t.videos?.views}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => flagFraud(t.id)} title="Flag as fraud" className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                    <Shield className="h-4 w-4" />
                  </button>
                  <button onClick={() => removeFromTrending(t.id)} title="Remove from trending" className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminTrendingSettings;
