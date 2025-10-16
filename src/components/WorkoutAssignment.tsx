import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2, Dumbbell } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface WorkoutBlock {
  id: string;
  name: string;
  description: string | null;
}

interface StudentWorkout {
  id: string;
  day_of_week: number;
  workout_block_id: string;
  workout_blocks: WorkoutBlock;
}

interface WorkoutAssignmentProps {
  studentId: string;
}

const daysOfWeek = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Segunda-feira" },
  { value: 2, label: "Terça-feira" },
  { value: 3, label: "Quarta-feira" },
  { value: 4, label: "Quinta-feira" },
  { value: 5, label: "Sexta-feira" },
  { value: 6, label: "Sábado" },
];

const WorkoutAssignment = ({ studentId }: WorkoutAssignmentProps) => {
  const { toast } = useToast();
  const [studentWorkouts, setStudentWorkouts] = useState<StudentWorkout[]>([]);
  const [workoutBlocks, setWorkoutBlocks] = useState<WorkoutBlock[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedBlock, setSelectedBlock] = useState<string>("");

  useEffect(() => {
    loadStudentWorkouts();
    loadWorkoutBlocks();
  }, [studentId]);

  const loadStudentWorkouts = async () => {
    try {
      const { data, error } = await supabase
        .from("student_workouts")
        .select("*, workout_blocks(*)")
        .eq("student_id", studentId)
        .order("day_of_week");

      if (error) throw error;
      setStudentWorkouts(data || []);
    } catch (error) {
      console.error("Error loading student workouts:", error);
    }
  };

  const loadWorkoutBlocks = async () => {
    try {
      const { data, error } = await supabase
        .from("workout_blocks")
        .select("*")
        .order("name");

      if (error) throw error;
      setWorkoutBlocks(data || []);
    } catch (error) {
      console.error("Error loading workout blocks:", error);
    }
  };

  const handleAssignWorkout = async () => {
    if (!selectedBlock) {
      toast({
        title: "Selecione um bloco de treino",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("student_workouts")
        .insert({
          student_id: studentId,
          workout_block_id: selectedBlock,
          day_of_week: selectedDay,
        });

      if (error) throw error;

      toast({ title: "Treino atribuído com sucesso" });
      setIsDialogOpen(false);
      setSelectedBlock("");
      loadStudentWorkouts();
    } catch (error) {
      console.error("Error assigning workout:", error);
      toast({
        title: "Erro ao atribuir treino",
        variant: "destructive",
      });
    }
  };

  const handleRemoveWorkout = async (workoutId: string) => {
    try {
      const { error } = await supabase
        .from("student_workouts")
        .delete()
        .eq("id", workoutId);

      if (error) throw error;

      toast({ title: "Treino removido com sucesso" });
      loadStudentWorkouts();
    } catch (error) {
      console.error("Error removing workout:", error);
      toast({
        title: "Erro ao remover treino",
        variant: "destructive",
      });
    }
  };

  const getWorkoutsByDay = (day: number) => {
    return studentWorkouts.filter((w) => w.day_of_week === day);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Treinos Semanais</h2>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Atribuir Treino
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {daysOfWeek.map((day) => {
          const workouts = getWorkoutsByDay(day.value);
          return (
            <Card key={day.value}>
              <CardHeader>
                <CardTitle className="text-lg">{day.label}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {workouts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Dumbbell className="mx-auto h-8 w-8 mb-2 opacity-50" />
                    <p className="text-sm">Nenhum treino</p>
                  </div>
                ) : (
                  workouts.map((workout) => (
                    <div
                      key={workout.id}
                      className="flex items-center justify-between p-3 bg-secondary rounded-lg"
                    >
                      <div>
                        <p className="font-semibold text-foreground">
                          {workout.workout_blocks.name}
                        </p>
                        {workout.workout_blocks.description && (
                          <p className="text-xs text-muted-foreground">
                            {workout.workout_blocks.description}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => handleRemoveWorkout(workout.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Atribuir Treino</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Dia da Semana</label>
              <Select
                value={selectedDay.toString()}
                onValueChange={(value) => setSelectedDay(parseInt(value))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {daysOfWeek.map((day) => (
                    <SelectItem key={day.value} value={day.value.toString()}>
                      {day.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Bloco de Treino</label>
              <Select value={selectedBlock} onValueChange={setSelectedBlock}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um bloco" />
                </SelectTrigger>
                <SelectContent>
                  {workoutBlocks.map((block) => (
                    <SelectItem key={block.id} value={block.id}>
                      {block.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={handleAssignWorkout}>Atribuir</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WorkoutAssignment;
