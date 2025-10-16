import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Zap, CreditCard, LogOut, RefreshCw } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

interface SubscriptionGuardProps {
  children: ReactNode;
  feature?: string;
}

const SubscriptionGuard = ({ children, feature = "esta funcionalidade" }: SubscriptionGuardProps) => {
  const { subscription, openCustomerPortal, createCheckoutSession, signOut, checkSubscription, loading } = useAuth();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshSubscription = async () => {
    setIsRefreshing(true);
    try {
      const result = await checkSubscription();
      console.log('Manual refresh result:', result);
      
      if (result?.subscribed) {
        toast.success("Assinatura ativada com sucesso!");
        // Força reload para aplicar em todas as páginas
        setTimeout(() => {
          window.location.href = '/professor';
        }, 500);
      } else {
        toast.error("Assinatura ainda não encontrada. Verifique com o administrador.");
        setIsRefreshing(false);
      }
    } catch (error) {
      toast.error("Erro ao verificar assinatura");
      setIsRefreshing(false);
    }
  };

  const handleManageSubscription = async () => {
    try {
      // Primeiro tenta abrir o portal
      const result = await openCustomerPortal();
      
      if (result?.url) {
        window.open(result.url, '_blank');
      } else if (result?.needsCheckout) {
        // Se o usuário não tem cliente Stripe, cria um checkout
        const checkoutResult = await createCheckoutSession();
        if (checkoutResult?.url) {
          window.location.href = checkoutResult.url;
        }
      } else {
        toast.error("Não foi possível obter o link do portal");
      }
    } catch (error: any) {
      console.error("Portal error:", error);
      
      // Se o erro indica que precisa de checkout, redireciona
      if (error?.message?.includes("No customer found")) {
        try {
          const checkoutResult = await createCheckoutSession();
          if (checkoutResult?.url) {
            window.location.href = checkoutResult.url;
          }
        } catch (checkoutError) {
          toast.error("Erro ao criar sessão de checkout");
        }
      } else {
        toast.error("Erro ao abrir portal de assinatura. Tente novamente.");
      }
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  // Mostrar loading enquanto verifica a assinatura APENAS se não houver cache
  if (loading && subscription === null) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Verificando assinatura...</p>
        </div>
      </div>
    );
  }

  // Se tiver assinatura ativa (incluindo período de teste), mostra o conteúdo
  if (subscription?.subscribed) {
    return <>{children}</>;
  }

  // Se não tiver assinatura, mostra bloqueio
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md border-destructive/50">
        <CardHeader>
          <div className="flex justify-end mb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </Button>
          </div>
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
          </div>
          <CardTitle className="text-center text-xl">
            Assinatura Necessária
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-center text-muted-foreground">
            Para acessar {feature}, você precisa de uma assinatura ativa do PowerTreino.
          </p>

          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-3">
            <div className="flex items-start gap-2">
              <Zap className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">7 dias grátis</p>
                <p className="text-xs text-muted-foreground">
                  Teste todos os recursos sem custo
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CreditCard className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">R$ 19,90/mês</p>
                <p className="text-xs text-muted-foreground">
                  Alunos ilimitados • Cancele quando quiser
                </p>
              </div>
            </div>
          </div>

          <Button 
            variant="hero" 
            className="w-full"
            onClick={handleManageSubscription}
          >
            Ativar Assinatura
          </Button>

          <Button 
            variant="outline" 
            className="w-full"
            onClick={handleRefreshSubscription}
            disabled={isRefreshing}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? "Verificando..." : "Verificar Assinatura Novamente"}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Seus alunos não pagam nada. Eles acessam gratuitamente através do seu convite.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionGuard;
