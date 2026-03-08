import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Video, Users, Copy, UserPlus, Mic, MicOff, Trash2, Radio, Eye, Clock } from "lucide-react";

interface LiveStream {
  id: string;
  title: string;
  description: string | null;
  status: string;
  viewer_count: number;
  peak_viewers: number;
  chat_enabled: boolean;
  created_at: string;
  started_at: string | null;
}

interface Guest {
  id: string;
  guest_id: string;
  invite_token: string;
  status: string;
  position: number;
  is_muted: boolean;
  joined_at: string | null;
}

const StudioLiveStream = () => {
  const { user } = useAuth();
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [guests, setGuests] = useState<Record<string, Guest[]>>({});
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [chatEnabled, setChatEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  const fetchStreams = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("live_streams")
      .select("*")
      .eq("host_id", user.id)
      .order("created_at", { ascending: false });
    setStreams((data as any[]) || []);
    setLoading(false);
  };

  const fetchGuests = async (streamId: string) => {
    const { data } = await supabase
      .from("live_stream_guests")
      .select("*")
      .eq("stream_id", streamId)
      .order("position");
    setGuests(prev => ({ ...prev, [streamId]: (data as any[]) || [] }));
  };

  useEffect(() => { fetchStreams(); }, [user]);

  const createStream = async () => {
    if (!user || !title.trim()) { toast.error("Title is required"); return; }
    await supabase.from("live_streams").insert({
      host_id: user.id, title: title.trim(), description: description.trim() || null, chat_enabled: chatEnabled
    } as any);
    toast.success("Live stream created!");
    setTitle(""); setDescription(""); setShowCreate(false);
    fetchStreams();
  };

  const updateStreamStatus = async (id: string, status: string) => {
    const update: any = { status };
    if (status === "live") update.started_at = new Date().toISOString();
    if (status === "ended") update.ended_at = new Date().toISOString();
    await supabase.from("live_streams").update(update).eq("id", id);
    toast.success(`Stream ${status}!`);
    fetchStreams();
  };

  const addGuest = async (streamId: string) => {
    const guestCount = guests[streamId]?.length || 0;
    await supabase.from("live_stream_guests").insert({
      stream_id: streamId, guest_id: user!.id, position: guestCount
    } as any);
    toast.success("Guest invite created!");
    fetchGuests(streamId);
  };

  const toggleMute = async (guestId: string, muted: boolean, streamId: string) => {
    await supabase.from("live_stream_guests").update({ is_muted: muted }).eq("id", guestId);
    fetchGuests(streamId);
  };

  const removeGuest = async (guestId: string, streamId: string) => {
    await supabase.from("live_stream_guests").delete().eq("id", guestId);
    toast.success("Guest removed");
    fetchGuests(streamId);
  };

  const copyInviteLink = (token: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/live-join/${token}`);
    toast.success("Invite link copied!");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Live Multi-Guest Streaming</h1>
          <p className="text-muted-foreground">Host live broadcasts with multiple guests</p>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild>
            <Button><Radio className="h-4 w-4 mr-2" /> New Live Stream</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Live Stream</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
              <div><Label>Title *</Label><Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Stream title" /></div>
              <div><Label>Description</Label><Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What's this stream about?" /></div>
              <div className="flex items-center gap-3">
                <Switch checked={chatEnabled} onCheckedChange={setChatEnabled} />
                <Label>Enable live chat</Label>
              </div>
              <Button onClick={createStream} className="w-full">Create Stream</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Video className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{streams.length}</p><p className="text-sm text-muted-foreground">Total Streams</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Radio className="h-8 w-8 text-destructive" /><div><p className="text-2xl font-bold">{streams.filter(s => s.status === "live").length}</p><p className="text-sm text-muted-foreground">Live Now</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Eye className="h-8 w-8 text-green-500" /><div><p className="text-2xl font-bold">{streams.reduce((s, st) => s + st.peak_viewers, 0)}</p><p className="text-sm text-muted-foreground">Total Peak Viewers</p></div></div></CardContent></Card>
      </div>

      {/* Streams */}
      {loading ? (
        <p className="text-center text-muted-foreground py-8">Loading...</p>
      ) : streams.length === 0 ? (
        <Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">No live streams yet. Create your first one!</p></CardContent></Card>
      ) : (
        <div className="space-y-4">
          {streams.map(stream => (
            <Card key={stream.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-lg">{stream.title}</CardTitle>
                    <Badge variant={stream.status === "live" ? "destructive" : stream.status === "ended" ? "secondary" : "outline"}>
                      {stream.status === "live" ? "🔴 LIVE" : stream.status}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    {stream.status === "scheduled" && (
                      <Button size="sm" onClick={() => updateStreamStatus(stream.id, "live")}>
                        <Radio className="h-3 w-3 mr-1" /> Go Live
                      </Button>
                    )}
                    {stream.status === "live" && (
                      <Button size="sm" variant="destructive" onClick={() => updateStreamStatus(stream.id, "ended")}>
                        End Stream
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => { addGuest(stream.id); fetchGuests(stream.id); }}>
                      <UserPlus className="h-3 w-3 mr-1" /> Add Guest
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {stream.description && <p className="text-sm text-muted-foreground mb-4">{stream.description}</p>}
                <div className="flex gap-4 text-sm text-muted-foreground mb-4">
                  <span className="flex items-center gap-1"><Eye className="h-4 w-4" /> {stream.viewer_count} viewers</span>
                  <span className="flex items-center gap-1"><Users className="h-4 w-4" /> {stream.peak_viewers} peak</span>
                  <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {new Date(stream.created_at).toLocaleDateString()}</span>
                </div>

                {/* Guest Panel */}
                {guests[stream.id] && guests[stream.id].length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2">Guests ({guests[stream.id].length})</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {guests[stream.id].map(guest => (
                        <div key={guest.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">G{guest.position + 1}</div>
                            <div>
                              <p className="text-sm font-medium">Guest #{guest.position + 1}</p>
                              <Badge variant="outline" className="text-xs">{guest.status}</Badge>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" onClick={() => copyInviteLink(guest.invite_token)} title="Copy invite link"><Copy className="h-3 w-3" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => toggleMute(guest.id, !guest.is_muted, stream.id)}>
                              {guest.is_muted ? <MicOff className="h-3 w-3 text-destructive" /> : <Mic className="h-3 w-3" />}
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => removeGuest(guest.id, stream.id)}><Trash2 className="h-3 w-3 text-destructive" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {!guests[stream.id] && (
                  <Button variant="ghost" size="sm" onClick={() => fetchGuests(stream.id)}>
                    <Users className="h-3 w-3 mr-1" /> Load Guests
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioLiveStream;
