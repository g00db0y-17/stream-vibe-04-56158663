import { useState, useEffect, useRef } from "react";
import { Subtitles, Upload, Loader2, FileText, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const StudioSubtitles = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<any[]>([]);
  const [subtitles, setSubtitles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState("");
  const [language, setLanguage] = useState("English");
  const fileRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    if (!user) return;
    const [videosRes, subsRes] = await Promise.all([
      supabase.from("videos").select("id, title").eq("user_id", user.id).eq("status", "published"),
      supabase.from("video_subtitles").select("*, videos(title)").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    setVideos(videosRes.data || []);
    setSubtitles(subsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !selectedVideo) {
      toast.error("Please select a video first");
      return;
    }
    setUploading(true);
    try {
      // Read file content as text
      const text = await file.text();
      
      const { error } = await supabase.from("video_subtitles").insert({
        video_id: selectedVideo,
        user_id: user.id,
        language,
        subtitle_text: text,
        is_auto_generated: false,
      });
      if (error) throw error;
      toast.success(`Subtitle uploaded for ${language}!`);
      await loadData();
      if (fileRef.current) fileRef.current.value = "";
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("video_subtitles").delete().eq("id", id);
    if (!error) {
      toast.success("Subtitle deleted");
      await loadData();
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Subtitles</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage subtitles and captions for your videos</p>

      {/* Upload Section */}
      <div className="mt-6 rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="font-semibold text-foreground">Upload Subtitles</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Select Video</label>
            <select value={selectedVideo} onChange={(e) => setSelectedVideo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
              <option value="">Choose a video...</option>
              {videos.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
              {["English", "Spanish", "French", "Hindi", "Arabic", "Portuguese", "German", "Japanese", "Korean", "Chinese", "Bangla"].map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <input ref={fileRef} type="file" accept=".srt,.vtt,.txt,.sub" onChange={handleUpload} className="hidden" />
          <Button onClick={() => fileRef.current?.click()} disabled={!selectedVideo || uploading} className="gap-2">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Uploading..." : "Upload Subtitle File"}
          </Button>
          <p className="text-xs text-muted-foreground mt-1">Supports .srt, .vtt, .txt, .sub files</p>
        </div>
      </div>

      {/* Existing Subtitles */}
      {subtitles.length > 0 ? (
        <div className="mt-6 space-y-3">
          <h2 className="font-semibold text-foreground">Your Subtitles</h2>
          {subtitles.map(sub => (
            <div key={sub.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="font-semibold text-foreground text-sm">{(sub.videos as any)?.title || "Video"}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-medium">{sub.language}</span>
                    {sub.is_auto_generated && <span className="text-[10px] text-muted-foreground">Auto-generated</span>}
                    <span className="text-[10px] text-muted-foreground">{new Date(sub.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => handleDelete(sub.id)} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center py-12">
          <Subtitles className="h-12 w-12 text-muted-foreground/30" />
          <h2 className="mt-4 font-heading text-lg font-bold text-foreground">No subtitles yet</h2>
          <p className="mt-2 max-w-md text-center text-sm text-muted-foreground">
            Upload subtitle files for your videos above to make content accessible to a wider audience.
          </p>
        </div>
      )}
    </div>
  );
};

export default StudioSubtitles;
