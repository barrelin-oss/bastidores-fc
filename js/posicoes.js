// Bastidores FC — uso privado, estudo. Não distribuir.
// Posição detalhada, pé bom, características e batedores.
// j.pos continua sendo o setor (GOL, DEF, MEI, ATA), que move o motor da partida. j.fn é a posição detalhada,
// j.alt as outras posições em que ele rende (texto separado por espaço) e j.pe o pé, quando conhecido ou treinado ("E4").
// O que não está gravado sai de uma conta fixa do próprio jogador, sem sorteio: o mesmo jogador é sempre igual.
(function () {
  const BFC = window.BFC;

  // [setor, nome, lado, peso para finalizar]
  const FN = {
    GOL: ["GOL", "Goleiro", 0, 0],
    ZAG: ["DEF", "Zagueiro", 0, 0.35], LD: ["DEF", "Lateral-direito", 1, 0.4], LE: ["DEF", "Lateral-esquerdo", -1, 0.4],
    VOL: ["MEI", "Volante", 0, 0.9], MC: ["MEI", "Meia central", 0, 1.3], MD: ["MEI", "Meia pela direita", 1, 1.5], ME: ["MEI", "Meia pela esquerda", -1, 1.5], MA: ["MEI", "Meia-atacante", 0, 2],
    PD: ["ATA", "Ponta-direita", 1, 2.7], PE: ["ATA", "Ponta-esquerda", -1, 2.7], SA: ["ATA", "Segundo atacante", 0, 2.9], CA: ["ATA", "Centroavante", 0, 3.4],
  };
  BFC.FUNCOES = Object.fromEntries(Object.entries(FN).map(([k, [setor, nome, lado, chute]], ordem) => [k, { setor, nome, lado, chute, ordem }]));
  BFC.setorDe = (x) => FN[x]?.[0] || x;
  BFC.nomeFuncao = (x) => FN[x]?.[1] || x;

  // Quanto rende fora da posição (vale nos dois sentidos). O que não está aqui rende 70%.
  const PERTO = {
    "LD LE": 0.88, "LD ZAG": 0.88, "LE ZAG": 0.88, "LD MD": 0.93, "LE ME": 0.93, "LD PD": 0.86, "LE PE": 0.86, "LD VOL": 0.84, "LE VOL": 0.84, "LD ME": 0.84, "LE MD": 0.84,
    "ZAG VOL": 0.9, "ZAG MC": 0.8, "VOL MC": 0.96, "VOL MA": 0.86, "VOL MD": 0.84, "VOL ME": 0.84,
    "MC MA": 0.95, "MC MD": 0.91, "MC ME": 0.91, "MC SA": 0.82, "MD ME": 0.94, "MD MA": 0.93, "ME MA": 0.93, "MD PD": 0.96, "ME PE": 0.96, "MD PE": 0.9, "ME PD": 0.9,
    "MA SA": 0.95, "MA PD": 0.91, "MA PE": 0.91, "MA CA": 0.84, "MD SA": 0.86, "ME SA": 0.86,
    "PD PE": 0.95, "PD SA": 0.93, "PE SA": 0.93, "PD CA": 0.88, "PE CA": 0.88, "SA CA": 0.96,
  };
  const GRAU = {};
  for (const a of Object.keys(FN)) { GRAU[a] = {}; for (const b of Object.keys(FN)) GRAU[a][b] = a === b ? 1 : PERTO[`${a} ${b}`] || PERTO[`${b} ${a}`] || 0.7; }
  const APRENDIDA = 0.98;

  // ---------- Perfil ----------

  const conta = (j, x) => (BFC.hashTexto(`${j.id}|${j.nome}|${x}`) >>> 0) % 1000 / 1000;
  const sorteada = (j, x, pesos) => { let r = conta(j, x) * Object.values(pesos).reduce((a, b) => a + b, 0); for (const [k, p] of Object.entries(pesos)) if ((r -= p) < 0) return k; return Object.keys(pesos)[0]; };
  const POR_SETOR = { GOL: { GOL: 1 }, DEF: { ZAG: 4, LD: 2, LE: 2 }, MEI: { VOL: 2.4, MC: 2.2, MA: 1.8, MD: 0.8, ME: 0.8 }, ATA: { CA: 2.2, PD: 1.3, PE: 1.3, SA: 0.8 } };
  BFC.fn = (j) => (j.fn && FN[j.fn] ? j.fn : sorteada(j, "fn", POR_SETOR[j.pos] || POR_SETOR.MEI));
  BFC.alternativas = (j) => (j.alt ? j.alt.split(" ").filter((x) => FN[x]) : []);

  // Pé: letra (D, E ou A de ambidestro) e qualidade do pé fraco, de 1 a 5
  const CANHOTO = { GOL: 0.08, ZAG: 0.27, LD: 0.03, LE: 0.92, VOL: 0.18, MC: 0.22, MD: 0.18, ME: 0.62, MA: 0.28, PD: 0.45, PE: 0.15, SA: 0.25, CA: 0.2 };
  BFC.pe = function (j) {
    const f = BFC.fn(j), lado = j.pe?.[0] || (conta(j, "pe") < CANHOTO[f] ? "E" : "D"), x = conta(j, "fraco");
    const fraco = +j.pe?.[1] || (lado === "A" ? 5 : x < 0.12 ? 1 : x < 0.47 ? 2 : x < 0.82 ? 3 : 4);
    return { lado: fraco >= 5 ? "A" : lado, fraco, nome: fraco >= 5 || lado === "A" ? "Ambidestro" : lado === "E" ? "Canhoto" : "Destro" };
  };

  // Características: quantas aparecem depende da Força; quais, do jogador
  BFC.CARACTERISTICAS = {
    marcador: { nome: "Marcador", desc: "reforça a marcação do setor em que joga", para: "ZAG LD LE VOL" },
    aereo: { nome: "Bom no alto", desc: "aparece mais para finalizar de cabeça", para: "ZAG CA VOL" },
    velocista: { nome: "Velocista", desc: "dá profundidade pelos lados e no ataque", para: "LD LE MD ME PD PE SA" },
    maestro: { nome: "Maestro", desc: "melhora a posse e o passe do meio-campo", para: "VOL MC MA" },
    pulmao: { nome: "Pulmão", desc: "cansa menos em cada jogo", para: "LD LE VOL MC MD ME" },
    driblador: { nome: "Driblador", desc: "cria mais perigo no um contra um", para: "MD ME MA PD PE SA" },
    finalizador: { nome: "Finalizador", desc: "converte mais as chances que recebe", para: "MA PD PE SA CA" },
    cobrador: { nome: "Bom de bola parada", desc: "bate melhor pênaltis e faltas", para: "LD LE MC MA MD ME PD PE SA CA" },
    decisivo: { nome: "Decisivo", desc: "cresce nos últimos 15 minutos", para: "ZAG VOL MC MA PD PE SA CA" },
    lider: { nome: "Líder", desc: "puxa o time inteiro para cima", para: "GOL ZAG VOL MC CA" },
    penalti: { nome: "Pegador de pênalti", desc: "defende mais cobranças", para: "GOL" },
    muralha: { nome: "Muralha", desc: "fecha mais o gol", para: "GOL" },
  };
  const K = Object.entries(BFC.CARACTERISTICAS).map(([k, c]) => [k, new Set(c.para.split(" "))]);
  BFC.caracteristicas = function (j) {
    const f = BFC.fn(j), x = conta(j, "n"), n = j.forca >= 90 ? 3 : j.forca >= 82 ? 2 : j.forca >= 72 ? (x < 0.35 ? 2 : 1) : x < 0.45 ? 1 : 0;
    return n ? K.filter(([, para]) => para.has(f)).map(([k]) => [k, conta(j, k)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k) : [];
  };

  // ---------- Rendimento na vaga ----------
  // x é um setor ("DEF") ou uma posição detalhada ("LD"). Quem joga do lado do pé fraco perde até 5%.
  const PE_DO_LADO = { LD: "D", MD: "D", LE: "E", ME: "E" };
  BFC.fatorPos = function (j, x) {
    if (!x || x === j.pos || x === j.fn) return 1;
    if (!FN[x] || (x === "GOL") !== (j.pos === "GOL")) return j.pos2 === x ? 0.95 : 0.7;
    const f = BFC.fn(j);
    if (x === f) return 1;
    let g = GRAU[f][x];
    if (j.alt && j.alt.split(" ").includes(x)) return APRENDIDA;
    if (j.pos2 === FN[x][0]) g = Math.max(g, 0.92);
    const lado = PE_DO_LADO[x];
    if (lado) { const p = BFC.pe(j); if (p.lado !== "A" && p.lado !== lado) g *= 1 - 0.0125 * (5 - p.fraco); }
    return g;
  };

  // ---------- Posição de cada vaga ----------
  // Sai da formação e do lugar em que você pôs o jogador: arrastar um meia para a frente faz dele um meia-atacante.
  const MEIO = ["VOL", "MC", "MA"], PADRAO_MEIO = { 1: [1], 2: [0, 1], 3: [1, 0, 2], 4: [1, 0, 1, 1], 5: [1, 0, 2, 1, 1] };
  function funcaoNoLugar(pos, k, n, lg) {
    const a = lg?.[0] || 0, l = lg?.[1] || 0, y = (n === 1 ? 50 : 12 + (76 * k) / (n - 1)) + l, esq = y < 50, ponta = n > 1 && (k === 0 || k === n - 1);
    if (pos === "GOL") return "GOL";
    if (pos === "DEF") return ponta && (n >= 4 || a >= 5) ? (esq ? "LE" : "LD") : a >= 8 ? "VOL" : "ZAG";
    if (pos === "MEI") {
      if (ponta && (n >= 4 || Math.abs(l) >= 5 && (l < 0) === esq)) return a >= 7 ? (esq ? "PE" : "PD") : a <= -8 ? (esq ? "LE" : "LD") : esq ? "ME" : "MD";
      const base = PADRAO_MEIO[n]?.[k] ?? k % 3;
      return MEIO[BFC.limitar(base + (a >= 8 ? 2 : a >= 4 ? 1 : a <= -8 ? -2 : a <= -4 ? -1 : 0), 0, 2)];
    }
    if (ponta && n >= 3) return Math.abs(l) >= 8 && (l > 0) === esq ? "SA" : a <= -7 ? (esq ? "ME" : "MD") : esq ? "PE" : "PD";
    if (ponta && Math.abs(l) >= 4 && (l < 0) === esq) return esq ? "PE" : "PD";
    const base = n === 2 && k === 0 ? "SA" : "CA";
    return a <= -5 ? "SA" : a >= 5 ? "CA" : base;
  }
  // campo: [{ pos, lg }] na ordem das vagas. Devolve a posição detalhada de cada um
  BFC.funcoesDe = function (campo) {
    const n = {}, k = {};
    for (const e of campo) n[e.pos] = (n[e.pos] || 0) + 1;
    return campo.map((e) => funcaoNoLugar(e.pos, (k[e.pos] = (k[e.pos] ?? -1) + 1), n[e.pos], e.lg));
  };
  const padrao = {};
  BFC.funcoes = function (clube, formacao = clube?.formacao || "4-4-2") {
    const lugares = clube?.lugares?.[formacao];
    if (!lugares) return (padrao[formacao] = padrao[formacao] || BFC.funcoesDe(BFC.vagas(formacao).map((pos) => ({ pos }))));
    return BFC.funcoesDe(BFC.vagas(formacao).map((pos, i) => ({ pos, lg: lugares[i] })));
  };

  // ---------- Quem ainda não tem posição detalhada ----------
  // Reparte cada setor do elenco para nenhum clube ficar sem lateral ou volante. Os reais seguem a tabela data/posicoes.js.
  const QUOTA = {
    DEF: ["ZAG", "LD", "LE", "ZAG", "ZAG", "LD", "LE", "ZAG"], MEI: ["VOL", "MC", "MA", "MC", "VOL", "MD", "ME", "MA"], ATA: ["CA", "PE", "PD", "SA", "CA", "PD", "PE"],
  };
  const aplicarReal = (j, texto) => { // "LD ZAG|E4"
    const [fns, pe] = texto.split("|"), [fn, ...alt] = fns.split(" ").filter((x) => FN[x]);
    if (fn && (FN[fn][0] === "GOL") === (j.pos === "GOL")) { j.fn = fn; j.pos = FN[fn][0]; if (alt.length) j.alt = alt.join(" "); }
    if (pe) j.pe = pe;
  };
  BFC.aplicarPosicaoReal = aplicarReal;
  BFC.garantirPosicoes = function (st) {
    const reais = window.POSICOES_REAIS || {};
    for (const c of Object.values(st.clubes)) {
      const el = c.jogadores.map((id) => st.jogadores[id]).filter(Boolean), novos = el.filter((j) => !j.fn);
      if (!novos.length) continue;
      for (const j of novos) { const r = j.real && (reais[`${j.nome}@${c.id}`] || reais[j.nome]); if (r) aplicarReal(j, r); }
      for (const setor of ["GOL", "DEF", "MEI", "ATA"]) {
        const faltam = novos.filter((j) => !j.fn && j.pos === setor);
        if (!faltam.length) continue;
        if (setor === "GOL") { for (const j of faltam) j.fn = "GOL"; continue; }
        const tem = {}, quota = QUOTA[setor];
        for (const j of el) if (j.fn && j.pos === setor) tem[j.fn] = (tem[j.fn] || 0) + 1;
        const fila = [];
        for (let volta = 0; fila.length < faltam.length; volta++) for (const f of quota) if (tem[f] > 0) tem[f]--; else fila.push(f);
        faltam.sort((a, b) => conta(a, "fila") - conta(b, "fila")).forEach((j, i) => (j.fn = fila[i]));
      }
    }
    for (const j of Object.values(st.jogadores)) if (!j.fn) j.fn = BFC.fn(j);
  };

  // ---------- Batedores ----------
  const nota = { pen: (j, c) => j.forca + (c.includes("cobrador") ? 12 : 0) + (c.includes("finalizador") ? 5 : 0) + FN[BFC.fn(j)][3] * 2, falta: (j, c) => j.forca + (c.includes("cobrador") ? 16 : 0) + (c.includes("maestro") ? 4 : 0) - (BFC.fn(j) === "ZAG" ? 8 : 0) };
  // Quem bate, entre os que estão em campo: o escolhido por você ou o melhor
  BFC.batedor = function (clube, jogadores, tipo) {
    const linha = jogadores.filter((j) => j.pos !== "GOL"), escolhido = linha.find((j) => j.id === clube?.batedores?.[tipo]);
    return escolhido || linha.map((j) => [j, nota[tipo](j, BFC.caracteristicas(j))]).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  };
})();
