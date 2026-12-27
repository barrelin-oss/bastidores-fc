// Bastidores FC — uso privado, estudo. Não distribuir.
// Competições, calendário, rodadas e virada de temporada.
var BFC = window.BFC || (window.BFC = {});

const FORCA_BASE = { A: 75, B: 65, C: 57, D: 50 };
const baseDoClube = (c) => (c.exterior ? c.forca - 3 : FORCA_BASE[c.divisao] || 42);
const FMT = window.FORMATOS;                         // data/brasil/formatos.js
const INICIO_ESTADUAIS = "01-10", INTERVALO_ESTADUAIS = 3; // uma data a cada 3 dias
const COPA_APOS_RODADA = [1, 2, 4, 6, 8, 10, 13, 16, 19, 23, 27, 31, 34]; // 13 datas: fases 1–4 e final em jogo único
const FASES_COPA = FMT.copa;
const TAM_SERIE_D = FMT.serieD.grupos * FMT.serieD.porGrupo;
const LIGAS = [
  { div: "A", base: "serie-a", nome: "Série A", nivel: 1 },
  { div: "B", base: "serie-b", nome: "Série B", nivel: 2 },
  { div: "C", base: "serie-c", nome: "Série C", nivel: 3 },
];

function addDias(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function domingoEmDiante(iso) {
  const d = new Date(iso + "T12:00:00Z");
  return addDias(iso, (7 - d.getUTCDay()) % 7);
}

// Tabela de rodadas pelo método do círculo; turnos = 2 repete com mando invertido.
BFC.rodizio = function (ids, turnos) {
  const t = BFC.rng.embaralhar(ids.slice());
  if (t.length % 2) t.push(null);
  const n = t.length, rodadas = [];
  for (let r = 0; r < n - 1; r++) {
    const jogos = [];
    for (let i = 0; i < n / 2; i++) {
      const a = t[i], b = t[n - 1 - i];
      if (a && b) jogos.push((i === 0 ? r % 2 : i % 2) ? [b, a] : [a, b]);
    }
    rodadas.push(jogos);
    t.splice(1, 0, t.pop());
  }
  if (turnos === 2) rodadas.push(...rodadas.map((js) => js.map(([a, b]) => [b, a])));
  return rodadas;
};

// Agenda uma lista de jogos [casa, fora] em rodadas sem ninguém jogando duas vezes na mesma rodada.
// Tenta ordens aleatórias até usar o mínimo de rodadas (o maior número de jogos de um clube).
function agendarPares(pares) {
  const grau = {};
  for (const [a, b] of pares) { grau[a] = (grau[a] || 0) + 1; grau[b] = (grau[b] || 0) + 1; }
  const minimo = Math.max(...Object.values(grau));
  let melhor = null;
  for (let t = 0; t < 2000 && !(melhor && melhor.length <= minimo); t++) {
    const ordem = BFC.rng.embaralhar(pares.slice()), rodadas = [];
    for (const p of ordem) {
      let r = rodadas.find((x) => !x.ocupados.has(p[0]) && !x.ocupados.has(p[1]));
      if (!r) rodadas.push((r = { jogos: [], ocupados: new Set() }));
      r.jogos.push(p);
      r.ocupados.add(p[0]).add(p[1]);
    }
    if (!melhor || rodadas.length < melhor.length) melhor = rodadas;
  }
  return melhor.map((r) => r.jogos);
}

// Grupos equilibrados pela força: distribui em serpentina
function gruposPorForca(st, ids, n) {
  const ord = ids.slice().sort((a, b) => BFC.forcaClube(st, st.clubes[b]) - BFC.forcaClube(st, st.clubes[a]));
  const grupos = Array.from({ length: n }, () => []);
  ord.forEach((id, i) => { const r = Math.floor(i / n), k = i % n; grupos[r % 2 ? n - 1 - k : k].push(id); });
  return grupos;
}

// Rodadas da primeira fase de um estadual pelo formato
function rodadasEstadual(st, comp) {
  const f = comp.formato;
  if (f.primeira === "returno") return BFC.rodizio(comp.participantes, 2);
  if (f.primeira !== "cruzado") return BFC.rodizio(comp.participantes, 1);
  comp.grupos = gruposPorForca(st, comp.participantes, f.grupos || 2);
  const pares = [], mandos = {};
  comp.grupos.forEach((g, i) => comp.grupos.slice(i + 1).forEach((h) => g.forEach((a) => h.forEach((b) => {
    // Mando para quem jogou menos em casa até aqui
    const casaA = (mandos[a] || 0) <= (mandos[b] || 0);
    const par = casaA ? [a, b] : [b, a];
    mandos[par[0]] = (mandos[par[0]] || 0) + 1;
    pares.push(par);
  }))));
  return agendarPares(pares);
}

BFC.naFase = (nome) => (/^(Oitavas|Quartas)/.test(nome) ? "nas " : "na ") + nome;
BFC.rotuloDivisao = (c) => (c?.exterior ? c.liga : c?.divisao ? `Série ${c.divisao}` : "sem divisão nacional");

// ---------- Novo jogo e temporada ----------

// modo: "elite" (Brasileiro Série A), "carreira" (séries menores, com propostas do mundo todo) ou "mundial" (Série A, com convites de fora)
BFC.novoJogo = function (seed, nomeTecnico, clubeId, modo = "carreira", nivel = "profissional") {
  BFC.rng.semear(seed);
  const st = {
    versao: 8,
    seed,
    modo,
    nivel,
    tecnico: { nome: nomeTecnico || "Técnico" },
    humano: clubeId,
    proxJogador: 1,
    proxJogo: 1,
    clubes: {},
    jogadores: {},
    estaduais: [],
    noticias: [],
    historico: [],
  };
  for (const c of BASE.clubes) {
    const clube = {
      id: c.id, nome: c.nome, nomeCurto: c.nomeCurto, cidade: c.cidade, uf: c.uf, estadio: c.estadio,
      divisao: c.divisaoNacional2026,
      formacao: BFC.rng.pick(["4-4-2", "4-4-2", "4-3-3", "4-5-1", "3-5-2"]),
      postura: "equilibrada",
    };
    st.clubes[c.id] = clube;
    const real = window.ELENCOS_2025?.[c.id];
    if (real) BFC.gerarElencoReal(st, clube, real);
    else BFC.gerarElenco(st, clube, c.forcaBase);
  }
  for (const comp of BASE.competicoes) {
    if (comp.tipo !== "estadual") continue;
    st.estaduais.push({ base: comp.id.replace(/-\d{4}$/, ""), nome: comp.nome, uf: comp.uf, participantes: comp.participantes.slice() });
  }
  // A reputação do técnico combina com o ponto de partida: é ela que define quem faz propostas
  const divisao = st.clubes[clubeId].divisao;
  st.tecnico.reputacao = modo !== "carreira" ? 65 : { B: 50, C: 40 }[divisao] ?? 30;
  BFC.garantirPosicoes(st);
  BFC.bastidores.iniciar(st);
  BFC.pessoas.iniciar(st, 2026);
  BFC.carreira.iniciar(st);
  BFC.estadio.iniciar(st);
  BFC.escola.iniciar(st);
  BFC.pessoas.renovarVitrine(st);
  BFC.iniciarTemporada(st, 2026);
  const h = st.clubes[clubeId];
  BFC.bastidores.prepararHumano(st);
  BFC.carreira.definirObjetivo(st);
  BFC.escalarTitulares(st, h);
  BFC.estadio.registrar(st, h, "Sua chegada ao clube");
  BFC.noticia(st, `${st.tecnico.nome} é apresentado como novo técnico do ${h.nomeCurto}.`);
  BFC.continentais.avancar(st);
  st.rng = BFC.rng.s;
  return st;
};

// Fora do Brasil quem julga é o tribunal da liga
BFC.semSTJD = (t) => t.replace(/\bSTJD\b/g, "tribunal da liga").replace(/no Brasileiro de/g, "na liga de");
BFC.noticia = function (st, texto) {
  const data = st.calendario?.[Math.min(st.dataIdx, st.calendario.length - 1)]?.data, h = st.clubes?.[st.humano];
  if (h?.exterior && texto.includes(h.nomeCurto)) texto = BFC.semSTJD(texto);
  st.noticias.unshift({ data, texto });
  st.noticias.length = Math.min(st.noticias.length, 80);
};

function novaComp(st, dados) {
  const comp = { tabela: {}, fases: [], campeao: null, ...dados };
  for (const id of comp.participantes) comp.tabela[id] = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pp: 0 };
  st.comps[comp.id] = comp;
  return comp;
}

function novoJogoObj(st, comp, casa, fora, rotulo, idx, extra) {
  const id = "g" + st.proxJogo++;
  st.jogos[id] = { id, comp: comp.id, rotulo, casa, fora, gc: null, gf: null, pen: null, data: idx, ...extra };
  st.calendario[idx].jogos.push(id);
  return id;
}

function agendarLiga(st, comp, indices, turnos) {
  const rodadas = BFC.rodizio(comp.participantes, turnos);
  comp.rodadas = rodadas.length;
  rodadas.forEach((jogos, n) => {
    for (const [a, b] of jogos) novoJogoObj(st, comp, a, b, `${n + 1}ª rodada`, indices[n], { liga: true });
  });
}

BFC.iniciarTemporada = function (st, ano) {
  st.ano = ano;
  st.comps = {};
  st.jogos = {};
  st.calendario = [];
  st.dataIdx = 0;
  st.fimPendente = false;
  const nova = (data, rotulo) => st.calendario.push({ data, rotulo, slots: [], jogos: [], preparada: false }) - 1;

  // Janeiro a março: estaduais, cada um no seu formato (data/brasil/formatos.js).
  // A primeira fase usa as primeiras datas; o mata-mata termina na última, com as finais no mesmo dia.
  const planos = st.estaduais.map((e) => {
    const f = FMT.estaduais[e.uf] || { primeira: "turno", classificam: 4, fases: [["Semifinal", 1], ["Final", 1]] };
    const comp = novaComp(st, {
      id: `${e.base}-${ano}`, nome: e.nome, tipo: "estadual", uf: e.uf, participantes: e.participantes.slice(),
      formato: { primeira: f.primeira, grupos: f.grupos }, mata: { classificam: f.classificam, diretos: f.diretos || 0 },
      fases: f.fases.map(([nome, pernas]) => ({ nome, pernas })),
    });
    const rodadas = rodadasEstadual(st, comp);
    return { comp, rodadas, mataDatas: comp.fases.reduce((s, x) => s + x.pernas, 0) };
  });
  const nEst = Math.max(...planos.map((p) => p.rodadas.length + p.mataDatas));
  const est = [];
  for (let i = 0; i < nEst; i++) est.push(nova(addDias(`${ano}-${INICIO_ESTADUAIS}`, i * INTERVALO_ESTADUAIS), "Estaduais"));
  for (const { comp, rodadas, mataDatas } of planos) {
    comp.rodadas = rodadas.length;
    rodadas.forEach((jogos, n) => { for (const [a, b] of jogos) novoJogoObj(st, comp, a, b, `${n + 1}ª rodada`, est[n], { liga: true }); });
    let k = nEst - mataDatas;
    comp.fases.forEach((f, fase) => { for (let perna = 1; perna <= f.pernas; perna++) st.calendario[est[k++]].slots.push({ comp: comp.id, fase, perna }); });
  }

  // Abril a dezembro: Séries A, B e C aos domingos, Copa do Brasil às quartas
  const ligas = LIGAS.map((L) => novaComp(st, {
    id: `${L.base}-${ano}`, nome: `Campeonato Brasileiro ${L.nome}`, tipo: "liga", nivel: L.nivel, div: L.div,
    participantes: Object.values(st.clubes).filter((c) => c.divisao === L.div).map((c) => c.id),
  }));
  ligas[1].fases = [{ nome: "Playoff de acesso", pernas: 2 }];
  ligas[1].vantagemCampanha = true;
  const serieD = criarSerieD(st, ano);
  const copa = novaComp(st, { id: `copa-do-brasil-${ano}`, nome: "Copa do Brasil", tipo: "copa", participantes: [], fases: FASES_COPA.map((f) => ({ nome: f.nome, pernas: f.pernas })) });

  const domingos = [], copaDatas = [];
  let dom = domingoEmDiante(`${ano}-03-22`);
  for (let r = 0; r < 38; r++) {
    domingos.push(nova(dom, "Brasileiro"));
    if (COPA_APOS_RODADA.includes(r)) copaDatas.push(nova(addDias(dom, 3), "Copa do Brasil"));
    dom = addDias(dom, 7);
  }
  for (const liga of ligas) agendarLiga(st, liga, domingos, 2);
  // Série D: grupos aos domingos de abril a junho; mata-mata em ida e volta logo depois
  serieD.grupos.forEach((g, gi) => BFC.rodizio(g, 2).forEach((jogos, n) => {
    for (const [a, b] of jogos) novoJogoObj(st, serieD, a, b, `${n + 1}ª rodada`, domingos[n], { liga: true, grupo: gi });
  }));
  serieD.rodadas = 2 * (FMT.serieD.porGrupo - 1);
  let kd = serieD.rodadas + 1;
  serieD.fases.forEach((f, fase) => { for (let perna = 1; perna <= f.pernas; perna++) st.calendario[domingos[kd++]].slots.push({ comp: serieD.id, fase, perna }); });

  let k = 0;
  FASES_COPA.forEach((f, fase) => {
    for (let perna = 1; perna <= f.pernas; perna++) st.calendario[copaDatas[k++]].slots.push({ comp: copa.id, fase, perna });
  });
  for (let perna = 1; perna <= 2; perna++) {
    st.calendario[nova(dom, "Playoff da Série B")].slots.push({ comp: ligas[1].id, fase: 0, perna });
    dom = addDias(dom, 7);
  }
  BFC.fora?.montarAno(st);
  BFC.prepararData(st, 0);
};

// ---------- Classificação e mata-mata ----------

BFC.pontos = (l) => 3 * l.v + l.e - (l.pp || 0); // pp: pontos perdidos por punição

BFC.classificacao = function (st, comp) {
  return Object.keys(comp.tabela).sort((x, y) => {
    const a = comp.tabela[x], b = comp.tabela[y];
    return BFC.pontos(b) - BFC.pontos(a) || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp ||
      st.clubes[x].nomeCurto.localeCompare(st.clubes[y].nomeCurto);
  });
};

// Série D: os clubes marcados com divisão D, completados até 96 pela força do elenco entre os sem divisão
function criarSerieD(st, ano) {
  const forca = (id) => BFC.forcaClube(st, st.clubes[id]);
  let ids = Object.values(st.clubes).filter((c) => c.divisao === "D").map((c) => c.id).sort((a, b) => forca(b) - forca(a));
  if (ids.length > TAM_SERIE_D) { for (const id of ids.slice(TAM_SERIE_D)) st.clubes[id].divisao = null; ids = ids.slice(0, TAM_SERIE_D); }
  if (ids.length < TAM_SERIE_D) {
    const fora = BFC.brasileiros(st).filter((c) => !c.divisao).map((c) => c.id).sort((a, b) => forca(b) - forca(a));
    for (const id of fora.slice(0, TAM_SERIE_D - ids.length)) { st.clubes[id].divisao = "D"; ids.push(id); }
  }
  // Grupos regionais: ordena por estado na ordem das regiões e corta de 6 em 6
  const ordemUF = (id) => FMT.regioes.indexOf(st.clubes[id].uf);
  ids.sort((a, b) => ordemUF(a) - ordemUF(b) || st.clubes[a].cidade.localeCompare(st.clubes[b].cidade));
  const grupos = [];
  for (let i = 0; i < ids.length; i += FMT.serieD.porGrupo) grupos.push(ids.slice(i, i + FMT.serieD.porGrupo));
  return novaComp(st, {
    id: `serie-d-${ano}`, nome: "Campeonato Brasileiro Série D", tipo: "liga", nivel: 4, div: "D", participantes: ids, grupos,
    fases: FMT.serieD.fases.map(([nome, pernas]) => ({ nome, pernas })),
  });
}

// Classificação final de um estadual: campeão, vice, depois quem caiu em cada fase (pela campanha), depois o resto
BFC.rankingFinal = function (st, comp) {
  const t = BFC.classificacao(st, comp), out = [];
  if (comp.campeao) out.push(comp.campeao, comp.vice);
  for (let k = comp.fases.length - 2; k >= 0; k--) {
    const perd = (comp.fases[k].confrontos || []).map((c) => (c.vencedor === c.a ? c.b : c.a)).filter((id) => id && !out.includes(id));
    out.push(...perd.sort((x, y) => t.indexOf(x) - t.indexOf(y)));
  }
  return out.concat(t.filter((id) => !out.includes(id)));
};

// Vagas por estadual: a classificação final de cada UF, do ano anterior se houver (regra real), senão a deste ano
function rankingsEstaduais(st) {
  if (st.rankEstaduais?.ano === st.ano - 1) return st.rankEstaduais.uf;
  const r = {};
  for (const c of Object.values(st.comps)) if (c.tipo === "estadual") r[c.uf] = BFC.rankingFinal(st, c);
  return r;
}

function vagasCopaUF(uf) {
  const pos = FMT.rankingFederacoes.indexOf(uf) + 1 || 27;
  return FMT.vagasCopaPorFaixa.find(([ate]) => pos <= ate)[1];
}

// Copa do Brasil (126 clubes): Série A na 5ª fase; campeões da C e da D (e dois convidados) na 3ª;
// 102 pelos estaduais, com os 28 mais fracos na 1ª fase e os outros na 2ª.
function entradasCopa(st) {
  const forca = (id) => BFC.forcaClube(st, st.clubes[id]);
  const serieA = Object.values(st.clubes).filter((c) => c.divisao === "A").map((c) => c.id);
  const dentro = new Set(serieA);
  const campeoes = (st.ano === 2026 ? FMT.copaCampeoes2026 : st.campeoesNacionais || []).filter((id) => st.clubes[id] && !dentro.has(id));
  campeoes.forEach((id) => dentro.add(id));
  const ranks = rankingsEstaduais(st), estaduais = [];
  for (const uf of Object.keys(ranks)) {
    let n = vagasCopaUF(uf);
    for (const id of ranks[uf]) { if (n <= 0) break; if (dentro.has(id) || !st.clubes[id]) continue; estaduais.push(id); dentro.add(id); n--; }
  }
  const total = 126 - serieA.length;
  const resto = BFC.brasileiros(st).map((c) => c.id).filter((id) => !dentro.has(id)).sort((a, b) => forca(b) - forca(a));
  while (campeoes.length < 4 && resto.length) { const id = resto.shift(); campeoes.push(id); dentro.add(id); }
  while (campeoes.length + estaduais.length < total && resto.length) { const id = resto.shift(); estaduais.push(id); dentro.add(id); }
  while (campeoes.length + estaduais.length > total) estaduais.splice(estaduais.indexOf(estaduais.slice().sort((a, b) => forca(a) - forca(b))[0]), 1);
  estaduais.sort((a, b) => forca(a) - forca(b));
  const piores = estaduais.slice(0, FMT.copaPiores), demais = estaduais.slice(FMT.copaPiores);
  return { piores, estaduais: demais, campeoes, serieA };
}

// Cada confronto é [a, b]: b é o cabeça de chave, manda o jogo único ou a volta.
function definirConfrontos(st, comp, fase) {
  if (comp.fora) return BFC.fora.confrontos(comp, fase);
  if (comp.tipo === "estadual") {
    // Cruzamento pela campanha: melhor contra pior; os diretos entram na segunda fase do mata-mata
    const t = BFC.classificacao(st, comp), m = comp.mata;
    let vivos = fase === 0 ? t.slice(m.diretos, m.classificam) : comp.fases[fase - 1].confrontos.map((c) => c.vencedor);
    if (fase === 1 && m.diretos) vivos = t.slice(0, m.diretos).concat(vivos);
    vivos.sort((x, y) => t.indexOf(x) - t.indexOf(y));
    const n = vivos.length, pares = [];
    for (let i = 0; i < n / 2; i++) pares.push([vivos[n - 1 - i], vivos[i]]);
    return pares;
  }
  if (comp.tipo === "liga" && comp.div === "D") return confrontosSerieD(st, comp, fase);
  if (comp.tipo === "liga") {
    const t = BFC.classificacao(st, comp);
    return [[t[5], t[2]], [t[4], t[3]]];
  }
  // Copa: nas fases de jogo único o forte enfrenta o fraco na casa do fraco; da 5ª fase em diante, sorteio
  if (fase === 0) {
    comp.entradas = entradasCopa(st);
    const e = comp.entradas;
    comp.participantes = [...e.piores, ...e.estaduais, ...e.campeoes, ...e.serieA];
    for (const id of comp.participantes) comp.tabela[id] = comp.tabela[id] || { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pp: 0 };
  }
  const entram = FASES_COPA[fase].entram ? comp.entradas[FASES_COPA[fase].entram] : [];
  const vencedores = fase === 0 ? [] : comp.fases[fase - 1].confrontos.map((c) => c.vencedor);
  if (fase < 4) {
    const ord = [...vencedores, ...entram].sort((a, b) => BFC.forcaClube(st, st.clubes[b]) - BFC.forcaClube(st, st.clubes[a]));
    const n = ord.length, pares = [];
    for (let i = 0; i < n / 2; i++) pares.push([ord[i], ord[n - 1 - i]]);
    return pares;
  }
  const vivos = BFC.rng.embaralhar([...vencedores, ...entram]);
  const pares = [];
  for (let i = 0; i + 1 < vivos.length; i += 2) pares.push([vivos[i], vivos[i + 1]]);
  return pares;
}

// Desempate da campanha na fase de grupos (pontos, vitórias, saldo, gols)
function melhorCampanha(comp, x, y) {
  const a = comp.tabela[x], b = comp.tabela[y];
  return BFC.pontos(b) - BFC.pontos(a) || b.v - a.v || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp;
}

BFC.classificacaoGrupo = function (st, comp, id) {
  const g = comp.grupos.find((x) => x.includes(id));
  return g ? BFC.classificacao(st, comp).filter((x) => g.includes(x)) : [];
};

// Posição do clube na competição (no grupo, se a competição tiver grupos próprios, como a Série D)
BFC.posicaoNaComp = function (st, comp, id) {
  if (comp.tipo === "copa" || !comp.tabela?.[id]) return null;
  const lista = comp.div === "D" ? BFC.classificacaoGrupo(st, comp, id) : BFC.classificacao(st, comp);
  return lista.indexOf(id) + 1 || null;
};

// Série D: 1º de um grupo contra o 4º do grupo vizinho, 2º contra 3º; depois a chave segue em ordem
function confrontosSerieD(st, comp, fase) {
  if (fase > 0) {
    const w = comp.fases[fase - 1].confrontos.map((c) => c.vencedor), pares = [];
    for (let i = 0; i + 1 < w.length; i += 2) {
      const [x, y] = [w[i], w[i + 1]];
      pares.push(melhorCampanha(comp, x, y) <= 0 ? [y, x] : [x, y]);
    }
    return pares;
  }
  const t = BFC.classificacao(st, comp), pares = [];
  const tab = comp.grupos.map((g) => t.filter((x) => g.includes(x)));
  for (let g = 0; g + 1 < tab.length; g += 2) {
    const A = tab[g], B = tab[g + 1];
    pares.push([B[3], A[0]], [A[2], B[1]], [A[3], B[0]], [B[2], A[1]]);
  }
  return pares;
}

BFC.prepararData = function (st, idx) {
  const data = st.calendario[idx];
  if (!data || data.preparada) return;
  BFC.garantirPosicoes(st); // quem subiu da base ou chegou ganha posição detalhada
  for (const s of data.slots) {
    const comp = st.comps[s.comp], f = comp.fases[s.fase];
    if (s.perna === 1) f.confrontos = definirConfrontos(st, comp, s.fase).map(([a, b]) => ({ a, b, jogos: [], vencedor: null }));
    const rotulo = f.pernas === 2 ? `${f.nome} (${s.perna === 1 ? "ida" : "volta"})` : f.nome;
    for (const c of f.confrontos) {
      const [casa, fora] = f.pernas === 1 || s.perna === 2 ? [c.b, c.a] : [c.a, c.b];
      c.jogos.push(novoJogoObj(st, comp, casa, fora, rotulo, idx, { mata: true }));
    }
  }
  data.preparada = true;
  if (st.arbitros) BFC.bastidores.aoPreparar(st, idx);
};

function resolverFase(st, comp, fase) {
  const f = comp.fases[fase];
  for (const c of f.confrontos) {
    const gols = { [c.a]: 0, [c.b]: 0 };
    for (const id of c.jogos) {
      const g = st.jogos[id];
      gols[g.casa] += g.gc;
      gols[g.fora] += g.gf;
    }
    if (gols[c.a] !== gols[c.b]) c.vencedor = gols[c.a] > gols[c.b] ? c.a : c.b;
    else if (comp.vantagemCampanha) c.vencedor = c.b;
    else {
      const ultimo = st.jogos[c.jogos[c.jogos.length - 1]];
      ultimo.pen = BFC.penaltis();
      c.vencedor = ultimo.pen[0] > ultimo.pen[1] ? ultimo.casa : ultimo.fora;
    }
  }
  if (fase === comp.fases.length - 1 && (comp.tipo !== "liga" || comp.div === "D")) {
    const c = f.confrontos[0];
    comp.campeao = c.vencedor;
    comp.vice = c.vencedor === c.a ? c.b : c.a;
    BFC.noticia(st, `${st.clubes[comp.campeao].nomeCurto} é campeão: ${comp.nome} ${st.ano}.`);
  }
}

// ---------- Rodada ----------

function ladoDe(st, clube) {
  let escalados;
  if (clube.id === st.humano) escalados = BFC.escalacaoHumana(st, clube).escalados;
  if (!escalados) escalados = BFC.escalarAuto(st, clube, clube.formacao);
  const banco = BFC.elencoDe(st, clube).filter(BFC.disponivel);
  return { clube, escalados, banco, postura: clube.postura, bonus: BFC.treino.bonus(st, clube) * BFC.tecnico.bonus(st, clube) };
}

function prepararJogo(st, jogo) {
  const casa = st.clubes[jogo.casa], fora = st.clubes[jogo.fora];
  const extras = Object.assign(BFC.bastidores.antesDoJogo(st, jogo), BFC.carreira.antesDoJogo(st, jogo));
  const ctx = { casa: ladoDe(st, casa), fora: ladoDe(st, fora), ...extras };
  // O nível de dificuldade só pesa nos jogos do humano
  if (casa.id === st.humano || fora.id === st.humano) for (const l of [ctx.casa, ctx.fora]) l.bonus *= l.clube.id === st.humano ? BFC.nivel(st).time : BFC.nivel(st).rival;
  return { ctx, extras };
}

function jogar(st, jogo) {
  const p = prepararJogo(st, jogo);
  aplicarResultado(st, jogo, BFC.simularPartida(p.ctx), p.extras);
}

function aplicarResultado(st, jogo, res, extras) {
  const casa = st.clubes[jogo.casa], fora = st.clubes[jogo.fora];
  jogo.gc = res.gols[0];
  jogo.gf = res.gols[1];
  jogo.posse = res.posse;
  jogo.chutes = res.chutes;
  const humano = jogo.casa === st.humano || jogo.fora === st.humano;
  if (humano) {
    jogo.eventos = res.eventos;
    jogo.dias = res.dias;
    jogo.linha = res.linha; // posse por minuto e finalizações, para o campo ao vivo
    // Para a tela do dia de jogo: titulares de cada lado, cartões e autores dos gols
    jogo.jogaram = res.jogaram;
    jogo.cartoes = res.cartoes;
    jogo.marcadores = res.marcadores;
    BFC.pessoas.multasCartoes(st, res.cartoes);
  }
  jogo.gols = res.marcadores.map((m) => m.j);
  if (BFC.golsDaData) BFC.golsDaData[jogo.id] = res.marcadores.map((m) => ({ min: m.min, lado: m.lado, nome: st.jogadores[m.j].nome })); // só na memória, para a rodada ao vivo

  const J = st.jogadores, novosSuspensos = new Set();
  const saldo = [Math.sign(jogo.gc - jogo.gf), Math.sign(jogo.gf - jogo.gc)];
  res.jogaram.forEach((ids, i) => {
    for (const id of ids) {
      const j = J[id];
      j.jogos++;
      j.forma = Math.max(40, j.forma - (BFC.caracteristicas(j).includes("pulmao") ? 11 : 14));
      j.moral = BFC.limitar(j.moral + [-2, 0.5, 2][saldo[i] + 1], 0, 100);
    }
  });
  for (const m of res.marcadores) J[m.j].gols++;
  for (const c of res.cartoes) {
    const j = J[c.j];
    if (c.tipo === "vermelho") { j.suspenso = 1; j.amarelos = 0; novosSuspensos.add(j.id); }
    else if (++j.amarelos >= 3) { j.suspenso = 1; j.amarelos = 0; novosSuspensos.add(j.id); }
  }
  for (const l of res.lesoes) {
    l.dias = Math.max(1, Math.round(l.dias * BFC.carreira.fatorLesao(st, J[l.j])));
    J[l.j].lesao = Math.max(J[l.j].lesao, l.dias);
    J[l.j].lesoesTotais = (J[l.j].lesoesTotais || 0) + 1;
  }
  // Quem estava suspenso cumpriu a suspensão neste jogo
  for (const clube of [casa, fora]) {
    for (const id of clube.jogadores) {
      if (J[id].suspenso > 0 && !novosSuspensos.has(id)) J[id].suspenso--;
    }
  }
  if (humano) {
    const meus = new Set(st.clubes[st.humano].jogadores);
    for (const l of res.lesoes) if (meus.has(l.j)) BFC.noticia(st, `${J[l.j].nome} se lesionou e ${BFC.textoLesao(l.dias)}.`);
    for (const id of novosSuspensos) if (meus.has(id)) BFC.noticia(st, `${J[id].nome} está suspenso para o próximo jogo.`);
  }

  if (jogo.liga) {
    BFC.somarNaTabela(st.comps[jogo.comp], jogo);
  }
  BFC.bastidores.depoisDoJogo(st, jogo, res, extras);
  BFC.carreira.depoisDoJogo(st, jogo);
}

BFC.somarNaTabela = function (comp, jogo) {
  const a = comp.tabela[jogo.casa], b = comp.tabela[jogo.fora];
  a.j++; b.j++;
  a.gp += jogo.gc; a.gc += jogo.gf;
  b.gp += jogo.gf; b.gc += jogo.gc;
  if (jogo.gc > jogo.gf) { a.v++; b.d++; } else if (jogo.gc < jogo.gf) { b.v++; a.d++; } else { a.e++; b.e++; }
};

// Fecha a tabela quando todos jogaram tudo. Séries B e C não têm campeão aqui
BFC.encerrarLiga = function (st, comp) {
  const jogos = comp.jogosPorClube || (comp.grupos && comp.div === "D" ? 2 * (FMT.serieD.porGrupo - 1) : 2 * (comp.participantes.length - 1));
  if (comp.tipo !== "liga" || comp.ligaEncerrada || !comp.participantes.every((id) => comp.tabela[id].j === jogos)) return;
  comp.ligaEncerrada = true;
  if (comp.div !== "A" && !comp.fora) return;
  [comp.campeao, comp.vice] = BFC.classificacao(st, comp);
  BFC.noticia(st, comp.fora ? `${st.clubes[comp.campeao].nomeCurto} é campeão: ${comp.nome} ${st.ano}.` : `${st.clubes[comp.campeao].nomeCurto} é campeão brasileiro de ${st.ano}!`);
};

// Dias entre a data anterior e esta
BFC.diasAteData = (st, idx) => (idx === 0 ? 7 : Math.max(1, (new Date(st.calendario[idx].data) - new Date(st.calendario[idx - 1].data)) / 864e5));

// Joga todos os jogos da data atual. Retorna o id do jogo do humano, se houver.
// Com { intervalo: true }, o jogo do humano anda minuto a minuto: devolve { intervalo: parcial, id } e
// a data só termina quando BFC.avancarMinuto (ou BFC.continuarData) chega ao fim. Não salve no meio: o jogo salvo continua sendo o de antes da data.
BFC.jogarData = function (st, opcoes = {}) {
  BFC.rng.semear(st.rng);
  const idx = st.dataIdx, data = st.calendario[idx];
  BFC.prepararData(st, idx);
  const dias = BFC.diasAteData(st, idx);
  for (const j of Object.values(st.jogadores)) {
    j.forma = Math.min(100, j.forma + 3 * dias);
    j.moral += (BFC.carreira.alvoMoral(st, j) - j.moral) * 0.1;
    j.lesao = Math.max(0, j.lesao - dias);
    if (j.afastado > 0) j.afastado = Math.max(0, j.afastado - dias);
  }
  BFC.golsDaData = opcoes.intervalo ? {} : null;
  let meu = null;
  for (const id of data.jogos) {
    const g = st.jogos[id];
    const humano = g.casa === st.humano || g.fora === st.humano;
    if (humano) meu = id;
    if (!(humano && opcoes.intervalo)) jogar(st, g);
  }
  if (meu && opcoes.intervalo) {
    const p = prepararJogo(st, st.jogos[meu]);
    const gen = BFC.iniciarPartida(p.ctx);
    const parcial = gen.next().value;
    BFC.intervalo = { idx, meu, gen, extras: p.extras, parcial, rng: BFC.rng.s };
    return { intervalo: parcial, id: meu };
  }
  return fecharData(st, idx, meu);
};

// Joga o próximo minuto do jogo do humano. minhas: mudanças do seu time, válidas já neste minuto.
// O rival reage na volta do intervalo e aos 65. Depois dos acréscimos fecha a data e BFC.intervalo fica vazio.
BFC.avancarMinuto = function (st, minhas) {
  const p = BFC.intervalo;
  if (!p) return null;
  const jogo = st.jogos[p.meu], lado = jogo.casa === st.humano ? 0 : 1, mudancas = minhas ? [{ ...minhas, lado }] : [];
  if (p.parcial.min === 46 || p.parcial.min === 66) mudancas.push(BFC.reacaoRival(st, p.parcial, 1 - lado));
  BFC.rng.s = p.rng; // a tela pode ter usado o gerador entre um minuto e outro
  const x = p.gen.next(mudancas);
  p.rng = BFC.rng.s;
  if (!x.done) return (p.parcial = x.value);
  BFC.intervalo = null;
  aplicarResultado(st, jogo, x.value, p.extras);
  fecharData(st, p.idx, p.meu);
  return null;
};

// Joga de uma vez o que falta da partida e fecha a data
BFC.continuarData = function (st, minhas) {
  const id = BFC.intervalo?.meu ?? null;
  BFC.avancarMinuto(st, minhas);
  while (BFC.intervalo) BFC.avancarMinuto(st);
  return id;
};

function fecharData(st, idx, meu) {
  const data = st.calendario[idx];
  for (const s of data.slots) {
    const comp = st.comps[s.comp];
    if (s.perna === comp.fases[s.fase].pernas) resolverFase(st, comp, s.fase);
  }
  for (const comp of Object.values(st.comps)) BFC.encerrarLiga(st, comp);
  if (meu) {
    const g = st.jogos[meu];
    if (g.pen) g.eventos.push({ min: 90, lado: null, tipo: "penaltis", texto: `Pênaltis: ${st.clubes[g.casa].nomeCurto} ${g.pen[0]} x ${g.pen[1]} ${st.clubes[g.fora].nomeCurto}.` });
  }
  BFC.treino.aoFimDaData(st, idx);
  BFC.escola.aoFimDaData(st, idx);
  BFC.pessoas.aoFimDaData(st, idx);
  BFC.carreira.aoFimDaData(st, idx);
  BFC.bastidores.aoFimDaData(st, idx);
  st.dataIdx++;
  if (st.dataIdx < st.calendario.length) BFC.prepararData(st, st.dataIdx);
  else st.fimPendente = true;
  BFC.continentais.avancar(st);
  st.rng = BFC.rng.s;
  return meu;
}

// O técnico rival também mexe no intervalo: perdendo, se lança; com folga, se fecha;
// tira até dois jogadores (nenhum no amador, três no estrela) em dia ruim ou pendurados com amarelo, se houver reserva melhor da mesma posição.
BFC.reacaoRival = function (st, parcial, lado) {
  const eu = parcial.lados[lado], dif = parcial.gols[lado] - parcial.gols[1 - lado];
  const m = { lado, subs: [] };
  if (dif < 0) m.postura = "ofensiva";
  else if (dif >= 2) m.postura = "defensiva";
  const usados = new Set(), ef = (x, fn = x.fn) => BFC.efetiva(st.jogadores[x.id], fn || x.pos);
  const candidatos = eu.campo.filter((x) => x.dia === "ruim" || x.amarelo).sort((a, b) => ef(a) - ef(b));
  for (const sai of candidatos) {
    if (m.subs.length >= BFC.nivel(st).trocasRival || eu.subs + m.subs.length >= BFC.REGRAS.substituicoes) break;
    const entra = eu.banco.filter((b) => b.pos === sai.pos && b.dia !== "ruim" && !usados.has(b.id)).sort((a, b) => ef(b, sai.fn) - ef(a, sai.fn))[0];
    if (!entra || ef(entra, sai.fn) < ef(sai) * 0.97) continue;
    usados.add(entra.id);
    m.subs.push({ sai: sai.id, entra: entra.id });
  }
  return m;
};

BFC.jogoHumanoNaData = function (st, idx) {
  const data = st.calendario[idx];
  if (!data) return null;
  const id = data.jogos.find((id) => st.jogos[id].casa === st.humano || st.jogos[id].fora === st.humano);
  return id ? st.jogos[id] : null;
};

// ---------- Virada de temporada ----------

// Série D do ano seguinte: 4 rebaixados da C, quem chegou à terceira fase e não subiu (até 28),
// vagas dos estaduais por federação (pela classificação final, passando adiante quem já tem divisão)
// e o que faltar pela força do elenco. Quem fica de fora perde a divisão nacional.
function montarSerieDSeguinte(st, D, mov) {
  const forca = (id) => BFC.forcaClube(st, st.clubes[id]);
  const temSerie = (id) => ["A", "B", "C"].includes(st.clubes[id].divisao);
  const lista = [], dentro = new Set();
  const por = (id) => { if (!id || dentro.has(id) || temSerie(id)) return false; lista.push(id); dentro.add(id); return true; };
  mov.caemC.forEach(por);
  if (D?.fases[1]?.confrontos) {
    const terceira = D.fases[1].confrontos.flatMap((c) => [c.a, c.b]).sort((a, b) => melhorCampanha(D, a, b));
    let n = 0;
    for (const id of terceira) { if (n >= FMT.serieD.continuam) break; if (por(id)) n++; }
  } else {
    Object.values(st.clubes).filter((c) => c.divisao === "D").map((c) => c.id).sort((a, b) => forca(b) - forca(a)).slice(0, FMT.serieD.continuam).forEach(por);
  }
  for (const comp of Object.values(st.comps).filter((c) => c.tipo === "estadual")) {
    let n = FMT.vagasSerieDPorUF[comp.uf] ?? FMT.vagasSerieDPadrao;
    for (const id of BFC.rankingFinal(st, comp)) { if (n <= 0) break; if (por(id)) n--; }
  }
  const resto = BFC.brasileiros(st).map((c) => c.id).filter((id) => !dentro.has(id) && !temSerie(id)).sort((a, b) => forca(b) - forca(a));
  while (lista.length < TAM_SERIE_D && resto.length) por(resto.shift());
  for (const c of BFC.brasileiros(st)) if (!temSerie(c.id)) c.divisao = dentro.has(c.id) ? "D" : null;
}

// Variação anual de Força por idade, sorteada entre mínimo e máximo; editável no Laboratório
const EVOLUCAO = {
  ate21: { min: 1, max: 4 },
  ate26: { min: -1, max: 3 },
  ate30: { min: -2, max: 1 },
  ate33: { min: -4, max: 0 },
  mais34: { min: -6, max: -1 },
};

function evoluirJogador(j, st) {
  const r = BFC.rng;
  // Histórico de quem é seu: o que ele fez no ano que acabou
  if (st && j.clube === st.humano) (j.hist = j.hist || []).push([st.ano, st.clubes[j.clube].nomeCurto, j.jogos, j.gols, j.forca]);
  j.idade++;
  const f = EVOLUCAO[j.idade <= 21 ? "ate21" : j.idade <= 26 ? "ate26" : j.idade <= 30 ? "ate30" : j.idade <= 33 ? "ate33" : "mais34"];
  const faixa = [Math.round(f.min), Math.round(Math.max(f.min, f.max))];
  j.forca = BFC.limitar(j.forca + r.int(faixa[0], faixa[1]), 20, 95);
  if (st && j.clube === st.humano) BFC.evolucaoDoNivel(st, j);
  // Férias de dois meses abatem lesões e afastamentos longos
  Object.assign(j, { forma: 95, moral: 60, lesao: Math.max(0, j.lesao - 60), afastado: Math.max(0, (j.afastado || 0) - 60), suspenso: 0, amarelos: 0, jogos: 0, gols: 0 });
}

// Aposentadoria pela idade já feita no ano; quem ainda joga em alto nível segue mais tempo
const APOSENTA = { 35: 0.15, 36: 0.25, 37: 0.45, 38: 0.6, 39: 0.8 };
const chanceAposentar = (j) => (j.idade >= 40 ? 1 : (APOSENTA[j.idade] || 0) * (j.forca >= 75 ? 0.5 : 1));

BFC.fimTemporada = function (st) {
  BFC.rng.semear(st.rng);
  const ano = st.ano, nomeC = (id) => st.clubes[id].nomeCurto;
  const [A, B, C] = LIGAS.map((L) => st.comps[`${L.base}-${ano}`]);
  const tA = BFC.classificacao(st, A), tB = BFC.classificacao(st, B), tC = BFC.classificacao(st, C);
  const viaPlayoff = B.fases[0].confrontos.map((c) => c.vencedor);
  const D = st.comps[`serie-d-${ano}`];
  let sobemD = [];
  if (D?.fases.at(-2)?.confrontos) {
    // Acesso: os 4 semifinalistas
    sobemD = D.fases.at(-2).confrontos.flatMap((c) => [c.a, c.b]);
  } else {
    // Save de versão antiga, sem Série D simulada: sorteio pela força
    const forcaD = (id) => Math.pow(BFC.forcaClube(st, st.clubes[id]), 3);
    const poolD = Object.values(st.clubes).filter((c) => c.divisao === "D").map((c) => c.id);
    while (sobemD.length < 4 && poolD.length) {
      const id = BFC.rng.pesado(poolD, forcaD);
      sobemD.push(id);
      poolD.splice(poolD.indexOf(id), 1);
    }
  }
  const mov = {
    caemA: tA.slice(-4), sobemB: [tB[0], tB[1], ...viaPlayoff], caemB: tB.slice(-4),
    sobemC: tC.slice(0, 4), caemC: tC.slice(-4), sobemD,
  };
  const resumo = {
    ano,
    campeoes: Object.values(st.comps).filter((c) => c.campeao).map((c) => ({ comp: c.nome, clube: nomeC(c.campeao) })),
    mov: Object.fromEntries(Object.entries(mov).map(([k, ids]) => [k, ids.map(nomeC)])),
  };

  // Campanha do humano
  const h = st.humano, campanha = [];
  for (const comp of Object.values(st.comps)) {
    if (!comp.participantes.includes(h)) continue;
    if (comp.campeao === h) { campanha.push(`${comp.nome}: campeão`); continue; }
    const caiu = comp.fases.findIndex((f) => f.confrontos?.some((c) => (c.a === h || c.b === h) && c.vencedor !== h));
    if (comp.tipo !== "copa" && (caiu < 0 || comp.div !== "D")) {
      campanha.push(`${comp.nome}: ${BFC.posicaoNaComp(st, comp, h)}º lugar${comp.grupos && comp.div === "D" ? " no grupo" : ""}${caiu >= 0 ? `, eliminado ${BFC.naFase(comp.fases[caiu].nome)}` : ""}`);
      continue;
    }
    campanha.push(`${comp.nome}: ${caiu >= 0 ? "eliminado " + BFC.naFase(comp.fases[caiu].nome) : "não disputou"}`);
  }
  resumo.campanha = campanha;
  BFC.continentais.aoFimTemporada(st, resumo);
  const la = BFC.fora.aoFimTemporada(st, resumo); // "subiu" ou "caiu", se você dirige um clube de fora
  // Começando na elite, cair da primeira divisão custa o cargo (antes do objetivo, para valer este motivo)
  if (st.modo !== "carreira" && (mov.caemA.includes(h) || la === "caiu")) BFC.carreira.demitir(st, "rebaixamento");
  const movMeu = la === "subiu" ? { ...mov, sobemB: mov.sobemB.concat(h) } : mov;
  resumo.objetivo = BFC.carreira.aoFimTemporada(st);
  resumo.premios = BFC.tecnico.aoFimTemporada(st, movMeu, !!resumo.objetivo?.includes(": cumprido"));
  st.historico.push({ ano, clube: nomeC(h), campanha });

  const muda = (ids, div) => ids.forEach((id) => { st.clubes[id].divisao = div; });
  BFC.bastidores.aoFimTemporada(st, movMeu, resumo);
  resumo.mov = Object.fromEntries(Object.entries(mov).map(([k, ids]) => [k, ids.map(nomeC)]));
  muda(mov.caemA, "B"); muda(mov.sobemB, "A");
  muda(mov.caemB, "C"); muda(mov.sobemC, "B");
  muda(mov.caemC, "D"); muda(mov.sobemD, "C");
  montarSerieDSeguinte(st, D, mov);
  // Vagas do ano seguinte: classificação final de cada estadual e campeões nacionais (Copa do Brasil, 3ª fase)
  st.rankEstaduais = { ano, uf: Object.fromEntries(Object.values(st.comps).filter((c) => c.tipo === "estadual").map((c) => [c.uf, BFC.rankingFinal(st, c)])) };
  st.campeoesNacionais = [tC[0], D?.campeao].filter(Boolean);

  const meritos = {
    subiu: la === "subiu" || [...mov.sobemB, ...mov.sobemC, ...mov.sobemD].includes(h), cumpriu: !!resumo.objetivo?.includes(": cumprido"),
    titulos: { nacionais: 0, estaduais: 0 },
  };
  for (const c of Object.values(st.comps)) if (c.campeao === h) meritos.titulos[c.tipo === "estadual" ? "estaduais" : "nacionais"]++;

  // Mercado simplificado: quem sobe troca os 3 piores do elenco por reforços do nível novo
  for (const id of [...mov.sobemB, ...mov.sobemC, ...mov.sobemD]) {
    if (id === h) continue; // o seu elenco só muda por você
    const clube = st.clubes[id];
    const piores = BFC.elencoDe(st, clube).sort((a, b) => a.forca - b.forca).slice(0, 3);
    for (const j of piores) {
      clube.jogadores.splice(clube.jogadores.indexOf(j.id), 1);
      delete st.jogadores[j.id];
      clube.jogadores.push(BFC.gerarJogador(st, id, j.pos, FORCA_BASE[clube.divisao]).id);
    }
  }

  resumo.saidas = BFC.pessoas.aoFimTemporada(st);
  BFC.escola.aoFimTemporada(st);

  // Envelhecimento, aposentadoria e reposição pela base
  Object.assign(resumo, { aposentados: [], elenco: [] });
  for (const clube of Object.values(st.clubes)) {
    const base = baseDoClube(clube);
    for (const j of BFC.elencoDe(st, clube)) {
      const antes = j.forca, meu = clube.id === h;
      evoluirJogador(j, st);
      if (BFC.rng.chance(chanceAposentar(j))) {
        clube.jogadores.splice(clube.jogadores.indexOf(j.id), 1);
        delete st.jogadores[j.id];
        const novo = BFC.gerarJogador(st, clube.id, j.pos, base - 8, BFC.rng.int(17, 19));
        clube.jogadores.push(novo.id);
        if (meu) resumo.aposentados.push(`${j.nome}, ${j.idade} anos (sobe ${novo.nome}, da base)`);
      } else if (meu) resumo.elenco.push([j.id, antes, j.forca]);
    }
  }

  st.resumoTemporada = resumo;
  BFC.iniciarTemporada(st, ano + 1);
  BFC.bastidores.aoIniciarTemporada(st);
  BFC.pessoas.aoIniciarTemporada(st);
  BFC.carreira.aoIniciarTemporada(st);
  const hc = st.clubes[h];
  // Os titulares que ficaram seguem no time; só as vagas de quem saiu são preenchidas
  hc.vagasDe = null;
  BFC.alinharTitulares(st, hc);
  resumo.ofertas = BFC.carreira.ofertasDaVirada(st, meritos).map((p) => p.id);
  BFC.noticia(st, hc.exterior ? `Começa a temporada ${ano + 1}. O ${hc.nomeCurto} disputa a ${hc.liga}.` : hc.divisao ? `Começa a temporada ${ano + 1}. O ${hc.nomeCurto} disputa a Série ${hc.divisao}.` : `Começa a temporada ${ano + 1}. O ${hc.nomeCurto} está sem divisão nacional: o caminho de volta é o estadual.`);
  BFC.continentais.avancar(st); // sorteia os grupos do ano novo
  st.rng = BFC.rng.s;
  return resumo;
};
