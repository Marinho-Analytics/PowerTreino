import { ReactNode, useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dumbbell, TrendingUp, MessageSquare, User, LogOut, Settings } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { getInitials, capitalizeWords } from "@/lib/textUtils";

interface StudentLayoutProps {
  children: ReactNode;
}

const StudentLayout = ({ children }: StudentLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, profile, user } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    const loadAvatar = async () => {
      if (!user) return;
      const { data } = await supabase
        .from("students")
        .select("avatar_url")
        .eq("user_id", user.id)
        .single();
      
      if (data?.avatar_url) {
        setAvatarUrl(data.avatar_url);
      }
    };
    loadAvatar();
  }, [user]);

  const menuItems = [
    { icon: Dumbbell, label: "Início", path: "/aluno" },
    { icon: Dumbbell, label: "Treinos", path: "/aluno/treinos" },
    { icon: TrendingUp, label: "Progresso", path: "/aluno/progresso" },
    { icon: MessageSquare, label: "Mensagens", path: "/aluno/mensagens" },
    { icon: User, label: "Perfil", path: "/aluno/perfil" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-4">
            <Avatar className="h-8 w-8">
              <AvatarImage src={avatarUrl} className="object-cover" />
              <AvatarFallback>
                {getInitials(profile?.full_name || "")}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground">
              {capitalizeWords(profile?.full_name || "")}
            </span>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-border bg-card/50">
        <div className="container mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Button
                  key={item.path}
                  variant={isActive ? "default" : "ghost"}
                  className="flex-shrink-0"
                  onClick={() => navigate(item.path)}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
};

export default StudentLayout;
