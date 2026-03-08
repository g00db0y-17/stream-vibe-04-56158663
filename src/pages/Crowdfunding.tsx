import { useState, useEffect } from "react";
import { Target, Plus, DollarSign, Users, TrendingUp, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import Layout from "@/components/Layout";

const Crowdfunding = () => {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [contributing, setContributing] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ title: "", description: "", goal_amount: "", category: "General" });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from("crowdfunding_campaigns").select("*").eq("status", "active").order("created_at", { ascending: false });
      setCampaigns(data || []);
      setLoading(false);
    };
    load();
  }, []);

  const createCampaign = async () => {
    if (!user) return toast.error("Please login");
    if (!form.title || !form.goal_amount) return toast.error("Fill in title and goal");
    const { error } = await supabase.from("crowdfunding_campaigns").insert({
      creator_id: user.id, title: form.title, description: form.description,
      goal_amount: parseFloat(form.goal_amount), category: form.category,
    });
    if (error) return toast.error("Failed to create");
    toast.success("Campaign created!");
    setShowCreate(false);
    setForm({ title: "", description: "", goal_amount: "", category: "General" });
    const { data } = await supabase.from("crowdfunding_campaigns").select("*").eq("status", "active").order("created_at", { ascending: false });
    setCampaigns(data || []);
  };

  const contribute = async (campaignId: string) => {
    if (!user) return toast.error("Please login");
    if (!amount || parseFloat(amount) <= 0) return toast.error("Enter a valid amount");
    const amt = parseFloat(amount);
    const { error } = await supabase.from("crowdfunding_contributions").insert({
      campaign_id: campaignId, contributor_id: user.id, amount: amt, message,
    });
    if (error) return toast.error("Contribution failed");
    // Update campaign raised amount
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (campaign) {
      await supabase.from("crowdfunding_campaigns").update({
        raised_amount: (campaign.raised_amount || 0) + amt,
        backers_count: (campaign.backers_count || 0) + 1,
      }).eq("id", campaignId);
    }
    setCampaigns((prev) => prev.map((c) => c.id === campaignId ? { ...c, raised_amount: (c.raised_amount || 0) + amt, backers_count: (c.backers_count || 0) + 1 } : c));
    toast.success("Thank you for your contribution!");
    setContributing(null);
    setAmount("");
    setMessage("");
  };

  if (loading) return <Layout><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></Layout>;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto p-4 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Target className="h-6 w-6 text-primary" /> Crowdfunding</h1>
            <p className="text-sm text-muted-foreground mt-1">Support creators and fund amazing projects</p>
          </div>
          {user && (
            <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4" /> Create Campaign
            </button>
          )}
        </div>

        {showCreate && (
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="font-semibold text-foreground">New Campaign</h3>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Campaign Title" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe your project..." className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground h-20" />
            <div className="grid grid-cols-2 gap-3">
              <input value={form.goal_amount} onChange={(e) => setForm({ ...form, goal_amount: e.target.value })} placeholder="Goal Amount ($)" type="number" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
                {["General", "Music", "Film", "Tech", "Art", "Education"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button onClick={createCampaign} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Launch Campaign</button>
              <button onClick={() => setShowCreate(false)} className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-foreground">Cancel</button>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((c) => {
            const pct = c.goal_amount > 0 ? Math.min(100, (c.raised_amount / c.goal_amount) * 100) : 0;
            return (
              <div key={c.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{c.category}</span>
                </div>
                <h3 className="font-semibold text-foreground">{c.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2">{c.description || "No description"}</p>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-bold text-primary">${(c.raised_amount || 0).toLocaleString()}</span>
                    <span className="text-muted-foreground">of ${(c.goal_amount || 0).toLocaleString()}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {c.backers_count || 0} backers</span>
                  <span>{pct.toFixed(0)}% funded</span>
                </div>
                {contributing === c.id ? (
                  <div className="space-y-2">
                    <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount ($)" type="number" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
                    <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message (optional)" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
                    <div className="flex gap-2">
                      <button onClick={() => contribute(c.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">Contribute</button>
                      <button onClick={() => setContributing(null)} className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium text-foreground">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => user ? setContributing(c.id) : toast.error("Please login")} className="w-full rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors">
                    <DollarSign className="h-4 w-4 inline mr-1" /> Back this Project
                  </button>
                )}
              </div>
            );
          })}
          {campaigns.length === 0 && (
            <div className="col-span-full rounded-xl border border-border bg-card p-12 text-center">
              <Target className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">No active campaigns yet</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Crowdfunding;
