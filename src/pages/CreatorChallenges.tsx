import { useState, useEffect } from "react";
import { Swords, Plus, Trophy, ThumbsUp, Users, Loader2, Timer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import Layout from "@/components/Layout";
import { formatDistanceToNow } from "date-fns";

const CreatorChallenges = () => {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<any[]>([]);
  const [entries, setEntries] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", prize_description: "", challenge_type: "video" });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data: ch } = await supabase.from("creator_challenges").select("*").order("created_at", { ascending: false });
      setChallenges(ch || []);
      if (ch && ch.length > 0) {
        const { data: ent } = await supabase.from("challenge_entries").select("*").in("challenge_id", ch.map((c) => c.id)).order("votes", { ascending: false });
        const grouped: Record<string, any[]> = {};
        (ent || []).forEach((e) => { grouped[e.challenge_id] = [...(grouped[e.challenge_id] || []), e]; });
        setEntries(grouped);
      }
      setLoading(false);
    };
    load();
  }, []);

  const createChallenge = async () => {
    if (!user) return toast.error("Please login");
    if (!form.title) return toast.error("Title required");
    const { error } = await supabase.from("creator_challenges").insert({
      created_by: user.id, title: form.title, description: form.description,
      prize_description: form.prize_description, challenge_type: form.challenge_type,
      end_date: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
    if (error) return toast.error("Failed");
    toast.success("Challenge created!");
    setShowCreate(false);
    const { data } = await supabase.from("creator_challenges").select("*").order("created_at", { ascending: false });
    setChallenges(data || []);
  };

  const vote = async (entryId: string, challengeId: string) => {
    if (!user) return toast.error("Please login to vote");
    const { error } = await supabase.from("challenge_votes").insert({ entry_id: entryId, user_id: user.id });
    if (error?.code === "23505") return toast.error("Already voted");
    if (error) return toast.error("Vote failed");
    await supabase.from("challenge_entries").update({ votes: ((entries[challengeId]?.find((e) => e.id === entryId)?.votes) || 0) + 1 }).eq("id", entryId);
    setEntries((prev) => ({
      ...prev,
      [challengeId]: (prev[challengeId] || []).map((e) => e.id === entryId ? { ...e, votes: (e.votes || 0) + 1 } : e),
    }));
    toast.success("Vote recorded!");
  };

  if (loading) return <Layout><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></Layout>;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto p-4 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Swords className="h-6 w-6 text-primary" /> Creator Challenges</h1>
            <p className="text-sm text-muted-foreground mt-1">Compete, create, and win!</p>
          </div>
          {user && (
            <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4" /> New Challenge
            </button>
          )}
        </div>

        {showCreate && (
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Challenge Title" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description & Rules" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground h-20" />
            <input value={form.prize_description} onChange={(e) => setForm({ ...form, prize_description: e.target.value })} placeholder="Prize (e.g., $100 + Feature)" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <div className="flex gap-2">
              <button onClick={createChallenge} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Launch</button>
              <button onClick={() => setShowCreate(false)} className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-foreground">Cancel</button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {challenges.map((c) => {
            const cEntries = entries[c.id] || [];
            const isActive = c.status === "active";
            return (
              <div key={c.id} className={`rounded-xl border p-4 space-y-3 ${isActive ? "border-primary/30 bg-primary/5" : "border-border bg-card"}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-foreground text-lg">{c.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? "bg-emerald-500/10 text-emerald-500" : "bg-muted text-muted-foreground"}`}>{c.status}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{c.description}</p>
                  </div>
                  {c.prize_description && (
                    <div className="text-right">
                      <Trophy className="h-5 w-5 text-amber-500 ml-auto" />
                      <p className="text-xs text-amber-500 font-medium mt-1">{c.prize_description}</p>
                    </div>
                  )}
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {cEntries.length} entries</span>
                  {c.end_date && <span className="flex items-center gap-1"><Timer className="h-3 w-3" /> Ends {formatDistanceToNow(new Date(c.end_date), { addSuffix: true })}</span>}
                </div>
                {cEntries.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {cEntries.slice(0, 6).map((e, i) => (
                      <div key={e.id} className="flex items-center justify-between rounded-lg border border-border bg-card p-2.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                          <span className="text-sm font-medium text-foreground">{e.title}</span>
                        </div>
                        <button onClick={() => vote(e.id, c.id)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                          <ThumbsUp className="h-3.5 w-3.5" /> {e.votes || 0}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {challenges.length === 0 && (
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <Swords className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">No challenges yet. Be the first to create one!</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default CreatorChallenges;
