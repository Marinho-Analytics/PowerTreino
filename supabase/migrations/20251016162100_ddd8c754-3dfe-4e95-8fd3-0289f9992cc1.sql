-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum for user roles (skip if exists)
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('professor', 'aluno');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Students table
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  birth_date DATE,
  goals TEXT,
  medical_notes TEXT,
  access_start_date DATE,
  access_end_date DATE,
  is_active BOOLEAN DEFAULT true,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(professor_id, email)
);

-- Enable RLS
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can view their students" ON students;
DROP POLICY IF EXISTS "Professors can insert their students" ON students;
DROP POLICY IF EXISTS "Professors can update their students" ON students;
DROP POLICY IF EXISTS "Professors can delete their students" ON students;
DROP POLICY IF EXISTS "Students can view own data" ON students;
DROP POLICY IF EXISTS "Students can update own data" ON students;

-- Students policies
CREATE POLICY "Professors can view their students"
  ON students FOR SELECT
  USING (professor_id = auth.uid());

CREATE POLICY "Professors can insert their students"
  ON students FOR INSERT
  WITH CHECK (professor_id = auth.uid());

CREATE POLICY "Professors can update their students"
  ON students FOR UPDATE
  USING (professor_id = auth.uid());

CREATE POLICY "Professors can delete their students"
  ON students FOR DELETE
  USING (professor_id = auth.uid());

CREATE POLICY "Students can view own data"
  ON students FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Students can update own data"
  ON students FOR UPDATE
  USING (user_id = auth.uid());

-- Exercises library
CREATE TABLE IF NOT EXISTS exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professor_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  muscle_group TEXT,
  video_url TEXT,
  description TEXT,
  is_global BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can view own and global exercises" ON exercises;
DROP POLICY IF EXISTS "Professors can insert own exercises" ON exercises;
DROP POLICY IF EXISTS "Professors can update own exercises" ON exercises;
DROP POLICY IF EXISTS "Professors can delete own exercises" ON exercises;
DROP POLICY IF EXISTS "Students can view exercises" ON exercises;

-- Exercises policies
CREATE POLICY "Professors can view own and global exercises"
  ON exercises FOR SELECT
  USING (is_global = true OR professor_id = auth.uid());

CREATE POLICY "Professors can insert own exercises"
  ON exercises FOR INSERT
  WITH CHECK (professor_id = auth.uid());

CREATE POLICY "Professors can update own exercises"
  ON exercises FOR UPDATE
  USING (professor_id = auth.uid());

CREATE POLICY "Professors can delete own exercises"
  ON exercises FOR DELETE
  USING (professor_id = auth.uid());

CREATE POLICY "Students can view exercises"
  ON exercises FOR SELECT
  USING (is_global = true OR EXISTS (
    SELECT 1 FROM students WHERE students.user_id = auth.uid()
  ));

-- Workout blocks (templates)
CREATE TABLE IF NOT EXISTS workout_blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE workout_blocks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can manage own workout blocks" ON workout_blocks;

-- Workout blocks policies
CREATE POLICY "Professors can manage own workout blocks"
  ON workout_blocks FOR ALL
  USING (professor_id = auth.uid());

-- Workout exercises (exercises in a block)
CREATE TABLE IF NOT EXISTS workout_exercises (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workout_block_id UUID NOT NULL REFERENCES workout_blocks(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  sets INTEGER NOT NULL,
  reps TEXT NOT NULL,
  rest_seconds INTEGER,
  notes TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can manage workout exercises" ON workout_exercises;

-- Workout exercises policies
CREATE POLICY "Professors can manage workout exercises"
  ON workout_exercises FOR ALL
  USING (EXISTS (
    SELECT 1 FROM workout_blocks 
    WHERE workout_blocks.id = workout_block_id 
    AND workout_blocks.professor_id = auth.uid()
  ));

-- Student workouts (assigned workouts)
CREATE TABLE IF NOT EXISTS student_workouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  workout_block_id UUID NOT NULL REFERENCES workout_blocks(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, day_of_week)
);

-- Enable RLS
ALTER TABLE student_workouts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can manage student workouts" ON student_workouts;
DROP POLICY IF EXISTS "Students can view own workouts" ON student_workouts;

-- Student workouts policies
CREATE POLICY "Professors can manage student workouts"
  ON student_workouts FOR ALL
  USING (EXISTS (
    SELECT 1 FROM students 
    WHERE students.id = student_id 
    AND students.professor_id = auth.uid()
  ));

CREATE POLICY "Students can view own workouts"
  ON student_workouts FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students 
    WHERE students.id = student_id 
    AND students.user_id = auth.uid()
  ));

-- Progress tracking
CREATE TABLE IF NOT EXISTS progress_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  weight DECIMAL(5,2),
  body_fat_percentage DECIMAL(4,2),
  measurements JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, entry_date)
);

-- Enable RLS
ALTER TABLE progress_entries ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can manage student progress" ON progress_entries;
DROP POLICY IF EXISTS "Students can view own progress" ON progress_entries;

-- Progress policies
CREATE POLICY "Professors can manage student progress"
  ON progress_entries FOR ALL
  USING (EXISTS (
    SELECT 1 FROM students 
    WHERE students.id = student_id 
    AND students.professor_id = auth.uid()
  ));

CREATE POLICY "Students can view own progress"
  ON progress_entries FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students 
    WHERE students.id = student_id 
    AND students.user_id = auth.uid()
  ));

-- Feedbacks/Messages
CREATE TABLE IF NOT EXISTS feedbacks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  sender_role user_role NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Professors can view feedbacks from their students" ON feedbacks;
DROP POLICY IF EXISTS "Professors can send feedbacks to their students" ON feedbacks;
DROP POLICY IF EXISTS "Students can view own feedbacks" ON feedbacks;
DROP POLICY IF EXISTS "Students can send feedbacks" ON feedbacks;

-- Feedbacks policies
CREATE POLICY "Professors can view feedbacks from their students"
  ON feedbacks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students 
    WHERE students.id = student_id 
    AND students.professor_id = auth.uid()
  ));

CREATE POLICY "Professors can send feedbacks to their students"
  ON feedbacks FOR INSERT
  WITH CHECK (
    sender_role = 'professor' AND
    EXISTS (
      SELECT 1 FROM students 
      WHERE students.id = student_id 
      AND students.professor_id = auth.uid()
    )
  );

CREATE POLICY "Students can view own feedbacks"
  ON feedbacks FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM students 
    WHERE students.id = student_id 
    AND students.user_id = auth.uid()
  ));

CREATE POLICY "Students can send feedbacks"
  ON feedbacks FOR INSERT
  WITH CHECK (
    sender_role = 'aluno' AND
    EXISTS (
      SELECT 1 FROM students 
      WHERE students.id = student_id 
      AND students.user_id = auth.uid()
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_students_updated_at ON students;
DROP TRIGGER IF EXISTS update_exercises_updated_at ON exercises;
DROP TRIGGER IF EXISTS update_workout_blocks_updated_at ON workout_blocks;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exercises_updated_at
  BEFORE UPDATE ON exercises
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workout_blocks_updated_at
  BEFORE UPDATE ON workout_blocks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Novo Usuário'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'professor')
  );
  RETURN NEW;
END;
$$;

-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();