import { useState, useEffect } from "react";
import { DollarSign, CheckCircle, XCircle, Search, Clock, Eye, Key } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const AdminMonetizationRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [selectedReq, setSelectedReq] = useState<any | null>(null);
  const [adminNote, setAdminNote] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      const [monRes, profRes] = await Promise.all([
        supabase.from("monetization").select("*").neq("application_status", "none").order("application_date", { ascending: false }),
        supabase.from("profiles").select("*"),
      ]);
      setRequests(monRes.data || []);
      setProfiles(profRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const getProfile = (userId: string) => profiles.find((p) => p.user_id === userId);

  const generateCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "SV-";
    for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  };

  const handleApprove = async (userId: string) => {
    const uniqueCode = generateCode();
    const { error } = await supabase.from("monetization").update({
      application_status: "approved",
      is_monetized: true,
      monetization_code: uniqueCode,
      code_sent_at: new Date().toISOString(),
    } as any).eq("user_id", userId);
    if (!error) {
      setRequests((prev) => prev.map((r) =>
        r.user_id === userId ? { ...r, application_status: "approved", is_monetized: true, monetization_code: uniqueCode } : r
      ));
      toast.success(`✅ Approved & Monetization activated! Code: ${uniqueCode}`);
    } else {
      toast.error("Failed to approve");
    }
  };

  const handleReject = async (userId: string) => {
    const { error } = await supabase.from("monetization").update({
      application_status: "rejected",
      is_monetized: false,
    } as any).eq("user_id", userId);
    if (!error) {
      setRequests((prev) => prev.map((r) =>
        r.user_id === userId ? { ...r, application_status: "rejected", is_monetized: false } : r
      ));
      toast.success("❌ Monetization request rejected");
    } else {
      toast.error("Failed to reject");
    }
  };

  const filtered = requests
    .filter((r) => filter === "all" || r.application_status === filter)
    .filter((r) => {
      if (!search) return true;
      const p = getProfile(r.user_id);
      return p?.display_name?.toLowerCase().includes(search.toLowerCase()) || r.user_id.includes(search);
    });

  const pendingCount = requests.filter((r) => r.application_status === "pending").length;
  const approvedCount = requests.filter((r) => r.application_status === "approved").length;
  const rejectedCount = requests.filter((r) => r.application_status === "rejected").length;

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>;

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Manage Monetization Requests</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review and approve/reject creator monetization applications</p>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total", count: requests.length, color: "bg-primary/10 text-primary" },
          { label: "Pending", count: pendingCount, color: "bg-yellow-500/10 text-yellow-500" },
          { label: "Approved", count: approvedCount, color: "bg-green-500/10 text-green-500" },
          { label: "Rejected", count: rejectedCount, color: "bg-destructive/10 text-destructive" },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl border border-border p-4 ${s.color}`}>
            <p className="text-2xl font-bold">{s.count}</p>
            <p className="text-xs font-medium opacity-80">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter & Search */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or user ID..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Requests List */}
      <div className="mt-4 space-y-3">
        {filtered.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <DollarSign className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-3 text-muted-foreground">No monetization requests found</p>
          </div>
        )}

        {filtered.map((r) => {
          const profile = getProfile(r.user_id);
          return (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                {/* User Info */}
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {(profile?.display_name || "U")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{profile?.display_name || "Unknown"}</p>
                    <p className="text-xs text-muted-foreground">{r.user_id.slice(0, 16)}...</p>
                  </div>
                </div>

                {/* Status Badge */}
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                  r.application_status === "pending"
                    ? "bg-yellow-500/20 text-yellow-500"
                    : r.application_status === "approved"
                    ? "bg-green-500/20 text-green-500"
                    : "bg-destructive/20 text-destructive"
                }`}>
                  {r.application_status === "pending" && <Clock className="mr-1 inline h-3 w-3" />}
                  {r.application_status === "approved" && <CheckCircle className="mr-1 inline h-3 w-3" />}
                  {r.application_status === "rejected" && <XCircle className="mr-1 inline h-3 w-3" />}
                  {r.application_status}
                </span>
              </div>

              {/* Application Details */}
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground">Channel Name</p>
                  <p className="font-medium text-foreground">{r.channel_name || "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Content Type</p>
                  <p className="font-medium text-foreground">{r.content_type || "N/A"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Subscribers</p>
                  <p className="font-medium text-foreground">{r.subscriber_milestone}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Applied</p>
                  <p className="font-medium text-foreground">
                    {r.application_date ? new Date(r.application_date).toLocaleDateString("en-GB") : "N/A"}
                  </p>
                </div>
              </div>

              {r.channel_description && (
                <p className="mt-2 rounded-lg bg-secondary/50 p-3 text-xs text-muted-foreground">
                  {r.channel_description}
                </p>
              )}

              {/* Show unique code for approved users */}
              {r.application_status === "approved" && r.monetization_code && (
                <div className="mt-3 flex items-center gap-3 rounded-lg bg-green-500/10 px-4 py-3 border border-green-500/20">
                  <Key className="h-4 w-4 text-green-500 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Unique Monetization Code</p>
                    <p className="font-mono text-sm font-bold text-green-400 select-all">{r.monetization_code}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">এই কোডটি user কে পোস্ট/মেসেজ এ পাঠান</p>
                  </div>
                  <button
                    onClick={() => { navigator.clipboard.writeText(r.monetization_code); toast.success("Code copied!"); }}
                    className="ml-auto rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-500 hover:bg-green-500/30"
                  >
                    Copy
                  </button>
                </div>
              )}

              {/* Actions */}
              {r.application_status === "pending" && (
                <div className="mt-3 flex gap-2 border-t border-border pt-3">
                  <button
                    onClick={() => handleApprove(r.user_id)}
                    className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-4 py-2 text-xs font-medium text-green-500 hover:bg-green-500/30"
                  >
                    <CheckCircle className="h-3.5 w-3.5" /> Approve & Generate Code
                  </button>
                  <button
                    onClick={() => handleReject(r.user_id)}
                    className="flex items-center gap-1.5 rounded-full bg-destructive/20 px-4 py-2 text-xs font-medium text-destructive hover:bg-destructive/30"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                  <button
                    onClick={() => setSelectedReq(selectedReq?.id === r.id ? null : r)}
                    className="flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Eye className="h-3.5 w-3.5" /> Details
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminMonetizationRequests;
