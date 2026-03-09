import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ThumbsUp, ThumbsDown, Share2, BookmarkPlus, Clock, ListVideo, MoreHorizontal, Send, Flag, BadgeCheck, Trash2, Subtitles, Sparkles, Download, Loader2, Users, Heart, Copy, ExternalLink, Rocket } from "lucide-react";
import { motion } from "framer-motion";
import Layout from "@/components/Layout";
import VideoCard from "@/components/VideoCard";
import VideoPlayer from "@/components/VideoPlayer";
import AddToPlaylistModal from "@/components/AddToPlaylistModal";
import DonateModal from "@/components/DonateModal";
import { type Video } from "@/data/mockVideos";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAISubtitles } from "@/hooks/useAIFeatures";
import { useAdvancedFeatures } from "@/hooks/useAdvancedFeatures";
import VideoReactions from "@/components/VideoReactions";
import TimelineComments from "@/components/TimelineComments";
import BoostModal from "@/components/BoostModal";
import ReportModal from "@/components/ReportModal";
import BannerAd from "@/components/BannerAd";

const formatTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return `${months} months ago`;
};

interface DBComment {
  id: string;
  user_id: string;
  text: string;
  created_at: string;
  display_name?: string;
  avatar_url?: string;
}

const Watch = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [video, setVideo] = useState<Video | null>(null);
  const [videoOwnerId, setVideoOwnerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [userReaction, setUserReaction] = useState<"like" | "dislike" | null>(null);
  const [likeCount, setLikeCount] = useState(0);
  const [dislikeCount, setDislikeCount] = useState(0);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<DBComment[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([]);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [inWatchLater, setInWatchLater] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [subtitleVtt, setSubtitleVtt] = useState<string | null>(null);
  const [subtitleLang, setSubtitleLang] = useState("en");
  const [showDonate, setShowDonate] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showBoost, setShowBoost] = useState(false);
  const [currentVideoTime, setCurrentVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const { generateSubtitles, generating: subGenerating, enabled: subEnabled } = useAISubtitles();
  const { features } = useAdvancedFeatures();

  // Close more menu on outside click
  useEffect(() => {
    if (!showMoreMenu) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-more-menu]")) {
        setShowMoreMenu(false);
      }
    };
    // Delay to avoid catching the same click that opened it
    const timeout = setTimeout(() => {
      document.addEventListener("click", handler);
    }, 0);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("click", handler);
    };
  }, [showMoreMenu]);

  // Fetch video, reactions, comments
  useEffect(() => {
    if (!id) return;

    const fetchAll = async () => {
      // Video
      const { data } = await supabase.from("videos").select("*").eq("id", id).maybeSingle();
      if (!data) { setLoading(false); return; }

      setVideoOwnerId(data.user_id);
      const [profileRes, subCountRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", data.user_id).maybeSingle(),
        supabase.rpc("get_subscriber_count", { _user_id: data.user_id }),
      ]);
      const profile = profileRes.data;
      setSubscriberCount(subCountRes.data || 0);

      // Check if current user is subscribed & watch later
      if (user) {
        const [subRes, wlRes] = await Promise.all([
          supabase.from("channel_subscriptions").select("id").eq("subscriber_id", user.id).eq("channel_id", data.user_id).maybeSingle(),
          supabase.from("watch_later").select("id").eq("user_id", user.id).eq("video_id", id).maybeSingle(),
        ]);
        setIsSubscribed(!!subRes.data);
        setInWatchLater(!!wlRes.data);
      }

      setVideo({
        id: data.id,
        title: data.title,
        thumbnail: data.thumbnail_url || "/placeholder.svg",
        duration: data.duration || "0:00",
        views: `${data.views} views`,
        uploadedAt: formatTimeAgo(data.created_at),
        channel: profile?.display_name || "Unknown",
        channelAvatar: profile?.avatar_url || "/placeholder.svg",
        likes: data.likes,
        description: data.description || "",
        category: data.category || "Uncategorized",
        videoUrl: data.video_url,
        isVerified: profile?.is_verified || false,
      });

      // Increment views & track watch history
      await supabase.from("videos").update({ views: data.views + 1 }).eq("id", id);
      if (user) {
        await supabase.from("watch_history").insert({ user_id: user.id, video_id: id } as any);
      }

      // Reactions count
      const { data: reactions } = await supabase.from("video_reactions").select("reaction").eq("video_id", id);
      const likes = (reactions || []).filter((r: any) => r.reaction === "like").length;
      const dislikes = (reactions || []).filter((r: any) => r.reaction === "dislike").length;
      setLikeCount(likes);
      setDislikeCount(dislikes);

      // Current user's reaction
      if (user) {
        const { data: myReaction } = await supabase
          .from("video_reactions")
          .select("reaction")
          .eq("video_id", id)
          .eq("user_id", user.id)
          .maybeSingle();
        setUserReaction(myReaction?.reaction as any || null);
      }

      // Comments
      await fetchComments();

      // Related videos
      const { data: related } = await supabase.from("videos").select("*").neq("id", id).eq("status", "published").limit(4);
      const relUserIds = [...new Set((related || []).map((v) => v.user_id))];
      const { data: relProfiles } = relUserIds.length > 0
        ? await supabase.from("profiles").select("*").in("user_id", relUserIds)
        : { data: [] };
      const profMap = Object.fromEntries((relProfiles || []).map((p) => [p.user_id, p]));
      setRelatedVideos((related || []).map((v) => ({
        id: v.id, title: v.title,
        thumbnail: v.thumbnail_url || "/placeholder.svg",
        duration: v.duration || "0:00",
        views: `${v.views} views`,
        uploadedAt: formatTimeAgo(v.created_at),
        channel: profMap[v.user_id]?.display_name || "Unknown",
        channelAvatar: profMap[v.user_id]?.avatar_url || "/placeholder.svg",
        likes: v.likes, description: v.description || "",
        category: v.category || "Uncategorized", videoUrl: v.video_url,
      })));

      setLoading(false);
    };
    fetchAll();
  }, [id, user]);

  const fetchComments = useCallback(async () => {
    if (!id) return;
    const { data: cmts } = await supabase
      .from("video_comments")
      .select("*")
      .eq("video_id", id)
      .order("created_at", { ascending: false });

    if (cmts && cmts.length > 0) {
      const userIds = [...new Set(cmts.map((c: any) => c.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("user_id, display_name, avatar_url").in("user_id", userIds);
      const pMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p]));
      setComments(cmts.map((c: any) => ({
        ...c,
        display_name: pMap[c.user_id]?.display_name || "User",
        avatar_url: pMap[c.user_id]?.avatar_url,
      })));
    } else {
      setComments([]);
    }
  }, [id]);

  const handleReaction = async (type: "like" | "dislike") => {
    if (!user) { toast.error("লাইক/ডিসলাইক করতে লগইন করুন"); navigate("/login"); return; }
    if (!id) return;

    if (userReaction === type) {
      // Remove reaction
      await supabase.from("video_reactions").delete().eq("video_id", id).eq("user_id", user.id);
      if (type === "like") setLikeCount((c) => c - 1);
      else setDislikeCount((c) => c - 1);
      setUserReaction(null);
    } else if (userReaction) {
      // Switch reaction
      await supabase.from("video_reactions").update({ reaction: type } as any).eq("video_id", id).eq("user_id", user.id);
      if (type === "like") { setLikeCount((c) => c + 1); setDislikeCount((c) => c - 1); }
      else { setDislikeCount((c) => c + 1); setLikeCount((c) => c - 1); }
      setUserReaction(type);
    } else {
      // New reaction
      await supabase.from("video_reactions").insert({ video_id: id, user_id: user.id, reaction: type } as any);
      if (type === "like") setLikeCount((c) => c + 1);
      else setDislikeCount((c) => c + 1);
      setUserReaction(type);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    if (!user) { toast.error("কমেন্ট করতে লগইন করুন"); navigate("/login"); return; }
    if (comment.trim().length > 1000) { toast.error("কমেন্ট ১০০০ অক্ষরের বেশি হতে পারবে না"); return; }

    const { error } = await supabase.from("video_comments").insert({
      video_id: id, user_id: user.id, text: comment.trim(),
    } as any);

    if (error) { toast.error("কমেন্ট করতে সমস্যা হয়েছে"); return; }
    setComment("");
    await fetchComments();
  };

  const handleDeleteComment = async (commentId: string) => {
    await supabase.from("video_comments").delete().eq("id", commentId);
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    toast.success("কমেন্ট ডিলিট হয়েছে");
  };

  const handleCopyrightReport = async () => {
    if (!user || !reportReason.trim() || !id || !videoOwnerId) return;
    const { error } = await supabase.from("copyright_strikes").insert({
      video_id: id,
      reporter_id: user.id,
      reported_user_id: videoOwnerId,
      reason: reportReason.trim(),
      status: "pending",
    });
    if (error) {
      toast.error("রিপোর্ট সাবমিট করতে সমস্যা হয়েছে");
      return;
    }
    toast.success("Copyright report submitted! Our team will review it.");
    setShowReport(false);
    setReportReason("");
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex h-[60vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      </Layout>
    );
  }

  if (!video) {
    return (
      <Layout>
        <div className="flex h-[60vh] items-center justify-center">
          <p className="text-lg text-muted-foreground">Video not found</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout fullWidth>
      <div className="mx-auto max-w-[1800px] px-4 py-4 lg:flex lg:gap-6 lg:px-6">
        <div className="flex-1 min-w-0">
          {/* Banner Ad Above Player */}
          <BannerAd placement="video_above" className="mb-3" />

          {/* Video Player */}
          <VideoPlayer src={video.videoUrl || ""} poster={video.thumbnail} title={video.title} description={video.description} subtitleVtt={subtitleVtt} videoId={id} onTimeUpdate={(t, d) => { setCurrentVideoTime(t); setVideoDuration(d); }} />

          {/* Banner Ad Below Player */}
          <BannerAd placement="video_below" className="mt-3" />

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <h1 className="font-heading text-lg font-bold text-foreground md:text-xl break-words">{video.title}</h1>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link to={`/channel/${videoOwnerId}`}>
                  <img src={video.channelAvatar} alt={video.channel} className="h-10 w-10 rounded-full bg-secondary object-cover" />
                </Link>
                <div>
                  <div className="flex items-center gap-1">
                    <Link to={`/channel/${videoOwnerId}`} className="text-sm font-semibold text-foreground hover:text-primary">{video.channel}</Link>
                    {video.isVerified && <BadgeCheck className="h-4 w-4 text-blue-400" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{subscriberCount.toLocaleString()} subscribers</p>
                </div>
                {user && videoOwnerId && user.id !== videoOwnerId && (
                  <button
                    onClick={async () => {
                      if (isSubscribed) {
                        await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", videoOwnerId);
                        setIsSubscribed(false);
                        setSubscriberCount((c) => c - 1);
                      } else {
                        await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: videoOwnerId });
                        setIsSubscribed(true);
                        setSubscriberCount((c) => c + 1);
                      }
                    }}
                    className={`ml-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      isSubscribed ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {isSubscribed ? "Subscribed" : "Subscribe"}
                  </button>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleReaction("like")}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    userReaction === "like" ? "bg-primary/20 text-primary" : "bg-secondary text-secondary-foreground hover:bg-muted"
                  }`}
                >
                  <ThumbsUp className={`h-4 w-4 ${userReaction === "like" ? "fill-current" : ""}`} />
                  {likeCount.toLocaleString()}
                </button>
                <button
                  onClick={() => handleReaction("dislike")}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    userReaction === "dislike" ? "bg-destructive/20 text-destructive" : "bg-secondary text-secondary-foreground hover:bg-muted"
                  }`}
                >
                  <ThumbsDown className={`h-4 w-4 ${userReaction === "dislike" ? "fill-current" : ""}`} />
                  {dislikeCount > 0 ? dislikeCount.toLocaleString() : ""}
                </button>
                <button
                  onClick={async () => {
                    if (!user) { toast.error("লগইন করুন"); navigate("/login"); return; }
                    if (inWatchLater) {
                      await supabase.from("watch_later").delete().eq("user_id", user.id).eq("video_id", id);
                      setInWatchLater(false);
                      toast.success("Watch Later থেকে সরানো হয়েছে");
                    } else {
                      await supabase.from("watch_later").insert({ user_id: user.id, video_id: id });
                      setInWatchLater(true);
                      toast.success("Watch Later এ যোগ হয়েছে");
                    }
                  }}
                  className={`hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors sm:flex ${
                    inWatchLater ? "bg-primary/20 text-primary" : "bg-secondary text-secondary-foreground hover:bg-muted"
                  }`}
                >
                  <Clock className={`h-4 w-4 ${inWatchLater ? "fill-current" : ""}`} /> {inWatchLater ? "Saved" : "Watch Later"}
                </button>
                <button
                  onClick={() => {
                    if (!user) { toast.error("লগইন করুন"); navigate("/login"); return; }
                    setShowPlaylistModal(true);
                  }}
                  className="hidden items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted sm:flex"
                >
                  <ListVideo className="h-4 w-4" /> Playlist
                </button>
                {user && (
                  <button onClick={() => setShowReport(!showReport)} className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-destructive/20 hover:text-destructive">
                    <Flag className="h-4 w-4" />
                  </button>
                )}
                {features.watch_party && (
                  <Link to={`/create-watch-party`} className="hidden items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted sm:flex">
                    <Users className="h-4 w-4" /> Watch Party
                  </Link>
                )}
                {features.offline_download && video.videoUrl && (
                  <a href={video.videoUrl} download={`${video.title}.mp4`} target="_blank" rel="noopener noreferrer"
                    className="hidden items-center gap-1.5 rounded-full bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted sm:flex"
                    onClick={() => toast.success("Download started!")}>
                    <Download className="h-4 w-4" /> Download
                  </a>
                )}
                {features.creator_crowdfunding && videoOwnerId && user?.id !== videoOwnerId && (
                  <button onClick={() => setShowDonate(true)} className="hidden items-center gap-1.5 rounded-full bg-pink-500/10 px-3 py-2 text-sm font-medium text-pink-500 transition-colors hover:bg-pink-500/20 sm:flex">
                    <Heart className="h-4 w-4" /> Support
                  </button>
                )}
                {user && videoOwnerId && user.id === videoOwnerId && (
                  <button onClick={() => setShowBoost(true)} className="hidden items-center gap-1.5 rounded-full bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 sm:flex">
                    <Rocket className="h-4 w-4" /> Boost
                  </button>
                )}
                <div className="relative" data-more-menu>
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowMoreMenu(!showMoreMenu); }}
                    className="flex items-center justify-center rounded-full bg-secondary p-2 text-secondary-foreground transition-colors hover:bg-muted"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                  {showMoreMenu && (
                    <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          toast.success("Link copied!");
                          setShowMoreMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
                      >
                        <Copy className="h-4 w-4" /> Copy Link
                      </button>
                      <button
                        onClick={() => {
                          if (navigator.share) {
                            navigator.share({ title: video.title, url: window.location.href });
                          } else {
                            navigator.clipboard.writeText(window.location.href);
                            toast.success("Link copied!");
                          }
                          setShowMoreMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
                      >
                        <Share2 className="h-4 w-4" /> Share
                      </button>
                      {/* Mobile-only: Watch Later & Playlist */}
                      <button
                        onClick={async () => {
                          if (!user) { toast.error("লগইন করুন"); navigate("/login"); return; }
                          if (inWatchLater) {
                            await supabase.from("watch_later").delete().eq("user_id", user.id).eq("video_id", id);
                            setInWatchLater(false);
                            toast.success("Watch Later থেকে সরানো হয়েছে");
                          } else {
                            await supabase.from("watch_later").insert({ user_id: user.id, video_id: id });
                            setInWatchLater(true);
                            toast.success("Watch Later এ যোগ হয়েছে");
                          }
                          setShowMoreMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors sm:hidden"
                      >
                        <Clock className="h-4 w-4" /> {inWatchLater ? "Remove from Watch Later" : "Watch Later"}
                      </button>
                      <button
                        onClick={() => {
                          if (!user) { toast.error("লগইন করুন"); navigate("/login"); return; }
                          setShowPlaylistModal(true);
                          setShowMoreMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors sm:hidden"
                      >
                        <ListVideo className="h-4 w-4" /> Add to Playlist
                      </button>
                      {features.offline_download && video.videoUrl && (
                        <a
                          href={video.videoUrl}
                          download={`${video.title}.mp4`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => { toast.success("Download started!"); setShowMoreMenu(false); }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary transition-colors sm:hidden"
                        >
                          <Download className="h-4 w-4" /> Download
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Copyright report */}
            {showReport && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 rounded-xl border border-destructive/50 bg-destructive/10 p-4">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-destructive" />
                  <h3 className="text-sm font-bold text-foreground">Report Copyright Violation</h3>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">3 confirmed copyright strikes will result in a channel ban.</p>
                <textarea value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="Describe the copyright violation..." className="mt-3 w-full rounded-lg border border-border bg-secondary p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" rows={3} maxLength={1000} />
                <div className="mt-2 flex gap-2">
                  <button onClick={handleCopyrightReport} className="rounded-full bg-destructive px-4 py-1.5 text-sm font-medium text-destructive-foreground hover:opacity-90">Submit Report</button>
                  <button onClick={() => { setShowReport(false); setReportReason(""); }} className="rounded-full bg-secondary px-4 py-1.5 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
                </div>
              </motion.div>
            )}

            {/* Description */}
            <div className="mt-4 rounded-xl bg-secondary p-4">
              <div className="flex gap-2 text-sm text-muted-foreground">
                <span>{video.views}</span><span>·</span><span>{video.uploadedAt}</span>
              </div>
              <p className="mt-2 text-sm text-foreground leading-relaxed">{video.description}</p>
            </div>

            {/* AI Subtitles */}
            {subEnabled && (
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-secondary p-3">
                <Subtitles className="h-5 w-5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">AI Subtitles</p>
                  <p className="text-[10px] text-muted-foreground">Auto-generated captions powered by AI</p>
                </div>
                <select
                  value={subtitleLang}
                  onChange={(e) => setSubtitleLang(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground"
                >
                  <option value="en">English</option>
                  <option value="bn">Bengali</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                  <option value="ar">Arabic</option>
                </select>
                <button
                  onClick={async () => {
                    if (!id) return;
                    const vtt = await generateSubtitles(id, video.videoUrl, subtitleLang);
                    if (vtt) {
                      setSubtitleVtt(vtt);
                      toast.success("Subtitles generated!");
                    } else {
                      toast.error("Failed to generate subtitles");
                    }
                  }}
                  disabled={subGenerating}
                  className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {subGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  {subtitleVtt ? "Regenerate" : "Generate"}
                </button>
                {subtitleVtt && (
                  <>
                    <button
                      onClick={() => setSubtitleVtt(null)}
                      className="rounded-full bg-secondary px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Off
                    </button>
                    <button
                      onClick={() => {
                        const blob = new Blob([subtitleVtt], { type: "text/vtt" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `subtitles-${subtitleLang}.vtt`;
                        a.click();
                      }}
                      className="rounded-full bg-secondary p-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Real-time reactions */}
            {id && (
              <div className="mt-4">
                <VideoReactions videoId={id} />
              </div>
            )}

            {/* Timeline Comments */}
            {id && (
              <TimelineComments
                videoId={id}
                currentTime={currentVideoTime}
                duration={videoDuration}
                onSeek={(t) => {
                  const vid = document.querySelector("video");
                  if (vid) { vid.currentTime = t; vid.play(); }
                }}
              />
            )}
            {/* Comments */}
            <div className="mt-6">
              <h2 className="font-heading text-base font-bold text-foreground">{comments.length} Comments</h2>

              <form onSubmit={handleComment} className="mt-4 flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {user ? (user.email || "U")[0].toUpperCase() : "?"}
                </div>
                <div className="flex flex-1 items-center gap-2 border-b border-border pb-1">
                  <input
                    type="text"
                    placeholder={user ? "Add a comment..." : "কমেন্ট করতে লগইন করুন..."}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                    maxLength={1000}
                    disabled={!user}
                  />
                  {comment && (
                    <button type="submit" className="rounded-full bg-primary p-1.5 text-primary-foreground transition-opacity hover:opacity-90">
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </form>

              <div className="mt-4 flex flex-col gap-4 pb-8">
                {comments.map((c) => (
                  <div key={c.id} className="group flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground overflow-hidden">
                      {c.avatar_url ? (
                        <img src={c.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        (c.display_name || "U")[0].toUpperCase()
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{c.display_name || "User"}</span>
                        <span className="text-xs text-muted-foreground">{formatTimeAgo(c.created_at)}</span>
                        {user && c.user_id === user.id && (
                          <button
                            onClick={() => handleDeleteComment(c.id)}
                            className="ml-auto opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-foreground">{c.text}</p>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-sm text-muted-foreground py-4 text-center">এখনো কোনো কমেন্ট নেই। প্রথম কমেন্ট করুন!</p>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="mt-6 w-full shrink-0 lg:mt-0 lg:w-[380px]">
          <h2 className="mb-4 font-heading text-base font-bold text-foreground">Up Next</h2>
          <div className="flex flex-col gap-3">
            {relatedVideos.map((v) => (
              <Link key={v.id} to={`/watch/${v.id}`} className="group flex gap-3">
                <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  <img src={v.thumbnail} alt={v.title} className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105" />
                  <span className="absolute bottom-1 right-1 rounded bg-background/90 px-1 py-0.5 text-[10px] font-medium text-foreground">{v.duration}</span>
                </div>
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary transition-colors">{v.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{v.channel}</p>
                  <p className="text-xs text-muted-foreground">{v.views}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
      {id && <AddToPlaylistModal videoId={id} open={showPlaylistModal} onClose={() => setShowPlaylistModal(false)} />}
      {videoOwnerId && <DonateModal creatorId={videoOwnerId} creatorName={video.channel} isOpen={showDonate} onClose={() => setShowDonate(false)} />}
      {video && id && <BoostModal open={showBoost} onClose={() => setShowBoost(false)} contentType="video" contentId={id} contentTitle={video.title} />}
    </Layout>
  );
};

export default Watch;
