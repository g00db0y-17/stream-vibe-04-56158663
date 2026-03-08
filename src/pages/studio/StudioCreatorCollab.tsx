import { useState, useEffect } from "react";
import { Users, Search, Send, UserPlus, Film, Loader2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const StudioCreatorCollab = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<"discover" | "requests" | "projects">("discover");
  const [loading, setLoading] = useState(true);
  const [creators, setCreators] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("profiles").select("user_id, display_name, username, avatar_url, bio, is_verified").limit(20);
      // Filter out self
      setCreators((data || []).filter(p => p.user_id !== user?.id));
      setLoading(false);
    };
    load();
  }, [user]);

  const handleSendRequest = (creatorId: string, name: string) => {
    setSentRequests(prev => new Set(prev).add(creatorId));
    toast.success(`Collaboration request sent to ${name}!`);
  };

  const filtered = creators.filter(c => {
    const q = searchQuery.toLowerCase();
    return (c.display_name || "").toLowerCase().includes(q) || (c.username || "").toLowerCase().includes(q);
  });

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Users className="h-6 w-6 text-primary" /> Creator Collaboration
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Find collaborators and create content together</p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {(["discover", "requests", "projects"] as const).map((t) => (
          <Button key={t} variant={tab === t ? "default" : "outline"} size="sm" onClick={() => setTab(t)} className="capitalize">
            {t === "discover" && <Search className="h-4 w-4 mr-1" />}
            {t === "requests" && <Send className="h-4 w-4 mr-1" />}
            {t === "projects" && <Film className="h-4 w-4 mr-1" />}
            {t}
          </Button>
        ))}
      </div>

      {tab === "discover" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search creators..." className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2 text-sm text-foreground" />
          </div>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <Users className="mx-auto h-12 w-12 text-muted-foreground/30" />
              <p className="mt-3 text-sm text-muted-foreground">No creators found</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((c) => {
                const sent = sentRequests.has(c.user_id);
                return (
                  <div key={c.user_id} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                      {c.avatar_url ? (
                        <img src={c.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <span>{(c.display_name || "?")[0].toUpperCase()}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground flex items-center gap-1">
                        {c.display_name || c.username || "Creator"}
                        {c.is_verified && <Check className="h-3.5 w-3.5 text-primary" />}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">{c.bio || "No bio"}</p>
                    </div>
                    <Button size="sm" variant={sent ? "secondary" : "default"} disabled={sent}
                      onClick={() => handleSendRequest(c.user_id, c.display_name || "Creator")}>
                      {sent ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-3">
          {sentRequests.size > 0 ? (
            Array.from(sentRequests).map(id => {
              const creator = creators.find(c => c.user_id === id);
              return creator ? (
                <div key={id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground">{creator.display_name || "Creator"}</h3>
                    <p className="text-xs text-muted-foreground">Collaboration Request</p>
                  </div>
                  <span className="rounded-full bg-amber-500/10 text-amber-500 px-2.5 py-0.5 text-xs font-medium">Pending</span>
                </div>
              ) : null;
            })
          ) : (
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <Send className="mx-auto h-12 w-12 text-muted-foreground/30" />
              <p className="mt-3 text-sm text-muted-foreground">No collaboration requests sent yet</p>
            </div>
          )}
        </div>
      )}

      {tab === "projects" && (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <Film className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-3 text-sm text-muted-foreground">No collaborative projects yet</p>
          <p className="text-xs text-muted-foreground mt-1">Start by sending collaboration requests to creators</p>
        </div>
      )}
    </div>
  );
};

export default StudioCreatorCollab;
