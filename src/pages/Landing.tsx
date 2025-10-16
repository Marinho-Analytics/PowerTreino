import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Zap, Users, TrendingUp, Calendar, CheckCircle, Shield, Dumbbell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import heroTrainers from "@/assets/hero-trainers.png";

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Decorative Background Elements - Abstract Curves */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Top Right Curved Lines */}
        <svg
          className="absolute -top-10 -right-10 w-[700px] h-[700px] opacity-30"
          viewBox="0 0 700 700"
          fill="none"
        >
          <path
            d="M 450 50 Q 550 150 500 250 T 480 450 Q 470 550 450 650"
            stroke="hsl(var(--power-yellow))"
            strokeWidth="2"
            fill="none"
          />
          <circle cx="450" cy="50" r="6" fill="hsl(var(--power-yellow))" />
          <circle cx="450" cy="650" r="6" fill="hsl(var(--power-yellow))" />
        </svg>

        {/* Left Side Curved Line */}
        <svg
          className="absolute top-32 -left-32 w-[600px] h-[800px] opacity-20"
          viewBox="0 0 600 800"
          fill="none"
        >
          <path
            d="M 150 100 Q 50 200 100 300 Q 150 400 100 500 Q 50 600 100 700"
            stroke="hsl(var(--power-yellow))"
            strokeWidth="2"
            fill="none"
          />
          <circle cx="150" cy="100" r="5" fill="hsl(var(--power-yellow))" />
          <circle cx="100" cy="700" r="5" fill="hsl(var(--power-yellow))" />
        </svg>

        {/* Bottom Right Wave */}
        <svg
          className="absolute bottom-20 right-10 w-[800px] h-[300px] opacity-25"
          viewBox="0 0 800 300"
          fill="none"
        >
          <path
            d="M 50 150 Q 200 50 350 150 T 650 150 Q 750 150 750 100"
            stroke="hsl(var(--power-yellow))"
            strokeWidth="2.5"
            fill="none"
          />
          <circle cx="50" cy="150" r="7" fill="hsl(var(--power-yellow))" />
        </svg>

        {/* Top Left Small Circles */}
        <svg
          className="absolute top-40 left-20 w-[200px] h-[200px] opacity-15"
          viewBox="0 0 200 200"
        >
          <circle cx="50" cy="50" r="30" stroke="hsl(var(--power-yellow))" strokeWidth="2" fill="none" />
          <circle cx="130" cy="120" r="20" stroke="hsl(var(--power-yellow))" strokeWidth="1.5" fill="none" />
        </svg>

        {/* Center Background Circle - Large */}
        <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] rounded-full border border-primary/10 opacity-30" />
        
        {/* Glow Effects */}
        <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-primary/8 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      </div>

      {/* Header */}
      <header className="border-b border-border backdrop-blur-sm sticky top-0 z-50 bg-background/80 relative">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Logo size="md" />
          <Button variant="outline" onClick={() => navigate("/auth")}>
            Entrar
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-32 z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent" />
        <div className="container mx-auto px-4 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                <Zap className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">A plataforma definitiva para Personal Trainers</span>
              </div>
              
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Eleve seu trabalho a{" "}
                <span className="text-primary">outro nível</span>
              </h1>
              
              <p className="text-xl text-muted-foreground">
                Passe menos tempo em planilhas e mais tempo transformando vidas. 
                Gerencie alunos, crie treinos e acompanhe resultados em um só lugar.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  variant="hero" 
                  onClick={() => navigate("/auth")}
                  className="group"
                >
                  Experimente por 7 dias grátis
                  <Zap className="h-5 w-5 group-hover:animate-pulse" />
                </Button>
                <Button variant="outline" size="lg">
                  Ver demonstração
                </Button>
              </div>
              
              <div className="flex items-center gap-6 pt-4">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-10 w-10 rounded-full bg-secondary border-2 border-background flex items-center justify-center text-xs font-bold"
                    >
                      PT
                    </div>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  <span className="font-bold text-primary">+500</span> Personal Trainers já confiam
                </p>
              </div>
            </div>
            
            <div className="relative flex items-center justify-center">
              {/* Large background circle in yellow/gray tones */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-br from-muted/40 to-muted/10 rounded-full" />
              {/* Yellow glow effect */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/20 rounded-full blur-3xl" />
              <img 
                src={heroTrainers} 
                alt="Personal Trainers Profissionais" 
                className="relative z-10 w-auto h-[500px] object-contain drop-shadow-2xl"
                style={{ mixBlendMode: 'normal' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-card/30 relative z-10">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Tudo que você precisa em uma única plataforma
            </h2>
            <p className="text-xl text-muted-foreground">
              Recursos poderosos para profissionais que buscam excelência
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Users,
                title: "Gestão de Alunos",
                description: "Cadastre, organize e controle o acesso de cada aluno de forma automática"
              },
              {
                icon: Calendar,
                title: "Montador de Treinos",
                description: "Crie e personalize treinos com biblioteca de exercícios e vídeos"
              },
              {
                icon: TrendingUp,
                title: "Acompanhamento",
                description: "Visualize gráficos de evolução, bioimpedância e progresso dos alunos"
              },
              {
                icon: Zap,
                title: "Portal do Aluno",
                description: "Interface exclusiva para seus alunos acessarem treinos e enviarem feedback"
              }
            ].map((feature, i) => (
              <Card key={i} className="bg-card border-primary/10 hover:border-primary/30 transition-all hover:shadow-[0_0_30px_hsl(var(--primary)/0.1)]">
                <CardContent className="p-6 space-y-4">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 relative z-10">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <Card className="relative overflow-hidden border-2 border-primary/30 bg-card">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              
              <CardContent className="p-8 md:p-12 relative">
                <div className="grid md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                      <Zap className="h-4 w-4" />
                      Plano Único
                    </div>
                    
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-bold">R$ 19,90</span>
                        <span className="text-muted-foreground">/mês</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        7 dias grátis • Cancele quando quiser
                      </p>
                    </div>
                    
                    <Button 
                      variant="hero" 
                      className="w-full"
                      onClick={() => navigate("/auth")}
                    >
                      Começar agora
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    {[
                      "Alunos ilimitados",
                      "Biblioteca completa de exercícios",
                      "Acompanhamento de progresso",
                      "Portal exclusivo para alunos",
                      "Suporte prioritário",
                      "Sem taxas escondidas"
                    ].map((benefit, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                        <span className="text-foreground">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-card/30 relative z-10">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12">
            Veja o que nossos clientes dizem
          </h2>
          
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Carlos Silva",
                role: "Personal Trainer",
                text: "A retenção dos meus alunos aumentou 30% depois que comecei a usar o PowerTreino. A plataforma é intuitiva e meus alunos adoram!"
              },
              {
                name: "Ana Paula",
                role: "Personal Trainer",
                text: "Economizo pelo menos 10 horas por semana que gastava montando planilhas. Agora foco 100% no que importa: treinar."
              },
              {
                name: "Roberto Lima",
                role: "Personal Trainer",
                text: "Profissionalismo em outro nível. Meus alunos comentam que nunca tiveram uma experiência tão organizada com personal."
              }
            ].map((testimonial, i) => (
              <Card key={i} className="bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Zap key={star} className="h-4 w-4 text-primary fill-primary" />
                    ))}
                  </div>
                  <p className="text-muted-foreground">{testimonial.text}</p>
                  <div className="pt-4 border-t border-border">
                    <p className="font-bold">{testimonial.name}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 relative z-10">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-4xl font-bold text-center mb-12">
            Perguntas Frequentes
          </h2>
          
          <div className="space-y-4">
            {[
              {
                q: "Como funciona o pagamento?",
                a: "O pagamento é processado mensalmente através do Stripe. Você começa com 7 dias grátis e pode cancelar quando quiser."
              },
              {
                q: "Posso cadastrar quantos alunos?",
                a: "Sim! O plano único permite cadastrar alunos ilimitados. Sem restrições."
              },
              {
                q: "Meus dados estão seguros?",
                a: "Absolutamente. Utilizamos criptografia de ponta e seguimos as melhores práticas de segurança da indústria."
              },
              {
                q: "Preciso de conhecimentos técnicos?",
                a: "Não! A plataforma foi desenvolvida para ser extremamente intuitiva. Se você sabe usar WhatsApp, vai usar o PowerTreino sem problemas."
              }
            ].map((faq, i) => (
              <Card key={i} className="bg-card">
                <CardContent className="p-6">
                  <h3 className="font-bold text-lg mb-2">{faq.q}</h3>
                  <p className="text-muted-foreground">{faq.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 relative overflow-hidden z-10">
        <div className="absolute inset-0 bg-gradient-to-t from-primary/10 to-transparent" />
        <div className="container mx-auto px-4 text-center relative">
          <div className="max-w-3xl mx-auto space-y-6">
            <h2 className="text-4xl md:text-5xl font-bold">
              Pronto para transformar seu negócio?
            </h2>
            <p className="text-xl text-muted-foreground">
              Junte-se a centenas de profissionais que já elevaram seu padrão com o PowerTreino
            </p>
            <Button 
              variant="hero"
              onClick={() => navigate("/auth")}
            >
              Começar teste grátis agora
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 relative z-10">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <Logo size="sm" />
              <p className="text-sm text-muted-foreground">
                A plataforma definitiva para Personal Trainers profissionais.
              </p>
            </div>
            
            <div>
              <h3 className="font-bold mb-4">Produto</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Recursos</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Preços</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Atualizações</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold mb-4">Empresa</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Sobre</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Contato</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold mb-4">Legal</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary transition-colors">Termos de Uso</a></li>
                <li><a href="#" className="hover:text-primary transition-colors">Privacidade</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-border mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground">
              © 2025 PowerDev. Todos os direitos reservados.
            </p>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm text-muted-foreground">Pagamentos seguros por Stripe</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
