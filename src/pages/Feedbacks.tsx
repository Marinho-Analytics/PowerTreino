import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageSquare, Plus, Send, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ProfessorLayout from "@/components/layouts/ProfessorLayout";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { DateRange } from "react-day-picker";
import SubscriptionGuard from "@/components/SubscriptionGuard";

interface Student {
  id: string;
  full_name: string;
}

interface Feedback {
  id: string;
  message: string;
  sender_role: string;
  created_at: string;
  is_read: boolean;
  student_id: string;
}

const Feedbacks = () => {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string>("");
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [filterUnread, setFilterUnread] = useState(false);
  const [filterRole, setFilterRole] = useState<"all" | "professor" | "aluno">("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    if (selectedStudent) {
      loadFeedbacks();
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

  const loadFeedbacks = async () => {
    try {
      const { data, error } = await supabase
        .from("feedbacks")
        .select("*")
        .eq("student_id", selectedStudent)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFeedbacks(data || []);
    } catch (error) {
      console.error("Error loading feedbacks:", error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!message.trim()) return;

    try {
      const { error } = await supabase
        .from("feedbacks")
        .insert({
          student_id: selectedStudent,
          message: message.trim(),
          sender_role: "professor",
          is_read: false,
        });

      if (error) throw error;

      toast({ title: "Mensagem enviada com sucesso" });
      setMessage("");
      setIsDialogOpen(false);
      loadFeedbacks();
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Erro ao enviar mensagem",
        variant: "destructive",
      });
    }
  };

  const filteredFeedbacks = feedbacks.filter(feedback => {
    if (filterUnread && feedback.is_read) return false;
    if (filterRole !== "all" && feedback.sender_role !== filterRole) return false;
    
    // Filtro por data
    if (dateRange?.from) {
      const feedbackDate = new Date(feedback.created_at);
      if (dateRange.to) {
        return feedbackDate >= dateRange.from && feedbackDate <= dateRange.to;
      }
      return feedbackDate >= dateRange.from;
    }
    
    return true;
  });

  return (
    <ProfessorLayout>
      <SubscriptionGuard feature="os feedbacks">
        <div className="space-y-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Feedbacks e Mensagens</h1>
            <p className="text-muted-foreground">Comunique-se com seus alunos</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!selectedStudent}>
                <Plus className="mr-2 h-4 w-4" />
                Nova Mensagem
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Enviar Mensagem</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSendMessage} className="space-y-4">
                <div className="space-y-2">
                  <Label>Mensagem</Label>
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Digite sua mensagem..."
                    rows={5}
                    required
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    <Send className="mr-2 h-4 w-4" />
                    Enviar
                  </Button>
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
              <div className="flex gap-4">
                <Button
                  variant={filterUnread ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterUnread(!filterUnread)}
                >
                  <Filter className="mr-2 h-4 w-4" />
                  Apenas Não Lidas
                </Button>
                <Select value={filterRole} onValueChange={(value: any) => setFilterRole(value)}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="professor">Professor</SelectItem>
                    <SelectItem value="aluno">Aluno</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Filtrar por Período</Label>
                <DateRangeFilter dateRange={dateRange} onDateChange={setDateRange} />
              </div>
            </div>
          )}
        </div>

        {selectedStudent && (
          <div className="space-y-4">
            {filteredFeedbacks.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhuma mensagem ainda</p>
                </CardContent>
              </Card>
            ) : (
              filteredFeedbacks.map((feedback) => (
                <Card
                  key={feedback.id}
                  className={feedback.sender_role === "professor" ? "ml-12" : "mr-12"}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">
                        {feedback.sender_role === "professor" ? "Você" : "Aluno"}
                      </CardTitle>
                      <span className="text-xs text-muted-foreground">
                        {new Date(feedback.created_at).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-foreground">{feedback.message}</p>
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

export default Feedbacks;