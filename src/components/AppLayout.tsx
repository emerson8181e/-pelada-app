import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Trophy, LogOut, Home, Users, BarChart3, Crown, Shield, User as UserIcon } from "lucide-react";
import { ReactNode } from "react";

export const AppLayout = ({ children }: { children: ReactNode }) => {
  const { signOut, isCeo, isAdminTime, isJogador, user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  const links = [
    { to: "/", label: "Início", icon: Home },
    isCeo && { to: "/ceo", label: "CEO", icon: Crown },
    isAdminTime && { to: "/admin", label: "Meu Time", icon: Shield },
    isJogador && { to: "/jogador", label: "Jogador", icon: UserIcon },
  ].filter(Boolean) as { to: string; label: string; icon: any }[];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur">
        <div className="container max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow">
              <Trophy className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-black text-lg tracking-tight">PELADA</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {links.map((l) => {
              const active = loc.pathname === l.to || (l.to !== "/" && loc.pathname.startsWith(l.to));
              return (
                <Link key={l.to} to={l.to}>
                  <Button variant={active ? "secondary" : "ghost"} size="sm" className="gap-2">
                    <l.icon className="w-4 h-4" />{l.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-sm text-muted-foreground truncate max-w-[160px]">{user?.email}</span>
            <Button variant="ghost" size="icon" onClick={async () => { await signOut(); nav("/login"); }}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <nav className="md:hidden border-t border-border/50 flex overflow-x-auto">
          {links.map((l) => {
            const active = loc.pathname === l.to;
            return (
              <Link key={l.to} to={l.to} className={`flex-1 min-w-[80px] flex flex-col items-center gap-1 py-2 text-xs ${active ? "text-primary" : "text-muted-foreground"}`}>
                <l.icon className="w-4 h-4" />{l.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="container max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
};
