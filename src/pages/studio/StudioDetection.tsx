import { useState, useEffect } from "react";
import { ShieldCheck, CheckCircle, AlertTriangle, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const StudioDetection = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [strikes, setStrikes] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [strikesRes, videosRes] = await Promise.all([
        supabase.from("copyright_strikes").select("*, videos(title)").eq("reported_user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("videos").select("id, title, status").eq("user_id", user.id),
      ]);
      setStrikes(strikesRes.data || []);
      setVideos(videosRes.data || []);
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  const hasIssues = strikes.filter(s => s.status === "pending").length > 0;

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Content Detection</h1>
      <p className="mt-1 text-sm text-muted-foreground">Monitor your content for copyright and policy issues</p>

      <div className="mt-6 rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          {hasIssues ? (
            <AlertTriangle className="h-8 w-8 text-amber-500" />
          ) : (
            <CheckCircle className="h-8 w-8 text-green-400" />
          )}
          <div>
            <h2 className="font-heading text-base font-bold text-foreground">
              {hasIssues ? `${strikes.filter(s => s.status === "pending").length} Issue(s) Found` : "All Clear"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {hasIssues
                ? "Some of your videos have copyright or policy issues. Review them below."
                : "No content issues detected on your channel. We automatically scan your videos for potential copyright or policy violations."}
            </p>
          </div>
        </div>
      </div>

      {strikes.length > 0 && (
        <div className="mt-4 space-y-3">
          <h3 className="font-heading text-base font-bold text-foreground">Detected Issues</h3>
          {strikes.map((strike) => (
            <div key={strike.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-foreground text-sm">{(strike.videos as any)?.title || "Video"}</h4>
                <p className="text-xs text-muted-foreground mt-0.5">{strike.reason?.slice(0, 80)}</p>
                <p className="text-xs text-muted-foreground">{new Date(strike.created_at).toLocaleDateString()}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                strike.status === "pending" ? "bg-amber-500/10 text-amber-500" :
                strike.status === "resolved" ? "bg-emerald-500/10 text-emerald-500" :
                "bg-destructive/10 text-destructive"
              }`}>{strike.status}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 rounded-xl border border-border bg-card p-6">
        <h3 className="font-heading text-base font-bold text-foreground">How it works</h3>
        <ul className="mt-3 space-y-3">
          {[
            "Videos are automatically scanned after upload",
            "We check for copyrighted music, images, and video content",
            "If issues are found, you'll be notified here",
            "You can dispute false claims through the Copyright section",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-card p-4">
        <p className="text-xs text-muted-foreground">
          <strong className="text-foreground">Scanned:</strong> {videos.length} videos • 
          <strong className="text-foreground ml-2">Issues:</strong> {strikes.filter(s => s.status === "pending").length} pending • 
          <strong className="text-foreground ml-2">Resolved:</strong> {strikes.filter(s => s.status === "resolved").length}
        </p>
      </div>
    </div>
  );
};

export default StudioDetection;
