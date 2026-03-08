import { useState, useEffect } from "react";
import { Shield, AlertTriangle, CheckCircle, XCircle, Eye, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AdminModerationQueue = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      let q = supabase.from("moderation_queue").select("*").order("created_at", { ascending: false });
      if (filter !== "all") q = q.eq("status", filter);
      const { data } = await q;
      setItems(data || []);
      setLoading(false);
    };
    load();
  }, [filter]);

  const handleAction = async (id: string, status: string, note?: string) => {
    await supabase.from("moderation_queue").update({ status, review_note: note || null, reviewed_at: new Date().toISOString() }).eq("id", id);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    toast.success(`Item ${status}`);
  };

  const SEVERITY_COLORS: Record<string, string> = { high: "text-destructive", medium: "text-amber-500", low: "text-muted-foreground" };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Shield className="h-6 w-6 text-primary" /> AI Moderation Queue</h1>
        <p className="text-sm text-muted-foreground mt-1">Review AI-flagged content</p>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Pending", value: items.filter((i) => i.status === "pending").length, color: "text-amber-500" },
          { label: "Approved", value: items.filter((i) => i.status === "approved").length, color: "text-emerald-500" },
          { label: "Rejected", value: items.filter((i) => i.status === "rejected").length, color: "text-destructive" },
          { label: "Total", value: items.length, color: "text-foreground" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-4 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {(["pending", "approved", "rejected", "all"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/80"}`}>{f}</button>
        ))}
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className={`h-5 w-5 ${SEVERITY_COLORS[item.severity] || "text-muted-foreground"}`} />
                <div>
                  <p className="text-sm font-medium text-foreground">{item.reason}</p>
                  <p className="text-xs text-muted-foreground">{item.content_type} • {item.detected_by} detection • {item.severity} severity</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {item.status === "pending" ? (
                  <>
                    <button onClick={() => handleAction(item.id, "approved")} className="flex items-center gap-1 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-500 hover:bg-emerald-500/20">
                      <CheckCircle className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button onClick={() => handleAction(item.id, "rejected")} className="flex items-center gap-1 rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                ) : (
                  <span className={`text-xs px-2 py-1 rounded-full ${item.status === "approved" ? "bg-emerald-500/10 text-emerald-500" : "bg-destructive/10 text-destructive"}`}>{item.status}</span>
                )}
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Shield className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No items in queue</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminModerationQueue;
