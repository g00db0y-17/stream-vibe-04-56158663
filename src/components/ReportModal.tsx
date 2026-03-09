import { useEffect, useMemo, useState } from "react";
import { Flag, ShieldAlert, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface ReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videoId: string;
  videoOwnerId?: string | null;
}

const REPORT_CATEGORIES = [
  { value: "harassment", label: "Harassment / Bullying" },
  { value: "hate", label: "Hate speech" },
  { value: "violence", label: "Violence / Harm" },
  { value: "sexual", label: "Sexual content" },
  { value: "spam", label: "Spam / Scam" },
  { value: "misinfo", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const;

type ReportMode = "report" | "copyright";

const ReportModal = ({ open, onOpenChange, videoId, videoOwnerId }: ReportModalProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<ReportMode>("report");
  const [category, setCategory] = useState<(typeof REPORT_CATEGORIES)[number]["value"]>("harassment");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const title = useMemo(() => {
    return mode === "copyright" ? "Copyright Strike" : "Video Report";
  }, [mode]);

  useEffect(() => {
    if (!open) return;
    setMode("report");
    setCategory("harassment");
    setDetails("");
    setSubmitting(false);
  }, [open]);

  if (!open) return null;

  const close = () => onOpenChange(false);

  const requireLogin = () => {
    toast.error("রিপোর্ট করতে লগইন করুন");
    navigate("/login");
  };

  const handleSubmit = async () => {
    if (!videoId) return;
    if (!user) return requireLogin();

    const trimmed = details.trim();
    if (mode === "report") {
      if (!trimmed && category === "other") {
        toast.error("ডিটেইলস লিখুন");
        return;
      }

      setSubmitting(true);
      try {
        const { error } = await supabase
          .from("video_reports" as any)
          .insert({
            reporter_id: user.id,
            video_id: videoId,
            category,
            reason: category,
            details: trimmed || null,
          } as any);

        if (error) throw error;
        toast.success("রিপোর্ট সাবমিট হয়েছে—রিভিউ করা হবে");
        close();
      } catch (e: any) {
        toast.error(e?.message || "রিপোর্ট সাবমিট করতে সমস্যা হয়েছে");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // copyright
    if (!videoOwnerId) {
      toast.error("এই ভিডিওর মালিক পাওয়া যায়নি");
      return;
    }
    if (!trimmed) {
      toast.error("কপিরাইট ডিটেইলস লিখুন");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("copyright_strikes").insert({
        video_id: videoId,
        reporter_id: user.id,
        reported_user_id: videoOwnerId,
        reason: trimmed,
        status: "pending",
      });
      if (error) throw error;
      toast.success("Copyright strike request সাবমিট হয়েছে (Pending review)");
      close();
    } catch (e: any) {
      toast.error(e?.message || "Strike সাবমিট করতে সমস্যা হয়েছে");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md mx-4 rounded-2xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {mode === "copyright" ? (
              <ShieldAlert className="h-5 w-5 text-destructive" />
            ) : (
              <Flag className="h-5 w-5 text-primary" />
            )}
            <h2 className="font-heading text-lg font-bold text-foreground">{title}</h2>
          </div>
          <button onClick={close} className="rounded-full p-1 hover:bg-secondary" aria-label="Close">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setMode("report")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              mode === "report" ? "bg-primary/15 text-primary" : "bg-secondary text-secondary-foreground hover:bg-muted"
            }`}
          >
            Report
          </button>
          <button
            type="button"
            onClick={() => setMode("copyright")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              mode === "copyright" ? "bg-destructive/15 text-destructive" : "bg-secondary text-secondary-foreground hover:bg-muted"
            }`}
          >
            Copyright Strike
          </button>
        </div>

        {mode === "copyright" ? (
          <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3">
            <p className="text-xs text-muted-foreground">
              কপিরাইট কনফার্ম হলে এটি <span className="font-semibold text-foreground">Strike</span> হিসেবে গণ্য হবে; 3 Strike হলে চ্যানেল ব্যান হতে পারে।
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-xs text-muted-foreground">Harassment/Spam ইত্যাদি হলে Report দিন; কন্টেন্ট চুরি হলে Copyright Strike দিন।</p>
          </div>
        )}

        {mode === "report" && (
          <div className="mt-4">
            <label className="text-sm font-semibold text-foreground">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-4">
          <label className="text-sm font-semibold text-foreground">Details</label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={mode === "copyright" ? "কিভাবে কন্টেন্ট চুরি/কপিরাইট ভায়োলেশন হয়েছে লিখুন..." : "কেন রিপোর্ট করছেন লিখুন (Optional)"}
            rows={4}
            maxLength={1200}
            className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <p className="mt-1 text-[11px] text-muted-foreground">{details.length}/1200</p>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 ${
              mode === "copyright" ? "bg-destructive" : "bg-primary"
            }`}
          >
            {submitting ? (
              <span className="inline-flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> সাবমিট হচ্ছে...
              </span>
            ) : (
              "Submit"
            )}
          </button>
          <button
            type="button"
            onClick={close}
            className="rounded-full bg-secondary px-4 py-2.5 text-sm font-semibold text-secondary-foreground hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportModal;
