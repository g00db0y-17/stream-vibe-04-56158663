import { useState, useEffect, useRef, useCallback } from "react";
import { Scissors, Type, Music, Image, Play, Pause, Save, Upload, RotateCcw, Redo, Loader2, Trash2, Check, X, Volume2, VolumeX } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface VideoItem {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  duration: string | null;
  description: string | null;
  category: string;
}

interface TextOverlay {
  id: string;
  text: string;
  font: string;
  size: number;
  color: string;
  x: number;
  y: number;
  startTime: number;
  endTime: number;
}

const StudioVideoEditor = () => {
  const { user } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  // Playback
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  // Trim
  const [trimStart, setTrimStart] = useState("00:00:00");
  const [trimEnd, setTrimEnd] = useState("00:00:00");

  // Text overlays
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([]);
  const [newText, setNewText] = useState("");
  const [textFont, setTextFont] = useState("Sans Serif");
  const [textSize, setTextSize] = useState(24);
  const [textColor, setTextColor] = useState("#ffffff");

  // Audio
  const [audioTracks, setAudioTracks] = useState<any[]>([]);
  const [addedTracks, setAddedTracks] = useState<string[]>([]);
  const [audioPlaying, setAudioPlaying] = useState<string | null>(null);

  // Thumbnail
  const [thumbnailFrames, setThumbnailFrames] = useState<string[]>([]);
  const [selectedThumb, setSelectedThumb] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Fetch user videos
  const fetchVideos = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("videos")
      .select("id, title, video_url, thumbnail_url, duration, description, category")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setVideos(data || []);
    setLoading(false);
  }, [user]);

  // Fetch audio library
  const fetchAudio = useCallback(async () => {
    const { data } = await supabase
      .from("audio_library")
      .select("*")
      .eq("is_active", true)
      .limit(10);
    setAudioTracks(data || []);
  }, []);

  useEffect(() => {
    fetchVideos();
    fetchAudio();
  }, [fetchVideos, fetchAudio]);

  // Video events
  const handleTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const d = videoRef.current.duration;
      setDuration(d);
      setTrimEnd(formatTime(d));
      // Generate thumbnail frames
      generateFrames(d);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (playing) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setPlaying(!playing);
  };

  const seekTo = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const skipBack = () => seekTo(Math.max(0, currentTime - 5));
  const skipForward = () => seekTo(Math.min(duration, currentTime + 5));

  // Time formatting
  const formatTime = (s: number): string => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const parseTime = (t: string): number => {
    const parts = t.split(":").map(Number);
    return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
  };

  // Generate thumbnail frames at intervals
  const generateFrames = async (dur: number) => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const frames: string[] = [];
    const numFrames = 6;
    const interval = dur / (numFrames + 1);

    for (let i = 1; i <= numFrames; i++) {
      const time = interval * i;
      await new Promise<void>((resolve) => {
        videoRef.current!.currentTime = time;
        const onSeeked = () => {
          canvas.width = 320;
          canvas.height = 180;
          ctx.drawImage(videoRef.current!, 0, 0, 320, 180);
          frames.push(canvas.toDataURL("image/jpeg", 0.7));
          videoRef.current!.removeEventListener("seeked", onSeeked);
          resolve();
        };
        videoRef.current!.addEventListener("seeked", onSeeked);
      });
    }
    setThumbnailFrames(frames);
    videoRef.current.currentTime = 0;
  };

  // Add text overlay
  const addTextOverlay = () => {
    if (!newText.trim()) return;
    const overlay: TextOverlay = {
      id: crypto.randomUUID(),
      text: newText,
      font: textFont,
      size: textSize,
      color: textColor,
      x: 50,
      y: 50,
      startTime: currentTime,
      endTime: Math.min(currentTime + 5, duration),
    };
    setTextOverlays([...textOverlays, overlay]);
    setNewText("");
    toast.success("Text overlay added");
  };

  const removeOverlay = (id: string) => {
    setTextOverlays(textOverlays.filter((o) => o.id !== id));
  };

  // Toggle audio track
  const toggleTrack = (trackId: string) => {
    if (addedTracks.includes(trackId)) {
      setAddedTracks(addedTracks.filter((t) => t !== trackId));
      toast.info("Track removed");
    } else {
      setAddedTracks([...addedTracks, trackId]);
      toast.success("Track added to timeline");
    }
  };

  // Save thumbnail
  const saveThumbnail = async () => {
    if (!selectedVideo || !selectedThumb) return;
    setSaving(true);
    try {
      // Convert dataURL to blob
      const res = await fetch(selectedThumb);
      const blob = await res.blob();
      const filename = `${user!.id}/${selectedVideo.id}-thumb-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from("thumbnails")
        .upload(filename, blob, { contentType: "image/jpeg", upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("thumbnails").getPublicUrl(filename);

      await supabase
        .from("videos")
        .update({ thumbnail_url: urlData.publicUrl })
        .eq("id", selectedVideo.id);

      toast.success("Thumbnail updated!");
    } catch (e: any) {
      toast.error(e.message || "Failed to save thumbnail");
    }
    setSaving(false);
  };

  // Save & publish (update metadata)
  const handleSave = async () => {
    if (!selectedVideo) return;
    setSaving(true);
    try {
      const updates: any = {};

      // If thumbnail selected, save it
      if (selectedThumb) {
        const res = await fetch(selectedThumb);
        const blob = await res.blob();
        const filename = `${user!.id}/${selectedVideo.id}-thumb-${Date.now()}.jpg`;
        await supabase.storage.from("thumbnails").upload(filename, blob, { contentType: "image/jpeg", upsert: true });
        const { data: urlData } = supabase.storage.from("thumbnails").getPublicUrl(filename);
        updates.thumbnail_url = urlData.publicUrl;
      }

      // Calculate trimmed duration
      const start = parseTime(trimStart);
      const end = parseTime(trimEnd);
      if (end > start && end <= duration) {
        const trimmedDuration = end - start;
        updates.duration = formatTime(trimmedDuration);
      }

      updates.status = "published";

      const { error } = await supabase
        .from("videos")
        .update(updates)
        .eq("id", selectedVideo.id);

      if (error) throw error;
      toast.success("Video saved & published!");
    } catch (e: any) {
      toast.error(e.message || "Save failed");
    }
    setSaving(false);
  };

  // Split at position
  const splitAtPosition = () => {
    const timeStr = formatTime(currentTime);
    setTrimEnd(timeStr);
    toast.success(`Split point set at ${timeStr}`);
  };

  // Volume
  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !muted;
      setMuted(!muted);
    }
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    if (videoRef.current) videoRef.current.volume = val;
  };

  // Timeline click
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    seekTo(ratio * duration);
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Video Editor</h1>
      <p className="mt-1 text-sm text-muted-foreground">Edit videos directly before publishing</p>

      <canvas ref={canvasRef} className="hidden" />

      <div className="mt-6 space-y-4">
        {/* Video Preview */}
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-card">
          {selectedVideo ? (
            <div className="relative h-full w-full">
              <video
                ref={videoRef}
                src={selectedVideo.video_url}
                className="h-full w-full object-contain bg-black"
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={() => setPlaying(false)}
                crossOrigin="anonymous"
              />
              {/* Text overlays preview */}
              {textOverlays
                .filter((o) => currentTime >= o.startTime && currentTime <= o.endTime)
                .map((o) => (
                  <div
                    key={o.id}
                    className="pointer-events-none absolute"
                    style={{
                      left: `${o.x}%`,
                      top: `${o.y}%`,
                      transform: "translate(-50%, -50%)",
                      fontFamily: o.font === "Serif" ? "serif" : o.font === "Monospace" ? "monospace" : "sans-serif",
                      fontSize: `${o.size}px`,
                      color: o.color,
                      textShadow: "2px 2px 4px rgba(0,0,0,0.8)",
                      fontWeight: 700,
                    }}
                  >
                    {o.text}
                  </div>
                ))}

              {/* Change video button */}
              <button
                onClick={() => setShowPicker(true)}
                className="absolute right-3 top-3 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/80 backdrop-blur-sm"
              >
                Change Video
              </button>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center bg-muted/30">
              <div className="text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-3 text-sm text-muted-foreground">Select a video to edit</p>
                <button
                  onClick={() => { fetchVideos(); setShowPicker(true); }}
                  className="mt-3 rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Choose Video
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Video Picker Modal */}
        {showPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowPicker(false)}>
            <div className="mx-4 w-full max-w-lg rounded-2xl border border-border bg-card p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-foreground">Select Video</h3>
                <button onClick={() => setShowPicker(false)} className="rounded-full p-1 hover:bg-secondary">
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : videos.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No videos found. Upload a video first.
                </p>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {videos.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSelectedVideo(v);
                        setShowPicker(false);
                        setTextOverlays([]);
                        setAddedTracks([]);
                        setSelectedThumb(null);
                        setThumbnailFrames([]);
                        setTrimStart("00:00:00");
                        setPlaying(false);
                        setCurrentTime(0);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left hover:bg-secondary/50 transition-colors"
                    >
                      <div className="h-16 w-28 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                        {v.thumbnail_url ? (
                          <img src={v.thumbnail_url} alt={v.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center"><Play className="h-5 w-5 text-muted-foreground" /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{v.title}</p>
                        <p className="text-xs text-muted-foreground">{v.duration || "Unknown"} • {v.category}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {selectedVideo && (
          <>
            {/* Playback Controls */}
            <div className="flex items-center justify-center gap-3">
              <button onClick={skipBack} className="rounded-full p-2 hover:bg-secondary">
                <RotateCcw className="h-4 w-4 text-muted-foreground" />
              </button>
              <button
                onClick={togglePlay}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90"
              >
                {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </button>
              <button onClick={skipForward} className="rounded-full p-2 hover:bg-secondary">
                <Redo className="h-4 w-4 text-muted-foreground" />
              </button>
              <div className="ml-4 flex items-center gap-2">
                <button onClick={toggleMute} className="rounded-full p-1 hover:bg-secondary">
                  {muted ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-muted-foreground" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-20 accent-primary"
                />
              </div>
            </div>

            {/* Timeline */}
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="mb-3 text-xs font-medium text-muted-foreground">TIMELINE</p>
              <div
                className="relative h-12 cursor-pointer rounded-lg bg-muted/30"
                onClick={handleTimelineClick}
              >
                {/* Trim region */}
                {duration > 0 && (
                  <div
                    className="absolute inset-y-0 rounded bg-primary/20 border border-primary/40"
                    style={{
                      left: `${(parseTime(trimStart) / duration) * 100}%`,
                      right: `${100 - (parseTime(trimEnd) / duration) * 100}%`,
                    }}
                  />
                )}
                {/* Playhead */}
                {duration > 0 && (
                  <div
                    className="absolute bottom-0 top-0 w-0.5 bg-primary transition-all"
                    style={{ left: `${(currentTime / duration) * 100}%` }}
                  />
                )}
                {/* Text overlay markers */}
                {textOverlays.map((o) =>
                  duration > 0 ? (
                    <div
                      key={o.id}
                      className="absolute bottom-0 h-2 rounded-full bg-accent"
                      style={{
                        left: `${(o.startTime / duration) * 100}%`,
                        width: `${((o.endTime - o.startTime) / duration) * 100}%`,
                      }}
                    />
                  ) : null
                )}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>{formatTime(0)}</span>
                <span className="font-medium text-foreground">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Editing Tools */}
            <Tabs defaultValue="trim" className="mt-2">
              <TabsList className="bg-secondary">
                <TabsTrigger value="trim" className="gap-1.5"><Scissors className="h-3.5 w-3.5" /> Trim</TabsTrigger>
                <TabsTrigger value="text" className="gap-1.5"><Type className="h-3.5 w-3.5" /> Text</TabsTrigger>
                <TabsTrigger value="audio" className="gap-1.5"><Music className="h-3.5 w-3.5" /> Audio</TabsTrigger>
                <TabsTrigger value="thumbnail" className="gap-1.5"><Image className="h-3.5 w-3.5" /> Thumbnail</TabsTrigger>
              </TabsList>

              <TabsContent value="trim" className="mt-4 space-y-4">
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold text-foreground">Trim & Cut</h3>
                  <p className="mt-1 text-xs text-muted-foreground">Set start and end points to trim your video</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-muted-foreground">Start Time</label>
                      <div className="flex gap-2 mt-1">
                        <input
                          type="text"
                          value={trimStart}
                          onChange={(e) => setTrimStart(e.target.value)}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                        />
                        <button
                          onClick={() => setTrimStart(formatTime(currentTime))}
                          className="rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-secondary whitespace-nowrap"
                        >
                          Set Current
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">End Time</label>
                      <div className="flex gap-2 mt-1">
                        <input
                          type="text"
                          value={trimEnd}
                          onChange={(e) => setTrimEnd(e.target.value)}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                        />
                        <button
                          onClick={() => setTrimEnd(formatTime(currentTime))}
                          className="rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-secondary whitespace-nowrap"
                        >
                          Set Current
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Trimmed duration: {formatTime(Math.max(0, parseTime(trimEnd) - parseTime(trimStart)))}</span>
                  </div>
                  <button
                    onClick={splitAtPosition}
                    className="mt-4 rounded-full bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground"
                  >
                    Split at Current Position
                  </button>
                </div>
              </TabsContent>

              <TabsContent value="text" className="mt-4 space-y-4">
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold text-foreground">Text Overlay</h3>
                  <textarea
                    placeholder="Enter text to overlay..."
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    className="mt-3 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
                    rows={2}
                  />
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <select
                      value={textFont}
                      onChange={(e) => setTextFont(e.target.value)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                    >
                      <option>Sans Serif</option>
                      <option>Serif</option>
                      <option>Monospace</option>
                    </select>
                    <input
                      type="number"
                      value={textSize}
                      onChange={(e) => setTextSize(Number(e.target.value))}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                      placeholder="Font size"
                      min={12}
                      max={72}
                    />
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="h-10 w-full rounded-lg border border-border"
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Appears at {formatTime(currentTime)} – {formatTime(Math.min(currentTime + 5, duration))}
                  </p>
                  <button
                    onClick={addTextOverlay}
                    disabled={!newText.trim()}
                    className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    Add Text
                  </button>

                  {textOverlays.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-border pt-4">
                      <p className="text-xs font-medium text-muted-foreground">ADDED OVERLAYS</p>
                      {textOverlays.map((o) => (
                        <div key={o.id} className="flex items-center justify-between rounded-lg border border-border p-2">
                          <div>
                            <p className="text-sm font-medium text-foreground">"{o.text}"</p>
                            <p className="text-xs text-muted-foreground">
                              {formatTime(o.startTime)} – {formatTime(o.endTime)} • {o.font} {o.size}px
                            </p>
                          </div>
                          <button onClick={() => removeOverlay(o.id)} className="rounded-full p-1.5 hover:bg-destructive/10">
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="audio" className="mt-4 space-y-4">
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold text-foreground">Background Music</h3>
                  <p className="mt-1 text-xs text-muted-foreground">Add royalty-free music from the audio library</p>
                  <div className="mt-4 space-y-2">
                    {audioTracks.length === 0 ? (
                      <div className="py-6 text-center">
                        <Music className="mx-auto h-8 w-8 text-muted-foreground" />
                        <p className="mt-2 text-sm text-muted-foreground">No audio tracks available</p>
                        <p className="text-xs text-muted-foreground">Admin needs to add tracks to the audio library</p>
                      </div>
                    ) : (
                      audioTracks.map((track) => {
                        const isAdded = addedTracks.includes(track.id);
                        return (
                          <div key={track.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                            <div className="flex items-center gap-3">
                              <button className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                                <Play className="h-3.5 w-3.5 text-primary" />
                              </button>
                              <div>
                                <p className="text-sm font-medium text-foreground">{track.title}</p>
                                <p className="text-xs text-muted-foreground">{track.artist} • {track.duration || "N/A"} • {track.mood}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => toggleTrack(track.id)}
                              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                                isAdded
                                  ? "bg-primary/10 text-primary border border-primary/30"
                                  : "border border-border text-foreground hover:bg-secondary"
                              }`}
                            >
                              {isAdded ? <><Check className="h-3 w-3" /> Added</> : "Add"}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="thumbnail" className="mt-4 space-y-4">
                <div className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-sm font-semibold text-foreground">Select Thumbnail</h3>
                  <p className="mt-1 text-xs text-muted-foreground">Choose a frame from your video as the thumbnail</p>

                  {thumbnailFrames.length > 0 ? (
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {thumbnailFrames.map((frame, i) => (
                        <div
                          key={i}
                          onClick={() => setSelectedThumb(frame)}
                          className={`relative aspect-video cursor-pointer overflow-hidden rounded-lg border-2 transition-colors ${
                            selectedThumb === frame ? "border-primary" : "border-border hover:border-primary/50"
                          }`}
                        >
                          <img src={frame} alt={`Frame ${i + 1}`} className="h-full w-full object-cover" />
                          {selectedThumb === frame && (
                            <div className="absolute inset-0 flex items-center justify-center bg-primary/20">
                              <Check className="h-6 w-6 text-primary" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="aspect-video animate-pulse rounded-lg bg-muted/30" />
                      ))}
                      <p className="col-span-3 text-center text-xs text-muted-foreground mt-2">
                        Loading frames from video...
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => {
                        if (!videoRef.current || !canvasRef.current) return;
                        const canvas = canvasRef.current;
                        const ctx = canvas.getContext("2d")!;
                        canvas.width = 1280;
                        canvas.height = 720;
                        ctx.drawImage(videoRef.current, 0, 0, 1280, 720);
                        const frame = canvas.toDataURL("image/jpeg", 0.9);
                        setSelectedThumb(frame);
                        toast.success("Current frame captured!");
                      }}
                      className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                    >
                      Use Current Frame
                    </button>
                    {selectedThumb && (
                      <button
                        onClick={saveThumbnail}
                        disabled={saving}
                        className="flex items-center gap-1.5 rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
                      >
                        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        Save Thumbnail
                      </button>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Save */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setSelectedVideo(null);
                  setTextOverlays([]);
                  setAddedTracks([]);
                  setSelectedThumb(null);
                  setThumbnailFrames([]);
                  setPlaying(false);
                }}
                className="rounded-full border border-border px-6 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save & Publish
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StudioVideoEditor;
