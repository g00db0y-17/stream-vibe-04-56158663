import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, Play, Lock, BookOpen, FileText, Brain, Award, Upload, LinkIcon, Clock, Send, ChevronDown, ChevronRight } from "lucide-react";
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
  const [assignments, setAssignments] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<any[]>([]);
  const [showAssignment, setShowAssignment] = useState<any>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [submissionLink, setSubmissionLink] = useState("");
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"lessons" | "assignments" | "quizzes">("lessons");
  const [showCertModal, setShowCertModal] = useState(false);
  const [certData, setCertData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id && user) loadAll();
  }, [id, user]);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: courseData }, { data: mods }, { data: enr }] = await Promise.all([
      supabase.from("courses").select("*").eq("id", id).single(),
      supabase.from("course_modules").select("*").eq("course_id", id!).order("position"),
      supabase.from("course_enrollments").select("*").eq("course_id", id!).eq("user_id", user!.id).maybeSingle(),
    ]);

    if (!courseData) { navigate(`/learning`); return; }
    
    // Allow course owner OR enrolled user to access
    const isOwner = courseData.user_id === user!.id;
    if (!enr && !isOwner) { navigate(`/learning/course/${id}`); return; }
    
    setCourse(courseData);
    setModules(mods || []);
    setEnrollment(enr);

    // Only fetch completions if enrolled
    if (enr) {
      const [{ data: completions }, { data: assigns }, { data: subs }, { data: qz }, { data: attempts }] = await Promise.all([
        supabase.from("module_completions").select("module_id").eq("enrollment_id", enr.id),
        supabase.from("course_assignments").select("*").eq("course_id", id!).order("created_at"),
        supabase.from("assignment_submissions").select("*").eq("user_id", user!.id),
        supabase.from("course_quizzes").select("*").eq("course_id", id!).eq("is_active", true),
        supabase.from("quiz_attempts").select("*").eq("user_id", user!.id),
      ]);
      setCompletedModuleIds(completions?.map((c) => c.module_id) || []);
      setAssignments(assigns || []);
      setSubmissions(subs || []);
      setQuizzes(qz || []);
      setQuizAttempts(attempts || []);
    } else {
      // Owner viewing - still load assignments/quizzes
      const [{ data: assigns }, { data: qz }] = await Promise.all([
        supabase.from("course_assignments").select("*").eq("course_id", id!).order("created_at"),
        supabase.from("course_quizzes").select("*").eq("course_id", id!).eq("is_active", true),
      ]);
      setAssignments(assigns || []);
      setQuizzes(qz || []);
    }

    if (mods && mods.length > 0) setActiveModule(mods[0]);
    setLoading(false);
  };

  const playModule = async (mod: any) => {
    setActiveModule(mod);
    setSignedUrl(null);
    if (mod.video_url?.startsWith("storage://")) {
      setLoadingVideo(true);
      try {
        const res = await supabase.functions.invoke("course-video-url", {
          body: { file_path: mod.video_url.replace("storage://", ""), course_id: id },
        });
        if (res.data?.url) setSignedUrl(res.data.url);
        else toast.error("Failed to load video");
      } catch { toast.error("Failed to load video"); }
      setLoadingVideo(false);
    }
  };

  const toggleComplete = async (moduleId: string) => {
    if (!enrollment) return;
    const done = completedModuleIds.includes(moduleId);
    if (done) {
      await supabase.from("module_completions").delete().eq("enrollment_id", enrollment.id).eq("module_id", moduleId);
      setCompletedModuleIds((prev) => prev.filter((id) => id !== moduleId));
    } else {
      await supabase.from("module_completions").insert({ enrollment_id: enrollment.id, module_id: moduleId });
      const newCompleted = [...completedModuleIds, moduleId];
      setCompletedModuleIds(newCompleted);
      if (newCompleted.length === modules.length && modules.length > 0) {
        await supabase.from("course_enrollments").update({ is_completed: true, completed_at: new Date().toISOString() }).eq("id", enrollment.id);
        setEnrollment({ ...enrollment, is_completed: true });
        toast.success("🎉 Course completed! Certificate earned!");
      }
    }
  };

  const submitAssignment = async () => {
    if (!user || !showAssignment) return;
    setSubmitting(true);
    let fileUrl = null;
    if (submissionFile) {
      const ext = submissionFile.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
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
    if (error) { toast.error("Failed to load certificate"); return; }
    setCertData(data);
    setShowCertModal(true);
  };

  const downloadCertificate = () => {
    if (!certData) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><head><title>Certificate</title><style>
      body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8f9fa;font-family:Georgia,serif;}
      .cert{width:800px;padding:60px;background:white;border:3px solid #d4af37;position:relative;text-align:center;}
      .cert::before{content:'';position:absolute;inset:8px;border:1px solid #d4af37;}
      h1{color:#d4af37;font-size:42px;letter-spacing:6px;}
      .name{font-size:36px;color:#1a1a1a;font-style:italic;border-bottom:2px solid #d4af37;display:inline-block;padding:0 30px 5px;}
      .org{font-size:14px;color:#888;margin-top:30px;}
      .qr{margin-top:20px;}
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
      <div class="qr"><img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(window.location.origin + '/verify-certificate?code=' + certData.certificate_code)}" alt="QR" /></div>
    </div></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const progress = modules.length > 0 ? Math.round((completedModuleIds.length / modules.length) * 100) : 0;

  if (loading) return <Layout><div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div></Layout>;

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="flex items-center gap-3 mb-4">
          <Link to={`/learning/course/${id}`} className="rounded-full p-2 hover:bg-secondary"><ArrowLeft className="h-4 w-4" /></Link>
          <h1 className="text-lg font-bold text-foreground truncate">{course?.title}</h1>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{progress}% complete</span>
            {enrollment?.is_completed && (
              <Button size="sm" variant="outline" className="gap-1.5" onClick={viewCertificate}>
                <Award className="h-4 w-4" /> Certificate
              </Button>
            )}
          </div>
        </div>

        <Progress value={progress} className="h-1.5 mb-4" />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Video Player */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl overflow-hidden border border-border bg-black shadow-xl">
              <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                <div className="absolute inset-0 flex items-center justify-center">
                  {activeModule?.video_url ? (
                    activeModule.video_url.startsWith("storage://") ? (
                      loadingVideo ? (
                        <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
                          <div className="animate-spin h-10 w-10 border-3 border-primary border-t-transparent rounded-full" />
                          <span className="text-sm">Loading video...</span>
                        </div>
                      ) : signedUrl ? (
                        <video 
                          src={signedUrl} 
                          className="w-full h-full object-contain" 
                          controls 
                          autoPlay 
                          controlsList="nodownload" 
                          onContextMenu={(e) => e.preventDefault()} 
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-3 text-destructive">
                          <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
                            <BookOpen className="h-8 w-8" />
                          </div>
                          <span className="text-sm font-medium">Failed to load video</span>
                          <button 
                            onClick={() => activeModule && playModule(activeModule)}
                            className="text-xs text-primary hover:underline"
                          >
                            Try again
                          </button>
                        </div>
                      )
                    ) : (
                      <iframe 
                        src={activeModule.video_url.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")} 
                        className="w-full h-full" 
                        allowFullScreen 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      />
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center text-muted-foreground gap-3">
                      <div className="h-20 w-20 rounded-full bg-secondary/50 flex items-center justify-center">
                        <BookOpen className="h-10 w-10" />
                      </div>
                      <p className="text-sm">Select a lesson to start</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {activeModule && (
              <div className="mt-4 p-5 rounded-2xl border border-border bg-card shadow-sm">
                <h2 className="font-bold text-lg text-foreground">{activeModule.title}</h2>
                {activeModule.description && <p className="text-sm text-muted-foreground mt-2">{activeModule.description}</p>}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex border-b border-border">
              {(["lessons", "assignments", "quizzes"] as const).map((t) => (
                <button key={t} onClick={() => setActiveTab(t)}
                  className={`flex-1 px-3 py-2.5 text-xs font-medium capitalize transition-colors ${activeTab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {t}
                </button>
              ))}
            </div>

            <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
              {activeTab === "lessons" && (
                <div className="p-2 space-y-0.5">
                  {modules.map((mod, i) => {
                    const done = completedModuleIds.includes(mod.id);
                    const isActive = activeModule?.id === mod.id;
                    return (
                      <div key={mod.id} className={`flex items-center gap-2 rounded-lg p-2.5 cursor-pointer transition-colors ${isActive ? "bg-primary/10 border border-primary/30" : "hover:bg-secondary"}`}
                        onClick={() => playModule(mod)}>
                        <button onClick={(e) => { e.stopPropagation(); toggleComplete(mod.id); }} className="shrink-0">
                          {done ? <CheckCircle className="h-4 w-4 text-primary" /> : <Play className="h-4 w-4 text-muted-foreground" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs ${done ? "text-primary" : "text-foreground"} truncate`}>{i + 1}. {mod.title}</p>
                          {mod.duration && <p className="text-[10px] text-muted-foreground">{mod.duration}</p>}
                        </div>
                      </div>
                    );
                  })}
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
                    return (
                      <div key={a.id} className="rounded-lg border border-border p-3">
                        <p className="text-sm font-medium text-foreground">{a.title}</p>
                        {a.description && <p className="text-xs text-muted-foreground mt-0.5">{a.description}</p>}
                        {deadline && <AssignmentCountdown deadline={deadline.toISOString()} />}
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
                    return (
                      <div key={q.id} className="rounded-lg border border-border p-3">
                        <p className="text-sm font-medium text-foreground">{q.title}</p>
                        {q.time_limit_minutes && <p className="text-xs text-muted-foreground">{q.time_limit_minutes} min limit</p>}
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
            <div>
              <label className="text-sm font-medium text-foreground">Answer / Notes</label>
              <Textarea value={submissionText} onChange={(e) => setSubmissionText(e.target.value)} placeholder="Write your answer..." className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">External Link (optional)</label>
              <Input value={submissionLink} onChange={(e) => setSubmissionLink(e.target.value)} placeholder="https://..." className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Upload File (optional)</label>
              <Input type="file" onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)} className="mt-1" />
            </div>
            <Button className="w-full" onClick={submitAssignment} disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Assignment"}
            </Button>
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
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(window.location.origin + '/verify-certificate?code=' + certData.certificate_code)}`} alt="QR" className="mx-auto" />
              <Button onClick={downloadCertificate} className="gap-2"><Award className="h-4 w-4" /> Download Certificate</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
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
