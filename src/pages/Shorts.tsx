import { useState, useEffect, useRef, useCallback } from "react";
import {
  ThumbsUp, ThumbsDown, MessageSquareText, Share2, Volume2, VolumeX,
  Play, Pause, User, Send, X, MoreVertical, Flag, Download, ListPlus,
  Sparkles, ChevronUp, ChevronDown
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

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

const formatCount = (n: number): string => {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toString();
};

const Shorts = () => {
  const navigate = useNavigate();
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

  // Track scroll position for current index
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const idx = Math.round(container.scrollTop / container.clientHeight);
      setCurrentIndex(idx);
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (direction: "up" | "down") => {
    const container = containerRef.current;
    if (!container) return;
    const newIndex = direction === "up" ? Math.max(0, currentIndex - 1) : Math.min(shorts.length - 1, currentIndex + 1);
    container.scrollTo({ top: newIndex * container.clientHeight, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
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
      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/70 to-transparent px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <Link to="/" className="text-white font-heading font-bold text-lg">
            Stream<span className="text-primary">Vault</span>
          </Link>
          <span className="text-white font-heading font-semibold text-base">Shorts</span>
        </div>
      </div>

      {/* Navigation arrows (desktop) */}
      <div className="fixed right-20 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-2">
        <button
          onClick={() => scrollTo("up")}
          disabled={currentIndex === 0}
          className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white disabled:opacity-30 transition-all backdrop-blur-sm"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          onClick={() => scrollTo("down")}
          disabled={currentIndex === shorts.length - 1}
          className="rounded-full bg-white/10 hover:bg-white/20 p-2 text-white disabled:opacity-30 transition-all backdrop-blur-sm"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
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
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentCount, setCommentCount] = useState(0);
  const [loadingComments, setLoadingComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showDesc, setShowDesc] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Load reaction state
  const loadReactionState = useCallback(async () => {
    const { count } = await supabase
      .from("short_reactions" as any)
      .select("id", { count: "exact", head: true })
      .eq("short_id", short.id)
      .eq("reaction", "like");
    setLikeCount(count ?? 0);

    if (!user) { setLiked(false); setDisliked(false); return; }

    const { count: myLike } = await supabase
      .from("short_reactions" as any)
      .select("id", { count: "exact", head: true })
      .eq("short_id", short.id)
      .eq("user_id", user.id)
      .eq("reaction", "like");
    setLiked((myLike ?? 0) > 0);

    const { count: myDislike } = await supabase
      .from("short_reactions" as any)
      .select("id", { count: "exact", head: true })
      .eq("short_id", short.id)
      .eq("user_id", user.id)
      .eq("reaction", "dislike");
    setDisliked((myDislike ?? 0) > 0);
  }, [short.id, user]);

  useEffect(() => {
    if (authLoading) return;
    void loadReactionState();
  }, [authLoading, user?.id, short.id, loadReactionState]);

  // Check subscription
  useEffect(() => {
    if (!user || user.id === short.user_id) return;
    supabase
      .from("channel_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("channel_id", short.user_id)
      .eq("subscriber_id", user.id)
      .then(({ count }) => setSubscribed((count ?? 0) > 0));
  }, [user, short.user_id]);

  // Fetch comment count
  useEffect(() => {
    supabase
      .from("video_comments")
      .select("id", { count: "exact", head: true })
      .eq("video_id", short.id)
      .then(({ count }) => setCommentCount(count || 0));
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

  // Progress bar
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const update = () => {
      if (video.duration) setProgress((video.currentTime / video.duration) * 100);
    };
    video.addEventListener("timeupdate", update);
    return () => video.removeEventListener("timeupdate", update);
  }, []);

  // Close menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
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

  const handleReaction = async (type: "like" | "dislike") => {
    if (authLoading) return;
    if (!user) { toast.error("Please login first!"); return; }
    if (isLiking) return;

    setIsLiking(true);
    const wasLiked = liked;
    const wasDisliked = disliked;
    const prevCount = likeCount;

    // Optimistic update
    if (type === "like") {
      if (wasLiked) {
        setLiked(false);
        setLikeCount(Math.max(0, prevCount - 1));
      } else {
        setLiked(true);
        setDisliked(false);
        setLikeCount(prevCount + 1);
      }
    } else {
      if (wasDisliked) {
        setDisliked(false);
      } else {
        setDisliked(true);
        if (wasLiked) {
          setLiked(false);
          setLikeCount(Math.max(0, prevCount - 1));
        }
      }
    }

    try {
      // Remove existing reaction first
      await supabase
        .from("short_reactions" as any)
        .delete()
        .eq("short_id", short.id)
        .eq("user_id", user.id);

      // If toggling off same reaction, just delete
      if ((type === "like" && wasLiked) || (type === "dislike" && wasDisliked)) {
        // Already deleted above
      } else {
        // Insert new reaction
        const { error } = await supabase
          .from("short_reactions" as any)
          .insert({ short_id: short.id, user_id: user.id, reaction: type });
        if (error) throw error;
      }
    } catch (e) {
      // Rollback
      setLiked(wasLiked);
      setDisliked(wasDisliked);
      setLikeCount(prevCount);
      console.error("Reaction error:", e);
      toast.error("Failed, try again");
    }

    setIsLiking(false);
  };

  const getShareUrl = () => `${window.location.origin}/shorts?v=${short.id}`;

  const handleCopyLink = async () => {
    const shareUrl = getShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("লিংক কপি হয়েছে!");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      toast.success("লিংক কপি হয়েছে!");
    }
    setShowShareMenu(false);
  };

  const handleShareWhatsApp = () => {
    const shareUrl = getShareUrl();
    window.open(`https://wa.me/?text=${encodeURIComponent(short.title + " " + shareUrl)}`, "_blank");
    setShowShareMenu(false);
  };

  const handleShareMessenger = () => {
    const shareUrl = getShareUrl();
    window.open(`https://www.facebook.com/dialog/send?link=${encodeURIComponent(shareUrl)}&app_id=0&redirect_uri=${encodeURIComponent(shareUrl)}`, "_blank");
    setShowShareMenu(false);
  };

  const handleSubscribe = async () => {
    if (!user) { toast.error("Please login first!"); return; }
    if (user.id === short.user_id) return;

    if (subscribed) {
      await supabase.from("channel_subscriptions").delete()
        .eq("channel_id", short.user_id).eq("subscriber_id", user.id);
      setSubscribed(false);
      toast.success("Unsubscribed");
    } else {
      await supabase.from("channel_subscriptions").insert({
        channel_id: short.user_id, subscriber_id: user.id
      });
      setSubscribed(true);
      toast.success("Subscribed!");
    }
  };

  const handleRemix = () => {
    if (!user) {
      toast.error("Please login to remix");
      return;
    }
    navigate(`/upload?remix=${short.id}&title=${encodeURIComponent("Remix: " + short.title)}&type=short`);
  };

  const handleReport = () => {
    toast.success("Report submitted");
    setShowMenu(false);
  };

  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = short.video_url;
    a.download = `${short.title || "short"}.mp4`;
    a.target = "_blank";
    a.click();
    toast.success("Download started");
    setShowMenu(false);
  };

  const handleSaveToPlaylist = () => {
    toast.info("Save to playlist coming soon!");
    setShowMenu(false);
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
    toast.success("কমেন্ট যোগ হয়েছে!");
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  // Double tap to like
  const lastTapRef = useRef(0);
  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!liked) handleReaction("like");
    }
    lastTapRef.current = now;
  };

  return (
    <div
      ref={cardRef}
      className="relative h-screen w-full snap-start flex items-center justify-center bg-black"
    >
      <video
        ref={videoRef}
        src={short.video_url}
        className="h-full w-full object-contain max-w-lg mx-auto cursor-pointer"
        loop
        muted={isMuted}
        playsInline
        poster={short.thumbnail_url || undefined}
        onClick={() => { togglePlay(); handleDoubleTap(); }}
      />

      {/* Play/Pause overlay */}
      <AnimatePresence>
        {!isPlaying && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="rounded-full bg-black/50 p-5 backdrop-blur-sm">
              <Play className="h-10 w-10 text-white" fill="white" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top controls */}
      <div className="absolute top-14 left-4 right-4 flex items-center justify-between max-w-lg mx-auto">
        <div className="flex items-center gap-2">
          <button onClick={togglePlay} className="rounded-full bg-black/40 p-2 backdrop-blur-sm hover:bg-black/60 transition-colors">
            {isPlaying ? <Pause className="h-4 w-4 text-white" /> : <Play className="h-4 w-4 text-white" fill="white" />}
          </button>
          <button onClick={toggleMute} className="rounded-full bg-black/40 p-2 backdrop-blur-sm hover:bg-black/60 transition-colors">
            {isMuted ? <VolumeX className="h-4 w-4 text-white" /> : <Volume2 className="h-4 w-4 text-white" />}
          </button>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="rounded-full bg-black/40 p-2 backdrop-blur-sm hover:bg-black/60 transition-colors"
          >
            <MoreVertical className="h-4 w-4 text-white" />
          </button>

          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -10 }}
                className="absolute top-full right-0 mt-2 w-48 rounded-xl bg-card border border-border shadow-2xl overflow-hidden z-50"
              >
                <button onClick={handleSaveToPlaylist} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors">
                  <ListPlus className="h-4 w-4" /> প্লেলিস্টে সেভ
                </button>
                <button onClick={handleDownload} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors">
                  <Download className="h-4 w-4" /> ডাউনলোড
                </button>
                <button onClick={handleReport} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-destructive hover:bg-secondary transition-colors">
                  <Flag className="h-4 w-4" /> রিপোর্ট
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right side actions */}
      <div className="absolute right-2 sm:right-4 bottom-28 flex flex-col items-center gap-4">
        {/* Like */}
        <button onClick={() => handleReaction("like")} disabled={isLiking || authLoading} className="flex flex-col items-center group disabled:opacity-60">
          <div className={`rounded-full p-2.5 transition-all ${liked ? "bg-white/20" : "bg-black/30 group-hover:bg-black/50"} backdrop-blur-sm`}>
            <ThumbsUp className={`h-6 w-6 transition-all ${liked ? "text-white fill-white" : "text-white"}`} />
          </div>
          <span className="text-white text-[11px] font-medium mt-1">{formatCount(likeCount)}</span>
        </button>

        {/* Dislike */}
        <button onClick={() => handleReaction("dislike")} disabled={isLiking || authLoading} className="flex flex-col items-center group disabled:opacity-60">
          <div className={`rounded-full p-2.5 transition-all ${disliked ? "bg-white/20" : "bg-black/30 group-hover:bg-black/50"} backdrop-blur-sm`}>
            <ThumbsDown className={`h-6 w-6 transition-all ${disliked ? "text-white fill-white" : "text-white"}`} />
          </div>
          <span className="text-white text-[11px] font-medium mt-1">Dislike</span>
        </button>

        {/* Comments */}
        <button onClick={openComments} className="flex flex-col items-center group">
          <div className="rounded-full p-2.5 bg-black/30 group-hover:bg-black/50 backdrop-blur-sm transition-all">
            <MessageSquareText className="h-6 w-6 text-white" />
          </div>
          <span className="text-white text-[11px] font-medium mt-1">{formatCount(commentCount)}</span>
        </button>

        {/* Share */}
        <div className="relative">
          <button onClick={() => setShowShareMenu(p => !p)} className="flex flex-col items-center group">
            <div className="rounded-full p-2.5 bg-black/30 group-hover:bg-black/50 backdrop-blur-sm transition-all">
              <Share2 className="h-6 w-6 text-white" />
            </div>
            <span className="text-white text-[11px] font-medium mt-1">Share</span>
          </button>

          <AnimatePresence>
            {showShareMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, x: 10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: 10 }}
                className="absolute right-full mr-2 top-0 w-44 rounded-xl bg-card border border-border shadow-2xl overflow-hidden z-50"
              >
                <button onClick={handleShareWhatsApp} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors">
                  <span className="text-lg">💬</span> WhatsApp
                </button>
                <button onClick={handleShareMessenger} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors">
                  <span className="text-lg">📨</span> Messenger
                </button>
                <button onClick={handleCopyLink} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary transition-colors">
                  <span className="text-lg">🔗</span> লিংক কপি
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Remix */}
        <button onClick={handleRemix} className="flex flex-col items-center group">
          <div className="rounded-full p-2.5 bg-black/30 group-hover:bg-black/50 backdrop-blur-sm transition-all">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <span className="text-white text-[11px] font-medium mt-1">Remix</span>
        </button>

        {/* Creator Avatar */}
        <Link to={`/channel/${short.user_id}`} className="mt-1">
          <div className="h-9 w-9 rounded-full border-2 border-white overflow-hidden bg-primary/30">
            {short.profile?.avatar_url ? (
              <img src={short.profile.avatar_url} className="h-full w-full object-cover" alt="" />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <User className="h-4 w-4 text-white" />
              </div>
            )}
          </div>
        </Link>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-8 left-4 right-20 max-w-md">
        {/* Creator info + subscribe */}
        <div className="flex items-center gap-2 mb-2">
          <Link to={`/channel/${short.user_id}`} className="flex items-center gap-2">
            <span className="text-white font-bold text-sm drop-shadow-lg">
              @{short.profile?.username || short.profile?.display_name || "user"}
            </span>
          </Link>
          {user && user.id !== short.user_id && (
            <button
              onClick={handleSubscribe}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                subscribed
                  ? "bg-white/20 text-white backdrop-blur-sm"
                  : "bg-white text-black hover:bg-white/90"
              }`}
            >
              {subscribed ? "Subscribed" : "Subscribe"}
            </button>
          )}
        </div>

        {/* Title & Description */}
        <div onClick={() => setShowDesc(!showDesc)} className="cursor-pointer">
          <p className={`text-white text-sm drop-shadow-lg ${showDesc ? "" : "line-clamp-1"}`}>
            {short.title}
          </p>
          {short.description && (
            <p className={`text-white/80 text-xs mt-1 drop-shadow-lg ${showDesc ? "" : "line-clamp-1"}`}>
              {short.description}
            </p>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
        <motion.div
          className="h-full bg-primary"
          style={{ width: `${progress}%` }}
          transition={{ duration: 0.1, ease: "linear" }}
        />
      </div>

      {/* Comments drawer */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col justify-end"
            onClick={(e) => { if (e.target === e.currentTarget) setShowComments(false); }}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-card rounded-t-2xl max-h-[65vh] flex flex-col border-t border-border"
            >
              <div className="flex items-center justify-between p-4 border-b border-border">
                <h3 className="font-bold text-foreground text-base">Comments ({formatCount(commentCount)})</h3>
                <button onClick={() => setShowComments(false)} className="p-1.5 hover:bg-secondary rounded-full transition-colors">
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loadingComments ? (
                  <div className="flex justify-center py-8">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : comments.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquareText className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">কোনো কমেন্ট নেই। প্রথম কমেন্ট করুন!</p>
                  </div>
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
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-foreground">{c.display_name}</span>
                          <span className="text-[10px] text-muted-foreground">{timeAgo(c.created_at)}</span>
                        </div>
                        <p className="text-sm text-foreground mt-0.5">{c.text}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Comment input */}
              <div className="p-3 border-t border-border flex gap-2 bg-card">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitComment()}
                  placeholder={user ? "কমেন্ট করুন..." : "লগইন করুন"}
                  disabled={!user}
                  className="flex-1 rounded-full bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button
                  onClick={submitComment}
                  disabled={!user || !commentText.trim()}
                  className="rounded-full bg-primary p-2.5 text-primary-foreground disabled:opacity-50 hover:opacity-90 transition-opacity"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Shorts;
