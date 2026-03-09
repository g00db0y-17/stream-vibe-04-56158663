import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  FolderOpen, FileText, Brain, Plus, Trash2, Upload, Link as LinkIcon,
  Download, Loader2, CheckCircle, X, Clock, AlertCircle
} from "lucide-react";

interface CourseManageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  courseTitle: string;
  enableResources: boolean;
  enableAssignments: boolean;
  enableQuizzes: boolean;
}

interface Module {
  id: string;
  title: string;
  position: number;
}

const CourseManageModal = ({
  open, onOpenChange, courseId, courseTitle,
  enableResources, enableAssignments, enableQuizzes,
}: CourseManageModalProps) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"resources" | "assignments" | "quizzes">("resources");
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);

  // Resources state
  const [resources, setResources] = useState<any[]>([]);
  const [resName, setResName] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resModuleId, setResModuleId] = useState<string>("");
  const [resType, setResType] = useState<"link" | "file">("link");
  const [resFile, setResFile] = useState<File | null>(null);
  const [savingRes, setSavingRes] = useState(false);

  // Assignments state
  const [assignments, setAssignments] = useState<any[]>([]);
  const [asnTitle, setAsnTitle] = useState("");
  const [asnDesc, setAsnDesc] = useState("");
  const [asnInstructions, setAsnInstructions] = useState("");
  const [asnModuleId, setAsnModuleId] = useState<string>("");
  const [asnTotalMarks, setAsnTotalMarks] = useState("100");
  const [asnEndTime, setAsnEndTime] = useState("");
  const [savingAsn, setSavingAsn] = useState(false);

  // Quizzes state
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [qzTitle, setQzTitle] = useState("");
  const [qzDesc, setQzDesc] = useState("");
  const [qzModuleId, setQzModuleId] = useState<string>("");
  const [qzPassMark, setQzPassMark] = useState("60");
  const [qzTimeLimit, setQzTimeLimit] = useState("");
  const [qzQuestions, setQzQuestions] = useState<{ question_text: string; options: string[]; correct_answer: string }[]>([
    { question_text: "", options: ["", "", "", ""], correct_answer: "" },
  ]);
  const [savingQz, setSavingQz] = useState(false);

  // Submissions state (for assignments)
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [viewingSubmissions, setViewingSubmissions] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackMarks, setFeedbackMarks] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);

  useEffect(() => {
    if (open && courseId) loadData();
  }, [open, courseId]);

  // Auto-select first enabled tab
  useEffect(() => {
    if (enableResources) setActiveTab("resources");
    else if (enableAssignments) setActiveTab("assignments");
    else if (enableQuizzes) setActiveTab("quizzes");
  }, [enableResources, enableAssignments, enableQuizzes]);

  const loadData = async () => {
    setLoading(true);
    const [{ data: mods }, { data: res }, { data: asn }, { data: qz }] = await Promise.all([
      supabase.from("course_modules").select("id, title, position").eq("course_id", courseId).order("position"),
      supabase.from("course_resources").select("*").eq("course_id", courseId).order("created_at"),
      supabase.from("course_assignments").select("*").eq("course_id", courseId).order("created_at"),
      supabase.from("course_quizzes").select("*").eq("course_id", courseId).order("created_at"),
    ]);
    setModules(mods || []);
    setResources(res || []);
    setAssignments(asn || []);
    setQuizzes(qz || []);
    setLoading(false);
  };

  // =============== RESOURCES ===============
  const addResource = async () => {
    if (!resName.trim()) { toast.error("Resource name required"); return; }
    setSavingRes(true);

    let url = resUrl;
    if (resType === "file" && resFile) {
      const ext = resFile.name.split(".").pop()?.toLowerCase() || "file";
      const path = `${courseId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("course-resources").upload(path, resFile);
      if (error) { toast.error("Upload failed: " + error.message); setSavingRes(false); return; }
      const { data } = supabase.storage.from("course-resources").getPublicUrl(path);
      url = data.publicUrl;
    }

    if (!url) { toast.error("URL or file required"); setSavingRes(false); return; }

    const resourceType = resFile ? resFile.name.split(".").pop()?.toUpperCase() || "FILE" : "LINK";

    const { error } = await supabase.from("course_resources").insert({
      course_id: courseId,
      name: resName.trim(),
      resource_url: url,
      resource_type: resourceType,
      module_id: resModuleId || null,
    });

    if (error) toast.error("Failed to add resource");
    else {
      toast.success("Resource added!");
      setResName(""); setResUrl(""); setResFile(null); setResModuleId("");
      const { data } = await supabase.from("course_resources").select("*").eq("course_id", courseId).order("created_at");
      setResources(data || []);
    }
    setSavingRes(false);
  };

  const deleteResource = async (id: string) => {
    await supabase.from("course_resources").delete().eq("id", id);
    setResources(prev => prev.filter(r => r.id !== id));
    toast.success("Resource deleted");
  };

  // =============== ASSIGNMENTS ===============
  const addAssignment = async () => {
    if (!asnTitle.trim()) { toast.error("Assignment title required"); return; }
    setSavingAsn(true);

    const { error } = await supabase.from("course_assignments").insert({
      course_id: courseId,
      title: asnTitle.trim(),
      description: asnDesc || null,
      instructions: asnInstructions || null,
      module_id: asnModuleId || null,
      total_marks: parseInt(asnTotalMarks) || 100,
      end_time: asnEndTime || null,
    });

    if (error) toast.error("Failed to create assignment");
    else {
      toast.success("Assignment created!");
      setAsnTitle(""); setAsnDesc(""); setAsnInstructions(""); setAsnModuleId(""); setAsnTotalMarks("100"); setAsnEndTime("");
      const { data } = await supabase.from("course_assignments").select("*").eq("course_id", courseId).order("created_at");
      setAssignments(data || []);
    }
    setSavingAsn(false);
  };

  const deleteAssignment = async (id: string) => {
    await supabase.from("course_assignments").delete().eq("id", id);
    setAssignments(prev => prev.filter(a => a.id !== id));
    toast.success("Assignment deleted");
  };

  const viewSubmissions = async (assignmentId: string) => {
    setViewingSubmissions(assignmentId);
    const { data } = await supabase.from("assignment_submissions").select("*").eq("assignment_id", assignmentId).order("submitted_at", { ascending: false });
    setSubmissions(data || []);
  };

  const gradeSubmission = async (submissionId: string) => {
    if (!feedbackMarks) { toast.error("Enter marks"); return; }
    setSavingFeedback(true);
    const { error } = await supabase.from("assignment_submissions").update({
      status: "graded",
      marks_obtained: parseFloat(feedbackMarks),
      feedback: feedbackText || null,
    }).eq("id", submissionId);
    if (error) toast.error("Failed to grade");
    else {
      toast.success("Graded!");
      setFeedbackText(""); setFeedbackMarks("");
      const { data } = await supabase.from("assignment_submissions").select("*").eq("assignment_id", viewingSubmissions!).order("submitted_at", { ascending: false });
      setSubmissions(data || []);
    }
    setSavingFeedback(false);
  };

  // =============== QUIZZES ===============
  const addQuizQuestion = () => {
    setQzQuestions(prev => [...prev, { question_text: "", options: ["", "", "", ""], correct_answer: "" }]);
  };

  const updateQuestion = (idx: number, field: string, value: any) => {
    setQzQuestions(prev => prev.map((q, i) => i === idx ? { ...q, [field]: value } : q));
  };

  const updateOption = (qIdx: number, oIdx: number, value: string) => {
    setQzQuestions(prev => prev.map((q, i) => {
      if (i !== qIdx) return q;
      const options = [...q.options];
      options[oIdx] = value;
      return { ...q, options };
    }));
  };

  const removeQuestion = (idx: number) => {
    if (qzQuestions.length <= 1) return;
    setQzQuestions(prev => prev.filter((_, i) => i !== idx));
  };

  const createQuiz = async () => {
    if (!qzTitle.trim()) { toast.error("Quiz title required"); return; }
    const validQs = qzQuestions.filter(q => q.question_text.trim() && q.correct_answer.trim());
    if (validQs.length === 0) { toast.error("Add at least one question"); return; }
    setSavingQz(true);

    const { data: quiz, error } = await supabase.from("course_quizzes").insert({
      course_id: courseId,
      title: qzTitle.trim(),
      description: qzDesc || null,
      pass_mark: parseInt(qzPassMark) || 60,
      time_limit_minutes: qzTimeLimit ? parseInt(qzTimeLimit) : null,
      is_active: true,
      module_id: qzModuleId || null,
    } as any).select().single();

    if (error || !quiz) { toast.error("Failed to create quiz"); setSavingQz(false); return; }

    const questions = validQs.map((q, i) => ({
      quiz_id: quiz.id,
      question_text: q.question_text.trim(),
      options: q.options.filter(o => o.trim()),
      correct_answer: q.correct_answer.trim(),
      position: i,
      question_type: "multiple_choice",
      points: 1,
    }));

    await supabase.from("quiz_questions").insert(questions);

    toast.success("Quiz created with " + questions.length + " questions!");
    setQzTitle(""); setQzDesc(""); setQzModuleId(""); setQzPassMark("60"); setQzTimeLimit("");
    setQzQuestions([{ question_text: "", options: ["", "", "", ""], correct_answer: "" }]);
    const { data } = await supabase.from("course_quizzes").select("*").eq("course_id", courseId).order("created_at");
    setQuizzes(data || []);
    setSavingQz(false);
  };

  const deleteQuiz = async (id: string) => {
    await supabase.from("quiz_questions").delete().eq("quiz_id", id);
    await supabase.from("course_quizzes").delete().eq("id", id);
    setQuizzes(prev => prev.filter(q => q.id !== id));
    toast.success("Quiz deleted");
  };

  const getModuleName = (moduleId: string | null) => {
    if (!moduleId) return "Course-level";
    const mod = modules.find(m => m.id === moduleId);
    return mod ? `Lesson ${mod.position + 1}: ${mod.title}` : "Unknown";
  };

  const tabs = [
    ...(enableResources ? [{ key: "resources" as const, label: "Resources", icon: FolderOpen, count: resources.length }] : []),
    ...(enableAssignments ? [{ key: "assignments" as const, label: "Assignments", icon: FileText, count: assignments.length }] : []),
    ...(enableQuizzes ? [{ key: "quizzes" as const, label: "Quizzes", icon: Brain, count: quizzes.length }] : []),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">Manage: {courseTitle}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex gap-1 p-1 rounded-xl bg-secondary/50 overflow-x-auto">
              {tabs.map(t => (
                <button key={t.key} onClick={() => setActiveTab(t.key)}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                    activeTab === t.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}>
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label} ({t.count})
                </button>
              ))}
            </div>

            {/* RESOURCES TAB */}
            {activeTab === "resources" && enableResources && (
              <div className="space-y-4">
                <div className="rounded-xl border border-border p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Plus className="h-4 w-4" /> Add Resource
                  </h3>
                  <Input value={resName} onChange={e => setResName(e.target.value)} placeholder="Resource name (e.g. Lecture Notes PDF)" />
                  <select value={resModuleId} onChange={e => setResModuleId(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
                    <option value="">Course-level (all lessons)</option>
                    {modules.map(m => <option key={m.id} value={m.id}>Lesson {m.position + 1}: {m.title}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button onClick={() => { setResType("link"); setResFile(null); }}
                      className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 ${resType === "link" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                      <LinkIcon className="h-3 w-3" /> Link
                    </button>
                    <button onClick={() => { setResType("file"); setResUrl(""); }}
                      className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 ${resType === "file" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                      <Upload className="h-3 w-3" /> Upload File
                    </button>
                  </div>
                  {resType === "link" ? (
                    <Input value={resUrl} onChange={e => setResUrl(e.target.value)} placeholder="https://example.com/resource.pdf" />
                  ) : (
                    <input type="file" accept=".pdf,.zip,.doc,.docx,.pptx,.xlsx,.txt,.png,.jpg"
                      onChange={e => setResFile(e.target.files?.[0] || null)}
                      className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-primary file:text-primary-foreground w-full" />
                  )}
                  <Button onClick={addResource} disabled={savingRes} size="sm" className="gap-1.5">
                    {savingRes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                    {savingRes ? "Uploading..." : "Add Resource"}
                  </Button>
                </div>

                {/* Existing resources */}
                {resources.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-6">No resources added yet</p>
                ) : (
                  <div className="space-y-1.5">
                    {resources.map(r => (
                      <div key={r.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                        <Download className="h-4 w-4 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{r.name}</p>
                          <p className="text-[10px] text-muted-foreground">{getModuleName(r.module_id)} • {r.resource_type}</p>
                        </div>
                        <a href={r.resource_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline shrink-0">View</a>
                        <button onClick={() => deleteResource(r.id)} className="p-1 hover:bg-destructive/10 rounded shrink-0">
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ASSIGNMENTS TAB */}
            {activeTab === "assignments" && enableAssignments && (
              <div className="space-y-4">
                {/* View submissions overlay */}
                {viewingSubmissions && (
                  <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-foreground">
                        📋 Submissions: {assignments.find(a => a.id === viewingSubmissions)?.title}
                      </h3>
                      <button onClick={() => { setViewingSubmissions(null); setSubmissions([]); }} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
                    </div>
                    {submissions.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4 text-center">No submissions yet</p>
                    ) : submissions.map(sub => (
                      <div key={sub.id} className="rounded-lg border border-border bg-card p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground">Student: {sub.user_id.slice(0, 8)}...</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${sub.status === "graded" ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}>
                            {sub.status === "graded" ? `Graded: ${sub.marks_obtained}` : "Pending"}
                          </span>
                        </div>
                        {sub.submission_text && <p className="text-xs text-foreground bg-secondary/50 rounded p-2">{sub.submission_text}</p>}
                        {sub.submission_link && (
                          <a href={sub.submission_link} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                            <LinkIcon className="h-3 w-3" /> {sub.submission_link}
                          </a>
                        )}
                        {sub.file_url && (
                          <a href={sub.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                            <Download className="h-3 w-3" /> Download File
                          </a>
                        )}
                        {sub.feedback && <p className="text-xs text-muted-foreground border-t border-border pt-1">Feedback: {sub.feedback}</p>}
                        {sub.status !== "graded" && (
                          <div className="flex items-center gap-2 pt-1 border-t border-border">
                            <Input value={feedbackMarks} onChange={e => setFeedbackMarks(e.target.value)} placeholder="Marks" type="number" className="w-20 h-7 text-xs" />
                            <Input value={feedbackText} onChange={e => setFeedbackText(e.target.value)} placeholder="Feedback..." className="flex-1 h-7 text-xs" />
                            <Button size="sm" className="h-7 text-xs" onClick={() => gradeSubmission(sub.id)} disabled={savingFeedback}>
                              {savingFeedback ? "..." : "Grade"}
                            </Button>
                          </div>
                        )}
                      </div>
                    )))}
                  </div>
                )}

                {/* Create assignment form */}
                {!viewingSubmissions && (
                  <>
                    <div className="rounded-xl border border-border p-4 space-y-3">
                      <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <Plus className="h-4 w-4" /> Create Assignment
                      </h3>
                      <Input value={asnTitle} onChange={e => setAsnTitle(e.target.value)} placeholder="Assignment title" />
                      <Textarea value={asnDesc} onChange={e => setAsnDesc(e.target.value)} placeholder="Description" rows={2} />
                      <Textarea value={asnInstructions} onChange={e => setAsnInstructions(e.target.value)} placeholder="Instructions for students" rows={2} />
                      <select value={asnModuleId} onChange={e => setAsnModuleId(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
                        <option value="">Course-level</option>
                        {modules.map(m => <option key={m.id} value={m.id}>Lesson {m.position + 1}: {m.title}</option>)}
                      </select>
                      <div className="flex gap-3">
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground">Total Marks</label>
                          <Input value={asnTotalMarks} onChange={e => setAsnTotalMarks(e.target.value)} type="number" className="mt-1" />
                        </div>
                        <div className="flex-1">
                          <label className="text-xs text-muted-foreground">Deadline (optional)</label>
                          <Input type="datetime-local" value={asnEndTime} onChange={e => setAsnEndTime(e.target.value)} className="mt-1" />
                        </div>
                      </div>
                      <Button onClick={addAssignment} disabled={savingAsn} size="sm" className="gap-1.5">
                        {savingAsn ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                        {savingAsn ? "Creating..." : "Create Assignment"}
                      </Button>
                    </div>

                    {/* Existing assignments */}
                    {assignments.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">No assignments created yet</p>
                    ) : (
                      <div className="space-y-1.5">
                        {assignments.map(a => (
                          <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">{a.title}</p>
                              <p className="text-[10px] text-muted-foreground">
                                {getModuleName(a.module_id)} • {a.total_marks} marks
                                {a.end_time && ` • Due: ${new Date(a.end_time).toLocaleDateString()}`}
                              </p>
                            </div>
                            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => viewSubmissions(a.id)}>
                              Submissions
                            </Button>
                            <button onClick={() => deleteAssignment(a.id)} className="p-1 hover:bg-destructive/10 rounded shrink-0">
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </button>
                          </div>
                        )))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* QUIZZES TAB */}
            {activeTab === "quizzes" && enableQuizzes && (
              <div className="space-y-4">
                <div className="rounded-xl border border-border p-4 space-y-3">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Plus className="h-4 w-4" /> Create Quiz
                  </h3>
                  <Input value={qzTitle} onChange={e => setQzTitle(e.target.value)} placeholder="Quiz title" />
                  <Textarea value={qzDesc} onChange={e => setQzDesc(e.target.value)} placeholder="Description (optional)" rows={2} />
                  <select value={qzModuleId} onChange={e => setQzModuleId(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground">
                    <option value="">Course-level</option>
                    {modules.map(m => <option key={m.id} value={m.id}>Lesson {m.position + 1}: {m.title}</option>)}
                  </select>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-xs text-muted-foreground">Pass Mark (%)</label>
                      <Input value={qzPassMark} onChange={e => setQzPassMark(e.target.value)} type="number" className="mt-1" />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-muted-foreground">Time Limit (minutes, optional)</label>
                      <Input value={qzTimeLimit} onChange={e => setQzTimeLimit(e.target.value)} type="number" placeholder="No limit" className="mt-1" />
                    </div>
                  </div>

                  {/* Questions */}
                  <div className="space-y-3 border-t border-border pt-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase">Questions ({qzQuestions.length})</h4>
                      <button onClick={addQuizQuestion} className="text-xs text-primary hover:underline flex items-center gap-1">
                        <Plus className="h-3 w-3" /> Add Question
                      </button>
                    </div>
                    {qzQuestions.map((q, qIdx) => (
                      <div key={qIdx} className="rounded-lg border border-border p-3 space-y-2 bg-secondary/20">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground">Q{qIdx + 1}</span>
                          <Input value={q.question_text} onChange={e => updateQuestion(qIdx, "question_text", e.target.value)}
                            placeholder="Question text" className="flex-1 text-sm" />
                          {qzQuestions.length > 1 && (
                            <button onClick={() => removeQuestion(qIdx)} className="p-1 hover:bg-destructive/10 rounded">
                              <X className="h-3.5 w-3.5 text-destructive" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} className="flex items-center gap-1.5">
                              <button
                                onClick={() => updateQuestion(qIdx, "correct_answer", opt)}
                                className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                  q.correct_answer === opt && opt ? "border-emerald-500 bg-emerald-500" : "border-border"
                                }`}>
                                {q.correct_answer === opt && opt && <CheckCircle className="h-3 w-3 text-white" />}
                              </button>
                              <Input value={opt} onChange={e => updateOption(qIdx, oIdx, e.target.value)}
                                placeholder={`Option ${String.fromCharCode(65 + oIdx)}`} className="text-xs h-8" />
                            </div>
                          )))}
                        </div>
                        {!q.correct_answer && q.options.some(o => o.trim()) && (
                          <p className="text-[10px] text-amber-500 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" /> Click the circle to select correct answer
                          </p>
                        )}
                      </div>
                    )))}
                  </div>

                  <Button onClick={createQuiz} disabled={savingQz} size="sm" className="gap-1.5 w-full">
                    {savingQz ? <Loader2 className="h-3 w-3 animate-spin" /> : <Brain className="h-3 w-3" />}
                    {savingQz ? "Creating..." : `Create Quiz (${qzQuestions.filter(q => q.question_text.trim()).length} questions)`}
                  </Button>
                </div>

                {/* Existing quizzes */}
                {quizzes.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-6">No quizzes created yet</p>
                ) : (
                  <div className="space-y-1.5">
                    {quizzes.map(q => (
                      <div key={q.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                        <Brain className="h-4 w-4 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{q.title}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {getModuleName((q as any).module_id)} • Pass: {q.pass_mark}%
                            {q.time_limit_minutes && ` • ${q.time_limit_minutes} min`}
                          </p>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${q.is_active ? "bg-emerald-500/10 text-emerald-500" : "bg-secondary text-muted-foreground"}`}>
                          {q.is_active ? "Active" : "Inactive"}
                        </span>
                        <button onClick={() => deleteQuiz(q.id)} className="p-1 hover:bg-destructive/10 rounded shrink-0">
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </button>
                      </div>
                    )))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CourseManageModal;
