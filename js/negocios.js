// Bastidores FC — uso privado, estudo. Não distribuir.
// Negócios do clube: sócio-torcedor, camisas, produtos e serviços do estádio. Só o clube do jogador usa.
// Valores em milhares de reais, salvo indicação. Usa divDe e humanoDe (bastidores.js), rng (pessoas.js), fatorFase (estadio.js) e SOCIOS_MES.
(function () {
  const BFC = window.BFC;
  const N = (BFC.negocios = {});

  N.REGRAS = {
    baseMes: { A: 2600, B: 1500, C: 850, D: 160 },     // renda mensal com tudo no nível máximo, antes da reputação e da fase
    mensalidade: { A: 45, B: 40, C: 35, D: 35 },       // reais por sócio
    margemCamisa: { A: 110, B: 90, C: 75, D: 60 },     // lucro por camisa, em reais
    jogosEmCasaMes: { A: 2.1, B: 2.1, C: 2.1, D: 1 },
    nivel1: 0.3, nivel2: 0.55, nivel3: 0.78, nivel4: 1, // fração da renda máxima em cada nível
    retorno1: 5, retorno2: 8, retorno3: 11, retorno4: 14, // meses para cada nível se pagar
    ritmoSocios: 0.25,        // quanto o número de sócios anda por mês até o alvo
    campanhaGanho: 0.15, campanhaMeses: 3, campanhaCusto: 0.4,  // campanha de sócios
    lancamentoMeses: 6,       // intervalo entre camisas novas
    lancamentoCusto: 0.55,    // × renda mensal máxima da loja
    nomeChance: 0.25, nomeFracao: 0.12, nomePerdaSocios: 0.04, // venda do nome do estádio
  };
  const RG = N.REGRAS;

  // parte: fração da baseMes. jogo: rende por partida em casa
  N.LINHAS = {
    loja: { nome: "Loja oficial", parte: 0.35, efeito: "Vende mais camisas.", niveis: ["só na bilheteria", "quiosque no estádio", "loja na cidade", "loja virtual", "rede de lojas"] },
    produtos: { nome: "Produtos licenciados", parte: 0.2, efeito: "Canecas, brinquedos, material escolar e linha infantil.", niveis: ["nenhum", "itens básicos", "linha da casa", "linha infantil", "marca completa"] },
    digital: { nome: "Canal e redes do clube", parte: 0.15, efeito: "Anúncios e assinaturas. Também atrai sócios.", niveis: ["nenhum", "redes sociais", "canal de vídeo", "bastidores exclusivos", "aplicativo próprio"] },
    tour: { nome: "Visita ao estádio e museu", parte: 0.08, efeito: "Renda nos dias sem jogo.", niveis: ["nenhum", "visita guiada", "sala de troféus", "museu", "museu interativo"] },
    camarotes: { nome: "Camarotes", parte: 0.16, jogo: true, efeito: "Renda extra em cada jogo em casa.", niveis: ["nenhum", "área reservada", "camarotes", "camarotes de empresa", "setor premium"] },
    praca: { nome: "Alimentação e estacionamento", jogo: true, efeito: "Cada torcedor gasta mais no estádio.", bares: 0.7, niveis: ["só ambulantes", "lanchonetes", "praça de alimentação", "estacionamento", "restaurantes"] },
  };
  N.PLANOS = {
    popular: { nome: "Popular", preco: 0.65, socios: 1.45, publico: 1.08, efeito: "mais sócios e estádio mais cheio" },
    padrao: { nome: "Padrão", preco: 1, socios: 1, publico: 1, efeito: "equilíbrio" },
    premium: { nome: "Premium", preco: 1.5, socios: 0.72, publico: 0.97, efeito: "mais renda, menos gente" },
  };
  N.PRECOS = {
    popular: { nome: "Popular", preco: 0.7, venda: 1.38, fase: 0.5, efeito: "vende mesmo em fase ruim" },
    padrao: { nome: "Padrão", preco: 1, venda: 1, fase: 1, efeito: "acompanha a fase do time" },
    cara: { nome: "Alto", preco: 1.4, venda: 0.74, fase: 1.9, efeito: "rende mais em boa fase e encalha na ruim" },
  };
  const MARCAS = ["Banco Aroeira", "Seguros Pampa Sul", "Construtora Vale Alto", "Telefonia Oriá", "Supermercados Bom Cesto", "Energia Lumiar", "Cooperativa Três Rios"];

  const peso = (c) => BFC.bastidores.pesoReputacao(c), base = (c) => porte(RG.baseMes, c) * peso(c), fracao = (n) => (n ? RG["nivel" + n] : 0);
  const sociosBase = (c) => porte(SOCIOS_MES, c) * peso(c) * 1000 / porte(RG.mensalidade, c);
  const INICIO = { A: { loja: 2, produtos: 1, digital: 1, camarotes: 1, praca: 1, tour: 0 }, B: { loja: 1, produtos: 1, digital: 1 }, C: { loja: 1, digital: 1 }, D: {} };

  N.de = function (c) {
    if (!c.neg) c.neg = { niveis: { ...INICIO[divDe(c)] }, plano: "padrao", preco: "padrao", socios: Math.round(sociosBase(c)), campanha: 0, camisa: 0, espera: 0, vendidas: 0, nome: null, oferta: null };
    return c.neg;
  };
  N.nivel = (c, k) => N.de(c).niveis[k] || 0;

  // O craque puxa a venda: quanto mais ele se destaca do time, mais camisas
  N.idolo = function (st, c) {
    const l = BFC.elencoDe(st, c).slice().sort((a, b) => b.forca - a.forca);
    if (!l.length) return { j: null, fator: 0.85 };
    const media = l.slice(0, 16).reduce((s, j) => s + j.forca, 0) / Math.min(16, l.length);
    return { j: l[0], fator: 0.85 + BFC.limitar((l[0].forca - media) / 40, 0, 0.35) };
  };

  // Renda mensal estimada de uma linha em certo nível. fase = 1 é a fase comum, usada nos custos
  N.renda = function (st, c, k, nivel = N.nivel(c, k), fase = fatorFase(st, c)) {
    const L = N.LINHAS[k], jogos = RG.jogosEmCasaMes[divDe(c)];
    if (k === "praca") return BFC.estadio.baresBase(st, c) * L.bares * fracao(nivel) * jogos;
    if (k === "loja") return N.camisas(st, c, nivel, fase).renda;
    return base(c) * L.parte * fracao(nivel) * (0.5 + 0.5 * fase);
  };

  N.camisas = function (st, c, nivel = N.nivel(c, "loja"), fase = fatorFase(st, c)) {
    const n = N.de(c), p = N.PRECOS[n.preco], nova = 1 + Math.max(0, n.camisa) * 0.3; // lançamento: +90%, +60%, +30%
    const cheia = base(c) * N.LINHAS.loja.parte, id = N.idolo(st, c);
    const qtd = (cheia * 1000 / porte(RG.margemCamisa, c)) * (0.1 + 0.9 * fracao(nivel)) * p.venda * Math.pow(fase, p.fase) * id.fator * nova;
    return { qtd: Math.round(qtd), renda: qtd * p.preco * porte(RG.margemCamisa, c) / 1000, idolo: id.j };
  };

  N.custo = function (st, c, k) {
    const n = N.nivel(c, k);
    if (n >= 4) return null;
    const v = N.de(c), nova = v.camisa, preco = v.preco; v.camisa = 0; v.preco = "padrao"; // custo não muda com promoções
    const ganho = N.renda(st, c, k, n + 1, 1) - N.renda(st, c, k, n, 1);
    v.camisa = nova; v.preco = preco;
    return Math.max(5, Math.round(ganho * RG["retorno" + (n + 1)]));
  };
  N.investir = function (st, k) {
    const h = humanoDe(st), c = N.custo(st, h, k), L = N.LINHAS[k];
    if (c == null) return `${L.nome} já está no nível máximo.`;
    if (c > h.caixa) return `O caixa não cobre (${BFC.dinheiro(c)}).`;
    h.caixa -= c;
    N.de(h).niveis[k] = N.nivel(h, k) + 1;
    return `${L.nome}: ${L.niveis[N.nivel(h, k)]}, por ${BFC.dinheiro(c)}.`;
  };

  // ---------- Sócios ----------
  N.alvoSocios = function (st, c) {
    const n = N.de(c);
    return sociosBase(c) * N.PLANOS[n.plano].socios * (0.4 + 0.6 * fatorFase(st, c)) * (1 + 0.08 * N.nivel(c, "digital")) * (n.nome ? 1 - RG.nomePerdaSocios : 1);
  };
  N.mensalidade = (c) => Math.round(porte(RG.mensalidade, c) * N.PLANOS[N.de(c).plano].preco);
  N.rendaSocios = (c) => N.de(c).socios * N.mensalidade(c) / 1000;
  N.fatorPublico = (c) => (c.neg ? N.PLANOS[c.neg.plano].publico : 1);
  N.definirPlano = function (st, k) { N.de(humanoDe(st)).plano = k; return `Plano ${N.PLANOS[k].nome.toLowerCase()} em vigor. Os sócios se ajustam ao longo dos meses.`; };
  N.definirPreco = function (st, k) { N.de(humanoDe(st)).preco = k; return `Preço da camisa: ${N.PRECOS[k].nome.toLowerCase()}.`; };
  N.custoCampanha = (c) => Math.max(5, Math.round(sociosBase(c) * porte(RG.mensalidade, c) / 1000 * RG.campanhaCusto));
  N.campanha = function (st) {
    const h = humanoDe(st), n = N.de(h), c = N.custoCampanha(h);
    if (n.campanha > 0) return "A última campanha ainda é recente.";
    if (c > h.caixa) return `O caixa não cobre (${BFC.dinheiro(c)}).`;
    const novos = Math.round(n.socios * RG.campanhaGanho);
    h.caixa -= c; n.socios += novos; n.campanha = RG.campanhaMeses;
    return `A campanha trouxe ${novos.toLocaleString("pt-BR")} sócios.`;
  };

  // ---------- Camisa nova ----------
  N.custoCamisa = (c) => Math.max(5, Math.round(base(c) * N.LINHAS.loja.parte * RG.lancamentoCusto));
  N.lancarCamisa = function (st) {
    const h = humanoDe(st), n = N.de(h), c = N.custoCamisa(h);
    if (n.espera > 0) return "Ainda é cedo para outra camisa.";
    if (c > h.caixa) return `O caixa não cobre (${BFC.dinheiro(c)}).`;
    h.caixa -= c; n.camisa = 3; n.espera = RG.lancamentoMeses;
    BFC.noticia(st, `O ${h.nomeCurto} lança camisa nova e a loja enche.`);
    return "Camisa nova nas lojas: as vendas sobem por três meses.";
  };

  // ---------- Nome do estádio ----------
  N.responderNome = function (st, aceitar) {
    const h = humanoDe(st), n = N.de(h), o = n.oferta;
    if (!o) return "A oferta não existe mais.";
    n.oferta = null;
    if (!aceitar) return `Você recusou a oferta da ${o.marca}.`;
    n.nome = { marca: o.marca, valor: o.valor, meses: o.meses };
    n.socios = Math.round(n.socios * (1 - RG.nomePerdaSocios));
    BFC.noticia(st, `${o.marca} compra o direito de dar nome ao ${h.est.nome}. Parte da torcida reclama.`);
    return `${o.marca} paga ${BFC.dinheiro(o.valor)} por mês durante ${o.meses} meses.`;
  };

  // Renda dos camarotes em uma partida
  N.camarotesPorJogo = (st, c) => (c.neg ? Math.round(N.renda(st, c, "camarotes") / RG.jogosEmCasaMes[divDe(c)]) : 0);
  N.fatorBares = (c) => (c.neg ? 1 + N.LINHAS.praca.bares * fracao(N.nivel(c, "praca")) : 1);

  // Fecha o mês: lança as receitas e anda com sócios, promoções e contratos
  N.aoFecharMes = function (st) {
    const h = humanoDe(st), n = N.de(h), lanca = (k, v) => BFC.bastidores.lancar(st, "receitas", k, Math.round(v));
    n.socios = Math.max(50, Math.round(n.socios + (N.alvoSocios(st, h) - n.socios) * RG.ritmoSocios));
    lanca("socios", N.rendaSocios(h));
    const cam = N.camisas(st, h);
    n.vendidas = cam.qtd; lanca("camisas", cam.renda);
    for (const k of ["produtos", "digital", "tour"]) lanca(k, N.renda(st, h, k));
    if (n.nome) { lanca("nome", n.nome.valor); if (--n.nome.meses <= 0) { BFC.noticia(st, `Acaba o contrato da ${n.nome.marca} pelo nome do ${h.est.nome}.`); n.nome = null; } }
    for (const k of ["campanha", "camisa", "espera"]) if (n[k] > 0) n[k]--;
    if (n.oferta && --n.oferta.prazo <= 0) n.oferta = null;
    if (!n.nome && !n.oferta && rng().chance(RG.nomeChance)) n.oferta = { id: `nome${st.ano}-${st.dataIdx}`, marca: rng().pick(MARCAS), valor: Math.max(2, Math.round(base(h) * RG.nomeFracao * (0.8 + rng().next() * 0.5))), meses: rng().int(12, 24), prazo: 2 };
  };

  // TV média por mês: só jogos do Brasileiro pagam
  const tvMes = (st, h) => {
    const n = Object.values(st.jogos).filter((g) => (g.casa === h.id || g.fora === h.id) && st.comps[g.comp]?.tipo === "liga").length;
    return n * porte(TV_RODADA, h) * peso(h) / 12;
  };

  // Previsão de um mês comum, para a tela
  N.previsao = function (st) {
    const h = humanoDe(st), jogos = RG.jogosEmCasaMes[divDe(h)], j = BFC.estadio.calcular(st, h, null), n = N.de(h);
    const p = h.patrocinio;
    const rec = { tv: tvMes(st, h), patrocinio: p ? p.valor / Math.max(1, p.restante) : 0, ingressos: j.ingressos * jogos, bares: j.bares * jogos, camarotes: j.camarotes * jogos, socios: N.rendaSocios(h), camisas: N.camisas(st, h).renda, produtos: N.renda(st, h, "produtos"), digital: N.renda(st, h, "digital"), tour: N.renda(st, h, "tour"), nome: n.nome?.valor || 0 };
    const folha = BFC.elencoDe(st, h).reduce((s, x) => s + x.contrato.salario, 0) + BFC.carreira.custoStaff(h) + BFC.estadio.manutencao(h) + BFC.escola.custoMensal(h) + BFC.banco.parcelas(h);
    return { rec, total: Object.values(rec).reduce((s, v) => s + v, 0), folha, parcelas: BFC.banco.parcelas(h) };
  };
})();
