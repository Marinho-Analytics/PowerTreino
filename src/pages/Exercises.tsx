import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Dumbbell, Video, Edit, Trash2, Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import ProfessorLayout from "@/components/layouts/ProfessorLayout";
import SubscriptionGuard from "@/components/SubscriptionGuard";
import { Badge } from "@/components/ui/badge";

interface Exercise {
  id: string;
  name: string;
  description: string | null;
  video_url: string | null;
  video_file_path: string | null;
  muscle_group: string | null;
  primary_muscle: string | null;
  secondary_muscles: string[] | null;
  exercise_focus: string | null;
  is_global: boolean;
  professor_id: string | null;
}

const muscleGroups = [
  "Peito",
  "Costas",
  "Ombros",
  "Bíceps",
  "Tríceps",
  "Pernas",
  "Abdômen",
  "Glúteos",
  "Antebraço",
  "Panturrilha"
];

const exerciseFocusOptions = [
  "Peito Superior",
  "Peito Inferior",
  "Peito Médio",
  "Costas Superior",
  "Costas Inferior",
  "Costas Média",
  "Ombro Anterior",
  "Ombro Lateral",
  "Ombro Posterior",
  "Quadríceps",
  "Posterior de Coxa",
  "Glúteo Superior",
  "Glúteo Médio",
  "Abdômen Superior",
  "Abdômen Inferior",
  "Oblíquos",
];

const Exercises = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [uploading, setUploading] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [secondaryMusclesInput, setSecondaryMusclesInput] = useState<string[]>([]);
  const [newSecondaryMuscle, setNewSecondaryMuscle] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    video_url: "",
    muscle_group: "",
    primary_muscle: "",
    exercise_focus: "",
  });

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      const { data, error } = await supabase
        .from("exercises")
        .select("*")
        .order("name");

      if (error) throw error;
      setExercises(data || []);
    } catch (error) {
      console.error("Error loading exercises:", error);
      toast({
        title: "Erro ao carregar exercícios",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) {
        toast({
          title: "Arquivo muito grande",
          description: "O vídeo deve ter no máximo 100MB",
          variant: "destructive",
        });
        return;
      }

      setVideoFile(file);
      const url = URL.createObjectURL(file);
      setVideoPreview(url);
    }
  };

  const uploadVideo = async (): Promise<string | null> => {
    if (!videoFile || !user) return null;

    setUploading(true);
    try {
      const fileExt = videoFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError, data } = await supabase.storage
        .from('exercise-videos')
        .upload(fileName, videoFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('exercise-videos')
        .getPublicUrl(fileName);

      return fileName;
    } catch (error) {
      console.error("Error uploading video:", error);
      toast({
        title: "Erro ao fazer upload do vídeo",
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      let videoPath = editingExercise?.video_file_path || null;
      
      if (videoFile) {
        const uploadedPath = await uploadVideo();
        if (uploadedPath) {
          videoPath = uploadedPath;
          
          // Delete old video if editing
          if (editingExercise?.video_file_path) {
            await supabase.storage
              .from('exercise-videos')
              .remove([editingExercise.video_file_path]);
          }
        }
      }

      const exerciseData = {
        name: formData.name,
        description: formData.description,
        video_url: formData.video_url || null,
        video_file_path: videoPath,
        muscle_group: formData.muscle_group || null,
        primary_muscle: formData.primary_muscle || null,
        secondary_muscles: secondaryMusclesInput.length > 0 ? secondaryMusclesInput : null,
        exercise_focus: formData.exercise_focus || null,
      };

      if (editingExercise) {
        const { error } = await supabase
          .from("exercises")
          .update(exerciseData)
          .eq("id", editingExercise.id);

        if (error) throw error;
        toast({ title: "Exercício atualizado com sucesso" });
      } else {
        const { error } = await supabase
          .from("exercises")
          .insert({
            ...exerciseData,
            professor_id: user?.id,
            is_global: false,
          });

        if (error) throw error;
        toast({ title: "Exercício criado com sucesso" });
      }

      setIsDialogOpen(false);
      resetForm();
      loadExercises();
    } catch (error) {
      console.error("Error saving exercise:", error);
      toast({
        title: "Erro ao salvar exercício",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (exercise: Exercise) => {
    if (!confirm("Tem certeza que deseja excluir este exercício?")) return;

    try {
      // Delete video file if exists
      if (exercise.video_file_path) {
        await supabase.storage
          .from('exercise-videos')
          .remove([exercise.video_file_path]);
      }

      const { error } = await supabase
        .from("exercises")
        .delete()
        .eq("id", exercise.id);

      if (error) throw error;
      toast({ title: "Exercício excluído com sucesso" });
      loadExercises();
    } catch (error) {
      console.error("Error deleting exercise:", error);
      toast({
        title: "Erro ao excluir exercício",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setFormData({
      name: exercise.name,
      description: exercise.description || "",
      video_url: exercise.video_url || "",
      muscle_group: exercise.muscle_group || "",
      primary_muscle: exercise.primary_muscle || "",
      exercise_focus: exercise.exercise_focus || "",
    });
    setSecondaryMusclesInput(exercise.secondary_muscles || []);
    setVideoFile(null);
    setVideoPreview(null);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      video_url: "",
      muscle_group: "",
      primary_muscle: "",
      exercise_focus: "",
    });
    setSecondaryMusclesInput([]);
    setNewSecondaryMuscle("");
    setVideoFile(null);
    setVideoPreview(null);
    setEditingExercise(null);
  };

  const addSecondaryMuscle = () => {
    if (newSecondaryMuscle && !secondaryMusclesInput.includes(newSecondaryMuscle)) {
      setSecondaryMusclesInput([...secondaryMusclesInput, newSecondaryMuscle]);
      setNewSecondaryMuscle("");
    }
  };

  const removeSecondaryMuscle = (muscle: string) => {
    setSecondaryMusclesInput(secondaryMusclesInput.filter(m => m !== muscle));
  };

  const getVideoUrl = (exercise: Exercise) => {
    if (exercise.video_file_path) {
      const { data } = supabase.storage
        .from('exercise-videos')
        .getPublicUrl(exercise.video_file_path);
      return data.publicUrl;
    }
    return exercise.video_url;
  };

  const filteredExercises = exercises.filter((exercise) =>
    exercise.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exercise.muscle_group?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exercise.primary_muscle?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <ProfessorLayout>
      <SubscriptionGuard feature="a biblioteca de exercícios">
        <div className="space-y-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Biblioteca de Exercícios</h1>
            <p className="text-muted-foreground">Gerencie seus exercícios personalizados com vídeos e informações detalhadas</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Novo Exercício
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingExercise ? "Editar Exercício" : "Novo Exercício"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome do Exercício *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Supino Reto"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Grupo Muscular</Label>
                    <Select
                      value={formData.muscle_group}
                      onValueChange={(value) => setFormData({ ...formData, muscle_group: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {muscleGroups.map((group) => (
                          <SelectItem key={group} value={group}>
                            {group}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Músculo Principal</Label>
                    <Select
                      value={formData.primary_muscle}
                      onValueChange={(value) => setFormData({ ...formData, primary_muscle: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {muscleGroups.map((muscle) => (
                          <SelectItem key={muscle} value={muscle}>
                            {muscle}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Músculos Secundários</Label>
                  <div className="flex gap-2">
                    <Select
                      value={newSecondaryMuscle}
                      onValueChange={setNewSecondaryMuscle}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Adicionar músculo..." />
                      </SelectTrigger>
                      <SelectContent>
                        {muscleGroups.filter(m => !secondaryMusclesInput.includes(m)).map((muscle) => (
                          <SelectItem key={muscle} value={muscle}>
                            {muscle}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" onClick={addSecondaryMuscle} disabled={!newSecondaryMuscle}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {secondaryMusclesInput.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {secondaryMusclesInput.map((muscle) => (
                        <Badge key={muscle} variant="secondary" className="gap-1">
                          {muscle}
                          <X 
                            className="h-3 w-3 cursor-pointer" 
                            onClick={() => removeSecondaryMuscle(muscle)}
                          />
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Foco do Exercício</Label>
                  <Select
                    value={formData.exercise_focus}
                    onValueChange={(value) => setFormData({ ...formData, exercise_focus: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o foco..." />
                    </SelectTrigger>
                    <SelectContent>
                      {exerciseFocusOptions.map((focus) => (
                        <SelectItem key={focus} value={focus}>
                          {focus}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Descreva a execução do exercício..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Vídeo do Exercício</Label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        type="file"
                        accept="video/*"
                        onChange={handleVideoChange}
                        className="hidden"
                        id="video-upload"
                      />
                      <label htmlFor="video-upload" className="flex-1">
                        <Button type="button" variant="outline" className="w-full" asChild>
                          <span>
                            <Upload className="mr-2 h-4 w-4" />
                            {videoFile ? videoFile.name : "Fazer upload de vídeo"}
                          </span>
                        </Button>
                      </label>
                    </div>
                    
                    {(videoPreview || (editingExercise?.video_file_path && !videoFile)) && (
                      <div className="aspect-video w-full rounded-md overflow-hidden bg-muted">
                        <video 
                          controls 
                          className="w-full h-full"
                          src={videoPreview || (editingExercise?.video_file_path ? getVideoUrl(editingExercise) : undefined)}
                        />
                      </div>
                    )}

                    <div className="text-sm text-muted-foreground">
                      <p>Ou insira um link do YouTube:</p>
                    </div>
                    <Input
                      value={formData.video_url}
                      onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={uploading}>
                    {uploading ? "Enviando..." : editingExercise ? "Atualizar" : "Criar"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Buscar por nome, grupo muscular ou músculo principal..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        ) : filteredExercises.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Dumbbell className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchTerm ? "Nenhum exercício encontrado" : "Nenhum exercício cadastrado"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map((exercise) => (
              <Card key={exercise.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center justify-between">
                    <span>{exercise.name}</span>
                    {exercise.is_global && (
                      <Badge variant="secondary">Global</Badge>
                    )}
                  </CardTitle>
                  <div className="space-y-1">
                    {exercise.muscle_group && (
                      <p className="text-sm text-muted-foreground">
                        <strong>Grupo:</strong> {exercise.muscle_group}
                      </p>
                    )}
                    {exercise.primary_muscle && (
                      <p className="text-sm text-muted-foreground">
                        <strong>Principal:</strong> {exercise.primary_muscle}
                      </p>
                    )}
                    {exercise.exercise_focus && (
                      <p className="text-sm text-muted-foreground">
                        <strong>Foco:</strong> {exercise.exercise_focus}
                      </p>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {exercise.secondary_muscles && exercise.secondary_muscles.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {exercise.secondary_muscles.map((muscle) => (
                        <Badge key={muscle} variant="outline" className="text-xs">
                          {muscle}
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  {exercise.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {exercise.description}
                    </p>
                  )}
                  
                  {(exercise.video_url || exercise.video_file_path) && (
                    <div className="aspect-video w-full rounded-md overflow-hidden bg-muted">
                      {exercise.video_url && (exercise.video_url.includes('youtube.com') || exercise.video_url.includes('youtu.be')) ? (
                        <iframe
                          width="100%"
                          height="100%"
                          src={exercise.video_url.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                          title={exercise.name}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full"
                        />
                      ) : (
                        <video controls className="w-full h-full">
                          <source src={getVideoUrl(exercise)} />
                        </video>
                      )}
                    </div>
                  )}
                  
                  {!exercise.is_global && (
                    <div className="flex gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(exercise)}
                        className="flex-1"
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Editar
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(exercise)}
                        className="flex-1"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Excluir
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      </SubscriptionGuard>
    </ProfessorLayout>
  );
};

export default Exercises;
