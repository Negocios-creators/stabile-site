/* ============================================================
   Blog lido do banco (painel Adm). O layout é o mesmo das páginas estáticas:
   se o banco não responder, fica o conteúdo que já está no HTML.
   <script src=".../assets/js/blog-db.js" data-base="../"></script>
   ============================================================ */
(function () {
  const db = window.STABILE_DB || {};
  if (!db.url || !db.anon) return;
  const tag = document.currentScript;
  const base = (tag && tag.dataset.base) || '';
  /* artigos que já têm página própria (endereços antigos continuam valendo) */
  const LEGADO = ['auxilio-acidente', 'aposentadoria-por-invalidez', 'auxilio-doenca', 'bpc-loas', 'aposentadoria-por-idade',
    'aposentadoria-especial', 'aposentadoria-por-contribuicao', 'pensao-por-morte', 'salario-maternidade'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const img = (u) => (/^(https?:)?\/\//.test(u || '') ? u : base + (u || 'assets/img/og.jpg'));
  const link = (p) => base + 'blog/' + (LEGADO.includes(p.slug) ? p.slug + '.html' : 'artigo.html?s=' + encodeURIComponent(p.slug));
  const corta = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s);

  async function pega(q) {
    const r = await fetch(`${db.url}/rest/v1/posts?${q}`, { headers: { apikey: db.anon, Authorization: `Bearer ${db.anon}` } });
    if (!r.ok) throw new Error('banco');
    return r.json();
  }
  const card = (p) => `<a class="post-card" href="${link(p)}">
      <div class="post-img"><img src="${esc(img(p.capa_url))}" alt="" loading="lazy" width="900" height="733"></div>
      <span class="post-tag">${esc(p.categoria || 'Benefícios do INSS')}</span>
      <h3>${esc(p.titulo)}</h3>
      <p>${esc(corta(p.resumo || '', 150))}</p>
      <span class="area-cta">Ler artigo <b>→</b></span>
    </a>`;
  const CAMPOS = 'select=slug,titulo,resumo,capa_url,categoria,publicado_em&publicado=eq.true&order=ordem.asc,publicado_em.desc';

  /* lista do blog */
  const lista = document.querySelector('#blog-lista .post-grid');
  if (lista) pega(CAMPOS).then((ps) => { if (ps.length) lista.innerHTML = ps.map(card).join(''); }).catch(() => {});

  /* cards da home */
  const home = document.querySelector('#blog-home .post-grid');
  if (home) pega(CAMPOS + '&limit=3').then((ps) => { if (ps.length) home.innerHTML = ps.map(card).join(''); }).catch(() => {});

  /* página do artigo */
  const corpo = document.querySelector('.art-corpo');
  if (corpo) {
    const q = new URLSearchParams(location.search).get('s');
    const slug = q || (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    if (!slug) return;
    pega(`select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`).then((ps) => {
      const p = ps[0];
      if (!p) { if (q) corpo.innerHTML = '<p>Artigo não encontrado. <a href="' + base + 'blog/">Ver todos os artigos</a>.</p>'; return; }
      document.title = `${p.titulo} · Stabile Advogados`;
      const h1 = document.querySelector('.art-hero h1'); if (h1) h1.textContent = p.titulo;
      const hero = document.querySelector('.art-hero .ph-img img'); if (hero) hero.src = img(p.capa_url);
      const tagEl = document.querySelector('.art-hero .eyebrow'); if (tagEl) tagEl.innerHTML = `<a href="${base}blog/">Blog</a> · ${esc(p.categoria || 'Benefícios do INSS')}`;
      /* o HTML vem do painel (só o admin escreve); ainda assim, nada de script */
      const t = document.createElement('template'); t.innerHTML = p.conteudo || '';
      t.content.querySelectorAll('script,iframe,object,embed,style').forEach((n) => n.remove());
      t.content.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
      t.content.querySelectorAll('ul').forEach((u) => u.classList.add('art-lista'));
      corpo.innerHTML = ''; corpo.appendChild(t.content);
      const wa = document.querySelector('.art-box a.btn');
      if (wa) wa.href = 'https://wa.me/5562981618792?text=' + encodeURIComponent(`Olá! Li o artigo sobre ${p.titulo} no site e quero falar sobre o meu caso.`);
      const outros = document.querySelector('.art-outros .post-grid');
      if (outros) pega(CAMPOS + `&slug=neq.${encodeURIComponent(slug)}&limit=3`).then((os) => { if (os.length) outros.innerHTML = os.map(card).join(''); }).catch(() => {});
    }).catch(() => {});
  }
})();
