import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Video, Clock, Repeat } from "lucide-react";

interface Exercise {
  id: string;
  name: string;
  muscle_group: string | null;
  video_url: string | null;
  video_file_path: string | null;
  primary_muscle: string | null;
  secondary_muscles: string[] | null;
  exercise_focus: string | null;
}

interface WorkoutExercise {
  id: string;
  sets: number;
  reps: string;
  rest_seconds: number | null;
  notes: string | null;
  order_index: number;
  exercise_id: string;
  exercises: Exercise;
}

interface WorkoutBlockDetailsProps {
  blockId: string;
}

const WorkoutBlockDetails = ({ blockId }: WorkoutBlockDetailsProps) => {
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExercises();
  }, [blockId]);

  const loadExercises = async () => {
    try {
      const { data, error } = await supabase
        .from("workout_exercises")
        .select("*, exercises(*)")
        .eq("workout_block_id", blockId)
        .order("order_index");

      if (error) throw error;
      setExercises(data || []);
    } catch (error) {
      console.error("Error loading exercises:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <p className="text-muted-foreground">Carregando exercícios...</p>;
  }

  if (exercises.length === 0) {
    return <p className="text-muted-foreground">Nenhum exercício neste bloco</p>;
  }

  return (
    <div className="space-y-3">
      {exercises.map((exercise, index) => (
        <Card key={exercise.id}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm">
                {index + 1}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-foreground">
                    {exercise.exercises.name}
                  </h4>
                  {exercise.exercises.muscle_group && (
                    <Badge variant="secondary">
                      {exercise.exercises.muscle_group}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Repeat className="h-4 w-4" />
                    <span>{exercise.sets} x {exercise.reps}</span>
                  </div>
                  {exercise.rest_seconds && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>{exercise.rest_seconds}s descanso</span>
                    </div>
                  )}
                </div>

                {exercise.exercises.primary_muscle && (
                  <div className="text-xs text-muted-foreground">
                    <span className="font-semibold">Músculo principal:</span> {exercise.exercises.primary_muscle}
                    {exercise.exercises.secondary_muscles && exercise.exercises.secondary_muscles.length > 0 && (
                      <> | <span className="font-semibold">Secundários:</span> {exercise.exercises.secondary_muscles.join(', ')}</>
                    )}
                    {exercise.exercises.exercise_focus && (
                      <> | <span className="font-semibold">Foco:</span> {exercise.exercises.exercise_focus}</>
                    )}
                  </div>
                )}

                {exercise.notes && (
                  <p className="text-sm text-muted-foreground italic">
                    {exercise.notes}
                  </p>
                )}

                {(exercise.exercises.video_url || exercise.exercises.video_file_path) && (
                  <div className="mt-3">
                    <div className="aspect-video w-full rounded-md overflow-hidden bg-muted">
                      {exercise.exercises.video_file_path ? (
                        <video controls className="w-full h-full">
                          <source src={`${supabase.storage.from('exercise-videos').getPublicUrl(exercise.exercises.video_file_path).data.publicUrl}`} />
                        </video>
                      ) : exercise.exercises.video_url && (exercise.exercises.video_url.includes('youtube.com') || exercise.exercises.video_url.includes('youtu.be')) ? (
                        <iframe
                          width="100%"
                          height="100%"
                          src={exercise.exercises.video_url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                          title={exercise.exercises.name}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : exercise.exercises.video_url && (
                        <video controls className="w-full h-full">
                          <source src={exercise.exercises.video_url} />
                        </video>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default WorkoutBlockDetails;
