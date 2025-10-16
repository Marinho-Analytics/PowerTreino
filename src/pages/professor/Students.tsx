import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Search, AlertCircle, CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import ProfessorLayout from "@/components/layouts/ProfessorLayout";
import ExtendAccessDialog from "@/components/ExtendAccessDialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import SubscriptionGuard from "@/components/SubscriptionGuard";

interface Student {
  id: string;
  full_name: string;
  email: string;
  birth_date: string | null;
  goals: string | null;
  medical_notes: string | null;
  access_start_date: string | null;
  access_end_date: string | null;
  is_active: boolean;
  avatar_url: string | null;
}

const ProfessorStudents = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [birthDate, setBirthDate] = useState<Date>();
  const [accessEndDate, setAccessEndDate] = useState<Date>();

  useEffect(() => {
    if (user?.id) {
      loadStudents();
    }
  }, [user]);

  const loadStudents = async () => {
    try {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("professor_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setStudents(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar alunos");
      console.error(error);
    }
  };

  const handleAddStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("initial_password") as string;
    const fullName = formData.get("full_name") as string;

    try {
      // Chamar Edge Function para criar aluno (não desloga o professor)
      const { data, error } = await supabase.functions.invoke('create-student', {
        body: {
          email,
          password,
          fullName,
          birthDate: birthDate ? birthDate.toISOString().split('T')[0] : null,
          goals: formData.get("goals") as string || null,
          medicalNotes: formData.get("medical_notes") as string || null,
          accessEndDate: accessEndDate ? accessEndDate.toISOString().split('T')[0] : null,
          professorId: user?.id,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error("Erro ao criar aluno");

      toast.success("Aluno cadastrado com sucesso! Conta criada.");
      setIsAddDialogOpen(false);
      loadStudents();
      (e.target as HTMLFormElement).reset();
    } catch (error: any) {
      toast.error(error.message || "Erro ao cadastrar aluno");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("students")
        .update({ is_active: !currentStatus })
        .eq("id", id);

      if (error) throw error;

      toast.success(
        !currentStatus ? "Aluno ativado com sucesso!" : "Aluno desativado com sucesso!"
      );
      loadStudents();
    } catch (error: any) {
      toast.error("Erro ao atualizar status do aluno");
      console.error(error);
    }
  };

  const filteredStudents = students.filter((student) =>
    student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getDaysUntilExpiration = (endDate: string | null) => {
    if (!endDate) return null;
    const days = Math.ceil(
      (new Date(endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    return days;
  };

  return (
    <ProfessorLayout>
      <SubscriptionGuard feature="o gerenciamento de alunos">
        <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Gestão de Alunos</h1>
            <p className="text-muted-foreground">Gerencie seus alunos e controle de acesso</p>
          </div>

          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Adicionar Aluno
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Buscar por nome ou e-mail..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Students List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map((student) => {
            const daysLeft = getDaysUntilExpiration(student.access_end_date);
            const isExpiringSoon = daysLeft !== null && daysLeft > 0 && daysLeft <= 7;
            const isExpired = daysLeft !== null && daysLeft < 0;

            return (
              <Card
                key={student.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => navigate(`/professor/alunos/${student.id}`)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{student.full_name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={student.is_active}
                        onCheckedChange={() =>
                          handleToggleActive(student.id, student.is_active)
                        }
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{student.email}</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {student.is_active ? (
                        <Badge variant="default">Ativo</Badge>
                      ) : (
                        <Badge variant="secondary">Inativo</Badge>
                      )}
                      {isExpiringSoon && (
                        <Badge variant="outline" className="gap-1">
                          <AlertCircle className="h-3 w-3" />
                          {daysLeft} dias restantes
                        </Badge>
                      )}
                      {isExpired && (
                        <Badge variant="destructive">Acesso expirado</Badge>
                      )}
                    </div>

                    {student.access_end_date && (
                      <p className="text-sm text-muted-foreground">
                        Acesso até: {new Date(student.access_end_date).toLocaleDateString("pt-BR")}
                      </p>
                    )}

                    <div onClick={(e) => e.stopPropagation()} className="mt-3">
                      <ExtendAccessDialog 
                        studentId={student.id}
                        currentEndDate={student.access_end_date}
                        onSuccess={loadStudents}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Add Student Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Cadastrar Novo Aluno</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleAddStudent} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome Completo *</Label>
                  <Input name="full_name" placeholder="João Silva" required />
                </div>
                <div className="space-y-2">
                  <Label>E-mail *</Label>
                  <Input name="email" type="email" placeholder="joao@email.com" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Senha Inicial *</Label>
                <Input 
                  name="initial_password" 
                  type="password" 
                  placeholder="Senha para primeiro acesso" 
                  required 
                  minLength={6}
                />
                <p className="text-xs text-muted-foreground">
                  O aluno usará esta senha no primeiro login
                </p>
              </div>

              <div className="space-y-2">
                <Label>Data de Nascimento</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !birthDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {birthDate ? format(birthDate, "dd/MM/yyyy") : "Selecionar data"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={birthDate}
                      onSelect={setBirthDate}
                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Objetivos</Label>
                <Textarea
                  name="goals"
                  placeholder="Ex: Perder peso, ganhar massa muscular..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Observações Médicas</Label>
                <Textarea
                  name="medical_notes"
                  placeholder="Ex: Lesões, patologias, restrições..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Fim do Acesso</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !accessEndDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {accessEndDate ? format(accessEndDate, "dd/MM/yyyy") : "Selecionar data"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={accessEndDate}
                      onSelect={setAccessEndDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground">
                  Início do acesso será hoje
                </p>
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Cadastrando..." : "Cadastrar Aluno"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      </SubscriptionGuard>
    </ProfessorLayout>
  );
};

export default ProfessorStudents;
