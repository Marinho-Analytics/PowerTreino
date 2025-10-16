import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, User, Dumbbell, TrendingUp, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Logo from "@/components/Logo";
import WorkoutAssignment from "@/components/WorkoutAssignment";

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
}

const StudentProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadStudent();
  }, [id]);

  const loadStudent = async () => {
    try {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setStudent(data);
    } catch (error) {
      console.error("Error loading student:", error);
      toast({
        title: "Erro ao carregar aluno",
        description: "Não foi possível carregar os dados do aluno",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!student) return;
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from("students")
        .update({
          full_name: student.full_name,
          email: student.email,
          birth_date: student.birth_date,
          goals: student.goals,
          medical_notes: student.medical_notes,
          access_start_date: student.access_start_date,
          access_end_date: student.access_end_date,
        })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Dados salvos",
        description: "Informações do aluno atualizadas com sucesso",
      });
    } catch (error) {
      console.error("Error saving student:", error);
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar as alterações",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Aluno não encontrado</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Logo size="sm" />
          <Button variant="outline" onClick={() => navigate("/professor/alunos")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">{student.full_name}</h1>
          <p className="text-muted-foreground">{student.email}</p>
        </div>

        <Tabs defaultValue="anamnese" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="anamnese">
              <User className="mr-2 h-4 w-4" />
              Informações Pessoais
            </TabsTrigger>
            <TabsTrigger value="treinos">
              <Dumbbell className="mr-2 h-4 w-4" />
              Treinos
            </TabsTrigger>
            <TabsTrigger value="progresso">
              <TrendingUp className="mr-2 h-4 w-4" />
              Progresso
            </TabsTrigger>
            <TabsTrigger value="feedbacks">
              <MessageSquare className="mr-2 h-4 w-4" />
              Feedbacks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="anamnese" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações Pessoais</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nome Completo</Label>
                    <Input
                      value={student.full_name}
                      onChange={(e) => setStudent({ ...student, full_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={student.email}
                      onChange={(e) => setStudent({ ...student, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Data de Nascimento</Label>
                  <Input
                    type="date"
                    value={student.birth_date || ""}
                    onChange={(e) => setStudent({ ...student, birth_date: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Início do Acesso</Label>
                    <Input
                      type="date"
                      value={student.access_start_date || ""}
                      onChange={(e) => setStudent({ ...student, access_start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Fim do Acesso</Label>
                    <Input
                      type="date"
                      value={student.access_end_date || ""}
                      onChange={(e) => setStudent({ ...student, access_end_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Objetivos</Label>
                  <Textarea
                    value={student.goals || ""}
                    onChange={(e) => setStudent({ ...student, goals: e.target.value })}
                    rows={4}
                    placeholder="Descreva os objetivos do aluno..."
                  />
                </div>

                <div className="space-y-2">
                  <Label>Observações Médicas</Label>
                  <Textarea
                    value={student.medical_notes || ""}
                    onChange={(e) => setStudent({ ...student, medical_notes: e.target.value })}
                    rows={4}
                    placeholder="Lesões, restrições médicas, medicamentos..."
                  />
                </div>

                <Button onClick={handleSave} disabled={saving}>
                  {saving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="treinos">
            <WorkoutAssignment studentId={id!} />
          </TabsContent>

          <TabsContent value="progresso">
            <Card>
              <CardHeader>
                <CardTitle>Acompanhamento de Progresso</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Sistema de progresso será implementado na próxima etapa
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feedbacks">
            <Card>
              <CardHeader>
                <CardTitle>Feedbacks e Mensagens</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Sistema de feedbacks será implementado na próxima etapa
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default StudentProfile;