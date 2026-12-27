// Bastidores FC — uso privado, estudo. Não distribuir.
// Telas das ligas do exterior, da Champions, da Liga Europa e da Copa do Mundo. Usa $, esc e dataBR de ui.js e as peças de telas-continentais.js.
(function () {
  const BFC = window.BFC, ui = BFC.ui, T = BFC.torneios, P = ui.pecas;
  const { escudo, nome, classe, cartao, vazio, chave, moldura } = P;
  const curto = (d) => dataBR(d).slice(0, 5);
  ui.verExterior = (k) => { ui.tabelaModo = "ext"; ui.extVista = k || ui.extVista || "ucl"; ui.extAntes = false; ui.extRodada = null; ui.irPara("tabelas"); };
  ui.verCopa = () => { ui.tabelaModo = "copa"; ui.irPara("tabelas"); };

  const jogo = (st, [a, b, x, y], feito) => `<div class="cz-jogo"><span class="${classe(st, a)}">${nome(st, a)} ${escudo(st, a, 18)}</span><b>${feito ? `${x} x ${y}` : "x"}</b><span class="${classe(st, b)}">${escudo(st, b, 18)} ${nome(st, b)}</span></div>`;

  function tabela(st, t, zona) {
    return `<div class="tabela-rolagem"><table class="compacta"><tr><th class="n">#</th><th>Clube</th><th class="n">P</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th><th class="n">SG</th></tr>
      ${t.ordem.map((id, i) => { const l = t.tab[id]; return `<tr class="${t.feitas ? zona(i + 1, t.ordem.length) : ""}"><td class="n">${i + 1}</td><td>${escudo(st, id, 18)} ${nome(st, id)}</td><td class="n"><b>${l.p}</b></td><td class="n">${l.j}</td><td class="n">${l.v}</td><td class="n">${l.e}</td><td class="n">${l.d}</td><td class="n">${l.gp - l.gc}</td></tr>`; }).join("")}</table></div>`;
  }

  function rodadas(st, t) {
    const i = Math.min(ui.extRodada ?? Math.max(0, t.feitas - 1), t.rodadas.length - 1), r = t.rodadas[i];
    return `<h3 style="margin-top:14px">Rodadas</h3><select id="ext-rodada" aria-label="Rodada">${t.rodadas.map((x, n) => `<option value="${n}" ${n === i ? "selected" : ""}>${n + 1}ª rodada · ${curto(x.data)}</option>`).join("")}</select>
      <div class="cz-jogos">${r.jogos.map((g) => jogo(st, g, i < t.feitas)).join("")}</div>`;
  }

  function liga(st, k, s) {
    const viva = BFC.fora.comp(st, k);
    if (viva && !ui.extAntes) return `<div class="card"><h2>${esc(T.nomeLiga(k))} ${st.ano}</h2><p>Esta liga está em jogo neste ano, com você ou depois da sua passagem por ela.</p><button class="primario" onclick="BFC.ui.verComp('${viva.id}')">Ver a tabela</button></div>`;
    const t = T.liga(st, k, s), c = T.cota(k, "ucl"), e = T.cota(k, "uel"), seg = T.temSegunda(k), primeira = k[3] === "1";
    const zona = (p, n) => (seg && !primeira ? (p <= 3 ? "sobe" : "") : p <= c ? "sobe" : p <= c + e ? "meio" : seg && p > n - 3 ? "cai" : "");
    const legenda = seg && !primeira ? "Verde: sobe para a primeira divisão." : [c ? "Verde: vaga na Champions." : "", e ? "Azul: vaga na Liga Europa." : "", seg ? "Vermelho: rebaixamento." : ""].filter(Boolean).join(" ");
    return `<div class="card"><h2>${esc(T.nomeLiga(k))} ${T.rotuloTemporada(k, s)}</h2>
      <p>${t.campeao ? `${escudo(st, t.campeao, 26)} Campeão: <b>${nome(st, t.campeao)}</b>` : t.feitas ? `${t.feitas} de ${t.rodadas.length} rodadas` : `Começa em ${curto(t.rodadas[0].data)}`}</p>
      ${legenda ? `<p class="suave pequeno">${legenda}</p>` : ""}${tabela(st, t, zona)}${t.rodadas.length ? rodadas(st, t) : ""}</div>`;
  }

  function copaEuropeia(st, k, s) {
    const t = T.europa(st, k, s), rep = t.fases.find((f) => f.nome === "Repescagem"), prox = t.datas[t.fases.length];
    const estado = t.feitas < 8 ? (t.feitas ? `Fase de liga: ${t.feitas} de 8 rodadas` : `Começa em ${curto(t.rodadas[0].data)}`) : prox ? `Próxima fase: ${prox[0].toLowerCase()}, em ${curto(prox[1])}` : "";
    return `${moldura(st, { k, titulo: `${T.NOMES[k]} ${T.rotuloTemporada("ENG1", s)}`, campeao: t.campeao, final: t.campeao && t.fases.at(-1).conf[0], honra: "Campeão da Europa", estado, dataFinal: curto(t.datas.at(-1)[1]) })}
      <div class="card"><h3>Mata-mata</h3>${chave(st, k, t)}<p class="suave pequeno">O número grande soma ida e volta. A final é em jogo único.</p></div>
      ${rep ? `<div class="card"><h3>Repescagem</h3><div class="lista-cz">${rep.conf.map((x) => cartao(st, x)).join("")}</div></div>` : ""}
      <div class="card"><h3>Fase de liga</h3><p class="suave pequeno">Verde: direto às oitavas. Azul: repescagem.</p>${tabela(st, t, (p) => (p <= 8 ? "sobe" : p <= 24 ? "meio" : ""))}${rodadas(st, t)}</div>`;
  }

  ui.exterior = function () {
    const st = BFC.st, k = ui.extVista || (ui.extVista = "ucl"), eur = k === "ucl" || k === "uel", base = eur ? "ENG1" : k;
    const atual = T.temporadaDe(base, T.hoje(st)), antes = T.temAnterior(base, atual), s = atual - (antes && ui.extAntes ? 1 : 0), op = (v, t) => `<option value="${v}" ${v === k ? "selected" : ""}>${esc(t)}</option>`;
    $("#tela").innerHTML = `<div class="linha-acoes ext-topo"><select id="ext-qual" aria-label="Campeonato"><optgroup label="Copas da Europa">${op("ucl", T.NOMES.ucl)}${op("uel", T.NOMES.uel)}</optgroup>
        ${T.regioes().map(([r, l]) => `<optgroup label="${r}">${l.map((x) => op(x, T.nomeLiga(x))).join("")}</optgroup>`).join("")}</select>
        ${antes ? `<div class="segmentado">${[1, 0].map((d) => `<button data-antes="${d}" class="${!!ui.extAntes === !!d ? "ativo" : ""}" aria-pressed="${!!ui.extAntes === !!d}">${T.rotuloTemporada(base, atual - d)}</button>`).join("")}</div>` : ""}</div>
      <div class="continental">${eur ? copaEuropeia(st, k, s) : liga(st, k, s)}</div>`;
    $("#ext-qual").onchange = (e) => ui.verExterior(e.target.value);
    document.querySelectorAll("[data-antes]").forEach((b) => (b.onclick = () => { ui.extAntes = b.dataset.antes === "1"; ui.extRodada = null; ui.render(); }));
    if ($("#ext-rodada")) $("#ext-rodada").onchange = (e) => { ui.extRodada = +e.target.value; ui.render(); };
  };

  // ---------- Copa do Mundo ----------
  function elenco(st, c) {
    const paises = c.grupos.flatMap((g) => g.ordem).map((id) => id.slice(2)).sort((a, b) => BFC.mundo.pais(a).localeCompare(BFC.mundo.pais(b), "pt"));
    const p = paises.includes(ui.copaPais) ? ui.copaPais : paises.includes("BRA") ? "BRA" : paises[0], l = c.elencos[p] || [], ordem = ["GOL", "DEF", "MEI", "ATA"];
    const linha = ([id, n, pos, cl, f]) => `<tr class="${cl === st.humano ? "humano" : ""}"><td><span class="pos ${pos}">${pos}</span></td><td>${esc(n)}</td><td>${esc(BFC.clubeDe(st, cl)?.nomeCurto || "")}</td><td class="n"><b>${f}</b></td></tr>`;
    return `<div class="card"><h3>Convocados</h3><select id="copa-pais" aria-label="Seleção">${paises.map((x) => `<option value="${x}" ${x === p ? "selected" : ""}>${esc(BFC.mundo.pais(x))}</option>`).join("")}</select>
      <div class="tabela-rolagem"><table class="compacta"><tr><th>Pos</th><th>Nome</th><th>Clube</th><th class="n">Força</th></tr>${l.slice().sort((a, b) => ordem.indexOf(a[2]) - ordem.indexOf(b[2]) || b[4] - a[4]).map(linha).join("")}</table></div>
      ${l.length < 23 ? `<p class="suave pequeno">O jogo só conhece ${l.length} jogadores desta seleção. Os outros contam como reservas sem nome.</p>` : ""}</div>`;
  }

  function galeria(st) {
    const h = st.copaHist || [];
    return h.length ? `<h2>Copas anteriores</h2><div class="galeria">${h.map((x) => `<div class="card"><h3>${x.ano}</h3>${[["campeao", "Campeã"], ["vice", "Vice"], ["terceiro", "Terceiro lugar"]].map(([k, t]) => `<div class="cz-time ${classe(st, x[k])}">${escudo(st, x[k], 24)}<span>${nome(st, x[k])}<br><small>${t}</small></span></div>`).join("")}
      <p class="suave pequeno">Brasil: ${esc(x.brasil)}${x.artilheiro ? `<br>Artilheiro: ${esc(x.artilheiro[0])}, ${x.artilheiro[1]} gols` : ""}</p></div>`).join("")}</div>` : "";
  }

  ui.copaDoMundo = function () {
    const st = BFC.st, c = T.copa(st), d = T.DATAS_COPA, md = (x) => curto(`${st.ano}-${x}`);
    if (!c) {
      const ano = T.proximaCopa(st.ano), sedes = T.sedes(ano).map((p) => `${T.bandeira(p)} ${esc(BFC.mundo.pais(p))}`).join(", ");
      $("#tela").innerHTML = `<div class="continental">${moldura(st, { k: "copa", titulo: `Copa do Mundo ${ano}`, vazio: `A próxima é em ${ano}`, estado: sedes ? `Sede: ${sedes}` : "", dataFinal: null })}${galeria(st)}</div>`;
      return;
    }
    const prox = d.fases[c.fases.length], fim = c.campeao, d32 = c.fases.find((f) => f.nome === "Fase de 32"), ter = c.fases.find((f) => f.nome === "Terceiro lugar");
    const estado = !c.elencos ? `Convocação em ${md(d.convocacao)}, estreia em junho` : c.rodada < 3 ? (c.rodada ? `Fase de grupos: ${c.rodada} de 3 rodadas` : "Convocados definidos, estreia em junho") : prox ? `Próxima fase: ${prox[0].toLowerCase()}, em ${md(prox[1])}` : "";
    const br = T.campanhaCopa(st), passa = (g, id, i) => (c.rodada < 3 ? (c.rodada && i < 2 ? "sobe" : "") : i < 2 ? "sobe" : c.terceiros.includes(id) ? "meio" : "");
    $("#tela").innerHTML = `<div class="continental">${moldura(st, { k: "copa", titulo: `Copa do Mundo ${c.ano}`, campeao: fim, final: fim && c.fases.at(-1).conf[0], honra: "Seleção campeã do mundo", estado, dataFinal: md(d.fases.at(-1)[1]) })}
      <div class="card"><p>${T.bandeira("BRA")} <b>Brasil:</b> ${esc(br)}</p>${c.artilheiros?.length ? `<h3>Artilheiros</h3><table class="compacta">${c.artilheiros.slice(0, 5).map((a) => `<tr><td>${T.bandeira(a.id.slice(2))} ${esc(a.nome)}</td><td>${esc(BFC.clubeDe(st, a.clube)?.nomeCurto || "")}</td><td class="n"><b>${a.gols}</b></td></tr>`).join("")}</table>` : ""}</div>
      ${c.rodada === 3 ? `<div class="card"><h3>Mata-mata</h3>${chave(st, "copa", c)}${ter ? `<h3>Terceiro lugar</h3><div class="lista-cz">${cartao(st, ter.conf[0])}</div>` : ""}</div>${d32 ? `<div class="card"><h3>Fase de 32</h3><div class="lista-cz">${d32.conf.map((x) => cartao(st, x)).join("")}</div></div>` : ""}` : ""}
      <div class="card"><h3>Grupos</h3><p class="suave pequeno">Verde: os dois primeiros passam. Azul: os oito melhores terceiros também.</p><div class="grupos-c">${c.grupos.map((g, i) => `<div class="grupo-c"><h4>Grupo ${"ABCDEFGHIJKL"[i]}</h4>${g.ordem.map((id, p) => `<div class="cz-time ${passa(g, id, p)} ${classe(st, id)}">${escudo(st, id, 20)}<span>${nome(st, id)}</span><b>${g.tab[id].p}</b></div>`).join("")}
        ${c.rodada ? `<details><summary>Jogos</summary>${g.rodadas.slice(0, c.rodada).flatMap((r) => r.jogos).map(([a, b, x, y]) => `<div class="cz-mini">${nome(st, a)} <b>${x} x ${y}</b> ${nome(st, b)}</div>`).join("")}</details>` : ""}</div>`).join("")}</div></div>
      ${c.elencos ? elenco(st, c) : ""}${galeria(st)}</div>`;
    if ($("#copa-pais")) $("#copa-pais").onchange = (e) => { ui.copaPais = e.target.value; ui.render(); };
  };
})();
