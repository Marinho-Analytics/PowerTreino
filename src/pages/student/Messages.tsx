import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send } from "lucide-react";
import StudentLayout from "@/components/layouts/StudentLayout";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Feedback {
  id: string;
  message: string;
  sender_role: "professor" | "aluno";
  created_at: string;
  is_read: boolean;
}

const StudentMessages = () => {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [studentId, setStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadMessages();
  }, [user]);

  const loadMessages = async () => {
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
        .from("feedbacks")
        .select("*")
        .eq("student_id", student.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setFeedbacks(data || []);
    } catch (error: any) {
      console.error("Error loading messages:", error);
      toast.error("Erro ao carregar mensagens");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !studentId) return;

    setSending(true);
    try {
      const { error } = await supabase.from("feedbacks").insert({
        student_id: studentId,
        message: newMessage,
        sender_role: "aluno",
      });

      if (error) throw error;

      toast.success("Mensagem enviada com sucesso!");
      setNewMessage("");
      loadMessages();
    } catch (error: any) {
      console.error("Error sending message:", error);
      toast.error("Erro ao enviar mensagem");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Carregando mensagens...</p>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Mensagens</h1>
          <p className="text-muted-foreground">
            Converse com seu personal trainer
          </p>
        </div>

        {/* Nova mensagem */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Enviar Nova Mensagem
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Digite sua mensagem, dúvida ou feedback..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              rows={4}
            />
            <Button 
              onClick={handleSendMessage} 
              disabled={!newMessage.trim() || sending}
              className="w-full md:w-auto"
            >
              <Send className="h-4 w-4 mr-2" />
              {sending ? "Enviando..." : "Enviar Mensagem"}
            </Button>
          </CardContent>
        </Card>

        {/* Histórico de mensagens */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Histórico de Conversas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {feedbacks.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Nenhuma mensagem ainda.
                  <br />
                  Envie sua primeira mensagem acima!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {feedbacks.map((feedback) => (
                  <div
                    key={feedback.id}
                    className={`p-4 rounded-lg border ${
                      feedback.sender_role === "aluno"
                        ? "bg-primary/5 border-primary/20 ml-auto max-w-[80%]"
                        : "bg-muted border-border mr-auto max-w-[80%]"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {feedback.sender_role === "aluno" ? "Você" : "Personal Trainer"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(feedback.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{feedback.message}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default StudentMessages;
