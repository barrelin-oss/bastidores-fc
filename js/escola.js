// Bastidores FC — uso privado, estudo. Não distribuir.
// Escola de base: jovens de 15 a 19 anos em todos os clubes das Séries A, B e C e no clube do humano.
// Investimento, peneiras, evolução, promoção, compra e venda. Todos os jovens são fictícios.
// Usa divDe, humanoDe e ORCAMENTO de bastidores.js e pessoas.js, e rng de pessoas.js.
var BFC = window.BFC || (window.BFC = {});
(function () {
  const E = (BFC.escola = {});

  // Valores em milhares de reais; editáveis no Laboratório
  const REGRAS = (E.REGRAS = {
    potencialBase: 50,          // potencial médio na escola de nível 0
    potencialPorNivel: 4.5,
    potencialPorVerba: 2,
    joiaPorNivel: 0.02,         // chance de um jovem muito acima da média, × nível
    evolucaoPorMes: 0.04,       // fração do que falta até o potencial
    ofertaPorData: 0.02,       // por jovem com 16 anos ou mais
    ofertaAVenda: 6,            // multiplica quando está à venda
    exterior: 0.3,              // fração das ofertas que vêm de fora, a partir dos 18 anos
    mesesObra: 3,
    custoNivel: { 2: 300, 3: 900, 4: 2500, 5: 6000 },
    verbaMes: { A: 60, B: 30, C: 12, D: 5 }, // verba básica
  });
  E.VERBAS = {
    basica: { nome: "Básica", fator: 1, ritmo: 0.8, extra: 0 },
    media: { nome: "Média", fator: 3, ritmo: 1, extra: 1 },
    alta: { nome: "Alta", fator: 7, ritmo: 1.25, extra: 2 },
  };
  const PAISES = ["de Portugal", "da Espanha", "da Itália", "da França", "da Inglaterra", "da Alemanha", "da Holanda", "da Arábia Saudita"];
  const IDADE_VENDA = 16, IDADE_EXTERIOR = 18, IDADE_LIMITE = 20;

  E.capacidade = (c) => 8 + 2 * c.escola.nivel;
  E.custoMensal = (c, verba = c.escola?.verba) => (c.escola ? Math.round(porte(REGRAS.verbaMes, c) * E.VERBAS[verba].fator) : 0);

  function novoJovem(st, c, idade) {
    const e = c.escola, v = E.VERBAS[e.verba];
    idade = idade ?? rng().int(15, 17);
    let pot = rng().normal(REGRAS.potencialBase + REGRAS.potencialPorNivel * e.nivel + REGRAS.potencialPorVerba * v.extra, 8);
    if (rng().chance(REGRAS.joiaPorNivel * e.nivel)) pot += rng().int(9, 16);
    pot = Math.round(BFC.limitar(pot, 38, 93));
    const forca = Math.round(BFC.limitar(pot - (21 - idade) * (2.5 + 2.5 * rng().next()), 22, 80));
    return {
      id: "y" + st.esc.prox++, nome: c.exterior ? BFC.mundo.nomeNovo(c.nac, `${st.seed}y${st.esc.prox}`) : BFC.gerarNome(), pos: rng().pesado(BFC.POSICOES, (p) => ({ GOL: 1, DEF: 3, MEI: 3, ATA: 3 })[p]), idade, forca, pot, prog: 0,
      disciplina: Math.round(BFC.limitar(rng().normal(62, 15), 10, 99)), desvio: rng().int(-3, 3), aVenda: false,
    };
  }

  function criar(st, c, n) {
    if (c.escola) return;
    const base = { A: 3, B: 2, C: 1, D: 1 }[divDe(c)];
    c.escola = { nivel: Math.min(5, base + (c.divisao === "A" && c.reputacao >= 75 ? 1 : 0)), verba: "basica", jovens: [], obra: 0 };
    for (let k = 0; k < n; k++) c.escola.jovens.push(novoJovem(st, c, rng().int(15, 18)));
  }

  E.iniciar = function (st) {
    st.esc = { prox: 1, ofertas: [] };
    for (const c of Object.values(st.clubes)) {
      if (c.id === st.humano) criar(st, c, 6);
      else if (["A", "B", "C"].includes(c.divisao)) criar(st, c, 4);
    }
  };

  E.migrar = function (st) {
    if (st.esc) return;
    BFC.rng.semear(st.rng);
    E.iniciar(st);
    st.rng = BFC.rng.s;
  };

  E.aoAssumir = function (st) {
    st.esc.ofertas = [];
    criar(st, humanoDe(st), 6);
  };

  // O que os observadores veem: uma faixa, mais estreita numa escola melhor
  E.faixa = function (y, nivel) {
    const m = Math.max(1, 7 - nivel), c = y.pot + Math.round((y.desvio * m) / 6);
    return [Math.max(y.forca, c - m), Math.min(95, Math.max(y.forca, c + m))];
  };
  E.estrelas = (y, nivel) => { const [a, b] = E.faixa(y, nivel); return BFC.limitar(Math.round(((a + b) / 2 - 40) / 10), 1, 5); };

  // Valor pelo que o jovem já joga e pelo que promete
  E.valor = (y) => Math.max(10, Math.round(6000 * Math.pow(1.1487, y.forca + (y.pot - y.forca) * 0.55 - 75)));

  const achar = (st, id) => humanoDe(st).escola.jovens.find((y) => y.id === id);
  function tirar(st, c, y) {
    c.escola.jovens = c.escola.jovens.filter((x) => x !== y);
    st.esc.ofertas = st.esc.ofertas.filter((o) => o.y !== y.id);
  }

  // ---------- Investimento ----------

  E.definirVerba = function (st, verba) {
    const h = humanoDe(st);
    h.escola.verba = verba;
    return `Verba ${E.VERBAS[verba].nome.toLowerCase()} na base: ${BFC.dinheiro(E.custoMensal(h))} por mês.`;
  };

  E.melhorar = function (st) {
    const h = humanoDe(st), e = h.escola, custo = REGRAS.custoNivel[e.nivel + 1];
    if (!custo) return "A escola já está no nível máximo.";
    if (e.obra) return "Já há uma obra na escola.";
    if (custo > h.caixa) return `O caixa não cobre a obra (${BFC.dinheiro(custo)}).`;
    h.caixa -= custo;
    e.obra = Math.round(REGRAS.mesesObra);
    BFC.noticia(st, `O ${h.nomeCurto} investe ${BFC.dinheiro(custo)} na escola de base.`);
    return `Obra contratada. O nível ${e.nivel + 1} fica pronto em ${e.obra} meses.`;
  };

  // ---------- Promoção, dispensa e vendas ----------

  function virarProfissional(st, c, y) {
    tirar(st, c, y);
    const j = BFC.gerarJogador(st, c.id, y.pos, y.forca, y.idade);
    Object.assign(j, { nome: y.nome, forca: y.forca, potencial: y.pot, disciplina: y.disciplina, daBase: true, fn: BFC.fn(y), pe: `${BFC.pe(y).lado}${BFC.pe(y).fraco}` });
    c.jogadores.push(j.id);
    j.contrato = { ate: st.ano + 3, salario: Math.max(1, Math.round(BFC.pessoas.justo(st, j, c) * 0.6)), multa: Math.round(E.valor(y) * 3) };
    return j;
  }

  E.promover = function (st, id) {
    const h = humanoDe(st), y = achar(st, id);
    if (!y) return "O jovem não está mais na escola.";
    if (y.idade < IDADE_VENDA) return `${y.nome} só pode assinar contrato profissional aos ${IDADE_VENDA} anos.`;
    if (h.jogadores.length >= LIMITE_ELENCO) return `O elenco já tem ${LIMITE_ELENCO} jogadores. Libere alguém antes.`;
    BFC.rng.semear(st.rng);
    const j = virarProfissional(st, h, y);
    st.rng = BFC.rng.s;
    BFC.noticia(st, `${j.nome} (${BFC.fn(j)}, ${j.idade} anos) sobe da base para o elenco do ${h.nomeCurto}.`);
    return `${j.nome} está no elenco, com contrato até ${j.contrato.ate} e salário de ${BFC.dinheiro(j.contrato.salario)} por mês.`;
  };

  // Falta gente no elenco: sobe o melhor garoto da posição, se houver
  E.emergencia = function (st, pos) {
    const h = humanoDe(st), y = (h.escola?.jovens || []).filter((x) => x.pos === pos && x.idade >= IDADE_VENDA).sort((a, b) => b.forca - a.forca)[0];
    return y ? virarProfissional(st, h, y) : null;
  };

  E.dispensar = function (st, id) {
    const h = humanoDe(st), y = achar(st, id);
    if (!y) return null;
    tirar(st, h, y);
    return `${y.nome} deixa a escola do ${h.nomeCurto}.`;
  };

  function novaOferta(st, y, fator) {
    const valor = E.valor(y), exterior = y.idade >= IDADE_EXTERIOR && rng().chance(REGRAS.exterior);
    const usados = new Set(st.esc.ofertas.filter((o) => o.y === y.id).map((o) => o.clube || o.pais));
    const o = { id: "o" + st.esc.prox++, y: y.id, expira: st.dataIdx + 3 };
    if (exterior) {
      o.pais = rng().pick(PAISES);
      if (usados.has(o.pais)) return null;
      o.valor = Math.round(valor * fator * 1.4);
    } else {
      const pool = Object.values(st.clubes).filter((c) => c.escola && c.id !== st.humano && !usados.has(c.id) && porte(ORCAMENTO, c) * 0.5 >= valor * fator);
      if (!pool.length) return null;
      o.clube = rng().pesado(pool, (c) => ({ A: 4, B: 2, C: 1 })[c.divisao] || 0.5).id;
      o.valor = Math.round(valor * fator);
    }
    o.valor = Math.max(10, o.valor);
    st.esc.ofertas.push(o);
    return o;
  }

  E.comprador = (st, o) => (o.clube ? `${st.clubes[o.clube].nomeCurto}` : `um clube ${o.pais}`);
  E.jovemDa = (st, o) => achar(st, o.y);

  // Procura compradores na hora: até três ofertas, um pouco abaixo do valor
  E.oferecer = function (st, id) {
    const y = achar(st, id);
    if (!y) return "O jovem não está mais na escola.";
    if (y.idade < IDADE_VENDA) return `${y.nome} só pode ser negociado aos ${IDADE_VENDA} anos.`;
    if ((y.oferecido ?? -99) > st.dataIdx - 5) return "O mercado já olhou para ele há pouco. Tente de novo daqui a algumas datas.";
    BFC.rng.semear(st.rng);
    y.oferecido = st.dataIdx;
    y.aVenda = true;
    let n = 0;
    for (let k = 0; k < 3; k++) if (rng().chance(0.75) && novaOferta(st, y, 0.65 + 0.4 * rng().next())) n++;
    st.rng = BFC.rng.s;
    return n ? `${n === 1 ? "Chegou 1 oferta" : `Chegaram ${n} ofertas`} por ${y.nome}.` : `Ninguém fez oferta por ${y.nome} agora. Ele fica à venda.`;
  };

  E.alternarVenda = function (st, id) {
    const y = achar(st, id);
    if (y) y.aVenda = !y.aVenda;
    return y ? (y.aVenda ? `${y.nome} está à venda.` : `${y.nome} saiu da lista de venda.`) : null;
  };

  // opcao: aceitar, recusar ou pedirMais (25% acima: metade das vezes o comprador desiste)
  E.responder = function (st, oid, opcao) {
    const o = st.esc.ofertas.find((x) => x.id === oid), h = humanoDe(st), y = o && achar(st, o.y);
    if (!y) return "A oferta não vale mais.";
    const quem = E.comprador(st, o);
    if (opcao === "aceitar") {
      h.caixa += o.valor;
      tirar(st, h, y);
      if (o.clube) st.clubes[o.clube].escola.jovens.push(Object.assign(y, { aVenda: false, oferecido: null }));
      BFC.noticia(st, `O ${h.nomeCurto} vende ${y.nome}, de ${y.idade} anos, por ${BFC.dinheiro(o.valor)}. Destino: ${quem}.`);
      return `Venda fechada: ${BFC.dinheiro(o.valor)} entram no caixa.`;
    }
    if (opcao === "pedirMais" && !o.subiu) {
      BFC.rng.semear(st.rng);
      const topa = rng().chance(0.5);
      st.rng = BFC.rng.s;
      if (topa) {
        Object.assign(o, { valor: Math.round(o.valor * 1.25), subiu: true, expira: st.dataIdx + 3 });
        return `Deu certo: a oferta por ${y.nome} sobe para ${BFC.dinheiro(o.valor)}.`;
      }
    }
    st.esc.ofertas = st.esc.ofertas.filter((x) => x !== o);
    return opcao === "pedirMais" ? `O comprador achou caro e desistiu de ${y.nome}.` : `Oferta por ${y.nome} recusada.`;
  };

  // ---------- Compra de jovens de outros clubes ----------

  E.preco = (st, y, c) => Math.round(E.valor(y) * (c.divisao === "A" ? 1.5 : 1.3));
  E.alvos = function (st) {
    const h = humanoDe(st), out = [];
    for (const c of Object.values(st.clubes)) {
      if (c.id === h.id || !c.escola || h.reputacao + 25 < c.reputacao) continue;
      for (const y of c.escola.jovens) if (y.idade >= IDADE_VENDA) out.push({ y, c, preco: E.preco(st, y, c) });
    }
    return out;
  };
  E.comprar = function (st, clubeId, id) {
    const h = humanoDe(st), c = st.clubes[clubeId], y = c?.escola?.jovens.find((x) => x.id === id);
    if (!y) return "O jovem não está mais disponível.";
    if (h.escola.jovens.length >= E.capacidade(h)) return "A escola está cheia. Promova, venda ou dispense alguém.";
    if (h.proibidoJanelas > 0) return "O STJD proibiu o clube de contratar.";
    const preco = E.preco(st, y, c);
    if (preco > h.caixa) return `O caixa não cobre ${BFC.dinheiro(preco)}.`;
    h.caixa -= preco;
    c.escola.jovens = c.escola.jovens.filter((x) => x !== y);
    h.escola.jovens.push(y);
    BFC.noticia(st, `O ${h.nomeCurto} busca ${y.nome}, de ${y.idade} anos, na base do ${c.nomeCurto} por ${BFC.dinheiro(preco)}.`);
    return `${y.nome} chega à sua escola por ${BFC.dinheiro(preco)}.`;
  };

  // ---------- Passagem do tempo ----------

  function peneira(st, c, n) {
    const novos = [];
    while (n-- > 0 && c.escola.jovens.length < E.capacidade(c)) { const y = novoJovem(st, c); c.escola.jovens.push(y); novos.push(y); }
    return novos;
  }

  E.aoFimDaData = function (st, idx) {
    const h = humanoDe(st);
    for (const o of st.esc.ofertas.filter((x) => x.expira <= idx)) st.esc.ofertas = st.esc.ofertas.filter((x) => x !== o);
    for (const y of h.escola.jovens) {
      if (y.idade < IDADE_VENDA || st.esc.ofertas.some((o) => o.y === y.id)) continue;
      const brilho = BFC.limitar((y.pot - 45) / 25, 0.3, 2);
      if (rng().chance(REGRAS.ofertaPorData * brilho * (y.aVenda ? REGRAS.ofertaAVenda : 1))) novaOferta(st, y, 0.8 + 0.45 * rng().next());
    }
  };

  E.aoFecharMes = function (st) {
    const h = humanoDe(st), mes = st.calendario[Math.min(st.dataIdx, st.calendario.length - 1)].data.slice(5, 7);
    for (const c of Object.values(st.clubes)) {
      const e = c.escola;
      if (!e) continue;
      for (const y of e.jovens) {
        y.prog += (y.pot - y.forca) * REGRAS.evolucaoPorMes * (c === h ? BFC.nivel(st).evolucao : 1) * E.VERBAS[e.verba].ritmo * (0.8 + 0.1 * e.nivel) * (0.5 + rng().next());
        const g = Math.floor(y.prog);
        if (g > 0) { y.forca = Math.min(y.pot, y.forca + g); y.prog -= g; }
      }
    }
    if (h.escola.obra && --h.escola.obra === 0) {
      h.escola.nivel++;
      BFC.noticia(st, `A escola de base do ${h.nomeCurto} chega ao nível ${h.escola.nivel}.`);
    }
    if (mes === "06") {
      const novos = peneira(st, h, 1 + E.VERBAS[h.escola.verba].extra);
      if (novos.length) BFC.noticia(st, `Peneira do meio do ano: ${novos.map((y) => `${y.nome} (${BFC.fn(y)}, ${y.idade})`).join(", ")} entra(m) na base do ${h.nomeCurto}.`);
    }
  };

  // Quem passa da idade sai da escola: nos outros clubes, sobe se for melhor que o pior da posição
  E.aoFimTemporada = function (st) {
    const h = humanoDe(st);
    st.esc.ofertas = [];
    for (const c of Object.values(st.clubes)) {
      if (!c.escola) { if (["A", "B", "C"].includes(c.divisao)) criar(st, c, 4); continue; }
      for (const y of c.escola.jovens) y.idade++;
      const saem = c.escola.jovens.filter((y) => y.idade >= IDADE_LIMITE);
      c.escola.jovens = c.escola.jovens.filter((y) => y.idade < IDADE_LIMITE);
      if (c.id === h.id) {
        if (saem.length) BFC.noticia(st, `Passam da idade e deixam a base do ${h.nomeCurto}: ${saem.map((y) => y.nome).join(", ")}.`);
        const novos = peneira(st, h, rng().int(3, 4) + E.VERBAS[c.escola.verba].extra);
        if (novos.length) BFC.noticia(st, `Peneira de janeiro: ${novos.length} jovens entram na base do ${h.nomeCurto}.`);
        continue;
      }
      for (const y of saem) {
        const pior = BFC.elencoDe(st, c).filter((j) => j.pos === y.pos).sort((a, b) => a.forca - b.forca)[0];
        if (!pior || pior.real || pior.forca >= y.forca) continue;
        c.jogadores.splice(c.jogadores.indexOf(pior.id), 1);
        delete st.jogadores[pior.id];
        virarProfissional(st, c, y);
      }
      peneira(st, c, Math.max(0, 4 - c.escola.jovens.length));
    }
  };
})();
