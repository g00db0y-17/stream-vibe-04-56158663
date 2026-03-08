import { useState, useEffect } from "react";
import { ShieldAlert, AlertTriangle, FileCheck, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const StudioCopyrightProtection = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [strikes, setStrikes] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [disputing, setDisputing] = useState<string | null>(null);
  const [disputeText, setDisputeText] = useState("");

  // Claim form
  const [originalUrl, setOriginalUrl] = useState("");
  const [infringingUrl, setInfringingUrl] = useState("");
  const [description, setDescription] = useState("");

  const loadData = async () => {
    if (!user) return;
    const [strikesRes, videosRes] = await Promise.all([
      supabase.from("copyright_strikes").select("*").or(`reported_user_id.eq.${user.id},reporter_id.eq.${user.id}`).order("created_at", { ascending: false }),
      supabase.from("videos").select("id, title").eq("user_id", user.id).eq("status", "published"),
    ]);
    setStrikes(strikesRes.data || []);
    setVideos(videosRes.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user]);

  const protectedCount = videos.length;
  const activeCount = strikes.filter(s => s.status === "pending").length;
  const resolvedCount = strikes.filter(s => s.status === "resolved").length;
  const pendingReview = strikes.filter(s => s.appeal_status === "pending").length;

  const handleSubmitClaim = async () => {
    if (!user || !originalUrl.trim() || !infringingUrl.trim() || !description.trim()) {
      toast.error("All fields are required");
      return;
    }
    // Need a video_id - use first video or create a placeholder
    if (videos.length === 0) {
      toast.error("You need at least one published video to submit a claim");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("copyright_strikes").insert({
        reporter_id: user.id,
        reported_user_id: user.id, // Self-report for protection
        video_id: videos[0].id,
        reason: `Original: ${originalUrl.trim()}\nInfringing: ${infringingUrl.trim()}\n\n${description.trim()}`,
        status: "pending",
      });
      if (error) throw error;
      toast.success("Copyright claim submitted successfully!");
      setOriginalUrl("");
      setInfringingUrl("");
      setDescription("");
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed to submit claim");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDispute = async (strikeId: string) => {
    if (!disputeText.trim()) {
      toast.error("Please describe your dispute");
      return;
    }
    try {
      const { error } = await supabase.from("copyright_strikes").update({
        appeal_text: disputeText.trim(),
        appeal_status: "pending",
      }).eq("id", strikeId);
      if (error) throw error;
      toast.success("Dispute submitted! Admin will review it.");
      setDisputing(null);
      setDisputeText("");
      await loadData();
    } catch (e: any) {
      toast.error(e.message || "Failed");
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <ShieldAlert className="h-6 w-6 text-primary" /> Copyright Protection
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Protect your content and manage copyright claims</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Protected Videos", value: protectedCount, icon: FileCheck, color: "text-emerald-500" },
          { label: "Active Claims", value: activeCount, icon: AlertTriangle, color: "text-amber-500" },
          { label: "Resolved", value: resolvedCount, icon: ShieldAlert, color: "text-primary" },
          { label: "Pending Review", value: pendingReview, icon: Clock, color: "text-orange-500" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card p-4 text-center">
            <stat.icon className={`mx-auto h-5 w-5 ${stat.color}`} />
            <p className="mt-1 text-xl font-bold text-foreground">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {strikes.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-foreground mb-3">Copyright Claims</h2>
          <div className="space-y-3">
            {strikes.map((strike) => (
              <div key={strike.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-foreground">{strike.reason?.split("\n")[0]?.replace("Original: ", "") || "Copyright Claim"}</h3>
                    <p className="text-xs text-muted-foreground">{new Date(strike.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      strike.status === "pending" ? "bg-amber-500/10 text-amber-500" :
                      strike.status === "resolved" ? "bg-emerald-500/10 text-emerald-500" :
                      "bg-destructive/10 text-destructive"
                    }`}>{strike.status}</span>
                    {strike.status === "pending" && strike.reported_user_id === user?.id && !strike.appeal_text && (
                      <Button size="sm" variant="outline" onClick={() => setDisputing(strike.id)}>Dispute</Button>
                    )}
                    {strike.appeal_status === "pending" && (
                      <span className="text-xs text-amber-500">Appeal pending</span>
                    )}
                  </div>
                </div>

                {disputing === strike.id && (
                  <div className="mt-3 space-y-2 border-t border-border pt-3">
                    <textarea value={disputeText} onChange={(e) => setDisputeText(e.target.value)}
                      placeholder="Explain why this claim is incorrect..."
                      rows={3} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground resize-none" />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleDispute(strike.id)}>Submit Dispute</Button>
                      <Button size="sm" variant="outline" onClick={() => { setDisputing(null); setDisputeText(""); }}>Cancel</Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold text-foreground mb-2">Submit Copyright Claim</h2>
        <p className="text-xs text-muted-foreground mb-4">Report unauthorized use of your content</p>
        <div className="space-y-3">
          <input value={originalUrl} onChange={(e) => setOriginalUrl(e.target.value)}
            placeholder="Your original video URL" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
          <input value={infringingUrl} onChange={(e) => setInfringingUrl(e.target.value)}
            placeholder="Infringing video URL" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the infringement..." rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground resize-none" />
          <Button onClick={handleSubmitClaim} disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <ShieldAlert className="h-4 w-4 mr-1" />}
            {submitting ? "Submitting..." : "Submit Claim"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default StudioCopyrightProtection;
