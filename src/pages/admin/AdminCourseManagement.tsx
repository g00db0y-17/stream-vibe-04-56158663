import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  GraduationCap, Search, Trash2, Edit, Eye, EyeOff, Users, BookOpen, Star,
  Plus, FileText, Brain, Award, BarChart3, AlertCircle, CheckCircle, XCircle
} from "lucide-react";

const AdminCourseManagement = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, totalEnrollments: 0 });

  useEffect(() => { fetchCourses(); }, []);

  const fetchCourses = async () => {
    setLoading(true);
    const { data: coursesData } = await supabase
      .from("courses")
      .select("*")
      .order("created_at", { ascending: false });

    if (coursesData) {
      const userIds = [...new Set(coursesData.map((c) => c.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("user_id, display_name").in("user_id", userIds);
      const profileMap: Record<string, string> = {};
      profiles?.forEach((p) => { profileMap[p.user_id] = p.display_name || "Unknown"; });

      const courseIds = coursesData.map((c) => c.id);
      const [{ data: enrollData }, { data: modsData }] = await Promise.all([
        supabase.from("course_enrollments").select("course_id").in("course_id", courseIds),
        supabase.from("course_modules").select("course_id").in("course_id", courseIds),
      ]);

      const enrollCountMap: Record<string, number> = {};
      enrollData?.forEach((e) => { enrollCountMap[e.course_id] = (enrollCountMap[e.course_id] || 0) + 1; });
      const moduleCountMap: Record<string, number> = {};
      modsData?.forEach((m) => { moduleCountMap[m.course_id] = (moduleCountMap[m.course_id] || 0) + 1; });

      const enriched = coursesData.map((c) => ({
        ...c,
        instructor_name: profileMap[c.user_id] || "Unknown",
        enrollment_count: enrollCountMap[c.id] || 0,
        module_count: moduleCountMap[c.id] || 0,
      }));
      setCourses(enriched);

      setStats({
        total: enriched.length,
        published: enriched.filter((c) => c.status === "published").length,
        draft: enriched.filter((c) => c.status !== "published").length,
        totalEnrollments: enrollData?.length || 0,
      });
    }
    setLoading(false);
  };

  const toggleCourseStatus = async (course: any) => {
    const newStatus = course.status === "published" ? "draft" : "published";
    const { error } = await supabase.from("courses").update({ status: newStatus }).eq("id", course.id);
    if (error) toast.error("Failed to update");
    else {
      toast.success(`Course ${newStatus === "published" ? "published" : "unpublished"}`);
      fetchCourses();
    }
  };

  const deleteCourse = async (courseId: string) => {
    if (!confirm("Delete this course and all its data? This cannot be undone.")) return;
    await supabase.from("course_modules").delete().eq("course_id", courseId);
    await supabase.from("course_enrollments").delete().eq("course_id", courseId);
    await supabase.from("course_assignments").delete().eq("course_id", courseId);
    await supabase.from("course_quizzes").delete().eq("course_id", courseId);
    await supabase.from("course_announcements").delete().eq("course_id", courseId);
    const { error } = await supabase.from("courses").delete().eq("id", courseId);
    if (error) toast.error("Delete failed");
    else { toast.success("Course deleted"); fetchCourses(); }
  };

  const viewCourseDetail = async (course: any) => {
    setSelectedCourse(course);
    setShowDetail(true);
    const [{ data: mods }, { data: enrs }, { data: assigns }, { data: qz }] = await Promise.all([
      supabase.from("course_modules").select("*").eq("course_id", course.id).order("position"),
      supabase.from("course_enrollments").select("*, profiles:user_id(display_name)").eq("course_id", course.id),
      supabase.from("course_assignments").select("*").eq("course_id", course.id),
      supabase.from("course_quizzes").select("*").eq("course_id", course.id),
    ]);
    setModules(mods || []);
    setEnrollments(enrs || []);
    setAssignments(assigns || []);
    setQuizzes(qz || []);
  };

  const filtered = courses.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.instructor_name.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-primary" /> Course Management
        </h1>
        <p className="text-sm text-muted-foreground">Manage all instructor courses across the platform</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <BookOpen className="mx-auto h-5 w-5 text-primary" />
          <p className="mt-1 text-xl font-bold text-foreground">{stats.total}</p>
          <p className="text-xs text-muted-foreground">Total Courses</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <CheckCircle className="mx-auto h-5 w-5 text-emerald-500" />
          <p className="mt-1 text-xl font-bold text-foreground">{stats.published}</p>
          <p className="text-xs text-muted-foreground">Published</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <AlertCircle className="mx-auto h-5 w-5 text-amber-500" />
          <p className="mt-1 text-xl font-bold text-foreground">{stats.draft}</p>
          <p className="text-xs text-muted-foreground">Drafts</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <Users className="mx-auto h-5 w-5 text-violet-500" />
          <p className="mt-1 text-xl font-bold text-foreground">{stats.totalEnrollments}</p>
          <p className="text-xs text-muted-foreground">Total Enrollments</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by title, instructor, or category..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
      </div>

      {/* Course Table */}
      {loading ? (
        <div className="text-center py-10"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto" /></div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50">
                  <th className="text-left p-3 font-medium text-muted-foreground">Course</th>
                  <th className="text-left p-3 font-medium text-muted-foreground">Instructor</th>
                  <th className="text-center p-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-center p-3 font-medium text-muted-foreground">Price</th>
                  <th className="text-center p-3 font-medium text-muted-foreground">Modules</th>
                  <th className="text-center p-3 font-medium text-muted-foreground">Enrolled</th>
                  <th className="text-center p-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((course) => (
                  <tr key={course.id} className="border-b border-border hover:bg-secondary/30 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {course.thumbnail_url ? (
                          <img src={course.thumbnail_url} alt="" className="w-12 h-8 rounded object-cover shrink-0" />
                        ) : (
                          <div className="w-12 h-8 rounded bg-muted flex items-center justify-center shrink-0"><BookOpen className="h-4 w-4 text-muted-foreground" /></div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate max-w-[200px]">{course.title}</p>
                          <p className="text-xs text-muted-foreground">{course.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-foreground">{course.instructor_name}</td>
                    <td className="p-3 text-center">
                      <Badge variant={course.status === "published" ? "default" : "secondary"} className="text-xs">
                        {course.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-center text-foreground">{course.is_free ? "Free" : `$${course.price}`}</td>
                    <td className="p-3 text-center text-foreground">{course.module_count}</td>
                    <td className="p-3 text-center text-foreground">{course.enrollment_count}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => viewCourseDetail(course)} title="View Details">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => toggleCourseStatus(course)}
                          title={course.status === "published" ? "Unpublish" : "Publish"}>
                          {course.status === "published" ? <EyeOff className="h-4 w-4" /> : <CheckCircle className="h-4 w-4 text-emerald-500" />}
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => deleteCourse(course.id)} title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No courses found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Course Detail Dialog */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" /> {selectedCourse?.title}
            </DialogTitle>
          </DialogHeader>
          {selectedCourse && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Instructor</p>
                  <p className="font-medium text-foreground">{selectedCourse.instructor_name}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Price</p>
                  <p className="font-medium text-foreground">{selectedCourse.is_free ? "Free" : `$${selectedCourse.price}`}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Category</p>
                  <p className="font-medium text-foreground">{selectedCourse.category}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground">Created</p>
                  <p className="font-medium text-foreground">{new Date(selectedCourse.created_at).toLocaleDateString()}</p>
                </div>
              </div>

              {selectedCourse.description && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-1">Description</h3>
                  <p className="text-sm text-muted-foreground">{selectedCourse.description}</p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">📚 Modules ({modules.length})</h3>
                <div className="space-y-1">
                  {modules.map((m, i) => (
                    <div key={m.id} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/30 text-sm">
                      <span className="text-muted-foreground">{i + 1}.</span>
                      <span className="text-foreground flex-1">{m.title}</span>
                      {m.duration && <span className="text-xs text-muted-foreground">{m.duration}</span>}
                      {m.is_free_preview && <Badge variant="outline" className="text-xs">Free Preview</Badge>}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">👥 Enrolled Students ({enrollments.length})</h3>
                {enrollments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No enrollments yet</p>
                ) : (
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {enrollments.map((e) => (
                      <div key={e.id} className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 text-sm">
                        <span className="text-foreground">{(e as any).profiles?.display_name || "Student"}</span>
                        <Badge variant={e.is_completed ? "default" : "secondary"} className="text-xs">
                          {e.is_completed ? "Completed" : "In Progress"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {assignments.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">📝 Assignments ({assignments.length})</h3>
                  <div className="space-y-1">
                    {assignments.map((a) => (
                      <div key={a.id} className="p-2 rounded-lg bg-secondary/30 text-sm">
                        <span className="text-foreground">{a.title}</span>
                        <span className="text-xs text-muted-foreground ml-2">({a.total_marks} marks)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {quizzes.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">🧠 Quizzes ({quizzes.length})</h3>
                  <div className="space-y-1">
                    {quizzes.map((q) => (
                      <div key={q.id} className="p-2 rounded-lg bg-secondary/30 text-sm">
                        <span className="text-foreground">{q.title}</span>
                        {q.time_limit_minutes && <span className="text-xs text-muted-foreground ml-2">({q.time_limit_minutes} min)</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCourseManagement;
