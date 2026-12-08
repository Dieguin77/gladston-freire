// ══════════════════════════════════════════════════════════════
//  SISTEMA DE AGENDA MINISTERIAL — PAINEL ADMINISTRATIVO
//  Gladston Freire
// ══════════════════════════════════════════════════════════════

const loginScreen     = document.getElementById('adminLogin');
const dashboardScreen = document.getElementById('adminDashboard');
const loginForm       = document.getElementById('loginForm');
const btnLogout       = document.getElementById('btnLogout');
const btnRefresh      = document.getElementById('btnRefresh');

// ── Sessão (login pelo Supabase Auth) ───────────────────────
// O painel NÃO tem senha no código. O e-mail e a senha do administrador ficam só no
// Supabase; aqui guardamos apenas o token temporário que ele devolve ao entrar.
const TOKEN_KEY = 'admin_token';

function supabaseConfigurado() {
    const { url, anonKey } = MINISTERIO_CONFIG.supabase;
    return Boolean(url && anonKey && !url.includes('XXXXX') && !anonKey.includes('XXXXX'));
}

function lerSessao() {
    try {
        const s = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null');
        return s && s.token && s.expiraEm > Date.now() ? s : null;
    } catch (e) {
        return null;
    }
}

function guardarSessao(accessToken, expiresIn) {
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({
        token:    accessToken,
        expiraEm: Date.now() + (Number(expiresIn) || 3600) * 1000
    }));
}

function mostrarLogin(mensagem) {
    sessionStorage.removeItem(TOKEN_KEY);
    dashboardScreen.style.display = 'none';
    loginScreen.style.display     = 'flex';
    const errMsg = document.getElementById('loginErro');
    errMsg.style.display = mensagem ? 'block' : 'none';
    errMsg.textContent   = mensagem || '';
}

// Verificar sessão ativa
if (lerSessao()) {
    mostrarDashboard();
}

loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const email      = document.getElementById('adminEmail').value.trim();
    const campoSenha = document.getElementById('adminSenha');
    const senha      = campoSenha.value;
    const botao      = loginForm.querySelector('button[type="submit"]');

    if (!supabaseConfigurado()) {
        mostrarLogin('O painel ainda não foi configurado. Preencha a URL e a chave do Supabase em js/config.js.');
        return;
    }

    botao.disabled = true;
    try {
        const { url, anonKey } = MINISTERIO_CONFIG.supabase;
        const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: { 'apikey': anonKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: senha })
        });
        const dados = await res.json().catch(() => ({}));

        if (res.ok && dados.access_token) {
            guardarSessao(dados.access_token, dados.expires_in);
            document.getElementById('loginErro').style.display = 'none';
            mostrarDashboard();
        } else if (res.status === 400 || res.status === 401 || res.status === 422) {
            mostrarLogin('E-mail ou senha incorretos. Tente novamente.');
        } else {
            mostrarLogin('Não foi possível entrar agora. Tente de novo em instantes.');
        }
    } catch (err) {
        mostrarLogin('Sem conexão com o servidor. Verifique a internet e tente de novo.');
    } finally {
        campoSenha.value = '';
        botao.disabled   = false;
    }
});

btnLogout.addEventListener('click', () => mostrarLogin());

if (btnRefresh) {
    btnRefresh.addEventListener('click', carregarSolicitacoes);
}

function mostrarDashboard() {
    loginScreen.style.display    = 'none';
    dashboardScreen.style.display = 'block';
    carregarSolicitacoes();
}

// ── Supabase REST ────────────────────────────────────────────

function headers() {
    const sessao = lerSessao();
    return {
        'apikey':         MINISTERIO_CONFIG.supabase.anonKey,
        'Authorization': `Bearer ${sessao ? sessao.token : ''}`,
        'Content-Type':  'application/json'
    };
}

// Token vencido ou recusado pelo banco: volta para a tela de entrada.
function sessaoExpirou(res) {
    if (res.status === 401 || res.status === 403) {
        mostrarLogin('Sua sessão terminou. Entre de novo.');
        return true;
    }
    return false;
}

async function carregarSolicitacoes() {
    const tabela  = document.getElementById('tabelaSolicitacoes');
    const loading = document.getElementById('adminLoading');

    if (loading) loading.style.display = 'flex';
    if (tabela)  tabela.innerHTML = '';

    const { url, anonKey } = MINISTERIO_CONFIG.supabase;

    if (!url || url.includes('XXXXX')) {
        if (loading) loading.style.display = 'none';
        tabela.innerHTML = `
            <tr><td colspan="8" class="admin-td-info">
                <i class="fas fa-cog fa-2x" style="display:block;margin-bottom:10px;color:#b71c1c;"></i>
                <strong>Configure o Supabase</strong><br>
                Abra <code>js/config.js</code> e preencha a URL e a chave anon do seu projeto Supabase.
            </td></tr>`;
        atualizarEstatisticas([]);
        return;
    }

    try {
        const res = await fetch(
            `${url}/rest/v1/convites_ministeriais?order=data_solicitacao.desc`,
            { headers: headers() }
        );

        if (sessaoExpirou(res)) return;

        

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const dados = await res.json();
        if (loading) loading.style.display = 'none';
        atualizarEstatisticas(dados);
        renderizarTabela(dados);

    } catch (err) {
        if (loading) loading.style.display = 'none';
        tabela.innerHTML = `
            <tr><td colspan="8" class="admin-td-info" style="color:#c62828;">
                <i class="fas fa-exclamation-triangle fa-2x" style="display:block;margin-bottom:10px;"></i>
                Erro ao carregar dados: ${esc(err.message)}<br>
                Verifique a configuração do Supabase em <code>js/config.js</code>.
            </td></tr>`;
        atualizarEstatisticas([]);
    }
}

// ── Estatísticas ─────────────────────────────────────────────

function atualizarEstatisticas(dados) {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    set('statTotal',       dados.length);
    set('statConfirmados', dados.filter(d => d.status === 'Confirmado').length);
    set('statRealizados',  dados.filter(d => d.status === 'Realizado').length);

    const ultima = dados[0];
    set('statUltima', ultima
        ? `${ultima.nome_igreja} — ${new Date(ultima.data_solicitacao).toLocaleDateString('pt-BR')}`
        : '—'
    );
}

// ── Tabela ───────────────────────────────────────────────────

function renderizarTabela(dados) {
    const tabela = document.getElementById('tabelaSolicitacoes');

    if (dados.length === 0) {
        tabela.innerHTML = `
            <tr><td colspan="8" class="admin-td-info">
                <i class="fas fa-inbox fa-2x" style="display:block;margin-bottom:10px;color:#bbb;"></i>
                Nenhuma solicitação recebida até o momento.
            </td></tr>`;
        return;
    }

    tabela.innerHTML = dados.map(d => {
        const confirmado = d.status === 'Confirmado';
        const realizado  = d.status === 'Realizado';
        const wppNum     = (d.whatsapp_contato || '').replace(/\D/g, '');

        return `
        <tr class="${confirmado ? 'row-confirmado' : realizado ? 'row-realizado' : ''}">
            <td>
                <div style="font-size:.82rem;font-weight:600;color:#333">${new Date(d.data_solicitacao).toLocaleDateString('pt-BR')}</div>
                <div style="font-size:.75rem;color:#888">${new Date(d.data_solicitacao).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</div>
                <div style="margin-top:4px"><span class="badge-origem"><i class="fas fa-globe"></i> Site Oficial</span></div>
            </td>
            <td>
                <strong style="color:#1a0000">${esc(d.nome_igreja)}</strong>
                <div style="font-size:.78rem;color:#888;margin-top:2px">${esc(d.cidade)} – ${esc(d.estado)}</div>
            </td>
            <td style="font-size:.85rem">${esc(d.pastor_responsavel)}</td>
            <td>
                <div style="font-size:.85rem;font-weight:600">${esc(d.nome_evento)}</div>
                <div style="font-size:.78rem;color:#888">${esc(d.data_evento) || '—'} ${d.quantidade_dias ? `· ${esc(d.quantidade_dias)} dia(s)` : ''}</div>
                <div style="font-size:.78rem;color:#888">Público: ${esc(d.publico_estimado) || '—'}</div>
            </td>
            <td style="font-size:.82rem">
                ${d.telefone ? `<div><a href="tel:${esc(d.telefone)}">${esc(d.telefone)}</a></div>` : ''}
                ${wppNum ? `<div><a href="https://wa.me/55${wppNum}" target="_blank" class="link-wpp"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a></div>` : ''}
                <div><a href="mailto:${esc(d.email)}" style="color:#b71c1c">${esc(d.email)}</a></div>
            </td>
            <td>
                <select class="status-select" data-id="${esc(d.id_solicitacao)}" onchange="atualizarStatus(this)">
                    ${['Novo','Em contato','Confirmado','Realizado','Cancelado'].map(s =>
                        `<option value="${s}" ${d.status===s?'selected':''}>${s}</option>`
                    ).join('')}
                </select>
            </td>
            <td>
                <textarea class="obs-textarea"
                    data-id="${esc(d.id_solicitacao)}"
                    placeholder="Observações…"
                    onblur="salvarObservacao(this)">${esc(d.observacoes || '')}</textarea>
                ${confirmado || realizado ? `
                    <div class="badge-confirmado-msg">
                        <i class="fas fa-check-circle"></i>
                        Esta oportunidade foi gerada através do site oficial de Gladston Freire.
                    </div>` : ''}
            </td>
        </tr>`;
    }).join('');
}

// ── Atualizar Status ─────────────────────────────────────────

async function atualizarStatus(select) {
    const id     = select.dataset.id;
    const status = select.value;
    const { url } = MINISTERIO_CONFIG.supabase;

    select.disabled = true;

    try {
        const res = await fetch(
            `${url}/rest/v1/convites_ministeriais?id_solicitacao=eq.${encodeURIComponent(id)}`,
            {
                method: 'PATCH',
                headers: headers(),
                body: JSON.stringify({ status })
            }
        );

        if (sessaoExpirou(res)) return;

        

        if (res.ok) {
            await carregarSolicitacoes();
        } else {
            alert('Erro ao atualizar status.');
            select.disabled = false;
        }
    } catch (e) {
        alert('Erro de conexão.');
        select.disabled = false;
    }
}

// ── Salvar Observação ────────────────────────────────────────

async function salvarObservacao(textarea) {
    const id          = textarea.dataset.id;
    const observacoes = textarea.value;
    const { url }     = MINISTERIO_CONFIG.supabase;

    if (!url || url.includes('XXXXX')) return;

    try {
        const res = await fetch(
            `${url}/rest/v1/convites_ministeriais?id_solicitacao=eq.${encodeURIComponent(id)}`,
            {
                method: 'PATCH',
                headers: headers(),
                body: JSON.stringify({ observacoes })
            }
        )
        sessaoExpirou(res);
    } catch (e) {
        console.error('Erro ao salvar observação:', e);
    }
}

// ── Utilitário ───────────────────────────────────────────────

function esc(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
