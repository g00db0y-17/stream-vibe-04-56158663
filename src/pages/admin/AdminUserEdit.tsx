import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Settings, User, Shield, DollarSign, Lock, Wallet, Image, BadgeCheck,
  Award, Smartphone, UserX, Wifi, Home, Users, Save, ChevronLeft
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const tabs = [
  { key: "general", label: "General", icon: Settings },
  { key: "profile", label: "Profile", icon: User },
  { key: "privacy", label: "Privacy", icon: Shield },
  { key: "monetization", label: "Monetization", icon: DollarSign },
  { key: "password", label: "Password", icon: Lock },
  { key: "balance", label: "Balance", icon: Wallet },
  { key: "avatar", label: "Avatar & Cover", icon: Image },
  { key: "verification", label: "Verification", icon: BadgeCheck },
  { key: "points", label: "Points", icon: Award },
  { key: "2fa", label: "Two-factor authentication", icon: Smartphone },
  { key: "blocked", label: "Blocked Users", icon: UserX },
  { key: "sessions", label: "Manage Sessions", icon: Wifi },
];

const AdminUserEdit = () => {
  const { userId } = useParams();
  const [activeTab, setActiveTab] = useState("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  // General fields
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("Not selected");
  const [country, setCountry] = useState("");
  const [age, setAge] = useState("Not selected");
  const [donationEmail, setDonationEmail] = useState("");
  const [newsletter, setNewsletter] = useState("inactive");

  // Profile fields
  const [bio, setBio] = useState("");
  const [displayName, setDisplayName] = useState("");

  // Verification
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        toast.error("Failed to load user profile");
        setLoading(false);
        return;
      }

      if (data) {
        setProfile(data);
        setDisplayName(data.display_name || "");
        setUsername(data.display_name || "");
        setBio(data.bio || "");
        setIsVerified(Boolean(data.is_verified));
      }

      setEmail(userId.slice(0, 8) + "...@user");
      setLoading(false);
    };
    fetchUser();
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName || username,
        bio,
        is_verified: isVerified,
        updated_at: new Date().toISOString(),
      } as any)
      .eq("user_id", userId)
      .select("user_id,display_name,bio,is_verified")
      .maybeSingle();

    if (error || !data) {
      toast.error("Failed to update user");
    } else {
      setProfile((prev: any) => ({ ...prev, ...data }));
      toast.success("User updated successfully");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <Link to="/admin/users" className="rounded-lg p-2 hover:bg-secondary transition-colors">
          <ChevronLeft className="h-5 w-5 text-muted-foreground" />
        </Link>
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Edit User</h1>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Home className="h-3.5 w-3.5" />
            <span>Admin Panel</span>
            <span>›</span>
            <Users className="h-3.5 w-3.5" />
            <span>Users</span>
            <span>›</span>
            <span className="text-primary">Edit User</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="w-full lg:w-72 shrink-0 rounded-xl border border-border bg-card p-4">
          <h2 className="font-heading text-xl font-bold text-foreground mb-4 px-2">Settings</h2>
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all ${
                    isActive
                      ? "bg-primary/10 text-primary border-l-4 border-primary font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 rounded-xl border border-border bg-card p-6">
          {/* General */}
          {activeTab === "general" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-xl font-bold text-foreground">General Settings</h2>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Username" value={username} onChange={setUsername} />
                <Field label="E-mail address" value={email} onChange={setEmail} />
                <SelectField label="Gender" value={gender} onChange={setGender} options={["Not selected", "Male", "Female", "Other"]} />
                <SelectField label="Country" value={country} onChange={setCountry} options={["Select Country", "Bangladesh", "India", "USA", "UK", "Canada", "Australia", "Other"]} />
                <SelectField label="Age" value={age} onChange={setAge} options={["Not selected", "13-17", "18-24", "25-34", "35-44", "45-54", "55+"]} />
                <Field label="Donation PayPal Email" value={donationEmail} onChange={setDonationEmail} />
              </div>

              <div className="mt-6 border-t border-border pt-5">
                <p className="text-sm font-semibold text-foreground mb-3">Newsletter</p>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input
                      type="radio"
                      name="newsletter"
                      checked={newsletter === "active"}
                      onChange={() => setNewsletter("active")}
                      className="accent-primary"
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input
                      type="radio"
                      name="newsletter"
                      checked={newsletter === "inactive"}
                      onChange={() => setNewsletter("inactive")}
                      className="accent-primary"
                    />
                    Inactive
                  </label>
                </div>
              </div>

              {/* IP Address */}
              <div className="mt-6 border-t border-border pt-5">
                <p className="text-sm font-semibold text-foreground mb-2">IP Address</p>
                <p className="text-sm text-muted-foreground font-mono">—</p>
              </div>
            </div>
          )}

          {/* Profile */}
          {activeTab === "profile" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-xl font-bold text-foreground">Profile Settings</h2>
                <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                  <Save className="h-4 w-4" />{saving ? "Saving..." : "Save"}
                </button>
              </div>
              <div className="space-y-5">
                <Field label="Display Name" value={displayName} onChange={setDisplayName} />
                <div>
                  <label className="text-sm font-semibold text-foreground mb-1.5 block">Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Privacy */}
          {activeTab === "privacy" && (
            <TabPlaceholder title="Privacy Settings" description="Configure user privacy settings, visibility and data sharing preferences." />
          )}

          {/* Monetization */}
          {activeTab === "monetization" && (
            <MonetizationTab userId={userId} />
          )}

          {/* Password */}
          {activeTab === "password" && (
            <AdminPasswordReset userId={userId} />
          )}

          {/* Balance */}
          {activeTab === "balance" && (
            <TabPlaceholder title="Balance" description="View and manage user's wallet balance, transaction history and credit adjustments." />
          )}

          {/* Avatar & Cover */}
          {activeTab === "avatar" && (
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground mb-6">Avatar & Cover</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-semibold text-foreground mb-2">Avatar</p>
                  <div className="flex h-32 w-32 items-center justify-center rounded-full bg-secondary border-2 border-dashed border-border text-muted-foreground text-xs">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                    ) : (
                      "No Avatar"
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground mb-2">Cover / Banner</p>
                  <div className="flex h-32 w-full items-center justify-center rounded-lg bg-secondary border-2 border-dashed border-border text-muted-foreground text-xs">
                    {profile?.banner_url ? (
                      <img src={profile.banner_url} alt="" className="h-full w-full rounded-lg object-cover" />
                    ) : (
                      "No Banner"
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Verification */}
          {activeTab === "verification" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-xl font-bold text-foreground">Verification</h2>
                <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                  <Save className="h-4 w-4" />{saving ? "Saving..." : "Save"}
                </button>
              </div>
              <div className="flex items-center gap-4 rounded-lg border border-border bg-secondary p-4">
                <BadgeCheck className={`h-8 w-8 ${isVerified ? "text-blue-400" : "text-muted-foreground"}`} />
                <div className="flex-1">
                  <p className="font-medium text-foreground">{isVerified ? "Verified" : "Not Verified"}</p>
                  <p className="text-xs text-muted-foreground">Toggle the user's verification badge</p>
                </div>
                <button
                  onClick={() => setIsVerified(!isVerified)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${isVerified ? "bg-primary" : "bg-muted"}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition-transform ${isVerified ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </div>
            </div>
          )}

          {/* Points */}
          {activeTab === "points" && (
            <TabPlaceholder title="Points" description="View and adjust user's reward points and achievements." />
          )}

          {/* 2FA */}
          {activeTab === "2fa" && (
            <TabPlaceholder title="Two-factor Authentication" description="View and manage user's two-factor authentication settings." />
          )}

          {/* Blocked Users */}
          {activeTab === "blocked" && (
            <TabPlaceholder title="Blocked Users" description="View and manage the list of users blocked by this user." />
          )}

          {/* Sessions */}
          {activeTab === "sessions" && (
            <TabPlaceholder title="Manage Sessions" description="View active sessions, login history and IP addresses for this user." />
          )}
        </div>
      </div>
    </div>
  );
};

const Field = ({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) => (
  <div>
    <label className="text-sm font-semibold text-foreground mb-1.5 block">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
    />
  </div>
);

const SelectField = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) => (
  <div>
    <label className="text-sm font-semibold text-foreground mb-1.5 block">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
    >
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  </div>
);

const MonetizationTab = ({ userId }: { userId: string | undefined }) => {
  const [payoutInfo, setPayoutInfo] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [monetization, setMonetization] = useState<any>(null);
  const [isMonetized, setIsMonetized] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [suspendedReason, setSuspendedReason] = useState("");
  const [googleAdsEnabled, setGoogleAdsEnabled] = useState(false);
  const [totalEarnings, setTotalEarnings] = useState("0");
  const [playButtonLevel, setPlayButtonLevel] = useState("none");
  const [subscriberMilestone, setSubscriberMilestone] = useState("0");
  const [applicationStatus, setApplicationStatus] = useState("none");

  useEffect(() => {
    const fetch = async () => {
      if (!userId) return;

      const [{ data }, { data: prof }] = await Promise.all([
        supabase.from("monetization").select("*").eq("user_id", userId).maybeSingle(),
        supabase
          .from("profiles")
          .select("bkash_number,nagad_number,paypal_email,binance_id,bank_name,bank_account_number")
          .eq("user_id", userId)
          .maybeSingle(),
      ]);

      if (prof) setPayoutInfo(prof);

      if (data) {
        setMonetization(data);
        setIsMonetized(Boolean(data.is_monetized));
        setIsSuspended(Boolean(data.is_suspended));
        setSuspendedReason(data.suspended_reason || "");
        setGoogleAdsEnabled(Boolean(data.google_ads_enabled));
        setTotalEarnings(String(data.total_earnings ?? 0));
        setPlayButtonLevel(data.play_button_level || "none");
        setSubscriberMilestone(String(data.subscriber_milestone ?? 0));
        setApplicationStatus(data.application_status || "none");
      } else {
        setMonetization({ user_id: userId, channel_name: null });
      }

      setLoading(false);
    };
    fetch();
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);

    const payload = {
      user_id: userId,
      is_monetized: isMonetized,
      is_suspended: isSuspended,
      suspended_reason: isSuspended ? suspendedReason : null,
      google_ads_enabled: googleAdsEnabled,
      total_earnings: parseFloat(totalEarnings) || 0,
      play_button_level: playButtonLevel,
      subscriber_milestone: parseInt(subscriberMilestone) || 0,
      application_status: applicationStatus,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("monetization")
      .upsert(payload as any, { onConflict: "user_id" })
      .select("*")
      .maybeSingle();

    if (!error && data) {
      setMonetization(data);
      toast.success("Monetization updated");
    } else {
      toast.error("Failed to update monetization");
    }

    setSaving(false);
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>;

  const Toggle = ({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <div className="flex items-center gap-4 rounded-lg border border-border bg-secondary p-4">
      <div className="flex-1">
        <p className="font-medium text-foreground text-sm">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <button onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-primary" : "bg-muted"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition-transform ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading text-xl font-bold text-foreground">Monetization Settings</h2>
        <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
          <Save className="h-4 w-4" />{saving ? "Saving..." : "Save"}
        </button>
      </div>

      <div className="space-y-4">
        {/* Status badge */}
        <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-4">
          <DollarSign className={`h-6 w-6 ${isMonetized ? "text-green-400" : "text-muted-foreground"}`} />
          <div>
            <p className="text-sm font-semibold text-foreground">Application Status: <span className="capitalize text-primary">{applicationStatus}</span></p>
            <p className="text-xs text-muted-foreground">Channel: {monetization.channel_name || "—"}</p>
          </div>
        </div>

        <SelectField label="Application Status" value={applicationStatus} onChange={setApplicationStatus} options={["none", "pending", "approved", "rejected"]} />

        <Toggle label="Monetization Active" desc="Enable or disable monetization for this user" checked={isMonetized} onChange={setIsMonetized} />
        <Toggle label="Google Ads Enabled" desc="Allow Google Ads on this user's content" checked={googleAdsEnabled} onChange={setGoogleAdsEnabled} />
        <Toggle label="Suspended" desc="Suspend this user's monetization" checked={isSuspended} onChange={setIsSuspended} />

        {isSuspended && (
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Suspension Reason</label>
            <textarea value={suspendedReason} onChange={(e) => setSuspendedReason(e.target.value)} rows={2} className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Total Earnings ($)" value={totalEarnings} onChange={setTotalEarnings} />
          <Field label="Subscriber Milestone" value={subscriberMilestone} onChange={setSubscriberMilestone} />
        </div>

        <SelectField label="Play Button Level" value={playButtonLevel} onChange={setPlayButtonLevel} options={["none", "silver", "gold", "diamond"]} />

        {/* Payout Info */}
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-sm font-semibold text-foreground mb-3">Payout Information</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <InfoRow label="bKash" value={payoutInfo.bkash_number || "—"} />
            <InfoRow label="Nagad" value={payoutInfo.nagad_number || "—"} />
            <InfoRow label="PayPal" value={payoutInfo.paypal_email || "—"} />
            <InfoRow label="Binance" value={payoutInfo.binance_id || "—"} />
            <InfoRow label="Bank" value={payoutInfo.bank_name ? `${payoutInfo.bank_name} - ${payoutInfo.bank_account_number || ""}` : "—"} />
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between rounded-lg border border-border bg-secondary/30 px-3 py-2">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-foreground font-mono text-xs">{value}</span>
  </div>
);

const AdminPasswordReset = ({ userId }: { userId: string | undefined }) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleReset = async () => {
    if (!userId) return;
    if (!newPassword || newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.functions.invoke("admin-reset-password", {
        body: { user_id: userId, new_password: newPassword },
      });
      if (error) throw error;
      toast.success("Password updated successfully");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Failed to reset password");
    }
    setSaving(false);
  };

  return (
    <div>
      <h2 className="font-heading text-xl font-bold text-foreground mb-6">Reset Password</h2>
      <div className="space-y-5 max-w-md">
        <Field label="New Password" value={newPassword} onChange={setNewPassword} type="password" />
        <Field label="Confirm Password" value={confirmPassword} onChange={setConfirmPassword} type="password" />
        <button
          onClick={handleReset}
          disabled={saving}
          className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Updating..." : "Update Password"}
        </button>
      </div>
    </div>
  );
};

const TabPlaceholder = ({ title, description }: { title: string; description: string }) => (
  <div>
    <h2 className="font-heading text-xl font-bold text-foreground mb-4">{title}</h2>
    <div className="rounded-lg border border-dashed border-border bg-secondary/50 p-8 text-center">
      <p className="text-muted-foreground text-sm">{description}</p>
      <p className="text-xs text-muted-foreground mt-2">Settings available for this user</p>
    </div>
  </div>
);

export default AdminUserEdit;
