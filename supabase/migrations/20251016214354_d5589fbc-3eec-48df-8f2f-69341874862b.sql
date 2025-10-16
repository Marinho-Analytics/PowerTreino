
-- Permitir que alunos criem suas próprias entradas de progresso
CREATE POLICY "Students can create own progress"
ON progress_entries
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM students
    WHERE students.id = progress_entries.student_id
    AND students.user_id = auth.uid()
  )
);
