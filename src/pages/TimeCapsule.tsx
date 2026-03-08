import { useState } from "react";
import { Clock, Lock, Unlock, Plus, Loader2, Globe, EyeOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";

const TimeCapsule = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [unlockDate, setUnlockDate] = useState("");
  const [isPublic, setIsPublic] = useState(false);

  const { data: capsules = [], isLoading } = useQuery({
    queryKey: ["time-capsules", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from("time_capsules").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const createCapsule = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("time_capsules").insert({
        user_id: user.id, title, description: desc,
        unlock_date: new Date(unlockDate).toISOString(), is_public: isPublic,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Time capsule created!");
      qc.invalidateQueries({ queryKey: ["time-capsules"] });
      setOpen(false);
      setTitle(""); setDesc(""); setUnlockDate("");
    },
    onError: () => toast.error("Failed to create capsule"),
  });

  const isUnlocked = (date: string) => new Date(date) <= new Date();

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
              <Clock className="h-6 w-6 text-primary" /> Video Time Capsules
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Lock videos to be revealed in the future</p>
          </div>
          {user && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> New Capsule</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create Time Capsule</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <Input placeholder="Capsule title" value={title} onChange={(e) => setTitle(e.target.value)} />
                  <Textarea placeholder="Message for the future..." value={desc} onChange={(e) => setDesc(e.target.value)} />
                  <div>
                    <label className="text-sm font-medium text-foreground">Unlock Date</label>
                    <Input type="datetime-local" value={unlockDate} onChange={(e) => setUnlockDate(e.target.value)} min={new Date().toISOString().slice(0, 16)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">Make public after unlock</span>
                    <Switch checked={isPublic} onCheckedChange={setIsPublic} />
                  </div>
                  <Button className="w-full" onClick={() => createCapsule.mutate()} disabled={!title || !unlockDate || createCapsule.isPending}>
                    {createCapsule.isPending ? "Creating..." : "Create Capsule"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : !user ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">Please log in to create time capsules.</CardContent></Card>
        ) : capsules.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No time capsules yet. Create your first memory!</p>
          </CardContent></Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {capsules.map((c: any) => {
              const unlocked = isUnlocked(c.unlock_date);
              return (
                <Card key={c.id} className={unlocked ? "border-primary/30 bg-primary/5" : ""}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {unlocked ? <Unlock className="h-5 w-5 text-primary" /> : <Lock className="h-5 w-5 text-muted-foreground" />}
                        <div>
                          <p className="font-medium text-foreground">{c.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{unlocked ? "Unlocked!" : `Unlocks ${new Date(c.unlock_date).toLocaleDateString()}`}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {c.is_public ? <Globe className="h-3.5 w-3.5 text-muted-foreground" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
                        <Badge variant={unlocked ? "default" : "secondary"}>{unlocked ? "Open" : "Locked"}</Badge>
                      </div>
                    </div>
                    {unlocked && c.description && <p className="text-sm text-muted-foreground mt-2">{c.description}</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default TimeCapsule;
