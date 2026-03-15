import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Upload as UploadIcon, Film, Image, X, Zap, Sparkles, Shield, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Layout from "@/components/Layout";
import { useToast } from "@/hooks/use-toast";
import { categories } from "@/data/mockVideos";
import { useAIModeration, useAIThumbnail } from "@/hooks/useAIFeatures";

const formatDuration = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const getVideoDuration = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      resolve(formatDuration(video.duration));
    };
    video.onerror = () => resolve("0:00");
    video.src = URL.createObjectURL(file);
  });
};

const Upload = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [uploadType, setUploadType] = useState<"video" | "short">("video");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Uncategorized");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [moderationResult, setModerationResult] = useState<any>(null);
  const [thumbnailSuggestions, setThumbnailSuggestions] = useState<any[]>([]);
  const { moderate, enabled: moderationEnabled } = useAIModeration();
  const { generateSuggestions, generating: thumbGenerating, enabled: thumbEnabled } = useAIThumbnail();

  if (!user) {
    navigate("/login");
    return null;
  }

  const MAX_FILE_SIZE_MB = 10000; // 10GB limit
  const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

  const handleVideoChange = async (file: File | null) => {
    if (file && file.size > MAX_FILE_SIZE_BYTES) {
      toast({ title: "File too large", description: `Maximum file size is ${MAX_FILE_SIZE_MB}MB (${(MAX_FILE_SIZE_MB / 1024).toFixed(0)}GB). Your file is ${(file.size / 1024 / 1024).toFixed(0)}MB.`, variant: "destructive" });
      return;
    }
    setVideoFile(file);
    if (file) {
      const duration = await getVideoDuration(file);
      setVideoDuration(duration);
    } else {
      setVideoDuration(null);
    }
  };

  const handleThumbnailChange = (file: File | null) => {
    setThumbnailFile(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setThumbnailPreview(url);
    } else {
      setThumbnailPreview(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile || !title.trim()) {
      toast({ title: "Missing fields", description: "Title and video file are required", variant: "destructive" });
      return;
    }

    setUploading(true);
    setProgress(10);

    // AI Content Moderation
    if (moderationEnabled) {
      setProgress(15);
      const modResult = await moderate(title.trim(), description.trim());
      setModerationResult(modResult);
      if (modResult.flagged && modResult.recommendation === "reject") {
        toast({ title: "Content Flagged", description: `AI detected issues: ${modResult.reasons?.join(", ")}`, variant: "destructive" });
        setUploading(false);
        return;
      }
    }

    try {
      const timestamp = Date.now();
      const videoPath = `${user.id}/${timestamp}-${videoFile.name}`;

      setProgress(20);

      // Upload with XMLHttpRequest for real progress tracking
      const { error: videoError } = await new Promise<{ error: any }>((resolve) => {
        const xhr = new XMLHttpRequest();
        const { data: { publicUrl } } = supabase.storage.from("videos").getPublicUrl("");
        // Construct the upload URL
        const uploadUrl = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/videos/${videoPath}`;

        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            const pct = Math.round(20 + (e.loaded / e.total) * 40);
            setProgress(pct);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve({ error: null });
          } else {
            resolve({ error: new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`) });
          }
        });

        xhr.addEventListener("error", () => resolve({ error: new Error("Network error during upload") }));
        xhr.addEventListener("timeout", () => resolve({ error: new Error("Upload timed out") }));

        xhr.open("POST", uploadUrl);
        xhr.setRequestHeader("Authorization", `Bearer ${(supabase as any).auth.session?.()?.access_token || ""}`);
        xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.timeout = 0; // No timeout for large files

        // Get session token properly
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.access_token) {
            xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
          }
          xhr.send(videoFile);
        });
      });
      if (videoError) throw videoError;

      const { data: videoUrlData } = supabase.storage.from("videos").getPublicUrl(videoPath);
      setProgress(60);

      let thumbnailUrl: string | null = null;
      if (thumbnailFile) {
        const thumbPath = `${user.id}/${timestamp}-${thumbnailFile.name}`;
        const { error: thumbError } = await supabase.storage
          .from("thumbnails")
          .upload(thumbPath, thumbnailFile, { cacheControl: "3600", upsert: false });
        if (thumbError) throw thumbError;
        const { data: thumbUrlData } = supabase.storage.from("thumbnails").getPublicUrl(thumbPath);
        thumbnailUrl = thumbUrlData.publicUrl;
      }

      setProgress(80);

      // Get duration if not already calculated
      const duration = videoDuration || await getVideoDuration(videoFile);

      const tableName = uploadType === "short" ? "shorts" : "videos";
      const { error: dbError } = await supabase.from(tableName).insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        category,
        video_url: videoUrlData.publicUrl,
        thumbnail_url: thumbnailUrl,
        duration,
      });

      if (dbError) throw dbError;

      setProgress(100);
      toast({ title: uploadType === "short" ? "Short uploaded successfully!" : "Video uploaded successfully!" });
      navigate(uploadType === "short" ? "/shorts" : "/");
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const uploadCategories = categories.filter((c) => c !== "All" && c !== "Trending");

  return (
    <Layout>
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-4 font-heading text-2xl font-bold text-foreground">Upload Content</h1>

        {/* Type Selector */}
        <div className="mb-6 flex gap-3">
          <button
            type="button"
            onClick={() => setUploadType("video")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition-colors ${
              uploadType === "video"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <Film className="h-5 w-5" />
            Video
          </button>
          <button
            type="button"
            onClick={() => setUploadType("short")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition-colors ${
              uploadType === "short"
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <Zap className="h-5 w-5" />
            Shorts
          </button>
        </div>

        <form onSubmit={handleUpload} className="space-y-6">
          {/* Video File */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Video File *</label>
            {videoFile ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary p-4">
                <Film className="h-8 w-8 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{videoFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(videoFile.size / 1024 / 1024).toFixed(1)} MB
                    {videoDuration && ` · Duration: ${videoDuration}`}
                  </p>
                </div>
                <button type="button" onClick={() => handleVideoChange(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-secondary/50 p-8 transition-colors hover:border-primary/50 hover:bg-secondary">
                <UploadIcon className="mb-2 h-10 w-10 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">Click to upload video</span>
                <span className="mt-1 text-xs text-muted-foreground">MP4, WebM, MOV supported · Max 10GB</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => handleVideoChange(e.target.files?.[0] || null)}
                />
              </label>
            )}
          </div>

          {/* Thumbnail */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">Thumbnail (optional)</label>
            {thumbnailPreview ? (
              <div className="relative overflow-hidden rounded-lg border border-border">
                <img src={thumbnailPreview} alt="Thumbnail preview" className="aspect-video w-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleThumbnailChange(null)}
                  className="absolute right-2 top-2 rounded-full bg-background/80 p-1 hover:bg-background"
                >
                  <X className="h-4 w-4 text-foreground" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-secondary/50 p-6 transition-colors hover:border-primary/50 hover:bg-secondary">
                <Image className="mb-2 h-8 w-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Upload thumbnail image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleThumbnailChange(e.target.files?.[0] || null)}
                />
              </label>
            )}
          </div>

          {/* AI Thumbnail Suggestions */}
          {thumbEnabled && title.trim() && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <label className="text-sm font-medium text-foreground">AI Thumbnail Suggestions</label>
                <button
                  type="button"
                  disabled={thumbGenerating}
                  onClick={async () => {
                    const suggestions = await generateSuggestions(title, description, category);
                    setThumbnailSuggestions(suggestions);
                  }}
                  className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-50"
                >
                  {thumbGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : "Generate Ideas"}
                </button>
              </div>
              {thumbnailSuggestions.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {thumbnailSuggestions.map((s: any, i: number) => (
                    <div key={i} className="rounded-lg border border-border bg-secondary/50 p-3">
                      <p className="text-xs font-semibold text-foreground">{s.label}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground line-clamp-2">{s.prompt}</p>
                      <p className="mt-1 text-[10px] text-primary">Colors: {s.colors}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI Moderation Warning */}
          {moderationResult?.flagged && (
            <div className="flex items-start gap-3 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-4">
              <Shield className="h-5 w-5 text-yellow-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">AI Content Warning</p>
                <p className="text-xs text-muted-foreground">
                  Severity: {moderationResult.severity} — {moderationResult.reasons?.join(", ")}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {moderationResult.recommendation === "review" ? "This content will be sent for admin review after upload." : ""}
                </p>
              </div>
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Title *</label>
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter video title"
              className="w-full rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Description</label>
            <textarea
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your video..."
              className="w-full resize-none rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Category */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-border bg-secondary px-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Uncategorized">Select a category</option>
              {uploadCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Progress */}
          {uploading && (
            <div className="space-y-2">
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">Uploading... {progress}%</p>
            </div>
          )}

          <button
            type="submit"
            disabled={uploading || !videoFile || !title.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <UploadIcon className="h-4 w-4" />
            {uploading ? "Uploading..." : uploadType === "short" ? "Upload Short" : "Upload Video"}
          </button>
        </form>
      </div>
    </Layout>
  );
};

export default Upload;
