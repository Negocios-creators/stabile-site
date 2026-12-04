/* ============================================================
   LPs Stabile — monta a página a partir do conteúdo (JSON) salvo no painel.
   O HTML gerado é o mesmo do _gerar_lps.py, então o visual não muda.
   Uso: <body data-lp="bpc-loas" data-base="../">  (data-base = caminho até /lp/)
   ============================================================ */
(function () {
  const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.2-.7.1s-.7 1-.9 1.2c-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5 0-.2 0-.4 0-.5 0-.2-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3a8.2 8.2 0 1 1 7.2 3.9z"/></svg>';
  const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const CHK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="m7 12.5 3.2 3.2L17 9"/></svg>';
  const CADEADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const IC = {
    idoso: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v6l-3 7M12 14l3 7M8 11h8M18 11v10"/></svg>',
    saude: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z"/><path d="M12 9v6M9 12h6"/></svg>',
    pcd: '<svg viewBox="0 0 24 24"><circle cx="11" cy="4.5" r="2"/><path d="M11 7v6h5l2 6"/><path d="M8 11a5 5 0 1 0 7 6"/></svg>',
    carteira: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6M7 17h4"/></svg>',
    avulso: '<svg viewBox="0 0 24 24"><path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/></svg>',
    rural: '<svg viewBox="0 0 24 24"><path d="M12 21V10M12 10c0-4 3-6 7-6 0 4-3 6-7 6ZM12 13c0-3-2.5-5-6-5 0 3 2.5 5 6 5Z"/><path d="M5 21h14"/></svg>',
    alerta: '<svg viewBox="0 0 24 24"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17v.5"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M4 4h12l4 4v12H4z"/><path d="M8 12h8M8 16h5"/></svg>'
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  /* textos do painel aceitam só <em>, <strong>, <b>, <i>, <br> (o resto vira texto) */
  const rico = (s) => esc(s).replace(/&lt;(\/?)(em|strong|b|i|br)\s*\/?&gt;/g, '<$1$2>');
  const lista = (v) => (Array.isArray(v) ? v : []);

  function imagem(base, v) { return /^(https?:)?\/\//.test(v || '') ? v : base + 'assets/img/' + (v || ''); }

  function quiz(c) {
    const passos = lista(c.quiz).map((p, i) => `<div class="passo" data-chave="${esc(p.chave)}">
        <h3>${rico(p.titulo)}</h3><p class="dica">${rico(p.dica)}</p>
        <div class="opcoes">${lista(p.opcoes).map((o) => `<button type="button" class="opcao" data-valor="${esc(o.texto)}"><span class="emo" aria-hidden="true">${esc(o.emoji)}</span>${esc(o.texto)}</button>`).join('')}</div>${i ? '<button type="button" class="voltar">Voltar</button>' : ''}
      </div>`).join('');
    return `<div class="quiz" id="quiz">
      <div class="quiz-cab"><h1>${rico(c.q_h1)}</h1><p>${rico(c.q_sub)}</p></div>
      <div class="quiz-topo"><span class="quiz-cont">Pergunta 1</span><span>Leva menos de 1 minuto</span></div>
      <div class="quiz-barra"><span></span></div>
      ${passos}
      <div class="passo" data-chave="contato">
        <h3>Para onde a equipe pode responder?</h3><p class="dica">Um especialista do escritório fala com você pelo WhatsApp.</p>
        <form novalidate>
          <div class="campo"><label for="f-nome">Seu nome</label><input id="f-nome" name="nome" autocomplete="name" required></div>
          <div class="campo"><label for="f-tel">Seu WhatsApp (com DDD)</label><input id="f-tel" name="telefone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(62) 9 0000-0000" required></div>
          <input class="hp" name="empresa" tabindex="-1" autocomplete="off" aria-hidden="true">
          <label class="aceite"><input type="checkbox" name="aceite" required> <span>Concordo em fornecer meus dados para receber o contato do escritório sobre o meu caso.</span></label>
          <button type="submit" class="btn btn-wa btn-pulse">${WA_SVG} ${esc(c.botao || 'Desejo falar com um especialista')}</button>
        </form>
        <button type="button" class="voltar">Voltar</button>
        <p class="quiz-seguro">${CADEADO} Seus dados ficam só com o escritório.</p>
      </div>
      <div class="passo quiz-fim">
        <div class="ok">${OK}</div>
        <h3>Pronto! Agora é só enviar a mensagem.</h3>
        <p class="dica">Abrimos o WhatsApp do escritório com as suas respostas. Se não abriu, toque abaixo.</p>
        <a class="btn btn-wa" href="#" target="_blank" rel="noopener">${WA_SVG} Abrir o WhatsApp</a>
      </div>
    </div>`;
  }

  function html(c, base) {
    const cards = lista(c.cards).map((k) => `<article class="card"><div class="ic">${IC[k.icone] || IC.doc}</div><h3>${rico(k.titulo)}</h3><p>${rico(k.texto)}</p></article>`).join('');
    const fatos = lista(c.fatos).map((f) => `<div class="fato"><b>${rico(f.destaque)}</b><span>${rico(f.texto)}</span></div>`).join('');
    const check = lista(c.check).map((k, i) => `<li><span class="n">${i + 1}</span><div><b>${rico(k.titulo)}</b><span>${rico(k.texto)}</span></div></li>`).join('');
    const motivos = lista(c.motivos).map((m) => `<li>${rico(m)}</li>`).join('');
    const faq = lista(c.faq).map((f) => `<details><summary>${rico(f.pergunta)}</summary><p>${rico(f.resposta)}</p></details>`).join('');
    const checks = lista(c.hero_checks).map((x) => `<li>${CHK}<span>${rico(x)}</span></li>`).join('');
    const itens = lista(c.marquee).map((m) => `<span>${esc(m)}</span><i>◆</i>`).join('');
    const marquee = itens ? `<div class="marquee" aria-hidden="true"><div class="marquee-track">${itens}${itens}</div></div>` : '';
    return `
<header class="topbar">
  <div class="wrap">
    <img src="${base}assets/img/logo-dourado.svg" alt="Stabile Advogados" width="138" height="52">
    <a class="tb-wa" data-wa href="#">${WA_SVG}<span>(62) 9 8161-8792</span></a>
  </div>
</header>
<main>
<section class="capa">
  <div class="capa-foto"><img src="${esc(imagem(base, c.capa))}" alt="${esc(c.capa_alt)}" style="object-position:${esc(c.capa_pos || '50% 50%')}" fetchpriority="high"></div>
  <div class="wrap capa-grid">
    <div class="capa-selo"><p class="selo"><i></i> ${rico(c.selo)}</p></div>
    ${quiz(c)}
  </div>
</section>
<section class="intro"><div class="wrap intro-grid">
  <div><p class="intro-t rv">${rico(c.h1)}</p><p class="sub rv">${rico(c.sub)}</p></div>
  <div><ul class="hero-checks rv-g">${checks}</ul>
    <div class="hero-prova rv"><span><span class="estrelas">★★★★★</span> <b>4,8</b> no Google</span><span><b>+20 mil</b> clientes atendidos</span><span><b>14 anos</b> de atuação</span></div></div>
</div></section>
<section class="atencao"><div class="wrap"><div class="alerta rv"><div class="big">${IC.alerta}</div><div>
  <p class="tag">Atenção importante</p><h2>${rico(c.atencao_h2)}</h2><p class="lead">${rico(c.atencao_p)}</p></div></div></div></section>
<section class="quem"><div class="wrap">
  <div class="cab centro rv"><p class="tag">${rico(c.cards_tag)}</p><h2>${rico(c.cards_h2)}</h2><p class="lead">${rico(c.cards_lead)}</p></div>
  <div class="cards rv-g">${cards}</div>
  <div class="cards-cta rv"><a href="#quiz" data-quiz class="btn btn-ouro">Ver se tenho direito ${SETA}</a></div>
</div></section>
<section class="fatos"><div class="wrap">
  <div class="cab rv"><p class="tag">${rico(c.fatos_tag)}</p><h2>${rico(c.fatos_h2)}</h2></div>
  <div class="fatos-grid rv-g">${fatos}</div>${marquee}
</div></section>
<section class="requisitos"><div class="wrap dupla">
  <div><div class="cab rv"><p class="tag">${rico(c.check_tag)}</p><h2>${rico(c.check_h2)}</h2><p class="lead">${rico(c.check_lead)}</p></div><ul class="check">${check}</ul></div>
  <figure class="foto rv"><img src="${esc(imagem(base, c.foto || 'escritorio-sala-reuniao.jpg'))}" alt="Escritório da Stabile Advogados em Goiânia" loading="lazy"><figcaption><b>Escritório no Jardim Goiás, Goiânia.</b> Atendimento presencial ou 100% pelo WhatsApp.</figcaption></figure>
</div></section>
<section class="negado"><div class="wrap"><div class="alerta rv"><div class="big">${IC.doc}</div><div>
  <h2>${rico(c.negado_h2)}</h2><p class="lead">${rico(c.negado_p)}</p><ul class="motivos">${motivos}</ul>
  <a href="#quiz" data-quiz class="btn btn-ouro">Quero que analisem o meu caso ${SETA}</a></div></div></div></section>
<section class="como"><div class="wrap">
  <div class="cab centro rv"><p class="tag">Como funciona</p><h2>Simples, do <em>seu celular</em></h2></div>
  <div class="passos rv-g">
    <div class="passo-c"><div class="num">1</div><h3>Você responde</h3><p>As perguntas rápidas desta página, ou chama direto no WhatsApp.</p></div>
    <div class="passo-c"><div class="num">2</div><h3>A equipe analisa</h3><p>Um especialista olha a sua situação e diz quais documentos separar.</p></div>
    <div class="passo-c"><div class="num">3</div><h3>Acompanhamos tudo</h3><p>Do pedido no INSS à decisão, com notícia a cada etapa do processo.</p></div>
  </div>
  <p class="nota-casa rv">📱 Você não precisa ir até o escritório. Atendemos <b>em todo o Brasil</b> pelo WhatsApp.</p>
</div></section>
<section class="prova"><div class="wrap">
  <div class="cab centro rv"><p class="tag">Quem já passou por aqui</p><h2>Um escritório <em>de verdade</em>, ao seu lado</h2></div>
  <div class="numeros rv-g">
    <div class="numero"><b data-conta="14">14</b><span>anos de atuação</span></div>
    <div class="numero"><b data-conta="20" data-pre="+" data-suf=" mil">+20 mil</b><span>clientes atendidos</span></div>
    <div class="numero"><b data-conta="4.8" data-dec="1">4,8</b><span>no Google (29 avaliações)</span></div>
    <div class="numero"><b>Brasil</b><span>atendimento em todo o país</span></div>
  </div>
  <div class="deps rv-g">
    <blockquote class="dep"><div class="est">★★★★★</div><p>Excelente atendimento, equipe muito atenciosa, competente e comprometida. Sempre disponível para esclarecer dúvidas e acompanhar cada etapa com transparência.</p><cite>Isabela Sena<small>avaliação no Google</small></cite></blockquote>
    <blockquote class="dep"><div class="est">★★★★★</div><p>Sou extremamente grato pela dedicação, atenção e profissionalismo durante todo o processo. Obrigado pela forma humana e respeitosa com que fui tratado.</p><cite>Jhonatan Rangel<small>depoimento ao escritório</small></cite></blockquote>
    <blockquote class="dep"><div class="est">★★★★★</div><p>Prestação de serviço de alta qualidade. Super indico!</p><cite>Maria Caroline Roque<small>avaliação no Google</small></cite></blockquote>
  </div>
  <div class="escritorio rv"><img src="${base}assets/img/escritorio-sala-reuniao.jpg" alt="Sala de reuniões do escritório" loading="lazy">
    <div><h3>Stabile Advogados</h3><p>Rua 14, Ed. Flamboyant Park Business, salas 2602 a 2607, Jardim Goiás, Goiânia (GO). <b>Segunda a sexta, das 9h às 18h.</b></p></div></div>
</div></section>
<section class="duvidas"><div class="wrap"><div class="cab centro rv"><p class="tag">Dúvidas frequentes</p><h2>Perguntas que <em>sempre chegam</em></h2></div><div class="faq rv">${faq}</div></div></section>
<section class="fecho"><div class="wrap">
  <img class="marca rv" src="${base}assets/img/mark-logo-dourado.svg" alt="" width="52" height="66">
  <h2 class="rv">${rico(c.fecho_h2)}</h2><p class="lead rv">${rico(c.fecho_p)}</p>
  <div class="botoes rv"><a href="#quiz" data-quiz class="btn btn-ouro">Ver se tenho direito ${SETA}</a><a href="#" data-wa class="btn btn-wa">${WA_SVG} Falar no WhatsApp</a></div>
</div></section>
</main>
<footer class="rodape"><div class="wrap">
  <img src="${base}assets/img/logo-dourado.svg" alt="Stabile Advogados" width="159" height="60" loading="lazy">
  <p>© <span id="ano">2026</span> Stabile Advogados · Henrique Stabile · OAB/GO 34.362 · Rua 14, Ed. Flamboyant Park Business, salas 2602 a 2607, Jardim Goiás, Goiânia (GO) · (62) 3010-0113</p>
  <p class="legal">Este site tem caráter meramente informativo, em conformidade com o Provimento 205/2021 do Conselho Federal da OAB. Não constitui oferta de serviços nem promessa de resultado. Cada caso depende de análise individual.</p>
</div></footer>
<div class="barra-fixa"><a href="#quiz" data-quiz class="btn btn-ouro">Ver se tenho direito</a><a href="#" data-wa class="btn btn-wa">${WA_SVG} WhatsApp</a></div>
<a class="wa-flut" data-wa href="#" aria-label="Falar no WhatsApp">${WA_SVG}</a>`;
  }

  function carrega(src) {
    return new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.body.appendChild(s); });
  }

  async function busca(slug, base) {
    const db = window.STABILE_DB || {};
    if (db.url && db.anon) {
      try {
        const r = await fetch(`${db.url}/rest/v1/lps?slug=eq.${encodeURIComponent(slug)}&select=slug,conteudo,webhook`, { headers: { apikey: db.anon, Authorization: `Bearer ${db.anon}` } });
        const linhas = r.ok ? await r.json() : [];
        if (linhas.length) return linhas[0].conteudo;
      } catch (e) { /* sem banco: usa o conteúdo de reserva abaixo */ }
    }
    try { const r = await fetch(`${base}conteudo/${slug}.json`); if (r.ok) return await r.json(); } catch (e) {}
    return null;
  }

  async function iniciar() {
    const corpo = document.body;
    const base = corpo.dataset.base || '';
    const slug = corpo.dataset.lp || new URLSearchParams(location.search).get('p') || '';
    /* prévia do painel: o conteúdo chega por postMessage, sem salvar */
    const previa = new URLSearchParams(location.search).has('previa');
    let c = null;
    if (previa) {
      c = await new Promise((ok) => {
        window.addEventListener('message', (e) => { if (e.data && e.data.tipo === 'lp-previa') ok(e.data.conteudo); }, { once: true });
        (window.opener || window.parent).postMessage({ tipo: 'lp-pronta' }, '*');
      });
    } else {
      c = slug ? await busca(slug, base) : null;
    }
    if (!c) {
      corpo.innerHTML = '<main style="min-height:70vh;display:grid;place-items:center;font-family:Inter,sans-serif;color:#E8E2D8;text-align:center;padding:40px"><div><h1 style="font-family:Cormorant Garamond,serif;font-size:42px;margin-bottom:12px">Página não encontrada</h1><p><a style="color:#C9A46A" href="https://wa.me/5562981618792">Fale com o escritório pelo WhatsApp</a></p></div></main>';
      return;
    }
    document.title = c.title || 'Stabile Advogados';
    const d = document.querySelector('meta[name="description"]'); if (d && c.desc) d.content = c.desc;
    window.LP = { assunto: c.assunto || '', marcadorWA: c.marcadorWA || '(LC)', lp: slug, webhook: '' };
    corpo.innerHTML = html(c, base);
    if (!previa && slug) {
      const db = window.STABILE_DB || {};
      if (db.url && db.anon) fetch(`${db.url}/rest/v1/rpc/conta_visita`, { method: 'POST', headers: { apikey: db.anon, Authorization: `Bearer ${db.anon}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ lp: slug }), keepalive: true }).catch(() => {});
    }
    window.LP.previa = previa;
    await carrega('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js');
    await carrega('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js');
    await carrega(base + 'assets/js/lp.js?v=1127a');
  }
  window.STABILE_LP_HTML = html;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
