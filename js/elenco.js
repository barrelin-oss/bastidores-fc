// Bastidores FC — uso privado, estudo. Não distribuir.
// Geração de elencos, força efetiva e escalação.
var BFC = window.BFC || (window.BFC = {});

BFC.POSICOES = ["GOL", "DEF", "MEI", "ATA"];

BFC.FORMACOES = {
  "4-4-2": { DEF: 4, MEI: 4, ATA: 2 },
  "4-3-3": { DEF: 4, MEI: 3, ATA: 3 },
  "4-5-1": { DEF: 4, MEI: 5, ATA: 1 },
  "3-5-2": { DEF: 3, MEI: 5, ATA: 2 },
  "3-4-3": { DEF: 3, MEI: 4, ATA: 3 },
  "5-3-2": { DEF: 5, MEI: 3, ATA: 2 },
  "5-4-1": { DEF: 5, MEI: 4, ATA: 1 },
};

// Quantos jogadores de cada posição um elenco gerado tem (23 no total).
const COMPOSICAO = { GOL: 3, DEF: 8, MEI: 7, ATA: 5 };

BFC.gerarJogador = function (st, clubeId, pos, base, idade) {
  const r = BFC.rng, lim = BFC.limitar;
  const id = "j" + st.proxJogador++;
  const la = st.clubes[clubeId]?.exterior ? st.clubes[clubeId] : null; // clube de fora revela gente do país dele
  const j = {
    id,
    nome: la ? BFC.mundo.nomeNovo(la.nac, `${st.seed}${id}`) : BFC.gerarNome(),
    pos,
    idade: idade ?? lim(Math.round(r.normal(25, 4.5)), 17, 36),
    forca: Math.round(lim(r.normal(base, 6), 25, 95)),
    forma: 95,
    moral: Math.round(lim(r.normal(60, 10), 30, 90)),
    disciplina: Math.round(lim(r.normal(65, 15), 10, 99)),
    propLesao: +lim(r.normal(1, 0.3), 0.4, 2).toFixed(2), // oculta
    lesao: 0,
    suspenso: 0,
    amarelos: 0,
    jogos: 0,
    gols: 0,
    clube: clubeId,
  };
  if (la) Object.assign(j, { nac: la.nac, ext: true });
  st.jogadores[id] = j;
  if (BFC.pessoas) BFC.pessoas.aoGerar(st, j);
  return j;
};

BFC.gerarElenco = function (st, clube, base) {
  clube.jogadores = [];
  for (const pos of BFC.POSICOES) {
    for (let k = 0; k < COMPOSICAO[pos]; k++) {
      clube.jogadores.push(BFC.gerarJogador(st, clube.id, pos, base).id);
    }
  }
  // Clubes grandes têm um ou dois destaques acima da média
  const destaques = clube.divisao === "A" ? 2 : clube.divisao === "B" ? 1 : 0;
  for (let k = 0; k < destaques; k++) {
    const j = st.jogadores[BFC.rng.pick(clube.jogadores)];
    j.forca = Math.min(95, j.forca + BFC.rng.int(6, 12));
  }
};

// Elenco real (Série A no fim de 2025): nome, posição, idade e Força vêm de data/brasil/elencos-2025.js.
// Completa com garotos fictícios se faltar gente em alguma posição.
BFC.gerarElencoReal = function (st, clube, lista) {
  clube.jogadores = [];
  for (const r of lista) {
    const j = BFC.gerarJogador(st, clube.id, r.pos, r.forca, r.idade);
    Object.assign(j, { nome: r.nome, forca: r.forca, real: true });
    clube.jogadores.push(j.id);
  }
  for (const pos of BFC.POSICOES) {
    let n = lista.filter((r) => r.pos === pos).length;
    while (n++ < COMPOSICAO[pos]) clube.jogadores.push(BFC.gerarJogador(st, clube.id, pos, 60, BFC.rng.int(17, 19)).id);
  }
};

BFC.disponivel = (j) => j.lesao === 0 && j.suspenso === 0 && !(j.afastado > 0);

// Rendimento fora da posição: BFC.fatorPos, em js/posicoes.js. Onde se lê posição, vale o setor (DEF) ou a detalhada (LD).
BFC.naVaga = (j, pos) => Math.round(j.forca * BFC.fatorPos(j, pos));

// Força em campo: Força × fator posição × moral (±15%) × forma. Jogador aliciado por apostadores rende 15% menos.
BFC.efetiva = function (j, posSlot) {
  return j.forca * BFC.fatorPos(j, posSlot) * (0.85 + (j.moral / 100) * 0.3) * (j.forma / 100) * (j.aliciado ? 0.85 : 1);
};

// Força com que o jogador entra em campo na próxima data: soma o descanso até lá, como BFC.jogarData faz
BFC.efetivaNoJogo = function (st, j, pos) {
  if (!st.calendario?.[st.dataIdx]) return BFC.efetiva(j, pos);
  return BFC.efetiva({ ...j, forma: Math.min(100, j.forma + 3 * BFC.diasAteData(st, st.dataIdx)), moral: j.moral + (BFC.carreira.alvoMoral(st, j) - j.moral) * 0.1 }, pos);
};

BFC.elencoDe = (st, clube) => clube.jogadores.map((id) => st.jogadores[id]);

// Escolhe os 11 de maior força efetiva para a formação; falta de posição é coberta por improviso (70%).
BFC.escalarAuto = function (st, clube, formacao) {
  const vagas = BFC.vagas(formacao), funcoes = BFC.funcoes(null, formacao || "4-4-2");
  const livres = BFC.elencoDe(st, clube).filter(BFC.disponivel);
  const escalados = [];
  for (const [i, fn] of funcoes.entries()) {
    let melhor = null, valor = -1;
    for (const j of livres) {
      const v = BFC.efetiva(j, fn);
      if (v > valor) { melhor = j; valor = v; }
    }
    if (!melhor) break;
    livres.splice(livres.indexOf(melhor), 1);
    escalados.push({ j: melhor, pos: vagas[i], fn });
  }
  // Os mesmos onze, cada um onde rende mais; depois, quem ficou de fora entra se render mais que o titular da vaga
  BFC.encaixar(escalados.map((e) => e.j), escalados.map((e) => e.fn)).forEach((j, i) => { if (j) escalados[i].j = j; });
  for (const e of escalados) {
    let v = BFC.efetiva(e.j, e.fn);
    for (const [k, j] of livres.entries()) { const x = BFC.podeNaVaga(j, e.fn) ? BFC.efetiva(j, e.fn) : 0; if (x > v) { livres[k] = e.j; e.j = j; v = x; } }
  }
  return escalados;
};

BFC.formacaoDe = function (escalados) {
  const n = { DEF: 0, MEI: 0, ATA: 0 };
  for (const e of escalados) if (e.pos !== "GOL") n[e.pos]++;
  return `${n.DEF}-${n.MEI}-${n.ATA}`;
};

// ---------- Escalação do humano por vagas ----------
// clube.titulares tem 11 posições, na ordem das vagas da formação; null é vaga aberta.
// clube.vagasDe guarda a formação a que a lista corresponde.

BFC.vagas = (formacao) => ["GOL", ...["DEF", "MEI", "ATA"].flatMap((p) => Array(BFC.FORMACOES[formacao || "4-4-2"][p]).fill(p))];

// Lugar no campo: cada vaga pode sair da posição padrão até este limite, em % do campo (x = avanço, y = lado).
// clube.lugares[formação][vaga] = [avanço, lado]; o lugar é da vaga, então fica quando o jogador troca.
BFC.PERIMETRO = { x: 10, y: 12 };
BFC.lugarDe = (clube, i, formacao = clube.formacao) => clube.lugares?.[formacao]?.[i] || null;
BFC.definirLugar = function (clube, i, lg) {
  const f = ((clube.lugares = clube.lugares || {})[clube.formacao] = clube.lugares[clube.formacao] || {});
  if (lg && (lg[0] || lg[1])) f[i] = lg; else delete f[i];
};

BFC.podeNaVaga = (j, pos) => (j.pos === "GOL") === (pos === "GOL");

// Distribui jogadores pelas vagas de modo que a soma da força em campo seja a maior possível (método húngaro).
// Devolve um jogador, ou null, para cada vaga.
BFC.encaixar = function (jogadores, vagas, valor = BFC.efetiva) {
  const n = Math.max(jogadores.length, vagas.length), PROIBIDO = 1e5;
  const custo = (i, k) => (i >= vagas.length || k >= jogadores.length ? 0 : BFC.podeNaVaga(jogadores[k], vagas[i]) ? -valor(jogadores[k], vagas[i]) : PROIBIDO);
  const u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), par = Array(n + 1).fill(0), veio = Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    par[0] = i;
    const min = Array(n + 1).fill(Infinity), usado = Array(n + 1).fill(false);
    let c0 = 0;
    do {
      usado[c0] = true;
      let delta = Infinity, c1 = 0;
      for (let c = 1; c <= n; c++) {
        if (usado[c]) continue;
        const x = custo(par[c0] - 1, c - 1) - u[par[c0]] - v[c];
        if (x < min[c]) { min[c] = x; veio[c] = c0; }
        if (min[c] < delta) { delta = min[c]; c1 = c; }
      }
      for (let c = 0; c <= n; c++) if (usado[c]) { u[par[c]] += delta; v[c] -= delta; } else min[c] -= delta;
      c0 = c1;
    } while (par[c0]);
    do { const c1 = veio[c0]; par[c0] = par[c1]; c0 = c1; } while (c0);
  }
  const out = Array(vagas.length).fill(null);
  for (let c = 1; c <= jogadores.length; c++) if (par[c] <= vagas.length && BFC.podeNaVaga(jogadores[c - 1], vagas[par[c] - 1])) out[par[c] - 1] = jogadores[c - 1];
  return out;
};

// Os melhores disponíveis para a formação atual, contando posição, cansaço e moral
BFC.escalarTitulares = function (st, clube) {
  clube.titulares = BFC.encaixar(BFC.elencoDe(st, clube).filter(BFC.disponivel), BFC.funcoes(clube), (j, pos) => BFC.efetivaNoJogo(st, j, pos)).map((j) => j?.id || null);
  clube.vagasDe = clube.formacao;
  return clube.titulares;
};

// Encaixa os titulares na formação atual. Quem já joga fica, se houver vaga na posição dele;
// as vagas que sobram vão para reservas da posição e, na falta, para quem sobrou.
BFC.alinharTitulares = function (st, clube) {
  const meus = new Set(clube.jogadores), vagas = BFC.vagas(clube.formacao), fns = BFC.funcoes(clube);
  let tit = clube.titulares || [];
  if (clube.vagasDe === clube.formacao && tit.length === 11) {
    if (tit.some((id) => id && !meus.has(id))) clube.titulares = tit.map((id) => (meus.has(id) ? id : null));
    return clube.titulares;
  }
  tit = [...new Set(tit)].filter((id) => meus.has(id)).map((id) => st.jogadores[id]);
  const novo = Array(11).fill(null), usados = new Set();
  const por = (i, j) => { if (j) { novo[i] = j.id; usados.add(j.id); } };
  const melhor = (lista, i) => lista.filter((j) => !usados.has(j.id) && BFC.podeNaVaga(j, vagas[i])).sort((a, b) => BFC.efetiva(b, fns[i]) - BFC.efetiva(a, fns[i]))[0];
  const banco = BFC.elencoDe(st, clube).filter((j) => BFC.disponivel(j) && !tit.includes(j));
  const natural = (i) => (j) => j.pos === vagas[i] || j.pos2 === vagas[i];
  vagas.forEach((p, i) => por(i, melhor(tit.filter((j) => j.pos === p), i)));
  if (tit.length) vagas.forEach((p, i) => { if (!novo[i]) por(i, melhor(banco.filter(natural(i)), i)); });
  vagas.forEach((p, i) => { if (!novo[i]) por(i, melhor(tit, i) || melhor(banco, i)); });
  // Os mesmos onze, cada um na vaga em que rende mais
  if (novo.every(Boolean)) BFC.encaixar(novo.map((id) => st.jogadores[id]), fns).forEach((j, i) => { if (j) novo[i] = j.id; });
  clube.titulares = novo;
  clube.vagasDe = clube.formacao;
  return novo;
};

// Cada titular joga na vaga em que foi posto. Retorna erro em texto se a escalação for inválida.
BFC.escalacaoHumana = function (st, clube) {
  const vagas = BFC.vagas(clube.formacao), fns = BFC.funcoes(clube), titulares = BFC.alinharTitulares(st, clube).map((id) => (id ? st.jogadores[id] : null));
  const fora = titulares.filter((j) => j && !BFC.disponivel(j));
  if (fora.length) return { erro: `${fora.map((j) => j.nome).join(", ")} não pode jogar (lesão, suspensão ou afastamento).` };
  const faltam = titulares.filter((j) => !j).length;
  if (faltam) return { erro: faltam === 1 ? "Falta escalar 1 jogador." : `Falta escalar ${faltam} jogadores.` };
  return { escalados: titulares.map((j, i) => ({ j, pos: vagas[i], fn: fns[i], lg: BFC.lugarDe(clube, i) })) };
};

// Média das 16 maiores forças do elenco: referência de nível do clube.
BFC.forcaClube = function (st, clube) {
  if (clube.exterior && !st.clubes[clube.id]) return BFC.torneios.forca(st, clube.id, st.ano); // clube que está fora do motor
  const f = BFC.elencoDe(st, clube).map((j) => j.forca).sort((a, b) => b - a).slice(0, 16);
  return f.reduce((s, x) => s + x, 0) / Math.max(1, f.length);
};
