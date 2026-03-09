import { useState, useEffect, useCallback } from "react";
import { Search, Menu, Upload, Bell, User, X, LogIn, LogOut, LayoutDashboard, Shield, Download, Mic, BarChart3, Eye, Users, History, Clock, ListVideo, HardDrive, DollarSign, Settings, CreditCard, TrendingUp, MessageSquare, Heart, Radio, UserCog, Pencil, Lock, Mail, Fingerprint, Smartphone, MonitorSmartphone, LogOut as LogOutAll, ChevronRight, Video, Check, Plus, PlaySquare, Wifi, FileEdit } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import VoiceControl from "@/components/VoiceControl";
import VoiceSearchModal from "@/components/VoiceSearchModal";
import GamificationWidget from "@/components/GamificationWidget";
import DailyRewardWidget from "@/components/DailyRewardWidget";
import CurrencySelector from "@/components/CurrencySelector";
import { useAdvancedFeatures } from "@/hooks/useAdvancedFeatures";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { supabase } from "@/integrations/supabase/client";

interface HeaderProps {
  onMenuToggle: () => void;
}

const Header = ({ onMenuToggle }: HeaderProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { features } = useAdvancedFeatures();
  const { canAccessAdmin } = useAdminAccess(user?.id);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setNotifLoading(true);
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    if (data) setNotifications(data);
    setNotifLoading(false);
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Realtime
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("header-notifs")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, (payload) => {
        setNotifications((prev) => [payload.new as any, ...prev].slice(0, 10));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const markAllRead = async () => {
    if (!user) return;
    const ids = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (ids.length === 0) return;
    await supabase.from("notifications").update({ is_read: true }).in("id", ids);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  const notifIcon = (type: string) => {
    if (type === "video") return <Video className="h-4 w-4 text-primary" />;
    if (type === "comment") return <MessageSquare className="h-4 w-4 text-primary" />;
    if (type === "like") return <Heart className="h-4 w-4 text-primary" />;
    if (type === "subscriber") return <Users className="h-4 w-4 text-primary" />;
    return <Bell className="h-4 w-4 text-primary" />;
  };

  const handleVoiceCommand = (command: string, value?: string) => {
    if (command === "search" && value) {
      setSearchQuery(value);
      navigate(`/?search=${encodeURIComponent(value)}`);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex h-14 items-center justify-between gap-2 border-b border-border bg-background/95 px-3 backdrop-blur-md md:px-6">
      {/* Left */}
      <div className="flex items-center gap-2 md:gap-4">
        <button onClick={onMenuToggle} className="rounded-full p-2 transition-colors hover:bg-secondary" aria-label="Menu">
          <Menu className="h-5 w-5 text-foreground" />
        </button>
        <Link to="/" className="flex items-center gap-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <span className="font-heading text-sm font-extrabold text-primary-foreground">S</span>
          </div>
          <span className="hidden font-heading text-lg font-bold text-foreground sm:inline">
            Stream<span className="text-primary">Vault</span>
          </span>
        </Link>
      </div>

      {/* Center – Search */}
      <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 items-center md:flex">
        <div className="flex flex-1 items-center overflow-hidden rounded-full border border-border bg-secondary">
          <input
            type="text"
            placeholder="Search videos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button type="submit" className="flex h-10 w-14 items-center justify-center border-l border-border bg-muted transition-colors hover:bg-surface-hover">
            <Search className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setVoiceSearchOpen(true)}
          className="ml-2 flex h-10 w-10 items-center justify-center rounded-full bg-secondary hover:bg-muted transition-colors"
          title="Voice Search"
        >
          <Mic className="h-4 w-4 text-muted-foreground" />
        </button>
      </form>

      {/* Voice Search Modal */}
      <VoiceSearchModal open={voiceSearchOpen} onClose={() => setVoiceSearchOpen(false)} />

      {/* Voice Control */}
      <VoiceControl onCommand={handleVoiceCommand} enabled={features.voice_control} />

      {/* Daily Reward Widget */}
      <DailyRewardWidget />

      {/* Gamification Widget */}
      <GamificationWidget enabled={features.gamification} />

      {/* Currency Selector */}
      <CurrencySelector />

      {/* Mobile search toggle */}
      <button onClick={() => setSearchOpen(!searchOpen)} className="rounded-full p-2 transition-colors hover:bg-secondary md:hidden">
        <Search className="h-5 w-5 text-foreground" />
      </button>

      {/* Right */}
      <div className="flex items-center gap-1">
        {user ? (
          <>
            <Link
              to="/install"
              className="hidden items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:flex"
            >
              <Download className="h-4 w-4" />
              App Download
            </Link>
            {/* Create dropdown */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setCreateOpen(!createOpen)}
                className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover"
              >
                <Plus className="h-4 w-4" />
                Create
              </button>
              {createOpen && <div className="fixed inset-0 z-40" onClick={() => setCreateOpen(false)} />}
              <AnimatePresence>
                {createOpen ? (
                  <motion.div
                    key="create-menu"
                    initial={{ opacity: 0, y: -5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -5, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 z-50 w-48 rounded-xl border border-border bg-card p-1.5 shadow-xl"
                  >
                    <Link
                      to="/upload"
                      onClick={() => setCreateOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors"
                    >
                      <PlaySquare className="h-4 w-4 text-muted-foreground" />
                      Upload video
                    </Link>
                    <button
                      onClick={() => {
                        setCreateOpen(false);
                        navigate("/studio/premiere");
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors"
                    >
                      <Wifi className="h-4 w-4 text-muted-foreground" />
                      Go live
                    </button>
                    <Link
                      to="/studio/community-posts"
                      onClick={() => setCreateOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors"
                    >
                      <FileEdit className="h-4 w-4 text-muted-foreground" />
                      Create post
                    </Link>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) fetchNotifications(); }}
                className="relative rounded-full p-2 transition-colors hover:bg-secondary"
              >
                <Bell className="h-5 w-5 text-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute right-0 top-10 z-50 w-80 rounded-xl border border-border bg-popover shadow-lg"
                  >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button onClick={markAllRead} className="text-[10px] text-primary hover:underline flex items-center gap-1">
                            <Check className="h-3 w-3" /> Mark all read
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifLoading ? (
                        <div className="flex justify-center py-8">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center py-8">
                          <Bell className="h-8 w-8 text-muted-foreground" />
                          <p className="mt-2 text-xs text-muted-foreground">No notifications</p>
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`flex items-start gap-3 px-4 py-3 border-b border-border/50 last:border-0 transition-colors hover:bg-secondary/50 ${
                              !n.is_read ? "bg-primary/5" : ""
                            }`}
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 mt-0.5">
                              {notifIcon(n.type)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-foreground leading-snug">{n.title}</p>
                              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{n.message}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">{timeAgo(n.created_at)}</p>
                            </div>
                            {!n.is_read && <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                          </div>
                        ))
                      )}
                    </div>
                    <div className="border-t border-border p-2">
                      <Link
                        to="/studio/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block w-full rounded-lg py-2 text-center text-xs font-medium text-primary hover:bg-secondary"
                      >
                        View all notifications
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {/* Profile menu */}
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary transition-opacity hover:opacity-90"
              >
                <span className="text-xs font-bold text-primary-foreground">
                  {(user.email || "U")[0].toUpperCase()}
                </span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute right-0 top-10 z-50 w-72 max-h-[80vh] overflow-y-auto rounded-xl border border-border bg-popover shadow-lg scrollbar-thin"
                  >
                    {/* User info */}
                    <div className="flex items-center gap-3 border-b border-border px-4 py-3 sticky top-0 bg-popover z-10">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {(user.email || "U")[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{user.email}</p>
                        <Link to={`/channel/${user.id}`} className="text-xs text-primary hover:underline" onClick={() => setMenuOpen(false)}>
                          View your channel
                        </Link>
                      </div>
                    </div>

                    <div className="p-1.5">
                      {/* Core */}
                      <Link to={`/channel/${user.id}`} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
                        <User className="h-4 w-4 text-muted-foreground" /> Your Channel
                      </Link>
                      <Link to="/studio" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
                        <LayoutDashboard className="h-4 w-4 text-muted-foreground" /> Studio
                      </Link>
                      {canAccessAdmin && (
                        <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary">
                          <Shield className="h-4 w-4 text-muted-foreground" /> Admin Panel
                        </Link>
                      )}

                      {/* Analytics */}
                      <div className="mt-1 border-t border-border pt-1">
                        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Analytics</p>
                        <Link to="/studio/analytics" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <BarChart3 className="h-4 w-4 text-muted-foreground" /> Channel Analytics
                        </Link>
                        <Link to="/studio/content" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Eye className="h-4 w-4 text-muted-foreground" /> Video Performance
                        </Link>
                        <Link to="/studio/community" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Users className="h-4 w-4 text-muted-foreground" /> Audience Insights
                        </Link>
                      </div>

                      {/* Library */}
                      <div className="mt-1 border-t border-border pt-1">
                        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Library</p>
                        <Link to="/watch-later" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Clock className="h-4 w-4 text-muted-foreground" /> Watch Later
                        </Link>
                        <Link to="/playlists" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <ListVideo className="h-4 w-4 text-muted-foreground" /> Saved Playlists
                        </Link>
                        <Link to="/install" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <HardDrive className="h-4 w-4 text-muted-foreground" /> Downloaded Videos
                        </Link>
                      </div>

                      {/* Earnings */}
                      <div className="mt-1 border-t border-border pt-1">
                        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Earnings</p>
                        <Link to="/studio/monetization" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <DollarSign className="h-4 w-4 text-muted-foreground" /> Earnings Dashboard
                        </Link>
                        <Link to="/studio/monetization" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Settings className="h-4 w-4 text-muted-foreground" /> Monetization Settings
                        </Link>
                        <Link to="/studio/monetization" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <CreditCard className="h-4 w-4 text-muted-foreground" /> Withdrawal Requests
                        </Link>
                        <Link to="/studio/analytics" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <TrendingUp className="h-4 w-4 text-muted-foreground" /> Revenue Analytics
                        </Link>
                      </div>

                      {/* Notifications */}
                      <div className="mt-1 border-t border-border pt-1">
                        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Notifications</p>
                        <Link to="/studio/community" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <MessageSquare className="h-4 w-4 text-muted-foreground" /> New Comments
                        </Link>
                        <Link to="/studio/community" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Users className="h-4 w-4 text-muted-foreground" /> Followers
                        </Link>
                        <Link to="/studio/analytics" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Heart className="h-4 w-4 text-muted-foreground" /> Video Likes
                        </Link>
                        <Link to="/studio/community" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Radio className="h-4 w-4 text-muted-foreground" /> Live Alerts
                        </Link>
                      </div>

                      {/* Account Settings */}
                      <div className="mt-1 border-t border-border pt-1">
                        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Account</p>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <UserCog className="h-4 w-4 text-muted-foreground" /> Profile Settings
                        </Link>
                        <Link to="/studio/customization" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Pencil className="h-4 w-4 text-muted-foreground" /> Edit Profile
                        </Link>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Lock className="h-4 w-4 text-muted-foreground" /> Change Password
                        </Link>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Mail className="h-4 w-4 text-muted-foreground" /> Email Preferences
                        </Link>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Fingerprint className="h-4 w-4 text-muted-foreground" /> Privacy Settings
                        </Link>
                      </div>

                      {/* Security */}
                      <div className="mt-1 border-t border-border pt-1">
                        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Security</p>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <MonitorSmartphone className="h-4 w-4 text-muted-foreground" /> Active Devices
                        </Link>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <History className="h-4 w-4 text-muted-foreground" /> Login History
                        </Link>
                        <Link to="/studio/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-foreground hover:bg-secondary">
                          <Smartphone className="h-4 w-4 text-muted-foreground" /> Two-Factor Auth
                        </Link>
                      </div>

                      {/* Sign out */}
                      <div className="mt-1 border-t border-border pt-1">
                        <button
                          onClick={() => { handleSignOut(); setMenuOpen(false); }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                        >
                          <LogOut className="h-4 w-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </Link>
        )}
      </div>

      {/* Mobile search bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute inset-x-0 top-14 border-b border-border bg-background p-3 md:hidden"
          >
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <input
                autoFocus
                type="text"
                placeholder="Search videos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 rounded-full bg-secondary px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="rounded-full p-2 hover:bg-secondary">
                <X className="h-5 w-5 text-foreground" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Click outside to close menu */}
      {menuOpen && <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />}
    </header>
  );
};

export default Header;
