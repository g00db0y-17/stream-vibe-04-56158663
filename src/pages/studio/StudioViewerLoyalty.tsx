import { useState, useEffect } from "react";
import { Trophy, Star, Medal, Users, TrendingUp, Crown, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface LeaderEntry {
  user_id: string;
  points: number;
  level: number;
  display_name: string | null;
}

interface BadgeEntry {
  badge_key: string;
  badge_name: string;
  badge_icon: string;
  count: number;
}

const TIER_MAP: Record<number, string> = {
  1: "Bronze", 2: "Bronze", 3: "Silver", 4: "Silver",
  5: "Gold", 6: "Gold", 7: "Platinum", 8: "Platinum",
  9: "Diamond", 10: "Diamond",
};
const getTier = (level: number) => TIER_MAP[Math.min(level, 10)] || (level >= 10 ? "Diamond" : "Bronze");

const RANK_BADGES = ["🥇", "🥈", "🥉"];

const BADGE_DESCRIPTIONS: Record<string, string> = {
  first_comment: "Left their first comment",
  week_streak: "7-day watch streak",
  super_fan: "Watched 50+ videos",
  early_bird: "Joined premiere within 1 min",
  top_contributor: "Most helpful comments",
  loyal_viewer: "Subscribed for 6+ months",
};

const StudioViewerLoyalty = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [badges, setBadges] = useState<BadgeEntry[]>([]);
  const [stats, setStats] = useState({ viewers: 0, totalBadges: 0, avgPoints: 0, engagement: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);

      // Get subscribers (active viewers) of this creator
      const { count: viewerCount } = await supabase
        .from("channel_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("channel_id", user.id);

      // Get leaderboard: top viewers by points who are subscribed to this creator
      const { data: subs } = await supabase
        .from("channel_subscriptions")
        .select("subscriber_id")
        .eq("channel_id", user.id);

      const subIds = (subs || []).map((s) => s.subscriber_id);

      let leaderData: LeaderEntry[] = [];
      let avgPts = 0;

      if (subIds.length > 0) {
        const { data: points } = await supabase
          .from("user_points")
          .select("user_id, points, level")
          .in("user_id", subIds.slice(0, 50))
          .order("points", { ascending: false })
          .limit(10);

        if (points && points.length > 0) {
          // Fetch display names
          const uids = points.map((p) => p.user_id);
          const { data: profiles } = await supabase
            .from("profiles")
            .select("user_id, display_name, username")
            .in("user_id", uids);

          const profileMap = new Map((profiles || []).map((p) => [p.user_id, p.display_name || p.username || "User"]));

          leaderData = points.map((p) => ({
            user_id: p.user_id,
            points: p.points,
            level: p.level,
            display_name: profileMap.get(p.user_id) || "User",
          }));

          avgPts = Math.round(points.reduce((s, p) => s + p.points, 0) / points.length);
        }
      }

      // Get badge stats for subscribers
      let badgeData: BadgeEntry[] = [];
      let totalBadges = 0;
      if (subIds.length > 0) {
        const { data: badgeRows } = await supabase
          .from("user_badges")
          .select("badge_key, badge_name, badge_icon")
          .in("user_id", subIds.slice(0, 200));

        if (badgeRows && badgeRows.length > 0) {
          totalBadges = badgeRows.length;
          const grouped: Record<string, { name: string; icon: string; count: number }> = {};
          badgeRows.forEach((b) => {
            if (!grouped[b.badge_key]) {
              grouped[b.badge_key] = { name: b.badge_name, icon: b.badge_icon, count: 0 };
            }
            grouped[b.badge_key].count++;
          });
          badgeData = Object.entries(grouped).map(([key, v]) => ({
            badge_key: key,
            badge_name: v.name,
            badge_icon: v.icon,
            count: v.count,
          }));
        }
      }

      // Calculate engagement change (simple: compare last 7 days vs previous 7 days watch history)
      const now = new Date();
      const week1 = new Date(now.getTime() - 7 * 86400000).toISOString();
      const week2 = new Date(now.getTime() - 14 * 86400000).toISOString();

      const { count: thisWeek } = await supabase
        .from("watch_history")
        .select("*", { count: "exact", head: true })
        .gte("watched_at", week1);

      const { count: lastWeek } = await supabase
        .from("watch_history")
        .select("*", { count: "exact", head: true })
        .gte("watched_at", week2)
        .lt("watched_at", week1);

      const tw = thisWeek || 0;
      const lw = lastWeek || 1;
      const engPct = Math.round(((tw - lw) / lw) * 100);

      setLeaderboard(leaderData);
      setBadges(badgeData);
      setStats({
        viewers: viewerCount || 0,
        totalBadges,
        avgPoints: avgPts,
        engagement: engPct,
      });
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Viewer Loyalty & Rewards</h1>
      <p className="mt-1 text-sm text-muted-foreground">Reward your most engaged viewers</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        {[
          { icon: Users, label: "Active Viewers", value: stats.viewers.toLocaleString() },
          { icon: Trophy, label: "Badges Earned", value: stats.totalBadges.toLocaleString() },
          { icon: Star, label: "Avg. Points", value: stats.avgPoints.toLocaleString() },
          { icon: TrendingUp, label: "Engagement ↑", value: `${stats.engagement >= 0 ? "+" : ""}${stats.engagement}%` },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-4">
            <s.icon className="h-5 w-5 text-primary" />
            <p className="mt-2 text-sm text-muted-foreground">{s.label}</p>
            <p className="text-xl font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
            <Crown className="h-5 w-5 text-primary" /> Leaderboard
          </h2>
          <div className="mt-3 space-y-2">
            {leaderboard.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <p className="text-muted-foreground text-sm">No viewer data yet</p>
              </div>
            ) : (
              leaderboard.map((u, i) => (
                <div key={u.user_id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold">
                      {i < 3 ? RANK_BADGES[i] : i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.display_name}</p>
                      <p className="text-[10px] text-muted-foreground">{getTier(u.level)} tier</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary">{u.points.toLocaleString()} pts</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
            <Medal className="h-5 w-5 text-primary" /> Reward Badges
          </h2>
          <div className="mt-3 grid gap-2 grid-cols-2">
            {badges.length === 0 ? (
              <div className="col-span-2 rounded-xl border border-border bg-card p-6 text-center">
                <p className="text-muted-foreground text-sm">No badges earned yet</p>
              </div>
            ) : (
              badges.map((b) => (
                <div key={b.badge_key} className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{b.badge_icon}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{b.badge_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {BADGE_DESCRIPTIONS[b.badge_key] || "Achievement unlocked"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">{b.count} viewers earned</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudioViewerLoyalty;
