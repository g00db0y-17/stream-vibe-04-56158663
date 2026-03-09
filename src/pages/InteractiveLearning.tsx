import { useState, useEffect, useRef } from "react";
import {
  GraduationCap, ArrowLeft, Trophy, BookOpen, Award, ChevronRight, CheckCircle,
  Play, X, Plus, Upload, Trash2, Image, DollarSign, Edit, Users, Download,
  Smartphone, Wallet, CreditCard, CircleDollarSign, Check, Copy, Clock, Hash, MessageCircle, Send,
  Video, Link as LinkIcon, Calendar, ExternalLink, Facebook, RefreshCw, AlertCircle, Settings
} from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import CourseManageModal from "@/components/CourseManageModal";

const COURSE_PAYMENT_METHODS = [
  { id: "bkash", name: "bKash", label: "Number" },
  { id: "nagad", name: "Nagad", label: "Number" },
  { id: "paypal", name: "PayPal", label: "Email" },
  { id: "binance", name: "Binance", label: "ID" },
  { id: "stripe", name: "Stripe", label: "Card" },
];

const DEFAULT_PLATFORM_INFO: Record<string, string> = {
  bkash: "01XXXXXXXXX",
  nagad: "01XXXXXXXXX",
  paypal: "payment@streamvault.com",
  binance: "streamvault_pay",
};

interface Course {
  id: string;
  user_id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  price: number;
  is_free: boolean;
  status: string;
  category: string;
  created_at: string;
  facebook_group_url: string | null;
  creator_name?: string;
  creator_avatar?: string;
  module_count?: number;
  enrollment_count?: number;
}

interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  description: string;
  position: number;
  video_url: string | null;
  duration: string | null;
}

interface Enrollment {
  id: string;
  course_id: string;
  user_id: string;
  is_completed: boolean;
  completed_at: string | null;
}

interface LiveSession {
  id: string;
  course_id: string;
  title: string;
  session_time: string;
  meeting_link: string;
}

interface CertificateRecord {
  id: string;
  certificate_code: string;
  user_name: string;
  course_title: string;
  instructor_name: string;
  instructor_signature: string | null;
  issued_at: string;
}

const InteractiveLearning = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>([]);
  const [showCertificate, setShowCertificate] = useState<Course | null>(null);
  const [certificateData, setCertificateData] = useState<CertificateRecord | null>(null);
  const [loadingCertificate, setLoadingCertificate] = useState(false);
  const [instructorSignatureText, setInstructorSignatureText] = useState("");
  const [savingSignature, setSavingSignature] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyResult, setVerifyResult] = useState<{ valid: boolean; user_name?: string; course_title?: string; instructor_name?: string; issued_at?: string; certificate_code?: string } | null>(null);
  const [tab, setTab] = useState<"browse" | "my-courses">("browse");
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [activeModuleVideo, setActiveModuleVideo] = useState<CourseModule | null>(null);
  const [activeVideoSignedUrl, setActiveVideoSignedUrl] = useState<string | null>(null);
  const [loadingSignedUrl, setLoadingSignedUrl] = useState(false);
  const [userDisplayName, setUserDisplayName] = useState<string>("");
  const [refundRequesting, setRefundRequesting] = useState(false);
  const [myRefundRequests, setMyRefundRequests] = useState<any[]>([]);
  const certRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Course messaging state
  const [showCourseChat, setShowCourseChat] = useState(false);
  const [courseMessages, setCourseMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Create/Edit form state
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("General");
  const [formIsFree, setFormIsFree] = useState(true);
  const [formPrice, setFormPrice] = useState("0");
  const [formThumbnail, setFormThumbnail] = useState<File | null>(null);
  const [formThumbnailPreview, setFormThumbnailPreview] = useState<string | null>(null);
  const [formFacebookGroup, setFormFacebookGroup] = useState("");
  const [formModules, setFormModules] = useState<{ title: string; description: string; video_url: string; video_type: "link" | "upload"; video_file: File | null }[]>([
    { title: "", description: "", video_url: "", video_type: "link", video_file: null },
  ]);
  const [formEnableResources, setFormEnableResources] = useState(true);
  const [formEnableAssignments, setFormEnableAssignments] = useState(true);
  const [formEnableQuizzes, setFormEnableQuizzes] = useState(true);
  const [formEnableCountdown, setFormEnableCountdown] = useState(true);
  const [saving, setSaving] = useState(false);


  // Live session form
  const [showAddSession, setShowAddSession] = useState(false);
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionTime, setSessionTime] = useState("");
  const [sessionLink, setSessionLink] = useState("");
  const [savingSession, setSavingSession] = useState(false);

  // Course payment modal state
  const [showCoursePayment, setShowCoursePayment] = useState(false);
  const [paymentCourse, setPaymentCourse] = useState<Course | null>(null);
  const [coursePayMethod, setCoursePayMethod] = useState<string | null>(null);
  const [coursePayStep, setCoursePayStep] = useState<"select" | "details" | "confirm">("select");
  const [courseTxId, setCourseTxId] = useState("");
  const [courseScreenshot, setCourseScreenshot] = useState<File | null>(null);
  const [courseScreenshotPreview, setCourseScreenshotPreview] = useState<string | null>(null);
  const [coursePayProcessing, setCoursePayProcessing] = useState(false);
  const [platformInfo, setPlatformInfo] = useState<Record<string, string>>(DEFAULT_PLATFORM_INFO);
  const [manageCourse, setManageCourse] = useState<Course | null>(null);

  useEffect(() => {
    fetchCourses();
    if (user) {
      fetchEnrollments();
      fetchUserProfile();
      fetchInstructorSignature();
      fetchMyRefundRequests();
    }
    const loadSettings = async () => {
      const { data: settings } = await supabase
        .from("platform_settings")
        .select("key, value")
        .in("key", ["payment_bkash", "payment_nagad", "payment_paypal", "payment_binance"]);
      if (settings && settings.length > 0) {
        const info: Record<string, string> = { ...DEFAULT_PLATFORM_INFO };
        settings.forEach((s: any) => { info[s.key.replace("payment_", "")] = s.value; });
        setPlatformInfo(info);
      }
    };
    loadSettings();
  }, [user]);

  const fetchUserProfile = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("display_name").eq("user_id", user.id).single();
    if (data) setUserDisplayName(data.display_name || user.email || "Student");
  };

  const fetchInstructorSignature = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("instructor_signatures")
      .select("signature_text")
      .eq("user_id", user.id)
      .maybeSingle();
    setInstructorSignatureText(data?.signature_text || "");
  };

  const openCertificateModal = async (course: Course) => {
    if (!user) return;
    setShowCertificate(course);
    setLoadingCertificate(true);
    setCertificateData(null);

    const { data, error } = await supabase.rpc("ensure_course_certificate", { _course_id: course.id });
    if (error || !data) {
      toast.error("Certificate load failed");
      setLoadingCertificate(false);
      return;
    }

    setCertificateData(data as unknown as CertificateRecord);
    setLoadingCertificate(false);
  };

  const saveInstructorSignature = async () => {
    if (!user) return;
    setSavingSignature(true);
    const { error } = await supabase.from("instructor_signatures").upsert({
      user_id: user.id,
      signature_text: instructorSignatureText,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });

    if (error) toast.error("Signature save failed");
    else toast.success("Signature updated for all your certificates");
    setSavingSignature(false);
  };

  const verifyCertificateByCode = async () => {
    if (!verifyCode.trim()) {
      toast.error("Enter certificate code");
      return;
    }
    const { data, error } = await supabase.rpc("verify_certificate", { _certificate_code: verifyCode.trim().toUpperCase() });
    if (error || !data || data.length === 0) {
      setVerifyResult({ valid: false });
      return;
    }
    setVerifyResult(data[0]);
  };

  const fetchMyRefundRequests = async () => {
    if (!user) return;
    const { data } = await supabase.from("course_refund_requests").select("*").eq("user_id", user.id);
    setMyRefundRequests(data || []);
  };

  const fetchCourses = async () => {
    setLoading(true);
    const { data: coursesData } = await supabase
      .from("courses")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (coursesData && coursesData.length > 0) {
      const userIds = [...new Set(coursesData.map((c: any) => c.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", userIds);

      const profileMap: Record<string, any> = {};
      profiles?.forEach((p: any) => { profileMap[p.user_id] = p; });

      const courseIds = coursesData.map((c: any) => c.id);
      const { data: modulesData } = await supabase
        .from("course_modules")
        .select("course_id")
        .in("course_id", courseIds);

      const moduleCountMap: Record<string, number> = {};
      modulesData?.forEach((m: any) => {
        moduleCountMap[m.course_id] = (moduleCountMap[m.course_id] || 0) + 1;
      });

      setCourses(
        coursesData.map((c: any) => ({
          ...c,
          creator_name: profileMap[c.user_id]?.display_name || "Unknown",
          creator_avatar: profileMap[c.user_id]?.avatar_url,
          module_count: moduleCountMap[c.id] || 0,
        }))
      );
    } else {
      setCourses([]);
    }
    setLoading(false);
  };

  const fetchEnrollments = async () => {
    if (!user) return;
    const { data } = await supabase.from("course_enrollments").select("*").eq("user_id", user.id);
    setEnrollments(data || []);
  };

  const fetchModulesAndCompletions = async (course: Course) => {
    const { data: mods } = await supabase
      .from("course_modules")
      .select("*")
      .eq("course_id", course.id)
      .order("position");
    setModules(mods || []);

    // Fetch live sessions
    const { data: sessions } = await supabase
      .from("course_live_sessions")
      .select("*")
      .eq("course_id", course.id)
      .order("session_time");
    setLiveSessions(sessions || []);

    if (user) {
      const enrollment = enrollments.find((e) => e.course_id === course.id);
      if (enrollment) {
        const { data: completions } = await supabase
          .from("module_completions")
          .select("module_id")
          .eq("enrollment_id", enrollment.id);
        setCompletedModuleIds(completions?.map((c: any) => c.module_id) || []);
      } else {
        setCompletedModuleIds([]);
      }
    }
  };

  const openCourse = async (course: Course) => {
    setActiveCourse(course);
    setActiveModuleVideo(null);
    await fetchModulesAndCompletions(course);
  };

  const handleEnroll = async (course: Course) => {
    if (!user) { toast.error("Please login first!"); return; }
    if (!course.is_free && course.price > 0) {
      setPaymentCourse(course);
      setCoursePayMethod(null);
      setCoursePayStep("select");
      setCourseTxId("");
      setCourseScreenshot(null);
      setCourseScreenshotPreview(null);
      setShowCoursePayment(true);
      return;
    }
    const { error } = await supabase.from("course_enrollments").insert({ course_id: course.id, user_id: user.id });
    if (error) {
      if (error.code === "23505") toast.info("Already enrolled!");
      else toast.error("Enrollment failed");
      return;
    }
    toast.success("Enrolled successfully! 🎉");
    await fetchEnrollments();
  };

  const handleRefundRequest = async () => {
    if (!user || !activeCourse) return;
    const enrollment = enrollments.find((e) => e.course_id === activeCourse.id);
    if (!enrollment) return;

    const existingRefund = myRefundRequests.find((r) => r.enrollment_id === enrollment.id && r.status === "pending");
    if (existingRefund) { toast.info("You already have a pending refund request."); return; }

    setRefundRequesting(true);
    const reason = prompt("Why do you want a refund? (Please explain briefly)");
    if (!reason || !reason.trim()) { setRefundRequesting(false); return; }

    const { error } = await supabase.from("course_refund_requests").insert({
      enrollment_id: enrollment.id,
      user_id: user.id,
      reason: reason.trim(),
    });

    if (error) {
      toast.error("Failed to submit refund request");
    } else {
      toast.success("Refund request submitted! Admin will review it.");
      await fetchMyRefundRequests();
    }
    setRefundRequesting(false);
  };

  const handleCourseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Max 5MB"); return; }
    setCourseScreenshot(file);
    const reader = new FileReader();
    reader.onload = () => setCourseScreenshotPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCoursePaymentSubmit = async () => {
    if (!user || !paymentCourse || !coursePayMethod || !courseTxId.trim()) return;
    if (coursePayMethod !== "stripe" && !courseScreenshot) {
      toast.error("Please upload payment screenshot"); return;
    }
    setCoursePayProcessing(true);
    try {
      let screenshotUrl = "";
      if (courseScreenshot) {
        const ext = courseScreenshot.name.split(".").pop();
        const fileName = `${user.id}/course_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("verification-docs").upload(fileName, courseScreenshot);
        if (upErr) { toast.error("Upload failed"); setCoursePayProcessing(false); return; }
        const { data: urlData } = supabase.storage.from("verification-docs").getPublicUrl(fileName);
        screenshotUrl = urlData.publicUrl;
      }
      await supabase.from("payments").insert({
        user_id: user.id,
        amount: paymentCourse.price,
        method: coursePayMethod,
        status: "pending",
        reference_number: courseTxId.trim(),
        note: `Course Purchase - ${paymentCourse.title} | CourseID: ${paymentCourse.id} | CreatorID: ${paymentCourse.user_id} | Screenshot: ${screenshotUrl}`,
      });
      toast.success("Payment submitted! You'll be enrolled after admin verifies your payment.");
      setShowCoursePayment(false);
    } catch {
      toast.error("Failed to submit payment");
    } finally {
      setCoursePayProcessing(false);
    }
  };

  const toggleModuleComplete = async (moduleId: string) => {
    if (!user || !activeCourse) return;
    const enrollment = enrollments.find((e) => e.course_id === activeCourse.id);
    if (!enrollment) { toast.error("Please enroll first!"); return; }

    const isCompleted = completedModuleIds.includes(moduleId);
    if (isCompleted) {
      await supabase.from("module_completions").delete().eq("enrollment_id", enrollment.id).eq("module_id", moduleId);
      setCompletedModuleIds((prev) => prev.filter((id) => id !== moduleId));
    } else {
      await supabase.from("module_completions").insert({ enrollment_id: enrollment.id, module_id: moduleId });
      const newCompleted = [...completedModuleIds, moduleId];
      setCompletedModuleIds(newCompleted);
      if (newCompleted.length === modules.length && modules.length > 0) {
        await supabase.from("course_enrollments").update({ is_completed: true, completed_at: new Date().toISOString() }).eq("id", enrollment.id);
        await supabase.rpc("ensure_course_certificate", { _course_id: activeCourse.id });
        setEnrollments((prev) => prev.map((e) => (e.id === enrollment.id ? { ...e, is_completed: true, completed_at: new Date().toISOString() } : e)));
        toast.success("🎉 Course completed! Certificate earned!");
      }
    }
  };

  // Create / Edit course
  const resetForm = () => {
    setFormTitle(""); setFormDesc(""); setFormCategory("General"); setFormIsFree(true);
    setFormPrice("0"); setFormThumbnail(null); setFormThumbnailPreview(null);
    setFormFacebookGroup("");
    setFormEnableResources(true); setFormEnableAssignments(true);
    setFormEnableQuizzes(true); setFormEnableCountdown(true);
    setFormModules([{ title: "", description: "", video_url: "", video_type: "link", video_file: null }]);
    setEditingCourse(null);
  };

  const openCreateModal = () => { resetForm(); setShowCreateModal(true); };

  const openEditModal = async (course: Course) => {
    setEditingCourse(course);
    setFormTitle(course.title);
    setFormDesc(course.description);
    setFormCategory(course.category);
    setFormIsFree(course.is_free);
    setFormPrice(String(course.price));
    setFormThumbnailPreview(course.thumbnail_url);
    setFormFacebookGroup(course.facebook_group_url || "");
    setFormEnableResources((course as any).enable_resources !== false);
    setFormEnableAssignments((course as any).enable_assignments !== false);
    setFormEnableQuizzes((course as any).enable_quizzes !== false);
    setFormEnableCountdown((course as any).enable_countdown !== false);

    const { data: mods } = await supabase.from("course_modules").select("*").eq("course_id", course.id).order("position");
    setFormModules(
      mods && mods.length > 0
        ? mods.map((m: any) => ({ title: m.title, description: m.description || "", video_url: m.video_url || "", video_type: (m.video_url && m.video_url.startsWith("storage://")) ? "upload" as const : "link" as const, video_file: null }))
        : [{ title: "", description: "", video_url: "", video_type: "link" as const, video_file: null }]
    );
    setShowCreateModal(true);
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) { setFormThumbnail(file); setFormThumbnailPreview(URL.createObjectURL(file)); }
  };

  const addModule = () => setFormModules((prev) => [...prev, { title: "", description: "", video_url: "", video_type: "link", video_file: null }]);
  const removeModule = (idx: number) => setFormModules((prev) => prev.filter((_, i) => i !== idx));
  const updateModule = (idx: number, field: "title" | "description" | "video_url", value: string) => {
    setFormModules((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };
  const updateModuleType = (idx: number, type: "link" | "upload") => {
    setFormModules((prev) => prev.map((m, i) => (i === idx ? { ...m, video_type: type, video_url: "", video_file: null } : m)));
  };
  const updateModuleFile = (idx: number, file: File | null) => {
    setFormModules((prev) => prev.map((m, i) => (i === idx ? { ...m, video_file: file } : m)));
  };

  const handleSaveCourse = async () => {
    if (!user) return;
    if (!formTitle.trim()) { toast.error("Course title required!"); return; }
    const validModules = formModules.filter((m) => m.title.trim());
    if (validModules.length === 0) { toast.error("Add at least 1 module!"); return; }

    setSaving(true);
    let thumbnailUrl = editingCourse?.thumbnail_url || null;
    if (formThumbnail) {
      const ext = formThumbnail.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from("course-thumbnails").upload(path, formThumbnail);
      if (!uploadErr) {
        const { data: urlData } = supabase.storage.from("course-thumbnails").getPublicUrl(path);
        thumbnailUrl = urlData.publicUrl;
      }
    }

    // Upload video files for modules that have them
    const processedModules = await Promise.all(validModules.map(async (m, i) => {
      let videoUrl = m.video_url || null;
      if (m.video_type === "upload" && m.video_file) {
        const ext = m.video_file.name.split(".").pop();
        const filePath = `${user.id}/${Date.now()}-${i}.${ext}`;
        const { error: vErr } = await supabase.storage.from("course-files").upload(filePath, m.video_file);
        if (!vErr) {
          videoUrl = `storage://${filePath}`;
        } else {
          toast.error(`Failed to upload video for module ${i + 1}`);
        }
      }
      return { title: m.title, description: m.description, position: i, video_url: videoUrl };
    }));

    if (editingCourse) {
      await supabase.from("courses").update({
        title: formTitle, description: formDesc, category: formCategory,
        is_free: formIsFree, price: formIsFree ? 0 : Number(formPrice),
        thumbnail_url: thumbnailUrl, facebook_group_url: formFacebookGroup || null,
        enable_resources: formEnableResources, enable_assignments: formEnableAssignments,
        enable_quizzes: formEnableQuizzes, enable_countdown: formEnableCountdown,
      } as any).eq("id", editingCourse.id);

      await supabase.from("course_modules").delete().eq("course_id", editingCourse.id);
      const moduleInserts = processedModules.map((m) => ({ course_id: editingCourse.id, ...m }));
      await supabase.from("course_modules").insert(moduleInserts);
      toast.success("Course updated!");
    } else {
      const { data: newCourse, error } = await supabase.from("courses").insert({
        user_id: user.id, title: formTitle, description: formDesc, category: formCategory,
        is_free: formIsFree, price: formIsFree ? 0 : Number(formPrice),
        thumbnail_url: thumbnailUrl, facebook_group_url: formFacebookGroup || null,
        enable_resources: formEnableResources, enable_assignments: formEnableAssignments,
        enable_quizzes: formEnableQuizzes, enable_countdown: formEnableCountdown,
      } as any).select().single();
      if (error || !newCourse) { toast.error("Failed to create course"); setSaving(false); return; }

      const moduleInserts = processedModules.map((m) => ({ course_id: newCourse.id, ...m }));
      await supabase.from("course_modules").insert(moduleInserts);
      toast.success("Course created! 🎉");
    }

    setSaving(false);
    setShowCreateModal(false);
    resetForm();
    fetchCourses();
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm("Delete this course?")) return;
    await supabase.from("courses").delete().eq("id", courseId);
    toast.success("Course deleted");
    fetchCourses();
    if (activeCourse?.id === courseId) setActiveCourse(null);
  };

  // Live session management
  const handleAddLiveSession = async () => {
    if (!user || !activeCourse) return;
    if (!sessionTitle.trim() || !sessionTime || !sessionLink.trim()) {
      toast.error("Fill all session fields!"); return;
    }
    setSavingSession(true);
    const { error } = await supabase.from("course_live_sessions").insert({
      course_id: activeCourse.id, title: sessionTitle.trim(),
      session_time: sessionTime, meeting_link: sessionLink.trim(),
    });
    if (error) toast.error("Failed to add session");
    else {
      toast.success("Live session added!");
      setSessionTitle(""); setSessionTime(""); setSessionLink("");
      setShowAddSession(false);
      const { data: sessions } = await supabase.from("course_live_sessions").select("*").eq("course_id", activeCourse.id).order("session_time");
      setLiveSessions(sessions || []);
    }
    setSavingSession(false);
  };

  const handleDeleteSession = async (sessionId: string) => {
    await supabase.from("course_live_sessions").delete().eq("id", sessionId);
    setLiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
    toast.success("Session removed");
  };

  // Course messaging functions
  const fetchCourseMessages = async (courseId: string, creatorId: string) => {
    if (!user) return;
    setLoadingMessages(true);
    const { data } = await supabase
      .from("course_messages")
      .select("*")
      .eq("course_id", courseId)
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: true });
    setCourseMessages(data || []);
    setLoadingMessages(false);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  const handleSendMessage = async () => {
    if (!user || !activeCourse || !newMessage.trim()) return;
    setSendingMessage(true);
    const isCreator = activeCourse.user_id === user.id;
    // If student: send to creator. If creator: we need to know who they're replying to (last message sender)
    let receiverId = activeCourse.user_id;
    if (isCreator && courseMessages.length > 0) {
      const lastStudentMsg = [...courseMessages].reverse().find(m => m.sender_id !== user.id);
      receiverId = lastStudentMsg?.sender_id || "";
    }
    if (!receiverId) { setSendingMessage(false); return; }

    const { error } = await supabase.from("course_messages").insert({
      course_id: activeCourse.id,
      sender_id: user.id,
      receiver_id: receiverId,
      message: newMessage.trim(),
    });
    if (error) {
      toast.error("Failed to send message");
    } else {
      setNewMessage("");
      await fetchCourseMessages(activeCourse.id, activeCourse.user_id);
    }
    setSendingMessage(false);
  };

  const openCourseChat = async () => {
    if (!activeCourse || !user) return;
    setShowCourseChat(true);
    await fetchCourseMessages(activeCourse.id, activeCourse.user_id);
  };

  // Realtime subscription for course messages
  useEffect(() => {
    if (!showCourseChat || !activeCourse || !user) return;
    const channel = supabase
      .channel(`course-messages-${activeCourse.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "course_messages",
        filter: `course_id=eq.${activeCourse.id}`,
      }, () => {
        fetchCourseMessages(activeCourse.id, activeCourse.user_id);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [showCourseChat, activeCourse?.id, user?.id]);

  // Certificate download
  const downloadCertificate = () => {
    if (!certRef.current || !certificateData) return;
    const printWindow = window.open("", "_blank");
    if (printWindow && certRef.current) {
      printWindow.document.write(`
        <html><head><title>Certificate</title>
        <style>
          body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f8f9fa; font-family: 'Georgia', serif; }
          .cert { width: 800px; padding: 60px; background: white; border: 3px solid #d4af37; position: relative; text-align: center; }
          .cert::before { content: ''; position: absolute; inset: 8px; border: 1px solid #d4af37; pointer-events: none; }
          .cert h1 { color: #d4af37; font-size: 42px; margin: 0; letter-spacing: 6px; }
          .cert h2 { color: #333; font-size: 24px; margin: 20px 0 5px; font-weight: normal; }
          .cert .name { font-size: 36px; color: #1a1a1a; margin: 15px 0; font-style: italic; border-bottom: 2px solid #d4af37; display: inline-block; padding: 0 30px 5px; }
          .cert .course-name { font-size: 22px; color: #555; margin: 10px 0; }
          .cert .date { color: #888; margin-top: 30px; font-size: 14px; }
          .cert .badge { font-size: 60px; margin: 20px 0; }
          @media print { body { background: white; } }
        </style></head><body>
        <div class="cert">
          <div class="badge">🏆</div>
          <h1>CERTIFICATE</h1>
          <h2>of Completion</h2>
          <p style="margin-top:30px;color:#666;">This is to certify that</p>
          <div class="name">${certificateData.user_name || userDisplayName || "Student"}</div>
          <p style="color:#666;">has successfully completed the course</p>
          <div class="course-name"><strong>${certificateData.course_title || showCertificate?.title || ""}</strong></div>
          <div class="date">Issued on ${new Date(certificateData.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
          <div style="margin-top:40px;display:flex;justify-content:space-around;">
            <div><div style="border-top:1px solid #999;width:180px;margin:0 auto;"></div><p style="color:#888;font-size:12px;margin-top:5px;">${certificateData.instructor_signature || certificateData.instructor_name}</p></div>
            <div><div style="border-top:1px solid #999;width:180px;margin:0 auto;"></div><p style="color:#888;font-size:12px;margin-top:5px;">${certificateData.certificate_code}</p></div>
          </div>
        </div></body></html>
      `);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
    }
  };

  const myCourses = courses.filter((c) => c.user_id === user?.id);
  const enrolledCourseIds = enrollments.map((e) => e.course_id);
  const myEnrolledCourses = courses.filter((c) => enrolledCourseIds.includes(c.id));
  const completedEnrollments = enrollments.filter((e) => e.is_completed);
  const completedCourses = courses.filter((c) => completedEnrollments.some((e) => e.course_id === c.id));

  const getRefundStatus = (courseId: string) => {
    const enrollment = enrollments.find((e) => e.course_id === courseId);
    if (!enrollment) return null;
    return myRefundRequests.find((r) => r.enrollment_id === enrollment.id);
  };

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-3 sm:px-4 py-4 sm:py-6 overflow-x-hidden">
        {/* Header */}
        <div className="mb-6 space-y-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="rounded-full p-2 hover:bg-secondary shrink-0">
              <ArrowLeft className="h-5 w-5 text-muted-foreground" />
            </Link>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-bold text-foreground">
                <GraduationCap className="h-6 w-6 sm:h-7 sm:w-7 text-primary shrink-0" /> Interactive Learning
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">Create, learn, and earn certificates</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/my-learning" className="text-sm text-primary hover:underline font-medium whitespace-nowrap">My Learning →</Link>
            <Link to="/verify-certificate" className="text-sm text-muted-foreground hover:text-foreground whitespace-nowrap">Verify Certificate</Link>
            {user && (
              <Button onClick={openCreateModal} size="sm" className="gap-1.5 ml-auto">
                <Plus className="h-4 w-4" /> Create Course
              </Button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="group rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-primary/10 hover:border-primary/40">
            <div className="mx-auto h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
              <BookOpen className="h-6 w-6 text-primary" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{myEnrolledCourses.length}</p>
            <p className="text-xs text-muted-foreground">Enrolled</p>
          </div>
          <div className="group rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent p-4 text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-amber-500/10 hover:border-amber-500/40">
            <div className="mx-auto h-12 w-12 rounded-xl bg-amber-500/20 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
              <Trophy className="h-6 w-6 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{completedCourses.length}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </div>
          <div className="group rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-4 text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-emerald-500/10 hover:border-emerald-500/40">
            <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500/20 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
              <Award className="h-6 w-6 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{completedCourses.length}</p>
            <p className="text-xs text-muted-foreground">Certificates</p>
          </div>
          <div className="group rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent p-4 text-center transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-violet-500/10 hover:border-violet-500/40">
            <div className="mx-auto h-12 w-12 rounded-xl bg-violet-500/20 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
              <Users className="h-6 w-6 text-violet-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{myCourses.length}</p>
            <p className="text-xs text-muted-foreground">My Courses</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 flex gap-1 p-1 rounded-xl bg-secondary/50 w-fit overflow-x-auto">
          <button 
            onClick={() => setTab("browse")} 
            className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 whitespace-nowrap ${
              tab === "browse" 
                ? "bg-primary text-primary-foreground shadow-md" 
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            Browse Courses
          </button>
          <button 
            onClick={() => setTab("my-courses")} 
            className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 whitespace-nowrap ${
              tab === "my-courses" 
                ? "bg-primary text-primary-foreground shadow-md" 
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            My Courses
          </button>
        </div>

        {/* Active Course Detail */}
        {activeCourse && (
          <div className="mt-6 rounded-2xl border border-border bg-card overflow-hidden shadow-lg">
            {/* Video Player */}
            {activeModuleVideo?.video_url && (
              <div className="bg-black">
                <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {activeModuleVideo.video_url.startsWith("storage://") ? (
                      loadingSignedUrl ? (
                        <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
                          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
                          <span className="text-sm">Loading secure video...</span>
                        </div>
                      ) : activeVideoSignedUrl ? (
                        <video
                          src={activeVideoSignedUrl}
                          className="w-full h-full object-contain"
                          controls
                          controlsList="nodownload"
                          onContextMenu={(e) => e.preventDefault()}
                          autoPlay
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-2 text-destructive">
                          <AlertCircle className="h-8 w-8" />
                          <span className="text-sm">Access denied or failed to load video</span>
                        </div>
                      )
                    ) : (
                      <iframe
                        src={activeModuleVideo.video_url.includes("youtube.com") || activeModuleVideo.video_url.includes("youtu.be")
                          ? activeModuleVideo.video_url.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")
                          : activeModuleVideo.video_url}
                        className="w-full h-full"
                        allowFullScreen
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      />
                    )}
                  </div>
                </div>
                <div className="px-4 py-3 flex items-center justify-between bg-gradient-to-t from-background to-background/90 border-t border-border/50">
                  <p className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Play className="h-4 w-4 text-primary" fill="currentColor" /> {activeModuleVideo.title}
                  </p>
                  <button onClick={() => { setActiveModuleVideo(null); setActiveVideoSignedUrl(null); }} className="text-xs text-muted-foreground hover:text-primary transition-colors">Close Player</button>
                </div>
              </div>
            )}

            {!activeModuleVideo?.video_url && activeCourse.thumbnail_url && (
              <img src={activeCourse.thumbnail_url} alt={activeCourse.title} className="w-full h-48 object-cover" />
            )}
            <div className="p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-foreground break-words">{activeCourse.title}</h2>
                  <p className="text-sm text-muted-foreground mt-1">{activeCourse.description}</p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">by {activeCourse.creator_name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${activeCourse.is_free ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}>
                      {activeCourse.is_free ? "Free" : `$${activeCourse.price}`}
                    </span>
                    <span className="text-xs text-muted-foreground">{modules.length} modules</span>
                  </div>
                  {/* Facebook Group Link */}
                  {activeCourse.facebook_group_url && (
                    <a href={activeCourse.facebook_group_url} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-2 text-xs text-blue-500 hover:underline">
                      <Facebook className="h-3.5 w-3.5" /> Join Facebook Group <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <button onClick={() => { setActiveCourse(null); setActiveModuleVideo(null); }} className="rounded-full p-2 hover:bg-secondary">
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              {/* Enroll button */}
              {user && !enrolledCourseIds.includes(activeCourse.id) && activeCourse.user_id !== user.id && (
                <Button onClick={() => handleEnroll(activeCourse)} className="mt-4 w-full">
                  {activeCourse.is_free ? "Enroll for Free" : `Enroll - $${activeCourse.price}`}
                </Button>
              )}

              {/* Refund button for enrolled (non-completed) users */}
              {user && enrolledCourseIds.includes(activeCourse.id) && activeCourse.user_id !== user.id && !enrollments.find((e) => e.course_id === activeCourse.id)?.is_completed && (() => {
                const refund = getRefundStatus(activeCourse.id);
                if (refund) {
                  return (
                    <div className={`mt-3 text-xs px-3 py-2 rounded-lg flex items-center gap-2 ${
                      refund.status === "pending" ? "bg-amber-500/10 text-amber-600" :
                      refund.status === "approved" ? "bg-emerald-500/10 text-emerald-600" :
                      "bg-destructive/10 text-destructive"
                    }`}>
                      <AlertCircle className="h-3.5 w-3.5" />
                      Refund {refund.status === "pending" ? "request pending..." : refund.status === "approved" ? "approved!" : "rejected"}
                    </div>
                  );
                }
                return (
                  <Button variant="outline" size="sm" onClick={handleRefundRequest} disabled={refundRequesting} className="mt-3 gap-1.5 text-destructive hover:text-destructive">
                    <RefreshCw className="h-3.5 w-3.5" /> Request Refund
                  </Button>
                );
              })()}

              {/* Progress bar */}
              {enrolledCourseIds.includes(activeCourse.id) && modules.length > 0 && (
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{completedModuleIds.length}/{modules.length} completed</span>
                    <span>{Math.round((completedModuleIds.length / modules.length) * 100)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(completedModuleIds.length / modules.length) * 100}%` }} />
                  </div>
                </div>
              )}

              {/* Module list */}
              <div className="mt-4 space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground mb-2">📚 Modules & Videos</h3>
                {modules.map((mod) => {
                  const isEnrolled = enrolledCourseIds.includes(activeCourse.id);
                  const isOwner = activeCourse.user_id === user?.id;
                  const canAccess = isEnrolled || isOwner;
                  const done = completedModuleIds.includes(mod.id);
                  return (
                    <div key={mod.id} className={`flex w-full items-center gap-3 rounded-lg p-3 transition-colors ${done ? "bg-primary/10" : canAccess ? "hover:bg-secondary" : "opacity-60"}`}>
                      <button onClick={() => canAccess && isEnrolled && toggleModuleComplete(mod.id)} disabled={!isEnrolled} className="shrink-0">
                        {done ? <CheckCircle className="h-5 w-5 text-primary" /> : <Play className="h-5 w-5 text-muted-foreground" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <span className={`text-sm ${done ? "text-primary font-medium" : "text-foreground"}`}>
                          Module {mod.position + 1}: {mod.title}
                        </span>
                        {mod.description && <p className="text-xs text-muted-foreground">{mod.description}</p>}
                        {mod.duration && <p className="text-[10px] text-muted-foreground">⏱ {mod.duration}</p>}
                      </div>
                      {mod.video_url && canAccess && (
                        <button onClick={async () => {
                          if (mod.video_url?.startsWith("storage://")) {
                            setActiveModuleVideo(mod);
                            setActiveVideoSignedUrl(null);
                            setLoadingSignedUrl(true);
                            try {
                              const { data: { session } } = await supabase.auth.getSession();
                              const res = await supabase.functions.invoke("course-video-url", {
                                body: { file_path: mod.video_url.replace("storage://", ""), course_id: activeCourse.id },
                              });
                              if (res.data?.url) setActiveVideoSignedUrl(res.data.url);
                              else toast.error("Failed to load video");
                            } catch { toast.error("Failed to load video"); }
                            setLoadingSignedUrl(false);
                          } else {
                            setActiveModuleVideo(mod);
                            setActiveVideoSignedUrl(null);
                          }
                        }}
                          className="shrink-0 flex items-center gap-1 text-xs text-primary hover:underline">
                          {mod.video_url.startsWith("storage://") && <span className="text-[10px]">🔒</span>}
                          <Video className="h-3.5 w-3.5" /> Watch
                        </button>
                      )}
                      {!mod.video_url && <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                    </div>
                  );
                })}
              </div>

              {/* Live Sessions Section */}
              {(liveSessions.length > 0 || activeCourse.user_id === user?.id) && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-primary" /> Live Sessions
                    </h3>
                    {activeCourse.user_id === user?.id && (
                      <button onClick={() => setShowAddSession(true)} className="text-xs text-primary hover:underline flex items-center gap-1">
                        <Plus className="h-3 w-3" /> Add Session
                      </button>
                    )}
                  </div>
                  {liveSessions.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-3">No live sessions scheduled yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {liveSessions.map((s) => {
                        const sessionDate = new Date(s.session_time);
                        const isUpcoming = sessionDate > new Date();
                        return (
                          <div key={s.id} className={`flex items-center gap-3 rounded-lg border p-3 ${isUpcoming ? "border-primary/30 bg-primary/5" : "border-border"}`}>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground">{s.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {sessionDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at {sessionDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                              </p>
                            </div>
                            {(enrolledCourseIds.includes(activeCourse.id) || activeCourse.user_id === user?.id) && isUpcoming && (
                              <a href={s.meeting_link} target="_blank" rel="noopener noreferrer"
                                className="shrink-0 flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
                                <ExternalLink className="h-3 w-3" /> Join
                              </a>
                            )}
                            {activeCourse.user_id === user?.id && (
                              <button onClick={() => handleDeleteSession(s.id)} className="shrink-0 p-1 hover:bg-destructive/10 rounded">
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Course Support Chat - only for enrolled students or course creator */}
              {user && (enrolledCourseIds.includes(activeCourse.id) || activeCourse.user_id === user.id) && (
                <div className="mt-6">
                  {!showCourseChat ? (
                    <Button variant="outline" onClick={openCourseChat} className="w-full gap-2">
                      <MessageCircle className="h-4 w-4" />
                      {activeCourse.user_id === user.id ? "Student Messages" : "Contact Instructor"}
                    </Button>
                  ) : (
                    <div className="rounded-xl border border-border overflow-hidden">
                      <div className="flex items-center justify-between bg-secondary/50 px-4 py-2.5">
                        <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                          <MessageCircle className="h-4 w-4 text-primary" />
                          {activeCourse.user_id === user.id ? "Student Messages" : `Chat with ${activeCourse.creator_name}`}
                        </h3>
                        <button onClick={() => setShowCourseChat(false)} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
                      </div>
                      <div className="h-64 overflow-y-auto p-3 space-y-2 bg-background">
                        {loadingMessages ? (
                          <p className="text-xs text-muted-foreground text-center py-8">Loading messages...</p>
                        ) : courseMessages.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-8">No messages yet. Start the conversation!</p>
                        ) : (
                          courseMessages.map((msg) => {
                            const isMine = msg.sender_id === user.id;
                            return (
                              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[75%] rounded-xl px-3 py-2 text-sm ${isMine ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>
                                  <p>{msg.message}</p>
                                  <p className={`text-[10px] mt-0.5 ${isMine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                                    {new Date(msg.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                        <div ref={messagesEndRef} />
                      </div>
                      <div className="flex items-center gap-2 p-3 border-t border-border">
                        <Input
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Type your message..."
                          className="flex-1 text-sm"
                          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                        />
                        <Button size="sm" onClick={handleSendMessage} disabled={sendingMessage || !newMessage.trim()}>
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Course completed */}
              {enrollments.find((e) => e.course_id === activeCourse.id)?.is_completed && (
                <div className="mt-4 rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
                  <Award className="mx-auto h-12 w-12 text-primary" />
                  <p className="mt-2 text-lg font-bold text-foreground">🎉 Course Completed!</p>
                  <p className="text-sm text-muted-foreground">You've earned a certificate!</p>
                  <Button onClick={() => activeCourse && openCertificateModal(activeCourse)} variant="outline" className="mt-3 gap-2">
                    <Download className="h-4 w-4" /> View Certificate
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Browse tab */}
        {tab === "browse" && !activeCourse && (
          <div className="mt-6">
            {loading ? (
              <div className="text-center py-12 text-muted-foreground">Loading courses...</div>
            ) : courses.length === 0 ? (
              <div className="text-center py-12 rounded-xl border border-dashed border-border">
                <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground/30" />
                <p className="mt-3 text-muted-foreground">No courses yet. Be the first to create one!</p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((c) => {
                  const enrolled = enrolledCourseIds.includes(c.id);
                  const completed = completedEnrollments.some((e) => e.course_id === c.id);
                  return (
                    <Link key={c.id} to={`/learning/course/${c.id}`} className="group rounded-2xl border border-border/60 bg-card overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 hover:border-primary/30">
                      <div className="aspect-video bg-secondary relative overflow-hidden">
                        {c.thumbnail_url ? (
                          <img src={c.thumbnail_url} alt={c.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                        ) : (
                          <div className="flex items-center justify-center h-full bg-gradient-to-br from-secondary to-muted"><GraduationCap className="h-12 w-12 text-muted-foreground/30" /></div>
                        )}
                        {/* Overlay on hover */}
                        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        <span className={`absolute top-3 right-3 text-xs px-3 py-1 rounded-full font-semibold backdrop-blur-sm ${c.is_free ? "bg-emerald-500/90 text-primary-foreground" : "bg-amber-500/90 text-primary-foreground"}`}>
                          {c.is_free ? "Free" : `$${c.price}`}
                        </span>
                        {completed && (
                          <span className="absolute top-3 left-3 text-xs px-3 py-1 rounded-full bg-primary/90 text-primary-foreground font-semibold backdrop-blur-sm">✓ Completed</span>
                        )}
                        {/* Play icon on hover */}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
                          <div className="h-14 w-14 rounded-full bg-primary/90 backdrop-blur-sm flex items-center justify-center shadow-lg scale-75 group-hover:scale-100 transition-transform duration-300">
                            <Play className="h-6 w-6 text-primary-foreground ml-0.5" />
                          </div>
                        </div>
                      </div>
                      <div className="p-4 space-y-2">
                        <h3 className="font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors duration-200">{c.title}</h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{c.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-border/50">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center">
                              <span className="text-[10px] font-bold text-primary">{c.creator_name?.[0]?.toUpperCase()}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">{c.creator_name}</span>
                          </div>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <BookOpen className="h-3 w-3" /> {c.module_count}
                          </span>
                        </div>
                        {enrolled && !completed && (
                          <div className="flex items-center gap-1.5 text-xs text-primary font-medium pt-1">
                            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                            Enrolled — Continue Learning
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* My Courses tab */}
        {tab === "my-courses" && !activeCourse && (
          <div className="mt-6 space-y-6">
            <div>
              <h3 className="text-lg font-bold text-foreground mb-3">Courses I Created</h3>
              {myCourses.length === 0 ? (
                <div className="text-center py-8 rounded-xl border border-dashed border-border">
                  <p className="text-muted-foreground text-sm">You haven't created any courses yet</p>
                  <Button onClick={openCreateModal} variant="outline" className="mt-3 gap-2"><Plus className="h-4 w-4" /> Create Your First Course</Button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {myCourses.map((c) => (
                    <div key={c.id} className="group rounded-2xl border border-border/60 bg-card p-4 flex items-center gap-4 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:border-primary/30">
                      {c.thumbnail_url ? (
                        <img src={c.thumbnail_url} alt={c.title} className="h-20 w-28 rounded-xl object-cover shrink-0 transition-transform duration-300 group-hover:scale-105" />
                      ) : (
                        <div className="h-20 w-28 rounded-xl bg-gradient-to-br from-secondary to-muted flex items-center justify-center shrink-0"><GraduationCap className="h-7 w-7 text-muted-foreground/30" /></div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">{c.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{c.module_count} modules • {c.is_free ? "Free" : `$${c.price}`}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => setManageCourse(c)} className="p-2.5 rounded-xl hover:bg-primary/10 transition-colors duration-200" title="Manage Resources/Quizzes">
                          <Settings className="h-4 w-4 text-primary" />
                        </button>
                        <button onClick={() => openEditModal(c)} className="p-2.5 rounded-xl hover:bg-secondary transition-colors duration-200"><Edit className="h-4 w-4 text-muted-foreground" /></button>
                        <button onClick={() => handleDeleteCourse(c.id)} className="p-2.5 rounded-xl hover:bg-destructive/10 transition-colors duration-200"><Trash2 className="h-4 w-4 text-destructive" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <h3 className="text-base font-bold text-foreground">Certificate Signature</h3>
                <p className="text-xs text-muted-foreground">এই signature edit করলে আপনার সব certificate-এ update হবে।</p>
                <Textarea
                  value={instructorSignatureText}
                  onChange={(e) => setInstructorSignatureText(e.target.value)}
                  placeholder="e.g. Md Rahim, Lead Instructor"
                  className="min-h-[84px]"
                />
                <Button onClick={saveInstructorSignature} disabled={savingSignature} size="sm" className="gap-2">
                  {savingSignature ? "Saving..." : "Save Signature"}
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <h3 className="text-base font-bold text-foreground">Verify Certificate</h3>
                <p className="text-xs text-muted-foreground">Certificate ID দিয়ে check করুন certificate আসল কিনা।</p>
                <div className="flex gap-2">
                  <Input
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
                    placeholder="CERT-XXXXXXXXXXXX"
                  />
                  <Button onClick={verifyCertificateByCode} variant="outline">Check</Button>
                </div>
                {verifyResult && (
                  <div className={`rounded-lg p-3 text-xs ${verifyResult.valid ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive"}`}>
                    {verifyResult.valid ? (
                      <div className="space-y-1">
                        <p className="font-semibold">✅ Valid Certificate</p>
                        <p>Name: {verifyResult.user_name}</p>
                        <p>Course: {verifyResult.course_title}</p>
                        <p>Instructor: {verifyResult.instructor_name}</p>
                      </div>
                    ) : (
                      <p>❌ Invalid certificate code</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-foreground mb-3">Enrolled Courses</h3>
              {myEnrolledCourses.length === 0 ? (
                <div className="text-center py-8 rounded-xl border border-dashed border-border">
                  <p className="text-muted-foreground text-sm">You haven't enrolled in any courses yet</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {myEnrolledCourses.map((c) => {
                    const enrollment = enrollments.find((e) => e.course_id === c.id);
                    return (
                      <Link
                        key={c.id}
                        to={`/learning/course/${c.id}`}
                        className="group rounded-2xl border border-border/60 bg-card p-4 flex items-center gap-4 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 hover:border-primary/30"
                      >
                        {c.thumbnail_url ? (
                          <img src={c.thumbnail_url} alt={c.title} className="h-20 w-28 rounded-xl object-cover shrink-0 transition-transform duration-300 group-hover:scale-105" />
                        ) : (
                          <div className="h-20 w-28 rounded-xl bg-gradient-to-br from-secondary to-muted flex items-center justify-center shrink-0"><GraduationCap className="h-7 w-7 text-muted-foreground/30" /></div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">{c.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{c.creator_name}</p>
                          {enrollment?.is_completed ? (
                            <span className="inline-flex items-center gap-1 mt-1.5 text-xs text-emerald-500 font-medium">
                              <CheckCircle className="h-3.5 w-3.5" /> Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 mt-1.5 text-xs text-primary font-medium">
                              <Play className="h-3.5 w-3.5" /> Continue Learning
                            </span>
                          )}
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-lg font-bold text-foreground mb-3">My Certificates</h3>
              {completedCourses.length === 0 ? (
                <div className="text-center py-8 rounded-xl border border-dashed border-border">
                  <Award className="mx-auto h-12 w-12 text-muted-foreground/30" />
                  <p className="mt-3 text-sm text-muted-foreground">Complete courses to earn certificates</p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {completedCourses.map((c) => (
                    <div key={c.id} onClick={() => openCertificateModal(c)} className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 p-5 text-center cursor-pointer hover:shadow-md transition-all">
                      <Award className="mx-auto h-10 w-10 text-primary" />
                      <p className="mt-2 font-bold text-foreground">{c.title}</p>
                      <p className="text-xs text-muted-foreground">Certificate of Completion</p>
                      <Button variant="outline" size="sm" className="mt-3 gap-1"><Download className="h-3 w-3" /> View & Download</Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create/Edit Course Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCourse ? "Edit Course" : "Create New Course"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Thumbnail */}
              <div>
                <label className="text-sm font-medium text-foreground">Course Thumbnail</label>
                <div className="mt-1 relative">
                  {formThumbnailPreview ? (
                    <div className="relative">
                      <img src={formThumbnailPreview} alt="" className="w-full h-40 object-cover rounded-xl" />
                      <button onClick={() => { setFormThumbnail(null); setFormThumbnailPreview(null); }} className="absolute top-2 right-2 p-1 bg-background/80 rounded-full"><X className="h-4 w-4" /></button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center h-40 rounded-xl border-2 border-dashed border-border cursor-pointer hover:border-primary/50 transition-colors">
                      <div className="text-center">
                        <Image className="mx-auto h-8 w-8 text-muted-foreground" />
                        <p className="text-xs text-muted-foreground mt-1">Click to upload thumbnail</p>
                      </div>
                      <input type="file" accept="image/*" className="hidden" onChange={handleThumbnailChange} />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground">Title</label>
                <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Course title..." className="mt-1" />
              </div>

              <div>
                <label className="text-sm font-medium text-foreground">Description</label>
                <Textarea value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="What will students learn..." className="mt-1" rows={3} />
              </div>

              <div>
                <label className="text-sm font-medium text-foreground">Category</label>
                <Input value={formCategory} onChange={(e) => setFormCategory(e.target.value)} placeholder="e.g. Programming, Design..." className="mt-1" />
              </div>

              {/* Facebook Group */}
              <div>
                <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Facebook className="h-3.5 w-3.5 text-blue-500" /> Facebook Group URL (optional)
                </label>
                <Input value={formFacebookGroup} onChange={(e) => setFormFacebookGroup(e.target.value)} placeholder="https://facebook.com/groups/..." className="mt-1" />
              </div>

              {/* Course Settings */}
              <div className="rounded-lg border border-border p-3 space-y-2.5">
                <label className="text-sm font-medium text-foreground">Course Settings</label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/30 p-2.5">
                    <span className="text-xs text-foreground">Resources</span>
                    <Switch checked={formEnableResources} onCheckedChange={setFormEnableResources} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/30 p-2.5">
                    <span className="text-xs text-foreground">Assignments</span>
                    <Switch checked={formEnableAssignments} onCheckedChange={setFormEnableAssignments} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/30 p-2.5">
                    <span className="text-xs text-foreground">Quizzes</span>
                    <Switch checked={formEnableQuizzes} onCheckedChange={setFormEnableQuizzes} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/30 p-2.5">
                    <span className="text-xs text-foreground">Countdown</span>
                    <Switch checked={formEnableCountdown} onCheckedChange={setFormEnableCountdown} />
                  </div>
                </div>
              </div>


              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch checked={formIsFree} onCheckedChange={setFormIsFree} />
                  <span className="text-sm text-foreground">Free Course</span>
                </div>
                {!formIsFree && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <Input type="number" value={formPrice} onChange={(e) => setFormPrice(e.target.value)} className="w-24" min="0" step="0.01" />
                  </div>
                )}
              </div>

              {/* Modules with Video URL */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-foreground">Modules / Lessons</label>
                  <button onClick={addModule} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <Plus className="h-3 w-3" /> Add Module
                  </button>
                </div>
                <div className="mt-2 space-y-3">
                  {formModules.map((mod, idx) => (
                    <div key={idx} className="rounded-lg border border-border p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-bold w-6 text-center shrink-0">{idx + 1}</span>
                        <Input
                          value={mod.title}
                          onChange={(e) => updateModule(idx, "title", e.target.value)}
                          placeholder={`Module ${idx + 1} title`}
                          className="text-sm flex-1"
                        />
                        {formModules.length > 1 && (
                          <button onClick={() => removeModule(idx)} className="p-1 hover:bg-destructive/10 rounded">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </button>
                        )}
                      </div>
                      <Input
                        value={mod.description}
                        onChange={(e) => updateModule(idx, "description", e.target.value)}
                        placeholder="Description (optional)"
                        className="text-xs"
                      />
                      <div className="flex items-center gap-2 mb-1">
                        <button
                          onClick={() => updateModuleType(idx, "link")}
                          className={`text-xs px-2 py-1 rounded ${mod.video_type === "link" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                        >
                          <LinkIcon className="h-3 w-3 inline mr-1" />Link
                        </button>
                        <button
                          onClick={() => updateModuleType(idx, "upload")}
                          className={`text-xs px-2 py-1 rounded ${mod.video_type === "upload" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                        >
                          <Upload className="h-3 w-3 inline mr-1" />Upload
                        </button>
                      </div>
                      {mod.video_type === "link" ? (
                        <div className="flex items-center gap-2">
                          <Video className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <Input
                            value={mod.video_url}
                            onChange={(e) => updateModule(idx, "video_url", e.target.value)}
                            placeholder="Video URL (YouTube, Vimeo, etc.)"
                            className="text-xs"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Upload className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <input
                            type="file"
                            accept="video/*"
                            onChange={(e) => updateModuleFile(idx, e.target.files?.[0] || null)}
                            className="text-xs file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-primary file:text-primary-foreground w-full"
                          />
                          {mod.video_file && <span className="text-xs text-muted-foreground shrink-0">✓ {mod.video_file.name.slice(0, 20)}</span>}
                          {!mod.video_file && mod.video_url?.startsWith("storage://") && <span className="text-xs text-green-500 shrink-0">🔒 Uploaded</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <Button onClick={handleSaveCourse} disabled={saving} className="w-full">
                {saving ? "Saving..." : editingCourse ? "Update Course" : "Create Course"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add Live Session Modal */}
        <Dialog open={showAddSession} onOpenChange={setShowAddSession}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> Add Live Session</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground">Session Title</label>
                <Input value={sessionTitle} onChange={(e) => setSessionTitle(e.target.value)} placeholder="e.g. Week 1 - Introduction" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Date & Time</label>
                <Input type="datetime-local" value={sessionTime} onChange={(e) => setSessionTime(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Meeting Link (Zoom / Google Meet)</label>
                <Input value={sessionLink} onChange={(e) => setSessionLink(e.target.value)} placeholder="https://zoom.us/j/... or https://meet.google.com/..." className="mt-1" />
              </div>
              <Button onClick={handleAddLiveSession} disabled={savingSession} className="w-full">
                {savingSession ? "Adding..." : "Add Live Session"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Certificate Modal */}
        <Dialog open={!!showCertificate} onOpenChange={() => { setShowCertificate(null); setCertificateData(null); }}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Certificate of Completion</DialogTitle>
            </DialogHeader>
            {loadingCertificate ? (
              <div className="py-10 text-center text-muted-foreground">Loading certificate...</div>
            ) : (
              <>
                <div ref={certRef} className="relative border-4 border-[hsl(var(--primary))] rounded-xl p-8 sm:p-12 text-center bg-gradient-to-br from-card to-secondary/30">
                  <div className="absolute inset-3 border border-primary/30 rounded-lg pointer-events-none" />
                  <div className="text-6xl mb-4">🏆</div>
                  <h2 className="text-3xl sm:text-4xl font-bold text-primary tracking-[0.2em] uppercase">Certificate</h2>
                  <p className="text-lg text-muted-foreground mt-1">of Completion</p>
                  <p className="mt-8 text-sm text-muted-foreground">This is to certify that</p>
                  <p className="text-2xl sm:text-3xl font-bold text-foreground mt-2 italic border-b-2 border-primary inline-block px-8 pb-1">
                    {certificateData?.user_name || userDisplayName || "Student"}
                  </p>
                  <p className="mt-4 text-sm text-muted-foreground">has successfully completed the course</p>
                  <p className="text-xl font-bold text-foreground mt-2">"{certificateData?.course_title || showCertificate?.title}"</p>
                  <p className="text-xs text-muted-foreground mt-2">Certificate ID: <span className="font-semibold text-foreground">{certificateData?.certificate_code || "-"}</span></p>
                  <p className="text-xs text-muted-foreground mt-6">
                    Issued on {certificateData?.issued_at ? new Date(certificateData.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "-"}
                  </p>
                  <div className="mt-8 flex justify-around">
                    <div>
                      <div className="w-40 border-t border-muted-foreground mx-auto" />
                      <p className="text-xs text-muted-foreground mt-1">{certificateData?.instructor_signature || certificateData?.instructor_name || "Instructor"}</p>
                    </div>
                    <div>
                      <div className="w-40 border-t border-muted-foreground mx-auto" />
                      <p className="text-xs text-muted-foreground mt-1">{certificateData?.certificate_code || "Certificate ID"}</p>
                    </div>
                  </div>
                </div>
                <Button onClick={downloadCertificate} className="w-full gap-2 mt-2" disabled={!certificateData}>
                  <Download className="h-4 w-4" /> Print / Download Certificate
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Course Payment Modal */}
      {showCoursePayment && paymentCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border p-5 sticky top-0 bg-card z-10 rounded-t-2xl">
              <div>
                <h3 className="text-lg font-bold text-foreground">
                  {coursePayStep === "select" ? "Payment Method" : coursePayStep === "details" ? "Payment Details" : "Confirm Payment"}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">📚 {paymentCourse.title} — ${paymentCourse.price}</p>
              </div>
              <button onClick={() => setShowCoursePayment(false)} className="rounded-full p-1.5 hover:bg-secondary"><X className="h-5 w-5 text-muted-foreground" /></button>
            </div>

            {coursePayStep === "select" && (
              <div className="p-5 space-y-3">
                {COURSE_PAYMENT_METHODS.map((m) => (
                  <button key={m.id} onClick={() => setCoursePayMethod(m.id)}
                    className={`w-full flex items-center gap-3 rounded-xl border-2 p-3.5 transition-all text-left ${coursePayMethod === m.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"}`}>
                    <CreditCard className="h-5 w-5 text-muted-foreground" />
                    <span className="text-sm font-semibold text-foreground flex-1">{m.name}</span>
                    {coursePayMethod === m.id && (
                      <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center"><Check className="h-3 w-3 text-primary-foreground" /></div>
                    )}
                  </button>
                ))}
                <button onClick={() => coursePayMethod && setCoursePayStep("details")} disabled={!coursePayMethod}
                  className="w-full rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-40">Continue</button>
              </div>
            )}

            {coursePayStep === "details" && (() => {
              const method = COURSE_PAYMENT_METHODS.find(m => m.id === coursePayMethod);
              const detail = platformInfo[coursePayMethod || ""] || "Not configured";
              if (!method) return null;
              return (
                <div className="p-5 space-y-4">
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
                    <p className="text-xs text-muted-foreground mb-1">Send <span className="font-bold text-foreground">${paymentCourse.price}</span> to this {method.name} {method.label}:</p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 rounded-lg bg-background border border-border px-4 py-3">
                        <p className="text-lg font-bold text-foreground font-mono tracking-wider">{detail}</p>
                      </div>
                      <button onClick={() => { navigator.clipboard.writeText(detail); toast.success("Copied!"); }} className="rounded-lg bg-secondary p-3 hover:bg-muted">
                        <Copy className="h-4 w-4 text-foreground" />
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl bg-secondary/50 p-4">
                    <p className="text-sm font-semibold text-foreground">Instructions:</p>
                    <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal list-inside mt-2">
                      <li>Open <span className="font-semibold text-foreground">{method.name}</span> app</li>
                      <li>Send <span className="font-semibold text-foreground">${paymentCourse.price}</span></li>
                      <li>Take a screenshot</li>
                      <li>Upload screenshot + Transaction ID</li>
                    </ol>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setCoursePayStep("select")} className="flex-1 rounded-full bg-secondary py-3 text-sm font-semibold text-foreground hover:bg-muted">Back</button>
                    <button onClick={() => setCoursePayStep("confirm")} className="flex-1 rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground hover:opacity-90">I've Sent Payment</button>
                  </div>
                </div>
              );
            })()}

            {coursePayStep === "confirm" && (
              <div className="p-5 space-y-4">
                <div>
                  <label className="text-sm font-semibold text-foreground">Transaction ID</label>
                  <input value={courseTxId} onChange={(e) => setCourseTxId(e.target.value)} placeholder="Enter transaction ID..." maxLength={100}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-foreground">Screenshot</label>
                  {courseScreenshotPreview ? (
                    <div className="mt-1.5 relative rounded-xl border border-border overflow-hidden">
                      <img src={courseScreenshotPreview} alt="Screenshot" className="w-full max-h-48 object-contain bg-secondary" />
                      <button onClick={() => { setCourseScreenshot(null); setCourseScreenshotPreview(null); }} className="absolute top-2 right-2 rounded-full bg-black/60 p-1 hover:bg-black/80">
                        <X className="h-4 w-4 text-white" />
                      </button>
                    </div>
                  ) : (
                    <label className="mt-1.5 flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/30 p-8 cursor-pointer hover:border-primary/30">
                      <Upload className="h-8 w-8 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">Click to upload</p>
                      <input type="file" accept="image/*" onChange={handleCourseFileChange} className="hidden" />
                    </label>
                  )}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setCoursePayStep("details")} className="flex-1 rounded-full bg-secondary py-3 text-sm font-semibold text-foreground hover:bg-muted">Back</button>
                  <button onClick={handleCoursePaymentSubmit}
                    disabled={!courseTxId.trim() || (!courseScreenshot && coursePayMethod !== "stripe") || coursePayProcessing}
                    className="flex-1 rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-40">
                    {coursePayProcessing ? "Submitting..." : "Submit Payment"}
                  </button>
                </div>
                <p className="text-center text-[10px] text-muted-foreground">Admin will verify payment, enroll you, and credit the creator (20% commission deducted)</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Course Manage Modal */}
      {manageCourse && (
        <CourseManageModal
          open={!!manageCourse}
          onOpenChange={(open) => { if (!open) setManageCourse(null); }}
          courseId={manageCourse.id}
          courseTitle={manageCourse.title}
          enableResources={(manageCourse as any).enable_resources !== false}
          enableAssignments={(manageCourse as any).enable_assignments !== false}
          enableQuizzes={(manageCourse as any).enable_quizzes !== false}
        />
      )}
    </Layout>
  );
};

export default InteractiveLearning;
