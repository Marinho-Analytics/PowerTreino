import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, DollarSign, AlertCircle, UserCheck, Plus, Calendar as CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import Logo from "@/components/Logo";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { capitalizeWords } from "@/lib/textUtils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface ProfessorData {
  id: string;
  full_name: string;
  email: string;
  payment_status: string;
  is_active: boolean;
  student_count: number;
  subscription_end_date: string | null;
  created_at: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [professors, setProfessors] = useState<ProfessorData[]>([]);
  const [stats, setStats] = useState({
    totalProfessors: 0,
    activeProfessors: 0,
    totalStudents: 0,
    pendingPayments: 0,
    trialing: 0,
  });
  const [isAddProfessorOpen, setIsAddProfessorOpen] = useState(false);
  const [isExtendAccessOpen, setIsExtendAccessOpen] = useState(false);
  const [selectedProfessor, setSelectedProfessor] = useState<ProfessorData | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Carregar professores com email do auth
      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "professor");

      if (!profiles) return;

      // Buscar emails dos usuários
      const professorsWithEmail = await Promise.all(
        profiles.map(async (prof) => {
          const { data: authUser } = await supabase.auth.admin.getUserById(prof.id);
          return {
            ...prof,
            email: authUser?.user?.email || '',
          };
        })
      );

      // Carregar dados de gestão de professores
      const { data: management } = await supabase
        .from("professor_management")
        .select("*");

      // Contar alunos por professor
      const professorsData: ProfessorData[] = await Promise.all(
        professorsWithEmail.map(async (prof) => {
          const { count } = await supabase
            .from("students")
            .select("*", { count: "exact", head: true })
            .eq("professor_id", prof.id);

          const mgmt = management?.find((m) => m.professor_id === prof.id);

          // Verificar se está em período de teste (7 dias desde criação)
          const createdDate = new Date(prof.created_at);
          const now = new Date();
          const daysSinceCreation = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
          const isTrialing = daysSinceCreation <= 7;

          return {
            id: prof.id,
            full_name: prof.full_name,
            email: prof.email,
            payment_status: mgmt?.payment_status || (isTrialing ? "trial" : "pending"),
            is_active: mgmt?.is_active ?? true,
            student_count: count || 0,
            subscription_end_date: mgmt?.subscription_end_date || null,
            created_at: prof.created_at,
          };
        })
      );

      setProfessors(professorsData);

      // Calcular estatísticas
      const totalStudents = professorsData.reduce((sum, p) => sum + p.student_count, 0);
      const activeProfessors = professorsData.filter((p) => p.is_active).length;
      const pendingPayments = professorsData.filter((p) => p.payment_status === "pending").length;
      const trialing = professorsData.filter((p) => p.payment_status === "trial").length;

      setStats({
        totalProfessors: professorsData.length,
        activeProfessors,
        totalStudents,
        pendingPayments,
        trialing,
      });
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Erro ao carregar dados");
    }
  };

  const handleToggleProfessor = async (professorId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("professor_management")
        .upsert({
          professor_id: professorId,
          is_active: !currentStatus,
        }, {
          onConflict: 'professor_id'
        });

      if (error) throw error;

      toast.success("Status atualizado com sucesso");
      loadData();
    } catch (error) {
      console.error("Error toggling professor:", error);
      toast.error("Erro ao atualizar status");
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleAddProfessor = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const fullName = formData.get("full_name") as string;

    try {
      // Criar usuário usando Admin API
      const { data: userData, error: userError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: 'professor'
        }
      });

      if (userError) throw userError;
      if (!userData.user) throw new Error("Erro ao criar usuário");

      // Atualizar profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ role: 'professor', full_name: fullName })
        .eq('id', userData.user.id);

      if (profileError) throw profileError;

      toast.success("Professor cadastrado com sucesso!");
      setIsAddProfessorOpen(false);
      loadData();
      (e.target as HTMLFormElement).reset();
    } catch (error: any) {
      toast.error(error.message || "Erro ao cadastrar professor");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExtendAccess = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedProfessor || !selectedDate) {
      toast.error("Selecione uma data");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase
        .from("professor_management")
        .upsert({
          professor_id: selectedProfessor.id,
          subscription_end_date: format(selectedDate, 'yyyy-MM-dd'),
          payment_status: 'active',
          is_active: true,
        }, {
          onConflict: 'professor_id'
        });

      if (error) throw error;

      toast.success("Período de acesso concedido com sucesso!");
      setIsExtendAccessOpen(false);
      setSelectedProfessor(null);
      setSelectedDate(undefined);
      loadData();
    } catch (error: any) {
      toast.error(error.message || "Erro ao conceder acesso");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const openExtendAccessDialog = (professor: ProfessorData) => {
    setSelectedProfessor(professor);
    setSelectedDate(undefined);
    setIsExtendAccessOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-foreground">Admin</span>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Painel Administrativo
              </h1>
              <p className="text-muted-foreground">Controle de professores e sistema</p>
            </div>
            <Button onClick={() => setIsAddProfessorOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Professor
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total de Professores
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalProfessors}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.activeProfessors} ativos
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total de Alunos
                </CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalStudents}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  em toda plataforma
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Professores Ativos
                </CardTitle>
                <UserCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.activeProfessors}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  com acesso válido
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Em Período de Teste
                </CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.trialing}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  primeiros 7 dias
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Pagamentos Pendentes
                </CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.pendingPayments}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  aguardando confirmação
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Professors Table */}
          <Card>
            <CardHeader>
              <CardTitle>Gestão de Professores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {professors.map((professor) => (
                  <div
                    key={professor.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">
                        {capitalizeWords(professor.full_name)}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {professor.email}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {professor.student_count} aluno(s)
                      </p>
                      {professor.payment_status === "trial" && (() => {
                        const createdDate = new Date(professor.created_at);
                        const now = new Date();
                        const daysSinceCreation = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
                        const daysLeft = 7 - daysSinceCreation;
                        return (
                          <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                            {daysLeft > 0 ? `${daysLeft} dia(s) restante(s) de teste` : 'Período de teste expirado'}
                          </p>
                        );
                      })()}
                      {professor.subscription_end_date && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Expira em: {new Date(professor.subscription_end_date).toLocaleDateString('pt-BR')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-end gap-1">
                        <Badge
                          variant={
                            professor.payment_status === "active"
                              ? "default"
                              : professor.payment_status === "trial"
                              ? "outline"
                              : "secondary"
                          }
                        >
                          {professor.payment_status === "active"
                            ? "Pago"
                            : professor.payment_status === "trial"
                            ? "Teste (7 dias)"
                            : "Pendente"}
                        </Badge>
                        {professor.is_active ? (
                          <Badge variant="outline">Ativo</Badge>
                        ) : (
                          <Badge variant="destructive">Inativo</Badge>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openExtendAccessDialog(professor)}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          Estender Acesso
                        </Button>
                        <Button
                          variant={professor.is_active ? "destructive" : "default"}
                          size="sm"
                          onClick={() =>
                            handleToggleProfessor(professor.id, professor.is_active)
                          }
                        >
                          {professor.is_active ? "Desativar" : "Ativar"}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Add Professor Dialog */}
        <Dialog open={isAddProfessorOpen} onOpenChange={setIsAddProfessorOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Professor</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleAddProfessor} className="space-y-4">
              <div className="space-y-2">
                <Label>Nome Completo *</Label>
                <Input name="full_name" placeholder="Nome do professor" required />
              </div>

              <div className="space-y-2">
                <Label>E-mail *</Label>
                <Input name="email" type="email" placeholder="email@exemplo.com" required />
              </div>

              <div className="space-y-2">
                <Label>Senha Inicial *</Label>
                <Input 
                  name="password" 
                  type="password" 
                  placeholder="Senha para primeiro acesso" 
                  required 
                  minLength={6}
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddProfessorOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Cadastrando..." : "Cadastrar Professor"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Extend Access Dialog */}
        <Dialog open={isExtendAccessOpen} onOpenChange={setIsExtendAccessOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Conceder Período de Acesso</DialogTitle>
            </DialogHeader>

            {selectedProfessor && (
              <div className="mb-4">
                <p className="text-sm text-muted-foreground">
                  Professor: <span className="font-medium text-foreground">{capitalizeWords(selectedProfessor.full_name)}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  Email: <span className="font-medium text-foreground">{selectedProfessor.email}</span>
                </p>
              </div>
            )}

            <form onSubmit={handleExtendAccess} className="space-y-4">
              <div className="space-y-2">
                <Label>Data de Término do Acesso *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !selectedDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedDate ? format(selectedDate, "PPP", { locale: ptBR }) : <span>Selecione uma data</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground">
                  Defina até quando o professor terá acesso ao sistema
                </p>
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsExtendAccessOpen(false);
                    setSelectedProfessor(null);
                    setSelectedDate(undefined);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isLoading || !selectedDate}>
                  {isLoading ? "Concedendo..." : "Conceder Acesso"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default AdminDashboard;
