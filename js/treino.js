// Bastidores FC — uso privado, estudo. Não distribuir.
// Treinamento do elenco do humano: foco e intensidade da semana, treino individual, centro de treinamento e entrosamento.
// Usa divDe e humanoDe de bastidores.js e rng de pessoas.js.
var BFC = window.BFC || (window.BFC = {});
(function () {
  const T = (BFC.treino = {});

  // Editáveis no Laboratório
  const REGRAS = (T.REGRAS = {
    ganhoPorData: 0.045,        // pontos de Força por data, para um jovem longe do potencial
    individual: 2,              // multiplica o ganho de quem faz treino individual de evolução
    porNivelCT: 0.12,           // ganho a mais por nível do centro de treinamento acima do 1
    diaInspirado: 0.03,         // chance por jogador de uma semana excelente
    entrosamentoPorTatico: 5,
    entrosamentoPerda: 1,
    bonusEntrosamento: 0.04,    // rendimento a mais no jogo com entrosamento 100
    datasNovaPosicao: 10,
    datasPeFraco: 8,      // datas para subir um ponto do pé fraco
    mesesObra: 3,
    custoCT: { 2: 400, 3: 1200, 4: 3000, 5: 7000 }, // R$ mil para chegar a cada nível
  });

  T.FOCOS = {
    equilibrado: { nome: "Equilibrado", desc: "Um pouco de tudo.", ganho: 1, forma: 0, lesao: 1 },
    tecnico: { nome: "Técnico", desc: "Evolui a Força mais depressa.", ganho: 1.4, forma: -1, lesao: 1 },
    fisico: { nome: "Físico", desc: "Recupera a forma e reduz lesões.", ganho: 0.6, forma: 4, lesao: 0.7 },
    tatico: { nome: "Tático", desc: "Sobe o entrosamento, que rende até 4% a mais no jogo.", ganho: 0.7, forma: 0, lesao: 0.9 },
    descanso: { nome: "Descanso", desc: "Muita forma e moral, quase nenhuma evolução.", ganho: 0.15, forma: 8, lesao: 0.3, moral: 0.6 },
  };
  T.INTENSIDADES = {
    leve: { nome: "Leve", ganho: 0.7, forma: 2, lesao: 0.6 },
    normal: { nome: "Normal", ganho: 1, forma: 0, lesao: 1 },
    forte: { nome: "Forte", ganho: 1.35, forma: -4, lesao: 1.7, moral: -0.4 },
  };
  T.INDIVIDUAIS = {
    evoluir: "Evoluir a Força",
    fisico: "Recuperar a forma",
    disciplina: "Trabalhar a disciplina",
    pefraco: "Treinar o pé fraco",
    ...Object.fromEntries(Object.entries(BFC.FUNCOES).filter(([k]) => k !== "GOL").map(([k, f]) => [k, `Aprender: ${f.nome.toLowerCase()}`])),
  };
  // Opções que fazem sentido para o jogador, das posições mais parecidas com a dele às mais distantes
  T.opcoesIndividuais = function (j) {
    const novas = Object.keys(BFC.FUNCOES).filter((k) => j.pos !== "GOL" && k !== "GOL" && k !== BFC.fn(j) && !BFC.alternativas(j).includes(k)).sort((a, b) => BFC.fatorPos(j, b) - BFC.fatorPos(j, a)).slice(0, 6);
    return ["evoluir", "fisico", "disciplina", ...(BFC.pe(j).fraco < 5 ? ["pefraco"] : []), ...novas].map((k) => [k, T.INDIVIDUAIS[k]]);
  };
  // Posição parecida se aprende em menos tempo
  T.datasPosicao = (j, fn) => Math.max(3, Math.round(REGRAS.datasNovaPosicao * BFC.limitar((1 - BFC.fatorPos(j, fn)) / 0.2, 0.35, 1.3)));

  T.de = function (clube) {
    clube.ct = clube.ct || { nivel: { A: 3, B: 2 }[divDe(clube)] || 1, obra: 0 };
    return (clube.treino = clube.treino || { foco: "equilibrado", intensidade: "normal", individual: {}, entrosamento: 40, relatorio: null });
  };

  // Teto de evolução do jogador, fixado na primeira consulta; quanto mais novo, maior a margem
  T.potencial = function (j) {
    if (j.potencial == null) {
      const h = ((parseInt(j.id.slice(1), 10) * 7919) % 1000) / 1000;
      j.potencial = Math.min(95, Math.round(j.forca + (j.idade < 28 ? (28 - j.idade) * (0.4 + 1.4 * h) : 2 * h)));
    }
    return Math.max(j.forca, j.potencial);
  };
  T.rotuloPotencial = function (j) {
    const m = T.potencial(j) - j.forca;
    return m >= 10 ? "muito a crescer" : m >= 5 ? "ainda cresce" : m >= 2 ? "perto do auge" : "no auge";
  };

  T.vagasIndividuais = (clube) => { T.de(clube); return clube.ct.nivel >= 4 ? 4 : 3; };
  T.fatorLesao = function (st) {
    const t = T.de(humanoDe(st));
    return T.FOCOS[t.foco].lesao * T.INTENSIDADES[t.intensidade].lesao;
  };
  // Entrosamento 40 é neutro; só o clube do humano treina, os outros jogam no neutro
  T.bonus = (st, clube) => (clube.id === st.humano ? 1 + ((T.de(clube).entrosamento - 40) / 60) * REGRAS.bonusEntrosamento : 1);

  const fatorIdade = (i) => (i <= 21 ? 1 : i <= 24 ? 0.75 : i <= 28 ? 0.45 : i <= 31 ? 0.2 : 0.05);

  // Ritmo esperado, em pontos de Força por data
  T.ritmo = function (st, clube, j) {
    const t = T.de(clube), margem = T.potencial(j) - j.forca;
    if (margem <= 0) return 0;
    return BFC.nivel(st).evolucao * BFC.tecnico.fatorTreino(st) * REGRAS.ganhoPorData * T.FOCOS[t.foco].ganho * T.INTENSIDADES[t.intensidade].ganho * fatorIdade(j.idade) * Math.min(1, margem / 8)
      * (1 + REGRAS.porNivelCT * (clube.ct.nivel - 1)) * (t.individual[j.id]?.tipo === "evoluir" ? REGRAS.individual : 1);
  };

  T.definirIndividual = function (st, id, tipo) {
    const h = humanoDe(st), t = T.de(h), j = st.jogadores[id];
    if (!j) return null;
    if (!tipo) { delete t.individual[id]; return `${j.nome} volta ao treino do grupo.`; }
    if (!t.individual[id] && Object.keys(t.individual).length >= T.vagasIndividuais(h)) return "Não há mais vagas de treino individual. Tire alguém antes.";
    t.individual[id] = { tipo, feito: 0, ...(BFC.FUNCOES[tipo] ? { datas: T.datasPosicao(j, tipo) } : {}) };
    return `${j.nome} começa o treino individual. ${T.INDIVIDUAIS[tipo]}.`;
  };

  T.aoFimDaData = function (st, idx) {
    const h = humanoDe(st), t = T.de(h), foco = T.FOCOS[t.foco], inten = T.INTENSIDADES[t.intensidade];
    const itens = [];
    for (const id of Object.keys(t.individual)) if (!h.jogadores.includes(id)) delete t.individual[id];
    t.entrosamento = BFC.limitar(t.entrosamento + (t.foco === "tatico" ? REGRAS.entrosamentoPorTatico * inten.ganho : t.foco === "equilibrado" ? 0.5 : -REGRAS.entrosamentoPerda), 30, 100);
    for (const j of BFC.elencoDe(st, h)) {
      if (j.lesao > 0 || j.afastado > 0) continue;
      const ind = t.individual[j.id];
      j.forma = BFC.limitar(j.forma + foco.forma + inten.forma + (ind?.tipo === "fisico" ? 8 : 0), 30, 100);
      j.moral = BFC.limitar(j.moral + (foco.moral || 0) + (inten.moral || 0), 0, 100);
      let ganho = T.ritmo(st, h, j) * (0.5 + rng().next());
      if (ganho > 0 && rng().chance(REGRAS.diaInspirado)) { ganho += 0.25; itens.push({ j: j.id, texto: "semana excelente" }); }
      j.prog = (j.prog || 0) + ganho;
      if (j.prog >= 1) {
        j.prog -= 1;
        j.forca = Math.min(95, j.forca + 1);
        itens.unshift({ j: j.id, texto: `Força ${j.forca}`, subiu: true });
      }
      if (ind?.tipo === "disciplina") j.disciplina = Math.min(99, j.disciplina + 1);
      if (ind?.tipo === "pefraco" && ++ind.feito >= REGRAS.datasPeFraco) {
        const p = BFC.pe(j);
        j.pe = `${p.lado}${Math.min(5, p.fraco + 1)}`;
        delete t.individual[j.id];
        itens.unshift({ j: j.id, texto: p.fraco >= 4 ? "virou ambidestro" : "melhorou o pé fraco", subiu: true });
      }
      // DEF, MEI e ATA: treinos começados antes das posições detalhadas
      const velho = { DEF: "ZAG", MEI: "MC", ATA: "SA" }[ind?.tipo], nova = velho || (BFC.FUNCOES[ind?.tipo] && ind.tipo);
      if (nova && ++ind.feito >= (ind.datas || REGRAS.datasNovaPosicao)) {
        j.alt = [...BFC.alternativas(j), nova].join(" ");
        delete t.individual[j.id];
        itens.unshift({ j: j.id, texto: `agora também joga de ${BFC.nomeFuncao(nova).toLowerCase()}`, subiu: true });
        BFC.noticia(st, `${j.nome} termina o treino individual e agora também joga de ${BFC.nomeFuncao(nova).toLowerCase()}.`);
      }
    }
    t.relatorio = { data: st.calendario[idx].data, itens: itens.slice(0, 8) };
  };

  // ---------- Centro de treinamento ----------

  T.melhorarCT = function (st) {
    const h = humanoDe(st);
    T.de(h);
    const custo = REGRAS.custoCT[h.ct.nivel + 1];
    if (!custo) return "O centro de treinamento já está no nível máximo.";
    if (h.ct.obra) return "Já há uma obra no centro de treinamento.";
    if (custo > h.caixa) return `O caixa não cobre a obra (${BFC.dinheiro(custo)}).`;
    h.caixa -= custo;
    h.ct.obra = Math.round(REGRAS.mesesObra);
    BFC.noticia(st, `O ${h.nomeCurto} investe ${BFC.dinheiro(custo)} no centro de treinamento.`);
    return `Obra contratada. O nível ${h.ct.nivel + 1} fica pronto em ${h.ct.obra} meses.`;
  };

  T.aoFecharMes = function (st) {
    const h = humanoDe(st);
    T.de(h);
    if (h.ct.obra && --h.ct.obra === 0) {
      h.ct.nivel++;
      BFC.noticia(st, `Fica pronto o centro de treinamento do ${h.nomeCurto}, agora no nível ${h.ct.nivel}.`);
    }
  };
})();
