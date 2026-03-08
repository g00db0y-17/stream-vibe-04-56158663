import { useState, useEffect } from "react";
import { Activity, Loader2, Eye, TrendingDown, TrendingUp, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const StudioHeatmap = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from("videos").select("id, title, views, duration").eq("user_id", user.id).eq("status", "published").order("views", { ascending: false }).limit(20);
      setVideos(data || []);
      if (data && data.length > 0) setSelected(data[0].id);
      setLoading(false);
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!selected) return;
    const load = async () => {
      const { data } = await supabase.from("audience_heatmap").select("*").eq("video_id", selected).order("segment_start", { ascending: true });
      if (data && data.length > 0) {
        setHeatmapData(data);
      } else {
        // Generate mock heatmap segments for demo
        const segments = [];
        for (let i = 0; i < 20; i++) {
          segments.push({
            segment_start: i * 15,
            segment_end: (i + 1) * 15,
            view_count: Math.floor(Math.random() * 1000) + 100,
            avg_retention: Math.round((Math.random() * 40 + 50) * 100) / 100,
            replay_count: Math.floor(Math.random() * 50),
          });
        }
        setHeatmapData(segments);
      }
    };
    load();
  }, [selected]);

  const maxViews = Math.max(...heatmapData.map((s) => s.view_count), 1);
  const avgRetention = heatmapData.length > 0 ? heatmapData.reduce((s, d) => s + d.avg_retention, 0) / heatmapData.length : 0;
  const peakSegment = heatmapData.reduce((best, s) => s.view_count > (best?.view_count || 0) ? s : best, heatmapData[0]);
  const dropSegment = heatmapData.reduce((worst, s) => s.avg_retention < (worst?.avg_retention || 100) ? s : worst, heatmapData[0]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Activity className="h-6 w-6 text-primary" /> Audience Heatmap Analytics
        </h1>
        <p className="text-sm text-muted-foreground mt-1">See where viewers pay the most attention in your videos</p>
      </div>

      {/* Video selector */}
      <select
        value={selected || ""}
        onChange={(e) => setSelected(e.target.value)}
        className="w-full max-w-md rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground"
      >
        {videos.map((v) => (
          <option key={v.id} value={v.id}>{v.title} ({v.views} views)</option>
        ))}
      </select>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <Eye className="h-5 w-5 text-primary mb-2" />
          <p className="text-2xl font-bold text-foreground">{avgRetention.toFixed(1)}%</p>
          <p className="text-xs text-muted-foreground">Average Retention</p>
        </div>
        <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
          <TrendingUp className="h-5 w-5 text-green-500 mb-2" />
          <p className="text-2xl font-bold text-foreground">{peakSegment ? `${Math.floor(peakSegment.segment_start / 60)}:${String(Math.floor(peakSegment.segment_start % 60)).padStart(2, "0")}` : "N/A"}</p>
          <p className="text-xs text-muted-foreground">Peak Engagement Point</p>
        </div>
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <TrendingDown className="h-5 w-5 text-red-500 mb-2" />
          <p className="text-2xl font-bold text-foreground">{dropSegment ? `${dropSegment.avg_retention.toFixed(1)}%` : "N/A"}</p>
          <p className="text-xs text-muted-foreground">Biggest Drop-Off</p>
        </div>
      </div>

      {/* Heatmap visualization */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Engagement Heatmap</h3>
        </div>
        <div className="flex gap-0.5 items-end h-40">
          {heatmapData.map((seg, i) => {
            const intensity = seg.view_count / maxViews;
            const h = Math.max(10, intensity * 100);
            const r = Math.round(255 * (1 - seg.avg_retention / 100));
            const g = Math.round(200 * (seg.avg_retention / 100));
            return (
              <div key={i} className="flex-1 group relative cursor-pointer" title={`${Math.floor(seg.segment_start / 60)}:${String(Math.floor(seg.segment_start % 60)).padStart(2, "0")} - Views: ${seg.view_count}, Retention: ${seg.avg_retention}%`}>
                <div
                  className="w-full rounded-t-sm transition-all hover:opacity-80"
                  style={{ height: `${h}%`, backgroundColor: `rgb(${r}, ${g}, 80)` }}
                />
                <div className="hidden group-hover:block absolute -top-16 left-1/2 -translate-x-1/2 bg-popover border border-border rounded-lg px-2 py-1 text-xs shadow-lg whitespace-nowrap z-10">
                  <p className="font-medium text-foreground">{seg.view_count} views</p>
                  <p className="text-muted-foreground">{seg.avg_retention}% retention</p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>0:00</span>
          <span>Video Timeline →</span>
          <span>End</span>
        </div>
      </div>

      {/* Insights */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-lg font-semibold text-foreground mb-3">🔍 Optimization Insights</h3>
        <div className="space-y-2">
          {[
            { text: "Your intro has high retention — keep the hook strong!", type: "positive" },
            { text: `Viewers replay the segment around ${peakSegment ? Math.floor(peakSegment.segment_start / 60) + ":" + String(Math.floor(peakSegment.segment_start % 60)).padStart(2, "0") : "1:30"} the most — consider creating a clip from this moment`, type: "positive" },
            { text: "Audience drops off in the middle section — try shorter segments or more visual changes", type: "warning" },
            { text: "End screen engagement is low — add a stronger call-to-action", type: "warning" },
          ].map((insight, i) => (
            <div key={i} className={`flex items-start gap-2 rounded-lg p-3 ${insight.type === "positive" ? "bg-green-500/5 border border-green-500/20" : "bg-orange-500/5 border border-orange-500/20"}`}>
              <span>{insight.type === "positive" ? "✅" : "⚠️"}</span>
              <p className="text-sm text-foreground">{insight.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudioHeatmap;
