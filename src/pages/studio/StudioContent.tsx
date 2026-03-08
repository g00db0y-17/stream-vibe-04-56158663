import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Globe, Lock, Ban, Filter, Trash2, CheckSquare, Square,
  Loader2, MoreVertical, Eye, ThumbsUp, MessageSquare, Calendar
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

type ContentTab = "videos" | "shorts" | "playlists";

interface VideoRow {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  status: string;
  views: number;
  likes: number;
  created_at: string;
  category: string;
  comments_count?: number;
}

const StudioContent = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<ContentTab>("videos");
  const [items, setItems] = useState<VideoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});

  const fetchContent = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setSelected(new Set());

    if (tab === "videos") {
      const { data } = await supabase
        .from("videos")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      const vids = data || [];
      setItems(vids);

      // Fetch comment counts
      if (vids.length > 0) {
        const ids = vids.map((v) => v.id);
        const { data: comments } = await supabase
          .from("video_comments")
          .select("video_id")
          .in("video_id", ids);
        const counts: Record<string, number> = {};
        (comments || []).forEach((c) => {
          counts[c.video_id] = (counts[c.video_id] || 0) + 1;
        });
        setCommentCounts(counts);
      }
    } else if (tab === "shorts") {
      const { data } = await supabase
        .from("shorts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setItems(
        (data || []).map((s) => ({
          ...s,
          comments_count: 0,
        }))
      );
      setCommentCounts({});
    } else if (tab === "playlists") {
      const { data } = await supabase
        .from("playlists")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setItems(
        (data || []).map((p) => ({
          id: p.id,
          title: p.title,
          description: p.description,
          thumbnail_url: null,
          duration: null,
          status: p.is_public ? "published" : "draft",
          views: 0,
          likes: 0,
          created_at: p.created_at,
          category: "",
        }))
      );
      setCommentCounts({});
    }

    setLoading(false);
  }, [user, tab]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const toggleVisibility = async (item: VideoRow) => {
    const newStatus = item.status === "published" ? "draft" : "published";
    const table = tab === "shorts" ? "shorts" : tab === "playlists" ? "playlists" : "videos";

    if (tab === "playlists") {
      const { error } = await supabase
        .from("playlists")
        .update({ is_public: newStatus === "published" })
        .eq("id", item.id);
      if (error) return toast.error("Failed to update");
    } else {
      const { error } = await supabase
        .from(table)
        .update({ status: newStatus })
        .eq("id", item.id);
      if (error) return toast.error("Failed to update");
    }

    setItems((prev) =>
      prev.map((v) => (v.id === item.id ? { ...v, status: newStatus } : v))
    );
    toast.success(newStatus === "published" ? "Set to Public" : "Set to Private");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this?")) return;
    const table = tab === "shorts" ? "shorts" : tab === "playlists" ? "playlists" : "videos";
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      setItems((prev) => prev.filter((v) => v.id !== id));
      setSelected((prev) => { const n = new Set(prev); n.delete(id); return n; });
      toast.success("Deleted successfully");
    }
  };

  const bulkDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} items?`)) return;
    const table = tab === "shorts" ? "shorts" : tab === "playlists" ? "playlists" : "videos";
    const { error } = await supabase.from(table).delete().in("id", Array.from(selected));
    if (error) {
      toast.error("Failed to delete");
    } else {
      setItems((prev) => prev.filter((v) => !selected.has(v.id)));
      setSelected(new Set());
      toast.success("Deleted successfully");
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((v) => v.id)));
    }
  };

  const filtered = items.filter((v) =>
    filterText ? v.title.toLowerCase().includes(filterText.toLowerCase()) : true
  );

  const getVisibilityInfo = (status: string) => {
    if (status === "published") return { icon: Globe, label: "Public", color: "text-emerald-400" };
    if (status === "removed") return { icon: Ban, label: "Removed", color: "text-destructive" };
    return { icon: Lock, label: "Private", color: "text-amber-400" };
  };

  const getLikeRatio = (likes: number, views: number) => {
    if (views === 0) return { pct: 100, text: "100.0%" };
    const pct = Math.min(100, (likes / Math.max(views * 0.1, 1)) * 100);
    return { pct: Math.round(pct * 10) / 10, text: `${(Math.round(pct * 10) / 10).toFixed(1)}%` };
  };

  const TABS: { key: ContentTab; label: string }[] = [
    { key: "videos", label: "Videos" },
    { key: "shorts", label: "Shorts" },
    { key: "playlists", label: "Playlists" },
  ];

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Channel content</h1>

      {/* Tabs */}
      <div className="mt-4 flex gap-6 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`pb-3 text-sm font-medium transition-colors ${
              tab === t.key
                ? "border-b-2 border-foreground text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className="mt-4 flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm flex-1 max-w-xs">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Filter"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="bg-transparent outline-none text-foreground placeholder:text-muted-foreground w-full"
          />
        </div>
        {selected.size > 0 && (
          <button
            onClick={bulkDelete}
            className="flex items-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/20 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Delete ({selected.size})
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-muted-foreground">
          <p>No {tab} found</p>
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground text-xs">
                <th className="pb-2 pr-2 font-medium w-8">
                  <button onClick={toggleSelectAll} className="text-muted-foreground hover:text-foreground">
                    {selected.size === filtered.length && filtered.length > 0 ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th className="pb-2 pr-4 font-medium">{tab === "playlists" ? "Playlist" : "Video"}</th>
                <th className="pb-2 pr-4 font-medium hidden sm:table-cell">Visibility</th>
                {tab !== "playlists" && (
                  <th className="pb-2 pr-4 font-medium hidden lg:table-cell">Restrictions</th>
                )}
                <th className="pb-2 pr-4 font-medium hidden md:table-cell">
                  <span className="flex items-center gap-1">Date <Calendar className="h-3 w-3" /></span>
                </th>
                {tab !== "playlists" && (
                  <>
                    <th className="pb-2 pr-4 font-medium text-right">Views</th>
                    <th className="pb-2 pr-4 font-medium text-right hidden lg:table-cell">Comments</th>
                    <th className="pb-2 font-medium text-right hidden xl:table-cell">Likes (vs. dislikes)</th>
                  </>
                )}
                <th className="pb-2 font-medium w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => {
                const vis = getVisibilityInfo(v.status);
                const VisIcon = vis.icon;
                const ratio = getLikeRatio(v.likes, v.views);
                const commCount = commentCounts[v.id] || 0;

                return (
                  <tr key={v.id} className="border-b border-border/30 hover:bg-secondary/30 transition-colors group">
                    <td className="py-2.5 pr-2">
                      <button onClick={() => toggleSelect(v.id)} className="text-muted-foreground hover:text-foreground">
                        {selected.has(v.id) ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary">
                          {v.thumbnail_url ? (
                            <img src={v.thumbnail_url} alt={v.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full bg-muted" />
                          )}
                          {v.duration && (
                            <span className="absolute bottom-1 right-1 rounded bg-background/90 px-1 py-0.5 text-[10px] font-medium text-foreground">
                              {v.duration}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 max-w-[280px]">
                          <Link
                            to={tab === "playlists" ? `/playlist/${v.id}` : `/watch/${v.id}`}
                            className="line-clamp-1 font-medium text-foreground hover:text-primary text-sm"
                          >
                            {v.title}
                          </Link>
                          {v.description && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground leading-tight">
                              {v.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 hidden sm:table-cell">
                      <button
                        onClick={() => toggleVisibility(v)}
                        className={`flex items-center gap-1.5 text-xs font-medium ${vis.color} hover:opacity-80 transition-opacity`}
                      >
                        <VisIcon className="h-3.5 w-3.5" />
                        {vis.label}
                      </button>
                    </td>
                    {tab !== "playlists" && (
                      <td className="py-2.5 pr-4 hidden lg:table-cell text-xs text-muted-foreground">
                        None
                      </td>
                    )}
                    <td className="py-2.5 pr-4 hidden md:table-cell">
                      <div className="text-xs text-muted-foreground">
                        <div>{new Date(v.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div>
                        <div className="text-[10px]">{v.status === "published" ? "Published" : "Uploaded"}</div>
                      </div>
                    </td>
                    {tab !== "playlists" && (
                      <>
                        <td className="py-2.5 pr-4 text-right text-xs text-muted-foreground">
                          {v.views.toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-4 text-right text-xs text-muted-foreground hidden lg:table-cell">
                          {commCount}
                        </td>
                        <td className="py-2.5 text-right hidden xl:table-cell">
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-xs text-muted-foreground">{ratio.text}</span>
                            <span className="text-[10px] text-muted-foreground">{v.likes} likes</span>
                            <div className="h-1 w-20 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${ratio.pct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </>
                    )}
                    <td className="py-2.5">
                      <button
                        onClick={() => handleDelete(v.id)}
                        className="rounded-full p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all hover:bg-destructive/20 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudioContent;
