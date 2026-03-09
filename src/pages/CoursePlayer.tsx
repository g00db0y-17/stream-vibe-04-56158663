import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, Play, Lock, BookOpen, FileText, Brain, Award, Clock, Loader2, SkipForward, Download, FolderOpen, Timer, AlertTriangle, Users } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

const CoursePlayer = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>([]);
  const [activeModule, setActiveModule] = useState<any>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [showAssignment, setShowAssignment] = useState<any>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [submissionLink, setSubmissionLink] = useState("");
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("lessons");
  const [showCertModal, setShowCertModal] = useState(false);
  const [certData, setCertData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [watchPercent, setWatchPercent] = useState(0);
  const [canMarkComplete, setCanMarkComplete] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const retryCountRef = useRef(0);
  const maxWatchedRef = useRef(0);

  // Course settings
  const enableResources = course?.enable_resources !== false;
  const enableAssignments = course?.enable_assignments !== false;
  const enableQuizzes = course?.enable_quizzes !== false;
  const enableCountdown = course?.enable_countdown !== false;

  useEffect(() => {
    if (id && user) loadAll();
  }, [id, user]);

  // Reset watch progress when active module changes
  useEffect(() => {
    setWatchPercent(0);
    maxWatchedRef.current = 0;
    // For iframe/YouTube videos, we can't track progress, so enable mark complete immediately
    const isIframe = activeModule?.video_url && !activeModule.video_url.startsWith("storage://");
    setCanMarkComplete(!!isIframe);
  }, [activeModule?.id]);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: courseData }, { data: mods }, { data: enr }] = await Promise.all([
      supabase.from("courses").select("*").eq("id", id).single(),
      supabase.from("course_modules").select("*").eq("course_id", id!).order("position"),
      supabase.from("course_enrollments").select("*").eq("course_id", id!).eq("user_id", user!.id).maybeSingle(),
    ]);

    if (!courseData) { navigate(`/learning`); return; }

    if (courseData.access_expires_at && new Date(courseData.access_expires_at) < new Date()) {
      toast.error("Course access has expired.");
      navigate(`/learning/course/${id}`);
      return;
    }

    const ownerCheck = courseData.user_id === user!.id;
    setIsOwner(ownerCheck);
    
    let currentEnrollment = enr;
    
    // Auto-enroll owner if not enrolled (so completions & certificates persist)
    if (!currentEnrollment && ownerCheck) {
      const { data: newEnr } = await supabase.from("course_enrollments")
        .insert({ course_id: id!, user_id: user!.id })
        .select()
        .single();
      if (newEnr) currentEnrollment = newEnr;
    }
    
    if (!currentEnrollment && !ownerCheck) { navigate(`/learning/course/${id}`); return; }

    setCourse(courseData);
    setModules(mods || []);
    setEnrollment(currentEnrollment);

    let completedIds: string[] = [];

    if (currentEnrollment) {
      const [{ data: completions }, { data: assigns }, { data: subs }, { data: qz }, { data: attempts }, { data: res }] = await Promise.all([
        supabase.from("module_completions").select("module_id").eq("enrollment_id", currentEnrollment.id),
        supabase.from("course_assignments").select("*").eq("course_id", id!).order("created_at"),
        supabase.from("assignment_submissions").select("*").eq("user_id", user!.id),
        supabase.from("course_quizzes").select("*").eq("course_id", id!).eq("is_active", true),
        supabase.from("quiz_attempts").select("*").eq("user_id", user!.id),
        supabase.from("course_resources").select("*").eq("course_id", id!).order("created_at"),
      ]);
      completedIds = completions?.map((c) => c.module_id) || [];
      setCompletedModuleIds(completedIds);
      setAssignments(assigns || []);
      setSubmissions(subs || []);
      setQuizzes(qz || []);
      setQuizAttempts(attempts || []);
      setResources(res || []);
    } else {
      const [{ data: assigns }, { data: qz }, { data: res }] = await Promise.all([
        supabase.from("course_assignments").select("*").eq("course_id", id!).order("created_at"),
        supabase.from("course_quizzes").select("*").eq("course_id", id!).eq("is_active", true),
        supabase.from("course_resources").select("*").eq("course_id", id!).order("created_at"),
      ]);
      setAssignments(assigns || []);
      setQuizzes(qz || []);
      setResources(res || []);
    }

    if (mods && mods.length > 0) {
      const assigns = enableAssignments ? (assignments || []) : [];
      const subs = submissions || [];
      const qzs = enableQuizzes ? (quizzes || []) : [];
      const atts = quizAttempts || [];
      const firstUnlocked = findResumeModule(mods, completedIds, ownerCheck, assigns, subs, qzs, atts);
      setActiveModule(firstUnlocked);
      if (firstUnlocked.video_url?.startsWith("storage://")) {
        fetchSignedUrl(firstUnlocked);
      }
    }
    setLoading(false);
  };

  const findResumeModule = (mods: any[], completed: string[], owner: boolean, assigns: any[], subs: any[], qzs: any[], attempts: any[]): any => {
    if (owner) return mods[0];
    for (let i = 0; i < mods.length; i++) {
      if (!completed.includes(mods[i].id)) {
        if (i === 0 || isLessonFullyCompleted(mods[i - 1].id, completed, assigns, subs, qzs, attempts)) {
          return mods[i];
        }
      }
    }
    return mods[0];
  };

  const isLessonFullyCompleted = (moduleId: string, completed: string[], assigns: any[], subs: any[], qzs: any[], attempts: any[]): boolean => {
    if (!completed.includes(moduleId)) return false;
    if (enableAssignments) {
      const moduleAssignments = assigns.filter((a: any) => a.module_id === moduleId);
      for (const a of moduleAssignments) {
        const sub = subs.find((s: any) => s.assignment_id === a.id);
        if (!sub) return false;
      }
    }
    if (enableQuizzes) {
      const moduleQuizzes = qzs.filter((q: any) => q.module_id === moduleId);
      for (const q of moduleQuizzes) {
        const attempt = attempts.find((a: any) => a.quiz_id === q.id && a.passed);
        if (!attempt) return false;
      }
    }
    return true;
  };

  const isModuleUnlocked = useCallback((mod: any, index: number): boolean => {
    if (isOwner) return true;
    if (index === 0) return true;
    const prevMod = modules[index - 1];
    if (!prevMod) return true;
    return isLessonFullyCompleted(prevMod.id, completedModuleIds, assignments, submissions, quizzes, quizAttempts);
  }, [isOwner, modules, completedModuleIds, assignments, submissions, quizzes, quizAttempts, enableAssignments, enableQuizzes]);

  const fetchSignedUrl = async (mod: any, retry = 0) => {
    setLoadingVideo(true);
    setVideoError(false);
    setSignedUrl(null);
    retryCountRef.current = retry;
    try {
      const res = await supabase.functions.invoke("course-video-url", {
        body: { file_path: mod.video_url.replace("storage://", ""), course_id: id },
      });
      if (res.data?.url) {
        setSignedUrl(res.data.url);
        setVideoError(false);
      } else {
        if (retry < 1) { await fetchSignedUrl(mod, retry + 1); return; }
        setVideoError(true);
      }
    } catch {
      if (retry < 1) { await fetchSignedUrl(mod, retry + 1); return; }
      setVideoError(true);
    }
    setLoadingVideo(false);
  };

  const playModule = async (mod: any, index?: number) => {
    const modIndex = index ?? modules.findIndex(m => m.id === mod.id);
    if (!isModuleUnlocked(mod, modIndex)) {
      toast.error("Complete the previous lesson requirements first.");
      return;
    }
    setActiveModule(mod);
    setSignedUrl(null);
    setVideoError(false);
    if (mod.video_url?.startsWith("storage://")) {
      await fetchSignedUrl(mod);
    }
  };

  // Track video time updates to calculate watch percentage
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration || isNaN(video.duration)) return;
    
    // Track maximum watched position (prevent skipping ahead to cheat)
    if (video.currentTime > maxWatchedRef.current) {
      maxWatchedRef.current = video.currentTime;
    }
    
    const percent = Math.round((maxWatchedRef.current / video.duration) * 100);
    setWatchPercent(percent);
    
    // Enable mark complete at 70%
    if (percent >= 70 && !canMarkComplete) {
      setCanMarkComplete(true);
    }
    
    // Auto-mark complete at 90%
    if (percent >= 90 && activeModule && enrollment && !completedModuleIds.includes(activeModule.id)) {
      setCanMarkComplete(true);
    }
  };

  const handleVideoEnded = async () => {
    if (!activeModule || !enrollment) return;
    // Auto-complete on video end
    if (!completedModuleIds.includes(activeModule.id)) {
      // For storage videos, watchPercent is tracked; for iframes, canMarkComplete is already true
      setCanMarkComplete(true);
      setWatchPercent(100);
      await markComplete(activeModule.id);
    }
    if (autoPlayNext) {
      const currentIndex = modules.findIndex(m => m.id === activeModule.id);
      if (currentIndex < modules.length - 1) {
        const nextMod = modules[currentIndex + 1];
        setTimeout(() => playModule(nextMod, currentIndex + 1), 1000);
      }
    }
  };

  const markComplete = async (moduleId: string) => {
    if (completedModuleIds.includes(moduleId)) return;
    
    // Security: require at least 70% watch for storage videos (skip for iframe/YouTube - can't track)
    const isStorageVideo = activeModule?.video_url?.startsWith("storage://");
    if (!isOwner && isStorageVideo && watchPercent < 70) {
      toast.error(`You need to watch at least 70% of the video. Current: ${watchPercent}%`);
      return;
    }

    // Owner without enrollment — track locally only
    if (!enrollment) {
      if (isOwner) {
        const newCompleted = [...completedModuleIds, moduleId];
        setCompletedModuleIds(newCompleted);
        toast.success("Lesson completed successfully! ✓");
      }
      return;
    }
    
    await supabase.from("module_completions").insert({ enrollment_id: enrollment.id, module_id: moduleId });
    const newCompleted = [...completedModuleIds, moduleId];
    setCompletedModuleIds(newCompleted);
    toast.success("Lesson completed successfully! ✓");
    if (newCompleted.length === modules.length && modules.length > 0) {
      await supabase.from("course_enrollments").update({ is_completed: true, completed_at: new Date().toISOString() }).eq("id", enrollment.id);
      setEnrollment({ ...enrollment, is_completed: true });
      toast.success("🎉 Course completed! You earned a certificate!");
    }
  };

  const handleMarkCompleteClick = () => {
    if (!activeModule) return;
    if (completedModuleIds.includes(activeModule.id)) return;
    markComplete(activeModule.id);
  };

  const submitAssignment = async () => {
    if (!user || !showAssignment) return;
    // Deadline enforcement
    if (showAssignment.end_time && new Date(showAssignment.end_time) < new Date()) {
      toast.error("Deadline has passed. Submission is closed.");
      setShowAssignment(null);
      return;
    }
    setSubmitting(true);
    let fileUrl = null;
    if (submissionFile) {
      const allowedTypes = [".pdf", ".docx", ".zip", ".doc"];
      const ext = "." + (submissionFile.name.split(".").pop()?.toLowerCase() || "");
      if (!allowedTypes.includes(ext)) {
        toast.error("Only PDF, DOCX, ZIP files are allowed.");
        setSubmitting(false);
        return;
      }
      const path = `${user.id}/${Date.now()}${ext}`;
      const { error } = await supabase.storage.from("assignment-files").upload(path, submissionFile);
      if (!error) {
        const { data } = supabase.storage.from("assignment-files").getPublicUrl(path);
        fileUrl = data.publicUrl;
      }
    }
    const { error } = await supabase.from("assignment_submissions").insert({
      assignment_id: showAssignment.id,
      user_id: user.id,
      submission_text: submissionText || null,
      submission_link: submissionLink || null,
      file_url: fileUrl,
      status: "submitted",
    });
    if (error) toast.error("Submission failed");
    else {
      toast.success("Assignment submitted!");
      setShowAssignment(null);
      setSubmissionText("");
      setSubmissionLink("");
      setSubmissionFile(null);
      const { data: subs } = await supabase.from("assignment_submissions").select("*").eq("user_id", user.id);
      setSubmissions(subs || []);
    }
    setSubmitting(false);
  };

  const viewCertificate = async () => {
    if (!id) return;
    const { data, error } = await supabase.rpc("ensure_course_certificate", { _course_id: id });
    if (error) { toast.error(error.message || "Failed to load certificate"); return; }
    setCertData(data);
    setShowCertModal(true);
  };

  const downloadCertificate = () => {
    if (!certData) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>Certificate - ${certData.course_title}</title><style>
      body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8f9fa;font-family:Georgia,serif;}
      .cert{width:800px;padding:60px;background:white;border:3px solid #d4af37;position:relative;text-align:center;}
      .cert::before{content:'';position:absolute;inset:8px;border:1px solid #d4af37;}
      h1{color:#d4af37;font-size:42px;letter-spacing:6px;}
      .name{font-size:36px;color:#1a1a1a;font-style:italic;border-bottom:2px solid #d4af37;display:inline-block;padding:0 30px 5px;}
      .org{font-size:14px;color:#888;margin-top:30px;}
      @media print{body{background:white;}}
    </style></head><body><div class="cert">
      <div style="font-size:60px">🏆</div>
      <h1>CERTIFICATE</h1>
      <h2 style="color:#333;font-weight:normal;">of Completion</h2>
      <p style="margin-top:30px;color:#666;">This is to certify that</p>
      <div class="name">${certData.user_name}</div>
      <p style="color:#666;">has successfully completed</p>
      <p style="font-size:22px;color:#555;"><strong>${certData.course_title}</strong></p>
      <div class="org">StreamVibe Academy</div>
      <p style="color:#888;font-size:14px;margin-top:20px;">Issued: ${new Date(certData.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
      <div style="margin-top:40px;display:flex;justify-content:space-around;">
        <div><div style="border-top:1px solid #999;width:180px;margin:0 auto;"></div><p style="color:#888;font-size:12px;margin-top:5px;">${certData.instructor_signature || certData.instructor_name}</p><p style="color:#aaa;font-size:10px;">Instructor</p></div>
        <div><div style="border-top:1px solid #999;width:180px;margin:0 auto;"></div><p style="color:#888;font-size:12px;margin-top:5px;">${certData.certificate_code}</p><p style="color:#aaa;font-size:10px;">Certificate ID</p></div>
      </div>
      <div style="margin-top:20px"><img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(window.location.origin + '/verify-certificate?code=' + certData.certificate_code)}" alt="QR" /></div>
    </div></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const progress = modules.length > 0 ? Math.round((completedModuleIds.length / modules.length) * 100) : 0;
  const allCompleted = modules.length > 0 && completedModuleIds.length === modules.length;

  const activeModuleAssignments = activeModule ? assignments.filter(a => a.module_id === activeModule.id) : [];
  const activeModuleQuizzes = activeModule ? quizzes.filter(q => (q as any).module_id === activeModule.id) : [];
  const activeModuleResources = activeModule ? resources.filter(r => r.module_id === activeModule.id) : [];
  const courseResources = resources.filter(r => !r.module_id);

  const availableTabs: { key: string; label: string; icon: any }[] = [
    { key: "lessons", label: "Lessons", icon: BookOpen },
  ];
  if (enableResources && resources.length > 0) availableTabs.push({ key: "resources", label: "Resources", icon: FolderOpen });
  if (enableAssignments && assignments.length > 0) availableTabs.push({ key: "assignments", label: "Assignments", icon: FileText });
  if (enableQuizzes && quizzes.length > 0) availableTabs.push({ key: "quizzes", label: "Quizzes", icon: Brain });

  const isCurrentModuleCompleted = activeModule ? completedModuleIds.includes(activeModule.id) : false;
  const currentIndex = activeModule ? modules.findIndex(m => m.id === activeModule.id) : -1;
  const hasNextLesson = currentIndex >= 0 && currentIndex < modules.length - 1;
  const nextModule = hasNextLesson ? modules[currentIndex + 1] : null;
  const nextModuleUnlocked = nextModule ? isModuleUnlocked(nextModule, currentIndex + 1) : false;

  if (loading) return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading course...</p>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-3 sm:px-4 py-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <Link to={`/learning/course/${id}`} className="rounded-full p-2 hover:bg-secondary transition-colors shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-foreground truncate">{course?.title}</h1>
            {course?.enrolled_count != null && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Users className="h-3 w-3" />
                {(course.enrolled_count || 0).toLocaleString()} students enrolled
              </p>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="text-xs sm:text-sm text-muted-foreground">{progress}%</span>
            {allCompleted && enrollment && (
              <Button size="sm" className="gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white" onClick={viewCertificate}>
                <Award className="h-4 w-4" /> <span className="hidden sm:inline">Get Certificate</span>
              </Button>
            )}
          </div>
        </div>

        {/* Access Expiry Countdown */}
        {enableCountdown && course?.access_expires_at && (
          <div className="mb-3">
            <CountdownBanner label="Course access expires in" targetDate={course.access_expires_at} variant="warning" />
          </div>
        )}

        {/* Progress Bar */}
        <div className="relative mb-4">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            {completedModuleIds.length}/{modules.length} lessons completed
          </p>
        </div>

        {/* Course Completed Banner */}
        {allCompleted && enrollment && (
          <div className="mb-4 p-4 sm:p-5 rounded-2xl border-2 border-amber-500/30 bg-gradient-to-r from-amber-500/5 to-amber-600/5 text-center space-y-3">
            <div className="text-4xl">🎉</div>
            <h2 className="text-lg font-bold text-foreground">Congratulations! Course Completed!</h2>
            <p className="text-sm text-muted-foreground">You've completed all {modules.length} lessons. Claim your certificate now.</p>
            <Button size="lg" className="gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white" onClick={viewCertificate}>
              <Award className="h-5 w-5" /> Get Certificate
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Video Player */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl overflow-hidden border border-border bg-black shadow-xl">
              <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                <div className="absolute inset-0">
                  {activeModule?.video_url ? (
                    activeModule.video_url.startsWith("storage://") ? (
                      loadingVideo ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
                          <Loader2 className="h-12 w-12 animate-spin text-primary" />
                          <span className="text-sm">Loading video...</span>
                        </div>
                      ) : videoError ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3 text-destructive">
                          <AlertTriangle className="h-10 w-10" />
                          <span className="text-sm font-medium">Failed to load video</span>
                          <Button variant="outline" size="sm" onClick={() => activeModule && fetchSignedUrl(activeModule)}>Try again</Button>
                        </div>
                      ) : signedUrl ? (
                        <video
                          ref={videoRef}
                          key={signedUrl}
                          src={signedUrl}
                          className="w-full h-full object-contain"
                          controls
                          autoPlay
                          controlsList="nodownload"
                          onContextMenu={(e) => e.preventDefault()}
                          onEnded={handleVideoEnded}
                          onTimeUpdate={handleTimeUpdate}
                          onError={() => { if (retryCountRef.current < 2) fetchSignedUrl(activeModule, retryCountRef.current + 1); else { setVideoError(true); setLoadingVideo(false); } }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
                          <Loader2 className="h-10 w-10 animate-spin text-primary" />
                          <span className="text-sm">Preparing video...</span>
                        </div>
                      )
                    ) : (
                      <iframe src={activeModule.video_url.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")} className="w-full h-full" allowFullScreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
                      <BookOpen className="h-12 w-12" />
                      <p className="text-sm">Select a lesson to start</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Mark as Complete Button - Below Video */}
            {activeModule && (enrollment || isOwner) && (
              <div className="mt-3 flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded-xl border border-border bg-card">
                {isCurrentModuleCompleted ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 gap-1.5 py-1.5 px-3">
                      <CheckCircle className="h-4 w-4" /> Completed ✓
                    </Badge>
                    {hasNextLesson && !autoPlayNext && nextModuleUnlocked && (
                      <Button size="sm" variant="default" className="gap-1.5 ml-auto" onClick={() => nextModule && playModule(nextModule, currentIndex + 1)}>
                        <SkipForward className="h-4 w-4" /> Start Next Lesson
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 flex-1 w-full">
                     <Button
                      size="default"
                      className="gap-1.5"
                      disabled={!canMarkComplete && !isOwner}
                      onClick={handleMarkCompleteClick}
                    >
                      <CheckCircle className="h-4 w-4" />
                      {canMarkComplete || isOwner ? "Mark as Complete" : `Watch ${Math.max(70 - watchPercent, 0)}% more`}
                    </Button>
                    {!isOwner && activeModule?.video_url?.startsWith("storage://") && (
                      <div className="flex items-center gap-2 flex-1">
                        <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${watchPercent >= 70 ? 'bg-emerald-500' : watchPercent >= 50 ? 'bg-amber-500' : 'bg-primary'}`}
                            style={{ width: `${Math.min(watchPercent, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{watchPercent}% watched</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Lesson Info & Controls */}
            {activeModule && (
              <div className="mt-3 p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-lg text-foreground">{activeModule.title}</h2>
                    {activeModule.description && <p className="text-sm text-muted-foreground mt-1">{activeModule.description}</p>}
                  </div>
                </div>

                {/* Lesson-level resources */}
                {enableResources && activeModuleResources.length > 0 && (
                  <div className="border-t border-border pt-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                      <FolderOpen className="h-3.5 w-3.5" /> Lesson Resources
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeModuleResources.map((r: any) => (
                        <a key={r.id} href={r.resource_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-lg border border-border p-2.5 hover:bg-secondary/50 transition-colors">
                          <Download className="h-4 w-4 text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground truncate">{r.name}</p>
                            {r.resource_type && <p className="text-[10px] text-muted-foreground uppercase">{r.resource_type}</p>}
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lesson-level assignments status */}
                {enableAssignments && activeModuleAssignments.length > 0 && (
                  <div className="border-t border-border pt-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" /> Lesson Assignments
                    </h3>
                    {activeModuleAssignments.map((a: any) => {
                      const sub = submissions.find(s => s.assignment_id === a.id);
                      const deadline = a.end_time ? new Date(a.end_time) : null;
                      const isPast = deadline && deadline < new Date();
                      return (
                        <div key={a.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 mb-1.5">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground">{a.title}</p>
                            {enableCountdown && deadline && !isPast && <CountdownInline targetDate={deadline.toISOString()} />}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {sub ? (
                              <Badge variant={sub.status === "graded" ? "default" : "secondary"} className="text-xs">
                                {sub.status === "graded" ? `${sub.marks_obtained}/${a.total_marks}` : "Submitted"}
                              </Badge>
                            ) : !isPast ? (
                              <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setShowAssignment(a)}>Submit</Button>
                            ) : (
                              <Badge variant="outline" className="text-xs">Missed</Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Lesson-level quizzes status */}
                {enableQuizzes && activeModuleQuizzes.length > 0 && (
                  <div className="border-t border-border pt-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1.5">
                      <Brain className="h-3.5 w-3.5" /> Lesson Quizzes
                    </h3>
                    {activeModuleQuizzes.map((q: any) => {
                      const attempt = quizAttempts.find(a => a.quiz_id === q.id);
                      return (
                        <div key={q.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 mb-1.5">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground">{q.title}</p>
                            {enableCountdown && q.time_limit_minutes && <p className="text-[10px] text-muted-foreground"><Timer className="h-3 w-3 inline mr-0.5" />{q.time_limit_minutes} min limit</p>}
                          </div>
                          {attempt ? (
                            <Badge variant={attempt.passed ? "default" : "destructive"} className="text-xs">
                              {attempt.passed ? `Passed (${attempt.percentage}%)` : `Failed (${attempt.percentage}%)`}
                            </Badge>
                          ) : (
                            <Link to={`/learning/course/${id}/quiz/${q.id}`}>
                              <Button size="sm" variant="outline" className="text-xs h-7 gap-1"><Brain className="h-3 w-3" /> Start</Button>
                            </Link>
                          )}
                          {attempt && !attempt.passed && (
                            <Link to={`/learning/course/${id}/quiz/${q.id}`} className="ml-1">
                              <Button size="sm" variant="ghost" className="text-xs h-7">Retry</Button>
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Auto-play toggle */}
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <SkipForward className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Auto-play next lesson</span>
                  <Switch checked={autoPlayNext} onCheckedChange={setAutoPlayNext} className="ml-auto" />
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex border-b border-border overflow-x-auto">
              {availableTabs.map((t) => (
                <button key={t.key} onClick={() => setActiveTab(t.key)}
                  className={`flex-1 px-2 sm:px-3 py-2.5 text-[10px] sm:text-xs font-medium capitalize transition-colors whitespace-nowrap ${activeTab === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
              {activeTab === "lessons" && (
                <div className="p-2 space-y-0.5">
                  {modules.map((mod, i) => {
                    const done = completedModuleIds.includes(mod.id);
                    const isActive = activeModule?.id === mod.id;
                    const unlocked = isModuleUnlocked(mod, i);
                    const hasAssignment = enableAssignments && assignments.some(a => a.module_id === mod.id);
                    const hasQuiz = enableQuizzes && quizzes.some((q: any) => q.module_id === mod.id);
                    const hasResource = enableResources && resources.some(r => r.module_id === mod.id);

                    return (
                      <div key={mod.id}
                        className={`flex items-center gap-2 rounded-lg p-2.5 transition-all ${isActive ? "bg-primary/10 border border-primary/30 shadow-sm" : unlocked ? "hover:bg-secondary cursor-pointer" : "opacity-50 cursor-not-allowed"}`}
                        onClick={() => unlocked && playModule(mod, i)}>
                        <div className="shrink-0">
                          {done ? <CheckCircle className="h-4 w-4 text-emerald-500" />
                            : !unlocked ? <Lock className="h-4 w-4 text-muted-foreground" />
                            : isActive ? <div className="h-4 w-4 rounded-full border-2 border-primary bg-primary/20 flex items-center justify-center"><div className="h-1.5 w-1.5 rounded-full bg-primary" /></div>
                            : <Play className="h-4 w-4 text-muted-foreground" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs truncate ${done ? "text-emerald-500" : isActive ? "text-primary font-medium" : "text-foreground"}`}>
                            {i + 1}. {mod.title}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {mod.duration && <span className="text-[10px] text-muted-foreground">{mod.duration}</span>}
                            {hasAssignment && <FileText className="h-2.5 w-2.5 text-muted-foreground" />}
                            {hasQuiz && <Brain className="h-2.5 w-2.5 text-muted-foreground" />}
                            {hasResource && <FolderOpen className="h-2.5 w-2.5 text-muted-foreground" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "resources" && (
                <div className="p-2 space-y-1">
                  {courseResources.length > 0 && (
                    <div className="mb-2">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase px-2 mb-1">Course Resources</p>
                      {courseResources.map((r: any) => (
                        <a key={r.id} href={r.resource_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-lg border border-border p-2.5 mb-1 hover:bg-secondary/50 transition-colors">
                          <Download className="h-4 w-4 text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-foreground truncate">{r.name}</p>
                            {r.resource_type && <p className="text-[10px] text-muted-foreground uppercase">{r.resource_type}</p>}
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                  {resources.filter(r => r.module_id).length > 0 && (
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase px-2 mb-1">Lesson Resources</p>
                      {modules.map(mod => {
                        const modResources = resources.filter(r => r.module_id === mod.id);
                        if (modResources.length === 0) return null;
                        return (
                          <div key={mod.id} className="mb-2">
                            <p className="text-[10px] text-muted-foreground px-2">{mod.title}</p>
                            {modResources.map((r: any) => (
                              <a key={r.id} href={r.resource_url} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded-lg border border-border p-2 mb-0.5 hover:bg-secondary/50 transition-colors">
                                <Download className="h-3.5 w-3.5 text-primary shrink-0" />
                                <p className="text-xs text-foreground truncate flex-1">{r.name}</p>
                              </a>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {resources.length === 0 && <p className="text-xs text-muted-foreground p-4 text-center">No resources</p>}
                </div>
              )}

              {activeTab === "assignments" && (
                <div className="p-2 space-y-1">
                  {assignments.length === 0 ? (
                    <p className="text-xs text-muted-foreground p-4 text-center">No assignments</p>
                  ) : assignments.map((a) => {
                    const sub = submissions.find((s) => s.assignment_id === a.id);
                    const deadline = a.end_time ? new Date(a.end_time) : null;
                    const isPast = deadline && deadline < new Date();
                    const relatedMod = modules.find(m => m.id === a.module_id);
                    return (
                      <div key={a.id} className="rounded-lg border border-border p-3">
                        <p className="text-sm font-medium text-foreground">{a.title}</p>
                        {relatedMod && <p className="text-[10px] text-muted-foreground">📖 {relatedMod.title}</p>}
                        {a.description && <p className="text-xs text-muted-foreground mt-0.5">{a.description}</p>}
                        {enableCountdown && deadline && <AssignmentCountdown deadline={deadline.toISOString()} />}
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant={sub?.status === "graded" ? "default" : sub ? "secondary" : "outline"} className="text-xs">
                            {sub?.status === "graded" ? `${sub.marks_obtained}/${a.total_marks}` : sub ? "Submitted" : isPast ? "Missed" : "Pending"}
                          </Badge>
                          {!sub && !isPast && (
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setShowAssignment(a)}>Submit</Button>
                          )}
                        </div>
                        {sub?.feedback && <p className="text-xs text-muted-foreground mt-1 border-t border-border pt-1">Feedback: {sub.feedback}</p>}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "quizzes" && (
                <div className="p-2 space-y-1">
                  {quizzes.length === 0 ? (
                    <p className="text-xs text-muted-foreground p-4 text-center">No quizzes</p>
                  ) : quizzes.map((q) => {
                    const attempt = quizAttempts.find((a) => a.quiz_id === q.id);
                    const relatedMod = modules.find(m => m.id === (q as any).module_id);
                    return (
                      <div key={q.id} className="rounded-lg border border-border p-3">
                        <p className="text-sm font-medium text-foreground">{q.title}</p>
                        {relatedMod && <p className="text-[10px] text-muted-foreground">📖 {relatedMod.title}</p>}
                        {enableCountdown && q.time_limit_minutes && <p className="text-xs text-muted-foreground"><Timer className="h-3 w-3 inline mr-0.5" />{q.time_limit_minutes} min limit</p>}
                        <div className="flex items-center gap-2 mt-2">
                          {attempt ? (
                            <Badge variant={attempt.passed ? "default" : "destructive"} className="text-xs">
                              {attempt.passed ? `Passed (${attempt.percentage}%)` : `Failed (${attempt.percentage}%)`}
                            </Badge>
                          ) : (
                            <Link to={`/learning/course/${id}/quiz/${q.id}`}>
                              <Button size="sm" variant="outline" className="text-xs h-7 gap-1"><Brain className="h-3 w-3" /> Start Quiz</Button>
                            </Link>
                          )}
                          {attempt && !attempt.passed && (
                            <Link to={`/learning/course/${id}/quiz/${q.id}`}>
                              <Button size="sm" variant="ghost" className="text-xs h-7">Retry</Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Assignment Submission Modal */}
      <Dialog open={!!showAssignment} onOpenChange={() => setShowAssignment(null)}>
        <DialogContent>
        <DialogHeader><DialogTitle>Submit: {showAssignment?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {showAssignment?.instructions && <p className="text-sm text-muted-foreground">{showAssignment.instructions}</p>}
            {/* Deadline info */}
            {showAssignment?.end_time && (() => {
              const deadline = new Date(showAssignment.end_time);
              const isPast = deadline < new Date();
              return (
                <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${isPast ? "bg-destructive/10 text-destructive border border-destructive/20" : "bg-amber-500/10 text-amber-600 border border-amber-500/20"}`}>
                  <Clock className="h-3.5 w-3.5" />
                  {isPast ? (
                    <span>⛔ Deadline passed — Submission closed</span>
                  ) : (
                    <span>Deadline: {deadline.toLocaleString()}</span>
                  )}
                </div>
              );
            })()}
            {showAssignment?.end_time && new Date(showAssignment.end_time) < new Date() ? (
              <p className="text-sm text-destructive text-center py-4">This assignment's deadline has passed. You can no longer submit.</p>
            ) : (
              <>
                <div>
                  <label className="text-sm font-medium text-foreground">Answer / Notes</label>
                  <Textarea value={submissionText} onChange={(e) => setSubmissionText(e.target.value)} placeholder="Write your answer..." className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">External Link (optional)</label>
                  <Input value={submissionLink} onChange={(e) => setSubmissionLink(e.target.value)} placeholder="https://..." className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Upload File (PDF, DOCX, ZIP)</label>
                  <Input type="file" accept=".pdf,.docx,.doc,.zip" onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)} className="mt-1" />
                </div>
                <Button className="w-full" onClick={submitAssignment} disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Assignment"}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Certificate Modal */}
      <Dialog open={showCertModal} onOpenChange={setShowCertModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>🏆 Certificate of Completion</DialogTitle></DialogHeader>
          {certData && (
            <div className="text-center space-y-3">
              <p className="text-muted-foreground">Congratulations!</p>
              <p className="text-lg font-bold text-foreground">{certData.user_name}</p>
              <p className="text-sm text-muted-foreground">has completed</p>
              <p className="font-semibold text-foreground">{certData.course_title}</p>
              <p className="text-xs text-muted-foreground">Certificate ID: {certData.certificate_code}</p>
              <p className="text-xs text-muted-foreground">Issued: {new Date(certData.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(window.location.origin + '/verify-certificate?code=' + certData.certificate_code)}`} alt="QR" className="mx-auto" />
              <Button onClick={downloadCertificate} className="gap-2"><Award className="h-4 w-4" /> Download Certificate</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

// Countdown components
const CountdownBanner = ({ label, targetDate, variant = "info" }: { label: string; targetDate: string; variant?: "info" | "warning" }) => {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const update = () => {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Expired"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  if (!timeLeft || timeLeft === "Expired") return null;

  return (
    <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${variant === "warning" ? "bg-amber-500/10 text-amber-600 border border-amber-500/20" : "bg-primary/10 text-primary border border-primary/20"}`}>
      <Timer className="h-3.5 w-3.5" />
      <span>{label}: {timeLeft}</span>
    </div>
  );
};

const CountdownInline = ({ targetDate }: { targetDate: string }) => {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const update = () => {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Deadline passed"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setTimeLeft(d > 0 ? `Due in ${d}d ${h}h` : `Due in ${h}h ${m}m`);
    };
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return <p className="text-[10px] text-amber-500 flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" /> {timeLeft}</p>;
};

const AssignmentCountdown = ({ deadline }: { deadline: string }) => {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = new Date(deadline).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Deadline passed"); clearInterval(timer); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setTimeLeft(d > 0 ? `${d}d ${h}h left` : `${h}h ${m}m left`);
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  return (
    <p className={`text-xs mt-1 flex items-center gap-1 ${new Date(deadline) < new Date() ? "text-destructive" : "text-amber-500"}`}>
      <Clock className="h-3 w-3" /> {timeLeft}
    </p>
  );
};

export default CoursePlayer;
