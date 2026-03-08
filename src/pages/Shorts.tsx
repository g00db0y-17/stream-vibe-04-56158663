import { useState, useEffect, useRef } from "react";
import { Heart, MessageCircle, Share2, Volume2, VolumeX, Play, Pause, User, Send, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import { toast } from "sonner";

interface Short {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  likes: number;
  created_at: string;
  profile?: {
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  };
}

interface Comment {
  id: string;
  text: string;
  user_id: string;
  created_at: string;
  display_name?: string;
  avatar_url?: string | null;
}

const Shorts = () => {
  const [shorts, setShorts] = useState<Short[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchShorts = async () => {
      const { data } = await supabase
        .from("shorts")
        .select("*")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(50);

      if (data && data.length > 0) {
        const userIds = [...new Set(data.map((s: any) => s.user_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, display_name, username, avatar_url")
          .in("user_id", userIds);

        const profileMap: Record<string, any> = {};
        profiles?.forEach((p) => { profileMap[p.user_id] = p; });

        setShorts(data.map((s: any) => ({ ...s, profile: profileMap[s.user_id] })));
      }
      setLoading(false);
    };
    fetchShorts();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (shorts.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header onMenuToggle={() => {}} />
        <div className="flex flex-col items-center justify-center py-32">
          <Play className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="font-heading text-xl font-bold text-foreground">কোনো Shorts নেই</h2>
          <p className="text-sm text-muted-foreground mt-2">এখনো কোনো short video আপলোড হয়নি</p>
          <Link to="/" className="mt-4 rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
            হোমে ফিরে যান
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/60 to-transparent px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <Link to="/" className="text-white font-heading font-bold text-lg">
            Stream<span className="text-primary">Vault</span>
          </Link>
          <span className="text-white font-heading font-semibold text-base">Shorts</span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-screen w-full overflow-y-scroll snap-y snap-mandatory"
        style={{ scrollbarWidth: "none" }}
      >
        {shorts.map((short, index) => (
          <ShortCard key={short.id} short={short} isActive={index === currentIndex} />
        ))}
      </div>
    </div>
  );
};

const ShortCard = ({ short, isActive }: { short: Short; isActive: boolean }) => {
  const { user, loading: authLoading } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentCount, setCommentCount] = useState(0);
  const [loadingComments, setLoadingComments] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const loadReactionState = async () => {
    const { count } = await supabase
      .from("video_reactions")
      .select("id", { count: "exact", head: true })
      .eq("video_id", short.id)
      .eq("reaction", "like");

    setLikeCount(count ?? 0);

    if (!user) {
      setLiked(false);
      return;
    }

    const { count: myLikeCount } = await supabase
      .from("video_reactions")
      .select("id", { count: "exact", head: true })
      .eq("video_id", short.id)
      .eq("user_id", user.id)
      .eq("reaction", "like");

    setLiked((myLikeCount ?? 0) > 0);
  };

  useEffect(() => {
    if (authLoading) return;
    void loadReactionState();
  }, [authLoading, user?.id, short.id]);

  // Fetch comment count
  useEffect(() => {
    const fetchCount = async () => {
      const { count } = await supabase
        .from("video_comments")
        .select("id", { count: "exact", head: true })
        .eq("video_id", short.id);
      setCommentCount(count || 0);
    };
    fetchCount();
  }, [short.id]);

  // Intersection observer for auto-play
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && videoRef.current) {
            videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
          } else if (videoRef.current) {
            videoRef.current.pause();
            setIsPlaying(false);
          }
        });
      },
      { threshold: 0.7 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) { videoRef.current.pause(); setIsPlaying(false); }
    else { videoRef.current.play(); setIsPlaying(true); }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleLike = async () => {
    if (authLoading) return;
    if (!user) { toast.error("Please login first!"); return; }
    if (isLiking) return;

    setIsLiking(true);
    const wasLiked = liked;
    const prevCount = likeCount;

    // Optimistic update
    setLiked(!wasLiked);
    setLikeCount(wasLiked ? Math.max(0, prevCount - 1) : prevCount + 1);

    try {
      if (wasLiked) {
        const { error } = await supabase
          .from("video_reactions")
          .delete()
          .eq("video_id", short.id)
          .eq("user_id", user.id)
          .eq("reaction", "like");

        if (error) throw error;
      } else {
        // First delete any existing like, then insert fresh
        await supabase
          .from("video_reactions")
          .delete()
          .eq("video_id", short.id)
          .eq("user_id", user.id)
          .eq("reaction", "like");

        const { error } = await supabase
          .from("video_reactions")
          .insert({ video_id: short.id, user_id: user.id, reaction: "like" });

        if (error) throw error;
      }
    } catch {
      // Rollback on error
      setLiked(wasLiked);
      setLikeCount(prevCount);
      toast.error("Like failed, try again");
    }

    setIsLiking(false);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/shorts?v=${short.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: short.title, text: short.description || short.title, url: shareUrl });
      } catch {
        // User cancelled share
      }
    } else {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied to clipboard!");
    }
  };

  const fetchComments = async () => {
    setLoadingComments(true);
    const { data } = await supabase
      .from("video_comments")
      .select("*")
      .eq("video_id", short.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (data && data.length > 0) {
      const userIds = [...new Set(data.map((c: any) => c.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", userIds);
      const profileMap: Record<string, any> = {};
      profiles?.forEach((p) => { profileMap[p.user_id] = p; });

      setComments(
        data.map((c: any) => ({
          ...c,
          display_name: profileMap[c.user_id]?.display_name || "User",
          avatar_url: profileMap[c.user_id]?.avatar_url,
        }))
      );
    } else {
      setComments([]);
    }
    setLoadingComments(false);
  };

  const openComments = () => {
    setShowComments(true);
    fetchComments();
  };

  const submitComment = async () => {
    if (!user) { toast.error("Please login first!"); return; }
    if (!commentText.trim()) return;

    const { data, error } = await supabase
      .from("video_comments")
      .insert({ video_id: short.id, user_id: user.id, text: commentText.trim() })
      .select()
      .single();

    if (error) { toast.error("Comment failed"); return; }

    setComments((prev) => [
      { ...data, display_name: user.email || "You", avatar_url: null },
      ...prev,
    ]);
    setCommentCount((prev) => prev + 1);
    setCommentText("");
    toast.success("Comment added!");
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div
      ref={cardRef}
      className="relative h-screen w-full snap-start flex items-center justify-center bg-black"
    >
      <video
        ref={videoRef}
        src={short.video_url}
        className="h-full w-full object-contain max-w-lg mx-auto"
        loop
        muted={isMuted}
        playsInline
        poster={short.thumbnail_url || undefined}
        onClick={togglePlay}
      />

      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="rounded-full bg-black/40 p-4">
            <Play className="h-12 w-12 text-white" fill="white" />
          </div>
        </div>
      )}

      {/* Right side actions */}
      <div className="absolute right-3 bottom-32 flex flex-col items-center gap-5">
        <Link to={`/channel/${short.user_id}`} className="flex flex-col items-center">
          <div className="h-10 w-10 rounded-full bg-primary/30 border-2 border-white overflow-hidden">
            {short.profile?.avatar_url ? (
              <img src={short.profile.avatar_url} className="h-full w-full object-cover" alt="" />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <User className="h-5 w-5 text-white" />
              </div>
            )}
          </div>
        </Link>

        {/* Like */}
        <button onClick={handleLike} disabled={isLiking || authLoading} className="flex flex-col items-center disabled:opacity-60">
          <Heart className={`h-7 w-7 transition-all ${liked ? "text-red-500 fill-red-500 scale-110" : "text-white"}`} />
          <span className="text-white text-xs mt-1">{likeCount}</span>
        </button>

        {/* Comment */}
        <button onClick={openComments} className="flex flex-col items-center">
          <MessageCircle className="h-7 w-7 text-white" />
          <span className="text-white text-xs mt-1">{commentCount}</span>
        </button>

        {/* Share */}
        <button onClick={handleShare} className="flex flex-col items-center">
          <Share2 className="h-7 w-7 text-white" />
          <span className="text-white text-xs mt-1">Share</span>
        </button>

        {/* Mute */}
        <button onClick={toggleMute} className="flex flex-col items-center">
          {isMuted ? <VolumeX className="h-6 w-6 text-white" /> : <Volume2 className="h-6 w-6 text-white" />}
        </button>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-6 left-4 right-16 max-w-lg">
        <p className="text-white font-semibold text-sm">
          @{short.profile?.username || short.profile?.display_name || "user"}
        </p>
        <p className="text-white text-sm mt-1 line-clamp-2">{short.title}</p>
        {short.description && (
          <p className="text-white/70 text-xs mt-1 line-clamp-2">{short.description}</p>
        )}
      </div>

      {/* Comments drawer */}
      {showComments && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end" onClick={(e) => { if (e.target === e.currentTarget) setShowComments(false); }}>
          <div className="bg-card rounded-t-2xl max-h-[60vh] flex flex-col border-t border-border">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-bold text-foreground">Comments ({commentCount})</h3>
              <button onClick={() => setShowComments(false)} className="p-1 hover:bg-secondary rounded-full">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingComments ? (
                <div className="text-center py-8 text-muted-foreground text-sm">Loading...</div>
              ) : comments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No comments yet. Be the first!</div>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="h-8 w-8 rounded-full bg-secondary shrink-0 flex items-center justify-center overflow-hidden">
                      {c.avatar_url ? (
                        <img src={c.avatar_url} className="h-full w-full object-cover" alt="" />
                      ) : (
                        <User className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground">{c.display_name}</span>
                        <span className="text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
                      </div>
                      <p className="text-sm text-foreground mt-0.5">{c.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Comment input */}
            <div className="p-3 border-t border-border flex gap-2">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitComment()}
                placeholder={user ? "Add a comment..." : "Login to comment"}
                disabled={!user}
                className="flex-1 rounded-full bg-secondary px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <button
                onClick={submitComment}
                disabled={!user || !commentText.trim()}
                className="rounded-full bg-primary p-2 text-primary-foreground disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Shorts;
