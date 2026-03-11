import { useState, useEffect } from "react";
import { Search, CheckCircle, XCircle, DollarSign, ExternalLink, Hash, Phone, BookOpen, Image } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const AdminCoursePayments = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [payRes, profRes, courseRes] = await Promise.all([
      supabase.from("payments").select("*").not("course_id", "is", null).order("created_at", { ascending: false }),
      supabase.from("profiles").select("*"),
      supabase.from("courses").select("id, title"),
    ]);
    setPayments(payRes.data || []);
    setProfiles(profRes.data || []);
    setCourses(courseRes.data || []);
    setLoading(false);
  };

  const getProfile = (userId: string) => profiles.find((p) => p.user_id === userId);
  const getCourse = (courseId: string) => courses.find((c) => c.id === courseId);

  const processPayment = async (id: string, status: "approved" | "rejected") => {
    const { data, error } = await supabase.functions.invoke("payment-approve", {
      body: { paymentId: id, status },
    });

    if (error) {
      toast.error(error.message || "Failed to process payment");
      return;
    }

    const updatedPayment = (data as any)?.payment;
    if (updatedPayment) {
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, ...updatedPayment } : p)));
    }
    toast.success(status === "approved" ? "Payment approved & course unlocked!" : "Payment rejected");
  };

  const filtered = payments
    .filter((p) => filter === "all" || p.status === filter)
    .filter((p) => {
      if (!search) return true;
      const prof = getProfile(p.user_id);
      const course = getCourse(p.course_id);
      return (
        prof?.display_name?.toLowerCase().includes(search.toLowerCase()) ||
        p.reference_number?.toLowerCase().includes(search.toLowerCase()) ||
        course?.title?.toLowerCase().includes(search.toLowerCase())
      );
    });

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>;

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Course Enrollment Payments</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review and approve bKash payment requests for course enrollments</p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-yellow-500">{payments.filter((p) => p.status === "pending").length}</p>
          <p className="text-xs text-muted-foreground">Pending</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-primary">৳{payments.filter((p) => p.status === "pending").reduce((s, p) => s + Number(p.amount), 0).toFixed(0)}</p>
          <p className="text-xs text-muted-foreground">Pending Amount</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-green-500">{payments.filter((p) => p.status === "approved").length}</p>
          <p className="text-xs text-muted-foreground">Approved</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-destructive">{payments.filter((p) => p.status === "rejected").length}</p>
          <p className="text-xs text-muted-foreground">Rejected</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, transaction ID, or course..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(["all", "pending", "approved", "rejected"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {filtered.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <DollarSign className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-3 text-muted-foreground">No course payment requests found</p>
          </div>
        )}
        {filtered.map((p) => {
          const profile = getProfile(p.user_id);
          const course = getCourse(p.course_id);
          const statusColor = p.status === "pending"
            ? "bg-yellow-500/20 text-yellow-500"
            : p.status === "approved"
            ? "bg-green-500/20 text-green-500"
            : "bg-destructive/20 text-destructive";

          return (
            <div key={p.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary">
                    {(profile?.display_name || "U")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{profile?.display_name || "Unknown User"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-bold text-foreground">৳{Number(p.amount).toFixed(0)}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusColor}`}>{p.status}</span>
                </div>
              </div>

              {/* Course info */}
              {course && (
                <div className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-2">
                  <BookOpen className="h-4 w-4 text-primary shrink-0" />
                  <p className="text-sm text-foreground font-medium">{course.title}</p>
                </div>
              )}

              {/* Transaction ID */}
              {p.reference_number && (
                <div className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <p className="text-xs font-mono text-foreground">Transaction ID: <span className="font-bold">{p.reference_number}</span></p>
                </div>
              )}

              {/* Sender number */}
              {p.sender_number && (
                <div className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <p className="text-xs text-foreground">bKash Number: <span className="font-bold">{p.sender_number}</span></p>
                </div>
              )}

              {/* Screenshot */}
              {p.screenshot_url && (
                <div className="rounded-lg border border-border overflow-hidden">
                  <img src={p.screenshot_url} alt="Payment screenshot" className="w-full max-h-64 object-contain bg-secondary"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  <a href={p.screenshot_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-2 text-xs text-primary hover:underline">
                    <ExternalLink className="h-3 w-3" /> Open full screenshot
                  </a>
                </div>
              )}

              {p.status === "pending" && (
                <div className="flex gap-2 border-t border-border pt-3">
                  <button onClick={() => processPayment(p.id, "approved")}
                    className="flex items-center gap-1.5 rounded-full bg-green-500/20 px-4 py-1.5 text-xs font-medium text-green-500 hover:bg-green-500/30">
                    <CheckCircle className="h-3.5 w-3.5" /> Approve & Unlock Course
                  </button>
                  <button onClick={() => processPayment(p.id, "rejected")}
                    className="flex items-center gap-1.5 rounded-full bg-destructive/20 px-4 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/30">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminCoursePayments;
