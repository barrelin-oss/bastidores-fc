// Bastidores FC — uso privado, estudo. Não distribuir.
// Ligas do exterior que dá para jogar. Quando você assume um clube de fora, a liga dele entra no motor de partidas:
// clubes em st.clubes, jogadores em st.jogadores, tabela em st.comps. Quando você sai, no fim do ano tudo volta a js/mundo.js.
// No jogo, essas ligas seguem o ano do calendário brasileiro, de janeiro a dezembro.
(function () {
  const BFC = window.BFC, T = BFC.torneios, M = BFC.mundo, F = (BFC.fora = {});

  F.LIGAS = ["ENG1", "ESP1", "ITA1", "GER1", "FRA1", "KSA1", "POR1", "NED1", "ARG1"];
  F.TODAS = F.LIGAS.concat(F.LIGAS.filter(T.temSegunda).map((k) => k.slice(0, 3) + "2")); // a segunda divisão entra porque dá para cair
  const COPAS = { ENG: "Copa da Inglaterra", ESP: "Copa do Rei", ITA: "Copa da Itália", GER: "Copa da Alemanha", FRA: "Copa da França", KSA: "Copa do Rei Saudita", POR: "Taça de Portugal", NED: "Copa da Holanda", ARG: "Copa Argentina" };
  const FASES = ["Oitavas de final", "Quartas de final", "Semifinal", "Final"];
  const FOLHA_REF = 13000; // folha mensal que as receitas da Série A sustentam num clube de reputação comum, em R$ mil
  const MAX_ELENCO = 30, MINIMO = { GOL: 3, DEF: 7, MEI: 6, ATA: 4 };

  const estado = (st) => (st.fora = st.fora || { ligas: [], finais: {}, forcas: {} });
  const segunda = (k) => k.endsWith("2");
  F.segunda = segunda;
  // Propostas de fora chegam em Carreira e Mundial; em Brasileiro Série A só se a pessoa ligar
  F.aberto = (st) => st.exterior ?? st.modo !== "elite";
  F.ligaDe = (st, id) => st.clubes[id]?.codigo || F.TODAS.find((k) => T.participantes(st, k, st.ano).includes(id)) || null;
  // Clubes de fora que você pode vir a dirigir
  F.clubes = (st) => F.TODAS.flatMap((k) => T.participantes(st, k, st.ano)).map((id) => BFC.clubeDe(st, id));
  F.comp = (st, k) => st.comps[`liga-${k}-${st.ano}`] || null;

  // ---------- Tamanho do clube ----------
  // Escala do dinheiro: quantas vezes as contas do clube são maiores que as de um clube da Série A de mesma reputação
  let folhas = null;
  F.escala = function (id) {
    if (!folhas) {
      folhas = {};
      const por = {};
      for (const [, , ci, , nasc, forca, , sal] of window.MUNDO.jogadores) (por[ci] = por[ci] || []).push(M.salario({ forca, idade: 2026 - nasc }, window.MUNDO.ligas[window.MUNDO.clubes[ci][2]][3], sal));
      window.MUNDO.clubes.forEach(([c], i) => { folhas[c] = (por[i] || []).sort((a, b) => b - a).slice(0, 27).reduce((s, x) => s + x, 0); });
    }
    const c = M.clube(id);
    return Math.max(0.15, Math.round(100 * folhas[id] / (FOLHA_REF * BFC.bastidores.pesoReputacao(c))) / 100);
  };

  // ---------- Entrar e sair do motor ----------
  function trazerClubes(st, ids, k) {
    const por = new Map(ids.map((id) => [id, []]));
    for (const j of M.lista(st)) por.get(j.clube)?.push(j);
    for (const id of ids) {
      const m = M.clube(id), r = BFC.rng;
      const c = (st.clubes[id] = {
        ...m, codigo: k, nac: k.slice(0, 3), escala: F.escala(id), jogadores: [], uf: "", estadio: `Estádio do ${m.nomeCurto}`,
        formacao: r.pick(["4-4-2", "4-3-3", "4-3-3", "4-5-1", "3-5-2"]), postura: "equilibrada", suspeita: 0, atos: [], corrupto: false,
      });
      const torcida = BFC.estadio.torcida(c);
      c.est = { nome: c.estadio, capacidade: Math.round(BFC.limitar(torcida * (1 + 0.3 * r.next()), 6000, 78000) / 100) * 100, estrutura: Math.round(BFC.limitar(45 + c.reputacao * 0.45, 40, 92)), preco: null, obra: null, ultimoPublico: null };
      // Os melhores ficam, sem deixar posição descoberta; quem sobra não aparece no jogo
      const l = por.get(id).sort((a, b) => b.forca - a.forca), n = { GOL: 0, DEF: 0, MEI: 0, ATA: 0 }, vao = [];
      for (const j of l) if (n[j.pos] < MINIMO[j.pos]) { n[j.pos]++; vao.push(j); }
      for (const j of l) if (vao.length < MAX_ELENCO && !vao.includes(j) && (j.pos !== "GOL")) vao.push(j);
      M.importar(st, vao);
      c.jogadores = vao.map((j) => j.id);
      for (const pos of BFC.POSICOES) for (let i = n[pos]; i < MINIMO[pos]; i++) c.jogadores.push(BFC.gerarJogador(st, id, pos, m.forca - 7).id);
    }
    BFC.garantirPosicoes(st);
  }

  function devolver(st, ids) {
    const saem = new Set(ids);
    if (!saem.size) return;
    for (const id of ids) {
      M.exportar(st, BFC.elencoDe(st, st.clubes[id]));
      delete st.clubes[id];
    }
    st.bast.investigacoes = st.bast.investigacoes.filter((i) => !saem.has(i.clube));
    if (saem.has(st.bast.caso?.clube)) st.bast.caso = null;
    st.car.propostas = st.car.propostas.filter((p) => p.tipo === "normal" || !saem.has(p.clube));
    for (const j of Object.values(st.jogadores)) if (saem.has(j.preContrato)) j.preContrato = null;
  }

  // ---------- Competições ----------
  const espalhar = (datas, n) => Array.from({ length: n }, (_, i) => datas[Math.floor((i * datas.length) / n)]);

  function montarComp(st, k) {
    const ids = T.participantes(st, k, st.ano), id = `liga-${k}-${st.ano}`, r = BFC.rng;
    if (st.comps[id]) return;
    const turnos = ids.length > 24 ? 1 : 2, comp = novaComp(st, { id, nome: T.nomeLiga(k), tipo: "liga", nivel: 5, fora: k, participantes: ids.slice(), jogosPorClube: turnos * (ids.length - 1) });
    const de = (rotulo) => st.calendario.map((d, i) => (d.rotulo === rotulo ? i : -1)).filter((i) => i >= 0);
    const verao = de("Estaduais"), domingos = de("Brasileiro"), rodadas = BFC.rodizio(ids, turnos), copa = !segunda(k);
    comp.rodadas = rodadas.length;
    // Sem copa, ou com rodadas demais para os domingos, o começo do ano também recebe jogos
    const datas = rodadas.length > domingos.length || !copa ? verao.filter((_, i) => i % 2).concat(domingos) : domingos;
    const dias = espalhar(datas, rodadas.length), forca = Object.fromEntries(ids.map((x) => [x, BFC.forcaClube(st, st.clubes[x])]));
    const gols = (m) => { let g = 0, p = Math.exp(-m), s = p; const u = r.next(); while (u > s && g < 9) { g++; p *= m / g; s += p; } return g; };
    rodadas.forEach((jogos, n) => {
      for (const [a, b] of jogos) {
        const g = st.jogos[novoJogoObj(st, comp, a, b, `${n + 1}ª rodada`, dias[n], { liga: true })];
        if (dias[n] >= st.dataIdx) continue;
        // Você chegou com a liga andando: o que já passou entra só com o placar
        const d = forca[a] - forca[b] + 3;
        g.gc = gols(1.3 * Math.exp(d / 18)); g.gf = gols(1.3 * Math.exp(-d / 18)); g.gols = [];
        BFC.somarNaTabela(comp, g);
      }
    });
    BFC.encerrarLiga(st, comp);
    const livres = verao.filter((i) => i > st.dataIdx || (i === st.dataIdx && !st.calendario[i].preparada));
    if (!copa || livres.length < FASES.length) return;
    const h = st.humano, fortes = ids.slice().sort((a, b) => forca[b] - forca[a]), vao = fortes.slice(0, 16);
    if (ids.includes(h) && !vao.includes(h)) vao[15] = h;
    const c = novaComp(st, { id: `copa-${k}-${st.ano}`, nome: COPAS[k.slice(0, 3)], tipo: "copa", fora: k, participantes: vao, fases: FASES.map((nome) => ({ nome, pernas: 1 })) });
    espalhar(livres, FASES.length).forEach((i, fase) => st.calendario[i].slots.push({ comp: c.id, fase, perna: 1 }));
  }
  // Primeira fase por sorteio; depois a chave segue em ordem. O segundo de cada par joga em casa
  F.confrontos = function (comp, fase) {
    const l = fase === 0 ? BFC.rng.embaralhar(comp.participantes.slice()) : comp.fases[fase - 1].confrontos.map((c) => c.vencedor), pares = [];
    for (let i = 0; i + 1 < l.length; i += 2) pares.push([l[i], l[i + 1]]);
    return pares;
  };

  const congelar = (st, ids) => { // a força do ano nas copas europeias não muda depois do sorteio
    for (const id of ids) estado(st).forcas[`${id}|${st.ano}`] = Math.round(10 * BFC.forcaClube(st, st.clubes[id])) / 10;
    T.limpar();
  };

  // Você vai dirigir um clube desta liga: ela entra no motor no ponto em que o ano está
  F.importar = function (st, k) {
    const f = estado(st);
    if (!k || f.ligas.includes(k)) return;
    const ids = T.participantes(st, k, st.ano);
    trazerClubes(st, ids.filter((id) => !st.clubes[id]), k);
    f.ligas.push(k);
    if (T.hoje(st) < `${st.ano}-08-01`) congelar(st, ids);
    montarComp(st, k);
  };

  // Começo do ano: fica só a liga em que você está, com quem subiu e quem caiu
  F.montarAno = function (st) {
    if (!st.fora?.ligas.length) return;
    T.limpar();
    const f = st.fora, meu = st.clubes[st.humano].exterior && F.TODAS.find((k) => T.participantes(st, k, st.ano).includes(st.humano));
    const ids = meu ? T.participantes(st, meu, st.ano) : [];
    devolver(st, Object.values(st.clubes).filter((c) => c.exterior && !ids.includes(c.id)).map((c) => c.id));
    f.ligas = meu ? [meu] : [];
    for (const x of Object.keys(f.forcas)) if (+x.split("|")[1] < st.ano - 2) delete f.forcas[x];
    if (!meu) return;
    trazerClubes(st, ids.filter((id) => !st.clubes[id]), meu);
    for (const id of ids) st.clubes[id].codigo = meu;
    for (const id of ids) st.clubes[id].liga = T.nomeLiga(meu);
    congelar(st, ids);
    montarComp(st, meu);
  };

  // Fim do ano: guarda a tabela final, que decide acessos, quedas e vagas europeias. Diz o que houve com o seu clube
  F.aoFimTemporada = function (st, resumo) {
    let mudou = null;
    for (const k of st.fora?.ligas || []) {
      const comp = F.comp(st, k);
      if (!comp) continue;
      const ordem = BFC.classificacao(st, comp), nome = (id) => st.clubes[id].nomeCurto, seg = T.temSegunda(k);
      st.fora.finais[`${k}|${st.ano}`] = { ordem, tab: Object.fromEntries(ordem.map((id) => { const l = comp.tabela[id]; return [id, { p: BFC.pontos(l), j: l.j, v: l.v, e: l.e, d: l.d, gp: l.gp, gc: l.gc }]; })) };
      if (seg) {
        const caem = segunda(k) ? [] : ordem.slice(-3), sobem = segunda(k) ? ordem.slice(0, 3) : [];
        (resumo.movFora = resumo.movFora || []).push({ liga: comp.nome, caem: caem.map(nome), sobem: sobem.map(nome) });
        if (caem.includes(st.humano)) mudou = "caiu";
        if (sobem.includes(st.humano)) mudou = "subiu";
      }
      for (const q of ["ucl", "uel"]) {
        const t = T.campanhaEuropa(st, q, st.ano - 1, st.humano);
        if (t && comp.participantes.includes(st.humano)) resumo.campanha.push(`${T.NOMES[q]} ${T.rotuloTemporada("ENG1", st.ano - 1)}: ${t}`);
      }
    }
    T.limpar();
    return mudou;
  };

  // Meta da diretoria pela força dentro da liga: [posição, texto]
  F.objetivo = function (k, r, n) {
    if (segunda(k)) return r <= 8 ? [3, "Acesso: terminar entre os 3 primeiros"] : r <= n - 6 ? [Math.ceil(n / 2), "Terminar na metade de cima"] : [n - 4, "Terminar longe do fim da tabela"];
    const c = T.cota(k, "ucl"), e = T.cota(k, "uel");
    if (r <= 2) return [2, "Brigar pelo título: terminar entre os 2 primeiros"];
    if (c && r <= c + 1) return [Math.max(3, c), c >= 3 ? `Vaga na Champions: terminar entre os ${c} primeiros` : "Terminar entre os 3 primeiros"];
    if (e && r <= c + e + 2) return [c + e + 1, "Brigar por vaga europeia"];
    if (r <= n * 0.6) return [Math.ceil(n * 0.6), `Terminar entre os ${Math.ceil(n * 0.6)} primeiros`];
    return T.temSegunda(k) ? [n - 3, "Escapar do rebaixamento"] : [n - 3, "Não terminar entre os 3 últimos"];
  };
  F.zona = function (k, pos, n) {
    if (segunda(k)) return pos <= 3 ? "sobe" : "";
    const c = T.cota(k, "ucl"), e = T.cota(k, "uel");
    return pos <= c ? "sobe" : pos <= c + e ? "meio" : T.temSegunda(k) && pos > n - 3 ? "cai" : "";
  };
  F.legenda = (k) => (segunda(k) ? "Verde: sobe para a primeira divisão." : [T.cota(k, "ucl") && "Verde: vaga na Champions.", T.cota(k, "uel") && "Azul: vaga na Liga Europa.", T.temSegunda(k) && "Vermelho: rebaixamento."].filter(Boolean).join(" "));

  // Clubes de fora que combinam com a sua fama e pagam mais do que você ganha
  F.interessados = function (st, folga = 12) {
    if (!F.aberto(st)) return [];
    const rep = st.tecnico.reputacao;
    return F.clubes(st).filter((c) => c.id !== st.humano && c.reputacao >= rep - 22 && c.reputacao <= rep + folga && BFC.tecnico.podePagar(st, c));
  };
  // No Mundial, quem está sem clube recebe convites de fora; em Carreira, um
  F.convites = function (st, n) {
    if (!F.aberto(st)) return [];
    const rep = st.tecnico.reputacao;
    return BFC.rng.embaralhar(F.clubes(st).filter((c) => c.id !== st.humano && c.reputacao <= Math.max(38, rep + 3) && c.reputacao >= rep - 25)).slice(0, n).map((c) => c.id);
  };
})();
