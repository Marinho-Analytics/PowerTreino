import { ReactNode, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, Dumbbell, TrendingUp, MessageSquare, LayoutDashboard, LogOut, Wrench, Settings, Zap, CreditCard, AlertTriangle, CheckCircle } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";
import { getInitials, capitalizeWords } from "@/lib/textUtils";
import { toast } from "sonner";

interface ProfessorLayoutProps {
  children: ReactNode;
}

const ProfessorLayout = ({ children }: ProfessorLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, profile, subscription, openCustomerPortal } = useAuth();

  const handleManageSubscription = async () => {
    try {
      const { url } = await openCustomerPortal();
      window.open(url, '_blank');
    } catch (error) {
      toast.error("Erro ao abrir portal de assinatura");
    }
  };

  const getSubscriptionBadge = () => {
    if (!subscription?.subscribed) {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" />
          Sem Assinatura
        </Badge>
      );
    }
    
    if (subscription.onTrial) {
      return (
        <Badge className="bg-primary/10 text-primary border-primary/20 flex items-center gap-1">
          <Zap className="h-3 w-3" />
          Período Teste
        </Badge>
      );
    }
    
    return (
      <Badge className="bg-green-500/10 text-green-500 border-green-500/20 flex items-center gap-1">
        <CheckCircle className="h-3 w-3" />
        Assinatura Ativa
      </Badge>
    );
  };

  const getSubscriptionEndDate = () => {
    if (!subscription?.subscription_end) return null;
    const endDate = new Date(subscription.subscription_end);
    return endDate.toLocaleDateString('pt-BR');
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/professor" },
    { icon: Users, label: "Alunos", path: "/professor/alunos" },
    { icon: Wrench, label: "Exercícios", path: "/professor/exercicios" },
    { icon: Dumbbell, label: "Treinos", path: "/professor/treinos" },
    { icon: TrendingUp, label: "Progresso", path: "/professor/progresso" },
    { icon: MessageSquare, label: "Feedbacks", path: "/professor/feedbacks" },
    { icon: Settings, label: "Configurações", path: "/professor/configuracoes" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-4">
            {getSubscriptionBadge()}
            <Button
              variant="outline"
              size="sm"
              onClick={handleManageSubscription}
              className="hidden sm:flex"
            >
              <CreditCard className="mr-2 h-4 w-4" />
              Gerenciar Assinatura
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarImage src={profile?.avatar_url || ""} className="object-cover" />
              <AvatarFallback>
                {getInitials(profile?.full_name || "")}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground hidden md:block">
              {capitalizeWords(profile?.full_name || "")}
            </span>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Subscription Alert */}
      {!subscription?.subscribed && (
        <Alert className="m-4 border-destructive/50 bg-destructive/10">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <AlertDescription className="flex items-center justify-between">
            <span className="text-destructive">
              Sua assinatura está inativa. Algumas funcionalidades podem estar limitadas.
            </span>
            <Button 
              variant="destructive" 
              size="sm"
              onClick={handleManageSubscription}
            >
              Ativar Agora
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {subscription?.onTrial && (
        <Alert className="m-4 border-primary/50 bg-primary/10">
          <Zap className="h-4 w-4 text-primary" />
          <AlertDescription className="text-primary">
            Você está no período de teste grátis! Aproveite até {getSubscriptionEndDate()}.
          </AlertDescription>
        </Alert>
      )}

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

export default ProfessorLayout;
