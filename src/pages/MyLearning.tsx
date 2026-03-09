import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, BookOpen, Trophy, Award, Clock, ChevronRight, Heart, FileText, Brain, ArrowLeft } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const MyLearning = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [courses, setCourses] = useState<Record<string, any>>({});
  const [completionData, setCompletionData] = useState<Record<string, { completed: number; total: number }>>({});
  const [certificates, setCertificates] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [tab, setTab] = useState<"enrolled" | "certificates" | "wishlist">("enrolled");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    const [{ data: enrs }, { data: certs }, { data: wl }, { data: subs }] = await Promise.all([
      supabase.from("course_enrollments").select("*").eq("user_id", user.id).order("enrolled_at", { ascending: false }),
      supabase.from("certificates").select("*").eq("user_id", user.id),
      supabase.from("course_wishlists").select("*, courses(*)").eq("user_id", user.id),
      supabase.from("assignment_submissions").select("*, course_assignments(*)").eq("user_id", user.id),
    ]);

    setEnrollments(enrs || []);
    setCertificates(certs || []);
    setWishlist(wl || []);
    setSubmissions(subs || []);

    if (enrs && enrs.length > 0) {
      const courseIds = enrs.map((e) => e.course_id);
      const [{ data: coursesData }, { data: mods }, { data: completions }, { data: assigns }] = await Promise.all([
        supabase.from("courses").select("*").in("id", courseIds),
        supabase.from("course_modules").select("id, course_id").in("course_id", courseIds),
        supabase.from("module_completions").select("enrollment_id, module_id").in("enrollment_id", enrs.map((e) => e.id)),
        supabase.from("course_assignments").select("*").in("course_id", courseIds),
      ]);

      const courseMap: Record<string, any> = {};
      coursesData?.forEach((c) => { courseMap[c.id] = c; });

      // Get instructor names
      const userIds = [...new Set(coursesData?.map((c) => c.user_id) || [])];
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from("profiles").select("user_id, display_name").in("user_id", userIds);
        profiles?.forEach((p) => {
          Object.values(courseMap).forEach((c: any) => {
            if (c.user_id === p.user_id) c.instructor_name = p.display_name;
          });
        });
      }

      setCourses(courseMap);
      setAssignments(assigns || []);

      const compMap: Record<string, { completed: number; total: number }> = {};
      enrs.forEach((e) => {
        const total = mods?.filter((m) => m.course_id === e.course_id).length || 0;
        const completed = completions?.filter((c) => c.enrollment_id === e.id).length || 0;
        compMap[e.course_id] = { completed, total };
      });
      setCompletionData(compMap);
    }
    setLoading(false);
  };

  if (loading) return <Layout><div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div></Layout>;

  const inProgress = enrollments.filter((e) => !e.is_completed);
  const completed = enrollments.filter((e) => e.is_completed);

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to="/learning" className="rounded-full p-2 hover:bg-secondary"><ArrowLeft className="h-5 w-5 text-muted-foreground" /></Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><GraduationCap className="h-7 w-7 text-primary" /> My Learning</h1>
              <p className="text-sm text-muted-foreground">Track your progress and achievements</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <BookOpen className="mx-auto h-6 w-6 text-primary" />
            <p className="mt-1 text-xl font-bold text-foreground">{enrollments.length}</p>
            <p className="text-xs text-muted-foreground">Enrolled</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <Clock className="mx-auto h-6 w-6 text-amber-500" />
            <p className="mt-1 text-xl font-bold text-foreground">{inProgress.length}</p>
            <p className="text-xs text-muted-foreground">In Progress</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <Trophy className="mx-auto h-6 w-6 text-emerald-500" />
            <p className="mt-1 text-xl font-bold text-foreground">{completed.length}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <Award className="mx-auto h-6 w-6 text-violet-500" />
            <p className="mt-1 text-xl font-bold text-foreground">{certificates.length}</p>
            <p className="text-xs text-muted-foreground">Certificates</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-border mb-6">
          {(["enrolled", "certificates", "wishlist"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium border-b-2 capitalize transition-colors ${tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              {t === "enrolled" ? "My Courses" : t}
            </button>
          ))}
        </div>

        {tab === "enrolled" && (
          <div className="space-y-3">
            {enrollments.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No courses enrolled yet</p>
                <Link to="/learning"><Button className="mt-3">Browse Courses</Button></Link>
              </div>
            ) : enrollments.map((e) => {
              const course = courses[e.course_id];
              if (!course) return null;
              const comp = completionData[e.course_id] || { completed: 0, total: 0 };
              const progress = comp.total > 0 ? Math.round((comp.completed / comp.total) * 100) : 0;
              const courseAssignments = assignments.filter((a) => a.course_id === e.course_id);
              const courseSubmissions = submissions.filter((s) => courseAssignments.some((a) => a.id === s.assignment_id));

              return (
                <Link key={e.id} to={`/learning/course/${course.id}/learn`}
                  className="flex gap-4 rounded-xl border border-border bg-card p-4 hover:border-primary/50 transition-all group">
                  <div className="w-32 h-20 rounded-lg overflow-hidden shrink-0 bg-muted">
                    {course.thumbnail_url ? <img src={course.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <BookOpen className="mx-auto mt-6 h-8 w-8 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">{course.title}</h3>
                    <p className="text-xs text-muted-foreground">{course.instructor_name || "Instructor"}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <Progress value={progress} className="h-1.5 flex-1" />
                      <span className="text-xs text-muted-foreground shrink-0">{progress}%</span>
                      {e.is_completed && <Badge className="bg-emerald-500 text-white border-0 text-xs">Completed</Badge>}
                    </div>
                    {courseAssignments.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        <FileText className="inline h-3 w-3 mr-1" />
                        {courseSubmissions.length}/{courseAssignments.length} assignments submitted
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground self-center shrink-0" />
                </Link>
              );
            })}
          </div>
        )}

        {tab === "certificates" && (
          <div className="space-y-3">
            {certificates.length === 0 ? (
              <div className="text-center py-12">
                <Award className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Complete a course to earn certificates</p>
              </div>
            ) : certificates.map((cert) => (
              <div key={cert.id} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
                <Award className="h-10 w-10 text-amber-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground">{cert.course_title}</h3>
                  <p className="text-xs text-muted-foreground">Instructor: {cert.instructor_name}</p>
                  <p className="text-xs text-muted-foreground">Issued: {new Date(cert.issued_at).toLocaleDateString()}</p>
                  <p className="text-xs font-mono text-muted-foreground">{cert.certificate_code}</p>
                </div>
                <Link to={`/verify-certificate?code=${cert.certificate_code}`}>
                  <Button size="sm" variant="outline" className="text-xs">View</Button>
                </Link>
              </div>
            ))}
          </div>
        )}

        {tab === "wishlist" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wishlist.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <Heart className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Your wishlist is empty</p>
              </div>
            ) : wishlist.map((w) => {
              const course = (w as any).courses;
              if (!course) return null;
              return (
                <Link key={w.id} to={`/learning/course/${course.id}`} className="rounded-xl border border-border bg-card overflow-hidden hover:border-primary/50 transition-all">
                  <div className="aspect-video bg-muted">
                    {course.thumbnail_url ? <img src={course.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <BookOpen className="mx-auto mt-8 h-10 w-10 text-muted-foreground" />}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm text-foreground truncate">{course.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{course.is_free ? "Free" : `$${course.price}`}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default MyLearning;
