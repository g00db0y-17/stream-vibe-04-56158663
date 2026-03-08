import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface VideoReactionsProps {
  videoId: string;
}

const EMOJIS = [
  { key: "love", emoji: "❤️" },
  { key: "fire", emoji: "🔥" },
  { key: "laugh", emoji: "😂" },
  { key: "wow", emoji: "😮" },
  { key: "sad", emoji: "😢" },
  { key: "clap", emoji: "👏" },
];

interface FloatingEmoji {
  id: number;
  emoji: string;
  x: number;
}

const VideoReactions = ({ videoId }: VideoReactionsProps) => {
  const { user } = useAuth();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [userReaction, setUserReaction] = useState<string | null>(null);
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase
        .from("video_reactions")
        .select("reaction, user_id")
        .eq("video_id", videoId);
      const c: Record<string, number> = {};
      (data || []).forEach((r: any) => {
        c[r.reaction] = (c[r.reaction] || 0) + 1;
        if (user && r.user_id === user.id) {
          setUserReaction(r.reaction);
        }
      });
      setCounts(c);
    };
    fetchData();
  }, [videoId, user]);

  const handleReact = async (emojiKey: string, emoji: string) => {
    if (!user) {
      toast.error("রিঅ্যাক্ট করতে লগইন করুন");
      return;
    }

    // Show floating animation
    const id = nextId.current++;
    const x = Math.random() * 80 + 10;
    setFloatingEmojis((prev) => [...prev, { id, emoji, x }]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => e.id !== id));
    }, 2000);

    if (userReaction === emojiKey) {
      // Remove reaction
      setCounts((prev) => ({ ...prev, [emojiKey]: Math.max(0, (prev[emojiKey] || 0) - 1) }));
      setUserReaction(null);
      await supabase.from("video_reactions").delete().eq("video_id", videoId).eq("user_id", user.id);
    } else if (userReaction) {
      // Switch reaction
      setCounts((prev) => ({
        ...prev,
        [userReaction!]: Math.max(0, (prev[userReaction!] || 0) - 1),
        [emojiKey]: (prev[emojiKey] || 0) + 1,
      }));
      setUserReaction(emojiKey);
      await supabase.from("video_reactions").update({ reaction: emojiKey } as any).eq("video_id", videoId).eq("user_id", user.id);
    } else {
      // New reaction
      setCounts((prev) => ({ ...prev, [emojiKey]: (prev[emojiKey] || 0) + 1 }));
      setUserReaction(emojiKey);
      await supabase.from("video_reactions").insert({
        video_id: videoId,
        user_id: user.id,
        reaction: emojiKey,
      });
    }
  };

  return (
    <div className="relative">
      {/* Floating emojis */}
      <div className="pointer-events-none absolute -top-32 left-0 right-0 h-32 overflow-hidden">
        {floatingEmojis.map((fe) => (
          <span
            key={fe.id}
            className="absolute text-2xl"
            style={{
              left: `${fe.x}%`,
              animation: "floatUp 2s ease-out forwards",
            }}
          >
            {fe.emoji}
          </span>
        ))}
      </div>

      {/* Reaction bar */}
      <div className="flex items-center gap-1 flex-wrap">
        {EMOJIS.map((e) => (
          <button
            key={e.key}
            onClick={() => handleReact(e.key, e.emoji)}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-all active:scale-90 ${
              userReaction === e.key
                ? "border-primary/50 bg-primary/10"
                : "border-border bg-card hover:border-primary/30 hover:bg-primary/5"
            }`}
          >
            <span>{e.emoji}</span>
            {(counts[e.key] || 0) > 0 && (
              <span className="text-xs font-medium text-muted-foreground">
                {counts[e.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      <style>{`
        @keyframes floatUp {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-120px) scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default VideoReactions;
