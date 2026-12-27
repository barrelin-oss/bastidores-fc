// Bastidores FC — uso privado, estudo. Não distribuir.
// Vida do técnico: prêmios por vitória e meta, publicidade, bens, cursos, equipe pessoal, ações com o elenco e aplicações.
// O dinheiro sai de st.tecnico.bolso (R$ mil) e acompanha o técnico de clube em clube. Marcas e cursos são fictícios.
// Usa divDe e humanoDe de bastidores.js, SALARIO_TECNICO de carreira.js e rng de pessoas.js.
var BFC = window.BFC || (window.BFC = {});
(function () {
  const K = (BFC.tecnico = {});

  // Editáveis no Laboratório
  const REGRAS = (K.REGRAS = {
    vitoria: 0.06,              // prêmio por vitória, em salários mensais do técnico
    empateFora: 0.02,
    metaCumprida: 3,            // em salários
    aumentoMinimo: 0.1, aumentoMaximo: 0.35, // quanto uma oferta de outro clube melhora o salário
    tetoSalario: 1.8,           // máximo que um clube paga, × a média da divisão
    assinaturaMin: 0.5, assinaturaMax: 2, // bônus de assinatura, em salários
    acesso: 5,
    tituloEstadual: 2,
    tituloNacional: 10,
    publicidadePorData: 0.03,   // chance de proposta por data
    publicidadeValor: 0.35,     // por mês, em salários, × reputação e prestígio
    revenda: 0.7,               // fração do preço ao vender um bem
    leituraPorNivel: 0.008,     // rendimento no jogo por nível do curso
    analista: 0.008,
    premioExtra: 0.02,          // rendimento a mais no jogo com prêmio do próprio bolso
    treinoPorNivel: 0.08,
    negociacaoPorNivel: 0.03,
    intervaloAcoes: 5,          // datas entre duas ações do mesmo tipo
  });

  K.BENS = {
    relogio: { nome: "Relógio de luxo", custo: 60, prestigio: 2, mes: 0 },
    carro: { nome: "Carro esportivo", custo: 350, prestigio: 6, mes: 3 },
    apartamento: { nome: "Apartamento na cidade", custo: 900, prestigio: 10, mes: 4 },
    praia: { nome: "Casa de praia", custo: 2200, prestigio: 16, mes: 9 },
    barco: { nome: "Lancha", custo: 4500, prestigio: 20, mes: 25 },
    mansao: { nome: "Mansão com campo", custo: 9000, prestigio: 30, mes: 40 },
  };
  K.CURSOS = {
    leitura: { nome: "Leitura de jogo", efeito: "O time rende mais em campo.", custo: 60 },
    treino: { nome: "Métodos de treino", efeito: "O elenco evolui mais depressa no treino.", custo: 50 },
    grupo: { nome: "Gestão de grupo", efeito: "A moral do elenco se estabiliza mais alta.", custo: 40 },
    negociacao: { nome: "Negociação", efeito: "Clubes pedem menos pelos jogadores e pagam mais pelos seus.", custo: 50 },
    comunicacao: { nome: "Comunicação", efeito: "Resultados ruins pesam menos com a diretoria.", custo: 35 },
  };
  const NIVEL_CURSO = [1, 4, 12]; // multiplica o custo a cada nível
  K.EQUIPE = {
    analista: { nome: "Analista de desempenho", efeito: "O time rende um pouco mais em todo jogo.", salario: 0.12 },
    preparador: { nome: "Preparador mental", efeito: "Moral do elenco mais alta.", salario: 0.08 },
    assessor: { nome: "Assessor de imprensa", efeito: "Mais publicidade e pagamento melhor.", salario: 0.07 },
  };
  K.ACOES = {
    premio: { nome: "Prêmio extra pela vitória", desc: "Você promete dinheiro do próprio bolso. O time rende 2% a mais no próximo jogo.", custo: 0.25 },
    churrasco: { nome: "Churrasco com o elenco", desc: "Moral +6 para todos.", custo: 0.15 },
    recuperacao: { nome: "Dia de spa e fisioterapia", desc: "Forma +10 para todos.", custo: 0.2 },
    social: { nome: "Projeto social no bairro", desc: "Sua reputação sobe 1 ponto e a confiança da diretoria, 2.", custo: 0.5 },
  };
  K.APLICACOES = {
    segura: { nome: "Renda fixa", desc: "Rende 0,8% ao mês, sem risco.", mes: () => 0.008 },
    acoes: { nome: "Fundo de ações", desc: "Rende em média 1,3% ao mês, mas pode cair.", mes: (r) => BFC.limitar(r.normal(0.013, 0.05), -0.15, 0.18) },
    negocio: { nome: "Restaurante em sociedade", desc: "Pode render bem ou dar prejuízo no mês. Seu prestígio ajuda.", mes: (r, p) => BFC.limitar(r.normal(0.01 + p / 6000, 0.03), -0.08, 0.12) },
  };
  const MARCAS = ["Café Serra Alta", "Tênis Rumo", "Banco Horizonte", "Refrigerante Frutaí", "Móveis Bela Casa", "Telefonia Ponte", "Relógios Marco"];

  K.de = function (st) {
    const t = st.tecnico;
    t.bolso = t.bolso ?? 0;
    return (t.vida = t.vida || { bens: [], cursos: {}, cursando: null, equipe: [], aplic: {}, usos: {}, publicidade: null, ofertas: [], premio: false, extrato: [], ganho: 0, prox: 1 });
  };
  // Só leitura: o efeito existe apenas para o clube do humano
  const vidaDe = (st) => st.tecnico.vida || null;

  // O acordo guarda quanto o clube paga acima ou abaixo da média da divisão; subir de divisão sobe o salário junto
  const dec = (x) => Math.max(1, Math.round(x)); // milhares inteiros, como aparecem na tela
  K.salario = (st) => dec(porte(SALARIO_TECNICO, humanoDe(st)) * (st.tecnico.acordo?.clube === st.humano ? st.tecnico.acordo.fator : 1));
  K.fatorMercado = (c) => BFC.limitar(Math.pow(BFC.bastidores.pesoReputacao(c), 0.4), 0.8, 1.3);
  const tetoSalario = (c) => porte(SALARIO_TECNICO, c) * REGRAS.tetoSalario;
  // Só procura você quem consegue pagar mais do que o clube de hoje
  K.podePagar = (st, c) => tetoSalario(c) >= K.salario(st) * (1 + REGRAS.aumentoMinimo);
  // Preenche salário e bônus de uma oferta. sorte vai de 0 a 1; ofertas de saves antigos usam o meio
  K.completarOferta = function (st, p, sorte = 0.5) {
    if (p.salario != null) return p;
    const c = BFC.clubeDe(st, p.clube), aumento = REGRAS.aumentoMinimo + (REGRAS.aumentoMaximo - REGRAS.aumentoMinimo) * sorte;
    const mercado = porte(SALARIO_TECNICO, c) * K.fatorMercado(c);
    p.salario = dec(Math.max(mercado, Math.min(tetoSalario(c), K.salario(st) * (1 + aumento))));
    p.assinatura = dec(p.salario * (REGRAS.assinaturaMin + (REGRAS.assinaturaMax - REGRAS.assinaturaMin) * sorte));
    return p;
  };
  // Vale a partir de agora: chamado quando o técnico assume um clube
  K.assinar = function (st, salario) {
    const c = humanoDe(st);
    st.tecnico.acordo = { clube: c.id, fator: salario != null ? salario / porte(SALARIO_TECNICO, c) : K.fatorMercado(c) };
  };
  K.salarioDe = (c) => dec(porte(SALARIO_TECNICO, c) * K.fatorMercado(c)); // oferta para técnico sem clube
  K.premioVitoria = (salario) => dec(REGRAS.vitoria * salario);
  K.prestigio = (st) => (vidaDe(st)?.bens || []).reduce((s, b) => s + (K.BENS[b]?.prestigio || 0), 0);
  K.estilo = (p) => (p >= 70 ? "Celebridade" : p >= 35 ? "Alto padrão" : p >= 15 ? "Confortável" : p > 0 ? "Começando a aparecer" : "Discreto");

  function mover(st, valor, texto) {
    const v = K.de(st);
    valor = Math.round(valor * 10) / 10;
    st.tecnico.bolso = Math.round((st.tecnico.bolso + valor) * 10) / 10;
    if (valor > 0) v.ganho += valor;
    v.extrato.unshift({ data: st.calendario?.[Math.min(st.dataIdx ?? 0, st.calendario.length - 1)]?.data || "", valor, texto });
    v.extrato.length = Math.min(v.extrato.length, 30);
    return valor;
  }
  K.mover = mover;
  const semDinheiro = (st, custo) => (custo > st.tecnico.bolso ? `Falta dinheiro: custa ${BFC.dinheiro(custo)} e você tem ${BFC.dinheiro(st.tecnico.bolso)}.` : null);

  // ---------- Efeitos ----------

  const nivelCurso = (st, c) => vidaDe(st)?.cursos[c] || 0;
  const tem = (st, e) => !!vidaDe(st)?.equipe.includes(e);
  K.nivelCurso = nivelCurso;
  K.bonus = (st, clube) => (clube.id !== st.humano ? 1 : 1 + REGRAS.leituraPorNivel * nivelCurso(st, "leitura") + (tem(st, "analista") ? REGRAS.analista : 0) + (vidaDe(st)?.premio ? REGRAS.premioExtra : 0));
  K.moral = (st) => 3 * nivelCurso(st, "grupo") + (tem(st, "preparador") ? 4 : 0);
  K.fatorTreino = (st) => 1 + REGRAS.treinoPorNivel * nivelCurso(st, "treino");
  K.negociacao = (st) => REGRAS.negociacaoPorNivel * nivelCurso(st, "negociacao");
  K.fatorPressao = (st) => 1 - 0.1 * nivelCurso(st, "comunicacao");
  K.fatorPropostas = (st) => 1 + K.prestigio(st) / 100;

  // ---------- Compras ----------

  K.comprarBem = function (st, id) {
    const v = K.de(st), b = K.BENS[id];
    if (v.bens.includes(id)) return "Você já tem.";
    const falta = semDinheiro(st, b.custo);
    if (falta) return falta;
    mover(st, -b.custo, b.nome);
    v.bens.push(id);
    return `${b.nome} é seu. Prestígio +${b.prestigio}.`;
  };
  K.venderBem = function (st, id) {
    const v = K.de(st), b = K.BENS[id];
    if (!v.bens.includes(id)) return null;
    v.bens = v.bens.filter((x) => x !== id);
    return `${b.nome} vendido por ${BFC.dinheiro(mover(st, b.custo * REGRAS.revenda, `Venda: ${b.nome}`))}.`;
  };

  K.custoCurso = (st, id) => { const n = nivelCurso(st, id); return n >= 3 ? null : K.CURSOS[id].custo * NIVEL_CURSO[n]; };
  K.cursar = function (st, id) {
    const v = K.de(st), custo = K.custoCurso(st, id);
    if (custo == null) return "Você já está no nível máximo.";
    if (v.cursando) return "Termine o curso atual antes de começar outro.";
    const falta = semDinheiro(st, custo);
    if (falta) return falta;
    mover(st, -custo, `Curso: ${K.CURSOS[id].nome}`);
    v.cursando = { id, meses: nivelCurso(st, id) + 1 };
    return `Matrícula feita em ${K.CURSOS[id].nome}. Fica pronto em ${v.cursando.meses === 1 ? "1 mês" : v.cursando.meses + " meses"}.`;
  };

  K.custoEquipe = (st, id) => Math.max(1, Math.round(K.EQUIPE[id].salario * K.salario(st)));
  K.alternarEquipe = function (st, id) {
    const v = K.de(st), e = K.EQUIPE[id];
    if (v.equipe.includes(id)) { v.equipe = v.equipe.filter((x) => x !== id); return `${e.nome} deixa a sua equipe.`; }
    const falta = semDinheiro(st, K.custoEquipe(st, id));
    if (falta) return falta;
    v.equipe.push(id);
    return `${e.nome} entra na sua equipe por ${BFC.dinheiro(K.custoEquipe(st, id))} por mês.`;
  };

  // ---------- Ações com o elenco ----------

  K.custoAcao = (st, id) => Math.max(1, Math.round(K.ACOES[id].custo * K.salario(st)));
  K.esperaAcao = (st, id) => Math.max(0, (vidaDe(st)?.usos[id] ?? -99) + REGRAS.intervaloAcoes - st.dataIdx);
  K.agir = function (st, id) {
    const v = K.de(st), a = K.ACOES[id], custo = K.custoAcao(st, id), falta = semDinheiro(st, custo);
    if (st.fimPendente) return "A temporada terminou.";
    if (K.esperaAcao(st, id)) return `Dá para repetir daqui a ${K.esperaAcao(st, id)} data(s).`;
    if (falta) return falta;
    mover(st, -custo, a.nome);
    v.usos[id] = st.dataIdx;
    const elenco = BFC.elencoDe(st, humanoDe(st));
    if (id === "premio") { v.premio = true; return "O elenco sabe do prêmio. Vale para o próximo jogo."; }
    if (id === "churrasco") for (const j of elenco) j.moral = Math.min(100, j.moral + 6);
    if (id === "recuperacao") for (const j of elenco) j.forma = Math.min(100, j.forma + 10);
    if (id === "social") {
      st.tecnico.reputacao = Math.min(100, st.tecnico.reputacao + 1);
      st.car.confianca = Math.min(100, st.car.confianca + 2);
      BFC.noticia(st, `${st.tecnico.nome} banca um projeto social em ${humanoDe(st).cidade || "bairros pobres da cidade"}.`);
    }
    return `${a.nome}: feito.`;
  };

  // ---------- Aplicações ----------

  K.aplicar = function (st, id, valor) {
    const v = K.de(st);
    valor = Math.round(valor);
    if (!(valor > 0)) return "Escolha um valor maior que zero.";
    const falta = semDinheiro(st, valor);
    if (falta) return falta;
    mover(st, -valor, `Aplicação: ${K.APLICACOES[id].nome}`);
    const a = (v.aplic[id] = v.aplic[id] || { posto: 0, saldo: 0 });
    a.posto += valor; a.saldo += valor;
    return `${BFC.dinheiro(valor)} aplicados em ${K.APLICACOES[id].nome}.`;
  };
  K.resgatar = function (st, id) {
    const v = K.de(st), a = v.aplic[id];
    if (!a) return null;
    delete v.aplic[id];
    // O principal volta sem contar como ganho; só o lucro entra na soma da carreira
    const lucro = a.saldo - a.posto;
    mover(st, a.saldo, `Resgate: ${K.APLICACOES[id].nome}`);
    v.ganho += Math.max(0, lucro) - a.saldo;
    return `${BFC.dinheiro(a.saldo)} de volta ao bolso, ${lucro >= 0 ? "lucro" : "prejuízo"} de ${BFC.dinheiro(Math.abs(lucro))}.`;
  };

  // ---------- Publicidade ----------

  K.responderPublicidade = function (st, id, aceitar) {
    const v = K.de(st), o = v.ofertas.find((x) => x.id === id);
    if (!o) return "A proposta não vale mais.";
    v.ofertas = v.ofertas.filter((x) => x !== o);
    if (!aceitar) return `Você recusa a ${o.marca}.`;
    v.publicidade = { marca: o.marca, valor: o.valor, meses: o.meses };
    BFC.noticia(st, `${st.tecnico.nome} é o novo rosto da ${o.marca}.`);
    return `Contrato fechado: ${BFC.dinheiro(o.valor)} por mês, por ${o.meses} meses.`;
  };

  // ---------- Passagem do tempo ----------

  // Prêmio na hora: devolve o que entrou no bolso e guarda no jogo para a tela de resultado
  K.depoisDoJogo = function (st, jogo) {
    const v = K.de(st), lado = jogo.casa === st.humano ? 0 : 1, saldo = lado === 0 ? jogo.gc - jogo.gf : jogo.gf - jogo.gc;
    v.premio = false;
    const f = saldo > 0 ? REGRAS.vitoria * (jogo.mata ? 1.5 : 1) : saldo === 0 && lado === 1 ? REGRAS.empateFora : 0;
    if (f) jogo.premioTecnico = mover(st, Math.max(0.5, f * K.salario(st)), saldo > 0 ? "Prêmio por vitória" : "Prêmio por empate fora");
  };

  K.aoFimDaData = function (st, idx) {
    const v = K.de(st);
    v.ofertas = v.ofertas.filter((o) => o.expira > idx);
    if (v.publicidade || v.ofertas.length || !rng().chance(REGRAS.publicidadePorData * (tem(st, "assessor") ? 1.6 : 1))) return;
    const fama = 0.4 + st.tecnico.reputacao / 100 + K.prestigio(st) / 100;
    const valor = Math.max(1, Math.round(K.salario(st) * REGRAS.publicidadeValor * fama * (0.8 + 0.4 * rng().next()) * (tem(st, "assessor") ? 1.25 : 1)));
    v.ofertas.push({ id: "m" + v.prox++, marca: rng().pick(MARCAS), valor, meses: rng().int(4, 10), expira: idx + 5 });
  };

  K.aoFecharMes = function (st) {
    const v = K.de(st);
    mover(st, K.salario(st), "Salário do clube");
    if (v.publicidade) {
      mover(st, v.publicidade.valor, `Publicidade: ${v.publicidade.marca}`);
      if (--v.publicidade.meses <= 0) { BFC.noticia(st, `Termina o contrato de ${st.tecnico.nome} com a ${v.publicidade.marca}.`); v.publicidade = null; }
    }
    const casa = v.bens.reduce((s, b) => s + K.BENS[b].mes, 0);
    if (casa) mover(st, -casa, "Manutenção dos bens");
    for (const id of v.equipe.slice()) {
      const s = K.custoEquipe(st, id);
      if (s > st.tecnico.bolso) { v.equipe = v.equipe.filter((x) => x !== id); BFC.noticia(st, `Sem pagamento, ${K.EQUIPE[id].nome.toLowerCase()} deixa a equipe de ${st.tecnico.nome}.`); }
      else mover(st, -s, K.EQUIPE[id].nome);
    }
    for (const [id, a] of Object.entries(v.aplic)) {
      a.ultimo = Math.round(a.saldo * K.APLICACOES[id].mes(rng(), K.prestigio(st)) * 10) / 10;
      a.saldo = Math.max(0, Math.round((a.saldo + a.ultimo) * 10) / 10);
    }
    if (v.cursando && --v.cursando.meses <= 0) {
      const { id } = v.cursando;
      v.cursos[id] = nivelCurso(st, id) + 1;
      v.cursando = null;
      BFC.noticia(st, `${st.tecnico.nome} conclui o curso de ${K.CURSOS[id].nome}, nível ${v.cursos[id]}.`);
    }
  };

  // Antes da virada: prêmios de títulos, acesso e meta. Devolve as linhas do resumo.
  K.aoFimTemporada = function (st, mov, cumpriu) {
    const h = st.humano, s = K.salario(st), out = [];
    const premiar = (f, texto) => out.push({ texto, valor: mover(st, f * s, texto) });
    for (const c of Object.values(st.comps)) if (c.campeao === h) premiar(c.tipo === "estadual" ? REGRAS.tituloEstadual : REGRAS.tituloNacional, `Título: ${c.nome}`);
    if ([...mov.sobemB, ...mov.sobemC, ...mov.sobemD].includes(h)) premiar(REGRAS.acesso, "Acesso de divisão");
    if (cumpriu) premiar(REGRAS.metaCumprida, "Objetivo cumprido");
    const v = K.de(st);
    v.usos = {}; v.ofertas = []; v.premio = false; // as datas recomeçam do zero
    return out;
  };
})();
