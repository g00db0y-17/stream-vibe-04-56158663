import { useState } from "react";
import { GitBranch, Plus, Eye, CheckCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const StudioInteractiveStory = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");

  const { data: stories = [], isLoading } = useQuery({
    queryKey: ["interactive-stories", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from("interactive_stories").select("*").eq("creator_id", user.id).order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const createStory = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("interactive_stories").insert({ creator_id: user.id, title, description: desc });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Interactive story created");
      qc.invalidateQueries({ queryKey: ["interactive-stories"] });
      setOpen(false);
      setTitle("");
      setDesc("");
    },
    onError: () => toast.error("Failed to create story"),
  });

  if (isLoading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <GitBranch className="h-6 w-6 text-primary" /> Interactive Story Mode
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Create branching video stories with viewer choices</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" /> New Story</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Interactive Story</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Story title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <Textarea placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
              <Button className="w-full" onClick={() => createStory.mutate()} disabled={!title || createStory.isPending}>
                {createStory.isPending ? "Creating..." : "Create Story"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="pt-4 text-center">
          <p className="text-2xl font-bold text-foreground">{stories.length}</p>
          <p className="text-xs text-muted-foreground">Total Stories</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <p className="text-2xl font-bold text-primary">{stories.filter((s: any) => s.status === "published").length}</p>
          <p className="text-xs text-muted-foreground">Published</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <p className="text-2xl font-bold text-foreground">{stories.reduce((a: number, s: any) => a + (s.views || 0), 0)}</p>
          <p className="text-xs text-muted-foreground">Total Views</p>
        </CardContent></Card>
      </div>

      {stories.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <GitBranch className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>No interactive stories yet. Create your first branching story!</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {stories.map((story: any) => (
            <Card key={story.id}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-foreground">{story.title}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{story.description || "No description"}</p>
                  </div>
                  <Badge variant={story.status === "published" ? "default" : "secondary"}>{story.status}</Badge>
                </div>
                <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><GitBranch className="h-3 w-3" /> {story.total_paths} paths</span>
                  <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" /> {story.total_endings} endings</span>
                  <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {story.views} views</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioInteractiveStory;
