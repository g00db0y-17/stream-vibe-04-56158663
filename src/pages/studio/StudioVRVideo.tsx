import { useState, useEffect, useRef, useCallback } from "react";
import { Compass, Eye, Smartphone, Upload, Info, Trash2, Play, Loader2, FileVideo } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

interface VRVideo {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  likes: number;
  duration: string | null;
  created_at: string;
  status: string;
}

const StudioVRVideo = () => {
  const { user } = useAuth();
  const [videos, setVideos] = useState<VRVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const totalViews = videos.reduce((sum, v) => sum + v.views, 0);

  const fetchVideos = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("videos")
      .select("*")
      .eq("user_id", user.id)
      .eq("category", "vr")
      .order("created_at", { ascending: false });

    if (!error && data) setVideos(data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const handleUpload = async () => {
    if (!user || !videoFile || !title.trim()) {
      toast.error("Title and video file are required");
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    try {
      // Upload video file
      const videoExt = videoFile.name.split(".").pop();
      const videoPath = `${user.id}/${Date.now()}-vr.${videoExt}`;
      setUploadProgress(20);

      const { error: videoErr } = await supabase.storage
        .from("videos")
        .upload(videoPath, videoFile);

      if (videoErr) throw videoErr;
      setUploadProgress(60);

      const { data: videoUrlData } = supabase.storage.from("videos").getPublicUrl(videoPath);
      const videoUrl = videoUrlData.publicUrl;

      // Upload thumbnail if provided
      let thumbnailUrl: string | null = null;
      if (thumbnailFile) {
        const thumbExt = thumbnailFile.name.split(".").pop();
        const thumbPath = `${user.id}/${Date.now()}-vr-thumb.${thumbExt}`;
        const { error: thumbErr } = await supabase.storage
          .from("thumbnails")
          .upload(thumbPath, thumbnailFile);

        if (!thumbErr) {
          const { data: thumbUrlData } = supabase.storage.from("thumbnails").getPublicUrl(thumbPath);
          thumbnailUrl = thumbUrlData.publicUrl;
        }
      }
      setUploadProgress(80);

      // Insert record
      const { error: insertErr } = await supabase.from("videos").insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        video_url: videoUrl,
        thumbnail_url: thumbnailUrl,
        category: "vr",
        status: "published",
      });

      if (insertErr) throw insertErr;
      setUploadProgress(100);

      toast.success("VR video uploaded successfully!");
      setShowUpload(false);
      setTitle("");
      setDescription("");
      setVideoFile(null);
      setThumbnailFile(null);
      fetchVideos();
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (video: VRVideo) => {
    if (!user) return;
    setDeleting(video.id);

    try {
      // Delete from storage
      const videoPath = video.video_url.split("/videos/")[1];
      if (videoPath) {
        await supabase.storage.from("videos").remove([decodeURIComponent(videoPath)]);
      }
      if (video.thumbnail_url) {
        const thumbPath = video.thumbnail_url.split("/thumbnails/")[1];
        if (thumbPath) {
          await supabase.storage.from("thumbnails").remove([decodeURIComponent(thumbPath)]);
        }
      }

      const { error } = await supabase.from("videos").delete().eq("id", video.id);
      if (error) throw error;

      toast.success("Video deleted");
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">VR & 360° Video</h1>
      <p className="mt-1 text-sm text-muted-foreground">Create immersive video experiences</p>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Compass className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 font-semibold text-foreground">360° Videos</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{videos.length}</p>
          <p className="text-xs text-muted-foreground">uploaded</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Eye className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 font-semibold text-foreground">VR Views</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{totalViews}</p>
          <p className="text-xs text-muted-foreground">total views</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Smartphone className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-3 font-semibold text-foreground">Mobile Gyroscope</p>
          <p className="mt-1 text-2xl font-bold text-foreground">Supported</p>
          <p className="text-xs text-muted-foreground">for immersive viewing</p>
        </div>
      </div>

      {/* Upload Section */}
      <div className="mt-6 rounded-xl border-2 border-dashed border-border p-12 text-center">
        <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
        <h2 className="mt-4 font-heading text-lg font-bold text-foreground">Upload VR / 360° Video</h2>
        <p className="mt-2 max-w-md mx-auto text-sm text-muted-foreground">
          Upload equirectangular 360° videos or stereoscopic VR content. Supported formats: MP4, WebM (with 360 metadata).
        </p>
        <Button onClick={() => setShowUpload(true)} className="mt-4 rounded-full px-6">
          Upload VR Video
        </Button>
      </div>

      {/* Guidelines */}
      <div className="mt-6 rounded-xl border border-border bg-card p-5">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 shrink-0 text-primary mt-0.5" />
          <div>
            <h3 className="font-semibold text-foreground">VR Video Guidelines</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
              <li>• Upload equirectangular format for 360° videos</li>
              <li>• Recommended resolution: 4K (3840x1920) or higher</li>
              <li>• Include spatial audio for full immersion</li>
              <li>• Tag videos as "360" or "VR" for discovery</li>
              <li>• Mobile users can use gyroscope for natural viewing</li>
              <li>• Desktop users can click and drag to look around</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Your VR Videos */}
      <div className="mt-6">
        <h2 className="font-heading text-lg font-bold text-foreground">Your VR Videos</h2>
        {loading ? (
          <div className="mt-4 flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : videos.length === 0 ? (
          <div className="mt-4 flex flex-col items-center py-12 rounded-xl border border-border">
            <Compass className="h-12 w-12 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No VR videos uploaded yet</p>
            <p className="text-xs text-muted-foreground">Upload your first 360° or VR video to get started</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <div key={video.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="relative aspect-video bg-muted">
                  {video.thumbnail_url ? (
                    <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FileVideo className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}
                  <a
                    href={video.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity"
                  >
                    <Play className="h-10 w-10 text-white" />
                  </a>
                  <span className="absolute top-2 left-2 rounded bg-primary/90 px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                    360° VR
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-foreground truncate">{video.title}</h3>
                  {video.description && (
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{video.description}</p>
                  )}
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{video.views} views</span>
                    <span>{new Date(video.created_at).toLocaleDateString()}</span>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="mt-2 w-full"
                    disabled={deleting === video.id}
                    onClick={() => handleDelete(video)}
                  >
                    {deleting === video.id ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    ) : (
                      <Trash2 className="h-4 w-4 mr-1" />
                    )}
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload VR / 360° Video</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="My 360° Video"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your VR experience..."
                rows={3}
              />
            </div>
            <div>
              <Label>Video File (MP4, WebM) *</Label>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm"
                className="hidden"
                onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
              />
              <Button
                variant="outline"
                className="w-full mt-1"
                onClick={() => videoInputRef.current?.click()}
              >
                <FileVideo className="h-4 w-4 mr-2" />
                {videoFile ? videoFile.name : "Select Video File"}
              </Button>
            </div>
            <div>
              <Label>Thumbnail (optional)</Label>
              <input
                ref={thumbInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              />
              <Button
                variant="outline"
                className="w-full mt-1"
                onClick={() => thumbInputRef.current?.click()}
              >
                {thumbnailFile ? thumbnailFile.name : "Select Thumbnail"}
              </Button>
            </div>

            {uploading && (
              <div className="space-y-1">
                <Progress value={uploadProgress} />
                <p className="text-xs text-muted-foreground text-center">Uploading... {uploadProgress}%</p>
              </div>
            )}

            <Button
              className="w-full"
              disabled={uploading || !title.trim() || !videoFile}
              onClick={handleUpload}
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Upload className="h-4 w-4 mr-2" />
              )}
              {uploading ? "Uploading..." : "Upload VR Video"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudioVRVideo;
