-- Criar enum para roles
CREATE TYPE public.app_role AS ENUM ('admin', 'professor', 'aluno');

-- Criar tabela de roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Habilitar RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Função security definer para verificar roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Políticas RLS para user_roles
CREATE POLICY "Usuários podem ver seus próprios roles"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins podem ver todos os roles"
ON public.user_roles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins podem gerenciar roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Adicionar campo de senha inicial para alunos
ALTER TABLE public.students ADD COLUMN initial_password TEXT;

-- Tabela para controlar professores (para o admin)
CREATE TABLE public.professor_management (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  payment_status TEXT DEFAULT 'active',
  subscription_end_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.professor_management ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para professor_management
CREATE POLICY "Admins podem gerenciar professores"
ON public.professor_management FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Professores podem ver seus próprios dados"
ON public.professor_management FOR SELECT
USING (professor_id = auth.uid());

-- Trigger para atualizar updated_at
CREATE TRIGGER update_professor_management_updated_at
BEFORE UPDATE ON public.professor_management
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Criar usuário admin inicial
-- Primeiro, inserir na tabela auth.users (isso deve ser feito via função)
DO $$
DECLARE
  admin_user_id UUID;
BEGIN
  -- Tentar obter o ID do usuário admin se já existir
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = 'admin@powertreino.com';
  
  -- Se não existir, criar mensagem (usuário precisa ser criado via signup)
  IF admin_user_id IS NULL THEN
    RAISE NOTICE 'Usuário admin precisa ser criado via signup com email: admin@powertreino.com e senha: admin';
  END IF;
END $$;