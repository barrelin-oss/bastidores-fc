// Bastidores FC — uso privado, estudo. Não distribuir.
// Estádio e renda: capacidade, estrutura, público por jogo, ingresso, bares, eventos e obras.
// Usa divDe e humanoDe de bastidores.js e rng de pessoas.js. Valores em milhares de reais, salvo indicação.
var BFC = window.BFC || (window.BFC = {});
const ES = (BFC.estadio = {});

const REGRAS_EST = {
  torcidaMinima: 2000,          // público de um clube sem nenhuma reputação
  torcidaMaxima: 60000,         // somado × (reputação/100)^2,5
  precoReferencia: { A: 60, B: 35, C: 20, D: 12 }, // ingresso médio, em reais
  sensibilidadePreco: 0.8,      // público × e^(−s × (preço/referência − 1)); com sobra de lugares, a renda máxima fica perto da referência
  consumoPorTorcedor: 0.25,     // bares e lojas, em fração do ingresso de referência, × (0,6 + estrutura/100)
  manutencaoPorLugar: 3,        // reais por lugar por mês, × (0,5 + estrutura/100)
  lugaresPorAmpliacao: 5000,
  custoLugarAmpliacao: 3000,    // reais por lugar novo
  mesesAmpliacao: 6,
  custoMelhoriaPorLugar: 150,   // reais por lugar, sobe a estrutura em 10
  mesesMelhoria: 3,
  eventoPorMes: 0.15,           // chance de alugar o estádio para um show no mês
  rendaEventoPorLugar: 15,      // reais por lugar, × estrutura/100
  capacidadeMaxima: 80000,
};

// Capacidades aproximadas dos estádios da Série A; os demais são sorteados pela divisão
const CAPACIDADES = {
  "flamengo-rj": 78800, "fluminense-rj": 78800, "botafogo-rj": 44700, "vasco-rj": 21900,
  "palmeiras-sp": 43700, "corinthians-sp": 49200, "sao-paulo-sp": 66800, "santos-sp": 16100,
  "bragantino-sp": 15000, "mirassol-sp": 15000, "atletico-mg": 46000, "cruzeiro-mg": 61800,
  "gremio-rs": 55700, "internacional-rs": 50100, "bahia-ba": 47900, "vitoria-ba": 30800,
  "athletico-pr": 42400, "coritiba-pr": 40500, "chapecoense-sc": 20100, "remo-pa": 50000,
};
const CAPACIDADE_DIVISAO = { A: [30000, 10000], B: [18000, 6000], C: [12000, 4000], D: [6000, 2000] };
const ESTRUTURA_DIVISAO = { A: 70, B: 55, C: 45, D: 35 };

const ref = (c) => Math.max(5, Math.round(porte(REGRAS_EST.precoReferencia, c)));

ES.iniciar = function (st) {
  for (const c of Object.values(st.clubes)) {
    if (c.est) continue;
    const [m, d] = CAPACIDADE_DIVISAO[divDe(c)];
    const capacidade = CAPACIDADES[c.id] || Math.round(BFC.limitar(BFC.rng.normal(m, d), 3000, 50000) / 100) * 100;
    c.est = {
      nome: c.estadio || `Estádio de ${c.cidade}`,
      capacidade,
      estrutura: Math.round(BFC.limitar(ESTRUTURA_DIVISAO[divDe(c)] + BFC.rng.int(-10, 10), 10, 95)),
      preco: null,  // null = preço de referência da divisão
      obra: null,
      ultimoPublico: null,
    };
  }
};

// Álbum: guarda o estado do estádio em cada marco; a imagem é desenhada pelo 3D na hora de ver
ES.registrar = function (st, c, texto, publico = null) {
  const a = (c.est.album = c.est.album || []);
  a.push({ data: st.calendario?.[Math.min(st.dataIdx ?? 0, st.calendario.length - 1)]?.data || `${st.ano || 2026}-01-01`, texto, capacidade: c.est.capacidade, publico });
  if (a.length > 24) a.splice(1, 1); // a primeira foto fica sempre
};

ES.preco = (c) => c.est.preco ?? ref(c);
ES.torcida = (c) => REGRAS_EST.torcidaMinima + Math.pow(BFC.limitar(c.reputacao, 0, 100) / 100, 2.5) * REGRAS_EST.torcidaMaxima;
ES.capacidadeUtil = (c) => Math.round(c.est.capacidade * (c.est.obra?.tipo === "ampliar" ? 0.8 : 1)); // obra fecha parte das arquibancadas

// Fase do time: pontos dos últimos 5 jogos sobre o máximo
function fatorFase(st, c) {
  const jogos = Object.values(st.jogos).filter((g) => g.gc !== null && (g.casa === c.id || g.fora === c.id)).sort((a, b) => b.data - a.data).slice(0, 5);
  if (!jogos.length) return 1;
  const pts = jogos.reduce((s, g) => { const d = g.casa === c.id ? g.gc - g.gf : g.gf - g.gc; return s + (d > 0 ? 3 : d === 0 ? 1 : 0); }, 0);
  return 0.7 + 0.6 * pts / (3 * jogos.length);
}

function fatorJogo(st, jogo) {
  const comp = st.comps[jogo.comp];
  let f = 0.7 + 0.6 * (jogo.vis ?? 45) / 100;
  if (jogo.mata) f *= 1.15;
  if (comp?.tipo === "estadual" && !jogo.mata) f *= 0.8;
  return f;
}

// Consumo nos bares, em R$ mil; melhora com a alimentação e o estacionamento de Negócios
ES.bares = (c, publico) => Math.round(publico * ref(c) * REGRAS_EST.consumoPorTorcedor * (0.6 + c.est.estrutura / 100) * BFC.negocios.fatorBares(c) / 1000);
ES.baresBase = (st, c) => ES.calcular(st, c, null).bares / BFC.negocios.fatorBares(c);

// Público e renda de um jogo em casa. jogo = null estima um jogo médio.
ES.calcular = function (st, c, jogo, preco = ES.preco(c)) {
  const demanda = ES.torcida(c) * fatorFase(st, c) * (jogo ? fatorJogo(st, jogo) : 0.97)
    * BFC.negocios.fatorPublico(c) * Math.exp(-REGRAS_EST.sensibilidadePreco * (preco / ref(c) - 1)) * (0.8 + 0.4 * c.est.estrutura / 100);
  const publico = Math.round(Math.min(ES.capacidadeUtil(c), demanda));
  const ingressos = Math.round(publico * preco / 1000);
  const bares = ES.bares(c, publico);
  return { publico, ingressos, bares, camarotes: BFC.negocios.camarotesPorJogo(st, c), lotado: demanda >= ES.capacidadeUtil(c) };
};

// Jogo do humano em casa: lança a renda no mês e registra o público na narração
ES.jogoEmCasa = function (st, jogo) {
  const h = humanoDe(st);
  const r = ES.calcular(st, h, jogo);
  r.publico = Math.min(ES.capacidadeUtil(h), Math.round(r.publico * BFC.limitar(rng().normal(1, 0.06), 0.85, 1.15)));
  r.ingressos = Math.round(r.publico * ES.preco(h) / 1000);
  r.bares = ES.bares(h, r.publico);
  BFC.bastidores.lancar(st, "receitas", "ingressos", r.ingressos);
  BFC.bastidores.lancar(st, "receitas", "bares", r.bares);
  BFC.bastidores.lancar(st, "receitas", "camarotes", r.camarotes);
  jogo.publico = r.publico;
  if (r.publico > (h.est.recorde || 0) * 1.05) {
    const estreia = !h.est.recorde;
    h.est.recorde = r.publico;
    if (!estreia) ES.registrar(st, h, `Recorde de público: ${r.publico.toLocaleString("pt-BR")}`, r.publico);
  }
  jogo.renda = r.ingressos + r.bares + r.camarotes;
  h.est.ultimoPublico = r.publico;
  jogo.eventos?.unshift({ min: 0, lado: null, tipo: "intervalo", texto: `${h.est.nome}: ${r.publico.toLocaleString("pt-BR")} pagantes${r.publico >= ES.capacidadeUtil(h) ? ", casa cheia" : ""}. Renda de ${BFC.dinheiro(jogo.renda)}.` });
};

ES.definirPreco = function (st, preco) {
  const h = humanoDe(st);
  h.est.preco = Math.max(1, Math.round(preco));
  return `Ingresso médio agora custa R$ ${h.est.preco}.`;
};

ES.manutencao = (c) => Math.round(c.est.capacidade * REGRAS_EST.manutencaoPorLugar * (0.5 + c.est.estrutura / 100) * escalaDe(c) / 1000);

// ---------- Obras ----------

ES.custoObra = function (c, tipo) {
  return tipo === "ampliar"
    ? Math.round(REGRAS_EST.lugaresPorAmpliacao * REGRAS_EST.custoLugarAmpliacao * escalaDe(c) / 1000)
    : Math.round(c.est.capacidade * REGRAS_EST.custoMelhoriaPorLugar * escalaDe(c) / 1000);
};

ES.iniciarObra = function (st, tipo) {
  const h = humanoDe(st), custo = ES.custoObra(h, tipo);
  if (h.est.obra) return "Já há uma obra em andamento.";
  if (tipo === "ampliar" && h.est.capacidade + REGRAS_EST.lugaresPorAmpliacao > REGRAS_EST.capacidadeMaxima) return "O estádio já está no tamanho máximo.";
  if (tipo === "melhorar" && h.est.estrutura >= 100) return "A estrutura já está no máximo.";
  if (custo > h.caixa) return `O caixa não cobre a obra (${BFC.dinheiro(custo)}).`;
  h.caixa -= custo;
  const meses = Math.round(tipo === "ampliar" ? REGRAS_EST.mesesAmpliacao : REGRAS_EST.mesesMelhoria);
  h.est.obra = { tipo, meses };
  BFC.noticia(st, `O ${h.nomeCurto} começa ${tipo === "ampliar" ? "a ampliação" : "a reforma"} do ${h.est.nome}: ${BFC.dinheiro(custo)}, ${meses} meses.`);
  return tipo === "ampliar" ? `Ampliação contratada. Durante a obra, 20% das arquibancadas ficam fechadas.` : "Reforma contratada.";
};

// Chamado no fechamento de cada mês do clube humano: obras e eventos. Devolve a renda de eventos.
ES.aoFecharMes = function (st) {
  const h = humanoDe(st), o = h.est.obra;
  if (o && --o.meses <= 0) {
    if (o.tipo === "ampliar") h.est.capacidade += REGRAS_EST.lugaresPorAmpliacao;
    else h.est.estrutura = Math.min(100, h.est.estrutura + 10);
    h.est.obra = null;
    ES.registrar(st, h, o.tipo === "ampliar" ? `Ampliação: ${h.est.capacidade.toLocaleString("pt-BR")} lugares` : `Reforma: estrutura ${h.est.estrutura}`);
    BFC.noticia(st, `Fica pronta a ${o.tipo === "ampliar" ? "ampliação" : "reforma"} do ${h.est.nome}${o.tipo === "ampliar" ? `: agora com ${h.est.capacidade.toLocaleString("pt-BR")} lugares` : ""}.`);
  }
  if (!o && rng().chance(REGRAS_EST.eventoPorMes)) {
    const renda = Math.round(h.est.capacidade * REGRAS_EST.rendaEventoPorLugar * h.est.estrutura / 100 * escalaDe(h) / 1000);
    BFC.noticia(st, `O ${h.est.nome} recebe um show e o ${h.nomeCurto} fatura ${BFC.dinheiro(renda)} com o aluguel.`);
    return renda;
  }
  return 0;
};

// Saves até a versão 4: finanças por data viram mensais e os clubes ganham estádio
ES.migrar = function (st) {
  if (st.versao >= 5) return;
  BFC.rng.semear(st.rng);
  const f = 67 / 12; // datas por temporada / meses
  for (const j of Object.values(st.jogadores)) if (j.contrato) j.contrato.salario = Math.round(j.contrato.salario * f);
  for (const c of Object.values(st.clubes)) for (const s of Object.values(c.staff || {})) if (s) s.salario = Math.round(s.salario * f);
  for (const lista of Object.values(st.car?.candidatos || {})) for (const s of lista) s.salario = Math.round(s.salario * f);
  for (const p of st.pes?.pend || []) if (p.tipo === "aumento") p.valor = Math.round(p.valor * f);
  const h = st.clubes[st.humano], e = st.bast.emprestimo;
  if (h.patrocinio) h.patrocinio.restante = BFC.bastidores.mesesRestantes(st);
  if (e) { e.restantes = Math.max(1, Math.ceil(e.restantes / f)); e.parcela = Math.round(e.parcela * f); }
  st.bast.extrato = [];
  st.bast.mes = null;
  ES.iniciar(st);
  st.versao = 5;
  st.rng = BFC.rng.s;
};
