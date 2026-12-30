// Supabase Edge Function: admin-users
// Permite que um Administrador autenticado crie, altere senha, ative/desative e exclua usuários
// sem deslogar da própria sessão.
//
// Deploy via Supabase CLI:
//   supabase functions deploy admin-users

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonRes({ error: 'Token de autenticação ausente.' }, 401);
    }

    // 1. Valida o chamador usando o JWT dele
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !caller) {
      return jsonRes({ error: 'Sessão inválida ou expirada.' }, 401);
    }

    // 2. Client administrativo com Service Role
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 3. Confirma que o chamador é Admin ou possui permissão usuarios_gerenciar
    const { data: callerProfile } = await adminClient
      .from('user_profiles')
      .select('role, ativo, permissoes')
      .eq('id', caller.id)
      .maybeSingle();

    const podeGerenciar =
      callerProfile?.ativo &&
      (callerProfile.role === 'admin' || callerProfile.permissoes?.usuarios_gerenciar === true);

    if (!podeGerenciar) {
      return jsonRes({ error: 'Sem permissão para gerenciar usuários.' }, 403);
    }

    const payload = await req.json();
    const { action } = payload;

    // AÇÃO: CRIAR USUÁRIO (login + senha + perfil + permissões)
    if (action === 'create') {
      const {
        email, password, nome, cargo = '', whatsapp = '', role = 'consultor',
        permissoes = {}, disponivel_fila = true,
        horario_inicio = '08:00', horario_fim = '19:00',
        dias_semana = [1, 2, 3, 4, 5], ignorar_horario = false,
      } = payload;

      if (!email || !password || !nome) {
        return jsonRes({ error: 'Informe nome, e-mail e senha.' }, 400);
      }
      if (String(password).length < 6) {
        return jsonRes({ error: 'A senha deve ter no mínimo 6 caracteres.' }, 400);
      }

      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: String(email).trim().toLowerCase(),
        password: String(password),
        email_confirm: true,
        user_metadata: { nome: String(nome).trim() },
      });

      if (createErr || !created.user) {
        return jsonRes({ error: createErr?.message || 'Erro ao criar usuário no Auth.' }, 400);
      }

      const { data: profile, error: profErr } = await adminClient
        .from('user_profiles')
        .upsert({
          id: created.user.id,
          email: String(email).trim().toLowerCase(),
          nome: String(nome).trim(),
          cargo: String(cargo).trim(),
          whatsapp: String(whatsapp).replace(/\D/g, ''),
          role,
          ativo: true,
          permissoes,
          disponivel_fila,
          horario_inicio,
          horario_fim,
          dias_semana,
          ignorar_horario,
        }, { onConflict: 'id' })
        .select('*')
        .single();

      if (profErr) {
        // Reverte criação no Auth em caso de falha no perfil
        await adminClient.auth.admin.deleteUser(created.user.id);
        return jsonRes({ error: profErr.message }, 400);
      }

      return jsonRes({ ok: true, profile });
    }

    // AÇÃO: ALTERAR SENHA
    if (action === 'update_password') {
      const { user_id, password } = payload;
      if (!user_id || !password || String(password).length < 6) {
        return jsonRes({ error: 'Informe o usuário e uma senha com no mínimo 6 caracteres.' }, 400);
      }
      const { error } = await adminClient.auth.admin.updateUserById(user_id, {
        password: String(password),
      });
      if (error) return jsonRes({ error: error.message }, 400);
      return jsonRes({ ok: true });
    }

    // AÇÃO: ATIVAR / DESATIVAR ACESSO (bloqueia ou libera login no Auth)
    if (action === 'toggle_active') {
      const { user_id, ativo } = payload;
      if (!user_id || typeof ativo !== 'boolean') {
        return jsonRes({ error: 'Parâmetros inválidos.' }, 400);
      }
      if (user_id === caller.id && !ativo) {
        return jsonRes({ error: 'Você não pode desativar o seu próprio usuário.' }, 400);
      }

      const { error: authUpdErr } = await adminClient.auth.admin.updateUserById(user_id, {
        ban_duration: ativo ? 'none' : '876000h',
      });
      if (authUpdErr) return jsonRes({ error: authUpdErr.message }, 400);

      const { error: profErr } = await adminClient
        .from('user_profiles')
        .update({ ativo, disponivel_fila: ativo ? undefined : false, updated_at: new Date().toISOString() })
        .eq('id', user_id);

      if (profErr) return jsonRes({ error: profErr.message }, 400);
      return jsonRes({ ok: true });
    }

    // AÇÃO: EXCLUIR USUÁRIO
    if (action === 'delete') {
      const { user_id } = payload;
      if (!user_id) return jsonRes({ error: 'Informe user_id.' }, 400);
      if (user_id === caller.id) {
        return jsonRes({ error: 'Você não pode excluir o seu próprio usuário.' }, 400);
      }
      const { error } = await adminClient.auth.admin.deleteUser(user_id);
      if (error) return jsonRes({ error: error.message }, 400);
      return jsonRes({ ok: true });
    }

    return jsonRes({ error: `Ação desconhecida: ${action}` }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erro interno na função admin-users';
    return jsonRes({ error: msg }, 500);
  }
});
