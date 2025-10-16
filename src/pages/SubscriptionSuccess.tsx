import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Zap, ArrowRight } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";

const SubscriptionSuccess = () => {
  const navigate = useNavigate();
  const { checkSubscription } = useAuth();

  useEffect(() => {
    // Verificar status da assinatura após pagamento
    checkSubscription();
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5" />
      
      <Card className="w-full max-w-2xl relative border-primary/20">
        <CardHeader className="text-center space-y-4 pb-8">
          <div className="flex justify-center">
            <Logo size="lg" showText={false} />
          </div>
          <div className="flex justify-center">
            <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle className="h-12 w-12 text-primary" />
            </div>
          </div>
          <div>
            <CardTitle className="text-3xl mb-2">Pagamento Confirmado!</CardTitle>
            <p className="text-muted-foreground">
              Sua assinatura foi ativada com sucesso
            </p>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Zap className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold mb-1">7 dias grátis ativados</h3>
                <p className="text-sm text-muted-foreground">
                  Você tem 7 dias para explorar todos os recursos do PowerTreino sem custo algum.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold mb-1">Acesso completo liberado</h3>
                <p className="text-sm text-muted-foreground">
                  Todas as funcionalidades da plataforma estão disponíveis para você agora.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold">Próximos passos:</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                Complete seu perfil nas configurações
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                Cadastre seus primeiros alunos
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                Crie blocos de treino personalizados
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                Comece a acompanhar o progresso dos seus alunos
              </li>
            </ul>
          </div>

          <div className="pt-4 space-y-3">
            <Button 
              variant="hero" 
              className="w-full"
              onClick={() => navigate("/professor")}
            >
              Ir para o Dashboard
              <ArrowRight className="h-5 w-5" />
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              Após 7 dias, será cobrado R$ 19,90/mês. Cancele quando quiser.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionSuccess;
