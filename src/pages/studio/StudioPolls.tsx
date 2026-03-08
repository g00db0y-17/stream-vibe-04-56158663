import { useState, useEffect } from "react";
import { BarChart3, Plus, Trash2, Loader2, HelpCircle, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const StudioPolls = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [polls, setPolls] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ video_id: "", question: "", poll_type: "poll", options: ["", ""], correct_answer: 0, timestamp_seconds: 0 });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const [{ data: p }, { data: v }] = await Promise.all([
        supabase.from("video_polls").select("*, video_poll_responses(id)").eq("creator_id", user.id).order("created_at", { ascending: false }),
        supabase.from("videos").select("id, title").eq("user_id", user.id).eq("status", "published"),
      ]);
      setPolls(p || []);
      setVideos(v || []);
      if (v && v.length > 0) setForm((f) => ({ ...f, video_id: v[0].id }));
      setLoading(false);
    };
    load();
  }, [user]);

  const addOption = () => setForm((f) => ({ ...f, options: [...f.options, ""] }));
  const removeOption = (i: number) => setForm((f) => ({ ...f, options: f.options.filter((_, idx) => idx !== i) }));
  const updateOption = (i: number, val: string) => setForm((f) => ({ ...f, options: f.options.map((o, idx) => idx === i ? val : o) }));

  const create = async () => {
    if (!user || !form.question || form.options.some((o) => !o)) { toast.error("Fill all fields"); return; }
    const { error } = await supabase.from("video_polls").insert({
      video_id: form.video_id,
      creator_id: user.id,
      question: form.question,
      poll_type: form.poll_type,
      options: form.options,
      correct_answer: form.poll_type === "quiz" ? form.correct_answer : null,
      timestamp_seconds: form.timestamp_seconds,
    });
    if (error) { toast.error("Failed to create"); return; }
    toast.success(`${form.poll_type === "quiz" ? "Quiz" : "Poll"} created!`);
    setShowCreate(false);
    setForm({ video_id: videos[0]?.id || "", question: "", poll_type: "poll", options: ["", ""], correct_answer: 0, timestamp_seconds: 0 });
    // Reload
    const { data } = await supabase.from("video_polls").select("*, video_poll_responses(id)").eq("creator_id", user.id).order("created_at", { ascending: false });
    setPolls(data || []);
  };

  const deletePoll = async (id: string) => {
    await supabase.from("video_polls").delete().eq("id", id);
    setPolls((prev) => prev.filter((p) => p.id !== id));
    toast.success("Deleted");
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <BarChart3 className="h-6 w-6 text-primary" /> Interactive Polls & Quizzes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Add interactive elements to your videos</p>
        </div>
        <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus className="h-4 w-4" /> Create
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="rounded-xl border border-primary/20 bg-card p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-foreground">Video</label>
              <select value={form.video_id} onChange={(e) => setForm({ ...form, video_id: e.target.value })} className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
                {videos.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Type</label>
              <select value={form.poll_type} onChange={(e) => setForm({ ...form, poll_type: e.target.value })} className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
                <option value="poll">Poll</option>
                <option value="quiz">Quiz</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Question</label>
            <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" placeholder="What do you think about..." />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Timestamp (seconds)</label>
            <input type="number" value={form.timestamp_seconds} onChange={(e) => setForm({ ...form, timestamp_seconds: parseInt(e.target.value) || 0 })} className="w-full mt-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Options</label>
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2 mt-2">
                {form.poll_type === "quiz" && (
                  <button onClick={() => setForm({ ...form, correct_answer: i })} className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${form.correct_answer === i ? "border-green-500 bg-green-500" : "border-border"}`}>
                    {form.correct_answer === i && <CheckCircle className="h-3 w-3 text-white" />}
                  </button>
                )}
                <input value={opt} onChange={(e) => updateOption(i, e.target.value)} className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" placeholder={`Option ${i + 1}`} />
                {form.options.length > 2 && <button onClick={() => removeOption(i)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>}
              </div>
            ))}
            {form.options.length < 6 && (
              <button onClick={addOption} className="mt-2 text-sm text-primary hover:underline">+ Add option</button>
            )}
          </div>
          <button onClick={create} className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-primary-foreground">Create {form.poll_type === "quiz" ? "Quiz" : "Poll"}</button>
        </div>
      )}

      {/* Existing polls */}
      {polls.length === 0 ? (
        <div className="text-center py-16">
          <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No polls or quizzes yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {polls.map((p) => (
            <div key={p.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${p.poll_type === "quiz" ? "bg-purple-500/10" : "bg-primary/10"}`}>
                  {p.poll_type === "quiz" ? <CheckCircle className="h-4 w-4 text-purple-500" /> : <BarChart3 className="h-4 w-4 text-primary" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{p.question}</p>
                  <p className="text-xs text-muted-foreground">{(p.options as any[])?.length || 0} options · {p.video_poll_responses?.length || 0} responses · at {Math.floor(p.timestamp_seconds / 60)}:{String(Math.floor(p.timestamp_seconds % 60)).padStart(2, "0")}</p>
                </div>
              </div>
              <button onClick={() => deletePoll(p.id)} className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioPolls;
