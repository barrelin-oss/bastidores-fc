// Bastidores FC — uso privado, estudo. Não distribuir.
// Fase 2: finanças básicas, árbitros e influência, casas de apostas, Suspeita, investigação e punições.
// Casas de apostas, árbitros e técnicos são fictícios.
var BFC = window.BFC || (window.BFC = {});
const B = (BFC.bastidores = {});

// Valores em milhares de reais
const CAIXA_INICIAL = { A: 20000, B: 10000, C: 10000, D: 1000 }; // B e C cobrem os meses sem Brasileiro no início do ano
const TV_RODADA = { A: 2400, B: 1700, C: 800, D: 100 }; // por rodada (na Série D, a cota da CBF), × peso da reputação (clube grande recebe mais)
const SOCIOS_MES = { A: 1100, B: 550, C: 300, D: 200 }; // sócio-torcedor e receitas fixas, por mês (a bilheteria vem do estádio)
const PATROCINIO_BASE = { A: 20000, B: 8000, C: 3000, D: 1000 };
const REPUTACAO_INICIAL = { A: 70, B: 55, C: 45, D: 35 };
const CASAS = ["Zebra Dourada", "Apostaço", "TrovãoBet", "Pé Quente Bet", "Cravada", "Bola Torta Apostas", "Palpiteiro", "Mão Boa Bet"];

const INFLUENCIA = {
  pressao: { nome: "Pressão pública", forca: 0.15, custo: 0, suspeita: 2, peso: 1 },
  agrado: { nome: "Agrado", forca: 0.4, custo: 150, suspeita: 6, peso: 5 },
  suborno: { nome: "Suborno", forca: 0.85, custo: 600, suspeita: 15, peso: 15 },
};

// Probabilidades dos bastidores, editáveis no Laboratório
const REGRAS_BAST = {
  clubesCorruptos: 0.05,       // fração de clubes da IA com dirigentes que compram árbitros
  corrupcaoIABase: 0.01,       // chance por jogo de o dirigente corrupto tentar, mais o termo por visibilidade
  corrupcaoIAVisibilidade: 0.03,
  pedidoPorJogo: 0.22,         // chance de a casa agressiva fazer pedido antes de um jogo
  investigacaoPorData: 0.08,   // multiplica Suspeita/100 × Visibilidade/100
  culpaBase: 0.35,
  provasParaCulpa: 60,         // evidência que soma +100% na chance de culpa
  bonusDenuncia: 0.3,
  decaimentoSuspeita: 0.2,     // por data
  suspeitaParaDemitir: 30,     // condenação gravíssima: com Suspeita pessoal acima disso o técnico cai; abaixo, o clube fica sem contratar
  janelasSemContratar: 2,
};

const PEDIDOS = {
  perder2: { texto: "Perder por 2 ou mais gols de diferença", bonus: 0.25 },
  naoVencer: { texto: "Não vencer o jogo", bonus: 0.12 },
  cartao: { texto: "Um jogador seu levar amarelo antes dos 20 minutos", bonus: 0.05 },
  barrar: { texto: "Deixar {j} fora do jogo", bonus: 0.08 },
};

// Valores do jogo estão em milhares de reais: 237 vira "R$ 237K", 10500 vira "R$ 10,5M", 10000 vira "R$ 10M"
BFC.dinheiro = function (mil) {
  const v = Math.abs(mil), sinal = mil < 0 ? "−" : "";
  if (v >= 999500) return `${sinal}R$ ${(v / 1e6).toFixed(2).replace(/0$/, "").replace(/\.0$/, "").replace(".", ",")}B`; // bilhões, só nos craques do exterior
  if (Math.round(v) >= 1000) return `${sinal}R$ ${(v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, "").replace(".", ",")}M`;
  return Math.round(v) === 0 ? "R$ 0" : `${sinal}R$ ${Math.round(v)}K`;
};

const divDe = (c) => c.divisao || (c.exterior ? "A" : "D"); // clube de fora faz contas de Série A, vezes a escala dele
const escalaDe = (c) => (c.exterior ? c.escala ?? BFC.fora.escala(c.id) : 1);
// Valor em dinheiro de uma tabela por divisão, no tamanho do clube
const porte = (tabela, c) => (tabela[divDe(c)] || 0) * escalaDe(c);
BFC.brasileiros = (st) => Object.values(st.clubes).filter((c) => !c.exterior);
const humanoDe = (st) => st.clubes[st.humano];

// ---------- Início e migração ----------

function gerarArbitro(k) {
  const r = BFC.rng, lim = BFC.limitar;
  return {
    id: "a" + k,
    nome: r.pick(BFC.nomes.primeiros) + " " + r.pick(BFC.nomes.sobrenomes),
    rigor: Math.round(lim(r.normal(55, 15), 10, 95)),
    competencia: Math.round(lim(r.normal(65, 15), 20, 98)),
    integridade: Math.round(lim(r.normal(65, 20), 5, 99)), // oculta até haver contato
    banido: false,
    conhecido: false,
    jogos: 0,
  };
}

// Peso da reputação nas receitas de TV e sócios: (reputação / referência da divisão)^2,5, entre 0,5 e 2
B.pesoReputacao = (c) => BFC.limitar(Math.pow(c.reputacao / REPUTACAO_INICIAL[divDe(c)], 2.5), 0.5, 2);

B.iniciar = function (st) {
  // Reputação inicial pelo tamanho do elenco dentro da divisão: o Flamengo começa maior que o Coritiba
  const forcas = {}, media = {};
  for (const c of Object.values(st.clubes)) (forcas[divDe(c)] = forcas[divDe(c)] || []).push(BFC.forcaClube(st, c));
  for (const [d, xs] of Object.entries(forcas)) media[d] = xs.reduce((s, x) => s + x, 0) / xs.length;
  st.arbitros = {};
  for (let k = 1; k <= 90; k++) { const a = gerarArbitro(k); st.arbitros[a.id] = a; }
  for (const c of Object.values(st.clubes)) {
    c.reputacao = Math.round(REPUTACAO_INICIAL[divDe(c)] + BFC.limitar((BFC.forcaClube(st, c) - media[divDe(c)]) * 1.5, -15, 15) + BFC.rng.int(-3, 3));
    c.suspeita = 0;
    c.atos = [];
    c.corrupto = BFC.rng.chance(REGRAS_BAST.clubesCorruptos); // oculto: dirigentes que tentam comprar árbitros
  }
  st.tecnico.reputacao = st.tecnico.reputacao ?? 40; // começa sem nome: propostas vêm de clubes pequenos
  st.tecnico.suspeita = st.tecnico.suspeita ?? 0;
  st.bast = { investigacoes: [], pedido: null, influencias: {}, ofertas: [], extrato: [], ultimoAvisoCaixa: -99, demitido: false };
};

B.prepararHumano = function (st) {
  const h = humanoDe(st);
  if (h.caixa == null) h.caixa = Math.round(porte(CAIXA_INICIAL, h) * BFC.nivel(st).caixa);
  h.patrocinio = null;
  st.bast.ofertas = B.gerarOfertas(st);
};

// Saves da Fase 1 ganham os campos novos
B.migrar = function (st) {
  if (st.arbitros) return;
  BFC.rng.semear(st.rng);
  B.iniciar(st);
  for (const comp of Object.values(st.comps)) for (const l of Object.values(comp.tabela)) l.pp = l.pp || 0;
  B.prepararHumano(st);
  B.aoPreparar(st, st.dataIdx);
  st.versao = 2;
  st.rng = BFC.rng.s;
};

// ---------- Árbitros ----------

B.visibilidade = function (st, jogo) {
  const comp = st.comps[jogo.comp];
  let v = 30;
  if (comp.fora) v = comp.tipo === "copa" ? 60 : 70;
  else if (comp.tipo === "liga") v = { A: 80, B: 55, C: 35 }[comp.div];
  else if (comp.tipo === "copa") v = 40 + 10 * comp.fases.findIndex((f) => jogo.rotulo.startsWith(f.nome));
  else if (jogo.mata) v = 45;
  const rep = Math.max(st.clubes[jogo.casa].reputacao, st.clubes[jogo.fora].reputacao);
  return BFC.limitar(Math.round(v + (rep - 50) / 5), 10, 100);
};

function escalarArbitro(st, jogo) {
  const pool = Object.values(st.arbitros).filter((a) => !a.banido).sort((a, b) => b.competencia - a.competencia);
  const faixa = jogo.vis >= 70 ? pool.slice(0, 25) : jogo.vis >= 45 ? pool.slice(10, 55) : pool;
  jogo.arbitro = BFC.rng.pick(faixa).id;
}

// Chamado quando uma data é preparada: árbitros e pedidos da casa de apostas
B.aoPreparar = function (st, idx) {
  const data = st.calendario[idx];
  if (!data) return;
  for (const id of data.jogos) {
    const g = st.jogos[id];
    if (g.arbitro) continue;
    g.vis = B.visibilidade(st, g);
    escalarArbitro(st, g);
  }
  const meu = BFC.jogoHumanoNaData(st, idx), h = humanoDe(st);
  if (meu && h.patrocinio?.tipo === "agressivo" && !st.bast.pedido && BFC.rng.chance(REGRAS_BAST.pedidoPorJogo * BFC.nivel(st).pedidos)) {
    const tipo = BFC.rng.pick(Object.keys(PEDIDOS));
    const p = { jogo: meu.id, tipo, bonus: Math.round(porte(PATROCINIO_BASE, h) * PEDIDOS[tipo].bonus), resposta: null };
    let texto = PEDIDOS[tipo].texto;
    if (tipo === "barrar") {
      const craque = BFC.elencoDe(st, h).filter(BFC.disponivel).sort((a, b) => b.forca - a.forca)[0];
      p.jogador = craque.id;
      texto = texto.replace("{j}", craque.nome);
    }
    p.texto = texto;
    st.bast.pedido = p;
    BFC.noticia(st, `A ${h.patrocinio.casa} fez um pedido para o próximo jogo. Veja em Bastidores.`);
  }
};

// ---------- Influência sobre o árbitro ----------

function registrarAto(st, clube, tipo, peso, extra) {
  clube.atos.push({ tipo, peso, ano: st.ano, ...extra });
}

function somarSuspeita(st, clube, valor, doTecnico) {
  if (clube.id === st.humano) valor *= BFC.nivel(st).suspeita;
  clube.suspeita = BFC.limitar(clube.suspeita + valor, 0, 100);
  if (doTecnico) st.tecnico.suspeita = BFC.limitar(st.tecnico.suspeita + valor * 0.6, 0, 100);
}

B.custoInfluencia = (st, jogo, tipo) => Math.round(INFLUENCIA[tipo].custo * (0.5 + jogo.vis / 100) * (1 + st.arbitros[jogo.arbitro].integridade / 100));

// Tenta influenciar o árbitro do jogo do humano na data atual. Retorna o texto do resultado.
B.influenciar = function (st, tipo) {
  const jogo = BFC.jogoHumanoNaData(st, st.dataIdx), h = humanoDe(st);
  if (!jogo) return "Seu time não joga nesta data.";
  if (st.bast.influencias[jogo.id]) return "Você já agiu sobre a arbitragem deste jogo.";
  const inf = INFLUENCIA[tipo], arb = st.arbitros[jogo.arbitro], custo = B.custoInfluencia(st, jogo, tipo);
  if (custo > h.caixa) return `O caixa não cobre ${BFC.dinheiro(custo)}.`;
  BFC.rng.semear(st.rng);
  const reg = { tipo, aceito: true, forca: inf.forca };
  let msg;
  if (tipo === "pressao") {
    msg = `Você reclama da arbitragem na coletiva. ${arb.nome} chega pressionado ao jogo.`;
  } else {
    const aceita = BFC.rng.chance(Math.max(0.05, 1 - (arb.integridade / 100) * (tipo === "agrado" ? 0.7 : 1)));
    arb.conhecido = true;
    if (aceita) {
      h.caixa -= custo;
      msg = `${arb.nome} aceitou (${BFC.dinheiro(custo)}). Os lances duvidosos devem pender para o seu lado.`;
    } else {
      reg.aceito = false;
      reg.forca = 0;
      const denuncia = BFC.rng.chance((arb.integridade / 100) * (tipo === "agrado" ? 0.4 : 0.8));
      if (denuncia) {
        registrarAto(st, h, `tentativa de ${inf.nome.toLowerCase()} denunciada`, inf.peso * 2, { arbitro: arb.id });
        somarSuspeita(st, h, 20, true);
        h.reputacao = Math.max(0, h.reputacao - 8);
        abrirInvestigacao(st, h, true);
        BFC.noticia(st, `Escândalo: o árbitro ${arb.nome} denuncia tentativa de ${inf.nome.toLowerCase()} do ${h.nomeCurto}.`);
        msg = `${arb.nome} recusou e denunciou o clube. O STJD abriu investigação.`;
      } else {
        somarSuspeita(st, h, 3, true);
        msg = `${arb.nome} recusou, mas não levou o caso adiante.`;
      }
      st.bast.influencias[jogo.id] = reg;
      st.rng = BFC.rng.s;
      return msg;
    }
  }
  registrarAto(st, h, inf.nome.toLowerCase(), inf.peso, { arbitro: arb.id });
  somarSuspeita(st, h, inf.suspeita, true);
  st.bast.influencias[jogo.id] = reg;
  st.rng = BFC.rng.s;
  return msg;
};

// ---------- Diretriz ----------
// Escolhas que valem para todas as partidas: coletiva, arbitragem e resposta aos pedidos da casa de apostas.
// null = não fazer nada (no pedido: perguntar). pular = ir da escalação direto para o jogo.

B.diretriz = (st) => (st.bast.diretriz = st.bast.diretriz || { coletiva: null, arbitragem: null, pedido: null, pular: false, definida: false });

B.definirDiretriz = function (st, campo, valor) {
  const d = B.diretriz(st);
  d[campo] = valor;
  if (campo !== "pular" && !d.definida) d.definida = d.pular = true; // na primeira escolha já passa a pular a etapa
};

// Aceitar o pedido de barrar um jogador mexe na escalação, então esse sempre pergunta
B.pedidoPelaDiretriz = function (st) {
  const p = st.bast.pedido, r = B.diretriz(st).pedido;
  return p && !p.resposta && r && !(r === "aceitar" && p.tipo === "barrar") ? r : null;
};

// Aplica a diretriz ao jogo de hoje, sem repetir o que já foi feito à mão. Devolve [{ campo, texto }]
B.aplicarDiretriz = function (st) {
  const jogo = BFC.jogoHumanoNaData(st, st.dataIdx), d = B.diretriz(st), out = [];
  if (!jogo) return out;
  const r = B.pedidoPelaDiretriz(st);
  if (r) {
    const texto = st.bast.pedido.texto;
    B.responderPedido(st, r === "aceitar");
    out.push({ campo: "pedido", texto: `Pedido ${r === "aceitar" ? "aceito" : "recusado"}: ${texto}.` });
  }
  if (d.arbitragem && !st.bast.influencias[jogo.id]) out.push({ campo: "arbitragem", texto: B.influenciar(st, d.arbitragem) });
  if (d.coletiva && !st.car.coletivas[jogo.id]) out.push({ campo: "coletiva", texto: BFC.carreira.coletiva(st, d.coletiva) });
  return out;
};

// ---------- Casas de apostas ----------

B.gerarOfertas = function (st) {
  const h = humanoDe(st), base = porte(PATROCINIO_BASE, h) * (0.6 + h.reputacao / 100) * BFC.nivel(st).patrocinio;
  const casas = BFC.rng.embaralhar(CASAS.slice());
  const ofertas = [{ tipo: "agressivo", casa: casas[0], valor: Math.round(base * 2.5) }];
  if (h.reputacao >= 45) ofertas.unshift({ tipo: "limpo", casa: casas[1], valor: Math.round(base) });
  return ofertas;
};

B.assinar = function (st, i) {
  const h = humanoDe(st), o = st.bast.ofertas[i];
  if (!o || h.patrocinio) return;
  h.patrocinio = { ...o, restante: B.mesesRestantes(st) };
  st.bast.ofertas = [];
  BFC.noticia(st, `O ${h.nomeCurto} assina patrocínio com a ${o.casa}: ${BFC.dinheiro(o.valor)} na temporada.`);
};

B.responderPedido = function (st, aceitar) {
  const p = st.bast.pedido, h = humanoDe(st);
  if (!p || p.resposta) return;
  BFC.rng.semear(st.rng);
  p.resposta = aceitar ? "aceito" : "recusado";
  if (!aceitar) {
    const casa = h.patrocinio.casa;
    if (BFC.rng.chance(0.5)) {
      h.patrocinio = null;
      BFC.noticia(st, `A ${casa} rompe o patrocínio com o ${h.nomeCurto}.`);
    }
    if (BFC.rng.chance(0.3)) {
      h.reputacao = Math.max(0, h.reputacao - 6);
      somarSuspeita(st, h, 4, true);
      BFC.noticia(st, `Vazamento: a imprensa publica que a ${casa} fazia exigências ao ${h.nomeCurto}.`);
    }
    st.bast.pedido = null;
  }
  st.rng = BFC.rng.s;
};

// ---------- Antes e depois do jogo ----------

// Extras para o motor: árbitro, viés, entrega e cartão combinado
B.antesDoJogo = function (st, jogo) {
  const arb = st.arbitros[jogo.arbitro];
  const forcas = [0, 0];
  [jogo.casa, jogo.fora].forEach((id, lado) => {
    const c = st.clubes[id];
    if (id === st.humano) {
      forcas[lado] = st.bast.influencias[jogo.id]?.forca || 0;
      return;
    }
    // Dirigentes corruptos às vezes compram o árbitro
    if (c.corrupto && BFC.rng.chance(REGRAS_BAST.corrupcaoIABase + REGRAS_BAST.corrupcaoIAVisibilidade * jogo.vis / 100)) {
      if (BFC.rng.chance(Math.max(0.05, 1 - arb.integridade / 100))) {
        forcas[lado] = INFLUENCIA.suborno.forca;
        registrarAto(st, c, "suborno", INFLUENCIA.suborno.peso, { arbitro: arb.id });
        somarSuspeita(st, c, INFLUENCIA.suborno.suspeita);
      } else if (BFC.rng.chance(arb.integridade / 100 * 0.8)) {
        registrarAto(st, c, "tentativa de suborno denunciada", 30, { arbitro: arb.id });
        somarSuspeita(st, c, 20);
        abrirInvestigacao(st, c, true);
        BFC.noticia(st, `Escândalo: o árbitro ${arb.nome} denuncia tentativa de suborno do ${c.nomeCurto}.`);
      }
    }
  });
  const extras = { arbitro: arb };
  if (forcas[0] !== forcas[1]) {
    const lado = forcas[0] > forcas[1] ? 0 : 1;
    extras.vies = { lado, forca: Math.abs(forcas[0] - forcas[1]) };
  }
  const p = st.bast.pedido;
  if (p && p.jogo === jogo.id && p.resposta === "aceito") {
    const lado = jogo.casa === st.humano ? 0 : 1;
    if (p.tipo === "perder2" || p.tipo === "naoVencer") extras.entrega = lado;
    if (p.tipo === "cartao") extras.cartaoCedo = lado;
  }
  return extras;
};

B.depoisDoJogo = function (st, jogo, res, extras) {
  const arb = st.arbitros[jogo.arbitro];
  arb.jogos++;
  jogo.erros = res.erros;
  const nomes = `${st.clubes[jogo.casa].nomeCurto} x ${st.clubes[jogo.fora].nomeCurto}`;

  // Arbitragem escandalosa chama atenção sobre quem foi favorecido
  if (extras.vies) {
    const fav = st.clubes[extras.vies.lado === 0 ? jogo.casa : jogo.fora];
    if (res.erros[extras.vies.lado] >= 2 && BFC.rng.chance(jogo.vis / 100)) {
      somarSuspeita(st, fav, 5, fav.id === st.humano);
      BFC.noticia(st, `Arbitragem polêmica em ${nomes}: ${arb.nome} é criticado por erros a favor do ${fav.nomeCurto}.`);
    }
  }

  const ehHumano = jogo.casa === st.humano || jogo.fora === st.humano;
  if (!ehHumano) return;
  const h = humanoDe(st), lado = jogo.casa === st.humano ? 0 : 1;
  // Para processos jurídicos: erros contra o humano e se o rival tinha comprado o árbitro
  jogo.errosContra = res.erros[1 - lado];
  jogo.compradoContra = !!(extras.vies && extras.vies.lado !== lado);
  jogo.eventos.unshift({ min: 0, lado: null, tipo: "intervalo", texto: `Árbitro: ${arb.nome}.` });
  if (lado === 0) BFC.estadio.jogoEmCasa(st, jogo);
  const saldo = lado === 0 ? jogo.gc - jogo.gf : jogo.gf - jogo.gc;
  st.tecnico.reputacao = BFC.limitar(st.tecnico.reputacao + Math.sign(saldo) * 0.3, 0, 100);
  h.reputacao = BFC.limitar(h.reputacao + Math.sign(saldo) * 0.2, 0, 100);

  const p = st.bast.pedido;
  if (!p || p.jogo !== jogo.id) return;
  st.bast.pedido = null;
  if (p.resposta !== "aceito") return;
  const jogaram = new Set(res.jogaram[lado]);
  const cumprido = { perder2: saldo <= -2, naoVencer: saldo <= 0, cartao: true, barrar: !jogaram.has(p.jogador) }[p.tipo];
  if (!cumprido) {
    BFC.noticia(st, `A ${h.patrocinio?.casa || "casa de apostas"} cobra o pedido não cumprido e ameaça o clube.`);
    if (h.patrocinio && BFC.rng.chance(0.6)) h.patrocinio = null;
    return;
  }
  h.caixa += p.bonus;
  registrarAto(st, h, "pedido de casa de apostas cumprido", 12);
  somarSuspeita(st, h, 10, true);
  // Derrota feia para um rival mais fraco é o padrão que os investigadores procuram
  const adv = st.clubes[lado === 0 ? jogo.fora : jogo.casa];
  if (p.tipo !== "cartao" && saldo < 0 && BFC.forcaClube(st, h) > BFC.forcaClube(st, adv) + 3) {
    registrarAto(st, h, "resultado suspeito", 10);
    somarSuspeita(st, h, 8, true);
  }
};

// ---------- Fim de cada data: finanças, Suspeita, investigações ----------


function abrirInvestigacao(st, clube, denuncia) {
  if (st.bast.investigacoes.some((i) => i.clube === clube.id)) return;
  st.bast.investigacoes.push({ clube: clube.id, aberta: st.dataIdx, conclui: st.dataIdx + BFC.rng.int(4, 8), denuncia: !!denuncia });
  if (!denuncia) BFC.noticia(st, `O STJD abre investigação sobre o ${clube.nomeCurto}.`);
}

function ligaAtual(st, clube) {
  const comps = Object.values(st.comps).filter((c) => c.participantes.includes(clube.id) && c.tipo !== "copa");
  return comps.find((c) => c.tipo === "liga" && !c.ligaEncerrada) || comps.find((c) => !c.campeao) || comps[0];
}

const GRAVIDADES = ["leve", "média", "grave", "gravíssima"];

const PENA_MAXIMA = 24; // pontos por Brasileiro
// Tira pontos na liga em andamento; se ela já acabou, a dívida vai para a do ano seguinte.
// Os valores são para 38 rodadas: ligas mais curtas perdem na proporção.
function tirarPontos(st, clube, pts) {
  let comp = ligaAtual(st, clube);
  if (comp?.ligaEncerrada || (clube.divisao && comp?.tipo !== "liga")) comp = null;
  const f = comp?.tipo === "liga" ? Math.min(38, comp.rodadas || 38) / 38 : 1;
  const ja = (comp ? comp.tabela[clube.id].pp : clube.penaProxima) || 0;
  pts = Math.max(0, Math.min(Math.max(3, Math.round(pts * f)), Math.round(PENA_MAXIMA * f) - ja)); // condenações seguidas somam só até o teto
  if (comp) comp.tabela[clube.id].pp = ja + pts;
  else clube.penaProxima = ja + pts;
  return { comp, pts };
}

function punir(st, clube, grav, atos) {
  const ehH = clube.id === st.humano;
  const quem = clube.nomeCurto;
  // Caso grave do humano: até a sentença final só a imagem sofre (js/stjd.js)
  const processo = ehH && grav >= 2;
  if (ehH) st.tecnico.reputacao = Math.max(0, st.tecnico.reputacao - (processo ? 6 : [5, 10][grav]));
  clube.reputacao = Math.max(0, clube.reputacao - (processo ? 8 : [10, 15, 25, 35][grav]));
  if (grav === 0) {
    const multa = Math.round(porte(CAIXA_INICIAL, clube) * 0.1);
    if (ehH) clube.caixa -= multa;
    BFC.noticia(st, `STJD multa o ${quem} em ${BFC.dinheiro(multa)}.`);
    if (ehH) C.registrarPunicao(st, { grav, multa });
    return;
  }
  for (const a of atos) if (a.arbitro && st.arbitros[a.arbitro] && !st.arbitros[a.arbitro].banido) {
    st.arbitros[a.arbitro].banido = true;
    BFC.noticia(st, `O árbitro ${st.arbitros[a.arbitro].nome} é banido do futebol.`);
  }
  if (processo) return void BFC.stjd.abrir(st, clube, grav, atos);
  // Do caso médio em diante a pena é em pontos, na tabela, à vista de todos: só cai quem termina na zona
  const pts = BFC.rng.int(...[[3, 12], [12, 18], [18, 24]][grav - 1]), pena = tirarPontos(st, clube, pts);
  if (!pena.pts) BFC.noticia(st, `STJD condena o ${quem} de novo, que já está no limite de pontos perdidos.`);
  else BFC.noticia(st, `STJD tira ${pena.pts} pontos do ${quem}${pena.comp ? " no " + pena.comp.nome : `: ele começa o Brasileiro de ${st.ano + 1} devendo`}.`);
  if (ehH && pena.pts) C.registrarPunicao(st, { grav, pts: pena.pts, comp: pena.comp?.id || null });
  if (grav === 1) return;
  if (grav === 3) for (const comp of Object.values(st.comps)) {
    if (comp.campeao === clube.id && comp.vice) {
      comp.campeao = comp.vice;
      BFC.noticia(st, `Título cassado: o ${comp.nome} ${st.ano} passa para o ${st.clubes[comp.vice].nomeCurto}.`);
    }
  }
  if (grav === 3) {
    clube.proibidoJanelas = REGRAS_BAST.janelasSemContratar;
    BFC.noticia(st, `O ${quem} fica proibido de contratar nas próximas ${REGRAS_BAST.janelasSemContratar} janelas.`);
    BFC.noticia(st, `A diretoria do ${quem} demite o técnico após a condenação.`);
  }
}

function concluir(st, inv) {
  const c = st.clubes[inv.clube];
  const evidencia = c.atos.reduce((s, a) => s + a.peso, 0);
  const culpa = c.atos.length && BFC.rng.chance(Math.min(0.95, REGRAS_BAST.culpaBase + evidencia / REGRAS_BAST.provasParaCulpa + (inv.denuncia ? REGRAS_BAST.bonusDenuncia : 0) - C.atenuanteCulpa(st, c) - (inv.defesa || 0)));
  if (!culpa) {
    BFC.noticia(st, `Investigação sobre o ${c.nomeCurto} é arquivada por falta de provas.`);
    c.suspeita = Math.max(0, c.suspeita - 10);
    c.atos = c.atos.filter(() => BFC.rng.chance(0.5));
    return;
  }
  const grav = evidencia < 12 ? 0 : evidencia < 30 ? 1 : evidencia < 55 ? 2 : 3;
  BFC.noticia(st, `Investigação conclui culpa do ${c.nomeCurto}: caso ${GRAVIDADES[grav]}.`);
  punir(st, c, grav, c.atos);
  c.atos = [];
  c.suspeita = Math.max(0, c.suspeita - 30);
}

// ---------- Finanças mensais do clube humano ----------

const mesDe = (st, idx) => st.calendario[Math.min(idx, st.calendario.length - 1)].data.slice(0, 7);

// Meses que faltam na temporada, contando o atual
B.mesesRestantes = (st) => new Set(st.calendario.slice(st.dataIdx).map((d) => d.data.slice(0, 7))).size || 1;

// Lança receita ou despesa no mês em andamento; o caixa só muda no fechamento
B.lancar = function (st, tipo, categoria, valor) {
  if (!valor) return;
  const m = (st.bast.mes = st.bast.mes || { chave: mesDe(st, st.dataIdx), receitas: {}, despesas: {}, caixaInicial: humanoDe(st).caixa });
  m[tipo][categoria] = (m[tipo][categoria] || 0) + Math.round(valor);
};

const soma = (o) => Object.values(o).reduce((s, x) => s + x, 0);

B.fecharMes = function (st) {
  const h = humanoDe(st);
  BFC.negocios.aoFecharMes(st); // sócios, camisas, produtos e o resto dos negócios
  if (h.patrocinio) {
    const parcela = Math.round(h.patrocinio.valor / Math.max(1, h.patrocinio.restante));
    B.lancar(st, "receitas", "patrocinio", parcela);
    h.patrocinio.valor -= parcela;
    h.patrocinio.restante--;
  }
  B.lancar(st, "receitas", "eventos", BFC.estadio.aoFecharMes(st));
  B.lancar(st, "despesas", "salarios", BFC.elencoDe(st, h).reduce((s, j) => s + j.contrato.salario, 0));
  B.lancar(st, "despesas", "staff", C.custoStaff(h));
  B.lancar(st, "despesas", "estadio", BFC.estadio.manutencao(h));
  B.lancar(st, "despesas", "base", BFC.escola.custoMensal(h));
  const devia = BFC.banco.parcelas(h) > 0;
  BFC.banco.cobrar(st);
  const m = st.bast.mes;
  h.caixa += soma(m.receitas) - soma(m.despesas);
  st.bast.extrato.unshift({ mes: m.chave, receitas: m.receitas, despesas: m.despesas, saldo: soma(m.receitas) - soma(m.despesas), variacao: h.caixa - m.caixaInicial, caixa: h.caixa });
  st.bast.extrato.length = Math.min(st.bast.extrato.length, 12);
  st.bast.mes = null;
  BFC.banco.avaliarMes(st, devia);
  C.aoFecharMes(st);
  BFC.treino.aoFecharMes(st);
  BFC.escola.aoFecharMes(st);
  if (h.caixa < 0) {
    for (const j of BFC.elencoDe(st, h)) j.moral = Math.max(0, j.moral - 4);
    BFC.noticia(st, `Caixa no vermelho: o elenco do ${h.nomeCurto} reclama de salários atrasados.`);
  }
};

B.aoFimDaData = function (st, idx) {
  const data = st.calendario[idx], h = humanoDe(st);

  // TV por rodada do Brasileiro; o resto das contas fecha no fim do mês
  if (!st.bast.mes) st.bast.mes = { chave: mesDe(st, idx), receitas: {}, despesas: {}, caixaInicial: h.caixa };
  const meu = data.jogos.map((id) => st.jogos[id]).find((g) => g.casa === st.humano || g.fora === st.humano);
  if (meu && st.comps[meu.comp].tipo === "liga") B.lancar(st, "receitas", "tv", porte(TV_RODADA, h) * B.pesoReputacao(h));
  if (idx === st.calendario.length - 1 || mesDe(st, idx + 1) !== mesDe(st, idx)) B.fecharMes(st);

  // Suspeita cai devagar; quem jogou pode virar alvo de investigação
  st.tecnico.suspeita = Math.max(0, st.tecnico.suspeita - C.decaimentoSuspeita(st, h));
  const jogaram = new Map();
  for (const id of data.jogos) {
    const g = st.jogos[id];
    jogaram.set(g.casa, g.vis);
    jogaram.set(g.fora, g.vis);
  }
  for (const c of Object.values(st.clubes)) {
    c.suspeita = Math.max(0, c.suspeita - C.decaimentoSuspeita(st, c));
    const vis = jogaram.get(c.id);
    if (vis && c.suspeita > 0 && BFC.rng.chance((c.suspeita / 100) * (vis / 100) * REGRAS_BAST.investigacaoPorData)) abrirInvestigacao(st, c, false);
  }
  for (const inv of st.bast.investigacoes.filter((i) => i.conclui <= idx)) concluir(st, inv);
  st.bast.investigacoes = st.bast.investigacoes.filter((i) => i.conclui > idx);
  BFC.stjd.aoFimDaData(st, idx);

  if (h.suspeita > 35 && BFC.rng.chance(0.04)) {
    BFC.noticia(st, BFC.rng.pick([
      `Boatos nos bastidores: dirigentes do ${h.nomeCurto} teriam proximidade com a arbitragem.`,
      `Colunista levanta dúvidas sobre resultados recentes do ${h.nomeCurto}.`,
      `Torcedores rivais acusam o ${h.nomeCurto} de "jogar com o apito".`,
    ]));
  }
};

// Texto vago para a Suspeita, que é oculta
B.climaImprensa = function (s) {
  return s < 12 ? "Tranquilo" : s < 30 ? "Comentários isolados" : s < 55 ? "Boatos fortes" : "Na mira do STJD";
};

// ---------- Temporada ----------

// O campo decide quem sobe e quem cai. Condenação de versões antigas (rebaixamento direto) vira processo, no clube do humano,
// ou perda de pontos no ano seguinte, nos outros
B.aoFimTemporada = function (st, mov, resumo) {
  for (const c of Object.values(st.clubes)) {
    if (c.rebaixamentoForcado && c.id === st.humano) BFC.stjd.abrir(st, c, 2, c.atos.length ? c.atos : [{ tipo: "influência sobre a arbitragem" }]);
    else if (c.rebaixamentoForcado) c.penaProxima = (c.penaProxima || 0) + 15;
    delete c.rebaixamentoForcado;
  }
  BFC.stjd.aoFimTemporada(st, resumo);
  const h = humanoDe(st);
  for (const comp of Object.values(st.comps)) if (comp.campeao === h.id) { h.reputacao += 8; st.tecnico.reputacao += 6; }
  if ([...mov.sobemB, ...mov.sobemC, ...mov.sobemD].includes(h.id)) { h.reputacao += 6; st.tecnico.reputacao += 6; }
  h.reputacao = BFC.limitar(h.reputacao, 0, 100);
  st.tecnico.reputacao = BFC.limitar(st.tecnico.reputacao, 0, 100);
  // A fama dos outros clubes volta aos poucos ao que o elenco vale na divisão nova: punição e queda não duram para sempre
  const daqui = BFC.brasileiros(st), media = {};
  for (const d of ["A", "B", "C", "D"]) { const l = daqui.filter((c) => divDe(c) === d); media[d] = l.reduce((s, c) => s + BFC.forcaClube(st, c), 0) / Math.max(1, l.length); }
  for (const c of daqui) if (c !== h) c.reputacao += 0.3 * (REPUTACAO_INICIAL[divDe(c)] + BFC.limitar((BFC.forcaClube(st, c) - media[divDe(c)]) * 1.5, -15, 15) - c.reputacao);
};

B.aoIniciarTemporada = function (st) {
  const h = humanoDe(st);
  for (const c of Object.values(st.clubes)) {
    if (!c.penaProxima) continue;
    const { penaProxima } = c;
    delete c.penaProxima;
    const p = (c.divisao || c.exterior) && tirarPontos(st, c, penaProxima);
    if (p?.comp) BFC.noticia(st, `Punido pelo STJD, o ${c.nomeCurto} começa o ${p.comp.nome} com ${p.pts} pontos a menos.`);
    delete c.penaProxima;
  }
  h.patrocinio = null;
  st.bast.pedido = null;
  st.bast.influencias = {};
  st.bast.investigacoes = st.bast.investigacoes.map((i) => ({ ...i, aberta: 0, conclui: BFC.rng.int(2, 6) }));
  st.bast.ofertas = B.gerarOfertas(st);
};

// ---------- Demissão e nova proposta ----------

B.propostas = function (st) {
  const rep = st.tecnico.reputacao;
  const divs = rep >= 62 ? ["A", "B"] : rep >= 55 ? ["B", "C"] : rep >= 15 ? ["C"] : ["C", "D"];
  const pool = BFC.brasileiros(st).filter((c) => divs.includes(divDe(c)) && c.id !== st.humano);
  const daqui = BFC.rng.embaralhar(pool.slice()).slice(0, 3).map((c) => c.id), convites = BFC.fora.convites(st, st.modo === "mundial" ? 2 : 1);
  return daqui.slice(0, 4 - convites.length).concat(convites);
};

B.assumir = function (st, clubeId, salario = null) {
  const deFora = BFC.mundo.ehClube(clubeId) && !st.clubes[clubeId];
  if (deFora) BFC.fora.importar(st, BFC.fora.ligaDe(st, clubeId));
  st.humano = clubeId;
  BFC.tecnico.assinar(st, salario);
  const h = humanoDe(st);
  h.suspeita = BFC.limitar(h.suspeita + st.tecnico.suspeita * 0.5, 0, 100);
  BFC.escalarTitulares(st, h);
  BFC.escola.aoAssumir(st);
  st.bast.demitido = false;
  st.bast.pedido = null;
  st.bast.sentenca = null;
  st.bast.influencias = {};
  if (st.pes) st.pes.pend = [];
  B.prepararHumano(st);
  if (!h.est.album) BFC.estadio.registrar(st, h, "Sua chegada ao clube");
  if (st.car) C.aoAssumir(st);
  if (deFora) B.aoPreparar(st, st.dataIdx); // os jogos da liga nova que caem hoje ainda não têm árbitro
  BFC.noticia(st, `${st.tecnico.nome} assume o ${h.nomeCurto}.`);
};
