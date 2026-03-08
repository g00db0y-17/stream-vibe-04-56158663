import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { BookOpen, Sparkles, Pencil, Trash2, Plus, Clock, Loader2 } from "lucide-react";

interface Chapter {
  id: string;
  video_id: string;
  title: string;
  start_time_seconds: number;
  end_time_seconds: number | null;
  is_ai_generated: boolean;
  is_edited: boolean;
  position: number;
}

const formatTime = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

const StudioAIChapters = () => {
  const { user } = useAuth();
  const [videos, setVideos] = useState<any[]>([]);
  const [selectedVideo, setSelectedVideo] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("videos").select("id, title, duration").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setVideos(data || []));
  }, [user]);

  const fetchChapters = async (videoId: string) => {
    setLoading(true);
    const { data } = await supabase
      .from("video_chapters")
      .select("*")
      .eq("video_id", videoId)
      .order("position");
    setChapters((data as any[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    if (selectedVideo) fetchChapters(selectedVideo);
  }, [selectedVideo]);

  const generateChapters = async () => {
    if (!selectedVideo) return;
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-chapters", {
        body: { video_id: selectedVideo },
      });
      if (error) throw error;
      toast.success(`Generated ${data?.chapters?.length || 0} chapters!`);
      fetchChapters(selectedVideo);
    } catch (e: any) {
      toast.error(e.message || "Failed to generate chapters");
    }
    setGenerating(false);
  };

  const addChapter = async () => {
    if (!selectedVideo) return;
    const pos = chapters.length;
    await supabase.from("video_chapters").insert({
      video_id: selectedVideo, title: `Chapter ${pos + 1}`,
      start_time_seconds: 0, position: pos, is_ai_generated: false
    } as any);
    toast.success("Chapter added");
    fetchChapters(selectedVideo);
  };

  const updateChapter = async (id: string) => {
    await supabase.from("video_chapters").update({ title: editTitle, is_edited: true }).eq("id", id);
    setEditId(null);
    toast.success("Chapter updated");
    fetchChapters(selectedVideo);
  };

  const deleteChapter = async (id: string) => {
    await supabase.from("video_chapters").delete().eq("id", id);
    toast.success("Chapter deleted");
    fetchChapters(selectedVideo);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AI Video Chapter Generator</h1>
          <p className="text-muted-foreground">Auto-generate chapters or manually create them</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><BookOpen className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{chapters.length}</p><p className="text-sm text-muted-foreground">Total Chapters</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Sparkles className="h-8 w-8 text-purple-500" /><div><p className="text-2xl font-bold">{chapters.filter(c => c.is_ai_generated).length}</p><p className="text-sm text-muted-foreground">AI Generated</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Pencil className="h-8 w-8 text-orange-500" /><div><p className="text-2xl font-bold">{chapters.filter(c => c.is_edited).length}</p><p className="text-sm text-muted-foreground">Manually Edited</p></div></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Select Video</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" onClick={addChapter} disabled={!selectedVideo}><Plus className="h-4 w-4 mr-1" /> Add Chapter</Button>
              <Button onClick={generateChapters} disabled={!selectedVideo || generating}>
                {generating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
                {generating ? "Generating..." : "AI Generate"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Select value={selectedVideo} onValueChange={setSelectedVideo}>
            <SelectTrigger><SelectValue placeholder="Choose a video..." /></SelectTrigger>
            <SelectContent>
              {videos.map(v => <SelectItem key={v.id} value={v.id}>{v.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedVideo && (
        <Card>
          <CardHeader><CardTitle>Chapters</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-muted-foreground py-8">Loading chapters...</p>
            ) : chapters.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No chapters yet. Generate them with AI or add manually!</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Start Time</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {chapters.map(ch => (
                    <TableRow key={ch.id}>
                      <TableCell>{ch.position + 1}</TableCell>
                      <TableCell>
                        {editId === ch.id ? (
                          <div className="flex gap-2">
                            <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="h-8" />
                            <Button size="sm" onClick={() => updateChapter(ch.id)}>Save</Button>
                          </div>
                        ) : (
                          <span className="font-medium">{ch.title}</span>
                        )}
                      </TableCell>
                      <TableCell><span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatTime(ch.start_time_seconds)}</span></TableCell>
                      <TableCell>
                        <Badge variant={ch.is_ai_generated ? "default" : "outline"}>
                          {ch.is_ai_generated ? "AI" : "Manual"}{ch.is_edited ? " (edited)" : ""}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => { setEditId(ch.id); setEditTitle(ch.title); }}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteChapter(ch.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StudioAIChapters;
