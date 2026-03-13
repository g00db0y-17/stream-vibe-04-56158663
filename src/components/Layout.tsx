import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAntiPiracy } from "@/hooks/useAntiPiracy";
import Header from "./Header";
import Sidebar from "./Sidebar";
import SupportChat from "./SupportChat";

interface LayoutProps {
  children: React.ReactNode;
  fullWidth?: boolean;
}

const Layout = ({ children, fullWidth = false }: LayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useAntiPiracy();

  return (
    <div className="min-h-screen bg-background">
      <Header onMenuToggle={() => setSidebarOpen((v) => !v)} />
      <Sidebar open={sidebarOpen} />
      <main
        className={cn(
          "pt-14 transition-all duration-300",
          "lg:pl-[72px]",
          sidebarOpen && "lg:pl-60"
        )}
      >
        {children}
      </main>

      {/* Close sidebar on mobile by tapping overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Support Chat Widget */}
      <SupportChat />
    </div>
  );
};

export default Layout;
