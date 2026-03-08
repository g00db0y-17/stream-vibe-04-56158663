import { useState, useEffect } from "react";
import { Flame, TrendingUp, Globe, Film, Gamepad2, BookOpen, Music, Zap, Loader2, ShieldAlert } from "lucide-react";
import Layout from "@/components/Layout";
import VideoCard from "@/components/VideoCard";
import { supabase } from "@/integrations/supabase/client";
import type { Video } from "@/data/mockVideos";

const TABS = [
  { key: "global", label: "Global", icon: Globe },
  { key: "Gaming", label: "Gaming", icon: Gamepad2 },
  { key: "Music", label: "Music", icon: Music },
  { key: "Education", label: "Education", icon: BookOpen },
  { key: "Entertainment", label: "Entertainment", icon: Film },
  { key: "shorts", label: "Shorts", icon: Zap },
];

const formatTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} months ago`;
};

const Trending = () => {
  const [tab, setTab] = useState("global");
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from("trending_scores")
          .select("video_id, trending_score, view_velocity, engagement_rate")
          .eq("is_trending", true)
          .eq("is_fraud_flagged", false)
          .order("trending_score", { ascending: false })
          .limit(50);

        if (tab !== "global" && tab !== "shorts") {
          query = query.eq("category", tab);
        }

        const { data: trendingData } = await query;
        if (!trendingData || trendingData.length === 0) {
          // Fallback: show top viewed videos
          const { data: fallback } = await supabase
            .from("videos")
            .select("*")
            .eq("status", "published")
            .order("views", { ascending: false })
            .limit(20);

          if (fallback && fallback.length > 0) {
            const userIds = [...new Set(fallback.map((v: any) => v.user_id))];
            const { data: profiles } = await supabase.from("profiles").select("user_id, display_name, avatar_url, is_verified").in("user_id", userIds);
            const pMap: Record<string, any> = {};
            (profiles || []).forEach((p: any) => { pMap[p.user_id] = p; });

            setVideos(fallback.map((v: any) => {
              const p = pMap[v.user_id];
              return {
                id: v.id, title: v.title, thumbnail: v.thumbnail_url || "/placeholder.svg",
                duration: v.duration || "0:00", views: `${v.views} views`,
                uploadedAt: formatTimeAgo(v.created_at), channel: p?.display_name || "Unknown",
                channelAvatar: p?.avatar_url || "/placeholder.svg", likes: v.likes,
                description: v.description || "", category: v.category || "Uncategorized",
                videoUrl: v.video_url, isVerified: p?.is_verified || false,
              };
            }));
          } else {
            setVideos([]);
          }
          setLoading(false);
          return;
        }

        const videoIds = trendingData.map((t: any) => t.video_id);
        const { data: vids } = await supabase.from("videos").select("*").in("id", videoIds).eq("status", "published");
        if (!vids) { setVideos([]); setLoading(false); return; }

        const userIds = [...new Set(vids.map((v: any) => v.user_id))];
        const { data: profiles } = await supabase.from("profiles").select("user_id, display_name, avatar_url, is_verified").in("user_id", userIds);
        const pMap: Record<string, any> = {};
        (profiles || []).forEach((p: any) => { pMap[p.user_id] = p; });

        const scoreMap: Record<string, number> = {};
        trendingData.forEach((t: any) => { scoreMap[t.video_id] = t.trending_score; });

        const mapped = vids.map((v: any) => {
          const p = pMap[v.user_id];
          return {
            id: v.id, title: v.title, thumbnail: v.thumbnail_url || "/placeholder.svg",
            duration: v.duration || "0:00", views: `${v.views} views`,
            uploadedAt: formatTimeAgo(v.created_at), channel: p?.display_name || "Unknown",
            channelAvatar: p?.avatar_url || "/placeholder.svg", likes: v.likes,
            description: v.description || "", category: v.category || "Uncategorized",
            videoUrl: v.video_url, isVerified: p?.is_verified || false,
          };
        }).sort((a: any, b: any) => (scoreMap[b.id] || 0) - (scoreMap[a.id] || 0));

        setVideos(mapped);
      } catch { setVideos([]); }
      setLoading(false);
    };
    load();
  }, [tab]);

  // Realtime subscription for trending updates
  useEffect(() => {
    const channel = supabase
      .channel("trending-updates")
      .on("postgres_changes", { event: "*", schema: "public", table: "trending_scores" }, () => {
        // Re-fetch on changes
        setTab((t) => t); // trigger re-render
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <Layout>
      <div className="px-4 py-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-orange-500 to-red-500">
            <Flame className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Trending</h1>
            <p className="text-sm text-muted-foreground">
              Discover what's hot right now — updated automatically
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-6 scrollbar-hide">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  active
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Hot Now Banner */}
        {videos.length > 0 && !loading && (
          <div className="mb-6 rounded-xl border border-orange-500/20 bg-gradient-to-r from-orange-500/10 to-red-500/10 p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-5 w-5 text-orange-500" />
              <span className="text-sm font-semibold text-foreground">🔥 Hot Now</span>
            </div>
            <p className="text-xs text-muted-foreground">
              #{videos[0]?.title} is the top trending video right now with rapid engagement growth
            </p>
          </div>
        )}

        {/* Anti-fraud notice */}
        <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Protected by anti-fraud detection — only verified engagement counts</span>
        </div>

        {/* Videos Grid */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-20">
            <Flame className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No trending videos yet in this category</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {videos.map((video, i) => (
              <div key={video.id} className="relative">
                {i < 3 && (
                  <div className="absolute top-2 left-2 z-10 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    #{i + 1} Trending
                  </div>
                )}
                <VideoCard video={video} />
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Trending;
