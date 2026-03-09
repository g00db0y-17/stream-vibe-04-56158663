import { Home, Flame, Clock, ThumbsUp, Film, Music, Gamepad2, BookOpen, Trophy, Settings, LayoutDashboard, Shield, Zap, ListVideo, Brain, ShoppingCart, GraduationCap, Users, Crown, ShoppingBag } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

interface SidebarProps {
  open: boolean;
}

const mainLinks = [
  { icon: Home, label: "Home", href: "/" },
  { icon: Zap, label: "Shorts", href: "/shorts" },
  { icon: Flame, label: "Trending", href: "/trending" },
  { icon: Clock, label: "Watch Later", href: "/watch-later" },
  { icon: ListVideo, label: "Playlists", href: "/playlists" },
  { icon: ThumbsUp, label: "Liked Videos", href: "/?category=All" },
  { icon: Brain, label: "Mood Feed", href: "/mood-feed" },
  { icon: ShoppingBag, label: "Points Store", href: "/points-store" },
  { icon: ShoppingCart, label: "Marketplace", href: "/marketplace" },
  { icon: GraduationCap, label: "Courses", href: "/courses" },
  { icon: GraduationCap, label: "Learning", href: "/learning" },
  { icon: Users, label: "Collaborate", href: "/collaboration" },
  { icon: Crown, label: "Membership", href: "/membership" },
];

const categoryLinks = [
  { icon: Film, label: "Cooking", href: "/?category=Cooking" },
  { icon: Music, label: "Music", href: "/?category=Music" },
  { icon: Gamepad2, label: "Gaming", href: "/?category=Gaming" },
  { icon: BookOpen, label: "Education", href: "/?category=Education" },
  { icon: Trophy, label: "Sports", href: "/?category=Sports" },
  { icon: Flame, label: "Tech", href: "/?category=Tech" },
  { icon: Home, label: "Travel", href: "/?category=Travel" },
  { icon: Film, label: "Nature", href: "/?category=Nature" },
];

const Sidebar = ({ open }: SidebarProps) => {
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/" && !location.search;
    return location.pathname + location.search === href;
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm lg:hidden" />
      )}

      <aside
        className={cn(
          "fixed left-0 top-14 z-40 flex h-[calc(100vh-3.5rem)] w-60 flex-col gap-1 overflow-y-auto border-r border-border bg-background px-2 py-3 transition-transform duration-300 scrollbar-hide",
          open ? "translate-x-0" : "-translate-x-full lg:w-[72px] lg:translate-x-0"
        )}
      >
        <nav className="flex flex-col gap-0.5">
          {mainLinks.map((link) => (
            <Link
              key={link.label}
              to={link.href}
              className={cn(
                "flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <link.icon className="h-5 w-5 shrink-0" />
              <span className={cn("truncate", !open && "lg:hidden")}>{link.label}</span>
            </Link>
          ))}
        </nav>

        {/* User links */}
        {user && (
          <>
            <div className={cn("my-2 border-t border-border", !open && "lg:mx-2")} />
            <div className={cn("px-3 pb-1", !open && "lg:hidden")}>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">You</span>
            </div>
            <nav className="flex flex-col gap-0.5">
              <Link
                to={`/channel/${user.id}`}
                className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Film className="h-5 w-5 shrink-0" />
                <span className={cn("truncate", !open && "lg:hidden")}>Your Channel</span>
              </Link>
              <Link
                to="/studio"
                className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <LayoutDashboard className="h-5 w-5 shrink-0" />
                <span className={cn("truncate", !open && "lg:hidden")}>Studio</span>
              </Link>
            </nav>
          </>
        )}

        <div className={cn("my-2 border-t border-border", !open && "lg:mx-2")} />

        <div className={cn("px-3 pb-1", !open && "lg:hidden")}>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Categories</span>
        </div>
        <nav className="flex flex-col gap-0.5">
          {categoryLinks.map((link) => (
            <Link
              key={link.label}
              to={link.href}
              className={cn(
                "flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <link.icon className="h-5 w-5 shrink-0" />
              <span className={cn("truncate", !open && "lg:hidden")}>{link.label}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto px-3 py-3">
          <Link
            to="/studio/settings"
            className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <Settings className="h-5 w-5 shrink-0" />
            <span className={cn("truncate", !open && "lg:hidden")}>Settings</span>
          </Link>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
