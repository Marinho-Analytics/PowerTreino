-- Adicionar novos campos na tabela exercises
ALTER TABLE public.exercises
ADD COLUMN IF NOT EXISTS primary_muscle TEXT,
ADD COLUMN IF NOT EXISTS secondary_muscles TEXT[],
ADD COLUMN IF NOT EXISTS exercise_focus TEXT,
ADD COLUMN IF NOT EXISTS video_file_path TEXT;

-- Criar bucket para vídeos de exercícios
INSERT INTO storage.buckets (id, name, public)
VALUES ('exercise-videos', 'exercise-videos', true)
ON CONFLICT (id) DO NOTHING;

-- Criar políticas de storage para vídeos de exercícios
CREATE POLICY "Professores podem fazer upload de vídeos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'exercise-videos' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Vídeos são publicamente acessíveis"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'exercise-videos');

CREATE POLICY "Professores podem atualizar seus vídeos"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'exercise-videos' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Professores podem deletar seus vídeos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'exercise-videos' AND
  (storage.foldername(name))[1] = auth.uid()::text
);