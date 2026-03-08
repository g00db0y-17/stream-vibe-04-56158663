import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Handshake, Send, MessageSquare, CheckCircle, XCircle, Users, Plus } from "lucide-react";

interface CollabRequest {
  id: string;
  requester_id: string;
  target_id: string;
  title: string;
  description: string | null;
  project_type: string;
  status: string;
  message: string | null;
  created_at: string;
}

interface CollabMessage {
  id: string;
  collab_id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

const StudioCollabMarketplace = () => {
  const { user } = useAuth();
  const [sent, setSent] = useState<CollabRequest[]>([]);
  const [received, setReceived] = useState<CollabRequest[]>([]);
  const [messages, setMessages] = useState<Record<string, CollabMessage[]>>({});
  const [showCreate, setShowCreate] = useState(false);
  const [newMsg, setNewMsg] = useState("");
  const [activeCollab, setActiveCollab] = useState<string | null>(null);
  const [form, setForm] = useState({ target_email: "", title: "", description: "", project_type: "video" });
  const [creators, setCreators] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    fetchCollabs();
    supabase.from("profiles").select("user_id, display_name, username, avatar_url, is_verified").limit(50)
      .then(({ data }) => setCreators((data || []).filter((c: any) => c.user_id !== user.id)));
  }, [user]);

  const fetchCollabs = async () => {
    if (!user) return;
    const { data: s } = await supabase.from("collab_requests").select("*").eq("requester_id", user.id).order("created_at", { ascending: false });
    setSent((s as any[]) || []);
    const { data: r } = await supabase.from("collab_requests").select("*").eq("target_id", user.id).order("created_at", { ascending: false });
    setReceived((r as any[]) || []);
  };

  const fetchMessages = async (collabId: string) => {
    const { data } = await supabase.from("collab_messages").select("*").eq("collab_id", collabId).order("created_at");
    setMessages(prev => ({ ...prev, [collabId]: (data as any[]) || [] }));
    setActiveCollab(collabId);
  };

  const sendRequest = async () => {
    if (!user || !form.title.trim()) { toast.error("Title is required"); return; }
    const target = creators.find(c => c.display_name === form.target_email || c.username === form.target_email);
    if (!target) { toast.error("Creator not found"); return; }

    await supabase.from("collab_requests").insert({
      requester_id: user.id, target_id: target.user_id,
      title: form.title, description: form.description, project_type: form.project_type
    } as any);
    toast.success("Collaboration request sent!");
    setForm({ target_email: "", title: "", description: "", project_type: "video" });
    setShowCreate(false);
    fetchCollabs();
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("collab_requests").update({ status }).eq("id", id);
    toast.success(`Request ${status}`);
    fetchCollabs();
  };

  const sendMessage = async () => {
    if (!user || !activeCollab || !newMsg.trim()) return;
    await supabase.from("collab_messages").insert({
      collab_id: activeCollab, sender_id: user.id, message: newMsg.trim()
    } as any);
    setNewMsg("");
    fetchMessages(activeCollab);
  };

  const statusColor = (s: string) => s === "accepted" ? "default" : s === "rejected" ? "destructive" : "outline";

  const renderCollabCard = (collab: CollabRequest, type: "sent" | "received") => (
    <Card key={collab.id}>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-foreground">{collab.title}</h3>
          <Badge variant={statusColor(collab.status)}>{collab.status}</Badge>
        </div>
        {collab.description && <p className="text-sm text-muted-foreground mb-3">{collab.description}</p>}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <Badge variant="outline">{collab.project_type}</Badge>
          <span>{new Date(collab.created_at).toLocaleDateString()}</span>
        </div>
        <div className="flex gap-2">
          {type === "received" && collab.status === "pending" && (
            <>
              <Button size="sm" onClick={() => updateStatus(collab.id, "accepted")}><CheckCircle className="h-3 w-3 mr-1" /> Accept</Button>
              <Button size="sm" variant="destructive" onClick={() => updateStatus(collab.id, "rejected")}><XCircle className="h-3 w-3 mr-1" /> Decline</Button>
            </>
          )}
          <Button size="sm" variant="outline" onClick={() => fetchMessages(collab.id)}>
            <MessageSquare className="h-3 w-3 mr-1" /> Messages
          </Button>
        </div>

        {activeCollab === collab.id && (
          <div className="mt-4 border-t border-border pt-3">
            <div className="max-h-48 overflow-y-auto space-y-2 mb-3">
              {(messages[collab.id] || []).length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No messages yet</p>
              ) : (
                (messages[collab.id] || []).map(m => (
                  <div key={m.id} className={`p-2 rounded-lg text-sm ${m.sender_id === user?.id ? "bg-primary/10 ml-8" : "bg-muted mr-8"}`}>
                    <p className="text-foreground">{m.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(m.created_at).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-2">
              <Input value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Type a message..." className="h-8" onKeyDown={e => e.key === "Enter" && sendMessage()} />
              <Button size="sm" onClick={sendMessage}><Send className="h-3 w-3" /></Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Creator Collaboration Marketplace</h1>
          <p className="text-muted-foreground">Connect and collaborate with other creators</p>
        </div>
        <Dialog open={showCreate} onOpenChange={setShowCreate}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Request</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Send Collaboration Request</DialogTitle></DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Creator (display name or username)</Label>
                <Input value={form.target_email} onChange={e => setForm(f => ({ ...f, target_email: e.target.value }))} placeholder="Creator name..." />
                {form.target_email && (
                  <div className="mt-1 max-h-32 overflow-y-auto">
                    {creators.filter(c => (c.display_name || "").toLowerCase().includes(form.target_email.toLowerCase()) || (c.username || "").toLowerCase().includes(form.target_email.toLowerCase())).slice(0, 5).map(c => (
                      <button key={c.user_id} onClick={() => setForm(f => ({ ...f, target_email: c.display_name || c.username }))} className="block w-full text-left px-2 py-1 text-sm hover:bg-muted rounded">{c.display_name} {c.username && `@${c.username}`}</button>
                    ))}
                  </div>
                )}
              </div>
              <div><Label>Project Title *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div>
                <Label>Project Type</Label>
                <Select value={form.project_type} onValueChange={v => setForm(f => ({ ...f, project_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="podcast">Podcast</SelectItem>
                    <SelectItem value="live">Live Stream</SelectItem>
                    <SelectItem value="course">Course</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={sendRequest} className="w-full">Send Request</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Handshake className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{sent.length + received.length}</p><p className="text-sm text-muted-foreground">Total Collabs</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><CheckCircle className="h-8 w-8 text-green-500" /><div><p className="text-2xl font-bold">{[...sent, ...received].filter(c => c.status === "accepted").length}</p><p className="text-sm text-muted-foreground">Active</p></div></div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="flex items-center gap-3"><Users className="h-8 w-8 text-orange-500" /><div><p className="text-2xl font-bold">{creators.length}</p><p className="text-sm text-muted-foreground">Available Creators</p></div></div></CardContent></Card>
      </div>

      <Tabs defaultValue="received">
        <TabsList>
          <TabsTrigger value="received">Received ({received.length})</TabsTrigger>
          <TabsTrigger value="sent">Sent ({sent.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="received" className="space-y-4 mt-4">
          {received.length === 0 ? <p className="text-center text-muted-foreground py-8">No collaboration requests received yet</p> : received.map(c => renderCollabCard(c, "received"))}
        </TabsContent>
        <TabsContent value="sent" className="space-y-4 mt-4">
          {sent.length === 0 ? <p className="text-center text-muted-foreground py-8">No collaboration requests sent yet</p> : sent.map(c => renderCollabCard(c, "sent"))}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StudioCollabMarketplace;
