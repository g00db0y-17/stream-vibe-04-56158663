import { useState, useEffect } from "react";
import { Users, MessageCircle, Plus, BarChart3, XCircle, Loader2, Heart, Trash2, Pin, Image as ImageIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const StudioCommunity = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<any[]>([]);
  const [polls, setPolls] = useState<any[]>([]);
  const [pollVotes, setPollVotes] = useState<any[]>([]);

  // Create Post Modal
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postSubmitting, setPostSubmitting] = useState(false);

  // Create Poll Modal
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollSubmitting, setPollSubmitting] = useState(false);

  const loadData = async () => {
    if (!user) return;
    const [postsRes, pollsRes, votesRes] = await Promise.all([
      supabase.from("fan_club_posts").select("*").eq("creator_id", user.id).order("created_at", { ascending: false }),
      supabase.from("community_polls").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("community_poll_votes").select("*"),
    ]);
    setPosts(postsRes.data || []);
    setPolls(pollsRes.data || []);
    setPollVotes(votesRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleCreatePost = async () => {
    if (!user) return;
    if (!postTitle.trim()) {
      toast.error("Title is required");
      return;
    }
    setPostSubmitting(true);
    try {
      const { error } = await supabase.from("fan_club_posts").insert({
        creator_id: user.id,
        title: postTitle.trim(),
        content: postContent.trim(),
        media_type: "text",
      });
      if (error) throw error;
      toast.success("Post created successfully!");
      setShowCreatePost(false);
      setPostTitle("");
      setPostContent("");
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed to create post");
    } finally {
      setPostSubmitting(false);
    }
  };

  const handleCreatePoll = async () => {
    if (!user) return;
    if (!pollQuestion.trim()) {
      toast.error("Question is required");
      return;
    }
    const validOptions = pollOptions.filter(o => o.trim());
    if (validOptions.length < 2) {
      toast.error("At least 2 options are required");
      return;
    }
    setPollSubmitting(true);
    try {
      const { error } = await supabase.from("community_polls").insert({
        user_id: user.id,
        question: pollQuestion.trim(),
        options: validOptions,
      });
      if (error) throw error;
      toast.success("Poll created successfully!");
      setShowCreatePoll(false);
      setPollQuestion("");
      setPollOptions(["", ""]);
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed to create poll");
    } finally {
      setPollSubmitting(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    const { error } = await supabase.from("fan_club_posts").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete post");
    } else {
      toast.success("Post deleted");
      await loadData();
    }
  };

  const handleTogglePin = async (id: string, currentPin: boolean) => {
    const { error } = await supabase.from("fan_club_posts").update({ is_pinned: !currentPin }).eq("id", id);
    if (!error) {
      toast.success(currentPin ? "Post unpinned" : "Post pinned");
      await loadData();
    }
  };

  const handleDeletePoll = async (id: string) => {
    const { error } = await supabase.from("community_polls").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete poll");
    } else {
      toast.success("Poll deleted");
      await loadData();
    }
  };

  const handleClosePoll = async (id: string) => {
    const { error } = await supabase.from("community_polls").update({ is_active: false }).eq("id", id);
    if (!error) {
      toast.success("Poll closed");
      await loadData();
    }
  };

  const addPollOption = () => {
    if (pollOptions.length < 6) setPollOptions([...pollOptions, ""]);
  };

  const updatePollOption = (index: number, value: string) => {
    const updated = [...pollOptions];
    updated[index] = value;
    setPollOptions(updated);
  };

  const removePollOption = (index: number) => {
    if (pollOptions.length > 2) setPollOptions(pollOptions.filter((_, i) => i !== index));
  };

  const getVotesForPoll = (pollId: string) => pollVotes.filter(v => v.poll_id === pollId);

  if (loading) {
    return (
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Community</h1>
        <p className="mt-1 text-sm text-muted-foreground">Engage with your audience</p>
        <div className="mt-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Community</h1>
          <p className="mt-1 text-sm text-muted-foreground">Engage with your audience</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreatePost(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Create Post
          </Button>
          <Button variant="outline" onClick={() => setShowCreatePoll(true)} className="gap-2">
            <BarChart3 className="h-4 w-4" /> Create Poll
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{posts.length}</p>
          <p className="text-xs text-muted-foreground">Posts</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{polls.length}</p>
          <p className="text-xs text-muted-foreground">Polls</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{posts.reduce((s, p) => s + (p.likes || 0), 0)}</p>
          <p className="text-xs text-muted-foreground">Total Likes</p>
        </div>
      </div>

      <Tabs defaultValue="posts" className="mt-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="posts">Posts ({posts.length})</TabsTrigger>
          <TabsTrigger value="polls">Polls ({polls.length})</TabsTrigger>
        </TabsList>

        {/* Posts Tab */}
        <TabsContent value="posts" className="mt-4">
          {posts.length === 0 ? (
            <div className="flex flex-col items-center py-16 rounded-xl border border-border">
              <Users className="h-12 w-12 text-muted-foreground" />
              <h2 className="mt-4 font-heading text-lg font-bold text-foreground">No posts yet</h2>
              <p className="mt-2 text-sm text-muted-foreground">Create your first community post to engage with subscribers.</p>
              <Button onClick={() => setShowCreatePost(true)} className="mt-4 gap-2">
                <Plus className="h-4 w-4" /> Create Post
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map(post => (
                <div key={post.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {post.is_pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                        <h3 className="font-semibold text-foreground">{post.title}</h3>
                      </div>
                      {post.content && <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{post.content}</p>}
                      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {post.likes} likes</span>
                        <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {post.comments_count} comments</span>
                        <span>{new Date(post.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 ml-3">
                      <button onClick={() => handleTogglePin(post.id, post.is_pinned)}
                        className={`rounded-lg p-2 hover:bg-secondary ${post.is_pinned ? "text-primary" : "text-muted-foreground"}`}
                        title={post.is_pinned ? "Unpin" : "Pin"}>
                        <Pin className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeletePost(post.id)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Polls Tab */}
        <TabsContent value="polls" className="mt-4">
          {polls.length === 0 ? (
            <div className="flex flex-col items-center py-16 rounded-xl border border-border">
              <BarChart3 className="h-12 w-12 text-muted-foreground" />
              <h2 className="mt-4 font-heading text-lg font-bold text-foreground">No polls yet</h2>
              <p className="mt-2 text-sm text-muted-foreground">Create a poll to gather feedback from your community.</p>
              <Button onClick={() => setShowCreatePoll(true)} className="mt-4 gap-2">
                <Plus className="h-4 w-4" /> Create Poll
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {polls.map(poll => {
                const votes = getVotesForPoll(poll.id);
                const totalVotes = votes.length;
                const options = (Array.isArray(poll.options) ? poll.options : []) as string[];

                return (
                  <div key={poll.id} className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-foreground">{poll.question}</h3>
                          {!poll.is_active && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">Closed</span>
                          )}
                        </div>

                        <div className="mt-3 space-y-2">
                          {options.map((opt: string, idx: number) => {
                            const optVotes = votes.filter(v => v.option_index === idx).length;
                            const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                            return (
                              <div key={idx} className="relative rounded-lg border border-border overflow-hidden">
                                <div className="absolute inset-0 bg-primary/10 transition-all" style={{ width: `${pct}%` }} />
                                <div className="relative flex items-center justify-between px-3 py-2">
                                  <span className="text-sm text-foreground">{opt}</span>
                                  <span className="text-xs font-medium text-muted-foreground">{optVotes} votes ({pct}%)</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{totalVotes} total votes</span>
                          <span>{new Date(poll.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-3">
                        {poll.is_active && (
                          <button onClick={() => handleClosePoll(poll.id)}
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary" title="Close poll">
                            Close
                          </button>
                        )}
                        <button onClick={() => handleDeletePoll(poll.id)}
                          className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Post Modal */}
      {showCreatePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="text-lg font-bold text-foreground">Create Post</h3>
              <button onClick={() => setShowCreatePost(false)} className="rounded-full p-1.5 hover:bg-secondary">
                <XCircle className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground">Title</label>
                <Input value={postTitle} onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="What's on your mind?" maxLength={200} className="mt-1.5" />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Content</label>
                <textarea value={postContent} onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Share an update with your community..."
                  rows={5} maxLength={2000}
                  className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none" />
                <p className="text-xs text-muted-foreground mt-1">{postContent.length}/2000</p>
              </div>
              <Button onClick={handleCreatePost} className="w-full" disabled={!postTitle.trim() || postSubmitting}>
                {postSubmitting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Publishing...</> : "Publish Post"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create Poll Modal */}
      {showCreatePoll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="text-lg font-bold text-foreground">Create Poll</h3>
              <button onClick={() => setShowCreatePoll(false)} className="rounded-full p-1.5 hover:bg-secondary">
                <XCircle className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground">Question</label>
                <Input value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Ask your community a question..." maxLength={300} className="mt-1.5" />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Options</label>
                <div className="mt-2 space-y-2">
                  {pollOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-medium text-muted-foreground w-5">{idx + 1}.</span>
                      <Input value={opt} onChange={(e) => updatePollOption(idx, e.target.value)}
                        placeholder={`Option ${idx + 1}`} maxLength={100} className="flex-1" />
                      {pollOptions.length > 2 && (
                        <button onClick={() => removePollOption(idx)} className="rounded-lg p-2 text-muted-foreground hover:text-destructive">
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {pollOptions.length < 6 && (
                  <button onClick={addPollOption} className="mt-2 flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    <Plus className="h-3.5 w-3.5" /> Add option
                  </button>
                )}
              </div>
              <Button onClick={handleCreatePoll} className="w-full"
                disabled={!pollQuestion.trim() || pollOptions.filter(o => o.trim()).length < 2 || pollSubmitting}>
                {pollSubmitting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating...</> : "Create Poll"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioCommunity;
