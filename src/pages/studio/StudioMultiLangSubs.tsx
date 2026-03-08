import { useState, useEffect } from "react";
import { Languages, Download, Edit, Globe, Check, Loader2, Plus, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const ALL_LANGS = ["English", "Spanish", "French", "Hindi", "Arabic", "Portuguese", "German", "Japanese", "Korean", "Chinese", "Bangla"];

const StudioMultiLangSubs = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<any[]>([]);
  const [subtitles, setSubtitles] = useState<any[]>([]);
  const [addingLang, setAddingLang] = useState<string | null>(null);
  const [newLang, setNewLang] = useState("");
  const [translating, setTranslating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const loadData = async () => {
    if (!user) return;
    const [videosRes, subsRes] = await Promise.all([
      supabase.from("videos").select("id, title").eq("user_id", user.id).eq("status", "published"),
      supabase.from("video_subtitles").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    setVideos(videosRes.data || []);
    setSubtitles(subsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user]);

  // Group subtitles by video
  const videoSubMap = new Map<string, { video: any; subs: any[] }>();
  videos.forEach(v => videoSubMap.set(v.id, { video: v, subs: [] }));
  subtitles.forEach(s => {
    const entry = videoSubMap.get(s.video_id);
    if (entry) entry.subs.push(s);
  });
  const videosWithSubs = Array.from(videoSubMap.values()).filter(v => v.subs.length > 0);
  const totalTranslations = subtitles.length;
  const uniqueLangs = new Set(subtitles.map(s => s.language));

  const handleAddLanguage = async (videoId: string) => {
    if (!user || !newLang) return;
    // Check if exists
    const existing = subtitles.find(s => s.video_id === videoId && s.language === newLang);
    if (existing) {
      toast.error(`${newLang} subtitles already exist for this video`);
      return;
    }

    setTranslating(true);
    try {
      // Find English sub for this video to translate
      const englishSub = subtitles.find(s => s.video_id === videoId && s.language === "English");
      let translatedText = `[${newLang} subtitles - pending translation]`;

      if (englishSub?.subtitle_text) {
        // Use AI to translate
        const { data, error } = await supabase.functions.invoke("ai-content", {
          body: {
            type: "translate",
            prompt: `Translate the following English subtitles to ${newLang}. Maintain all timing markers if present.\n\n${englishSub.subtitle_text.slice(0, 3000)}`,
          },
        });
        if (!error && data?.result) {
          translatedText = data.result;
        }
      }

      const { error } = await supabase.from("video_subtitles").insert({
        video_id: videoId,
        user_id: user.id,
        language: newLang,
        subtitle_text: translatedText,
        is_auto_generated: true,
      });
      if (error) throw error;
      toast.success(`${newLang} subtitles added!`);
      setAddingLang(null);
      setNewLang("");
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed to add language");
    } finally {
      setTranslating(false);
    }
  };

  const handleEdit = async (subId: string) => {
    const { error } = await supabase.from("video_subtitles").update({ subtitle_text: editText }).eq("id", subId);
    if (!error) {
      toast.success("Subtitle updated!");
      setEditing(null);
      await loadData();
    }
  };

  const handleDownload = (sub: any) => {
    const blob = new Blob([sub.subtitle_text || ""], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `subtitle_${sub.language}.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Languages className="h-6 w-6 text-primary" /> Multi-Language Subtitles
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Reach global audiences with translated subtitles</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Globe className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-1 text-xl font-bold text-foreground">{uniqueLangs.size}</p>
          <p className="text-xs text-muted-foreground">Languages Used</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Languages className="mx-auto h-5 w-5 text-emerald-500" />
          <p className="mt-1 text-xl font-bold text-foreground">{totalTranslations}</p>
          <p className="text-xs text-muted-foreground">Total Subtitles</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Check className="mx-auto h-5 w-5 text-amber-500" />
          <p className="mt-1 text-xl font-bold text-foreground">{videosWithSubs.length}</p>
          <p className="text-xs text-muted-foreground">Videos with Subs</p>
        </div>
      </div>

      {videosWithSubs.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <Languages className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-3 text-sm text-muted-foreground">No subtitles yet. Upload subtitles from the Subtitles page first.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {videosWithSubs.map(({ video, subs }) => (
            <div key={video.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-foreground">{video.title}</h3>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {subs.map(s => (
                      <span key={s.id} className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-medium">{s.language}</span>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    const sub = subs[0];
                    setEditing(sub.id);
                    setEditText(sub.subtitle_text || "");
                  }}><Edit className="h-3.5 w-3.5 mr-1" /> Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => handleDownload(subs[0])}>
                    <Download className="h-3.5 w-3.5 mr-1" /> Download
                  </Button>
                  <Button size="sm" onClick={() => { setAddingLang(video.id); setNewLang(""); }}>
                    <Languages className="h-3.5 w-3.5 mr-1" /> Add Language
                  </Button>
                </div>
              </div>

              {addingLang === video.id && (
                <div className="mt-3 border-t border-border pt-3 flex items-center gap-2">
                  <select value={newLang} onChange={(e) => setNewLang(e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground">
                    <option value="">Select language...</option>
                    {ALL_LANGS.filter(l => !subs.find(s => s.language === l)).map(l => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <Button size="sm" onClick={() => handleAddLanguage(video.id)} disabled={!newLang || translating}>
                    {translating ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Plus className="h-3.5 w-3.5 mr-1" />}
                    {translating ? "Translating..." : "Add"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setAddingLang(null)}>Cancel</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="text-lg font-bold text-foreground">Edit Subtitle</h3>
              <button onClick={() => setEditing(null)} className="rounded-full p-1.5 hover:bg-secondary">
                <XCircle className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={12}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground font-mono resize-none" />
              <div className="flex gap-2">
                <Button onClick={() => handleEdit(editing)}>Save Changes</Button>
                <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold text-foreground mb-3">Supported Languages</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_LANGS.map((lang) => (
            <span key={lang} className={`rounded-lg border px-3 py-1.5 text-xs ${
              uniqueLangs.has(lang) ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-foreground"
            }`}>{lang}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudioMultiLangSubs;
