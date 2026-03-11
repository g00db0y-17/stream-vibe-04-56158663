import { useEffect, useState, useMemo, useRef } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, Film, DollarSign, Shield, HeadphonesIcon, Menu, Settings,
  CreditCard, Globe, Video, Clapperboard, FileText, Grid3x3, Star, Palette,
  Wrench, BarChart3, FileStack, Map, Smartphone, Database, ChevronDown, ChevronRight,
  X, Home, Bell, BadgeCheck, Brain, Zap, ShieldCheck, Music, Rocket, Search, Sparkles, Monitor, TrendingUp, Heart, Play, Languages, GraduationCap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminAccess } from "@/hooks/useAdminAccess";

interface NavItem {
  icon: any;
  label: string;
  href?: string;
  children?: { label: string; href: string }[];
}

const adminLinks: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
  {
    icon: Settings, label: "Settings", children: [
      { label: "General Settings", href: "/admin/settings" },
      { label: "Platform Config", href: "/admin/settings/platform" },
    ]
  },
  {
    icon: CreditCard, label: "Payments & Ads", children: [
      { label: "Payment Configuration", href: "/admin/payments/config" },
      { label: "Advertisement Settings", href: "/admin/ads" },
      { label: "Manage Bank Receipts", href: "/admin/payments/receipts" },
      { label: "Manage Video Ads", href: "/admin/ads/video" },
      { label: "Manage Website Ads", href: "/admin/ads/website" },
      { label: "Manage User Ads", href: "/admin/ads/users" },
      { label: "Payment Requests", href: "/admin/payments/requests" },
      { label: "Manage Currencies", href: "/admin/payments/currencies" },
      { label: "Earnings", href: "/admin/monetization" },
      { label: "Withdrawal Requests", href: "/admin/payments/withdrawals" },
    ]
  },
  { icon: Globe, label: "Languages", href: "/admin/languages" },
  {
    icon: Users, label: "Users", children: [
      { label: "Manage Users", href: "/admin/users" },
      { label: "Affiliates Settings", href: "/admin/users/affiliates" },
      { label: "Manage Custom Profile Fields", href: "/admin/users/profile-fields" },
      { label: "Manage Verification Requests", href: "/admin/users/verification" },
      { label: "Manage Monetization Requests", href: "/admin/users/monetization-requests" },
      { label: "Banned Users", href: "/admin/users/banned" },
      { label: "User Roles & Permissions", href: "/admin/users/roles" },
      { label: "User Activity Logs", href: "/admin/users/activity" },
      { label: "User Reports", href: "/admin/users/reports" },
    ]
  },
  {
    icon: Film, label: "Videos", children: [
      { label: "Manage Videos", href: "/admin/videos" },
      { label: "Manage Video Comments", href: "/admin/videos/comments" },
      { label: "Import Videos", href: "/admin/videos/import" },
    ]
  },
  {
    icon: Clapperboard, label: "Movies", children: [
      { label: "Manage Movies", href: "/admin/movies" },
      { label: "Manage Categories", href: "/admin/movies/categories" },
    ]
  },
  {
    icon: Video, label: "Shorts / Reels", children: [
      { label: "Manage Shorts", href: "/admin/shorts" },
      { label: "Manage Short Comments", href: "/admin/shorts/comments" },
      { label: "Shorts Settings", href: "/admin/shorts/settings" },
    ]
  },
  {
    icon: FileText, label: "Articles", children: [
      { label: "Create New Article", href: "/admin/articles/create" },
      { label: "Manage Articles", href: "/admin/articles" },
    ]
  },
  {
    icon: Grid3x3, label: "Categories", children: [
      { label: "Manage Categories", href: "/admin/categories" },
      { label: "Manage Sub Categories", href: "/admin/categories/sub" },
    ]
  },
  {
    icon: Star, label: "Pro System", children: [
      { label: "Pro Plans", href: "/admin/pro" },
      { label: "Subscriptions", href: "/admin/pro/subscriptions" },
    ]
  },
  {
    icon: Palette, label: "Design", children: [
      { label: "Themes", href: "/admin/design/themes" },
      { label: "Update Website Design", href: "/admin/design/update" },
      { label: "Custom Design", href: "/admin/design/custom" },
    ]
  },
  {
    icon: Wrench, label: "Tools", children: [
      { label: "Manage Announcements", href: "/admin/tools/announcements" },
      { label: "Ban Users", href: "/admin/tools/ban-users" },
      { label: "Manage Activities", href: "/admin/tools/activities" },
      { label: "Mass Notifications", href: "/admin/tools/notifications" },
      { label: "Manage Invitation Keys", href: "/admin/tools/invitation-keys" },
      { label: "Users Invitation", href: "/admin/tools/users-invitation" },
      { label: "Auto Subscribe", href: "/admin/tools/auto-subscribe" },
      { label: "Auto Delete Videos", href: "/admin/tools/auto-delete" },
      { label: "Clean Dead Videos", href: "/admin/tools/clean-dead" },
      { label: "Newsletter", href: "/admin/tools/newsletter" },
      { label: "Maintenance Mode", href: "/admin/tools/maintenance" },
    ]
  },
  { icon: BarChart3, label: "Reports", href: "/admin/reports" },
  { icon: Shield, label: "Copyright", href: "/admin/copyright" },
  { icon: HeadphonesIcon, label: "Support", href: "/admin/support" },
  { icon: FileStack, label: "Pages", href: "/admin/pages" },
  { icon: Map, label: "Sitemap", href: "/admin/sitemap" },
  {
    icon: Smartphone, label: "Mobile & API Settings", children: [
      { label: "Manage API Access Keys", href: "/admin/api" },
      { label: "Push Notifications System", href: "/admin/api/push-notifications" },
    ]
  },
  { icon: Database, label: "Backup", href: "/admin/backup" },
  { icon: Brain, label: "AI Features", href: "/admin/ai-settings" },
  { icon: Zap, label: "Advanced Features", href: "/admin/advanced-features" },
  { icon: Languages, label: "AI Dubbing", href: "/admin/ai-dubbing" },
  {
    icon: ShieldCheck, label: "Security", children: [
      { label: "Security Settings", href: "/admin/security" },
      { label: "Activity Logs", href: "/admin/security/activity-logs" },
      { label: "Device Management", href: "/admin/security/devices" },
    ]
  },
  { icon: Music, label: "Audio Library", href: "/admin/audio-library" },
  { icon: Rocket, label: "Next-Gen Features", href: "/admin/nextgen-features" },
  { icon: Sparkles, label: "Creator & Engagement", href: "/admin/creator-features" },
  { icon: Clapperboard, label: "Studio Management", href: "/admin/studio-management" },
  { icon: Rocket, label: "Boost Campaigns", href: "/admin/boost-campaigns" },
  { icon: Zap, label: "Ecosystem Features", href: "/admin/ecosystem-features" },
  {
    icon: Monitor, label: "Platform Management", children: [
      { label: "Management Toggles", href: "/admin/platform-management" },
      { label: "Mobile App API", href: "/admin/mobile-api" },
      { label: "Categories & Tags", href: "/admin/category-tags" },
      { label: "Report & Moderation", href: "/admin/report-moderation" },
      { label: "Platform Health", href: "/admin/health-dashboard" },
    ]
  },
  { icon: TrendingUp, label: "Growth Features", href: "/admin/growth-features" },
  { icon: Heart, label: "Engagement Systems", href: "/admin/engagement-systems" },
  { icon: Play, label: "Video Player Manager", href: "/admin/player-manager" },
  { icon: GraduationCap, label: "Course Management", children: [
    { label: "Manage Courses", href: "/admin/course-management" },
    { label: "Course Enrollment Payments", href: "/admin/course-payments" },
  ] },
];

const AdminLayout = () => {
  const { user, loading: authLoading } = useAuth();
  const { canAccessAdmin, loading: accessLoading } = useAdminAccess(user?.id);
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Flatten all nav items for search
  const allLinks = useMemo(() => {
    const links: { label: string; href: string; parent?: string; icon: any }[] = [];
    adminLinks.forEach((item) => {
      if (item.children) {
        item.children.forEach((child) => {
          links.push({ label: child.label, href: child.href, parent: item.label, icon: item.icon });
        });
      } else if (item.href) {
        links.push({ label: item.label, href: item.href, icon: item.icon });
      }
    });
    return links;
  }, []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return allLinks.filter(
      (l) => l.label.toLowerCase().includes(q) || (l.parent && l.parent.toLowerCase().includes(q))
    );
  }, [searchQuery, allLinks]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    if (!accessLoading && !canAccessAdmin) {
      navigate("/");
    }
  }, [user, authLoading, accessLoading, canAccessAdmin, navigate]);

  // Auto-expand parent if child is active
  useEffect(() => {
    adminLinks.forEach((link) => {
      if (link.children?.some((c) => location.pathname === c.href)) {
        setExpanded((prev) => prev.includes(link.label) ? prev : [...prev, link.label]);
      }
    });
  }, [location.pathname]);

  const toggleExpand = (label: string) => {
    setExpanded((prev) => prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]);
  };

  const isActive = (href?: string) => href && location.pathname === href;
  const isChildActive = (item: NavItem) => item.children?.some((c) => location.pathname === c.href);

  if (authLoading || accessLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!canAccessAdmin) return null;

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive">
              <span className="font-heading text-sm font-extrabold text-destructive-foreground">SV</span>
            </div>
            <span className="font-heading text-base font-bold text-foreground">Admin Panel</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* Search */}
        <div className="px-3 py-2 border-b border-border">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search options..."
              className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            )}
          </div>
          {searchResults.length > 0 && (
            <div className="mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
              {searchResults.map((r) => (
                <Link
                  key={r.href}
                  to={r.href}
                  onClick={() => { setSearchQuery(""); setSidebarOpen(false); }}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 text-xs transition-colors hover:bg-secondary",
                    location.pathname === r.href ? "bg-primary/10 text-primary" : "text-foreground"
                  )}
                >
                  <r.icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="font-medium truncate">{r.label}</p>
                    {r.parent && <p className="text-[10px] text-muted-foreground">{r.parent}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
          {searchQuery && searchResults.length === 0 && (
            <p className="mt-1.5 px-2 py-2 text-[10px] text-muted-foreground text-center">No results found</p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3 scrollbar-thin">
          {adminLinks.map((link) => (
            <div key={link.label}>
              {link.children ? (
                <>
                  <button
                    onClick={() => toggleExpand(link.label)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isChildActive(link)
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <link.icon className="h-4.5 w-4.5 shrink-0" />
                      {link.label}
                    </span>
                    {expanded.includes(link.label)
                      ? <ChevronDown className="h-4 w-4" />
                      : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {expanded.includes(link.label) && (
                    <div className="ml-7 mt-1 space-y-0.5 border-l border-border pl-3">
                      {link.children.map((child) => (
                        <Link
                          key={child.href}
                          to={child.href}
                          onClick={() => setSidebarOpen(false)}
                          className={cn(
                            "block rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                            location.pathname === child.href
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to={link.href!}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive(link.href)
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <link.icon className="h-4.5 w-4.5 shrink-0" />
                  {link.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-3">
          <Link to="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted-foreground hover:text-foreground">
            <Home className="h-4 w-4" /> Back to Site
          </Link>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-background/60 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center gap-3 border-b border-border px-4">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="rounded-full p-2 hover:bg-secondary lg:hidden">
            <Menu className="h-5 w-5 text-foreground" />
          </button>
          <div className="flex-1">
            <span className="text-sm font-semibold text-foreground">
              Welcome back, <span className="text-primary">{user?.email?.split("@")[0]}</span>
            </span>
          </div>
          <button className="relative rounded-full p-2 hover:bg-secondary">
            <Bell className="h-5 w-5 text-muted-foreground" />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive" />
          </button>
          <Link to="/admin/settings" className="rounded-full p-2 hover:bg-secondary">
            <Settings className="h-5 w-5 text-muted-foreground" />
          </Link>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
