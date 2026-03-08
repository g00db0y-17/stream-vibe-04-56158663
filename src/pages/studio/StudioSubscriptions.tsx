import { useState, useEffect } from "react";
import { Crown, Plus, Users, DollarSign, Star, Loader2, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const StudioSubscriptions = () => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", price: "", badge_icon: "⭐", tier_level: 1 });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const [{ data: p }, { data: m }] = await Promise.all([
        supabase.from("creator_subscription_plans").select("*").eq("creator_id", user.id).order("tier_level"),
        supabase.from("creator_subscription_members").select("*, creator_subscription_plans(name)").eq("creator_id", user.id).order("subscribed_at", { ascending: false }),
      ]);
      setPlans(p || []);
      setMembers(m || []);
      setLoading(false);
    };
    load();
  }, [user]);

  const createPlan = async () => {
    if (!user || !form.name || !form.price) return toast.error("Fill in name and price");
    const { error } = await supabase.from("creator_subscription_plans").insert({
      creator_id: user.id, name: form.name, description: form.description,
      price: parseFloat(form.price), badge_icon: form.badge_icon, tier_level: form.tier_level,
    });
    if (error) return toast.error("Failed to create plan");
    toast.success("Plan created!");
    setShowCreate(false);
    setForm({ name: "", description: "", price: "", badge_icon: "⭐", tier_level: 1 });
    const { data } = await supabase.from("creator_subscription_plans").select("*").eq("creator_id", user.id).order("tier_level");
    setPlans(data || []);
  };

  const togglePlan = async (id: string, active: boolean) => {
    await supabase.from("creator_subscription_plans").update({ is_active: !active }).eq("id", id);
    setPlans((p) => p.map((x) => (x.id === id ? { ...x, is_active: !active } : x)));
    toast.success(active ? "Plan deactivated" : "Plan activated");
  };

  const deletePlan = async (id: string) => {
    if (!confirm("Delete this plan?")) return;
    await supabase.from("creator_subscription_plans").delete().eq("id", id);
    setPlans((p) => p.filter((x) => x.id !== id));
    toast.success("Plan deleted");
  };

  const totalRevenue = members.length * (plans[0]?.price || 0);
  const TIER_BADGES = ["🥉", "🥈", "🥇", "💎", "👑"];

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Crown className="h-6 w-6 text-primary" /> Subscription Channels</h1>
          <p className="text-sm text-muted-foreground mt-1">Create paid membership tiers for your audience</p>
        </div>
        <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> New Plan
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Plans", value: plans.length, icon: Crown },
          { label: "Active Subscribers", value: members.filter((m) => m.status === "active").length, icon: Users },
          { label: "Est. Revenue", value: `$${totalRevenue}`, icon: DollarSign },
          { label: "Avg. Rating", value: "4.8", icon: Star },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-4">
            <s.icon className="h-5 w-5 text-primary" />
            <p className="mt-1 text-xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="font-semibold text-foreground">Create New Plan</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Plan Name" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Price ($/month)" type="number" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground sm:col-span-2" />
            <select value={form.tier_level} onChange={(e) => setForm({ ...form, tier_level: parseInt(e.target.value) })} className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
              {[1, 2, 3, 4, 5].map((t) => <option key={t} value={t}>Tier {t} {TIER_BADGES[t - 1]}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={createPlan} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Create</button>
            <button onClick={() => setShowCreate(false)} className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-foreground">Cancel</button>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Your Plans</h2>
        {plans.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center"><p className="text-muted-foreground">No plans yet. Create your first subscription plan!</p></div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((p) => (
              <div key={p.id} className={`rounded-xl border p-4 ${p.is_active ? "border-primary/30 bg-primary/5" : "border-border bg-card opacity-60"}`}>
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{p.badge_icon}</span>
                  <div className="flex gap-1">
                    <button onClick={() => togglePlan(p.id, p.is_active)} className="p-1.5 rounded-lg hover:bg-secondary">
                      {p.is_active ? <ToggleRight className="h-5 w-5 text-primary" /> : <ToggleLeft className="h-5 w-5 text-muted-foreground" />}
                    </button>
                    <button onClick={() => deletePlan(p.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <h3 className="mt-2 font-semibold text-foreground">{p.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{p.description || "No description"}</p>
                <p className="mt-2 text-xl font-bold text-primary">${p.price}<span className="text-xs text-muted-foreground font-normal">/mo</span></p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Recent Subscribers</h2>
        {members.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center"><p className="text-muted-foreground text-sm">No subscribers yet</p></div>
        ) : (
          <div className="space-y-2">
            {members.slice(0, 20).map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{m.creator_subscription_plans?.name || "Plan"}</p>
                  <p className="text-xs text-muted-foreground">Subscriber: {m.subscriber_id.slice(0, 8)}...</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${m.status === "active" ? "bg-emerald-500/10 text-emerald-500" : "bg-muted text-muted-foreground"}`}>{m.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudioSubscriptions;
