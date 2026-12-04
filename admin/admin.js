/* ============================================================
   Painel Adm · Stabile Advogados
   Login (Supabase Auth) · Leads · Landing pages (estilo GreatPages) · Blog
   ============================================================ */
const CFG = window.STABILE_DB || {};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const SITE = location.origin + location.pathname.replace(/admin\/?(index\.html)?$/, '');
const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
const dataBR = (d) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const telBR = (t) => (t.length === 11 ? `(${t.slice(0, 2)}) ${t[2]} ${t.slice(3, 7)}-${t.slice(7)}` : t.length === 10 ? `(${t.slice(0, 2)}) ${t.slice(2, 6)}-${t.slice(6)}` : t);

if (!CFG.url || !CFG.anon || !window.supabase) {
  document.body.innerHTML = '<p style="padding:40px;font-family:Inter,sans-serif">O painel ainda não foi ligado ao banco. Preencha <code>assets/js/config.js</code> com a URL e a chave anon do Supabase.</p>';
  throw new Error('sem config');
}
// veio pelo link do convite (primeiro acesso)? guarda antes do Supabase limpar o endereço
const CONVITE = /type=invite/.test(location.hash);
const sb = window.supabase.createClient(CFG.url, CFG.anon);
async function criaSenha() {
  let nova = '';
  while (!nova || nova.length < 8) {
    nova = prompt('Bem-vindo ao painel da Stabile! Crie a sua senha de acesso (mínimo 8 caracteres):') || '';
    if (!nova) return;
  }
  const { error } = await sb.auth.updateUser({ password: nova });
  alert(error ? 'Não deu para salvar a senha: ' + error.message : 'Senha criada. Nos próximos acessos, entre com o e-mail e essa senha.');
}

/* ---------------- login ---------------- */
async function entrou(sessao) {
  if (!sessao) { $('#tela-login').hidden = false; $('#app').hidden = true; return; }
  const { data: admin } = await sb.from('admins').select('email').limit(1);
  if (!admin || !admin.length) {
    $('#login-msg').textContent = 'Este e-mail não tem acesso ao painel.';
    await sb.auth.signOut(); $('#tela-login').hidden = false; $('#app').hidden = true; return;
  }
  $('#quem-email').textContent = sessao.user.email;
  $('#tela-login').hidden = true; $('#app').hidden = false;
  abre(location.hash.replace('#', '') || 'leads');
}
$('#form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#login-msg').textContent = 'Entrando…';
  const { data, error } = await sb.auth.signInWithPassword({ email: $('#l-email').value.trim(), password: $('#l-senha').value });
  if (error) { $('#login-msg').textContent = 'E-mail ou senha incorretos.'; return; }
  $('#login-msg').textContent = '';
  entrou(data.session);
});
$('#esqueci').addEventListener('click', async () => {
  const email = $('#l-email').value.trim();
  if (!email) { $('#login-msg').textContent = 'Digite o e-mail acima e toque de novo em "Esqueci a senha".'; return; }
  await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] });
  $('#login-msg').textContent = 'Se o e-mail tiver acesso, chega um link para criar uma senha nova.';
});
$('#sair').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
sb.auth.onAuthStateChange(async (ev, sessao) => {
  if (ev === 'PASSWORD_RECOVERY') {
    const nova = prompt('Digite a senha nova (mínimo 8 caracteres):');
    if (nova && nova.length >= 8) { await sb.auth.updateUser({ password: nova }); alert('Senha alterada.'); }
  }
});
sb.auth.getSession().then(async ({ data }) => {
  await entrou(data.session);
  if (CONVITE && data.session) await criaSenha();
});

/* ---------------- abas ---------------- */
function abre(aba) {
  if (!['leads', 'lps', 'blog'].includes(aba)) aba = 'leads';
  $$('.abas button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === aba)));
  $$('.aba').forEach((s) => { s.hidden = s.id !== 'aba-' + aba; });
  history.replaceState(null, '', '#' + aba);
  ({ leads: carregaLeads, lps: carregaLps, blog: carregaPosts })[aba]();
}
$$('.abas button').forEach((b) => b.addEventListener('click', () => abre(b.dataset.aba)));

/* ================= LEADS ================= */
let LEADS = [];
async function carregaLeads() {
  const { data, error } = await sb.from('leads').select('*').order('criado_em', { ascending: false }).limit(2000);
  if (error) { $('#leads-vazio').hidden = false; $('#leads-vazio').textContent = 'Não foi possível carregar os leads.'; return; }
  LEADS = data;
  const lps = [...new Set(LEADS.map((l) => l.lp_slug))].sort();
  const sel = $('#f-lp'), atual = sel.value;
  sel.innerHTML = '<option value="">Todas</option>' + lps.map((s) => `<option ${s === atual ? 'selected' : ''}>${esc(s)}</option>`).join('');
  /* resposta do Zapier para os mais recentes */
  const ids = LEADS.slice(0, 200).map((l) => l.id);
  if (ids.length) {
    const { data: st } = await sb.rpc('status_moskit', { ids });
    (st || []).forEach((r) => { const l = LEADS.find((x) => x.id === r.lead_id); if (l) l.http = r.http; });
  }
  desenhaLeads();
}
function filtrados() {
  const lp = $('#f-lp').value, de = $('#f-de').value, ate = $('#f-ate').value, q = $('#f-busca').value.trim().toLowerCase();
  return LEADS.filter((l) => (!lp || l.lp_slug === lp)
    && (!de || l.criado_em.slice(0, 10) >= de) && (!ate || l.criado_em.slice(0, 10) <= ate)
    && (!q || l.nome.toLowerCase().includes(q) || l.telefone.includes(q.replace(/\D/g, '') || '~')));
}
function desenhaLeads() {
  const ls = filtrados();
  const hoje = new Date().toISOString().slice(0, 10);
  const sete = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const falhas = ls.filter((l) => l.http && (l.http < 200 || l.http >= 300)).length;
  $('#kpis').innerHTML = [
    [ls.length, 'leads no filtro'], [ls.filter((l) => l.criado_em.slice(0, 10) === hoje).length, 'hoje'],
    [ls.filter((l) => l.criado_em.slice(0, 10) >= sete).length, 'últimos 7 dias'], [falhas, 'falhas de envio ao Moskit']
  ].map(([n, t]) => `<div class="kpi"><b>${n}</b><span>${t}</span></div>`).join('');
  $('#tabela-leads tbody').innerHTML = ls.map((l) => {
    const resp = Object.entries(l.respostas || {}).map(([k, v]) => `<small>${esc(k)}: ${esc(v)}</small>`).join('');
    const utm = [l.utm_source, l.utm_campaign, l.utm_content].filter(Boolean).map(esc).join('<br>') || '<small>direto</small>';
    const st = l.http ? (l.http >= 200 && l.http < 300 ? '<span class="pill ok">entregue</span>' : `<span class="pill erro">erro ${l.http}</span>`)
      : (l.moskit_status === 'enviado' ? '<span class="pill pend">enviado</span>' : '<span class="pill pend">pendente</span>');
    return `<tr><td class="num">${dataBR(l.criado_em)}</td><td>${esc(l.nome)}${l.email ? `<small>${esc(l.email)}</small>` : ''}</td>
      <td class="num"><a class="wa" href="https://wa.me/55${l.telefone}" target="_blank" rel="noopener">${telBR(l.telefone)}</a></td>
      <td>${esc(l.lp_slug)}<small>${esc(l.assunto)}</small></td><td>${resp}</td><td>${utm}</td><td>${st}</td></tr>`;
  }).join('');
  $('#leads-vazio').hidden = ls.length > 0;
}
['#f-lp', '#f-de', '#f-ate', '#f-busca'].forEach((s) => $(s).addEventListener('input', desenhaLeads));
$('#leads-csv').addEventListener('click', () => {
  const ls = filtrados();
  const col = ['criado_em', 'nome', 'telefone', 'email', 'lp_slug', 'assunto', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'pagina'];
  const linhas = [col.concat('respostas').join(';')].concat(ls.map((l) => col.map((c) => `"${String(l[c] || '').replace(/"/g, '""')}"`)
    .concat(`"${Object.entries(l.respostas || {}).map(([k, v]) => `${k}: ${v}`).join(' | ').replace(/"/g, '""')}"`).join(';')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + linhas.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `leads-stabile-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
});

/* ================= IMAGENS ================= */
async function sobeImagem(arquivo, pasta) {
  const ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const caminho = `${pasta}/${Date.now()}-${slugify(arquivo.name.replace(/\.[^.]+$/, '')) || 'imagem'}.${ext}`;
  const { error } = await sb.storage.from('midia').upload(caminho, arquivo, { cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return sb.storage.from('midia').getPublicUrl(caminho).data.publicUrl;
}
const urlImg = (v, base) => (/^(https?:)?\/\//.test(v || '') ? v : base + (v || ''));

/* ================= LANDING PAGES ================= */
let LPS = [];
let MODELOS = {};
async function carregaModelos() {
  if (Object.keys(MODELOS).length) return;
  for (const s of ['bpc-loas', 'auxilio-acidente']) {
    try { MODELOS[s] = await (await fetch(`../lp/conteudo/${s}.json`)).json(); } catch (e) {}
  }
}
const urlLp = (slug) => (['bpc-loas', 'auxilio-acidente'].includes(slug) ? `${SITE}lp/${slug}/` : `${SITE}lp/?p=${slug}`);
async function carregaLps() {
  await carregaModelos();
  const [{ data: lps }, { data: contagem }] = await Promise.all([
    sb.from('lps').select('*').order('criado_em'),
    sb.from('leads').select('lp_slug')
  ]);
  LPS = lps || [];
  const porLp = {}; (contagem || []).forEach((l) => { porLp[l.lp_slug] = (porLp[l.lp_slug] || 0) + 1; });
  $('#lista-lps').innerHTML = LPS.map((l) => {
    const n = porLp[l.slug] || 0, conv = l.visitas ? ((n / l.visitas) * 100).toFixed(1).replace('.', ',') + '%' : '—';
    return `<article class="lp-card">
      <div class="thumb" style="background-image:url('${esc(urlImg(l.conteudo.capa, '../lp/assets/img/'))}')">${l.publicada ? '<span class="pill ok">publicada</span>' : '<span class="pill pend">rascunho</span>'}</div>
      <div class="info"><h3>${esc(l.nome)}</h3><span class="url">${esc(urlLp(l.slug))}</span>
        <div class="nums"><span><b>${l.visitas}</b> visitas</span><span><b>${n}</b> leads</span><span><b>${conv}</b> conversão</span></div></div>
      <div class="bot">
        <button class="btn" data-ed="${l.id}">Editar</button>
        <a class="btn sec" href="${esc(urlLp(l.slug))}" target="_blank" rel="noopener">Abrir</a>
        <button class="btn sec" data-dup="${l.id}">Duplicar</button>
        <button class="btn sec" data-pub="${l.id}">${l.publicada ? 'Despublicar' : 'Publicar'}</button>
        <button class="btn sec" data-ver="${esc(l.slug)}">Ver leads</button>
      </div></article>`;
  }).join('') || '<p class="vazio">Nenhuma landing page ainda.</p>';
  $$('[data-ed]').forEach((b) => b.addEventListener('click', () => editaLp(LPS.find((l) => l.id === b.dataset.ed))));
  $$('[data-dup]').forEach((b) => b.addEventListener('click', () => novaLp(LPS.find((l) => l.id === b.dataset.dup))));
  $$('[data-pub]').forEach((b) => b.addEventListener('click', async () => {
    const l = LPS.find((x) => x.id === b.dataset.pub);
    await sb.from('lps').update({ publicada: !l.publicada }).eq('id', l.id); carregaLps();
  }));
  $$('[data-ver]').forEach((b) => b.addEventListener('click', () => { abre('leads'); setTimeout(() => { $('#f-lp').value = b.dataset.ver; desenhaLeads(); }, 600); }));
}

/* esquema do formulário de edição: o que cada parte da LP tem */
const ESQUEMA = [
  ['Capa e formulário', [['capa', 'img', 'Foto da capa'], ['capa_pos', 'txt', 'Enquadramento da foto (ex.: 50% 30%)'], ['capa_alt', 'txt', 'Descrição da foto (acessibilidade)'],
    ['selo', 'txt', 'Selo no alto'], ['q_h1', 'txt', 'Título do formulário'], ['q_sub', 'area', 'Texto abaixo do título'], ['botao', 'txt', 'Texto do botão de enviar']]],
  ['Perguntas do formulário', [['quiz', 'quiz']]],
  ['Abertura', [['h1', 'txt', 'Frase principal'], ['sub', 'area', 'Texto de apoio'], ['hero_checks', 'lista', 'Itens com ✓']]],
  ['Bloco "Atenção"', [['atencao_h2', 'txt', 'Título'], ['atencao_p', 'area', 'Texto']]],
  ['Quem pode', [['cards_tag', 'txt', 'Etiqueta'], ['cards_h2', 'txt', 'Título'], ['cards_lead', 'area', 'Texto'], ['cards', 'cards']]],
  ['Destaques', [['fatos_tag', 'txt', 'Etiqueta'], ['fatos_h2', 'txt', 'Título'], ['fatos', 'fatos'], ['marquee', 'lista', 'Faixa que corre (opcional)']]],
  ['Requisitos', [['check_tag', 'txt', 'Etiqueta'], ['check_h2', 'txt', 'Título'], ['check_lead', 'area', 'Texto'], ['check', 'check'], ['foto', 'img', 'Foto ao lado']]],
  ['Pedido negado', [['negado_h2', 'txt', 'Título'], ['negado_p', 'area', 'Texto'], ['motivos', 'lista', 'Motivos']]],
  ['Perguntas frequentes', [['faq', 'faq']]],
  ['Fechamento', [['fecho_h2', 'txt', 'Título'], ['fecho_p', 'area', 'Texto']]],
  ['Configurações', [['assunto', 'txt', 'Assunto (vai para o WhatsApp e para o Moskit)'], ['title', 'txt', 'Título da aba do navegador'], ['desc', 'area', 'Descrição para o Google e para o compartilhamento'],
    ['marcadorWA', 'txt', 'Marcador na mensagem do WhatsApp (ex.: (LC))'], ['__webhook', 'txt', 'Zapier → Moskit (vazio = automático por assunto)']]],
];
const SUBCAMPOS = {
  cards: [['icone', 'sel', 'Ícone', ['idoso', 'saude', 'pcd', 'carteira', 'avulso', 'rural', 'alerta', 'doc']], ['titulo', 'txt', 'Título'], ['texto', 'area', 'Texto']],
  fatos: [['destaque', 'txt', 'Destaque (ex.: 50%)'], ['texto', 'txt', 'Texto']],
  check: [['titulo', 'txt', 'Título'], ['texto', 'txt', 'Texto']],
  faq: [['pergunta', 'txt', 'Pergunta'], ['resposta', 'area', 'Resposta']],
};
let LP_ATUAL = null;
function campo(nome, tipo, rotulo, valor, extra) {
  const id = 'c-' + nome.replace(/[^a-z0-9_]/gi, '-');
  if (tipo === 'txt') return `<label for="${id}">${rotulo}</label><input id="${id}" data-c="${nome}" value="${esc(valor)}">`;
  if (tipo === 'area') return `<label for="${id}">${rotulo}</label><textarea id="${id}" data-c="${nome}" rows="3">${esc(valor)}</textarea>`;
  if (tipo === 'sel') return `<label for="${id}">${rotulo}</label><select id="${id}" data-c="${nome}">${extra.map((o) => `<option ${o === valor ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  if (tipo === 'img') return `<label>${rotulo}</label><div class="img-campo"><div class="mini" style="background-image:url('${esc(urlImg(valor, '../lp/assets/img/'))}')"></div>
    <div><input type="file" accept="image/*" data-img="${nome}"><input type="hidden" data-c="${nome}" value="${esc(valor)}"></div></div>`;
  return '';
}
function itens(chave, arr) {
  if (chave === 'quiz') {
    return arr.map((p, i) => `<div class="item" data-i="${i}"><button type="button" class="link tira" data-tira="quiz.${i}">remover</button>
      ${campo(`quiz.${i}.titulo`, 'txt', `Pergunta ${i + 1}`, p.titulo)}${campo(`quiz.${i}.dica`, 'txt', 'Dica', p.dica)}
      ${campo(`quiz.${i}.chave`, 'txt', 'Nome curto (aparece no painel e no WhatsApp)', p.chave)}
      ${campo(`quiz.${i}.opcoes`, 'area', 'Opções (uma por linha: emoji + espaço + texto)', (p.opcoes || []).map((o) => `${o.emoji} ${o.texto}`).join('\n'))}</div>`).join('')
      + `<button type="button" class="btn sec mais" data-mais="quiz">+ Pergunta</button><p class="dica">Até 4 perguntas. A última etapa (nome e WhatsApp) é fixa.</p>`;
  }
  const sub = SUBCAMPOS[chave];
  return arr.map((o, i) => `<div class="item"><button type="button" class="link tira" data-tira="${chave}.${i}">remover</button>
    ${sub.map(([k, t, r, ex]) => campo(`${chave}.${i}.${k}`, t, r, o[k], ex)).join('')}</div>`).join('')
    + `<button type="button" class="btn sec mais" data-mais="${chave}">+ Adicionar</button>`;
}
function montaForm(c) {
  $('#lp-campos').innerHTML = ESQUEMA.map(([titulo, cs]) => `<fieldset><legend>${titulo}</legend>${cs.map(([k, t, r]) => {
    if (t === 'lista') return campo(k, 'area', r + ' (um por linha)', (c[k] || []).join('\n'));
    if (['quiz', 'cards', 'fatos', 'check', 'faq'].includes(t)) return `<div data-grupo="${k}">${itens(k, c[k] || [])}</div>`;
    if (k === '__webhook') return campo(k, t, r, LP_ATUAL.webhook || '');
    return campo(k, t, r, c[k] || '');
  }).join('')}<p class="dica">Nos textos, use &lt;em&gt;palavra&lt;/em&gt; para o destaque dourado em itálico.</p></fieldset>`).join('');
  $$('#lp-campos [data-img]').forEach((inp) => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    $('#lp-msg').textContent = 'Enviando imagem…';
    try {
      const url = await sobeImagem(f, 'lps');
      inp.parentElement.querySelector('[data-c]').value = url;
      inp.closest('.img-campo').querySelector('.mini').style.backgroundImage = `url('${url}')`;
      $('#lp-msg').textContent = 'Imagem enviada.'; atualizaPrevia();
    } catch (e) { $('#lp-msg').textContent = 'Não consegui enviar a imagem.'; }
  }));
  $$('#lp-campos [data-tira]').forEach((b) => b.addEventListener('click', () => {
    const [k, i] = b.dataset.tira.split('.'); const c2 = leForm(); c2[k].splice(+i, 1); montaForm(c2); atualizaPrevia();
  }));
  $$('#lp-campos [data-mais]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.mais, c2 = leForm();
    const novo = { quiz: { chave: 'Nova', titulo: 'Nova pergunta', dica: '', opcoes: [{ emoji: '✅', texto: 'Sim' }, { emoji: '❌', texto: 'Não' }] },
      cards: { icone: 'doc', titulo: '', texto: '' }, fatos: { destaque: '', texto: '' }, check: { titulo: '', texto: '' }, faq: { pergunta: '', resposta: '' } }[k];
    if (k === 'quiz' && (c2.quiz || []).length >= 4) return;
    (c2[k] = c2[k] || []).push(novo); montaForm(c2);
  }));
}
function leForm() {
  const c = JSON.parse(JSON.stringify(LP_ATUAL.conteudo || {}));
  ['quiz', 'cards', 'fatos', 'check', 'faq'].forEach((k) => { c[k] = []; });
  $$('#lp-campos [data-c]').forEach((el) => {
    const nome = el.dataset.c, v = el.value;
    if (nome === '__webhook') return;
    const partes = nome.split('.');
    if (partes.length === 3) {
      const [k, i, sub] = partes; c[k][+i] = c[k][+i] || {};
      c[k][+i][sub] = (k === 'quiz' && sub === 'opcoes')
        ? v.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(\S+)\s+(.*)$/); return m && /\p{Extended_Pictographic}/u.test(m[1]) ? { emoji: m[1], texto: m[2] } : { emoji: '•', texto: x }; })
        : v;
    } else if (['hero_checks', 'motivos', 'marquee'].includes(nome)) c[nome] = v.split('\n').map((x) => x.trim()).filter(Boolean);
    else c[nome] = v;
  });
  ['quiz', 'cards', 'fatos', 'check', 'faq'].forEach((k) => { c[k] = c[k].filter(Boolean); });
  return c;
}
/* prévia: a própria página da LP, recebendo o conteúdo sem salvar */
let previaPronta = false;
window.addEventListener('message', (e) => { if (e.data && e.data.tipo === 'lp-pronta') { previaPronta = true; envia(); } });
function envia() { const f = $('#lp-iframe'); if (f.contentWindow && LP_ATUAL) f.contentWindow.postMessage({ tipo: 'lp-previa', conteudo: leForm() }, '*'); }
function atualizaPrevia() { previaPronta = false; $('#lp-iframe').src = `../lp/index.html?previa=1&t=${Date.now()}`; }
$('#lp-previa-atualiza').addEventListener('click', atualizaPrevia);
function editaLp(l) {
  LP_ATUAL = l;
  $('#lp-titulo-dlg').textContent = l.nome;
  $('#lp-msg').textContent = '';
  montaForm(l.conteudo || {});
  $('#dlg-lp').showModal();
  atualizaPrevia();
}
$('#lp-salvar').addEventListener('click', async () => {
  const conteudo = leForm();
  const webhook = ($('[data-c="__webhook"]') || {}).value || '';
  if (webhook && !/^https:\/\/hooks\.zapier\.com\//.test(webhook)) { $('#lp-msg').textContent = 'O webhook precisa ser um endereço do Zapier (hooks.zapier.com).'; return; }
  $('#lp-msg').textContent = 'Salvando…';
  const { error } = await sb.from('lps').update({ conteudo, webhook }).eq('id', LP_ATUAL.id);
  $('#lp-msg').textContent = error ? 'Erro ao salvar: ' + error.message : 'Salvo. Já está no ar' + (LP_ATUAL.publicada ? '.' : ' quando você publicar.');
  if (!error) { LP_ATUAL.conteudo = conteudo; LP_ATUAL.webhook = webhook; carregaLps(); }
});
$('#lp-apagar').addEventListener('click', async () => {
  const nome = prompt(`Para apagar, digite o endereço da LP: ${LP_ATUAL.slug}`);
  if (nome !== LP_ATUAL.slug) return;
  await sb.from('lps').delete().eq('id', LP_ATUAL.id); $('#dlg-lp').close(); carregaLps();
});
/* nova LP a partir de um modelo ou de uma LP existente */
let BASE_NOVA = null;
async function novaLp(origem) {
  await carregaModelos();
  BASE_NOVA = origem || null;
  const opcoes = Object.keys(MODELOS).map((s) => `<option value="modelo:${s}">Modelo ${s === 'bpc-loas' ? 'BPC/LOAS' : 'Auxílio-Acidente'}</option>`)
    .concat(LPS.map((l) => `<option value="lp:${l.id}" ${origem && origem.id === l.id ? 'selected' : ''}>Cópia de: ${esc(l.nome)}</option>`));
  $('#n-base').innerHTML = opcoes.join('');
  $('#n-nome').value = origem ? origem.nome + ' (cópia)' : '';
  $('#n-slug').value = origem ? origem.slug + '-copia' : '';
  $('#nova-msg').textContent = '';
  $('#dlg-lp-nova').showModal();
}
$('#lp-nova').addEventListener('click', () => novaLp());
$('#n-nome').addEventListener('input', () => { $('#n-slug').value = slugify($('#n-nome').value); });
$('#lp-criar').addEventListener('click', async () => {
  const nome = $('#n-nome').value.trim(), slug = slugify($('#n-slug').value);
  if (!nome || !slug) { $('#nova-msg').textContent = 'Preencha nome e endereço.'; return; }
  const [tipo, ref] = $('#n-base').value.split(':');
  const base = tipo === 'modelo' ? MODELOS[ref] : (LPS.find((l) => l.id === ref) || {}).conteudo;
  const { data, error } = await sb.from('lps').insert({ nome, slug, conteudo: JSON.parse(JSON.stringify(base || {})), publicada: false }).select().single();
  if (error) { $('#nova-msg').textContent = /duplicate/.test(error.message) ? 'Já existe uma LP com esse endereço.' : 'Erro: ' + error.message; return; }
  $('#dlg-lp-nova').close(); await carregaLps(); editaLp(data);
});

/* ================= BLOG ================= */
let POSTS = [], POST_ATUAL = null;
async function carregaPosts() {
  const { data } = await sb.from('posts').select('*').order('ordem').order('publicado_em', { ascending: false });
  POSTS = data || [];
  $('#lista-posts').innerHTML = POSTS.map((p) => `<div class="post-l"><div class="mini" style="background-image:url('${esc(urlImg(p.capa_url, '../'))}')"></div>
    <div><h3>${esc(p.titulo)}</h3><p>${p.publicado ? '<span class="pill ok">publicado</span>' : '<span class="pill pend">rascunho</span>'} · /blog/${esc(p.slug)} · atualizado ${dataBR(p.atualizado_em)}</p></div>
    <button class="btn sec" data-post="${p.id}">Editar</button></div>`).join('') || '<p class="vazio">Nenhum artigo ainda.</p>';
  $$('[data-post]').forEach((b) => b.addEventListener('click', () => editaPost(POSTS.find((p) => p.id === b.dataset.post))));
}
function editaPost(p) {
  POST_ATUAL = p || { titulo: '', slug: '', resumo: '', conteudo: '<p></p>', capa_url: '', categoria: 'Benefícios do INSS', publicado: false };
  $('#post-titulo-dlg').textContent = p ? 'Editar artigo' : 'Novo artigo';
  $('#p-titulo').value = POST_ATUAL.titulo; $('#p-slug').value = POST_ATUAL.slug; $('#p-slug').readOnly = !!p;
  $('#p-categoria').value = POST_ATUAL.categoria; $('#p-resumo').value = POST_ATUAL.resumo;
  $('#p-publicado').checked = POST_ATUAL.publicado; $('#p-conteudo').innerHTML = POST_ATUAL.conteudo;
  capaPrev(POST_ATUAL.capa_url); $('#post-apagar').hidden = !p; $('#post-msg').textContent = '';
  $('#dlg-post').showModal();
}
function capaPrev(u) { const el = $('#p-capa-prev'); el.style.backgroundImage = u ? `url('${urlImg(u, '../')}')` : ''; el.firstElementChild && (el.firstElementChild.hidden = !!u); }
$('#post-novo').addEventListener('click', () => editaPost(null));
$('#p-titulo').addEventListener('input', () => { if (!$('#p-slug').readOnly) $('#p-slug').value = slugify($('#p-titulo').value); });
$('#p-capa-arq').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  $('#post-msg').textContent = 'Enviando imagem…';
  try { POST_ATUAL.capa_url = await sobeImagem(f, 'blog'); capaPrev(POST_ATUAL.capa_url); $('#post-msg').textContent = 'Imagem enviada.'; }
  catch (err) { $('#post-msg').textContent = 'Não consegui enviar a imagem.'; }
});
$$('#barra-ed [data-cmd]').forEach((b) => b.addEventListener('click', () => {
  $('#p-conteudo').focus();
  if (b.dataset.cmd === 'createLink') { const u = prompt('Endereço do link (https://…)'); if (u && /^https?:\/\//.test(u)) document.execCommand('createLink', false, u); return; }
  document.execCommand(b.dataset.cmd, false, b.dataset.val || null);
}));
$('#ed-img').addEventListener('click', () => $('#ed-img-arq').click());
$('#ed-img-arq').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  $('#post-msg').textContent = 'Enviando imagem…';
  try { const u = await sobeImagem(f, 'blog'); $('#p-conteudo').focus(); document.execCommand('insertHTML', false, `<img src="${u}" alt="">`); $('#post-msg').textContent = ''; }
  catch (err) { $('#post-msg').textContent = 'Não consegui enviar a imagem.'; }
  e.target.value = '';
});
$('#post-salvar').addEventListener('click', async () => {
  const dados = { titulo: $('#p-titulo').value.trim(), slug: slugify($('#p-slug').value), categoria: $('#p-categoria').value.trim() || 'Benefícios do INSS',
    resumo: $('#p-resumo').value.trim(), conteudo: $('#p-conteudo').innerHTML, capa_url: POST_ATUAL.capa_url || '', publicado: $('#p-publicado').checked };
  if (!dados.titulo || !dados.slug) { $('#post-msg').textContent = 'Preencha título e endereço.'; return; }
  if (dados.publicado && !POST_ATUAL.publicado_em) dados.publicado_em = new Date().toISOString();
  $('#post-msg').textContent = 'Salvando…';
  const r = POST_ATUAL.id ? await sb.from('posts').update(dados).eq('id', POST_ATUAL.id).select().single() : await sb.from('posts').insert(dados).select().single();
  if (r.error) { $('#post-msg').textContent = /duplicate/.test(r.error.message) ? 'Já existe um artigo com esse endereço.' : 'Erro: ' + r.error.message; return; }
  POST_ATUAL = r.data; $('#p-slug').readOnly = true; $('#post-apagar').hidden = false;
  $('#post-msg').textContent = dados.publicado ? 'Salvo e publicado.' : 'Salvo como rascunho.';
  carregaPosts();
});
$('#post-apagar').addEventListener('click', async () => {
  if (prompt(`Para apagar, digite o endereço do artigo: ${POST_ATUAL.slug}`) !== POST_ATUAL.slug) return;
  await sb.from('posts').delete().eq('id', POST_ATUAL.id); $('#dlg-post').close(); carregaPosts();
});
