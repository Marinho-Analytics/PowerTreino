import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, TrendingUp, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProfessorLayout from "@/components/layouts/ProfessorLayout";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { DateRange } from "react-day-picker";
import SubscriptionGuard from "@/components/SubscriptionGuard";

interface Student {
  id: string;
  full_name: string;
}

interface ProgressEntry {
  id: string;
  student_id: string;
  entry_date: string;
  weight: number | null;
  body_fat_percentage: number | null;
  measurements: any;
  notes: string | null;
}

const Progress = () => {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [progressEntries, setProgressEntries] = useState<ProgressEntry[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState<"all" | "30" | "90" | "180">("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [formData, setFormData] = useState({
    entry_date: new Date().toISOString().split("T")[0],
    weight: "",
    body_fat_percentage: "",
    chest: "",
    waist: "",
    hips: "",
    right_arm: "",
    left_arm: "",
    right_thigh: "",
    left_thigh: "",
    notes: "",
  });

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      loadProgressEntries();
    }
  }, [selectedStudent]);

  const loadStudents = async () => {
    try {
      const { data, error } = await supabase
        .from("students")
        .select("id, full_name")
        .eq("is_active", true)
        .order("full_name");

      if (error) throw error;
      setStudents(data || []);
    } catch (error) {
      console.error("Error loading students:", error);
    }
  };

  const loadProgressEntries = async () => {
    try {
      const { data, error } = await supabase
        .from("progress_entries")
        .select("*")
        .eq("student_id", selectedStudent)
        .order("entry_date", { ascending: false });

      if (error) throw error;
      setProgressEntries(data || []);
    } catch (error) {
      console.error("Error loading progress entries:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const measurements = {
        chest: formData.chest ? parseFloat(formData.chest) : null,
        waist: formData.waist ? parseFloat(formData.waist) : null,
        hips: formData.hips ? parseFloat(formData.hips) : null,
        right_arm: formData.right_arm ? parseFloat(formData.right_arm) : null,
        left_arm: formData.left_arm ? parseFloat(formData.left_arm) : null,
        right_thigh: formData.right_thigh ? parseFloat(formData.right_thigh) : null,
        left_thigh: formData.left_thigh ? parseFloat(formData.left_thigh) : null,
      };

      const { error } = await supabase
        .from("progress_entries")
        .insert({
          student_id: selectedStudent,
          entry_date: formData.entry_date,
          weight: formData.weight ? parseFloat(formData.weight) : null,
          body_fat_percentage: formData.body_fat_percentage ? parseFloat(formData.body_fat_percentage) : null,
          measurements,
          notes: formData.notes,
        });

      if (error) throw error;

      toast({ title: "Progresso registrado com sucesso" });
      setIsDialogOpen(false);
      setFormData({
        entry_date: new Date().toISOString().split("T")[0],
        weight: "",
        body_fat_percentage: "",
        chest: "",
        waist: "",
        hips: "",
        right_arm: "",
        left_arm: "",
        right_thigh: "",
        left_thigh: "",
        notes: "",
      });
      loadProgressEntries();
    } catch (error) {
      console.error("Error saving progress:", error);
      toast({
        title: "Erro ao salvar progresso",
        variant: "destructive",
      });
    }
  };

  const filteredProgress = progressEntries.filter(entry => {
    const entryDate = new Date(entry.entry_date);
    
    // Filtro por range customizado
    if (dateRange?.from) {
      if (dateRange.to) {
        return entryDate >= dateRange.from && entryDate <= dateRange.to;
      }
      return entryDate >= dateRange.from;
    }
    
    // Filtro por período predefinido
    if (dateFilter === "all") return true;
    const days = parseInt(dateFilter);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    return entryDate >= cutoffDate;
  });

  return (
    <ProfessorLayout>
      <SubscriptionGuard feature="o acompanhamento de progresso">
        <div className="space-y-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Acompanhamento de Progresso</h1>
            <p className="text-muted-foreground">Registre e acompanhe a evolução dos alunos</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!selectedStudent}>
                <Plus className="mr-2 h-4 w-4" />
                Nova Avaliação
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Nova Avaliação</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Data da Avaliação</Label>
                  <Input
                    type="date"
                    value={formData.entry_date}
                    onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                    required
                  />
                </div>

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
                    <Label>% Gordura</Label>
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
                  <Label className="text-base font-semibold">Medidas (cm)</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm">Peitoral</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.chest}
                        onChange={(e) => setFormData({ ...formData, chest: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Cintura</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.waist}
                        onChange={(e) => setFormData({ ...formData, waist: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Quadril</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.hips}
                        onChange={(e) => setFormData({ ...formData, hips: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Braço Direito</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.right_arm}
                        onChange={(e) => setFormData({ ...formData, right_arm: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Braço Esquerdo</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.left_arm}
                        onChange={(e) => setFormData({ ...formData, left_arm: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Coxa Direita</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.right_thigh}
                        onChange={(e) => setFormData({ ...formData, right_thigh: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm">Coxa Esquerda</Label>
                      <Input
                        type="number"
                        step="0.1"
                        value={formData.left_thigh}
                        onChange={(e) => setFormData({ ...formData, left_thigh: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    placeholder="Observações sobre a avaliação..."
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">Salvar Avaliação</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <Label>Selecione o Aluno</Label>
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger>
                <SelectValue placeholder="Escolha um aluno..." />
              </SelectTrigger>
              <SelectContent>
                {students.map((student) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedStudent && (
            <div className="space-y-4">
              <div>
                <Label>Período Rápido</Label>
                <Select value={dateFilter} onValueChange={(value: any) => { setDateFilter(value); setDateRange(undefined); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os registros</SelectItem>
                    <SelectItem value="30">Últimos 30 dias</SelectItem>
                    <SelectItem value="90">Últimos 3 meses</SelectItem>
                    <SelectItem value="180">Últimos 6 meses</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Ou Selecione Período Customizado</Label>
                <DateRangeFilter dateRange={dateRange} onDateChange={(range) => { setDateRange(range); setDateFilter("all"); }} />
              </div>
            </div>
          )}
        </div>

        {selectedStudent && (
          <div className="space-y-4">
            {filteredProgress.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <TrendingUp className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma avaliação registrada ainda</p>
                </CardContent>
              </Card>
            ) : (
              filteredProgress.map((entry) => (
                <Card key={entry.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      {new Date(entry.entry_date).toLocaleDateString("pt-BR")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {entry.weight && (
                      <div>
                        <p className="text-sm text-muted-foreground">Peso</p>
                        <p className="text-xl font-semibold">{entry.weight} kg</p>
                      </div>
                    )}
                    {entry.body_fat_percentage && (
                      <div>
                        <p className="text-sm text-muted-foreground">% Gordura</p>
                        <p className="text-xl font-semibold">{entry.body_fat_percentage}%</p>
                      </div>
                    )}
                    {entry.measurements && Object.keys(entry.measurements).length > 0 && (
                      <>
                        {entry.measurements.chest && (
                          <div>
                            <p className="text-sm text-muted-foreground">Peitoral</p>
                            <p className="text-xl font-semibold">{entry.measurements.chest} cm</p>
                          </div>
                        )}
                        {entry.measurements.waist && (
                          <div>
                            <p className="text-sm text-muted-foreground">Cintura</p>
                            <p className="text-xl font-semibold">{entry.measurements.waist} cm</p>
                          </div>
                        )}
                      </>
                    )}
                    {entry.notes && (
                      <div className="col-span-2 md:col-span-4">
                        <p className="text-sm text-muted-foreground">Observações</p>
                        <p className="text-sm">{entry.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
      </SubscriptionGuard>
    </ProfessorLayout>
  );
};

export default Progress;