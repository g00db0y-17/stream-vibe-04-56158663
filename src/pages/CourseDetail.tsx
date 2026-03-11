import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Users, Star, Clock, Award, Play, Lock, CheckCircle, GraduationCap, Heart, Tag, Timer, Upload, Loader2 } from "lucide-react";
import Layout from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const CourseDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [instructor, setInstructor] = useState<any>(null);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [activeOffer, setActiveOffer] = useState<any>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponResult, setCouponResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [seatInfo, setSeatInfo] = useState<any>(null);

  // Payment form state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [pendingPayment, setPendingPayment] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) loadCourse();
  }, [id, user]);

  const loadCourse = async () => {
    setLoading(true);
    const [{ data: courseData }, { data: mods }, { data: revs }, { data: assigns }, { data: quizData }, { data: anns }] = await Promise.all([
      supabase.from("courses").select("*").eq("id", id).single(),
      supabase.from("course_modules").select("*").eq("course_id", id!).order("position"),
      supabase.from("course_reviews").select("*").eq("course_id", id!).order("created_at", { ascending: false }),
      supabase.from("course_assignments").select("*").eq("course_id", id!).order("created_at"),
      supabase.from("course_quizzes").select("*").eq("course_id", id!).eq("is_active", true),
      supabase.from("course_announcements").select("*").eq("course_id", id!).order("created_at", { ascending: false }).limit(5),
    ]);

    if (!courseData) { setLoading(false); return; }
    setCourse(courseData);
    setModules(mods || []);
    setReviews(revs || []);
    setAssignments(assigns || []);
    setQuizzes(quizData || []);
    setAnnouncements(anns || []);

    const { data: profile } = await supabase.from("profiles").select("*").eq("user_id", courseData.user_id).single();
    setInstructor(profile);

    const { data: offers } = await supabase.from("course_offers").select("*").eq("course_id", id!).eq("is_active", true).gte("end_date", new Date().toISOString()).lte("start_date", new Date().toISOString()).limit(1);
    if (offers && offers.length > 0) setActiveOffer(offers[0]);

    const { data: seatData } = await supabase.rpc("check_enrollment_availability", { _course_id: id! });
    if (seatData && seatData.length > 0) setSeatInfo(seatData[0]);

    if (user) {
      const [{ data: enr }, { data: wl }, { data: pendingPay }] = await Promise.all([
        supabase.from("course_enrollments").select("*").eq("course_id", id!).eq("user_id", user.id).maybeSingle(),
        supabase.from("course_wishlists").select("id").eq("course_id", id!).eq("user_id", user.id).maybeSingle(),
        supabase.from("payments").select("*").eq("user_id", user.id).eq("course_id", id!).eq("status", "pending").maybeSingle(),
      ]);
      setEnrollment(enr);
      setWishlisted(!!wl);
      setPendingPayment(pendingPay);
    }
    setLoading(false);
  };

  const handleEnroll = async () => {
    if (!user) { toast.error("Please login first"); navigate("/login"); return; }
    if (!course) return;

    // Free courses enroll directly
    if (course.is_free) {
      setEnrolling(true);
      const { error } = await supabase.from("course_enrollments").insert({ course_id: course.id, user_id: user.id });
      if (error) {
        if (error.code === "23505") toast.info("Already enrolled!");
        else toast.error("Enrollment failed");
      } else {
        toast.success("Enrolled successfully! 🎉");
        navigate(`/learning/course/${course.id}/learn`);
      }
      setEnrolling(false);
      return;
    }

    // Paid courses show payment form
    setShowPaymentForm(true);
  };

  const handlePaymentSubmit = async () => {
    if (!user || !course || !id) return;
    if (!transactionId.trim()) { toast.error("Transaction ID is required"); return; }
    if (!senderNumber.trim()) { toast.error("Your bKash number is required"); return; }
    if (!screenshot) { toast.error("Please upload payment screenshot"); return; }

    setSubmittingPayment(true);
    try {
      // Upload screenshot
      const fileExt = screenshot.name.split(".").pop();
      const filePath = `${user.id}/${id}-${Date.now()}.${fileExt}`;
      const { error: uploadErr } = await supabase.storage.from("payment-screenshots").upload(filePath, screenshot);
      if (uploadErr) throw new Error("Screenshot upload failed: " + uploadErr.message);

      const { data: urlData } = supabase.storage.from("payment-screenshots").getPublicUrl(filePath);
      const screenshotUrl = urlData?.publicUrl || "";

      const price = couponResult?.valid ? couponResult.final_price : (activeOffer ? activeOffer.offer_price : course.price);

      const { error: payErr } = await supabase.from("payments").insert({
        user_id: user.id,
        amount: price,
        method: "bkash",
        status: "pending",
        reference_number: transactionId.trim(),
        sender_number: senderNumber.trim(),
        screenshot_url: screenshotUrl,
        course_id: id,
        note: `Course Purchase | CourseID:${id} | CreatorID:${course.user_id}`,
      } as any);

      if (payErr) throw payErr;

      toast.success("Payment submitted! Waiting for admin approval.");
      setShowPaymentForm(false);
      setTransactionId("");
      setSenderNumber("");
      setScreenshot(null);
      setPendingPayment({ status: "pending" });
    } catch (err: any) {
      toast.error(err.message || "Payment submission failed");
    }
    setSubmittingPayment(false);
  };

  const toggleWishlist = async () => {
    if (!user || !course) { toast.error("Please login first"); return; }
    if (wishlisted) {
      await supabase.from("course_wishlists").delete().eq("course_id", course.id).eq("user_id", user.id);
      setWishlisted(false);
      toast.success("Removed from wishlist");
    } else {
      await supabase.from("course_wishlists").insert({ course_id: course.id, user_id: user.id });
      setWishlisted(true);
      toast.success("Added to wishlist");
    }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim() || !id) return;
    const { data, error } = await supabase.rpc("apply_coupon", { _coupon_code: couponCode.trim(), _course_id: id });
    if (error || !data || data.length === 0) { toast.error("Invalid coupon"); return; }
    setCouponResult(data[0]);
    if (data[0].valid) toast.success("Coupon applied!");
    else toast.error(data[0].message);
  };

  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const displayPrice = couponResult?.valid ? couponResult.final_price : (activeOffer ? activeOffer.offer_price : course?.price);

  if (loading) return <Layout><div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div></Layout>;
  if (!course) return <Layout><div className="text-center py-20 text-muted-foreground">Course not found</div></Layout>;

  return (
    <Layout>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <Link to="/learning" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-4 w-4" /> Back to Learning
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl overflow-hidden border border-border">
              {course.thumbnail_url ? (
                <img src={course.thumbnail_url} alt={course.title} className="w-full aspect-video object-cover" />
              ) : (
                <div className="w-full aspect-video bg-muted flex items-center justify-center"><BookOpen className="h-16 w-16 text-muted-foreground" /></div>
              )}
            </div>

            <div>
              <Badge variant="secondary" className="mb-2">{course.category}</Badge>
              <h1 className="text-2xl font-bold text-foreground">{course.title}</h1>
              <div className="flex items-center gap-4 mt-2 flex-wrap">
                <span className="text-sm text-muted-foreground">by {instructor?.display_name || "Instructor"}</span>
                {avgRating > 0 && (
                  <span className="flex items-center gap-1 text-sm text-amber-500"><Star className="h-4 w-4 fill-amber-500" /> {avgRating.toFixed(1)} ({reviews.length} reviews)</span>
                )}
                <span className="flex items-center gap-1 text-sm text-muted-foreground"><BookOpen className="h-4 w-4" /> {modules.length} lessons</span>
                <span className="flex items-center gap-1 text-sm text-muted-foreground"><Users className="h-4 w-4" /> {(course.enrolled_count || 0).toLocaleString()} students</span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-foreground mb-2">About this course</h2>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{course.description || "No description provided."}</p>
            </div>

            {announcements.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold text-foreground mb-3">📢 Announcements</h2>
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div key={a.id} className={`p-3 rounded-lg ${a.is_pinned ? "bg-primary/10 border border-primary/30" : "bg-secondary/50"}`}>
                      <h3 className="text-sm font-medium text-foreground">{a.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">{a.content}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{new Date(a.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-foreground mb-3">📚 Course Content</h2>
              <div className="space-y-1">
                {modules.map((mod, i) => (
                  <div key={mod.id} className="flex items-center gap-3 rounded-lg p-3 hover:bg-secondary/50 transition-colors">
                    {mod.is_free_preview ? (
                      <Play className="h-4 w-4 text-primary shrink-0" />
                    ) : enrollment ? (
                      <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                    ) : (
                      <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground">{i + 1}. {mod.title}</p>
                      {mod.duration && <p className="text-xs text-muted-foreground">{mod.duration}</p>}
                    </div>
                    {mod.is_free_preview && !enrollment && (
                      <Badge variant="outline" className="text-xs shrink-0">Free Preview</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {assignments.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold text-foreground mb-3">📝 Assignments</h2>
                <div className="space-y-2">
                  {assignments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <div>
                        <p className="text-sm font-medium text-foreground">{a.title}</p>
                        {a.end_time && <p className="text-xs text-muted-foreground">Due: {new Date(a.end_time).toLocaleDateString()}</p>}
                      </div>
                      <Badge variant="outline">{a.total_marks} marks</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {quizzes.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold text-foreground mb-3">🧠 Quizzes</h2>
                <div className="space-y-2">
                  {quizzes.map((q) => (
                    <div key={q.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <div>
                        <p className="text-sm font-medium text-foreground">{q.title}</p>
                        {q.time_limit_minutes && <p className="text-xs text-muted-foreground">{q.time_limit_minutes} min time limit</p>}
                      </div>
                      <Badge variant="outline">Pass: {q.pass_mark || 50}%</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {reviews.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold text-foreground mb-3">⭐ Reviews</h2>
                <div className="space-y-3">
                  {reviews.slice(0, 5).map((r) => (
                    <div key={r.id} className="p-3 rounded-lg bg-secondary/30">
                      <div className="flex items-center gap-1 mb-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`h-3 w-3 ${i < r.rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground"}`} />
                        ))}
                      </div>
                      {r.review_text && <p className="text-sm text-muted-foreground">{r.review_text}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 sticky top-20">
              {activeOffer ? (
                <div className="mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-bold text-foreground">৳{activeOffer.offer_price}</span>
                    <span className="text-lg text-muted-foreground line-through">৳{activeOffer.original_price}</span>
                  </div>
                  <OfferCountdown endDate={activeOffer.end_date} />
                </div>
              ) : (
                <div className="mb-4">
                  <span className="text-3xl font-bold text-foreground">{course.is_free ? "Free" : `৳${course.price}`}</span>
                </div>
              )}

              {!course.is_free && !enrollment && (
                <div className="mb-4">
                  <div className="flex gap-2">
                    <Input placeholder="Coupon code" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="text-sm" />
                    <Button variant="outline" size="sm" onClick={applyCoupon}>Apply</Button>
                  </div>
                  {couponResult?.valid && (
                    <p className="text-xs text-emerald-500 mt-1">✓ Discount applied! Final price: ৳{couponResult.final_price}</p>
                  )}
                </div>
              )}

              {/* Enrollment / Payment Status */}
              {enrollment ? (
                <Link to={`/learning/course/${course.id}/learn`}>
                  <Button className="w-full gap-2"><Play className="h-4 w-4" /> Continue Learning</Button>
                </Link>
              ) : pendingPayment ? (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4 text-center">
                  <Clock className="h-6 w-6 text-yellow-500 mx-auto mb-2" />
                  <p className="text-sm font-medium text-yellow-500">Payment Pending Approval</p>
                  <p className="text-xs text-muted-foreground mt-1">Your payment is being reviewed by admin. You'll get access once approved.</p>
                </div>
              ) : user && course.user_id === user.id ? (
                <Link to={`/learning/course/${course.id}/learn`}>
                  <Button className="w-full gap-2"><Play className="h-4 w-4" /> Preview My Course</Button>
                </Link>
              ) : (
                <Button className="w-full" onClick={handleEnroll} disabled={enrolling || (seatInfo && !seatInfo.available)}>
                  {seatInfo && !seatInfo.available ? "Course Full" : course.is_free ? "Enroll for Free" : `Enroll - ৳${displayPrice}`}
                </Button>
              )}

              <Button variant="outline" className="w-full mt-2 gap-2" onClick={toggleWishlist}>
                <Heart className={`h-4 w-4 ${wishlisted ? "fill-primary text-primary" : ""}`} />
                {wishlisted ? "In Wishlist" : "Add to Wishlist"}
              </Button>

              {seatInfo?.remaining_seats && (
                <p className="text-xs text-center text-amber-500 mt-2">
                  <Users className="inline h-3 w-3 mr-1" /> Only {seatInfo.remaining_seats} seats left!
                </p>
              )}

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Students</span><span className="text-foreground flex items-center gap-1"><Users className="h-3.5 w-3.5" />{(course.enrolled_count || 0).toLocaleString()}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Lessons</span><span className="text-foreground">{modules.length}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Assignments</span><span className="text-foreground">{assignments.length}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Quizzes</span><span className="text-foreground">{quizzes.length}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Certificate</span><span className="text-foreground">Yes</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* bKash Payment Modal */}
      {showPaymentForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowPaymentForm(false)}>
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="text-center">
              <div className="mx-auto h-14 w-14 rounded-full bg-pink-500/20 flex items-center justify-center mb-3">
                <span className="text-2xl font-bold text-pink-500">b</span>
              </div>
              <h2 className="text-lg font-bold text-foreground">bKash Payment</h2>
              <p className="text-sm text-muted-foreground mt-1">Send <span className="font-bold text-foreground">৳{displayPrice}</span> to the number below</p>
            </div>

            <div className="rounded-lg bg-pink-500/10 border border-pink-500/30 p-4 text-center">
              <p className="text-xs text-muted-foreground mb-1">Send Money to (bKash)</p>
              <p className="text-2xl font-bold text-pink-500 tracking-wider">01637715707</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Transaction ID *</label>
                <Input placeholder="e.g. TRX123456789" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Your bKash Number *</label>
                <Input placeholder="e.g. 01XXXXXXXXX" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Payment Screenshot *</label>
                <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={(e) => setScreenshot(e.target.files?.[0] || null)} />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-4 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  {screenshot ? (
                    <span className="text-foreground">{screenshot.name}</span>
                  ) : (
                    <><Upload className="h-4 w-4" /> Upload Screenshot</>
                  )}
                </button>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowPaymentForm(false)}>Cancel</Button>
              <Button className="flex-1" onClick={handlePaymentSubmit} disabled={submittingPayment}>
                {submittingPayment ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting...</> : "Submit Payment"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

const OfferCountdown = ({ endDate }: { endDate: string }) => {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      const diff = new Date(endDate).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Expired"); clearInterval(timer); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${d}d ${h}h ${m}m ${s}s`);
    }, 1000);
    return () => clearInterval(timer);
  }, [endDate]);

  return (
    <div className="flex items-center gap-1.5 mt-1">
      <Timer className="h-3.5 w-3.5 text-destructive" />
      <span className="text-xs font-medium text-destructive">Offer ends in: {timeLeft}</span>
    </div>
  );
};

export default CourseDetail;
