import { useState, useEffect, useCallback } from "react";
import { Trophy, Eye, ThumbsUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface CreatorStats {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  total_views: number;
  total_likes: number;
  video_count: number;
  subscriber_count: number;
  engagement: number; // likes / views * 100
}

const formatNum = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
};

const medals = ["🥇", "🥈", "🥉"];

const StudioLeaderboard = () => {
  const { user } = useAuth();
  const [period, setPeriod] = useState<"weekly" | "monthly" | "all">("weekly");
  const [sortBy, setSortBy] = useState<"views" | "engagement">("views");
  const [creators, setCreators] = useState<CreatorStats[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      // Build date filter
      let dateFilter: string | null = null;
      const now = new Date();
      if (period === "weekly") {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        dateFilter = d.toISOString();
      } else if (period === "monthly") {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 1);
        dateFilter = d.toISOString();
      }

      // Fetch all published videos (with optional date filter)
      let query = supabase
        .from("videos")
        .select("user_id, views, likes, created_at")
        .eq("status", "published");

      if (dateFilter) {
        query = query.gte("created_at", dateFilter);
      }

      const { data: videosData } = await query;
      const videos = videosData || [];

      if (videos.length === 0) {
        setCreators([]);
        setLoading(false);
        return;
      }

      // Aggregate by user
      const statsMap = new Map<string, { views: number; likes: number; count: number }>();
      videos.forEach((v) => {
        const existing = statsMap.get(v.user_id) || { views: 0, likes: 0, count: 0 };
        existing.views += v.views || 0;
        existing.likes += v.likes || 0;
        existing.count += 1;
        statsMap.set(v.user_id, existing);
      });

      // Fetch profiles for these users
      const userIds = [...statsMap.keys()];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", userIds);

      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

      // Fetch subscriber counts
      const { data: subData } = await supabase
        .from("channel_subscriptions")
        .select("channel_id");

      const subCountMap = new Map<string, number>();
      (subData || []).forEach((s) => {
        subCountMap.set(s.channel_id, (subCountMap.get(s.channel_id) || 0) + 1);
      });

      // Build creator list
      const creatorList: CreatorStats[] = userIds.map((uid) => {
        const stats = statsMap.get(uid)!;
        const profile = profileMap.get(uid);
        const subs = subCountMap.get(uid) || 0;
        const engagement = stats.views > 0 ? (stats.likes / stats.views) * 100 : 0;

        return {
          user_id: uid,
          display_name: profile?.display_name || "Creator",
          avatar_url: profile?.avatar_url || null,
          total_views: stats.views,
          total_likes: stats.likes,
          video_count: stats.count,
          subscriber_count: subs,
          engagement: Math.round(engagement * 10) / 10,
        };
      });

      // Sort
      if (sortBy === "views") {
        creatorList.sort((a, b) => b.total_views - a.total_views);
      } else {
        creatorList.sort((a, b) => b.engagement - a.engagement);
      }

      setCreators(creatorList.slice(0, 20));
    } catch {
      setCreators([]);
    }
    setLoading(false);
  }, [period, sortBy]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const myRank = user ? creators.findIndex(c => c.user_id === user.id) + 1 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Trophy className="h-6 w-6 text-primary" /> Creator Leaderboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Top performing creators on the platform</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(["weekly", "monthly", "all"] as const).map((p) => (
          <Button key={p} size="sm" variant={period === p ? "default" : "outline"} onClick={() => setPeriod(p)} className="capitalize">
            {p === "all" ? "All Time" : p}
          </Button>
        ))}
        <div className="w-px bg-border mx-1" />
        <Button size="sm" variant={sortBy === "views" ? "default" : "outline"} onClick={() => setSortBy("views")}>
          <Eye className="h-4 w-4 mr-1" /> Views
        </Button>
        <Button size="sm" variant={sortBy === "engagement" ? "default" : "outline"} onClick={() => setSortBy("engagement")}>
          <ThumbsUp className="h-4 w-4 mr-1" /> Engagement
        </Button>
      </div>

      {/* Your rank */}
      {myRank > 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 flex items-center gap-3">
          <span className="text-sm font-bold text-primary">#{myRank}</span>
          <span className="text-sm text-foreground">Your current rank</span>
          <span className="ml-auto text-xs text-muted-foreground">
            {formatNum(creators[myRank - 1]?.total_views || 0)} views • {creators[myRank - 1]?.engagement || 0}% engagement
          </span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : creators.length === 0 ? (
        <div className="flex flex-col items-center py-16 rounded-xl border border-border bg-card">
          <Trophy className="h-12 w-12 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No creators found for this period</p>
          <p className="text-xs text-muted-foreground">Upload videos to appear on the leaderboard</p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {creators.length >= 3 && (
            <div className="grid grid-cols-3 gap-3">
              {creators.slice(0, 3).map((c, i) => (
                <div
                  key={c.user_id}
                  className={`rounded-xl border p-4 text-center transition-colors ${
                    i === 0 ? "border-primary/40 bg-primary/5" : "border-border bg-card"
                  }`}
                >
                  <span className="text-3xl">{medals[i]}</span>
                  {c.avatar_url ? (
                    <img src={c.avatar_url} alt={c.display_name} className="mx-auto mt-1 h-10 w-10 rounded-full object-cover" />
                  ) : null}
                  <p className="mt-1 font-bold text-foreground text-sm truncate">{c.display_name}</p>
                  <p className="text-xs text-muted-foreground">{formatNum(c.subscriber_count)} subs</p>
                  <p className="mt-2 text-lg font-bold text-primary">{formatNum(c.total_views)}</p>
                  <p className="text-xs text-muted-foreground">views</p>
                </div>
              ))}
            </div>
          )}

          {/* Rest of leaderboard */}
          {creators.length > 3 && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground">
                <span>Rank</span><span>Creator</span><span>Views</span><span>Engagement</span>
              </div>
              {creators.slice(3).map((c, i) => (
                <div
                  key={c.user_id}
                  className={`grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center border-b border-border last:border-0 px-4 py-3 ${
                    user && c.user_id === user.id ? "bg-primary/5" : ""
                  }`}
                >
                  <span className="text-sm font-bold text-muted-foreground w-6 text-center">#{i + 4}</span>
                  <div className="flex items-center gap-2 min-w-0">
                    {c.avatar_url ? (
                      <img src={c.avatar_url} alt="" className="h-7 w-7 rounded-full object-cover flex-shrink-0" />
                    ) : (
                      <div className="h-7 w-7 rounded-full bg-muted flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{c.display_name}</p>
                      <p className="text-xs text-muted-foreground">{formatNum(c.subscriber_count)} subs</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-foreground">{formatNum(c.total_views)}</span>
                  <span className="text-sm font-medium text-green-500">{c.engagement}%</span>
                </div>
              ))}
            </div>
          )}

          {/* If less than 3, show as table */}
          {creators.length > 0 && creators.length < 3 && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground">
                <span>Rank</span><span>Creator</span><span>Views</span><span>Engagement</span>
              </div>
              {creators.map((c, i) => (
                <div key={c.user_id} className="grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center border-b border-border last:border-0 px-4 py-3">
                  <span className="text-sm font-bold text-muted-foreground w-6 text-center">
                    {medals[i] || `#${i + 1}`}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{c.display_name}</p>
                    <p className="text-xs text-muted-foreground">{formatNum(c.subscriber_count)} subs</p>
                  </div>
                  <span className="text-sm font-medium text-foreground">{formatNum(c.total_views)}</span>
                  <span className="text-sm font-medium text-green-500">{c.engagement}%</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default StudioLeaderboard;
