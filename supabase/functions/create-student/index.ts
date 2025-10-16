import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const { email, password, fullName, birthDate, goals, medicalNotes, accessEndDate, professorId } = await req.json()

    // 1. Criar usuário usando Admin API (não faz login automático)
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: 'aluno'
      }
    })

    if (userError) throw userError
    if (!userData.user) throw new Error('Erro ao criar usuário')

    // 2. Criar registro de aluno
    const { error: studentError } = await supabaseAdmin
      .from('students')
      .insert({
        professor_id: professorId,
        user_id: userData.user.id,
        full_name: fullName,
        email: email,
        birth_date: birthDate || null,
        goals: goals || null,
        medical_notes: medicalNotes || null,
        access_start_date: new Date().toISOString().split('T')[0],
        access_end_date: accessEndDate || null,
        is_active: true,
        initial_password: password,
      })

    if (studentError) throw studentError

    // 3. Atualizar profile com role
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ role: 'aluno' })
      .eq('id', userData.user.id)

    if (profileError) console.error('Profile update error:', profileError)

    return new Response(
      JSON.stringify({ success: true, userId: userData.user.id }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error?.message || 'Erro desconhecido' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
