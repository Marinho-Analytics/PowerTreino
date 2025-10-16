import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Calendar, Target, FileText, Upload } from "lucide-react";
import StudentLayout from "@/components/layouts/StudentLayout";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { ImageCropper } from "@/components/ImageCropper";
import { getInitials, capitalizeWords } from "@/lib/textUtils";

interface StudentProfile {
  id: string;
  full_name: string;
  email: string;
  birth_date: string | null;
  goals: string | null;
  medical_notes: string | null;
  avatar_url: string | null;
}

const StudentProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tempAvatarUrl, setTempAvatarUrl] = useState("");
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [formData, setFormData] = useState({
    goals: "",
    medical_notes: "",
  });

  useEffect(() => {
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("students")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      
      setProfile(data);
      setAvatarUrl(data.avatar_url || "");
      setFormData({
        goals: data.goals || "",
        medical_notes: data.medical_notes || "",
      });
    } catch (error: any) {
      console.error("Error loading profile:", error);
      toast.error("Erro ao carregar perfil");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5242880) {
        toast.error("A imagem deve ter no máximo 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempAvatarUrl(reader.result as string);
        setShowCropper(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedImage: Blob) => {
    setCroppedBlob(croppedImage);
    const url = URL.createObjectURL(croppedImage);
    setAvatarUrl(url);
    setShowCropper(false);
  };

  const handleCropCancel = () => {
    setShowCropper(false);
    setTempAvatarUrl("");
  };

  const handleSave = async () => {
    if (!profile) return;

    setSaving(true);
    try {
      let finalAvatarUrl = avatarUrl;

      // Upload avatar if a cropped image exists
      if (croppedBlob) {
        const fileName = `${user?.id}/${Date.now()}.jpg`;
        
        // Delete old avatar if exists
        if (profile.avatar_url && profile.avatar_url.includes('avatars')) {
          const oldPath = profile.avatar_url.split('/avatars/').pop();
          if (oldPath) {
            await supabase.storage.from('avatars').remove([oldPath]);
          }
        }

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, croppedBlob);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);

        finalAvatarUrl = publicUrl;
      }

      const { error } = await supabase
        .from("students")
        .update({
          goals: formData.goals,
          medical_notes: formData.medical_notes,
          avatar_url: finalAvatarUrl,
        })
        .eq("id", profile.id);

      if (error) throw error;

      toast.success("Perfil atualizado com sucesso!");
      setCroppedBlob(null);
      loadProfile();
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast.error("Erro ao atualizar perfil");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Carregando perfil...</p>
        </div>
      </StudentLayout>
    );
  }

  if (!profile) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Perfil não encontrado</p>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Meu Perfil</h1>
          <p className="text-muted-foreground">
            Visualize e atualize suas informações pessoais
          </p>
        </div>

        {/* Informações básicas (somente leitura) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Informações Básicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={avatarUrl} className="object-cover" />
                <AvatarFallback>
                  {getInitials(profile.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Label htmlFor="avatarFile" className="cursor-pointer">
                  <div className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors w-fit">
                    <Upload className="h-4 w-4" />
                    Alterar Foto
                  </div>
                </Label>
                <Input
                  id="avatarFile"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WEBP ou GIF (máx. 5MB)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Nome Completo</Label>
                <Input value={capitalizeWords(profile.full_name)} disabled />
              </div>
              <div>
                <Label>E-mail</Label>
                <Input value={profile.email} disabled />
              </div>
            </div>

            <ImageCropper
              image={tempAvatarUrl}
              open={showCropper}
              onComplete={handleCropComplete}
              onCancel={handleCropCancel}
            />

            {profile.birth_date && (
              <div>
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Data de Nascimento
                </Label>
                <Input
                  value={new Date(profile.birth_date).toLocaleDateString('pt-BR')}
                  disabled
                />
              </div>
            )}

            <p className="text-sm text-muted-foreground">
              Para alterar essas informações, entre em contato com seu personal trainer.
            </p>
          </CardContent>
        </Card>

        {/* Objetivos (editável) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Meus Objetivos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="goals">Descreva seus objetivos</Label>
              <Textarea
                id="goals"
                placeholder="Ex: Ganhar massa muscular, perder gordura, melhorar condicionamento..."
                value={formData.goals}
                onChange={(e) => setFormData({ ...formData, goals: e.target.value })}
                rows={4}
              />
            </div>
          </CardContent>
        </Card>

        {/* Observações médicas (editável) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Observações Médicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="medical_notes">Informações médicas importantes</Label>
              <Textarea
                id="medical_notes"
                placeholder="Ex: Lesões, restrições, alergias, medicamentos..."
                value={formData.medical_notes}
                onChange={(e) =>
                  setFormData({ ...formData, medical_notes: e.target.value })
                }
                rows={4}
              />
            </div>

            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : "Salvar Alterações"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default StudentProfile;
