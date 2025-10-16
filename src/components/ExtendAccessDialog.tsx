import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ExtendAccessDialogProps {
  studentId: string;
  currentEndDate: string | null;
  onSuccess: () => void;
}

const ExtendAccessDialog = ({ studentId, currentEndDate, onSuccess }: ExtendAccessDialogProps) => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [customDays, setCustomDays] = useState("");

  const extendAccess = async (days: number) => {
    try {
      const baseDate = currentEndDate && new Date(currentEndDate) > new Date() 
        ? new Date(currentEndDate) 
        : new Date();
      
      const newEndDate = new Date(baseDate);
      newEndDate.setDate(newEndDate.getDate() + days);

      const { error } = await supabase
        .from("students")
        .update({ 
          access_end_date: newEndDate.toISOString().split('T')[0],
          access_start_date: currentEndDate ? undefined : new Date().toISOString().split('T')[0]
        })
        .eq("id", studentId);

      if (error) throw error;

      toast({ title: `Acesso estendido por ${days} dias com sucesso` });
      setIsOpen(false);
      setCustomDays("");
      onSuccess();
    } catch (error) {
      console.error("Error extending access:", error);
      toast({
        title: "Erro ao estender acesso",
        variant: "destructive",
      });
    }
  };

  const periods = [
    { label: "15 dias", days: 15 },
    { label: "1 mês", days: 30 },
    { label: "2 meses", days: 60 },
    { label: "3 meses", days: 90 },
    { label: "6 meses", days: 180 },
    { label: "1 ano", days: 365 },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Calendar className="mr-2 h-4 w-4" />
          Estender Acesso
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Estender Período de Acesso</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {periods.map((period) => (
              <Button
                key={period.days}
                variant="outline"
                onClick={() => extendAccess(period.days)}
                className="h-16 flex flex-col gap-1"
              >
                <Plus className="h-4 w-4" />
                <span className="text-sm font-medium">{period.label}</span>
              </Button>
            ))}
          </div>

          <div className="space-y-2">
            <Label>Ou digite quantos dias deseja adicionar</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                min="1"
                placeholder="Ex: 45"
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
              />
              <Button
                onClick={() => {
                  const days = parseInt(customDays);
                  if (days > 0) {
                    extendAccess(days);
                  }
                }}
                disabled={!customDays || parseInt(customDays) <= 0}
              >
                Adicionar
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExtendAccessDialog;
