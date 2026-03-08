import { useState, useEffect } from "react";
import { Trophy, Star, Loader2, PartyPopper, Users, Eye, ThumbsUp, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const MILESTONE_DEFS = [
  { type: "subscribers", values: [10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000], icon: Users, label: "Subscribers" },
  { type: "views", values: [100, 1000, 5000, 10000, 50000, 100000, 500000, 1000000], icon: Eye, label: "Total Views" },
  { type: "videos", values: [1, 5, 10, 25, 50, 100, 250, 500], icon: Video, label: "Videos Published" },
  { type: "likes", values: [10, 50, 100, 500, 1000, 5000, 10000], icon: ThumbsUp, label: "Total Likes" },
];

const BADGES: Record<number, string> = { 10: "🌱", 50: "🌿", 100: "⭐", 500: "💫", 1000: "🔥", 5000: "💎", 10000: "👑", 50000: "🏆", 100000: "🎯", 250: "📹", 500000: "🌟", 1000000: "🏅" };

const StudioMilestones = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [milestones, setMilestones] = useState<any[]>([]);
  const [stats, setStats] = useState({ subscribers: 0, views: 0, videos: 0, likes: 0 });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const [{ data: m }, { data: subs }, { data: vids }] = await Promise.all([
        supabase.from("creator_milestones").select("*").eq("user_id", user.id).order("achieved_at", { ascending: false }),
        supabase.from("channel_subscriptions").select("id").eq("channel_id", user.id),
        supabase.from("videos").select("views, likes").eq("user_id", user.id).eq("status", "published"),
      ]);
      const totalViews = (vids || []).reduce((s, v) => s + (v.views || 0), 0);
      const totalLikes = (vids || []).reduce((s, v) => s + (v.likes || 0), 0);
      setStats({ subscribers: subs?.length || 0, views: totalViews, videos: vids?.length || 0, likes: totalLikes });
      setMilestones(m || []);
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Trophy className="h-6 w-6 text-yellow-500" /> Creator Milestones
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Track your achievements and celebrate growth</p>
      </div>

      {/* Achieved milestones */}
      {milestones.length > 0 && (
        <div className="rounded-xl border border-yellow-500/20 bg-gradient-to-r from-yellow-500/5 to-orange-500/5 p-5">
          <div className="flex items-center gap-2 mb-3">
            <PartyPopper className="h-5 w-5 text-yellow-500" />
            <h3 className="font-semibold text-foreground">🎉 Your Achievements</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {milestones.map((m) => (
              <div key={m.id} className="flex items-center gap-2 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1.5">
                <span className="text-lg">{m.badge_icon}</span>
                <span className="text-sm font-medium text-foreground">{m.badge_name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Milestone progress */}
      {MILESTONE_DEFS.map((def) => {
        const Icon = def.icon;
        const current = stats[def.type as keyof typeof stats];
        const achieved = def.values.filter((v) => current >= v);
        const next = def.values.find((v) => current < v);
        const progress = next ? (current / next) * 100 : 100;

        return (
          <div key={def.type} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <Icon className="h-5 w-5 text-primary" />
              <div>
                <h3 className="font-semibold text-foreground">{def.label}</h3>
                <p className="text-xs text-muted-foreground">Current: {current.toLocaleString()}</p>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap mb-3">
              {def.values.map((v) => {
                const done = current >= v;
                return (
                  <div key={v} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border ${done ? "border-green-500/30 bg-green-500/10 text-green-600" : "border-border bg-secondary text-muted-foreground"}`}>
                    <span>{BADGES[v] || "🎯"}</span>
                    {v.toLocaleString()}
                    {done && <Star className="h-3 w-3 text-yellow-500" />}
                  </div>
                );
              })}
            </div>
            {next && (
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Progress to {next.toLocaleString()}</span>
                  <span>{Math.min(100, Math.round(progress))}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.min(100, progress)}%` }} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default StudioMilestones;
