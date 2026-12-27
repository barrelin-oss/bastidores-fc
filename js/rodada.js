// Bastidores FC — uso privado, estudo. Não distribuir.
// Visões da partida ao vivo: campo, jogos da rodada com os gols caindo no minuto certo e classificação na hora.
// Os outros jogos da data já foram simulados quando o seu começa; aqui eles só aparecem aos poucos.
// Usa clube, nomeC, esc e zona de ui.js.
(function () {
  const ui = BFC.ui, VISOES = { campo: "Campo", rodada: "Rodada", tabela: "Classificação" };

  ui.visoes = function (st, g) {
    const dj = ui.dj, comp = st.comps[g.comp], h = st.humano, temTabela = !!g.liga;
    const jogos = st.calendario[g.data].jogos.map((id) => st.jogos[id]), outros = jogos.filter((x) => x !== g && x.gc !== null);
    const comps = [...new Set(jogos.map((x) => x.comp))].sort((a, b) => (b === g.comp) - (a === g.comp) || st.comps[a].nome.localeCompare(st.comps[b].nome, "pt-BR"));
    const golsDe = (x) => BFC.golsDaData?.[x.id] || [];
    let min = 0, meuPlacar = [0, 0], meusGols = [], fim = false, el = null, vistos = new Set(), relogio = null;
    if (!VISOES[dj.visao] || (dj.visao === "tabela" && !temTabela)) dj.visao = "campo";
    if (!comps.includes(dj.compVisao)) dj.compVisao = g.comp;

    const ate = (x) => (fim ? golsDe(x) : golsDe(x).filter((k) => k.min <= min));
    const placar = (x) => {
      if (x === g) return meuPlacar;
      if (fim || !BFC.golsDaData?.[x.id]) return fim ? [x.gc, x.gf] : [0, 0];
      const l = ate(x);
      return [l.filter((k) => k.lado === 0).length, l.filter((k) => k.lado === 1).length];
    };

    // Tabela como se todos os jogos acabassem agora: tira o resultado final dos outros e põe o placar do minuto
    const aoVivo = (parcial) => {
      const t = {}, daComp = jogos.filter((x) => x.comp === g.comp && x.liga);
      for (const [id, l] of Object.entries(comp.tabela)) t[id] = { ...l };
      const somar = (x, a, b, s) => {
        const c = t[x.casa], f = t[x.fora];
        c.j += s; f.j += s; c.gp += s * a; c.gc += s * b; f.gp += s * b; f.gc += s * a;
        if (a > b) { c.v += s; f.d += s; } else if (a < b) { f.v += s; c.d += s; } else { c.e += s; f.e += s; }
      };
      for (const x of daComp) {
        if (x.gc !== null) somar(x, x.gc, x.gf, -1);
        if (parcial) somar(x, ...placar(x), 1);
      }
      const gr = comp.div === "D" && comp.grupos?.find((l) => l.includes(h));
      const ordem = BFC.classificacao(st, { tabela: t });
      return { t, ordem: gr ? ordem.filter((id) => gr.includes(id)) : ordem };
    };

    const linhaJogo = (x) => {
      const [a, b] = placar(x), quem = (lado) => (x === g ? meusGols : ate(x)).filter((k) => k.lado === lado).map((k) => `${esc(k.nome)} ${k.min}'`).join(", ");
      const novo = x !== g && ate(x).some((k) => min - k.min < 2) && !fim;
      return `<li class="${x === g ? "humano" : ""} ${novo ? "gol-agora" : ""}"><span class="rd-c ${a > b ? "vence" : ""}">${nomeC(x.casa)} ${BFC.escudo(clube(x.casa), 20)}</span><b class="rd-p">${a} x ${b}</b><span class="rd-f ${b > a ? "vence" : ""}">${BFC.escudo(clube(x.fora), 20)} ${nomeC(x.fora)}</span>
        <small class="rd-gc">${quem(0)}</small><small class="rd-gf">${quem(1)}</small></li>`;
    };
    const rodada = () => {
      const lista = jogos.filter((x) => x.comp === dj.compVisao).sort((a, b) => (b === g) - (a === g));
      return `<div class="rd-topo">${comps.length > 1 ? `<select data-comp aria-label="Competição">${comps.map((id) => `<option value="${id}" ${id === dj.compVisao ? "selected" : ""}>${esc(st.comps[id].nome)}</option>`).join("")}</select>` : `<b>${esc(comp.nome)}</b>`}<span class="suave">${esc(lista[0]?.rotulo || "")} · ${lista.length} jogo${lista.length === 1 ? "" : "s"}</span></div>
        <ul class="rd-jogos">${lista.map(linhaJogo).join("")}</ul>`;
    };
    const tabela = () => {
      const antes = aoVivo(false).ordem, { t, ordem } = aoVivo(true), vagas = comp.div === "A" ? BFC.continentais.vagas(st) : null;
      return `<div class="rd-topo"><b>${esc(comp.nome)}</b><span class="suave">${fim ? "Depois da rodada" : "Se acabasse agora"}</span></div>
        <table class="compacta"><tr><th class="n">#</th><th></th><th>Clube</th><th class="n">P</th><th class="n">J</th><th class="n">V</th><th class="n">SG</th></tr>
        ${ordem.map((id, i) => { const l = t[id], d = antes.indexOf(id) - i; return `<tr class="${zona(comp, i + 1, ordem.length, id, vagas)} ${id === h ? "humano" : ""}"><td class="n">${i + 1}</td><td class="rd-muda">${d > 0 ? `<span class="sobe" title="Subiu ${d}">▲${d}</span>` : d < 0 ? `<span class="cai" title="Caiu ${-d}">▼${-d}</span>` : ""}</td><td>${BFC.escudo(clube(id), 18)} ${nomeC(id)}</td><td class="n"><b>${BFC.pontos(l)}</b></td><td class="n">${l.j}</td><td class="n">${l.v}</td><td class="n">${l.gp - l.gc}</td></tr>`; }).join("")}</table>`;
    };

    const desenhar = () => {
      const p = el.querySelector(".vivo-visao"), palco = el.querySelector(".vivo-palco"), v = dj.visao;
      palco.dataset.visao = v;
      el.querySelectorAll("[data-visao-b]").forEach((b) => { const a = b.dataset.visaoB === v; b.classList.toggle("ativo", a); b.setAttribute("aria-pressed", a); });
      if (v === "campo") { p.innerHTML = ""; return; }
      if (document.activeElement?.closest?.(".vivo-visao select")) return; // não fecha a lista aberta
      p.innerHTML = v === "rodada" ? rodada() : tabela();
      const s = p.querySelector("[data-comp]");
      if (s) s.onchange = () => { dj.compVisao = s.value; s.blur(); desenhar(); };
    };

    return {
      html: `<div class="segmentado vivo-visoes" role="group" aria-label="O que ver">${Object.entries(VISOES).filter(([k]) => k !== "tabela" || temTabela).map(([k, n]) => `<button data-visao-b="${k}">${n}</button>`).join("")}</div>`,
      painel: `<div class="vivo-visao"></div><div class="plantao" aria-live="polite"></div>`,
      ligar(raiz) {
        el = raiz;
        el.querySelectorAll("[data-visao-b]").forEach((b) => (b.onclick = () => { dj.visao = b.dataset.visaoB; desenhar(); }));
        desenhar();
      },
      gol(e) { meuPlacar[e.lado]++; meusGols.push({ min: e.min, lado: e.lado, nome: st.jogadores[e.j]?.nome || "Gol" }); },
      // animar: mostra o plantão com o gol mais recente dos outros jogos da sua competição
      atualizar(m, animar, acabou = false) {
        min = m; fim = acabou;
        let novo = null;
        for (const x of outros) for (const [i, k] of ate(x).entries()) { const c = `${x.id}|${i}`; if (!vistos.has(c)) { vistos.add(c); if (x.comp === g.comp) novo = [x, k]; } }
        if (novo && animar && !acabou) {
          const [x, k] = novo, [a, b] = placar(x), p = el.querySelector(".plantao");
          p.innerHTML = `<b>Gol: ${nomeC(k.lado === 0 ? x.casa : x.fora)}!</b> ${nomeC(x.casa)} ${a} x ${b} ${nomeC(x.fora)} <span>${esc(k.nome)}, ${k.min}'</span>`;
          p.classList.add("on");
          clearTimeout(relogio); relogio = setTimeout(() => p.classList.remove("on"), 3500);
        }
        if (dj.visao !== "campo") desenhar();
      },
    };
  };
})();
