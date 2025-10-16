-- ============================================
-- MIGRAÇÃO COMPLETA DO LOVABLE CLOUD PARA SUPABASE PRÓPRIO
-- PowerTreino - Schema completo
-- ============================================

-- ============================================
-- 1. ENUMS E TIPOS CUSTOMIZADOS
-- ============================================

CREATE TYPE public.user_role AS ENUM ('professor', 'aluno', 'admin');
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- ============================================
-- 2. TABELAS
-- ============================================

-- Tabela: profiles
CREATE TABLE public.profiles (
    id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role public.user_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    avatar_url TEXT,
    PRIMARY KEY (id)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Tabela: user_roles
CREATE TABLE public.user_roles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    role public.app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Tabela: professor_management
CREATE TABLE public.professor_management (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    professor_id UUID NOT NULL,
    subscription_end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    payment_status TEXT DEFAULT 'active'
);

ALTER TABLE public.professor_management ENABLE ROW LEVEL SECURITY;

-- Tabela: students
CREATE TABLE public.students (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    professor_id UUID NOT NULL,
    user_id UUID,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    birth_date DATE,
    goals TEXT,
    medical_notes TEXT,
    avatar_url TEXT,
    access_start_date DATE,
    access_end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    initial_password TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Tabela: exercises
CREATE TABLE public.exercises (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    professor_id UUID,
    name TEXT NOT NULL,
    description TEXT,
    muscle_group TEXT,
    video_url TEXT,
    is_global BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

-- Tabela: workout_blocks
CREATE TABLE public.workout_blocks (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    professor_id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.workout_blocks ENABLE ROW LEVEL SECURITY;

-- Tabela: workout_exercises
CREATE TABLE public.workout_exercises (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    workout_block_id UUID NOT NULL,
    exercise_id UUID NOT NULL,
    order_index INTEGER NOT NULL,
    sets INTEGER NOT NULL,
    reps TEXT NOT NULL,
    rest_seconds INTEGER,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;

-- Tabela: student_workouts
CREATE TABLE public.student_workouts (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    student_id UUID NOT NULL,
    workout_block_id UUID NOT NULL,
    day_of_week INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.student_workouts ENABLE ROW LEVEL SECURITY;

-- Tabela: progress_entries
CREATE TABLE public.progress_entries (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    student_id UUID NOT NULL,
    entry_date DATE NOT NULL,
    weight NUMERIC,
    body_fat_percentage NUMERIC,
    measurements JSONB,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.progress_entries ENABLE ROW LEVEL SECURITY;

-- Tabela: feedbacks
CREATE TABLE public.feedbacks (
    id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    student_id UUID NOT NULL,
    sender_role public.user_role NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 3. FUNÇÕES
-- ============================================

-- Função: update_updated_at_column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;

-- Função: handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Novo Usuário'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'professor')
  );
  RETURN NEW;
END;
$function$;

-- Função: has_role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$function$;

-- ============================================
-- 4. TRIGGERS
-- ============================================

-- Trigger: on_auth_user_created
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Triggers para updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_exercises_updated_at
  BEFORE UPDATE ON public.exercises
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_workout_blocks_updated_at
  BEFORE UPDATE ON public.workout_blocks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_professor_management_updated_at
  BEFORE UPDATE ON public.professor_management
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Policies: profiles
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Policies: user_roles
CREATE POLICY "Usuários podem ver seus próprios roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins podem ver todos os roles"
  ON public.user_roles FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins podem gerenciar roles"
  ON public.user_roles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Policies: professor_management
CREATE POLICY "Admins podem gerenciar professores"
  ON public.professor_management FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Professores podem ver seus próprios dados"
  ON public.professor_management FOR SELECT
  USING (professor_id = auth.uid());

-- Policies: students
CREATE POLICY "Professors can view their students"
  ON public.students FOR SELECT
  USING (professor_id = auth.uid());

CREATE POLICY "Professors can insert their students"
  ON public.students FOR INSERT
  WITH CHECK (professor_id = auth.uid());

CREATE POLICY "Professors can update their students"
  ON public.students FOR UPDATE
  USING (professor_id = auth.uid());

CREATE POLICY "Professors can delete their students"
  ON public.students FOR DELETE
  USING (professor_id = auth.uid());

CREATE POLICY "Students can view own data"
  ON public.students FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Students can update own data"
  ON public.students FOR UPDATE
  USING (user_id = auth.uid());

-- Policies: exercises
CREATE POLICY "Professors can view own and global exercises"
  ON public.exercises FOR SELECT
  USING (is_global = TRUE OR professor_id = auth.uid());

CREATE POLICY "Professors can insert own exercises"
  ON public.exercises FOR INSERT
  WITH CHECK (professor_id = auth.uid());

CREATE POLICY "Professors can update own exercises"
  ON public.exercises FOR UPDATE
  USING (professor_id = auth.uid());

CREATE POLICY "Professors can delete own exercises"
  ON public.exercises FOR DELETE
  USING (professor_id = auth.uid());

CREATE POLICY "Students can view exercises"
  ON public.exercises FOR SELECT
  USING (is_global = TRUE OR EXISTS (
    SELECT 1 FROM students WHERE students.user_id = auth.uid()
  ));

-- Policies: workout_blocks
CREATE POLICY "Professors can manage own workout blocks"
  ON public.workout_blocks FOR ALL
  USING (professor_id = auth.uid());

-- Policies: workout_exercises
CREATE POLICY "Professors can manage workout exercises"
  ON public.workout_exercises FOR ALL
  USING (EXISTS (
    SELECT 1 FROM workout_blocks
    WHERE workout_blocks.id = workout_exercises.workout_block_id
    AND workout_blocks.professor_id = auth.uid()
  ));

-- Policies: student_workouts
CREATE POLICY "Professors can manage student workouts"
  ON public.student_workouts FOR ALL
  USING (EXISTS (
    SELECT 1 FROM students
    WHERE students.id = student_workouts.student_id
    AND students.professor_id = auth.uid()
  ));

CREATE POLICY "Students can view own workouts"
  ON public.student_workouts FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students
    WHERE students.id = student_workouts.student_id
    AND students.user_id = auth.uid()
  ));

-- Policies: progress_entries
CREATE POLICY "Professors can manage student progress"
  ON public.progress_entries FOR ALL
  USING (EXISTS (
    SELECT 1 FROM students
    WHERE students.id = progress_entries.student_id
    AND students.professor_id = auth.uid()
  ));

CREATE POLICY "Students can view own progress"
  ON public.progress_entries FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students
    WHERE students.id = progress_entries.student_id
    AND students.user_id = auth.uid()
  ));

-- Policies: feedbacks
CREATE POLICY "Professors can view feedbacks from their students"
  ON public.feedbacks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students
    WHERE students.id = feedbacks.student_id
    AND students.professor_id = auth.uid()
  ));

CREATE POLICY "Professors can send feedbacks to their students"
  ON public.feedbacks FOR INSERT
  WITH CHECK (
    sender_role = 'professor'::user_role
    AND EXISTS (
      SELECT 1 FROM students
      WHERE students.id = feedbacks.student_id
      AND students.professor_id = auth.uid()
    )
  );

CREATE POLICY "Students can view own feedbacks"
  ON public.feedbacks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students
    WHERE students.id = feedbacks.student_id
    AND students.user_id = auth.uid()
  ));

CREATE POLICY "Students can send feedbacks"
  ON public.feedbacks FOR INSERT
  WITH CHECK (
    sender_role = 'aluno'::user_role
    AND EXISTS (
      SELECT 1 FROM students
      WHERE students.id = feedbacks.student_id
      AND students.user_id = auth.uid()
    )
  );

-- ============================================
-- 6. STORAGE BUCKETS
-- ============================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies: avatars bucket
CREATE POLICY "Avatar images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================
-- FIM DA MIGRAÇÃO
-- ============================================
