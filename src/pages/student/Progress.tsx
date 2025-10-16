import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TrendingUp, Calendar, Weight, Ruler, Plus } from "lucide-react";
import StudentLayout from "@/components/layouts/StudentLayout";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface ProgressEntry {
  id: string;
  entry_date: string;
  weight: number | null;
  body_fat_percentage: number | null;
  measurements: any;
  notes: string | null;
}

const StudentProgress = () => {
  const { user } = useAuth();
  const [progressData, setProgressData] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    weight: "",
    body_fat_percentage: "",
    notes: "",
    chest: "",
    waist: "",
    hips: "",
    arms: "",
    thighs: "",
  });

  useEffect(() => {
    loadProgress();
  }, [user]);

  const loadProgress = async () => {
    if (!user) return;

    try {
      const { data: student, error: studentError } = await supabase
        .from("students")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (studentError) throw studentError;
      setStudentId(student.id);

      const { data, error } = await supabase
        .from("progress_entries")
        .select("*")
        .eq("student_id", student.id)
        .order("entry_date", { ascending: false });

      if (error) throw error;
      setProgressData(data || []);
    } catch (error: any) {
      console.error("Error loading progress:", error);
      toast.error("Erro ao carregar progresso");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!studentId) {
      toast.error("Erro ao identificar estudante");
      return;
    }

    try {
      const measurements: any = {};
      if (formData.chest) measurements.peito = parseFloat(formData.chest);
      if (formData.waist) measurements.cintura = parseFloat(formData.waist);
      if (formData.hips) measurements.quadril = parseFloat(formData.hips);
      if (formData.arms) measurements.bracos = parseFloat(formData.arms);
      if (formData.thighs) measurements.coxas = parseFloat(formData.thighs);

      const { error } = await supabase
        .from("progress_entries")
        .insert({
          student_id: studentId,
          entry_date: new Date().toISOString().split('T')[0],
          weight: formData.weight ? parseFloat(formData.weight) : null,
          body_fat_percentage: formData.body_fat_percentage ? parseFloat(formData.body_fat_percentage) : null,
          notes: formData.notes || null,
          measurements: Object.keys(measurements).length > 0 ? measurements : null,
        });

      if (error) throw error;

      toast.success("Progresso registrado com sucesso");
      setIsDialogOpen(false);
      setFormData({
        weight: "",
        body_fat_percentage: "",
        notes: "",
        chest: "",
        waist: "",
        hips: "",
        arms: "",
        thighs: "",
      });
      loadProgress();
    } catch (error: any) {
      console.error("Error saving progress:", error);
      toast.error("Erro ao salvar progresso");
    }
  };

  const chartData = progressData
    .slice()
    .reverse()
    .map((entry) => ({
      date: new Date(entry.entry_date).toLocaleDateString('pt-BR'),
      peso: entry.weight,
      gordura: entry.body_fat_percentage,
    }));

  const latestEntry = progressData[0];

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Carregando progresso...</p>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Meu Progresso</h1>
            <p className="text-muted-foreground">
              Acompanhe sua evolução física ao longo do tempo
            </p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Registrar Progresso
          </Button>
        </div>

        {progressData.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <TrendingUp className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">
                Ainda não há registros de progresso.
                <br />
                Seu personal trainer adicionará suas medições em breve.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Cards de status atual */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestEntry.weight && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Peso Atual
                    </CardTitle>
                    <Weight className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{latestEntry.weight} kg</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Última medição: {new Date(latestEntry.entry_date).toLocaleDateString('pt-BR')}
                    </p>
                  </CardContent>
                </Card>
              )}

              {latestEntry.body_fat_percentage && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      % Gordura Corporal
                    </CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{latestEntry.body_fat_percentage}%</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Última medição: {new Date(latestEntry.entry_date).toLocaleDateString('pt-BR')}
                    </p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total de Registros
                  </CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{progressData.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    medições realizadas
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Gráfico de evolução */}
            {chartData.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>Evolução do Peso e Gordura Corporal</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      {chartData.some(d => d.peso) && (
                        <Line 
                          type="monotone" 
                          dataKey="peso" 
                          stroke="hsl(var(--primary))" 
                          name="Peso (kg)"
                          strokeWidth={2}
                        />
                      )}
                      {chartData.some(d => d.gordura) && (
                        <Line 
                          type="monotone" 
                          dataKey="gordura" 
                          stroke="hsl(var(--chart-2))" 
                          name="Gordura (%)"
                          strokeWidth={2}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Histórico de medições */}
            <Card>
              <CardHeader>
                <CardTitle>Histórico de Medições</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {progressData.map((entry) => (
                    <div
                      key={entry.id}
                      className="border border-border rounded-lg p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">
                            {new Date(entry.entry_date).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {entry.weight && (
                          <div>
                            <span className="text-muted-foreground">Peso:</span>
                            <span className="ml-2 font-medium">{entry.weight} kg</span>
                          </div>
                        )}
                        {entry.body_fat_percentage && (
                          <div>
                            <span className="text-muted-foreground">Gordura:</span>
                            <span className="ml-2 font-medium">{entry.body_fat_percentage}%</span>
                          </div>
                        )}
                      </div>

                      {entry.measurements && Object.keys(entry.measurements).length > 0 && (
                        <div className="pt-2 border-t border-border">
                          <p className="text-sm font-medium mb-2 flex items-center gap-2">
                            <Ruler className="h-4 w-4" />
                            Medidas:
                          </p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                            {Object.entries(entry.measurements).map(([key, value]) => (
                              <div key={key}>
                                <span className="text-muted-foreground capitalize">{key}:</span>
                                <span className="ml-2 font-medium">{String(value)} cm</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {entry.notes && (
                        <div className="pt-2 border-t border-border">
                          <p className="text-sm text-muted-foreground">{entry.notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Registrar Progresso</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Peso (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    placeholder="Ex: 75.5"
                  />
                </div>
                <div className="space-y-2">
                  <Label>% Gordura Corporal</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.body_fat_percentage}
                    onChange={(e) => setFormData({ ...formData, body_fat_percentage: e.target.value })}
                    placeholder="Ex: 15.5"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-base font-semibold">Medidas Corporais (cm)</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Peito</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.chest}
                      onChange={(e) => setFormData({ ...formData, chest: e.target.value })}
                      placeholder="Ex: 95"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Cintura</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.waist}
                      onChange={(e) => setFormData({ ...formData, waist: e.target.value })}
                      placeholder="Ex: 80"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Quadril</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.hips}
                      onChange={(e) => setFormData({ ...formData, hips: e.target.value })}
                      placeholder="Ex: 95"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Braços</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.arms}
                      onChange={(e) => setFormData({ ...formData, arms: e.target.value })}
                      placeholder="Ex: 35"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Coxas</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.thighs}
                      onChange={(e) => setFormData({ ...formData, thighs: e.target.value })}
                      placeholder="Ex: 55"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Adicione observações sobre sua evolução..."
                  rows={3}
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Salvar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </StudentLayout>
  );
};

export default StudentProgress;
