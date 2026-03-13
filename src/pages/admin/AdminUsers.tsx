import { useState, useEffect } from "react";
import { Search, Pencil, Trash2, Grid3x3, BadgeCheck, ChevronUp, ChevronDown, Home, Users, X, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";

interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  is_verified: boolean;
  created_at: string;
  bio: string | null;
}

type SortField = "id" | "display_name" | "created_at";
type SortDir = "asc" | "desc";

const AdminUsers = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [permUser, setPermUser] = useState<UserProfile | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const [usersRes, rolesRes, bansRes] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("*"),
        supabase.from("channel_bans").select("*").eq("is_active", true),
      ]);
      setUsers(usersRes.data || []);
      
      const roleMap: Record<string, string> = {};
      (rolesRes.data || []).forEach((r: any) => { roleMap[r.user_id] = r.role; });
      setRoles(roleMap);
      
      setLoading(false);
    };
    fetchData();
  }, []);

  // Generate a consistent fake IP from user_id
  const generateIP = (uid: string) => {
    const hash = uid.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return `${(hash % 200) + 10}.${(hash * 3) % 256}.${(hash * 7) % 256}.${(hash * 13) % 256}`;
  };

  const getStatus = (userId: string) => {
    return "Active"; // Could check bans table for banned status
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronDown className="h-3 w-3 opacity-30" />;
    return sortDir === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map(u => u.id)));
    }
  };

  const handleDelete = async (userId: string, displayName: string | null) => {
    if (!confirm(`Delete user "${displayName || "Unknown"}"? This action cannot be undone.`)) return;

    const { error } = await supabase.functions.invoke("admin-delete-user", {
      body: { user_id: userId },
    });

    if (!error) {
      const deletedProfileIds = users.filter((u) => u.user_id === userId).map((u) => u.id);
      setUsers((prev) => prev.filter((u) => u.user_id !== userId));
      setRoles((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
      setSelected((prev) => {
        const next = new Set(prev);
        for (const id of deletedProfileIds) next.delete(id);
        return next;
      });
      toast.success("User deleted permanently");
    } else {
      toast.error(error.message || "Failed to delete user");
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    // Upsert role
    const { error } = await supabase.from("user_roles").upsert(
      { user_id: userId, role: newRole } as any,
      { onConflict: "user_id,role" }
    );
    if (!error) {
      setRoles({ ...roles, [userId]: newRole });
      toast.success("Permissions updated");
    }
  };

  const filtered = users
    .filter(u => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (
        u.display_name?.toLowerCase().includes(s) ||
        u.user_id.toLowerCase().includes(s) ||
        u.id.toLowerCase().includes(s)
      );
    })
    .filter(u => {
      if (memberFilter === "all") return true;
      if (memberFilter === "verified") return u.is_verified;
      if (memberFilter === "admin") return roles[u.user_id] === "admin";
      if (memberFilter === "moderator") return roles[u.user_id] === "moderator";
      if (memberFilter === "editor") return roles[u.user_id] === "editor";
      return true;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortField === "id") cmp = a.id.localeCompare(b.id);
      if (sortField === "display_name") cmp = (a.display_name || "").localeCompare(b.display_name || "");
      if (sortField === "created_at") cmp = a.created_at.localeCompare(b.created_at);
      return sortDir === "asc" ? cmp : -cmp;
    });

  const onlineCount = 0; // Placeholder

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
      <h1 className="font-heading text-2xl font-bold text-foreground">Manage Users</h1>
      <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
        <Home className="h-3.5 w-3.5" />
        <span>Admin Panel</span>
        <span>›</span>
        <Users className="h-3.5 w-3.5" />
        <span>Users</span>
        <span>›</span>
        <Link to="/admin/users" className="text-primary hover:underline">Manage Users</Link>
      </div>

      {/* Card */}
      <div className="mt-6 rounded-xl border border-border bg-card">
        {/* Card Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Manage & Edit Users ({onlineCount} Online Users)
          </h2>
          <button className="rounded-lg border border-border px-4 py-1.5 text-sm text-muted-foreground hover:bg-muted">
            All
          </button>
        </div>

        {/* Search & Filters */}
        <div className="border-b border-border px-6 py-4">
          <p className="mb-3 text-sm text-muted-foreground">
            Search for ID, Keyword, E-mail, Username, First Name, Last Name
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm text-foreground focus:outline-none"
            >
              <option value="all">All Members</option>
              <option value="verified">Verified</option>
              <option value="admin">Admins</option>
              <option value="moderator">Moderators</option>
              <option value="editor">Editors</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm text-foreground focus:outline-none"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="banned">Banned</option>
            </select>
            <button
              onClick={() => {}}
              className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Search
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={toggleAll}
                    className="rounded border-border"
                  />
                </th>
                <th
                  className="px-4 py-3 cursor-pointer select-none"
                  onClick={() => handleSort("id")}
                >
                  <div className="flex items-center gap-1">
                    ID <SortIcon field="id" />
                  </div>
                </th>
                <th
                  className="px-4 py-3 cursor-pointer select-none"
                  onClick={() => handleSort("display_name")}
                >
                  <div className="flex items-center gap-1">
                    Username <SortIcon field="display_name" />
                  </div>
                </th>
                <th className="px-4 py-3">E-mail</th>
                <th className="px-4 py-3">IP Address</th>
                <th className="px-4 py-3">Joined</th>
                <th
                  className="px-4 py-3 cursor-pointer select-none"
                  onClick={() => handleSort("created_at")}
                >
                  <div className="flex items-center gap-1">
                    Status <SortIcon field="created_at" />
                  </div>
                </th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, idx) => (
                <tr
                  key={u.id}
                  className={`border-b border-border transition-colors hover:bg-muted/30 ${
                    idx % 2 === 0 ? "bg-card" : "bg-secondary/30"
                  }`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(u.id)}
                      onChange={() => toggleSelect(u.id)}
                      className="rounded border-border"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {u.id.slice(0, 6)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
                        {u.avatar_url ? (
                          <img src={u.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          (u.display_name || "U")[0].toUpperCase()
                        )}
                      </div>
                      <span className="font-medium text-foreground">
                        {u.display_name || "Unknown"}
                      </span>
                      {u.is_verified && <BadgeCheck className="h-4 w-4 text-blue-400" />}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {u.user_id.slice(0, 8)}...@user
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {generateIP(u.user_id)}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-green-400">Active</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/admin/users/edit/${u.user_id}`)}
                        className="flex items-center gap-1 rounded bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/80"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(u.user_id, u.display_name)}
                        className="flex items-center gap-1 rounded bg-destructive/20 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/30"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                      {(roles[u.user_id] === "admin" || roles[u.user_id] === "moderator" || roles[u.user_id] === "editor" || u.is_verified) && (
                        <button
                          onClick={() => setPermUser(u)}
                          className="flex items-center gap-1 rounded bg-accent/20 px-2.5 py-1 text-xs font-medium text-accent-foreground hover:bg-accent/30"
                        >
                          <Grid3x3 className="h-3 w-3" />
                          Permissions
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border px-6 py-3 text-xs text-muted-foreground">
          <span>{filtered.length} users total</span>
          <span>{selected.size} selected</span>
        </div>
      </div>

      {/* Permissions Modal */}
      {permUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60" onClick={() => setPermUser(null)}>
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Shield className="h-5 w-5 text-primary" />
                <h2 className="font-heading text-lg font-bold text-foreground">User Permissions</h2>
              </div>
              <button onClick={() => setPermUser(null)} className="rounded-full p-1 hover:bg-secondary">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="flex items-center gap-3 mb-5 rounded-lg bg-secondary p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-sm font-bold text-primary">
                {permUser.avatar_url ? (
                  <img src={permUser.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  (permUser.display_name || "U")[0].toUpperCase()
                )}
              </div>
              <div>
                <p className="font-medium text-foreground">{permUser.display_name || "Unknown"}</p>
                <p className="text-xs text-muted-foreground">Current role: <span className="font-semibold text-primary capitalize">{roles[permUser.user_id] || "user"}</span></p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground mb-2">Assign Role</p>
              {(["user", "editor", "moderator", "admin"] as const).map((role) => (
                <button
                  key={role}
                  onClick={async () => {
                    await handleRoleChange(permUser.user_id, role);
                    setPermUser(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                    roles[permUser.user_id] === role
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-secondary text-foreground hover:bg-muted"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    <span className="capitalize">{role}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {role === "admin" ? "Full access to everything" : role === "moderator" ? "Can moderate content & users" : role === "editor" ? "Can manage and review content" : "Standard user permissions"}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-2">
              <p className="text-sm font-medium text-foreground mb-2">Verification</p>
              <button
                onClick={async () => {
                  const { error } = await supabase.from("profiles").update({ is_verified: !permUser.is_verified } as any).eq("user_id", permUser.user_id);
                  if (!error) {
                    setUsers((prev) => prev.map((u) => u.user_id === permUser.user_id ? { ...u, is_verified: !permUser.is_verified } : u));
                    setPermUser({ ...permUser, is_verified: !permUser.is_verified });
                    toast.success(permUser.is_verified ? "Verified badge removed" : "✅ Verified badge added");
                  }
                }}
                className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                  permUser.is_verified
                    ? "border-blue-500 bg-blue-500/10 text-blue-400"
                    : "border-border bg-secondary text-foreground hover:bg-muted"
                }`}
              >
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4" />
                  <span>{permUser.is_verified ? "Remove Verified Badge" : "Give Verified Badge"}</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
