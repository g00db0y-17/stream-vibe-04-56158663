import { useState, useEffect, useCallback } from "react";
import { BookOpen, Play, TrendingUp, Award, ChevronRight, ChevronLeft, Loader2, CheckCircle2, Circle, Video } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface AcademyCourse {
  id: string;
  title: string;
  description: string | null;
  category: string;
  thumbnail_url: string | null;
  modules: AcademyModule[];
  enrollment_id?: string;
  completedModuleIds: Set<string>;
}

interface AcademyModule {
  id: string;
  title: string;
  description: string | null;
  position: number;
  duration: string | null;
  video_url: string | null;
}

const courseIcons: Record<string, string> = {
  Basics: "🚀", Production: "🎬", Growth: "📈", Monetization: "💰", Engagement: "👥", General: "📚",
};

const tips = [
  "Upload consistently — at least 2 videos per week for best growth",
  "Engage with comments within the first hour of publishing",
  "Use trending tags and optimize your titles for search",
  "Create compelling thumbnails with clear text and expressions",
  "Collaborate with creators in your niche for cross-promotion",
];

const StudioCreatorAcademy = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<AcademyCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCourse, setActiveCourse] = useState<AcademyCourse | null>(null);
  const [activeModule, setActiveModule] = useState<AcademyModule | null>(null);
  const [completing, setCompleting] = useState(false);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch all published courses
      const { data: coursesData } = await supabase
        .from("courses")
        .select("id, title, description, category, thumbnail_url")
        .eq("status", "published")
        .order("created_at", { ascending: true });

      const allCourses = coursesData || [];
      if (allCourses.length === 0) { setCourses([]); setLoading(false); return; }

      const courseIds = allCourses.map(c => c.id);

      // Fetch all modules for these courses
      const { data: modulesData } = await supabase
        .from("course_modules")
        .select("id, course_id, title, description, position, duration, video_url")
        .in("course_id", courseIds)
        .order("position", { ascending: true });

      const modules = modulesData || [];
      const modulesByCourse = new Map<string, AcademyModule[]>();
      modules.forEach(m => {
        const list = modulesByCourse.get(m.course_id) || [];
        list.push(m);
        modulesByCourse.set(m.course_id, list);
      });

      // Fetch user enrollments & completions
      let enrollmentMap = new Map<string, string>(); // course_id -> enrollment_id
      let completedMap = new Map<string, Set<string>>(); // course_id -> Set<module_id>

      if (user) {
        const { data: enrollments } = await supabase
          .from("course_enrollments")
          .select("id, course_id")
          .eq("user_id", user.id)
          .in("course_id", courseIds);

        (enrollments || []).forEach(e => enrollmentMap.set(e.course_id, e.id));

        const enrollmentIds = (enrollments || []).map(e => e.id);
        if (enrollmentIds.length > 0) {
          const { data: completions } = await supabase
            .from("module_completions")
            .select("module_id, enrollment_id")
            .in("enrollment_id", enrollmentIds);

          // Map module completions back to course_id
          const enrollToCourse = new Map((enrollments || []).map(e => [e.id, e.course_id]));
          (completions || []).forEach(mc => {
            const cid = enrollToCourse.get(mc.enrollment_id);
            if (cid) {
              const set = completedMap.get(cid) || new Set();
              set.add(mc.module_id);
              completedMap.set(cid, set);
            }
          });
        }
      }

      const result: AcademyCourse[] = allCourses.map(c => ({
        ...c,
        modules: modulesByCourse.get(c.id) || [],
        enrollment_id: enrollmentMap.get(c.id),
        completedModuleIds: completedMap.get(c.id) || new Set(),
      }));

      setCourses(result);
    } catch {
      setCourses([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  // Auto-enroll and open course
  const openCourse = async (course: AcademyCourse) => {
    if (!user) { toast.error("Please login first"); return; }

    let enrollmentId = course.enrollment_id;

    if (!enrollmentId) {
      const { data, error } = await supabase
        .from("course_enrollments")
        .insert({ course_id: course.id, user_id: user.id })
        .select("id")
        .single();

      if (error) { toast.error("Failed to enroll"); return; }
      enrollmentId = data.id;
      course.enrollment_id = enrollmentId;
    }

    setActiveCourse(course);
    setActiveModule(course.modules[0] || null);
  };

  // Toggle module completion
  const toggleModuleComplete = async (mod: AcademyModule) => {
    if (!user || !activeCourse?.enrollment_id) return;
    setCompleting(true);

    const isCompleted = activeCourse.completedModuleIds.has(mod.id);

    try {
      if (isCompleted) {
        // Remove completion
        await supabase
          .from("module_completions")
          .delete()
          .eq("enrollment_id", activeCourse.enrollment_id)
          .eq("module_id", mod.id);

        activeCourse.completedModuleIds.delete(mod.id);
      } else {
        // Add completion
        await supabase
          .from("module_completions")
          .insert({ enrollment_id: activeCourse.enrollment_id, module_id: mod.id });

        activeCourse.completedModuleIds.add(mod.id);

        // Check if all modules completed
        if (activeCourse.completedModuleIds.size === activeCourse.modules.length) {
          await supabase
            .from("course_enrollments")
            .update({ is_completed: true, completed_at: new Date().toISOString() })
            .eq("id", activeCourse.enrollment_id);
          toast.success("🎉 Course completed! Certificate earned!");
        } else {
          toast.success("Lesson marked complete!");
        }
      }

      // Force re-render
      setActiveCourse({ ...activeCourse });
      // Update in courses list too
      setCourses(prev => prev.map(c => c.id === activeCourse.id ? { ...activeCourse } : c));
    } catch {
      toast.error("Failed to update");
    }
    setCompleting(false);
  };

  // Stats
  const totalLessons = courses.reduce((s, c) => s + c.modules.length, 0);
  const completedLessons = courses.reduce((s, c) => s + c.completedModuleIds.size, 0);
  const completedCourses = courses.filter(c => c.modules.length > 0 && c.completedModuleIds.size === c.modules.length).length;

  const getLevel = () => {
    if (completedLessons === 0) return "Beginner";
    const pct = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;
    if (pct >= 80) return "Expert";
    if (pct >= 50) return "Advanced";
    if (pct >= 20) return "Intermediate";
    return "Beginner";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Course detail view
  if (activeCourse) {
    const completedCount = activeCourse.completedModuleIds.size;
    const totalModules = activeCourse.modules.length;
    const pct = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

    return (
      <div>
        <button
          onClick={() => { setActiveCourse(null); setActiveModule(null); }}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Academy
        </button>

        <h1 className="font-heading text-2xl font-bold text-foreground">{activeCourse.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{activeCourse.description || activeCourse.category}</p>

        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
          <span>{completedCount}/{totalModules} lessons completed</span>
          <span>{pct}%</span>
          {pct === 100 && <span className="text-green-500 font-medium">✓ Completed</span>}
        </div>
        <Progress value={pct} className="mt-2 h-2" />

        <div className="mt-6 grid gap-4 lg:grid-cols-[280px_1fr]">
          {/* Module list */}
          <div className="rounded-xl border border-border bg-card p-3 space-y-1 lg:max-h-[500px] lg:overflow-y-auto">
            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">LESSONS</p>
            {activeCourse.modules.map((mod, i) => {
              const done = activeCourse.completedModuleIds.has(mod.id);
              const isActive = activeModule?.id === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModule(mod)}
                  className={`w-full flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                    isActive ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-secondary"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-500" />
                  ) : (
                    <Circle className="h-4 w-4 flex-shrink-0 text-muted-foreground/40" />
                  )}
                  <span className="truncate">{i + 1}. {mod.title}</span>
                  {mod.duration && <span className="ml-auto text-xs text-muted-foreground flex-shrink-0">{mod.duration}</span>}
                </button>
              );
            })}
          </div>

          {/* Lesson content */}
          <div className="rounded-xl border border-border bg-card p-6">
            {activeModule ? (
              <>
                <h2 className="text-lg font-bold text-foreground">{activeModule.title}</h2>
                {activeModule.duration && (
                  <p className="mt-1 text-xs text-muted-foreground">Duration: {activeModule.duration}</p>
                )}

                {activeModule.video_url ? (
                  <div className="mt-4 aspect-video w-full overflow-hidden rounded-xl bg-black">
                    <video
                      key={activeModule.video_url}
                      src={activeModule.video_url}
                      controls
                      className="h-full w-full"
                    />
                  </div>
                ) : (
                  <div className="mt-4 flex aspect-video items-center justify-center rounded-xl bg-muted/30 border border-border">
                    <div className="text-center">
                      <Video className="mx-auto h-10 w-10 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">No video content for this lesson</p>
                    </div>
                  </div>
                )}

                {activeModule.description && (
                  <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{activeModule.description}</p>
                )}

                <div className="mt-6 flex items-center gap-3">
                  <button
                    onClick={() => toggleModuleComplete(activeModule)}
                    disabled={completing}
                    className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                      activeCourse.completedModuleIds.has(activeModule.id)
                        ? "bg-green-500/10 text-green-500 hover:bg-green-500/20"
                        : "bg-primary text-primary-foreground hover:opacity-90"
                    }`}
                  >
                    {completing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : activeCourse.completedModuleIds.has(activeModule.id) ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                    {activeCourse.completedModuleIds.has(activeModule.id) ? "Completed" : "Mark as Complete"}
                  </button>

                  {/* Next lesson button */}
                  {(() => {
                    const idx = activeCourse.modules.findIndex(m => m.id === activeModule.id);
                    const next = activeCourse.modules[idx + 1];
                    return next ? (
                      <button
                        onClick={() => setActiveModule(next)}
                        className="flex items-center gap-1 rounded-full border border-border px-4 py-2.5 text-sm text-foreground hover:bg-secondary"
                      >
                        Next Lesson <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : null;
                  })()}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                Select a lesson to begin
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main academy view
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Creator Academy</h1>
      <p className="mt-1 text-sm text-muted-foreground">Learn, grow, and master content creation</p>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <BookOpen className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Courses</p>
          <p className="text-xl font-bold text-foreground">{courses.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Play className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Lessons Completed</p>
          <p className="text-xl font-bold text-foreground">{completedLessons}/{totalLessons}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <TrendingUp className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Your Level</p>
          <p className="text-xl font-bold text-foreground">{getLevel()}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Award className="h-5 w-5 text-primary" />
          <p className="mt-2 text-sm text-muted-foreground">Certificates</p>
          <p className="text-xl font-bold text-foreground">{completedCourses}</p>
        </div>
      </div>

      {/* Courses */}
      <h2 className="mt-8 font-heading text-lg font-bold text-foreground">Courses</h2>
      {courses.length === 0 ? (
        <div className="mt-3 rounded-xl border border-border bg-card p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No courses available yet</p>
        </div>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {courses.map((c) => {
            const completed = c.completedModuleIds.size;
            const total = c.modules.length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const icon = courseIcons[c.category] || "📚";

            return (
              <div
                key={c.id}
                onClick={() => openCourse(c)}
                className="group rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{icon}</span>
                    <div>
                      <p className="font-medium text-foreground">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{total} lessons • {c.category}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span>{completed}/{total} completed</span>
                    <span>{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Growth Tips */}
      <h2 className="mt-8 font-heading text-lg font-bold text-foreground">Growth Tips</h2>
      <div className="mt-3 space-y-2">
        {tips.map((t, i) => (
          <div key={i} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
            <p className="text-sm text-foreground">{t}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudioCreatorAcademy;
