// Bastidores FC — uso privado, estudo. Não distribuir.
// Libertadores, Sul-Americana e Mundial: só os resultados, simulados nas datas da temporada. Ninguém joga essas partidas,
// e elas não mexem em dinheiro, cansaço nem no sorteio do resto do jogo (o gerador é devolvido como estava).
(function () {
  const BFC = window.BFC, D = window.CONTINENTAIS;
  const K = (BFC.continentais = {});

  // ---------- Clubes de fora ----------
  const FORA = {};
  const porPais = {};
  for (const grupo of [D.america, D.mundo]) for (const [pais, lista] of Object.entries(grupo)) {
    porPais[pais] = lista.map((l) => {
      const [nome, forca, cores] = l.split("|").map((x) => x.trim());
      const id = "x-" + pais.toLowerCase() + "-" + nome.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
      const [c1, c2, padrao] = cores.split(" ");
      window.CORES[id] = `${c1} ${c2} ${padrao} ${c2} ${c1}`;
      FORA[id] = { id, nomeCurto: nome.replace(/-(URU|EQU|PAR|MEX)$/, ""), pais, forca: +forca };
      return id;
    });
  }
  K.clube = (st, id) => FORA[id] || st.clubes[id] || BFC.mundo.clube(id) || BFC.torneios.selecao(id);
  K.pais = (id) => FORA[id]?.pais || "BRA";
  K.brasileiro = (id) => !FORA[id] && !/^[xn]-/.test(id);

  // ---------- Datas ----------
  const RODADAS = ["04-08", "04-15", "04-29", "05-06", "05-20", "05-27"];
  K.FASES = {
    lib: [["Oitavas", "08-19"], ["Quartas", "09-23"], ["Semifinal", "10-28"], ["Final", "11-28"]],
    sul: [["Repescagem", "07-23"], ["Oitavas", "08-20"], ["Quartas", "09-24"], ["Semifinal", "10-29"], ["Final", "11-21"]],
    mun: [["Jogo das Américas", "12-10"], ["Segunda fase", "12-10"], ["Semifinal", "12-13"], ["Final", "12-17"]],
  };
  K.NOMES = { lib: "Libertadores", sul: "Sul-Americana", mun: "Mundial" };

  const rng = () => BFC.rng;
  // Sorteio próprio, sempre igual para o mesmo jogo, ano e etapa
  function sorteio(st, chave, fn) {
    const s = rng().s;
    rng().semear(BFC.hashTexto(`${st.seed}|${st.ano}|${chave}`));
    try { return fn(); } finally { rng().s = s; }
  }

  const forca = (st, id) => (FORA[id] ? FORA[id].forca + (BFC.hashTexto(`${st.seed}|${st.ano}|${id}`) % 7) - 3 : st.clubes[id] ? BFC.forcaClube(st, st.clubes[id]) : BFC.torneios.forca(st, id, st.ano));
  function gols(m) { let k = 0, p = Math.exp(-m), s = p, u = rng().next(); while (u > s && k < 9) { k++; p *= m / k; s += p; } return k; }
  // mando: vantagem de quem joga em casa, em pontos de força
  function partida(st, a, b, mando = 3) {
    const d = forca(st, a) - forca(st, b) + mando;
    return [gols(1.25 * Math.exp(d / 18)), gols(1.25 * Math.exp(-d / 18))];
  }
  function confronto(st, a, b, unico) {
    const g = unico ? [partida(st, a, b, 0)] : [partida(st, b, a).reverse(), partida(st, a, b)]; // a decide em casa; placar sempre a x b
    const t = [0, 1].map((i) => g.reduce((s, x) => s + x[i], 0)), c = { a, b, g, t };
    if (t[0] === t[1]) {
      do { c.pen = [rng().int(2, 5), rng().int(2, 5)]; } while (c.pen[0] === c.pen[1]);
    }
    c.v = (c.pen ? c.pen[0] > c.pen[1] : t[0] > t[1]) ? a : b;
    return c;
  }

  // ---------- Vagas brasileiras ----------
  // Libertadores: campeão da Copa do Brasil e os primeiros do Brasileirão, 7 no total, mais 1 por título continental brasileiro.
  // Sul-Americana: os 6 seguintes.
  K.vagas = function (st) {
    const A = Object.values(st.comps).find((c) => c.div === "A"), copa = Object.values(st.comps).find((c) => c.tipo === "copa");
    const tabela = BFC.classificacao(st, A), origem = {}, lib = [];
    const por = (id, texto) => { if (id && K.brasileiro(id) && !lib.includes(id)) { lib.push(id); origem[id] = texto; } };
    const c = st.cont?.ano === st.ano ? st.cont : null, tit = [c?.lib.campeao, c?.sul.campeao].filter((x) => x && K.brasileiro(x));
    por(copa?.campeao, "Copa do Brasil");
    por(c?.lib.campeao, "Campeão da Libertadores");
    por(c?.sul.campeao, "Campeão da Sul-Americana");
    const total = 7 + tit.length;
    for (const [i, id] of tabela.entries()) { if (lib.length >= total) break; por(id, `${i + 1}º no Brasileirão`); }
    const sul = [];
    for (const [i, id] of tabela.entries()) if (!lib.includes(id) && sul.length < 6) { sul.push(id); origem[id] = `${i + 1}º no Brasileirão`; }
    lib.sort((x, y) => ordem(tabela, x) - ordem(tabela, y));
    return { lib, sul, origem, comecou: A.participantes.some((id) => A.tabela[id].j > 0), definido: !!A.ligaEncerrada && !!copa?.campeao && !!c?.lib.campeao && !!c?.sul.campeao };
  };
  const ordem = (t, id) => (t.indexOf(id) < 0 ? 99 : t.indexOf(id));

  // ---------- Montagem do ano ----------
  function escolherFora(st, cotas, total, usados, obrigatorio) {
    const out = [];
    if (obrigatorio && FORA[obrigatorio]) out.push(obrigatorio);
    const paises = Object.entries(cotas).flatMap(([p, n]) => Array(n).fill(p));
    // Os melhores de cada país têm mais chance; se faltar vaga, saem os últimos países; se sobrar, a Argentina ganha mais
    while (paises.length < total) paises.unshift("ARG");
    paises.length = total;
    if (out.length) { const i = paises.indexOf(K.pais(out[0])); paises.splice(i < 0 ? paises.length - 1 : i, 1); }
    for (const p of paises) {
      const pool = porPais[p].filter((id) => !out.includes(id) && !usados.includes(id));
      out.push(rng().pesado(pool, (id) => Math.pow(1.35, forca(st, id) - 60)));
    }
    return out;
  }

  function sortearGrupos(st, ids) {
    const l = ids.slice().sort((a, b) => forca(st, b) - forca(st, a)), potes = [0, 1, 2, 3].map((i) => l.slice(i * 8, i * 8 + 8));
    let melhor = null, menos = 99;
    for (let t = 0; t < 150 && menos; t++) {
      const m = potes.map((p) => rng().embaralhar(p.slice())), g = m[0].map((_, i) => m.map((p) => p[i]));
      const rep = g.reduce((s, x) => s + 4 - new Set(x.map(K.pais)).size, 0);
      if (rep < menos) { menos = rep; melhor = g; }
    }
    return melhor.map((g) => ({ ids: g, t: Object.fromEntries(g.map((id) => [id, { p: 0, j: 0, gp: 0, gc: 0 }])) }));
  }

  K.montar = function (st) {
    let v = st.vagasCont?.ano === st.ano ? st.vagasCont : st.ano === 2026 ? D.vagas2026 : null;
    if (!v) { // jogo salvo antes desta novidade, em outro ano
      const l = Object.values(st.clubes).filter((c) => c.divisao === "A").map((c) => c.id).sort((a, b) => forca(st, b) - forca(st, a));
      v = { lib: l.slice(0, 7), sul: l.slice(7, 13) };
    }
    st.cont = sorteio(st, "montar", () => {
      const lib = v.lib.concat(escolherFora(st, D.cotas.lib, 32 - v.lib.length, [], v.campeaoFora));
      const sul = v.sul.concat(escolherFora(st, D.cotas.sul, 32 - v.sul.length, lib));
      const comp = (ids) => ({ grupos: sortearGrupos(st, ids), rodada: 0, fases: [] });
      return { ano: st.ano, lib: comp(lib), sul: comp(sul), mun: { fases: [], conv: null } };
    });
    return st.cont;
  };
  K.de = (st) => (st.cont?.ano === st.ano ? st.cont : K.montar(st));

  // ---------- Andamento ----------
  const TURNO = [[[0, 3], [1, 2]], [[2, 0], [3, 1]], [[0, 1], [2, 3]]]; // o returno inverte o mando
  K.ordemGrupo = (st, g) => g.ids.slice().sort((x, y) => { const a = g.t[x], b = g.t[y]; return b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp || g.ids.indexOf(x) - g.ids.indexOf(y); });

  function rodadaGrupos(st, c) {
    const jogos = TURNO[c.rodada % 3];
    for (const g of c.grupos) for (const [i, j] of jogos) {
      const [x, y] = c.rodada < 3 ? [g.ids[i], g.ids[j]] : [g.ids[j], g.ids[i]], [gx, gy] = partida(st, x, y), a = g.t[x], b = g.t[y];
      a.j++; b.j++; a.gp += gx; a.gc += gy; b.gp += gy; b.gc += gx;
      a.p += gx > gy ? 3 : gx === gy ? 1 : 0; b.p += gy > gx ? 3 : gx === gy ? 1 : 0;
    }
    c.rodada++;
  }

  function cruzar(st, mandantes, outros, evitar) {
    let l = outros.slice();
    for (let t = 0; t < 60; t++) { l = rng().embaralhar(outros.slice()); if (!evitar || mandantes.every((m, i) => !evitar(m, l[i]))) break; }
    return rng().embaralhar(mandantes.map((m, i) => [m, l[i]])).map(([a, b]) => confronto(st, a, b));
  }

  function jogarFase(st, k, i) {
    const cont = st.cont, c = cont[k], nome = K.FASES[k][i][0], ant = c.fases[i - 1];
    let conf;
    const lugar = (comp, n) => comp.grupos.map((g) => K.ordemGrupo(st, g)[n]);
    if (k === "mun") {
      if (i === 0) {
        const um = (p) => rng().pesado(porPais[p], (id) => Math.pow(1.3, forca(st, id) - 60));
        c.conv = { AME: cont.lib.campeao, CNC: um("CNC"), AFR: um("AFR"), ASI: um("ASI"), EUR: BFC.torneios.campeaoEuropeu(st, st.ano) };
        conf = [confronto(st, c.conv.AME, c.conv.CNC, true)];
      } else if (i === 1) conf = [confronto(st, c.conv.ASI, c.conv.AFR, true)];
      else if (i === 2) conf = [confronto(st, c.fases[0].conf[0].v, ant.conf[0].v, true)];
      else conf = [confronto(st, c.conv.EUR, ant.conf[0].v, true)];
    } else if (nome === "Repescagem") conf = cruzar(st, lugar(c, 1), lugar(cont.lib, 2));
    else if (nome === "Oitavas") {
      const mesmoGrupo = (a, b) => c.grupos.some((g) => g.ids.includes(a) && g.ids.includes(b));
      conf = cruzar(st, lugar(c, 0), k === "lib" ? lugar(c, 1) : ant.conf.map((x) => x.v), mesmoGrupo);
    } else {
      const v = ant.conf.map((x) => x.v);
      conf = Array.from({ length: v.length / 2 }, (_, j) => confronto(st, v[2 * j], v[2 * j + 1], nome === "Final"));
    }
    c.fases.push({ nome, conf });
    if (nome === "Final") { c.campeao = conf[0].v; c.vice = conf[0].v === conf[0].a ? conf[0].b : conf[0].a; }
  }

  const placarTexto = (c) => `${c.t[0]} x ${c.t[1]}${c.pen ? ` (${c.pen[0]} x ${c.pen[1]} nos pênaltis)` : ""}`;
  function noticiar(st, k, i) {
    const c = st.cont[k], f = c.fases[i], n = (id) => K.clube(st, id).nomeCurto, h = st.humano, meu = f.conf.find((x) => x.a === h || x.b === h);
    if (f.nome === "Final") return BFC.noticia(st, `${n(c.campeao)} é campeão ${k === "mun" ? "mundial" : `da ${K.NOMES[k]}`}. Final: ${n(f.conf[0].a)} ${placarTexto(f.conf[0])} ${n(f.conf[0].b)}.`);
    if (meu) BFC.noticia(st, `${K.NOMES[k]}, ${f.nome.toLowerCase()}: o ${n(h)} ${meu.v === h ? "avança" : "está fora"}. ${n(meu.a)} ${placarTexto(meu)} ${n(meu.b)}.`);
  }

  // Joga tudo que já passou da data de hoje
  K.avancar = function (st) {
    const c = K.de(st), hoje = st.fimPendente || st.dataIdx >= st.calendario.length ? `${st.ano}-12-31` : st.calendario[st.dataIdx].data;
    const passou = (md) => `${st.ano}-${md}` < hoje, recente = (md) => (new Date(hoje) - new Date(`${st.ano}-${md}`)) / 864e5 < 21;
    const etapas = [];
    for (const k of ["lib", "sul"]) for (let r = c[k].rodada; r < 6; r++) etapas.push([RODADAS[r], k, "g", r]);
    for (const k of ["lib", "sul", "mun"]) for (let i = c[k].fases.length; i < K.FASES[k].length; i++) etapas.push([K.FASES[k][i][1], k, "f", i]);
    etapas.sort((a, b) => a[0].localeCompare(b[0])); // estável: no mesmo dia vale a ordem acima
    for (const [md, k, tipo, i] of etapas) {
      if (!passou(md)) break;
      sorteio(st, `${k}${tipo}${i}`, () => (tipo === "g" ? rodadaGrupos(st, c[k]) : jogarFase(st, k, i)));
      if (tipo === "f" && recente(md)) noticiar(st, k, i);
    }
    BFC.torneios.avancar(st);
    return c;
  };

  const EM = { Repescagem: ["na", "da"], Oitavas: ["nas", "das"], Quartas: ["nas", "das"], Semifinal: ["na", "da"], "Jogo das Américas": ["no", "do"], "Segunda fase": ["na", "da"] };
  // Até onde um clube foi: texto curto, ou null se não jogou
  K.campanha = function (st, k, id) {
    const c = st.cont?.[k];
    if (!c) return null;
    if (c.campeao === id) return "campeão";
    const i = c.fases.findLastIndex((f) => f.conf.some((x) => x.a === id || x.b === id));
    if (i >= 0) {
      const f = c.fases[i], x = f.conf.find((y) => y.a === id || y.b === id);
      return x.v === id ? `passou ${EM[f.nome][1]} ${f.nome === "Jogo das Américas" ? f.nome : f.nome.toLowerCase()}` : f.nome === "Final" ? "vice-campeão" : `caiu ${EM[f.nome][0]} ${f.nome === "Jogo das Américas" ? f.nome : f.nome.toLowerCase()}`;
    }
    const g = c.grupos?.find((y) => y.ids.includes(id));
    return g ? `${K.ordemGrupo(st, g).indexOf(id) + 1}º no grupo` : null;
  };

  // Fim do ano: guarda campeões e define quem joga no ano seguinte. Chamado antes de as competições serem apagadas
  K.aoFimTemporada = function (st, resumo) {
    const c = K.avancar(st), v = K.vagas(st), nome = (id) => K.clube(st, id).nomeCurto;
    for (const k of ["lib", "sul", "mun"]) {
      resumo.campeoes.push({ comp: K.NOMES[k], clube: nome(c[k].campeao) });
      const f = K.campanha(st, k, st.humano);
      if (f) resumo.campanha.push(`${K.NOMES[k]}: ${f}`);
    }
    BFC.torneios.aoFimTemporada(st, resumo);
    (st.contHist = st.contHist || []).unshift({ ano: st.ano, lib: c.lib.campeao, sul: c.sul.campeao, mun: c.mun.campeao });
    st.contHist.length = Math.min(st.contHist.length, 30);
    st.vagasCont = { ano: st.ano + 1, lib: v.lib, sul: v.sul, campeaoFora: K.brasileiro(c.lib.campeao) ? null : c.lib.campeao };
    resumo.continentais = { lib: v.lib.map(nome), sul: v.sul.map(nome) };
  };
})();
