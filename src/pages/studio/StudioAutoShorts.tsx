import { Scissors, Wand2, Share2, Video, Loader2, Zap, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface VideoItem {
  id: string;
  title: string;
  duration: string | null;
  video_url: string;
}

interface Clip {
  id: string;
  source_video_id: string;
  title: string;
  description: string;
  start_time_seconds: number;
  end_time_seconds: number;
  duration: string | null;
  status: string;
  views: number;
  published_short_id: string | null;
  created_at: string;
  source_title?: string;
}

const StudioAutoShorts = () => {
  const { user } = useAuth();
  const [generating, setGenerating] = useState(false);
  const [selectedVideoId, setSelectedVideoId] = useState("");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState<string | null>(null);

  const fetchVideos = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("videos")
      .select("id, title, duration, video_url")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setVideos((data as VideoItem[]) || []);
  }, [user]);

  const fetchClips = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("auto_clips" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const clipsList = (data as any[]) || [];

    // Enrich with source video titles
    if (clipsList.length > 0) {
      const videoIds = [...new Set(clipsList.map(c => c.source_video_id))];
      const { data: vData } = await supabase
        .from("videos")
        .select("id, title")
        .in("id", videoIds);
      const vMap = new Map((vData || []).map(v => [v.id, v.title]));
      clipsList.forEach(c => { c.source_title = vMap.get(c.source_video_id) || "Unknown"; });
    }

    setClips(clipsList);
  }, [user]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchVideos(), fetchClips()]);
      setLoading(false);
    };
    load();
  }, [fetchVideos, fetchClips]);

  // AI-powered clip generation using Lovable AI
  const generateClips = async () => {
    if (!selectedVideoId || !user) {
      toast.error("Please select a video first");
      return;
    }

    const video = videos.find(v => v.id === selectedVideoId);
    if (!video) return;

    setGenerating(true);
    try {
      // Parse video duration to get total seconds
      const parseDuration = (d: string | null): number => {
        if (!d) return 180;
        const parts = d.split(":").map(Number);
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return Number(d) || 180;
      };

      const totalSeconds = parseDuration(video.duration);

      // Use AI to generate clip suggestions
      const response = await supabase.functions.invoke("ai-content", {
        body: {
          prompt: `You are a video editor AI. Given a video titled "${video.title}" that is ${totalSeconds} seconds long, suggest 3 highlight clips that would make great short-form content. For each clip provide: a catchy title, start_time (in seconds), end_time (in seconds, max 60 sec clips), and a brief description. The clips should be spread across the video. Return ONLY valid JSON array like: [{"title":"...", "start_time": 0, "end_time": 45, "description":"..."}]`,
          type: "text",
        },
      });

      let clipSuggestions: any[] = [];

      if (response.data?.result) {
        try {
          const jsonMatch = response.data.result.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            clipSuggestions = JSON.parse(jsonMatch[0]);
          }
        } catch {
          // Fallback
        }
      }

      // Fallback if AI doesn't return valid clips
      if (!clipSuggestions.length) {
        const clipDuration = Math.min(45, Math.floor(totalSeconds / 4));
        clipSuggestions = [
          { title: `Best Moment – ${video.title}`, start_time: 0, end_time: clipDuration, description: "Opening highlight" },
          { title: `Highlight – ${video.title}`, start_time: Math.floor(totalSeconds * 0.4), end_time: Math.floor(totalSeconds * 0.4) + clipDuration, description: "Mid-video highlight" },
          { title: `Key Takeaway – ${video.title}`, start_time: Math.max(0, totalSeconds - clipDuration - 10), end_time: Math.min(totalSeconds, totalSeconds - 10 + clipDuration), description: "Ending highlight" },
        ];
      }

      // Insert clips into DB
      const inserts = clipSuggestions.map(c => ({
        user_id: user.id,
        source_video_id: selectedVideoId,
        title: c.title || `Clip from ${video.title}`,
        description: c.description || "",
        start_time_seconds: c.start_time || 0,
        end_time_seconds: c.end_time || 45,
        duration: formatDuration((c.end_time || 45) - (c.start_time || 0)),
        status: "ready",
      }));

      const { error } = await supabase.from("auto_clips" as any).insert(inserts as any);
      if (error) throw error;

      toast.success(`${inserts.length} clips generated!`);
      fetchClips();
    } catch (e: any) {
      toast.error(e.message || "Failed to generate clips");
    }
    setGenerating(false);
  };

  // Publish clip as a Short
  const publishToShorts = async (clip: Clip) => {
    if (!user) return;
    setPublishing(clip.id);
    try {
      const video = videos.find(v => v.id === clip.source_video_id);
      if (!video) throw new Error("Source video not found");

      // Create a short entry
      const { data: shortData, error: shortError } = await supabase
        .from("shorts")
        .insert({
          user_id: user.id,
          title: clip.title,
          description: clip.description || `Auto-generated clip from "${video.title}"`,
          video_url: video.video_url,
          duration: clip.duration,
          category: "General",
          status: "published",
        })
        .select("id")
        .single();

      if (shortError) throw shortError;

      // Update clip with published short ID
      await supabase
        .from("auto_clips" as any)
        .update({ published_short_id: shortData.id, status: "published" } as any)
        .eq("id", clip.id);

      toast.success("Published to Shorts!");
      fetchClips();
    } catch (e: any) {
      toast.error(e.message || "Failed to publish");
    }
    setPublishing(null);
  };

  // Delete clip
  const deleteClip = async (id: string) => {
    const { error } = await supabase.from("auto_clips" as any).delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      toast.success("Clip deleted");
      setClips(clips.filter(c => c.id !== id));
    }
  };

  // Share clip
  const shareClip = (clip: Clip) => {
    if (clip.published_short_id) {
      const url = `${window.location.origin}/shorts?id=${clip.published_short_id}`;
      navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    } else {
      toast.info("Publish the clip first to share");
    }
  };

  const formatDuration = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  // Stats
  const totalClips = clips.length;
  const publishedCount = clips.filter(c => c.published_short_id).length;
  const totalViews = clips.reduce((sum, c) => sum + (c.views || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Scissors className="h-6 w-6 text-primary" /> Auto Shorts Generator
        </h1>
        <p className="text-sm text-muted-foreground mt-1">AI automatically creates short clips from your long videos</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Scissors className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-1 text-xl font-bold text-foreground">{totalClips}</p>
          <p className="text-xs text-muted-foreground">Clips Generated</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Video className="mx-auto h-5 w-5 text-green-500" />
          <p className="mt-1 text-xl font-bold text-foreground">{publishedCount}</p>
          <p className="text-xs text-muted-foreground">Published to Shorts</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Zap className="mx-auto h-5 w-5 text-amber-500" />
          <p className="mt-1 text-xl font-bold text-foreground">
            {totalViews >= 1000 ? `${(totalViews / 1000).toFixed(1)}K` : totalViews}
          </p>
          <p className="text-xs text-muted-foreground">Total Clip Views</p>
        </div>
      </div>

      {/* Generate Section */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-foreground">Generate Clips</h2>
        <select
          value={selectedVideoId}
          onChange={(e) => setSelectedVideoId(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
        >
          <option value="">Select a long video...</option>
          {videos.map((v) => (
            <option key={v.id} value={v.id}>{v.title} ({v.duration || "N/A"})</option>
          ))}
        </select>
        <Button
          onClick={generateClips}
          disabled={generating || !selectedVideoId}
          className="gap-1.5"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          {generating ? "Detecting highlights..." : "Auto Generate Clips"}
        </Button>
        {videos.length === 0 && (
          <p className="text-xs text-muted-foreground">No videos found. Upload a video first to generate clips.</p>
        )}
      </div>

      {/* Generated Clips */}
      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Generated Clips</h2>
        {clips.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <Scissors className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No clips generated yet</p>
            <p className="text-xs text-muted-foreground">Select a video above and click "Auto Generate Clips"</p>
          </div>
        ) : (
          <div className="space-y-3">
            {clips.map((clip) => (
              <div key={clip.id} className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-foreground truncate">{clip.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {clip.duration || "0:45"} • {clip.views} views
                    {clip.source_title && <span className="ml-1 text-muted-foreground/60">• from "{clip.source_title}"</span>}
                  </p>
                  {clip.description && (
                    <p className="text-xs text-muted-foreground/70 mt-0.5 line-clamp-1">{clip.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    clip.status === "ready" ? "bg-green-500/10 text-green-500" :
                    clip.status === "published" ? "bg-blue-500/10 text-blue-500" :
                    "bg-amber-500/10 text-amber-500"
                  }`}>
                    {clip.status}
                  </span>

                  {clip.status === "published" ? (
                    <Button size="sm" variant="outline" onClick={() => shareClip(clip)} className="gap-1">
                      <ExternalLink className="h-3.5 w-3.5" /> View
                    </Button>
                  ) : clip.status === "ready" ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => shareClip(clip)} className="gap-1">
                        <Share2 className="h-3.5 w-3.5" /> Share
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => publishToShorts(clip)}
                        disabled={publishing === clip.id}
                        className="gap-1"
                      >
                        {publishing === clip.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />}
                        Publish to Shorts
                      </Button>
                    </>
                  ) : null}

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteClip(clip.id)}
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioAutoShorts;
