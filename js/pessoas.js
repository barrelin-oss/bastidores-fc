// Bastidores FC — uso privado, estudo. Não distribuir.
// Fase 3: contratos, empresários, mercado e leilão, eventos fora de campo.
// Empresários e jogadores são fictícios. Usa divDe e humanoDe de bastidores.js.
var BFC = window.BFC || (window.BFC = {});
const P = (BFC.pessoas = {});

// Valores em milhares de reais
const ORCAMENTO = { A: 25000, B: 6000, C: 1500, D: 400 }; // maior compra que um clube da IA faz
const DATAS_TEMPORADA = 67;
const LIMITE_ELENCO = 32;
const MAX_PENDENCIAS = 6;
// Probabilidades de pessoas e mercado (por jogador por data, salvo indicação), editáveis no Laboratório
const REGRAS_PES = {
  farra: 0.004,                // × indisciplina; dobra depois de goleada
  briga: 0.02,                 // reserva com moral abaixo de 35
  lesaoTreino: 0.0008,         // × propensão; dobra com forma abaixo de 60
  problemaPessoal: 0.0012,
  aliciamento: 0.004,          // disciplina abaixo de 35 e aperto financeiro
  flagrante: 0.03,             // aliciado descoberto
  morteUmEm: 20000,            // jogador-temporadas
  propostaPorJogador: 0.008,   // na janela; ×6 à venda, ×3 quer sair, ×5 cobiçado
  pedidoAumento: 0.02,
  preContrato: 0.03,           // último semestre de contrato
  justicaPorData: 0.08,        // um jogador por data com 90 dias de atraso
  renovacaoIA: 0.9,
  transferenciasIAPorData: 2,
  multaAmarelo: 0.03,          // multa interna, em salários mensais, na política padrão
  multaVermelho: 0.18,
  multaClubeVermelho: { A: 60, B: 25, C: 10, D: 4 }, // multa do STJD ao clube por expulsão, R$ mil
};

const POLITICAS_MULTA = {
  nenhuma: { nome: "Não multar", fator: 0, disciplina: 0 },
  padrao: { nome: "Multa padrão", fator: 1, disciplina: 1 },
  rigida: { nome: "Multa rígida", fator: 2, disciplina: 2 },
};
P.POLITICAS_MULTA = POLITICAS_MULTA;

// Cartões do jogo do humano: multa interna conforme a política do clube e multa do STJD por expulsão
P.multasCartoes = function (st, cartoes) {
  const h = humanoDe(st), meus = new Set(h.jogadores);
  const pol = POLITICAS_MULTA[h.politicaMulta || "padrao"];
  let interna = 0, stjd = 0;
  for (const c of cartoes) {
    const j = st.jogadores[c.j];
    if (!j || !meus.has(j.id)) continue;
    const vermelho = c.tipo === "vermelho";
    const valor = Math.round(j.contrato.salario * (vermelho ? REGRAS_PES.multaVermelho : REGRAS_PES.multaAmarelo) * pol.fator);
    interna += valor;
    if (pol.fator) {
      j.moral = Math.max(0, j.moral - (vermelho ? 5 : 1) * pol.fator);
      j.disciplina = Math.min(99, j.disciplina + (vermelho ? 3 : 1) * pol.disciplina);
    }
    if (vermelho) {
      const multa = Math.max(1, Math.round(porte(REGRAS_PES.multaClubeVermelho, h)));
      stjd += multa;
      BFC.noticia(st, `${j.nome} é expulso. O STJD multa o ${h.nomeCurto} em ${BFC.dinheiro(multa)}${valor ? ` e o clube desconta ${BFC.dinheiro(valor)} do jogador` : ""}.`);
    }
  }
  h.caixa += interna - stjd;
  st.bast.multasData = (st.bast.multasData || 0) + interna - stjd;
};
const POS_NOME = { GOL: "goleiro", DEF: "defensor", MEI: "meio-campista", ATA: "atacante" };

// Valor de mercado: R$ 10 mi para Força 75 aos 26–29 anos, ×4 a cada 10 pontos
BFC.valorMercado = function (j) {
  const idade = j.idade <= 21 ? 1.4 : j.idade <= 25 ? 1.2 : j.idade <= 29 ? 1 : j.idade <= 31 ? 0.7 : j.idade <= 33 ? 0.45 : 0.25;
  return Math.round(10000 * Math.pow(1.1487, j.forca - 75) * idade * (j.ext ? BFC.mundo.fatorValor(j) : 1));
};

// Salário mensal que a Força justifica: Força 75 ganha cerca de R$ 540 mil, Força 60 cerca de R$ 180 mil
BFC.salarioJusto = (j) => Math.pow(j.forca / 10, 5) * 0.0229;

// Salário justo no clube: fora das três primeiras séries a folha é muito menor
const FATOR_SALARIO = { A: 1, B: 1, C: 1, D: 0.22 };
P.justo = (st, j, c = st.clubes[j.clube]) => (c?.exterior ? BFC.mundo.salario(j, c.fatorSalario) : BFC.salarioJusto(j) * (c ? FATOR_SALARIO[divDe(c)] : 1));

const rng = () => BFC.rng;
const novaMulta = (j) => Math.round(BFC.valorMercado(j) * 2.5);

// ---------- Início e migração ----------

function gerarEmpresarios(st) {
  st.empresarios = {};
  for (let k = 1; k <= 30; k++) {
    st.empresarios["e" + k] = {
      id: "e" + k,
      nome: rng().pick(BFC.nomes.primeiros) + " " + rng().pick(BFC.nomes.sobrenomes),
      ganancia: Math.round(BFC.limitar(rng().normal(50, 22), 5, 98)),
    };
  }
}

function contratoInicial(st, j, ate) {
  j.empresario = rng().pick(Object.keys(st.empresarios));
  const salario = Math.max(1, Math.round(P.justo(st, j) * BFC.limitar(rng().normal(1, 0.15), 0.6, 1.5)));
  j.contrato = { ate, salario, multa: Math.round(BFC.valorMercado(j) * (1.5 + rng().next() * 1.5)) };
  j.lesoesTotais = j.lesoesTotais || 0;
  j.afastado = j.afastado || 0;
}

P.iniciar = function (st, ano) {
  gerarEmpresarios(st);
  st.pes = { pend: [], leilao: [], livres: [], prox: 1, vermelhoDesde: null, avisoJulho: 0 };
  for (const j of Object.values(st.jogadores)) contratoInicial(st, j, ano + rng().int(0, 3));
};

// Jogadores gerados depois do início (base, reposição) já nascem com contrato
P.aoGerar = function (st, j) {
  if (st.pes) contratoInicial(st, j, st.ano + rng().int(1, 3));
};

// Saves da Fase 2: lesões passam de jogos para dias e todos ganham contrato
P.migrar = function (st) {
  if (st.pes) return;
  BFC.rng.semear(st.rng);
  for (const j of Object.values(st.jogadores)) j.lesao = (j.lesao || 0) * 5;
  P.iniciar(st, st.ano);
  st.versao = 3;
  st.rng = BFC.rng.s;
};

// ---------- Utilidades ----------

P.janela = function (st, idx = st.dataIdx) {
  const d = st.calendario[Math.min(idx, st.calendario.length - 1)]?.data;
  if (!d) return null;
  const md = d.slice(5);
  if (md <= "04-07") return "Janela de início de temporada, até 7 de abril";
  if (md >= "07-01" && md <= "07-31") return "Janela do meio do ano, em julho";
  return null;
};

P.empresario = (st, j) => st.empresarios[j.empresario];
P.perfilEmpresario = (e) => (e.ganancia < 35 ? "tranquilo" : e.ganancia < 65 ? "negociador" : "ganancioso");

// Salário que o jogador pede para ficar (destino = clube atual) ou para vir. Quem já ganha
// acima do justo pede para manter; o empresário ganancioso puxa até 25% (renovar) ou 33% (vir) acima.
P.salarioPedido = function (st, j, destino) {
  const e = P.empresario(st, j), justo = P.justo(st, j, destino);
  const fica = j.clube === destino.id;
  let s = fica ? Math.max(justo * (1 + e.ganancia / 400), j.contrato.salario) : Math.max(justo * (1 + e.ganancia / 300), j.contrato.salario * 1.1);
  if (j.querSair) s *= 1.3;
  const origem = j.clube && st.clubes[j.clube];
  if (origem && origem.id !== destino.id && destino.reputacao < origem.reputacao - 10) s *= 1.25;
  return Math.max(1, Math.round(s));
};

// Quanto o clube dono pede para vender: mais pelos três melhores do elenco, menos se está à venda
P.precoMinimo = function (st, j) {
  if (!st.jogadores[j.id]) return Math.round(BFC.valorMercado(j) * (j.contrato.ate <= st.ano ? 0.75 : j.aVenda ? 0.85 : 1.15) * BFC.nivel(st).preco * (1 - BFC.tecnico.negociacao(st)));
  const c = st.clubes[j.clube];
  const top3 = BFC.elencoDe(st, c).sort((a, b) => b.forca - a.forca).slice(0, 3).includes(j);
  return Math.round(BFC.valorMercado(j) * (1.1 + (top3 ? 0.4 : 0) - (j.aVenda ? 0.25 : 0)) * BFC.nivel(st).preco * (1 - BFC.tecnico.negociacao(st)));
};

P.comissao = (st, j, valor) => Math.round(valor * P.empresario(st, j).ganancia / 1000);

function mesesRestantes(st, j) {
  return Math.max(0, (j.contrato.ate - st.ano) * 12 + BFC.bastidores.mesesRestantes(st));
}

P.custoRescisao = (st, j) => (j.justaCausa ? 0 : Math.round(j.contrato.salario * mesesRestantes(st, j) * 0.5));

function novaPend(st, dados) {
  if (st.pes.pend.length >= MAX_PENDENCIAS) return;
  st.pes.pend.push({ id: "p" + st.pes.prox++, expira: st.dataIdx + 2, ...dados });
}

function reporBase(st, clube, pos) {
  const base = baseDoClube(clube) - 8;
  const j = BFC.gerarJogador(st, clube.id, pos, base, rng().int(17, 19));
  clube.jogadores.push(j.id);
  return j;
}

// Garante ao humano um elenco jogável: sobe garotos da base onde faltar gente
function garantirElenco(st) {
  const h = humanoDe(st), minimo = { GOL: 2, DEF: 5, MEI: 5, ATA: 3 };
  const elenco = BFC.elencoDe(st, h);
  for (const pos of BFC.POSICOES) {
    let n = elenco.filter((j) => j.pos === pos).length;
    while (n < minimo[pos] || (pos === "MEI" && h.jogadores.length < 18)) {
      const j = BFC.escola.emergencia(st, pos) || reporBase(st, h, pos);
      BFC.noticia(st, `Sem opções no elenco, o ${h.nomeCurto} sobe ${j.nome} (${BFC.fn(j)}, ${j.idade} anos) da base.`);
      n++;
    }
  }
}

function liberarPior(st, clube, pos) {
  const doPos = BFC.elencoDe(st, clube).filter((j) => j.pos === pos).sort((a, b) => a.forca - b.forca);
  if (doPos.length > 1) P.transferir(st, doPos[0], null);
}

// Move um jogador. destinoId null = fica livre e vai a leilão na janela.
P.transferir = function (st, j, destinoId, ate, salario) {
  const origem = j.clube && st.clubes[j.clube];
  if (origem) {
    origem.jogadores.splice(origem.jogadores.indexOf(j.id), 1);
    if (origem.titulares) origem.titulares = origem.titulares.map((id) => (id === j.id ? null : id)); // a vaga fica aberta
    j.exClube = origem.id;
  }
  st.pes.livres = st.pes.livres.filter((id) => id !== j.id);
  st.pes.leilao = st.pes.leilao.filter((l) => l.j !== j.id);
  st.pes.pend = st.pes.pend.filter((p) => p.j !== j.id);
  const fora = BFC.mundo.ehClube(destinoId) && !st.clubes[destinoId];
  if (fora) BFC.mundo.levar(st, j, destinoId);
  Object.assign(j, { aVenda: false, querSair: false, preContrato: null, aliciado: false, justaCausa: false });
  if (fora) {
    j.clube = destinoId;
  } else if (destinoId) {
    const d = st.clubes[destinoId];
    d.jogadores.push(j.id);
    j.clube = destinoId;
    j.contrato = { ate, salario, multa: novaMulta(j) };
    if (destinoId !== st.humano && d.jogadores.length > 28) liberarPior(st, d, j.pos);
  } else {
    j.clube = null;
    st.pes.livres.push(j.id);
  }
  if (origem && origem.id !== st.humano && origem.jogadores.length < 20) reporBase(st, origem, j.pos);
};

function apagar(st, j) {
  if (j.clube) P.transferir(st, j, null);
  st.pes.livres = st.pes.livres.filter((id) => id !== j.id);
  st.pes.leilao = st.pes.leilao.filter((l) => l.j !== j.id);
  delete st.jogadores[j.id];
}

function mapaForcas(st) {
  const m = new Map();
  for (const c of Object.values(st.clubes)) m.set(c.id, BFC.forcaClube(st, c));
  return m;
}

// Clubes da IA para os quais o jogador seria reforço e cabem no orçamento
function interessados(st, j, forcas, custo) {
  const lista = Object.values(st.clubes).filter((c) => {
    if (c.id === st.humano || c.id === j.clube || porte(ORCAMENTO, c) < custo || c.proibidoJanelas > 0) return false;
    const f = forcas.get(c.id);
    return j.forca >= f - 10 && j.forca <= f + 6;
  });
  return rng().embaralhar(lista);
}

// ---------- Ações do humano ----------

P.proporCompra = function (st, jid, valor, ate, pagarMulta) {
  let j = BFC.jogadorDe(st, jid);
  const h = humanoDe(st);
  if (!j || !j.clube || j.clube === h.id) return "Jogador indisponível.";
  if (!P.janela(st)) return "A janela de transferências está fechada.";
  if (h.proibidoJanelas > 0) return `O STJD proibiu o ${h.nomeCurto} de contratar por mais ${h.proibidoJanelas} janela(s).`;
  if (h.jogadores.length >= LIMITE_ELENCO) return `O elenco já tem ${LIMITE_ELENCO} jogadores. Libere alguém antes.`;
  const origem = BFC.clubeDe(st, j.clube);
  if (pagarMulta) valor = j.contrato.multa;
  const comissao = P.comissao(st, j, valor);
  if (valor + comissao > h.caixa) return `O caixa não cobre ${BFC.dinheiro(valor + comissao)} (valor mais comissão do empresário).`;
  if (!pagarMulta && valor < P.precoMinimo(st, j)) return `O ${origem.nomeCurto} recusa. Pede pelo menos ${BFC.dinheiro(P.precoMinimo(st, j))}.`;
  if (h.reputacao + 25 < origem.reputacao) return `${j.nome} não quer trocar o ${origem.nomeCurto} pelo ${h.nomeCurto}.`;
  const salario = P.salarioPedido(st, j, h);
  h.caixa -= valor + comissao;
  if (!st.jogadores[jid]) j = BFC.mundo.trazer(st, jid);
  P.transferir(st, j, h.id, ate, salario);
  BFC.noticia(st, `O ${h.nomeCurto} contrata ${j.nome}, do ${origem.nomeCurto}, por ${BFC.dinheiro(valor)}${pagarMulta ? " (multa rescisória)" : ""}.`);
  return `${j.nome} é do ${h.nomeCurto}: ${BFC.dinheiro(valor)}, comissão de ${BFC.dinheiro(comissao)} ao empresário, salário de ${BFC.dinheiro(salario)} por mês até ${ate}.`;
};

P.renovar = function (st, jid, ate) {
  const j = st.jogadores[jid], h = humanoDe(st);
  if (j.preContrato) return `${j.nome} já assinou pré-contrato com o ${st.clubes[j.preContrato].nomeCurto}.`;
  const salario = P.salarioPedido(st, j, h);
  j.contrato = { ate, salario, multa: novaMulta(j) };
  j.querSair = false;
  j.moral = Math.min(100, j.moral + 5);
  return `${j.nome} renova até ${ate}, com salário de ${BFC.dinheiro(salario)} por mês.`;
};

P.alternarVenda = function (st, jid) {
  const j = st.jogadores[jid];
  j.aVenda = !j.aVenda;
  if (j.aVenda) j.moral = Math.max(0, j.moral - 5);
};

// Vitrine: no começo de cada janela, os clubes da IA põem à venda quem sobra no elenco
P.renovarVitrine = function (st) {
  for (const c of Object.values(st.clubes)) {
    if (c.id === st.humano) continue;
    const elenco = BFC.elencoDe(st, c).sort((a, b) => b.forca - a.forca);
    for (const j of elenco) j.aVenda = false;
    if (!c.divisao && !c.exterior) continue;
    const pool = elenco.slice(6, -3);
    for (let k = rng().int(1, 3); k > 0 && pool.length; k--) pool.splice(rng().int(0, pool.length - 1), 1)[0].aVenda = true;
  }
};

// Procura compradores na hora: até três propostas, com desconto pela pressa
P.oferecer = function (st, jid) {
  const j = st.jogadores[jid];
  if (!P.janela(st)) return "A janela está fechada. Deixe o jogador à venda: as propostas chegam quando ela abrir.";
  if (j.preContrato) return `${j.nome} já tem pré-contrato com outro clube.`;
  if ((j.oferecido ?? -99) > st.dataIdx - 4 && j.oferecido <= st.dataIdx) return "Os clubes acabaram de responder. Tente de novo daqui a algumas datas.";
  BFC.rng.semear(st.rng);
  j.oferecido = st.dataIdx;
  j.aVenda = true;
  const forcas = mapaForcas(st), valor = BFC.valorMercado(j), n0 = st.pes.pend.length;
  const ja = new Set(st.pes.pend.filter((p) => p.j === jid).map((p) => p.clube));
  for (const c of interessados(st, j, forcas, valor * 0.7).filter((x) => !ja.has(x.id)).slice(0, 3)) {
    if (!rng().chance(0.7)) continue;
    const oferta = Math.min(porte(ORCAMENTO, c), Math.round(valor * (0.65 + 0.35 * rng().next()) * (1 + BFC.tecnico.negociacao(st))));
    novaPend(st, { tipo: "proposta", j: jid, clube: c.id, valor: oferta, texto: `O ${c.nomeCurto} oferece ${BFC.dinheiro(oferta)} por ${j.nome}.` });
  }
  for (const c of BFC.mundo.compradores(st, j, valor * 0.7).slice(0, 2)) {
    const oferta = Math.round(valor * (0.6 + 0.35 * rng().next()) * (1 + BFC.tecnico.negociacao(st)));
    novaPend(st, { tipo: "proposta", j: jid, clube: c.id, valor: oferta, texto: `O ${c.nomeCurto} (${c.pais}) oferece ${BFC.dinheiro(oferta)} por ${j.nome}.` });
  }
  st.rng = BFC.rng.s;
  const n = st.pes.pend.length - n0;
  return n ? `${n === 1 ? "Chegou 1 proposta" : `Chegaram ${n} propostas`} por ${j.nome}. Escolha na caixa de entrada.` : `Ninguém fez proposta por ${j.nome} agora. Ele fica à venda.`;
};

// Conversa particular: uma a cada cinco datas por jogador
P.CONVERSAS = { elogiar: "Elogiar", cobrar: "Cobrar", ouvir: "Ouvir" };
P.esperaConversa = (st, j) => (j.conversa != null && j.conversa <= st.dataIdx ? Math.max(0, j.conversa + 5 - st.dataIdx) : 0);
P.conversar = function (st, jid, tipo) {
  const j = st.jogadores[jid];
  if (P.esperaConversa(st, j)) return `Vocês conversaram há pouco. Espere ${P.esperaConversa(st, j)} data(s).`;
  j.conversa = st.dataIdx;
  if (tipo === "elogiar") { j.moral = Math.min(100, j.moral + 7); return `${j.nome} sai animado da conversa. Moral +7.`; }
  if (tipo === "cobrar") {
    j.moral = Math.max(0, j.moral - 4); j.disciplina = Math.min(99, j.disciplina + 3); j.prog = (j.prog || 0) + 0.1;
    return `${j.nome} entende o recado. Disciplina +3 e mais empenho no treino, moral −4.`;
  }
  BFC.rng.semear(st.rng);
  const fica = j.querSair && rng().chance(0.35 + j.moral / 250);
  st.rng = BFC.rng.s;
  j.moral = Math.min(100, j.moral + 4);
  if (fica) { j.querSair = false; return `${j.nome} se sente ouvido e não quer mais sair.`; }
  return j.querSair ? `${j.nome} agradece, mas ainda quer sair.` : `${j.nome} se sente ouvido. Moral +4.`;
};

P.rescindir = function (st, jid) {
  const j = st.jogadores[jid], h = humanoDe(st), custo = P.custoRescisao(st, j);
  if (custo > h.caixa) return `O caixa não cobre a rescisão (${BFC.dinheiro(custo)}).`;
  h.caixa -= custo;
  P.transferir(st, j, null);
  BFC.noticia(st, `O ${h.nomeCurto} rescinde com ${j.nome}${custo ? ` e paga ${BFC.dinheiro(custo)} em acordo` : " por justa causa"}.`);
  return `Contrato de ${j.nome} rescindido.`;
};

P.darLance = function (st, jid, valor) {
  const lote = st.pes.leilao.find((l) => l.j === jid), h = humanoDe(st);
  if (!lote) return "Este leilão já terminou.";
  if (valor < lote.minimo) return `O lance mínimo é ${BFC.dinheiro(lote.minimo)}.`;
  if (valor > h.caixa) return "O caixa não cobre esse lance.";
  lote.lance = valor;
  return `Lance de ${BFC.dinheiro(valor)} registrado. O leilão fecha depois de ${BFC.dataBRp(st.calendario[lote.fecha]?.data)}.`;
};

BFC.dataBRp = (iso) => (iso ? iso.split("-").reverse().join("/") : "fim da janela");

// ---------- Pendências: propostas, aumentos e disciplina ----------

const DISCIPLINA = {
  multar: "Multar",
  afastar: "Afastar por duas semanas",
  relevar: "Relevar",
};

P.responder = function (st, pid, opcao) {
  const p = st.pes.pend.find((x) => x.id === pid);
  if (!p) return null;
  BFC.rng.semear(st.rng);
  st.pes.pend = st.pes.pend.filter((x) => x !== p);
  const j = st.jogadores[p.j], h = humanoDe(st), e = j && P.empresario(st, j);
  let msg = "";
  if (!j || j.clube !== h.id) msg = "O jogador não está mais no clube.";
  else if (p.tipo === "proposta") {
    const comprador = BFC.clubeDe(st, p.clube);
    if (opcao === "aceitar") {
      h.caixa += p.valor;
      P.transferir(st, j, comprador.id, st.ano + rng().int(1, 3), Math.round(P.justo(st, j, comprador)));
      BFC.noticia(st, `${j.nome} é vendido ao ${comprador.nomeCurto} por ${BFC.dinheiro(p.valor)}.`);
      msg = `Venda fechada: ${BFC.dinheiro(p.valor)} entram no caixa.`;
    } else {
      msg = `Proposta do ${comprador.nomeCurto} recusada.`;
      if (e.ganancia > 65 && rng().chance(0.5)) {
        j.querSair = true;
        j.moral = Math.max(0, j.moral - 15);
        BFC.noticia(st, `O empresário ${e.nome} diz que ${j.nome} quer sair do ${h.nomeCurto}.`);
        msg += ` O empresário ${e.nome} não gostou: ${j.nome} agora quer sair.`;
      }
    }
  } else if (p.tipo === "aumento") {
    if (opcao === "aceitar") {
      j.contrato.salario = p.valor;
      j.moral = Math.min(100, j.moral + 10);
      msg = `${j.nome} passa a ganhar ${BFC.dinheiro(p.valor)} por mês.`;
    } else {
      j.moral = Math.max(0, j.moral - 20);
      msg = `${j.nome} fica insatisfeito com a recusa.`;
      if (e.ganancia > 65 && rng().chance(0.4)) {
        j.querSair = true;
        BFC.noticia(st, `Insatisfeito com o salário, ${j.nome} pede para deixar o ${h.nomeCurto}.`);
        msg += " O empresário já fala em saída.";
      }
    }
  } else if (p.tipo === "disciplina") {
    if (opcao === "multar") {
      j.moral = Math.max(0, j.moral - 10);
      j.disciplina = Math.min(99, j.disciplina + 4);
      h.caixa += Math.round(j.contrato.salario * 0.35);
      msg = `${j.nome} é multado em um terço do salário.`;
    } else if (opcao === "afastar") {
      j.afastado = 14;
      j.moral = Math.max(0, j.moral - 15);
      j.disciplina = Math.min(99, j.disciplina + 7);
      msg = `${j.nome} fica afastado por duas semanas.`;
    } else {
      j.moral = Math.min(100, j.moral + 5);
      j.disciplina = Math.max(1, j.disciplina - 3);
      for (const o of BFC.elencoDe(st, h)) if (o !== j) o.moral = Math.max(0, o.moral - 1);
      msg = `O caso de ${j.nome} fica por isso mesmo. Parte do elenco não gostou.`;
    }
  }
  st.rng = BFC.rng.s;
  return msg;
};

P.DISCIPLINA = DISCIPLINA;

const PADRAO = { proposta: "recusar", aumento: "recusar", disciplina: "relevar" };

// ---------- Eventos fora de campo (só no elenco do humano, menos a morte súbita) ----------

function escandalo(st, texto) {
  const h = humanoDe(st);
  h.reputacao = Math.max(0, h.reputacao - 2);
  BFC.noticia(st, texto);
  if (h.patrocinio?.tipo === "limpo" && rng().chance(0.1)) {
    BFC.noticia(st, `Incomodada com os escândalos, a ${h.patrocinio.casa} encerra o patrocínio do ${h.nomeCurto}.`);
    h.patrocinio = null;
  }
}

function lesaoTreino(st, j) {
  const f = rng().pesado([[7, 14, 5], [15, 35, 3], [36, 84, 1]], (x) => x[2]);
  const dias = Math.max(1, Math.round(rng().int(f[0], f[1]) * BFC.carreira.fatorLesao(st, j)));
  j.lesao = Math.max(j.lesao, dias);
  j.lesoesTotais = (j.lesoesTotais || 0) + 1;
  return dias;
}

BFC.textoLesao = (dias) => (dias <= 6 ? "fica fora por alguns dias" : `fica fora por cerca de ${Math.round(dias / 7)} semana${dias >= 11 ? "s" : ""}`);

function eventosDoElenco(st, goleada) {
  const h = humanoDe(st), elenco = BFC.elencoDe(st, h), tit = new Set(h.titulares || []);
  const vermelho = h.caixa < 0, psico = BFC.carreira.fatorEventos(st) * BFC.nivel(st).eventos, medico = BFC.carreira.fatorLesaoTreino(st) * BFC.nivel(st).eventos;
  // Jogadores reais só sofrem lesões em treino: farra, brigas, vida pessoal e apostas ficam com os fictícios
  for (const j of elenco) {
    const indis = (100 - j.disciplina) / 100;
    if (!j.real && rng().chance(REGRAS_PES.farra * indis * (goleada ? 2 : 1) * psico)) {
      j.forma = Math.max(30, j.forma - rng().int(15, 30));
      if (rng().chance(0.25)) escandalo(st, `Fotos de ${j.nome} numa balada de madrugada circulam nas redes. A torcida do ${h.nomeCurto} cobra o elenco.`);
      if (rng().chance(0.45)) novaPend(st, { tipo: "disciplina", j: j.id, texto: `${j.nome} chegou atrasado ao treino depois de uma noitada.` });
      else BFC.noticia(st, `${j.nome} aparece cansado no treino depois de uma noite fora.`);
      continue;
    }
    const ficticios = elenco.filter((o) => o !== j && !o.real);
    if (!j.real && ficticios.length && j.moral < 35 && !tit.has(j.id) && rng().chance(REGRAS_PES.briga * psico)) {
      const outro = rng().pick(ficticios);
      novaPend(st, { tipo: "disciplina", j: j.id, texto: `Insatisfeito com a reserva, ${j.nome} discute e troca empurrões com ${outro.nome} no treino.` });
      if (rng().chance(0.25)) {
        const dias = lesaoTreino(st, outro);
        BFC.noticia(st, `${outro.nome} se machuca na confusão do treino e ${BFC.textoLesao(dias)}.`);
      }
      continue;
    }
    if (j.lesao === 0 && rng().chance(REGRAS_PES.lesaoTreino * j.propLesao * (j.forma < 60 ? 2 : 1) * medico * BFC.treino.fatorLesao(st))) {
      const dias = lesaoTreino(st, j);
      BFC.noticia(st, `${j.nome} se lesiona no treino e ${BFC.textoLesao(dias)}.`);
      continue;
    }
    if (!j.real && rng().chance(REGRAS_PES.problemaPessoal * psico)) {
      j.moral = Math.max(0, j.moral - 25);
      BFC.noticia(st, `${j.nome} passa por um problema familiar e pede compreensão. O clube oferece apoio.`);
      continue;
    }
    // Abordagem de apostadores: jogador indisciplinado e com aperto financeiro aceita, sem você saber
    if (!j.real && !j.aliciado && j.disciplina < 35 && (vermelho || j.contrato.salario < P.justo(st, j) * 0.8) && rng().chance(REGRAS_PES.aliciamento)) {
      j.aliciado = true;
    }
    if (j.aliciado && rng().chance(REGRAS_PES.flagrante)) {
      j.aliciado = false;
      j.afastado = 180;
      j.justaCausa = true;
      h.suspeita = BFC.limitar(h.suspeita + 3, 0, 100);
      escandalo(st, `Escândalo: ${j.nome}, do ${h.nomeCurto}, é flagrado combinando lances com apostadores. O STJD o suspende por seis meses.`);
    }
  }
}

function morteSubita(st) {
  const ids = Object.keys(st.jogadores).filter((id) => !st.jogadores[id].real); // nunca um jogador real
  if (!rng().chance(ids.length / (REGRAS_PES.morteUmEm * DATAS_TEMPORADA))) return;
  const j = st.jogadores[rng().pick(ids)], c = j.clube && st.clubes[j.clube];
  if (!c) return apagar(st, j);
  let texto = `Luto no futebol: ${j.nome}, ${POS_NOME[j.pos]} do ${c.nomeCurto}, morreu aos ${j.idade} anos após um mal súbito. O clube decretou luto oficial.`;
  if (c.id === st.humano) {
    const seguro = Math.round(BFC.valorMercado(j) * 0.5);
    c.caixa += seguro;
    c.reputacao = Math.min(100, c.reputacao + 2);
    const luto = Math.round(25 * (1 - 0.5 * BFC.carreira.q(st, "psicologo")));
    for (const o of BFC.elencoDe(st, c)) o.moral = Math.max(0, o.moral - luto);
    texto += ` O seguro cobre ${BFC.dinheiro(seguro)}. O elenco está abalado e a torcida presta homenagens.`;
  }
  BFC.noticia(st, texto);
  apagar(st, j);
}

// ---------- Mercado a cada data ----------

function ofertasRecebidas(st, forcas) {
  const h = humanoDe(st);
  for (const j of BFC.elencoDe(st, h)) {
    if (st.pes.pend.some((p) => p.j === j.id) || j.afastado > 0) continue;
    const cob = j.cobica && j.cobica.ate >= st.dataIdx ? st.clubes[j.cobica.clube] : null;
    if (!rng().chance(REGRAS_PES.propostaPorJogador * (j.aVenda ? 6 : 1) * (j.querSair ? 3 : 1) * (cob ? 5 : 1))) continue;
    const valor = BFC.valorMercado(j);
    const oferta = Math.round(valor * ((j.aVenda ? 0.7 : 0.9) + 0.35 * rng().next()) * (1 + BFC.tecnico.negociacao(st)));
    const comprador = cob && cob.id !== st.humano && porte(ORCAMENTO, cob) >= oferta ? cob : interessados(st, j, forcas, oferta)[0] || BFC.mundo.compradores(st, j, oferta)[0];
    if (!comprador) continue;
    // Quem pode paga a multa e leva sem negociar
    if (!j.aVenda && st.clubes[comprador.id] && j.contrato.multa <= porte(ORCAMENTO, comprador) && rng().chance(0.15)) {
      h.caixa += j.contrato.multa;
      BFC.noticia(st, `O ${comprador.nomeCurto} paga a multa rescisória de ${BFC.dinheiro(j.contrato.multa)} e leva ${j.nome} do ${h.nomeCurto}.`);
      P.transferir(st, j, comprador.id, st.ano + rng().int(1, 3), Math.round(P.justo(st, j, comprador)));
      continue;
    }
    novaPend(st, { tipo: "proposta", j: j.id, clube: comprador.id, valor: oferta, texto: `O ${comprador.nomeCurto} oferece ${BFC.dinheiro(oferta)} por ${j.nome}.` });
  }
}

// As ligas de fora em jogo negociam entre si; os clubes daqui, também
function mercadoIA(st, forcas) {
  const podem = Object.values(st.clubes).filter((c) => c.id !== st.humano && !(c.proibidoJanelas > 0)), deFora = podem.filter((c) => c.exterior), ids = Object.keys(st.jogadores);
  negociarEntre(st, forcas, podem.filter((c) => c.divisao), ids.filter((id) => !st.clubes[st.jogadores[id].clube]?.exterior), REGRAS_PES.transferenciasIAPorData);
  if (deFora.length) negociarEntre(st, forcas, deFora, ids.filter((id) => st.clubes[st.jogadores[id].clube]?.exterior), 1);
}
function negociarEntre(st, forcas, clubes, ids, vezes) {
  for (let k = 0; k < vezes; k++) {
    const comprador = rng().pesado(clubes, (c) => ({ A: 4, B: 2, C: 1, D: 0.5 })[divDe(c)]);
    const pos = rng().pick(BFC.POSICOES);
    const pior = Math.min(99, ...BFC.elencoDe(st, comprador).filter((j) => j.pos === pos).map((j) => j.forca));
    let alvo = null;
    for (let t = 0; t < 80 && !alvo; t++) {
      const j = st.jogadores[rng().pick(ids)];
      if (!j || !j.clube || j.clube === comprador.id || j.clube === st.humano || j.pos !== pos) continue;
      if (j.forca < pior + 4 || j.forca > forcas.get(comprador.id) + 8) continue;
      if (BFC.valorMercado(j) > porte(ORCAMENTO, comprador)) continue;
      alvo = j;
    }
    if (!alvo) continue;
    const origem = st.clubes[alvo.clube], preco = BFC.valorMercado(alvo);
    P.transferir(st, alvo, comprador.id, st.ano + rng().int(1, 3), Math.round(P.justo(st, alvo, comprador)));
    if (divDe(comprador) === "A" && rng().chance(0.4)) {
      BFC.noticia(st, `Mercado: o ${comprador.nomeCurto} contrata ${alvo.nome} (${BFC.fn(alvo)}), do ${origem.nomeCurto}, por ${BFC.dinheiro(preco)}.`);
    }
  }
}

function abrirLotes(st, idx) {
  if (!P.janela(st, idx)) return;
  for (const id of st.pes.livres.slice()) {
    if (st.pes.leilao.some((l) => l.j === id)) continue;
    const j = st.jogadores[id];
    // Veteranos e quem não teria mercado no recorte encerram a carreira ou vão para fora
    if (j.forca < 50 || j.idade > 33) { apagar(st, j); continue; }
    st.pes.leilao.push({ j: id, minimo: Math.max(10, Math.round(BFC.valorMercado(j) * 0.1)), fecha: idx + 2, lance: 0 });
  }
}

// Fecha um lote: o humano leva se o lance dele for o maior; senão vai para o melhor lance da IA
function fecharLote(st, lote, forcas) {
  const j = st.jogadores[lote.j], h = humanoDe(st);
  if (!j || j.clube) return;
  const valor = BFC.valorMercado(j);
  let maior = lote.lance >= lote.minimo && lote.lance <= h.caixa && h.jogadores.length < LIMITE_ELENCO && !(h.proibidoJanelas > 0) ? lote.lance : 0;
  let vencedor = maior ? h : null;
  for (const c of interessados(st, j, forcas, lote.minimo).filter((c) => c.jogadores.length < 26).slice(0, 3)) {
    const lance = Math.round(Math.min(porte(ORCAMENTO, c), valor * (0.12 + rng().next() * 0.4)));
    if (lance >= lote.minimo && lance > maior) { maior = lance; vencedor = c; }
  }
  if (vencedor === h) {
    const salario = P.salarioPedido(st, j, h);
    h.caixa -= maior;
    P.transferir(st, j, h.id, st.ano + 1, salario);
    BFC.noticia(st, `Leilão: o ${h.nomeCurto} arremata ${j.nome} por ${BFC.dinheiro(maior)} em luvas.`);
    return;
  }
  if (lote.lance) BFC.noticia(st, `Leilão: você perde ${j.nome}${vencedor ? ` para o ${vencedor.nomeCurto}, que deu ${BFC.dinheiro(maior)}` : ""}.`);
  if (vencedor) P.transferir(st, j, vencedor.id, st.ano + rng().int(0, 2), Math.round(P.justo(st, j, vencedor)));
  else if ((j.leiloes = (j.leiloes || 0) + 1) >= 2) apagar(st, j); // sem interessados: deixa o futebol do recorte
}

// Contratos no último semestre: outros clubes oferecem pré-contrato
function preContratos(st, forcas) {
  const h = humanoDe(st), d = st.calendario[st.dataIdx].data;
  if (d.slice(5, 7) < "07") return;
  const finais = BFC.elencoDe(st, h).filter((j) => j.contrato.ate <= st.ano);
  if (st.pes.avisoJulho !== st.ano && finais.length) {
    st.pes.avisoJulho = st.ano;
    BFC.noticia(st, `${finais.length} jogador(es) do ${h.nomeCurto} entram nos últimos seis meses de contrato e podem assinar com outro clube. Renove no Mercado.`);
  }
  for (const j of finais) {
    if (j.preContrato || !rng().chance(REGRAS_PES.preContrato)) continue;
    const c = interessados(st, j, forcas, 0)[0];
    if (!c) continue;
    j.preContrato = c.id;
    BFC.noticia(st, `${j.nome} assina pré-contrato com o ${c.nomeCurto} e deixa o ${h.nomeCurto} ao fim da temporada.`);
  }
}

// Três meses de salário atrasado liberam o jogador na Justiça
function atrasos(st) {
  const h = humanoDe(st), hoje = st.calendario[st.dataIdx].data;
  if (h.caixa >= 0) { st.pes.vermelhoDesde = null; st.pes.avisoAtraso = false; return; }
  if (!st.pes.vermelhoDesde) st.pes.vermelhoDesde = hoje;
  const dias = (new Date(hoje) - new Date(st.pes.vermelhoDesde)) / 864e5;
  if (dias >= 60 && !st.pes.avisoAtraso) {
    st.pes.avisoAtraso = true;
    BFC.noticia(st, `Salários atrasados há dois meses no ${h.nomeCurto}. Advogados dos jogadores falam em ir à Justiça.`);
  }
  if (dias < 90 || !rng().chance(REGRAS_PES.justicaPorData)) return;
  // Um por vez, de preferência entre os mais bem pagos
  const j = rng().pick(BFC.elencoDe(st, h).sort((a, b) => b.contrato.salario - a.contrato.salario).slice(0, 8));
  BFC.noticia(st, `Com salários atrasados há mais de três meses, ${j.nome} ganha na Justiça a rescisão com o ${h.nomeCurto}.`);
  P.transferir(st, j, null);
}

function pedidosDeAumento(st) {
  const h = humanoDe(st);
  for (const j of BFC.elencoDe(st, h)) {
    if (j.moral < 58 || j.jogos < 4 || j.contrato.salario >= P.justo(st, j) * 1.1) continue;
    if (st.pes.pend.some((p) => p.j === j.id) || !rng().chance(REGRAS_PES.pedidoAumento)) continue;
    const valor = Math.round(Math.max(j.contrato.salario * 1.2, P.salarioPedido(st, j, h)));
    novaPend(st, { tipo: "aumento", j: j.id, valor, texto: `Em boa fase, ${j.nome} pede aumento: de ${BFC.dinheiro(j.contrato.salario)} para ${BFC.dinheiro(valor)} por mês.` });
  }
}

P.aoFimDaData = function (st, idx) {
  const h = humanoDe(st), data = st.calendario[idx];
  const meu = data.jogos.map((id) => st.jogos[id]).find((g) => g.casa === st.humano || g.fora === st.humano);
  const goleada = meu && (meu.casa === st.humano ? meu.gc - meu.gf : meu.gf - meu.gc) >= 3;
  eventosDoElenco(st, goleada);
  if (meu && rng().chance(0.12)) {
    const suspeito = BFC.elencoDe(st, h).find((j) => j.aliciado && (h.titulares || []).includes(j.id));
    if (suspeito) BFC.noticia(st, `Torcedores estranham a atuação apagada de ${suspeito.nome}, que errou lances simples.`);
  }
  morteSubita(st);

  const aberta = P.janela(st, idx);
  const forcas = mapaForcas(st);
  if (aberta) {
    ofertasRecebidas(st, forcas);
    mercadoIA(st, forcas);
    for (const lote of st.pes.leilao.filter((l) => l.fecha <= idx)) fecharLote(st, lote, forcas);
    st.pes.leilao = st.pes.leilao.filter((l) => l.fecha > idx && st.jogadores[l.j] && !st.jogadores[l.j].clube);
    if (!P.janela(st, idx + 1)) {
      // A janela fecha: resolve o que falta; quem sobrar sem clube deixa o futebol do recorte
      for (const lote of st.pes.leilao) fecharLote(st, lote, forcas);
      st.pes.leilao = [];
      for (const id of st.pes.livres.slice()) apagar(st, st.jogadores[id]);
      BFC.noticia(st, "Fecha a janela de transferências.");
      for (const c of Object.values(st.clubes)) if (c.proibidoJanelas > 0) c.proibidoJanelas--;
    } else {
      abrirLotes(st, idx + 1);
    }
  } else if (P.janela(st, idx + 1)) {
    abrirLotes(st, idx + 1);
    P.renovarVitrine(st);
    BFC.noticia(st, "Abre a janela de transferências. Veja o Mercado.");
  }
  preContratos(st, forcas);
  atrasos(st);
  pedidosDeAumento(st);
  for (const p of st.pes.pend.filter((x) => x.expira <= idx)) {
    const msg = P.responder(st, p.id, PADRAO[p.tipo]);
    if (msg && p.tipo !== "disciplina") BFC.noticia(st, `Sem resposta a tempo: ${msg}`);
  }
  garantirElenco(st);
};

// ---------- Virada de temporada ----------

// Chamado antes do envelhecimento: contratos vencidos, pré-contratos, renovações da IA
P.aoFimTemporada = function (st) {
  const ano = st.ano, h = humanoDe(st);
  st.pes.pend = [];
  st.pes.leilao = [];
  for (const id of st.pes.livres.slice()) {
    const j = st.jogadores[id];
    if (j.idade >= 33) apagar(st, j);
  }
  const saidas = [];
  for (const j of Object.values(st.jogadores)) {
    if (!j.clube || j.contrato.ate > ano) continue;
    if (j.preContrato) {
      const destino = j.preContrato;
      if (j.clube === h.id) saidas.push(`${j.nome} (pré-contrato com o ${st.clubes[destino].nomeCurto})`);
      P.transferir(st, j, destino, ano + rng().int(1, 3), Math.round(P.justo(st, j, st.clubes[destino])));
    } else if (j.clube === h.id) {
      saidas.push(`${j.nome} (fim de contrato)`);
      P.transferir(st, j, null);
    } else if (rng().chance(REGRAS_PES.renovacaoIA)) {
      j.contrato = { ate: ano + rng().int(1, 3), salario: Math.max(1, Math.round(P.justo(st, j))), multa: novaMulta(j) };
    } else {
      P.transferir(st, j, null);
    }
  }
  if (saidas.length) BFC.noticia(st, `Deixam o ${h.nomeCurto}: ${saidas.join(", ")}.`);
  return saidas;
};

P.aoIniciarTemporada = function (st) {
  P.renovarVitrine(st);
  garantirElenco(st);
  abrirLotes(st, 0);
};
