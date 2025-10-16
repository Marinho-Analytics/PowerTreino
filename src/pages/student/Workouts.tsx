import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dumbbell, Calendar } from "lucide-react";
import StudentLayout from "@/components/layouts/StudentLayout";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import WorkoutBlockDetails from "@/components/WorkoutBlockDetails";

interface WorkoutAssignment {
  id: string;
  day_of_week: number;
  workout_block_id: string;
  workout_blocks: {
    id: string;
    name: string;
    description: string | null;
  };
}

const StudentWorkouts = () => {
  const { user } = useAuth();
  const [workouts, setWorkouts] = useState<WorkoutAssignment[]>([]);
  const [selectedWorkout, setSelectedWorkout] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkouts();
  }, [user]);

  const loadWorkouts = async () => {
    if (!user) return;

    try {
      const { data: student, error: studentError } = await supabase
        .from("students")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (studentError) throw studentError;

      const { data: workoutsData, error: workoutsError } = await supabase
        .from("student_workouts")
        .select(`
          id,
          day_of_week,
          workout_block_id,
          workout_blocks (
            id,
            name,
            description
          )
        `)
        .eq("student_id", student.id)
        .order("day_of_week");

      if (workoutsError) throw workoutsError;
      setWorkouts(workoutsData || []);
    } catch (error: any) {
      console.error("Error loading workouts:", error);
      toast.error("Erro ao carregar treinos");
    } finally {
      setLoading(false);
    }
  };

  const getDayName = (day: number) => {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return days[day];
  };

  const today = new Date().getDay();

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Carregando treinos...</p>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Meus Treinos</h1>
          <p className="text-muted-foreground">
            Veja seus treinos organizados por dia da semana
          </p>
        </div>

        {workouts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Dumbbell className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">
                Você ainda não tem treinos cadastrados.
                <br />
                Entre em contato com seu personal trainer.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {workouts.map((workout) => (
              <Card 
                key={workout.id}
                className={workout.day_of_week === today ? "border-primary" : ""}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      {getDayName(workout.day_of_week)}
                      {workout.day_of_week === today && (
                        <span className="text-sm font-normal text-primary">(Hoje)</span>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">
                      {workout.workout_blocks.name}
                    </h3>
                    {workout.workout_blocks.description && (
                      <p className="text-sm text-muted-foreground">
                        {workout.workout_blocks.description}
                      </p>
                    )}
                  </div>
                  
                  {selectedWorkout === workout.workout_block_id ? (
                    <div className="space-y-4">
                      <WorkoutBlockDetails blockId={workout.workout_block_id} />
                      <button
                        onClick={() => setSelectedWorkout(null)}
                        className="text-sm text-primary hover:underline"
                      >
                        Ocultar exercícios
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setSelectedWorkout(workout.workout_block_id)}
                      className="text-sm text-primary hover:underline"
                    >
                      Ver exercícios
                    </button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
};

export default StudentWorkouts;
