import { useState, useEffect } from "react";
import { Briefcase, Search, Plus, Clock, DollarSign, Send, Users, Trash2, Loader2, CheckCircle2, XCircle, Eye } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

type JobPosting = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  job_type: string;
  budget: string;
  skills: string[];
  status: string;
  applications_count: number;
  created_at: string;
};

type JobApplication = {
  id: string;
  job_id: string;
  applicant_id: string;
  cover_letter: string;
  status: string;
  created_at: string;
  job_title?: string;
  job_budget?: string;
  applicant_name?: string;
};

const StudioJobBoard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [myJobs, setMyJobs] = useState<JobPosting[]>([]);
  const [myApplications, setMyApplications] = useState<JobApplication[]>([]);
  const [receivedApplications, setReceivedApplications] = useState<JobApplication[]>([]);
  const [creators, setCreators] = useState<{ user_id: string; display_name: string | null; bio: string | null; avatar_url: string | null }[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [talentSearch, setTalentSearch] = useState("");

  // Create job form
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobType, setJobType] = useState("freelance");
  const [jobBudget, setJobBudget] = useState("");
  const [jobSkills, setJobSkills] = useState("");

  // Apply modal
  const [applyJob, setApplyJob] = useState<JobPosting | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [applying, setApplying] = useState(false);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    const [allJobsRes, myJobsRes, myAppsRes, creatorsRes] = await Promise.all([
      supabase.from("job_postings").select("*").eq("status", "active").order("created_at", { ascending: false }),
      supabase.from("job_postings").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("job_applications").select("*").eq("applicant_id", user.id).order("created_at", { ascending: false }),
      supabase.from("profiles").select("user_id, display_name, bio, avatar_url").limit(30),
    ]);

    setJobs((allJobsRes.data as JobPosting[]) || []);
    setMyJobs((myJobsRes.data as JobPosting[]) || []);
    if (creatorsRes.data) setCreators(creatorsRes.data.filter(c => c.user_id !== user.id));

    // Enrich my applications with job titles
    if (myAppsRes.data && myAppsRes.data.length > 0) {
      const jobIds = [...new Set(myAppsRes.data.map(a => a.job_id))];
      const { data: jobsData } = await supabase.from("job_postings").select("id, title, budget").in("id", jobIds);
      const jobMap = Object.fromEntries((jobsData || []).map(j => [j.id, j]));
      setMyApplications(myAppsRes.data.map(a => ({
        ...a,
        job_title: jobMap[a.job_id]?.title || "Unknown",
        job_budget: jobMap[a.job_id]?.budget || "",
      })) as JobApplication[]);
    } else {
      setMyApplications([]);
    }

    // Load received applications for my jobs
    if (myJobsRes.data && myJobsRes.data.length > 0) {
      const myJobIds = myJobsRes.data.map(j => j.id);
      const { data: recApps } = await supabase.from("job_applications").select("*").in("job_id", myJobIds).order("created_at", { ascending: false });
      if (recApps && recApps.length > 0) {
        const applicantIds = [...new Set(recApps.map(a => a.applicant_id))];
        const { data: profiles } = await supabase.from("profiles").select("user_id, display_name").in("user_id", applicantIds);
        const profileMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p.display_name || "Unknown"]));
        const myJobMap = Object.fromEntries(myJobsRes.data.map(j => [j.id, j.title]));
        setReceivedApplications(recApps.map(a => ({
          ...a,
          applicant_name: profileMap[a.applicant_id] || "Unknown",
          job_title: myJobMap[a.job_id] || "Unknown",
        })) as JobApplication[]);
      } else {
        setReceivedApplications([]);
      }
    }

    setLoading(false);
  };

  useEffect(() => { loadData(); }, [user]);

  const handlePostJob = async () => {
    if (!user || !jobTitle.trim()) {
      toast.error("Job title is required");
      return;
    }
    setSaving(true);
    const skills = jobSkills.split(",").map(s => s.trim()).filter(Boolean);
    const { error } = await supabase.from("job_postings").insert({
      user_id: user.id,
      title: jobTitle.trim(),
      description: jobDesc.trim(),
      job_type: jobType,
      budget: jobBudget.trim(),
      skills,
    });
    setSaving(false);
    if (error) {
      toast.error("Failed to post job: " + error.message);
    } else {
      toast.success("Job posted successfully!");
      setShowCreate(false);
      setJobTitle(""); setJobDesc(""); setJobBudget(""); setJobSkills(""); setJobType("freelance");
      loadData();
    }
  };

  const handleDeleteJob = async (id: string) => {
    const { error } = await supabase.from("job_postings").delete().eq("id", id);
    if (error) toast.error("Failed to delete");
    else { toast.success("Job deleted"); loadData(); }
  };

  const handleCloseJob = async (id: string) => {
    const { error } = await supabase.from("job_postings").update({ status: "closed" }).eq("id", id);
    if (error) toast.error("Failed to close job");
    else { toast.success("Job closed"); loadData(); }
  };

  const handleApply = async () => {
    if (!user || !applyJob) return;
    if (!coverLetter.trim()) { toast.error("Please write a cover letter"); return; }
    setApplying(true);
    const { error } = await supabase.from("job_applications").insert({
      job_id: applyJob.id,
      applicant_id: user.id,
      cover_letter: coverLetter.trim(),
    });
    // Update applications count
    if (!error) {
      await supabase.from("job_postings").update({
        applications_count: (applyJob.applications_count || 0) + 1
      }).eq("id", applyJob.id);
    }
    setApplying(false);
    if (error) {
      toast.error(error.message.includes("duplicate") ? "You already applied to this job" : error.message);
    } else {
      toast.success("Application submitted!");
      setApplyJob(null);
      setCoverLetter("");
      loadData();
    }
  };

  const handleUpdateAppStatus = async (appId: string, status: string) => {
    const { error } = await supabase.from("job_applications").update({ status }).eq("id", appId);
    if (error) toast.error("Failed to update");
    else { toast.success(`Application ${status}`); loadData(); }
  };

  const filteredJobs = jobs.filter(j =>
    j.user_id !== user?.id &&
    (j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
     j.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const filteredCreators = creators.filter(c =>
    !talentSearch || (c.display_name || "").toLowerCase().includes(talentSearch.toLowerCase()) ||
    (c.bio || "").toLowerCase().includes(talentSearch.toLowerCase())
  );

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Creator Job Board</h1>
          <p className="mt-1 text-sm text-muted-foreground">Hire editors, designers, and collaborators</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-1.5">
          <Plus className="h-4 w-4" /> Post Job
        </Button>
      </div>

      {/* Create Job Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Job Posting</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <label className="text-sm font-medium text-foreground">Job Title *</label>
              <Input value={jobTitle} onChange={e => setJobTitle(e.target.value)} placeholder="e.g. Video Editor Needed" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Description</label>
              <Textarea value={jobDesc} onChange={e => setJobDesc(e.target.value)} placeholder="Describe the role and requirements..." rows={4} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-sm font-medium text-foreground">Type</label>
                <Select value={jobType} onValueChange={setJobType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="freelance">Freelance</SelectItem>
                    <SelectItem value="part-time">Part-time</SelectItem>
                    <SelectItem value="full-time">Full-time</SelectItem>
                    <SelectItem value="contract">Contract</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Budget</label>
                <Input value={jobBudget} onChange={e => setJobBudget(e.target.value)} placeholder="$200-500" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Skills (comma sep.)</label>
                <Input value={jobSkills} onChange={e => setJobSkills(e.target.value)} placeholder="Premiere Pro, After Effects" />
              </div>
            </div>
            <Button onClick={handlePostJob} disabled={saving} className="w-full gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Publish Job
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Apply Dialog */}
      <Dialog open={!!applyJob} onOpenChange={(open) => { if (!open) { setApplyJob(null); setCoverLetter(""); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Apply to: {applyJob?.title}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="text-sm text-muted-foreground">
              <span className="capitalize">{applyJob?.job_type}</span> • {applyJob?.budget}
            </div>
            {applyJob?.description && <p className="text-sm text-foreground">{applyJob.description}</p>}
            <div>
              <label className="text-sm font-medium text-foreground">Cover Letter *</label>
              <Textarea value={coverLetter} onChange={e => setCoverLetter(e.target.value)} placeholder="Why are you a great fit for this role?" rows={5} />
            </div>
            <Button onClick={handleApply} disabled={applying} className="w-full gap-2">
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Application
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="browse" className="mt-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="browse">Browse Jobs</TabsTrigger>
          <TabsTrigger value="my-jobs">My Postings ({myJobs.length})</TabsTrigger>
          <TabsTrigger value="applications">Applications ({myApplications.length})</TabsTrigger>
          <TabsTrigger value="talent">Discover Talent</TabsTrigger>
        </TabsList>

        {/* Browse Jobs */}
        <TabsContent value="browse" className="mt-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search jobs..." className="pl-10" />
          </div>
          {filteredJobs.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
              No jobs available right now. Check back later!
            </div>
          ) : filteredJobs.map((job) => (
            <div key={job.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-foreground">{job.title}</h3>
                  {job.description && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{job.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> <span className="capitalize">{job.job_type}</span></span>
                    {job.budget && <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" /> {job.budget}</span>}
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}</span>
                    <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {job.applications_count} applications</span>
                  </div>
                  {job.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.skills.map(s => <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs text-foreground">{s}</span>)}
                    </div>
                  )}
                </div>
                <Button size="sm" onClick={() => setApplyJob(job)} className="gap-1.5 shrink-0">
                  <Send className="h-3.5 w-3.5" /> Apply
                </Button>
              </div>
            </div>
          ))}
        </TabsContent>

        {/* My Postings */}
        <TabsContent value="my-jobs" className="mt-4 space-y-3">
          {myJobs.length === 0 ? (
            <div className="flex flex-col items-center py-12">
              <Briefcase className="h-12 w-12 text-muted-foreground opacity-50" />
              <p className="mt-3 text-sm text-muted-foreground">No job postings yet. Click "Post Job" to create one.</p>
            </div>
          ) : myJobs.map(job => (
            <div key={job.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-foreground">{job.title}</h3>
                  <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                    <span className="capitalize">{job.job_type}</span>
                    {job.budget && <span>{job.budget}</span>}
                    <span>{job.applications_count} applications</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                    job.status === "active" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                  }`}>{job.status}</span>
                  {job.status === "active" && (
                    <Button size="sm" variant="ghost" onClick={() => handleCloseJob(job.id)} className="text-xs">Close</Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => handleDeleteJob(job.id)} className="text-destructive hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {/* Received applications */}
          {receivedApplications.length > 0 && (
            <div className="mt-4">
              <h3 className="font-heading text-lg font-bold text-foreground mb-3">Received Applications</h3>
              {receivedApplications.map(app => (
                <div key={app.id} className="rounded-xl border border-border bg-card p-4 mb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">{app.applicant_name}</p>
                      <p className="text-xs text-muted-foreground">Applied for: {app.job_title}</p>
                      {app.cover_letter && <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{app.cover_letter}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {app.status === "pending" ? (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => handleUpdateAppStatus(app.id, "accepted")} className="text-green-500 hover:text-green-500">
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleUpdateAppStatus(app.id, "rejected")} className="text-destructive hover:text-destructive">
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                          app.status === "accepted" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                        }`}>{app.status}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* My Applications */}
        <TabsContent value="applications" className="mt-4 space-y-3">
          {myApplications.length === 0 ? (
            <div className="flex flex-col items-center py-12">
              <Send className="h-12 w-12 text-muted-foreground opacity-50" />
              <p className="mt-3 text-sm text-muted-foreground">You haven't applied to any jobs yet.</p>
            </div>
          ) : myApplications.map(app => (
            <div key={app.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-foreground">{app.job_title}</h3>
                  <p className="text-xs text-muted-foreground">{app.job_budget} • Applied {formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                  app.status === "accepted" ? "bg-green-500/10 text-green-500" :
                  app.status === "rejected" ? "bg-red-500/10 text-red-500" :
                  "bg-yellow-500/10 text-yellow-500"
                }`}>{app.status}</span>
              </div>
            </div>
          ))}
        </TabsContent>

        {/* Discover Talent */}
        <TabsContent value="talent" className="mt-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={talentSearch} onChange={e => setTalentSearch(e.target.value)} placeholder="Search creators..." className="pl-10" />
          </div>
          {filteredCreators.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
              No creators found.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCreators.map(c => (
                <div key={c.user_id} className="rounded-xl border border-border bg-card p-4 hover:border-primary/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                      {(c.display_name || "U")[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{c.display_name || "Creator"}</h3>
                      {c.bio && <p className="text-xs text-muted-foreground line-clamp-1">{c.bio}</p>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StudioJobBoard;
