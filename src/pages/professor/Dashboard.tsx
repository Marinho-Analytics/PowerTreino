import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Dumbbell, TrendingUp, MessageSquare, Clock, Calendar, Award, Activity } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProfessorLayout from "@/components/layouts/ProfessorLayout";
import { useAuth } from "@/hooks/useAuth";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SubscriptionGuard from "@/components/SubscriptionGuard";

interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalWorkouts: number;
  pendingFeedbacks: number;
  expiringStudents: number;
  totalExercises: number;
}

interface Student {
  id: string;
  full_name: string;
  access_end_date: string | null;
}

const ProfessorDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    activeStudents: 0,
    totalWorkouts: 0,
    pendingFeedbacks: 0,
    expiringStudents: 0,
    totalExercises: 0,
  });
  const [expiringStudents, setExpiringStudents] = useState<Student[]>([]);
  const [studentGrowth, setStudentGrowth] = useState<any[]>([]);
  const [workoutDistribution, setWorkoutDistribution] = useState<any[]>([]);
  const [progressActivity, setProgressActivity] = useState<any[]>([]);
  const [studentStatus, setStudentStatus] = useState<any[]>([]);
  const [feedbackTrend, setFeedbackTrend] = useState<any[]>([]);
  const [timeFilter, setTimeFilter] = useState("6");

  useEffect(() => {
    loadStats();
  }, [user, timeFilter]);

  const loadStats = async () => {
    if (!user) return;

    try {
      // Total e alunos ativos
      const { data: students } = await supabase
        .from("students")
        .select("id, full_name, is_active, access_end_date, created_at")
        .eq("professor_id", user.id);

      const totalStudents = students?.length || 0;
      const activeStudents = students?.filter((s) => s.is_active).length || 0;

      // Alunos expirando nos próximos 7 dias
      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const expiring = students?.filter((s) => {
        if (!s.access_end_date) return false;
        const endDate = new Date(s.access_end_date);
        return endDate >= today && endDate <= nextWeek;
      }) || [];
      
      setExpiringStudents(expiring);

      // Total de blocos de treino
      const { count: workoutsCount } = await supabase
        .from("workout_blocks")
        .select("*", { count: "exact", head: true })
        .eq("professor_id", user.id);

      // Total de exercícios
      const { count: exercisesCount } = await supabase
        .from("exercises")
        .select("*", { count: "exact", head: true })
        .eq("professor_id", user.id);

      // Feedbacks não lidos
      const { count: feedbacksCount } = await supabase
        .from("feedbacks")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false)
        .eq("sender_role", "aluno");

      setStats({
        totalStudents,
        activeStudents,
        totalWorkouts: workoutsCount || 0,
        pendingFeedbacks: feedbacksCount || 0,
        expiringStudents: expiring.length,
        totalExercises: exercisesCount || 0,
      });

      // Crescimento de alunos
      const months = parseInt(timeFilter);
      const growthData = [];
      for (let i = months - 1; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthName = date.toLocaleDateString('pt-BR', { month: 'short' });
        const count = students?.filter((s) => {
          const createdDate = new Date(s.created_at);
          return createdDate.getMonth() === date.getMonth() && 
                 createdDate.getFullYear() === date.getFullYear();
        }).length || 0;
        growthData.push({ month: monthName, alunos: count });
      }
      setStudentGrowth(growthData);

      // Status dos alunos (pizza)
      setStudentStatus([
        { name: 'Ativos', value: activeStudents, color: 'hsl(var(--chart-1))' },
        { name: 'Inativos', value: totalStudents - activeStudents, color: 'hsl(var(--chart-2))' },
        { name: 'Expirando', value: expiring.length, color: 'hsl(var(--chart-3))' },
      ]);

      // Distribuição de treinos
      const { data: workoutBlocks } = await supabase
        .from("workout_blocks")
        .select("id, name")
        .eq("professor_id", user.id)
        .limit(5);

      if (workoutBlocks) {
        const distribution = await Promise.all(
          workoutBlocks.map(async (block) => {
            const { count } = await supabase
              .from("student_workouts")
              .select("*", { count: "exact", head: true })
              .eq("workout_block_id", block.id);
            return { name: block.name, alunos: count || 0 };
          })
        );
        setWorkoutDistribution(distribution);
      }

      // Atividade de progresso (quantos alunos registraram progresso por dia)
      const progressData = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const dayName = date.toLocaleDateString('pt-BR', { weekday: 'short' });
        
        const { data: progressEntries } = await supabase
          .from("progress_entries")
          .select("student_id")
          .eq("entry_date", dateStr)
          .in("student_id", students?.map(s => s.id) || []);

        const uniqueStudents = new Set(progressEntries?.map(p => p.student_id) || []).size;
        progressData.push({ day: dayName, alunos: uniqueStudents });
      }
      setProgressActivity(progressData);

      // Tendência de feedbacks
      const feedbackData = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        const dayName = date.toLocaleDateString('pt-BR', { weekday: 'short' });
        
        const { count } = await supabase
          .from("feedbacks")
          .select("*", { count: "exact", head: true })
          .gte("created_at", date.toISOString())
          .lt("created_at", nextDate.toISOString())
          .in("student_id", students?.map(s => s.id) || []);

        feedbackData.push({ day: dayName, mensagens: count || 0 });
      }
      setFeedbackTrend(feedbackData);

    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <ProfessorLayout>
      <SubscriptionGuard feature="o dashboard completo">
        <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
            <p className="text-muted-foreground">
              Visão geral das suas atividades
            </p>
          </div>
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">Últimos 3 meses</SelectItem>
              <SelectItem value="6">Últimos 6 meses</SelectItem>
              <SelectItem value="12">Último ano</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total de Alunos
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalStudents}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.activeStudents} ativos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Blocos de Treino
              </CardTitle>
              <Dumbbell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalWorkouts}</div>
              <p className="text-xs text-muted-foreground mt-1">
                blocos cadastrados
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Alunos Ativos
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeStudents}</div>
              <p className="text-xs text-muted-foreground mt-1">
                com acesso válido
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Expirando em 7 Dias
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.expiringStudents}</div>
              <p className="text-xs text-muted-foreground mt-1">
                acessos expirando
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Feedbacks Pendentes
              </CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingFeedbacks}</div>
              <p className="text-xs text-muted-foreground mt-1">
                aguardando resposta
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Exercícios Cadastrados
              </CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalExercises}</div>
              <p className="text-xs text-muted-foreground mt-1">
                na biblioteca
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Crescimento de Alunos</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={studentGrowth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="alunos" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status dos Alunos</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={studentStatus}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {studentStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distribuição de Treinos</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={workoutDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="alunos" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Atividade de Progresso (7 dias)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={progressActivity}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="alunos" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Tendência de Feedbacks (7 dias)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={feedbackTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="mensagens" fill="hsl(var(--chart-2))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Expiring Students */}
        {expiringStudents.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-orange-500" />
                Alunos com Acesso Expirando em Breve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {expiringStudents.map((student) => (
                  <div key={student.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-medium">{student.full_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Expira em {new Date(student.access_end_date!).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/professor/alunos`)}>
                      Gerenciar
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
      </SubscriptionGuard>
    </ProfessorLayout>
  );
};

export default ProfessorDashboard;
