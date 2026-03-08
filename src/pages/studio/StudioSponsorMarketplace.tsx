import { useState, useEffect, useCallback } from "react";
import { Handshake, Search, DollarSign, Send, TrendingUp, Filter, Loader2, X, Check, Clock, Ban, ChevronDown, FileText, CalendarDays } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Campaign {
  id: string;
  brand_name: string;
  category: string;
  description: string;
  budget_min: number;
  budget_max: number;
  deadline: string | null;
  requirements: string;
  status: string;
}

interface Proposal {
  id: string;
  campaign_id: string;
  proposed_amount: number;
  pitch: string;
  status: string;
  created_at: string;
  brand_name?: string;
  campaign_desc?: string;
}

interface Deal {
  id: string;
  brand_name: string;
  amount: number;
  status: string;
  deliverables: string;
  deadline: string | null;
  paid_amount: number;
  created_at: string;
  completed_at: string | null;
}

const categories = ["All", "Technology", "Health & Fitness", "Gaming", "Fashion", "Education", "Food", "Travel", "Music"];

const StudioSponsorMarketplace = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("All");
  const [showFilter, setShowFilter] = useState(false);
  const [loading, setLoading] = useState(true);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);

  // Apply modal
  const [applyingTo, setApplyingTo] = useState<Campaign | null>(null);
  const [applyAmount, setApplyAmount] = useState("");
  const [applyPitch, setApplyPitch] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Applied campaign IDs
  const [appliedCampaignIds, setAppliedCampaignIds] = useState<Set<string>>(new Set());

  const fetchCampaigns = useCallback(async () => {
    const { data } = await supabase
      .from("sponsor_campaigns" as any)
      .select("*")
      .eq("status", "open")
      .order("created_at", { ascending: false });
    setCampaigns((data as any[]) || []);
  }, []);

  const fetchProposals = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("sponsor_proposals" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    
    const proposalsList = (data as any[]) || [];
    
    // Enrich with campaign info
    if (proposalsList.length > 0) {
      const campaignIds = [...new Set(proposalsList.map(p => p.campaign_id))];
      const { data: campData } = await supabase
        .from("sponsor_campaigns" as any)
        .select("id, brand_name, description")
        .in("id", campaignIds);
      
      const campMap = new Map((campData as any[] || []).map(c => [c.id, c]));
      proposalsList.forEach(p => {
        const camp = campMap.get(p.campaign_id);
        if (camp) {
          p.brand_name = camp.brand_name;
          p.campaign_desc = camp.description;
        }
      });
    }

    setProposals(proposalsList);
    setAppliedCampaignIds(new Set(proposalsList.map(p => p.campaign_id)));
  }, [user]);

  const fetchDeals = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("sponsor_deals" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setDeals((data as any[]) || []);
  }, [user]);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchCampaigns(), fetchProposals(), fetchDeals()]);
      setLoading(false);
    };
    loadAll();
  }, [fetchCampaigns, fetchProposals, fetchDeals]);

  // Submit proposal
  const handleApply = async () => {
    if (!user || !applyingTo) return;
    if (!applyAmount || !applyPitch.trim()) {
      toast.error("Please fill all fields");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("sponsor_proposals" as any).insert({
        campaign_id: applyingTo.id,
        user_id: user.id,
        proposed_amount: parseFloat(applyAmount),
        pitch: applyPitch,
      } as any);

      if (error) throw error;
      toast.success("Proposal submitted successfully!");
      setApplyingTo(null);
      setApplyAmount("");
      setApplyPitch("");
      fetchProposals();
    } catch (e: any) {
      toast.error(e.message || "Failed to submit");
    }
    setSubmitting(false);
  };

  // Delete proposal
  const deleteProposal = async (id: string) => {
    const { error } = await supabase.from("sponsor_proposals" as any).delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      toast.success("Proposal withdrawn");
      fetchProposals();
    }
  };

  // Mark deal complete
  const markDealComplete = async (dealId: string) => {
    const { error } = await supabase
      .from("sponsor_deals" as any)
      .update({ status: "completed", completed_at: new Date().toISOString() } as any)
      .eq("id", dealId);
    if (error) {
      toast.error("Failed to update");
    } else {
      toast.success("Deal marked as completed!");
      fetchDeals();
    }
  };

  // Filter campaigns
  const filteredCampaigns = campaigns.filter((c) => {
    const matchSearch = c.brand_name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "All" || c.category === filterCat;
    return matchSearch && matchCat;
  });

  // Stats
  const totalEarnings = deals.reduce((sum, d) => sum + (d.paid_amount || 0), 0);
  const activeDeals = deals.filter(d => d.status === "active").length;
  const completedDeals = deals.filter(d => d.status === "completed").length;

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: "bg-yellow-500/10 text-yellow-500",
      accepted: "bg-green-500/10 text-green-500",
      rejected: "bg-red-500/10 text-red-500",
      active: "bg-blue-500/10 text-blue-500",
      completed: "bg-green-500/10 text-green-500",
      cancelled: "bg-red-500/10 text-red-500",
    };
    return styles[status] || "bg-muted text-muted-foreground";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Sponsorship Marketplace</h1>
      <p className="mt-1 text-sm text-muted-foreground">Connect with brands for sponsorship deals</p>

      <Tabs defaultValue="browse" className="mt-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="browse">Browse Campaigns</TabsTrigger>
          <TabsTrigger value="proposals">My Proposals</TabsTrigger>
          <TabsTrigger value="deals">Active Deals</TabsTrigger>
          <TabsTrigger value="earnings">Earnings</TabsTrigger>
        </TabsList>

        {/* Browse Campaigns */}
        <TabsContent value="browse" className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="w-full rounded-lg border border-border bg-background pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div className="relative">
              <button
                onClick={() => setShowFilter(!showFilter)}
                className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm text-muted-foreground hover:bg-secondary"
              >
                <Filter className="h-4 w-4" /> Filter
                {filterCat !== "All" && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{filterCat}</span>
                )}
              </button>
              {showFilter && (
                <div className="absolute right-0 z-10 mt-1 w-48 rounded-xl border border-border bg-card p-2 shadow-lg">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => { setFilterCat(cat); setShowFilter(false); }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                        filterCat === cat ? "bg-primary/10 text-primary font-medium" : "text-foreground hover:bg-secondary"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center py-16">
              <Search className="h-12 w-12 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">No campaigns found</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredCampaigns.map((campaign) => {
                const alreadyApplied = appliedCampaignIds.has(campaign.id);
                return (
                  <div key={campaign.id} className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                            <Handshake className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{campaign.brand_name}</h3>
                            <span className="text-xs text-muted-foreground">{campaign.category}</span>
                          </div>
                        </div>
                        <p className="mt-3 text-sm text-muted-foreground">{campaign.description}</p>
                        {campaign.requirements && (
                          <p className="mt-1 text-xs text-muted-foreground/70 italic">Requirements: {campaign.requirements}</p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" /> ${campaign.budget_min.toLocaleString()} - ${campaign.budget_max.toLocaleString()}
                          </span>
                          {campaign.deadline && <span>Deadline: {campaign.deadline}</span>}
                        </div>
                      </div>
                      {alreadyApplied ? (
                        <span className="flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-2 text-xs font-medium text-green-500">
                          <Check className="h-3 w-3" /> Applied
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            if (!user) { toast.error("Please login first"); return; }
                            setApplyingTo(campaign);
                            setApplyAmount(String(campaign.budget_min));
                          }}
                          className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                        >
                          <Send className="h-3.5 w-3.5" /> Apply
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* My Proposals */}
        <TabsContent value="proposals" className="mt-4">
          {proposals.length === 0 ? (
            <div className="flex flex-col items-center py-16">
              <FileText className="h-12 w-12 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium text-foreground">No proposals yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Browse campaigns and apply to start earning</p>
            </div>
          ) : (
            <div className="space-y-3">
              {proposals.map((p) => (
                <div key={p.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">{p.brand_name || "Campaign"}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(p.status)}`}>
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-1">{p.campaign_desc}</p>
                      <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" /> ${p.proposed_amount.toLocaleString()}
                        </span>
                        <span>{new Date(p.created_at).toLocaleDateString()}</span>
                      </div>
                      {p.pitch && <p className="mt-2 text-xs text-muted-foreground italic">"{p.pitch}"</p>}
                    </div>
                    {p.status === "pending" && (
                      <button
                        onClick={() => deleteProposal(p.id)}
                        className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Active Deals */}
        <TabsContent value="deals" className="mt-4">
          {deals.length === 0 ? (
            <div className="flex flex-col items-center py-16">
              <Handshake className="h-16 w-16 text-muted-foreground" />
              <h2 className="mt-4 font-heading text-lg font-bold text-foreground">No active deals yet</h2>
              <p className="mt-2 max-w-md text-center text-sm text-muted-foreground">
                Once your proposals are accepted, active sponsorship deals will appear here with management tools.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {deals.map((deal) => (
                <div key={deal.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">{deal.brand_name}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge(deal.status)}`}>
                          {deal.status}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" /> ${deal.amount.toLocaleString()}
                        </span>
                        {deal.deadline && (
                          <span className="flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" /> Due: {deal.deadline}
                          </span>
                        )}
                        <span>Paid: ${deal.paid_amount.toLocaleString()}</span>
                      </div>
                      {deal.deliverables && (
                        <p className="mt-2 text-xs text-muted-foreground">{deal.deliverables}</p>
                      )}
                    </div>
                    {deal.status === "active" && (
                      <button
                        onClick={() => markDealComplete(deal.id)}
                        className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-4 py-2 text-xs font-medium text-green-500 hover:bg-green-500/20"
                      >
                        <Check className="h-3.5 w-3.5" /> Mark Complete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Earnings */}
        <TabsContent value="earnings" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Total Earnings</p>
              <p className="mt-1 text-2xl font-bold text-foreground">${totalEarnings.toLocaleString()}</p>
              {totalEarnings > 0 && (
                <p className="mt-1 flex items-center gap-1 text-xs text-green-500">
                  <TrendingUp className="h-3 w-3" /> From sponsorships
                </p>
              )}
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Active Campaigns</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{activeDeals}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground">Completed Deals</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{completedDeals}</p>
            </div>
          </div>

          {/* Earnings history */}
          {deals.filter(d => d.paid_amount > 0).length > 0 && (
            <div className="mt-6 rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Brand</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Amount</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground hidden sm:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {deals.filter(d => d.paid_amount > 0).map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-medium text-foreground">{d.brand_name}</td>
                      <td className="px-4 py-3 text-foreground">${d.paid_amount.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusBadge(d.status)}`}>{d.status}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">
                        {new Date(d.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {deals.filter(d => d.paid_amount > 0).length === 0 && (
            <div className="mt-6 flex flex-col items-center py-8 rounded-xl border border-border bg-card">
              <DollarSign className="h-10 w-10 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">No earnings yet. Complete deals to start earning!</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Apply Modal */}
      {applyingTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setApplyingTo(null)}>
          <div className="mx-4 w-full max-w-md rounded-2xl border border-border bg-card p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-foreground">Apply to {applyingTo.brand_name}</h3>
              <button onClick={() => setApplyingTo(null)} className="rounded-full p-1 hover:bg-secondary">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <p className="text-sm text-muted-foreground mb-1">{applyingTo.description}</p>
            <p className="text-xs text-muted-foreground mb-4">
              Budget: ${applyingTo.budget_min.toLocaleString()} - ${applyingTo.budget_max.toLocaleString()}
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Your Proposed Amount ($)</label>
                <input
                  type="number"
                  value={applyAmount}
                  onChange={(e) => setApplyAmount(e.target.value)}
                  placeholder="e.g. 500"
                  min={0}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Your Pitch</label>
                <textarea
                  value={applyPitch}
                  onChange={(e) => setApplyPitch(e.target.value)}
                  placeholder="Explain why you're a great fit for this campaign..."
                  rows={4}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setApplyingTo(null)}
                  className="rounded-full border border-border px-5 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApply}
                  disabled={submitting || !applyAmount || !applyPitch.trim()}
                  className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Submit Proposal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioSponsorMarketplace;
