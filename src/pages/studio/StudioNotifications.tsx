import { useState, useEffect, useCallback } from "react";
import { Video, MessageCircle, Heart, Users, Check, Trash2, Bell, Loader2, BellOff } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  related_id: string | null;
  created_at: string;
}

interface NotifSettings {
  new_videos: boolean;
  live_streams: boolean;
  comments: boolean;
  replies: boolean;
  likes: boolean;
  subscribers: boolean;
  community: boolean;
  push_enabled: boolean;
  email_digest: boolean;
}

const defaultSettings: NotifSettings = {
  new_videos: true,
  live_streams: true,
  comments: true,
  replies: true,
  likes: true,
  subscribers: true,
  community: true,
  push_enabled: true,
  email_digest: false,
};

const typeIcon: Record<string, typeof Video> = {
  video: Video,
  comment: MessageCircle,
  like: Heart,
  subscriber: Users,
};

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

const StudioNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<NotifSettings>(defaultSettings);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) setNotifications(data);
    setLoading(false);
  }, [user]);

  const fetchSettings = useCallback(async () => {
    if (!user) return;
    setSettingsLoading(true);
    const { data } = await supabase
      .from("notification_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (data) {
      setSettings({
        new_videos: data.new_videos,
        live_streams: data.live_streams,
        comments: data.comments,
        replies: data.replies,
        likes: data.likes,
        subscribers: data.subscribers,
        community: data.community,
        push_enabled: data.push_enabled,
        email_digest: data.email_digest,
      });
    }
    setSettingsLoading(false);
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    fetchSettings();
  }, [fetchNotifications, fetchSettings]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("notifications-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev]);
          toast.info((payload.new as Notification).title);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const markAllRead = async () => {
    if (!user) return;
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (!error) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read");
    }
  };

  const markRead = async (id: string) => {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (!error) {
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
    }
  };

  const deleteNotification = async (id: string) => {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (!error) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const clearAll = async () => {
    if (!user || notifications.length === 0) return;
    const { error } = await supabase.from("notifications").delete().eq("user_id", user.id);
    if (!error) {
      setNotifications([]);
      toast.success("All notifications cleared");
    }
  };

  const updateSetting = async (key: keyof NotifSettings, value: boolean) => {
    if (!user) return;
    setSettings((p) => ({ ...p, [key]: value }));
    setSavingSettings(true);

    const newSettings = { ...settings, [key]: value };

    const { error } = await supabase
      .from("notification_settings")
      .upsert({
        user_id: user.id,
        ...newSettings,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });

    if (error) {
      toast.error("Failed to save setting");
      setSettings((p) => ({ ...p, [key]: !value }));
    }
    setSavingSettings(false);
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const renderNotification = (n: Notification, showActions = true) => {
    const Icon = typeIcon[n.type] || Bell;
    return (
      <div
        key={n.id}
        className={`flex items-start gap-3 rounded-xl border p-4 transition-colors group ${
          n.is_read ? "border-border bg-card" : "border-primary/30 bg-primary/5"
        }`}
      >
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
          n.is_read ? "bg-secondary" : "bg-primary/10"
        }`}>
          <Icon className={`h-5 w-5 ${n.is_read ? "text-muted-foreground" : "text-primary"}`} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{n.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{n.message}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</p>
        </div>
        {showActions && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {!n.is_read && (
              <button onClick={() => markRead(n.id)} className="p-1 hover:bg-secondary rounded" title="Mark read">
                <Check className="h-3.5 w-3.5 text-primary" />
              </button>
            )}
            <button onClick={() => deleteNotification(n.id)} className="p-1 hover:bg-destructive/10 rounded" title="Delete">
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </button>
          </div>
        )}
        {!n.is_read && <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
      </div>
    );
  };

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Smart Notifications</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your notification preferences</p>

      <Tabs defaultValue="all" className="mt-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="all">All Notifications</TabsTrigger>
          <TabsTrigger value="unread">
            Unread {unreadCount > 0 && <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">{unreadCount}</span>}
          </TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4 space-y-2">
          <div className="flex justify-end gap-3 mb-3">
            <button onClick={markAllRead} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
              <Check className="h-3 w-3" /> Mark all read
            </button>
            <button onClick={clearAll} className="flex items-center gap-1.5 text-xs text-destructive hover:underline">
              <Trash2 className="h-3 w-3" /> Clear all
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center py-12 rounded-xl border border-border">
              <BellOff className="h-12 w-12 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">No notifications yet</p>
              <p className="text-xs text-muted-foreground">You'll see activity here when it happens</p>
            </div>
          ) : (
            notifications.map((n) => renderNotification(n))
          )}
        </TabsContent>

        <TabsContent value="unread" className="mt-4 space-y-2">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.filter((n) => !n.is_read).length === 0 ? (
            <div className="flex flex-col items-center py-12 rounded-xl border border-border">
              <Check className="h-12 w-12 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">All caught up!</p>
              <p className="text-xs text-muted-foreground">No unread notifications</p>
            </div>
          ) : (
            notifications.filter((n) => !n.is_read).map((n) => renderNotification(n))
          )}
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          {settingsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">Notification Preferences</h3>
                {savingSettings && <span className="text-xs text-muted-foreground">Saving...</span>}
              </div>
              {([
                { key: "new_videos", label: "New videos from subscriptions" },
                { key: "live_streams", label: "Live stream alerts" },
                { key: "comments", label: "Comment notifications" },
                { key: "replies", label: "Reply notifications" },
                { key: "likes", label: "Like milestones" },
                { key: "subscribers", label: "New subscribers" },
                { key: "community", label: "Community post updates" },
                { key: "push_enabled", label: "Push notifications" },
                { key: "email_digest", label: "Daily email digest" },
              ] as { key: keyof NotifSettings; label: string }[]).map((item) => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{item.label}</span>
                  <Switch
                    checked={settings[item.key]}
                    onCheckedChange={(v) => updateSetting(item.key, v)}
                  />
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StudioNotifications;
