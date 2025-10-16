import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProfessorLayout from "@/components/layouts/ProfessorLayout";
import SubscriptionGuard from "@/components/SubscriptionGuard";

interface WorkoutBlock {
  id: string;
  name: string;
  description: string | null;
  exercises_count?: number;
  exercise_names?: string[];
}

interface Exercise {
  id: string;
  name: string;
  muscle_group: string | null;
  video_url: string | null;
}

interface WorkoutExercise {
  id: string;
  exercise_id: string;
  sets: number;
  reps: string;
  rest_seconds: number | null;
  notes: string | null;
  order_index: number;
}

const WorkoutBuilder = () => {
  const { toast } = useToast();
  const [workoutBlocks, setWorkoutBlocks] = useState<WorkoutBlock[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<WorkoutBlock | null>(null);
  const [blockExercises, setBlockExercises] = useState<WorkoutExercise[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  useEffect(() => {
    loadWorkoutBlocks();
    loadExercises();
  }, []);

  const loadWorkoutBlocks = async () => {
    try {
      const { data: blocks, error } = await supabase
        .from("workout_blocks")
        .select("*")
        .order("name");

      if (error) throw error;

      // Carregar exercícios de cada bloco
      const blocksWithExercises = await Promise.all(
        (blocks || []).map(async (block) => {
          const { data: workoutExercises } = await supabase
            .from("workout_exercises")
            .select(`
              id,
              exercises:exercise_id (
                name
              )
            `)
            .eq("workout_block_id", block.id);

          const exerciseNames = workoutExercises?.map(
            (we: any) => we.exercises?.name
          ).filter(Boolean) || [];

          return {
            ...block,
            exercises_count: exerciseNames.length,
            exercise_names: exerciseNames,
          };
        })
      );

      setWorkoutBlocks(blocksWithExercises);
    } catch (error) {
      console.error("Error loading workout blocks:", error);
    }
  };

  const loadExercises = async () => {
    try {
      const { data, error } = await supabase
        .from("exercises")
        .select("id, name, muscle_group, video_url")
        .order("name");

      if (error) throw error;
      setExercises(data || []);
    } catch (error) {
      console.error("Error loading exercises:", error);
    }
  };

  const loadBlockExercises = async (blockId: string) => {
    try {
      const { data, error } = await supabase
        .from("workout_exercises")
        .select("*")
        .eq("workout_block_id", blockId)
        .order("order_index");

      if (error) throw error;
      setBlockExercises(data || []);
    } catch (error) {
      console.error("Error loading block exercises:", error);
    }
  };

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("workout_blocks")
        .insert({
          name: formData.name,
          description: formData.description,
          professor_id: user.id,
        });

      if (error) throw error;

      toast({ title: "Bloco de treino criado com sucesso" });
      setIsDialogOpen(false);
      setFormData({ name: "", description: "" });
      loadWorkoutBlocks();
    } catch (error) {
      console.error("Error creating workout block:", error);
      toast({
        title: "Erro ao criar bloco de treino",
        variant: "destructive",
      });
    }
  };

  const handleAddExercise = async (blockId: string) => {
    try {
      const nextOrder = blockExercises.length;
      const { error } = await supabase
        .from("workout_exercises")
        .insert({
          workout_block_id: blockId,
          exercise_id: exercises[0]?.id,
          sets: 3,
          reps: "12",
          rest_seconds: 60,
          order_index: nextOrder,
        });

      if (error) throw error;
      loadBlockExercises(blockId);
    } catch (error) {
      console.error("Error adding exercise:", error);
      toast({
        title: "Erro ao adicionar exercício",
        variant: "destructive",
      });
    }
  };

  const handleDeleteExercise = async (exerciseId: string, blockId: string) => {
    try {
      const { error } = await supabase
        .from("workout_exercises")
        .delete()
        .eq("id", exerciseId);

      if (error) throw error;
      loadBlockExercises(blockId);
    } catch (error) {
      console.error("Error deleting exercise:", error);
    }
  };

  const openBlockEditor = (block: WorkoutBlock) => {
    setSelectedBlock(block);
    loadBlockExercises(block.id);
  };

  return (
    <ProfessorLayout>
      <SubscriptionGuard feature="o montador de treinos">
        <div className="space-y-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Montador de Treinos</h1>
            <p className="text-muted-foreground">Crie blocos de treino reutilizáveis</p>
          </div>

          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Novo Bloco
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workoutBlocks.map((block) => (
            <Card
              key={block.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => openBlockEditor(block)}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {block.name}
                  {block.exercises_count !== undefined && (
                    <span className="text-sm font-normal text-muted-foreground">
                      {block.exercises_count} exercício{block.exercises_count !== 1 ? 's' : ''}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {block.description && (
                  <p className="text-sm text-muted-foreground mb-3">{block.description}</p>
                )}
                {block.exercise_names && block.exercise_names.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground">Exercícios:</p>
                    <ul className="text-sm space-y-1">
                      {block.exercise_names.slice(0, 5).map((name, idx) => (
                        <li key={idx} className="text-foreground flex items-start">
                          <span className="text-primary mr-2">•</span>
                          <span>{name}</span>
                        </li>
                      ))}
                      {block.exercise_names.length > 5 && (
                        <li className="text-muted-foreground text-xs italic">
                          +{block.exercise_names.length - 5} mais...
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Bloco de Treino</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateBlock} className="space-y-4">
              <div className="space-y-2">
                <Label>Nome do Bloco</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Treino A - Peito e Tríceps"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Descrição opcional..."
                  rows={3}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Criar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={!!selectedBlock} onOpenChange={(open) => !open && setSelectedBlock(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedBlock?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Button onClick={() => selectedBlock && handleAddExercise(selectedBlock.id)}>
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Exercício
              </Button>

              <div className="space-y-2">
                {blockExercises.map((exercise) => {
                  const exerciseData = exercises.find(ex => ex.id === exercise.exercise_id);
                  return (
                    <Card key={exercise.id}>
                      <CardContent className="py-4">
                        <div className="flex items-center gap-4">
                          <GripVertical className="text-muted-foreground" />
                          <div className="flex-1 grid grid-cols-4 gap-4">
                            <Select 
                              defaultValue={exercise.exercise_id}
                              onValueChange={async (value) => {
                                const { error } = await supabase
                                  .from("workout_exercises")
                                  .update({ exercise_id: value })
                                  .eq("id", exercise.id);
                                if (!error) loadBlockExercises(selectedBlock!.id);
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {exercises.map((ex) => (
                                  <SelectItem key={ex.id} value={ex.id}>
                                    {ex.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input 
                              type="number" 
                              defaultValue={exercise.sets} 
                              placeholder="Séries"
                              onBlur={async (e) => {
                                const { error } = await supabase
                                  .from("workout_exercises")
                                  .update({ sets: parseInt(e.target.value) })
                                  .eq("id", exercise.id);
                                if (!error) loadBlockExercises(selectedBlock!.id);
                              }}
                            />
                            <Input 
                              defaultValue={exercise.reps} 
                              placeholder="Reps"
                              onBlur={async (e) => {
                                const { error } = await supabase
                                  .from("workout_exercises")
                                  .update({ reps: e.target.value })
                                  .eq("id", exercise.id);
                                if (!error) loadBlockExercises(selectedBlock!.id);
                              }}
                            />
                            <Input 
                              type="number" 
                              defaultValue={exercise.rest_seconds || 60} 
                              placeholder="Descanso (s)"
                              onBlur={async (e) => {
                                const { error } = await supabase
                                  .from("workout_exercises")
                                  .update({ rest_seconds: parseInt(e.target.value) })
                                  .eq("id", exercise.id);
                                if (!error) loadBlockExercises(selectedBlock!.id);
                              }}
                            />
                          </div>
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => selectedBlock && handleDeleteExercise(exercise.id, selectedBlock.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        {exerciseData?.video_url && (
                          <div className="mt-2 ml-10">
                            <div className="aspect-video w-full max-w-md rounded-md overflow-hidden bg-muted">
                              {exerciseData.video_url.includes('youtube.com') || exerciseData.video_url.includes('youtu.be') ? (
                                <iframe
                                  width="100%"
                                  height="100%"
                                  src={exerciseData.video_url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                                  title={exerciseData.name}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                              ) : (
                                <video controls className="w-full h-full">
                                  <source src={exerciseData.video_url} />
                                </video>
                              )}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      </SubscriptionGuard>
    </ProfessorLayout>
  );
};

export default WorkoutBuilder;