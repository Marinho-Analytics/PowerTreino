# 🚀 Guia de Migração: Lovable Cloud → Supabase PowerDev

## 📋 Passo a Passo Completo

### 1️⃣ Preparar o Supabase PowerDev

1. Acesse seu projeto no Supabase: https://supabase.com/dashboard/project/[seu-project-id]
2. Vá em **SQL Editor** no menu lateral
3. Copie todo o conteúdo do arquivo `migration-to-powerdev.sql`
4. Cole no SQL Editor e clique em **RUN**
5. Aguarde a confirmação de sucesso

### 2️⃣ Obter as Credenciais do PowerDev

1. No dashboard do Supabase, vá em **Settings** → **API**
2. Anote/copie estas informações:
   - **Project URL** (algo como: `https://xxxxxxxx.supabase.co`)
   - **anon/public key** (chave pública, pode ser exposta)
   - **Project ID** (ID do projeto)

### 3️⃣ Atualizar o Código do PowerTreino

Você precisará atualizar o arquivo `.env` com as novas credenciais:

```env
VITE_SUPABASE_URL=https://[seu-project-id].supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=[sua-anon-key]
VITE_SUPABASE_PROJECT_ID=[seu-project-id]
```

### 4️⃣ Configurar Autenticação no Supabase

1. No dashboard do Supabase, vá em **Authentication** → **Settings**
2. Configure:
   - **Email Auth**: Ativado
   - **Confirm email**: Desativado (para facilitar testes)
   - **Site URL**: `http://localhost:8080` (para desenvolvimento) ou seu domínio do Hostinger (para produção)
   - **Redirect URLs**: Adicione:
     - `http://localhost:8080/**`
     - `https://seudominio.com/**` (substitua pelo seu domínio do Hostinger)

### 5️⃣ Migrar Dados (se houver)

Se você já tem dados no Lovable Cloud:

1. **Exportar dados do Lovable Cloud**:
   - Vá em "View Backend" no Lovable
   - Para cada tabela, copie os dados existentes

2. **Importar no PowerDev**:
   - Use o SQL Editor do Supabase
   - Insira os dados com comandos INSERT

**Exemplo**:
```sql
INSERT INTO public.profiles (id, full_name, role, avatar_url)
VALUES 
  ('uuid-aqui', 'Nome do Usuário', 'professor', 'url-avatar'),
  -- ... outros usuários
```

### 6️⃣ Testar Localmente

1. Atualize o arquivo `.env` com as novas credenciais
2. Rode o projeto localmente: `npm run dev`
3. Teste todas as funcionalidades:
   - Login/Cadastro
   - Criação de exercícios
   - Gerenciamento de alunos
   - Upload de imagens
   - Etc.

### 7️⃣ Deploy no Hostinger

#### Opção A: Build Manual

1. **Gerar build de produção**:
   ```bash
   npm run build
   ```

2. **Upload para Hostinger**:
   - Vá no painel do Hostinger
   - Upload dos arquivos da pasta `dist/` para o diretório público
   - Configure variáveis de ambiente (se suportado)

#### Opção B: Deploy via Git (recomendado)

1. Conecte seu projeto ao GitHub (botão "GitHub" no Lovable)
2. Configure deploy automático no Hostinger via GitHub
3. Atualize as variáveis de ambiente no Hostinger

### 8️⃣ Configurar Domínio de Produção

1. No Supabase, adicione seu domínio do Hostinger nas **Redirect URLs**
2. Atualize o `.env` de produção com a URL correta

---

## ⚠️ Checklist Pré-Migração

- [ ] Backup de todos os dados do Lovable Cloud
- [ ] SQL executado com sucesso no PowerDev
- [ ] Credenciais do PowerDev anotadas
- [ ] `.env` atualizado
- [ ] Configurações de auth configuradas
- [ ] Dados migrados (se aplicável)
- [ ] Testes locais bem-sucedidos
- [ ] Build de produção gerado
- [ ] Deploy no Hostinger concluído
- [ ] Domínio configurado

---

## 🆘 Possíveis Problemas

### Erro: "relation does not exist"
**Solução**: Certifique-se de que executou o SQL completo no PowerDev

### Erro de autenticação
**Solução**: Verifique as Redirect URLs nas configurações de Auth

### Imagens não aparecem
**Solução**: Verifique se o bucket "avatars" está público e as policies estão corretas

### Erro ao inserir dados
**Solução**: Verifique as RLS policies - pode ser que seu usuário não tenha permissão

---

## 📞 Próximos Passos

Depois de concluir a migração, você pode:

1. Desconectar o Lovable Cloud (se quiser)
2. Gerenciar tudo pelo dashboard do Supabase
3. Escalar conforme necessário
4. Adicionar recursos premium do Supabase (Edge Functions customizadas, etc.)

**Dúvidas?** Consulte a documentação oficial:
- Supabase: https://supabase.com/docs
- Hostinger: https://www.hostinger.com.br/tutoriais/
