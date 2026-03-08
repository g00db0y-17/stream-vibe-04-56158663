import { useState, useEffect } from "react";
import { User, Shield, ShieldCheck, Home, Users, Search, Save, Loader2, Crown, PenTool } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const roleOptions = [
  { key: "user", label: "User", icon: User, color: "text-blue-400", bg: "bg-blue-500", description: "Basic user with standard access — can view, like, comment, upload videos." },
  { key: "editor", label: "Editor", icon: PenTool, color: "text-cyan-400", bg: "bg-cyan-500", description: "Can edit and manage content, review submissions, and help keep content quality high." },
  { key: "moderator", label: "Moderator", icon: Shield, color: "text-yellow-400", bg: "bg-yellow-500", description: "Can moderate comments, ban users, review reports, manage content." },
  { key: "admin", label: "Admin", icon: ShieldCheck, color: "text-red-400", bg: "bg-red-500", description: "Full administrative access — manage users, settings, payments, analytics." },
];

const permissionsList: Record<string, { label: string; enabled: boolean }[]> = {
  user: [
    { label: "View videos", enabled: true },
    { label: "Like & comment", enabled: true },
    { label: "Upload videos", enabled: true },
    { label: "Manage own channel", enabled: true },
    { label: "Subscribe to channels", enabled: true },
    { label: "Moderate content", enabled: false },
    { label: "Ban users", enabled: false },
    { label: "Admin dashboard", enabled: false },
  ],
  editor: [
    { label: "View videos", enabled: true },
    { label: "Like & comment", enabled: true },
    { label: "Upload videos", enabled: true },
    { label: "Edit and manage videos", enabled: true },
    { label: "Review content quality", enabled: true },
    { label: "Moderate comments", enabled: false },
    { label: "Ban users", enabled: false },
    { label: "Full admin access", enabled: false },
  ],
  moderator: [
    { label: "View videos", enabled: true },
    { label: "Like & comment", enabled: true },
    { label: "Upload videos", enabled: true },
    { label: "Moderate comments", enabled: true },
    { label: "Ban users", enabled: true },
    { label: "Review reports", enabled: true },
    { label: "Manage content", enabled: true },
    { label: "Full admin access", enabled: false },
  ],
  admin: [
    { label: "Full platform access", enabled: true },
    { label: "Manage users & roles", enabled: true },
    { label: "Manage settings", enabled: true },
    { label: "Manage payments", enabled: true },
    { label: "View analytics", enabled: true },
    { label: "System configuration", enabled: true },
    { label: "Ban/Unban users", enabled: true },
    { label: "Manage monetization", enabled: true },
  ],
};

interface UserProfile {
  user_id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
}

const AdminRoles = () => {
  const [selectedRole, setSelectedRole] = useState("user");
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<(UserProfile & { currentRole: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [roleChanges, setRoleChanges] = useState<Record<string, string>>({});

  const searchUsers = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    const q = `%${searchQuery.trim()}%`;
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name, username, avatar_url")
      .or(`display_name.ilike.${q},username.ilike.${q}`)
      .limit(20);

    if (profiles && profiles.length > 0) {
      const userIds = profiles.map((p) => p.user_id);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", userIds);

      const roleMap: Record<string, string> = {};
      roles?.forEach((r) => { roleMap[r.user_id] = r.role; });

      setUsers(profiles.map((p) => ({
        ...p,
        currentRole: roleMap[p.user_id] || "user",
      })));
    } else {
      setUsers([]);
      toast.error("কোনো ইউজার পাওয়া যায়নি");
    }
    setLoading(false);
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    setSavingUserId(userId);
    try {
      if (newRole === "user") {
        // Remove role entry (default is user)
        await supabase.from("user_roles").delete().eq("user_id", userId);
      } else {
        // Check if role exists
        const { data: existing } = await supabase
          .from("user_roles")
          .select("id")
          .eq("user_id", userId)
          .maybeSingle();

        if (existing) {
          await supabase.from("user_roles").update({ role: newRole as any }).eq("user_id", userId);
        } else {
          await supabase.from("user_roles").insert({ user_id: userId, role: newRole as any });
        }
      }

      setUsers((prev) =>
        prev.map((u) => u.user_id === userId ? { ...u, currentRole: newRole } : u)
      );
      setRoleChanges((prev) => {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      });
      toast.success("Role আপডেট হয়েছে!");
    } catch (error: any) {
      toast.error(error?.message || "Role আপডেট করতে সমস্যা হয়েছে");
    }
    setSavingUserId(null);
  };

  const getRoleBadge = (role: string) => {
    const r = roleOptions.find((o) => o.key === role);
    if (!r) return null;
    return (
      <span className={`inline-flex items-center gap-1 rounded-full ${r.bg}/20 px-2.5 py-0.5 text-xs font-semibold ${r.color}`}>
        <r.icon className="h-3 w-3" />
        {r.label}
      </span>
    );
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Manage User Permissions</h1>
      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
        <Home className="h-3.5 w-3.5" />
        <span>Admin Panel</span>
        <span>›</span>
        <Users className="h-3.5 w-3.5" />
        <span>Users</span>
        <span>›</span>
        <span className="text-primary">Manage Permissions</span>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Role Overview */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-heading text-lg font-bold text-foreground mb-4">Role Overview</h2>

          {/* Role selector */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {roleOptions.map((role) => {
              const isActive = selectedRole === role.key;
              return (
                <button
                  key={role.key}
                  onClick={() => setSelectedRole(role.key)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 px-4 py-5 transition-all ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                      : "border-border bg-secondary text-muted-foreground hover:border-muted-foreground/50"
                  }`}
                >
                  <role.icon className={`h-8 w-8 ${isActive ? "text-primary-foreground" : role.color}`} />
                  <span className={`text-sm font-semibold ${isActive ? "text-primary-foreground" : "text-foreground"}`}>
                    {role.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Role description */}
          <div className="rounded-lg border border-border bg-secondary/50 p-4 mb-4">
            <p className="text-sm text-muted-foreground">
              {roleOptions.find((r) => r.key === selectedRole)?.description}
            </p>
          </div>

          {/* Permissions list */}
          <h3 className="text-sm font-semibold text-foreground mb-3">Permissions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {permissionsList[selectedRole]?.map((perm, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-2">
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  perm.enabled ? "bg-emerald-500/20 text-emerald-400" : "bg-destructive/20 text-destructive"
                }`}>
                  {perm.enabled ? "✓" : "✕"}
                </span>
                <span className={`text-xs ${perm.enabled ? "text-foreground" : "text-muted-foreground line-through"}`}>
                  {perm.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Assign Role to Users */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-heading text-lg font-bold text-foreground mb-4">Assign Role to Users</h2>

          {/* Search */}
          <div className="flex gap-2 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name or username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchUsers()}
                className="w-full rounded-lg border border-border bg-secondary pl-10 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <button
              onClick={searchUsers}
              disabled={loading}
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
            </button>
          </div>

          {/* User list */}
          {users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Users className="h-12 w-12 mb-3 opacity-30" />
              <p className="text-sm">ইউজার সার্চ করুন role পরিবর্তন করতে</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {users.map((user) => {
                const pendingRole = roleChanges[user.user_id];
                const displayRole = pendingRole || user.currentRole;
                const hasChange = pendingRole && pendingRole !== user.currentRole;

                return (
                  <div key={user.user_id} className="flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-3">
                    {/* Avatar */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary font-bold text-sm">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} className="h-10 w-10 rounded-full object-cover" alt="" />
                      ) : (
                        (user.display_name?.[0] || "U").toUpperCase()
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {user.display_name || "Unknown"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        @{user.username || "no-username"}
                      </p>
                      <div className="mt-1">{getRoleBadge(user.currentRole)}</div>
                    </div>

                    {/* Role selector + Save */}
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={displayRole}
                        onChange={(e) => setRoleChanges((prev) => ({ ...prev, [user.user_id]: e.target.value }))}
                        className="rounded-lg border border-border bg-secondary px-2 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {roleOptions.map((r) => (
                          <option key={r.key} value={r.key}>{r.label}</option>
                        ))}
                      </select>
                      {hasChange && (
                        <button
                          onClick={() => updateUserRole(user.user_id, pendingRole)}
                          disabled={savingUserId === user.user_id}
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                        >
                          {savingUserId === user.user_id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Save className="h-3 w-3" />
                          )}
                        </button>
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
  );
};

export default AdminRoles;
