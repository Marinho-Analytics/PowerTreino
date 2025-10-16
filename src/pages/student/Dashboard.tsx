import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Target, TrendingUp, MessageSquare, Dumbbell, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import StudentLayout from "@/components/layouts/StudentLayout";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface StudentData {
  id: string;
  full_name: string;
  goals: string | null;
  access_end_date: string | null;
  is_active: boolean;
}

interface WorkoutAssignment {
  id: string;
  day_of_week: number;
  workout_blocks: {
    name: string;
    description: string | null;
  };
}

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [studentData, setStudentData] = useState<StudentData | null>(null);
  const [todayWorkout, setTodayWorkout] = useState<WorkoutAssignment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStudentData();
  }, [user]);

  const loadStudentData = async () => {
    if (!user) return;

    try {
      // Load student profile
      const { data: student, error: studentError } = await supabase
        .from("students")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (studentError) throw studentError;
      setStudentData(student);

      // Load today's workout
      const today = new Date().getDay();
      const { data: workout, error: workoutError } = await supabase
        .from("student_workouts")
        .select(`
          id,
          day_of_week,
          workout_blocks (
            name,
            description
          )
        `)
        .eq("student_id", student.id)
        .eq("day_of_week", today)
        .single();

      if (!workoutError) {
        setTodayWorkout(workout);
      }
    } catch (error: any) {
      console.error("Error loading student data:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  const getAccessStatus = () => {
    if (!studentData?.access_end_date) return { status: "Sem data de expiração", color: "text-muted-foreground" };
    
    const endDate = new Date(studentData.access_end_date);
    const today = new Date();
    const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) return { status: "Acesso expirado", color: "text-destructive" };
    if (daysLeft <= 7) return { status: `${daysLeft} dias restantes`, color: "text-orange-500" };
    return { status: `Válido até ${endDate.toLocaleDateString('pt-BR')}`, color: "text-green-500" };
  };

  const getDayName = () => {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return days[new Date().getDay()];
  };

  const quickActions = [
    {
      icon: Dumbbell,
      label: "Meus Treinos",
      action: () => navigate("/aluno/treinos"),
      color: "text-blue-500",
    },
    {
      icon: TrendingUp,
      label: "Meu Progresso",
      action: () => navigate("/aluno/progresso"),
      color: "text-green-500",
    },
    {
      icon: MessageSquare,
      label: "Mensagens",
      action: () => navigate("/aluno/mensagens"),
      color: "text-purple-500",
    },
    {
      icon: User,
      label: "Meu Perfil",
      action: () => navigate("/aluno/perfil"),
      color: "text-orange-500",
    },
  ];

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </StudentLayout>
    );
  }

  if (!studentData) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Dados do aluno não encontrados</p>
        </div>
      </StudentLayout>
    );
  }

  const accessStatus = getAccessStatus();

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Bem-vindo, {studentData.full_name}!
          </h1>
          <p className="text-muted-foreground">
            Aqui está um resumo das suas atividades
          </p>
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Meus Objetivos
              </CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm">{studentData.goals || "Nenhum objetivo definido"}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Acesso
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className={`text-sm font-medium ${accessStatus.color}`}>
                {accessStatus.status}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Status
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className={`text-sm font-medium ${studentData.is_active ? "text-green-500" : "text-destructive"}`}>
                {studentData.is_active ? "Ativo" : "Inativo"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Today's Workout */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5" />
              Treino de Hoje - {getDayName()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayWorkout ? (
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">{todayWorkout.workout_blocks.name}</h3>
                {todayWorkout.workout_blocks.description && (
                  <p className="text-sm text-muted-foreground">
                    {todayWorkout.workout_blocks.description}
                  </p>
                )}
                <Button onClick={() => navigate("/aluno/treinos")} className="mt-4">
                  Ver Detalhes do Treino
                </Button>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">
                  Nenhum treino programado para hoje
                </p>
                <Button variant="outline" onClick={() => navigate("/aluno/treinos")}>
                  Ver Todos os Treinos
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default StudentDashboard;
