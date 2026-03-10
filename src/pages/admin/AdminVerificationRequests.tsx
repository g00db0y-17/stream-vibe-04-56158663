import { useState, useEffect } from "react";
import { BadgeCheck, CheckCircle, XCircle, Search, Clock, Eye, FileText } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const AdminVerificationRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [adminNote, setAdminNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const [reqRes, profRes] = await Promise.all([
        supabase.from("verification_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("profiles").select("*"),
      ]);
      setRequests(reqRes.data || []);
      setProfiles(profRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const getProfile = (userId: string) => profiles.find((p) => p.user_id === userId);

  const handleApprove = async (req: any) => {
    // Update request status
    const { error: reqError } = await supabase.from("verification_requests").update({
      status: "approved",
      reviewed_by: user?.id,
      admin_note: adminNote || null,
      updated_at: new Date().toISOString(),
    } as any).eq("id", req.id);

    // Set user as verified
    const { error: profError } = await supabase.from("profiles").update({
      is_verified: true,
    } as any).eq("user_id", req.user_id);

    if (!reqError && !profError) {
      setRequests((prev) => prev.map((r) =>
        r.id === req.id ? { ...r, status: "approved", reviewed_by: user?.id, admin_note: adminNote } : r
      ));
      setProfiles((prev) => prev.map((p) =>
        p.user_id === req.user_id ? { ...p, is_verified: true } : p
      ));
      setAdminNote("");
      setEditingId(null);
      toast.success("✅ Verification approved! Badge added.");
    } else {
      toast.error("Failed to approve verification");
    }
  };

  const handleReject = async (req: any) => {
    const { error } = await supabase.from("verification_requests").update({
      status: "rejected",
      reviewed_by: user?.id,
      admin_note: adminNote || "Request rejected by admin",
      updated_at: new Date().toISOString(),
    } as any).eq("id", req.id);

    if (!error) {
      setRequests((prev) => prev.map((r) =>
        r.id === req.id ? { ...r, status: "rejected", reviewed_by: user?.id, admin_note: adminNote } : r
      ));
      setAdminNote("");
      setEditingId(null);
      toast.success("❌ Verification request rejected");
    } else {
      toast.error("Failed to reject");
    }
  };

  const filtered = requests
    .filter((r) => filter === "all" || r.status === filter)
    .filter((r) => {
      if (!search) return true;
      const p = getProfile(r.user_id);
      return p?.display_name?.toLowerCase().includes(search.toLowerCase()) || r.user_id.includes(search);
    });

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>;

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Manage Verification Requests</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review and approve/reject creator verification badge requests</p>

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
            <BadgeCheck className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-3 text-muted-foreground">No verification requests found</p>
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
                  <div className="relative">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="" className="h-11 w-11 rounded-full object-cover" />
                      ) : (
                        (profile?.display_name || "U")[0].toUpperCase()
                      )}
                    </div>
                    {profile?.is_verified && (
                      <BadgeCheck className="absolute -bottom-1 -right-1 h-4 w-4 text-blue-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-medium text-foreground">{profile?.display_name || "Unknown"}</p>
                      {profile?.is_verified && <BadgeCheck className="h-4 w-4 text-blue-400" />}
                    </div>
                    <p className="text-xs text-muted-foreground">@{profile?.username || r.user_id.slice(0, 12)}</p>
                  </div>
                </div>

                {/* Status Badge */}
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                  r.status === "pending"
                    ? "bg-yellow-500/20 text-yellow-500"
                    : r.status === "approved"
                    ? "bg-green-500/20 text-green-500"
                    : "bg-destructive/20 text-destructive"
                }`}>
                  {r.status === "pending" && <Clock className="mr-1 inline h-3 w-3" />}
                  {r.status === "approved" && <CheckCircle className="mr-1 inline h-3 w-3" />}
                  {r.status === "rejected" && <XCircle className="mr-1 inline h-3 w-3" />}
                  {r.status}
                </span>
              </div>

              {/* Request Details */}
              <div className="mt-3 space-y-2">
                <div className="flex items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Reason for Verification</p>
                    <p className="text-sm text-foreground">{r.reason || "No reason provided"}</p>
                  </div>
                </div>

                {/* Stats & Document info */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  {(r as any).document_type && (
                    <span className="rounded bg-secondary px-2 py-1 font-medium">
                      📄 {(r as any).document_type === "nid" ? "NID" : "Passport"}
                    </span>
                  )}
                  {(r as any).total_subscribers > 0 && (
                    <span>👥 {(r as any).total_subscribers} subscribers</span>
                  )}
                  {(r as any).total_views > 0 && (
                    <span>👁️ {(r as any).total_views?.toLocaleString()} views</span>
                  )}
                </div>

                {r.document_url && (
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    <a href={r.document_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                      View Document ({(r as any).document_type === "passport" ? "Passport" : "NID"})
                    </a>
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>Submitted: {new Date(r.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span>
                  {r.admin_note && <span className="text-foreground">Admin Note: {r.admin_note}</span>}
                </div>
              </div>

              {/* Admin Note & Actions */}
              {r.status === "pending" && (
                <div className="mt-3 border-t border-border pt-3">
                  {editingId === r.id ? (
                    <div className="space-y-2">
                      <input
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Admin note (optional)..."
                        className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(r)}
                          className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-4 py-2 text-xs font-medium text-green-500 hover:bg-green-500/30"
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Approve & Verify
                        </button>
                        <button
                          onClick={() => handleReject(r)}
                          className="flex items-center gap-1.5 rounded-full bg-destructive/20 px-4 py-2 text-xs font-medium text-destructive hover:bg-destructive/30"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                        <button
                          onClick={() => { setEditingId(null); setAdminNote(""); }}
                          className="rounded-full bg-secondary px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(r)}
                        className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-4 py-2 text-xs font-medium text-green-500 hover:bg-green-500/30"
                      >
                        <CheckCircle className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleReject(r)}
                        className="flex items-center gap-1.5 rounded-full bg-destructive/20 px-4 py-2 text-xs font-medium text-destructive hover:bg-destructive/30"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                      <button
                        onClick={() => setEditingId(r.id)}
                        className="rounded-full bg-secondary px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        Add Note & Review
                      </button>
                    </div>
                  )}
                </div>
              )}
              {/* Remove verification for approved users */}
              {r.status === "approved" && profile?.is_verified && (
                <div className="mt-3 border-t border-border pt-3">
                  <button
                    onClick={async () => {
                      const { error } = await supabase.from("profiles").update({ is_verified: false } as any).eq("user_id", r.user_id);
                      if (!error) {
                        setProfiles((prev) => prev.map((p) => p.user_id === r.user_id ? { ...p, is_verified: false } : p));
                        toast.success("Verified badge removed");
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-full bg-destructive/20 px-4 py-2 text-xs font-medium text-destructive hover:bg-destructive/30"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Remove Verification Badge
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

export default AdminVerificationRequests;
