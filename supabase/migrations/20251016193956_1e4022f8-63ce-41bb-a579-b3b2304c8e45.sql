-- Permitir que admins vejam todos os alunos para contar corretamente
CREATE POLICY "Admins podem ver todos os alunos"
ON public.students
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));