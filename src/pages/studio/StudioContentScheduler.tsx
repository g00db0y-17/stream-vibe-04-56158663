import { useState, useEffect } from "react";
import { Calendar, Clock, Sparkles, Bell, Plus, Film, Trash2, Loader2, Edit, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, isAfter, startOfWeek, endOfWeek, parseISO } from "date-fns";

type ScheduledItem = {
  id: string;
  title: string;
  description: string | null;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  video_id: string | null;
  created_at: string;
};

const AI_SUGGESTIONS = [
  { day: "Tuesday", time: "2:00 PM", reason: "Your audience is most active" },
  { day: "Friday", time: "6:00 PM", reason: "Peak engagement for your niche" },
  { day: "Sunday", time: "10:00 AM", reason: "Low competition, high watch time" },
];

const StudioContentScheduler = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<ScheduledItem[]>([]);
  const [videos, setVideos] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduledItem | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formTime, setFormTime] = useState("14:00");
  const [formStatus, setFormStatus] = useState("scheduled");
  const [formVideoId, setFormVideoId] = useState<string>("");
  const [formDescription, setFormDescription] = useState("");

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    const [schedRes, vidRes] = await Promise.all([
      supabase
        .from("scheduled_content")
        .select("*")
        .eq("user_id", user.id)
        .order("scheduled_date", { ascending: true }),
      supabase
        .from("videos")
        .select("id, title")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    if (schedRes.data) setItems(schedRes.data as ScheduledItem[]);
    if (vidRes.data) setVideos(vidRes.data);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user]);

  const resetForm = () => {
    setFormTitle("");
    setFormDate("");
    setFormTime("14:00");
    setFormStatus("scheduled");
    setFormVideoId("");
    setFormDescription("");
    setEditingItem(null);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (item: ScheduledItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormDate(item.scheduled_date);
    setFormTime(item.scheduled_time?.slice(0, 5) || "14:00");
    setFormStatus(item.status);
    setFormVideoId(item.video_id || "");
    setFormDescription(item.description || "");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!formTitle.trim() || !formDate) {
      toast.error("Title and date are required");
      return;
    }
    setSaving(true);

    const payload = {
      user_id: user.id,
      title: formTitle.trim(),
      description: formDescription.trim() || null,
      scheduled_date: formDate,
      scheduled_time: formTime + ":00",
      status: formStatus,
      video_id: formVideoId || null,
    };

    let error;
    if (editingItem) {
      const res = await supabase.from("scheduled_content").update(payload).eq("id", editingItem.id);
      error = res.error;
    } else {
      const res = await supabase.from("scheduled_content").insert(payload);
      error = res.error;
    }

    setSaving(false);
    if (error) {
      toast.error("Failed to save: " + error.message);
    } else {
      toast.success(editingItem ? "Schedule updated!" : "Video scheduled!");
      setDialogOpen(false);
      resetForm();
      loadData();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("scheduled_content").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      toast.success("Removed from schedule");
      setItems((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const handlePublishNow = async (item: ScheduledItem) => {
    const { error } = await supabase
      .from("scheduled_content")
      .update({ status: "published" })
      .eq("id", item.id);
    if (error) {
      toast.error("Failed to publish");
    } else {
      toast.success(`"${item.title}" marked as published!`);
      loadData();
    }
  };

  // Stats
  const scheduledCount = items.filter((i) => i.status === "scheduled").length;
  const now = new Date();
  const weekStart = startOfWeek(now);
  const weekEnd = endOfWeek(now);
  const publishedThisWeek = items.filter((i) => {
    if (i.status !== "published") return false;
    const d = parseISO(i.scheduled_date);
    return d >= weekStart && d <= weekEnd;
  }).length;

  const nextScheduled = items.find((i) => i.status === "scheduled" && isAfter(parseISO(i.scheduled_date), now));
  const nextUploadText = nextScheduled
    ? format(parseISO(nextScheduled.scheduled_date), "MMM d")
    : "—";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Content Scheduler</h1>
      <p className="mt-1 text-sm text-muted-foreground">Plan and schedule your content for maximum impact</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <Calendar className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Scheduled</p>
          <p className="text-2xl font-bold text-foreground">{scheduledCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Film className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Published This Week</p>
          <p className="text-2xl font-bold text-foreground">{publishedThisWeek}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Clock className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Next Upload</p>
          <p className="text-2xl font-bold text-foreground">{nextUploadText}</p>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-heading text-lg font-bold text-foreground">Scheduled Content</h2>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="gap-1.5">
              <Plus className="h-4 w-4" /> Schedule Video
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingItem ? "Edit Schedule" : "Schedule a Video"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <label className="text-sm font-medium text-foreground">Title *</label>
                <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Video title" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Description</label>
                <Input value={formDescription} onChange={(e) => setFormDescription(e.target.value)} placeholder="Optional description" />
              </div>
              {videos.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-foreground">Link to Video (optional)</label>
                  <Select value={formVideoId} onValueChange={setFormVideoId}>
                    <SelectTrigger><SelectValue placeholder="Select a video" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No video linked</SelectItem>
                      {videos.map((v) => (
                        <SelectItem key={v.id} value={v.id}>{v.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-foreground">Date *</label>
                  <Input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Time</label>
                  <Input type="time" value={formTime} onChange={(e) => setFormTime(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Status</label>
                <Select value={formStatus} onValueChange={setFormStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleSave} disabled={saving} className="w-full gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {editingItem ? "Update Schedule" : "Schedule Video"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-3 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
            No scheduled content yet. Click "Schedule Video" to get started.
          </div>
        ) : (
          items.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Film className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.scheduled_date} at {s.scheduled_time?.slice(0, 5)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {s.status === "scheduled" && (
                  <Button size="sm" variant="ghost" onClick={() => handlePublishNow(s)} className="text-xs">
                    Publish
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => openEdit(s)}>
                  <Edit className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(s.id)} className="text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                  s.status === "published" ? "bg-blue-500/10 text-blue-500" :
                  s.status === "scheduled" ? "bg-green-500/10 text-green-500" : 
                  "bg-yellow-500/10 text-yellow-500"
                }`}>
                  {s.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <h2 className="mt-8 font-heading text-lg font-bold text-foreground flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" /> AI Best Time Suggestions
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {AI_SUGGESTIONS.map((s) => (
          <div key={s.day} className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="font-semibold text-foreground">{s.day} at {s.time}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.reason}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2"><Bell className="h-5 w-5 text-primary" /><h3 className="font-semibold text-foreground">Reminders</h3></div>
        <p className="mt-2 text-sm text-muted-foreground">You'll receive notifications 1 hour and 15 minutes before each scheduled publish time.</p>
      </div>
    </div>
  );
};

export default StudioContentScheduler;
