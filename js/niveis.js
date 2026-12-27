// Bastidores FC — uso privado, estudo. Não distribuir.
// Níveis de dificuldade e, no amador, sugestões para o clube fechar no azul.
// "profissional" é o jogo de referência: todos os fatores valem 1. Usa humanoDe (bastidores.js).
(function () {
  const BFC = window.BFC;

  // Só mudam o seu clube, você e os seus jogos. Editáveis no Laboratório
  BFC.NIVEIS = {
    amador: {
      nome: "Amador", desc: "Para conhecer o jogo. Seus jogadores evoluem mais rápido, os rivais reagem menos e o clube recebe sugestões para ganhar dinheiro.",
      evolucao: 1.5, ano: 0.6, time: 1.04, rival: 1, trocasRival: 0,
      caixa: 1.5, patrocinio: 1.2, preco: 0.9, suspeita: 0.6, pedidos: 0.6, eventos: 0.6, cobranca: 0.7,
    },
    profissional: {
      nome: "Profissional", desc: "O equilíbrio padrão do jogo.",
      evolucao: 1, ano: 0, time: 1, rival: 1, trocasRival: 2,
      caixa: 1, patrocinio: 1, preco: 1, suspeita: 1, pedidos: 1, eventos: 1, cobranca: 1,
    },
    estrela: {
      nome: "Estrela", desc: "Para quem já domina. Evolução lenta, rivais mais fortes, dinheiro curto, diretoria impaciente e STJD atento.",
      evolucao: 0.7, ano: -0.4, time: 1, rival: 1.04, trocasRival: 3,
      caixa: 0.7, patrocinio: 0.85, preco: 1.1, suspeita: 1.4, pedidos: 1.4, eventos: 1.4, cobranca: 1.15,
    },
  };
  BFC.nivel = (st) => BFC.NIVEIS[st?.nivel] || BFC.NIVEIS.profissional;

  // Virada do ano: no amador parte dos seus jogadores ganha 1 ponto a mais; no estrela, perde
  BFC.evolucaoDoNivel = function (st, j) {
    const x = BFC.nivel(st).ano;
    if (x && BFC.rng.chance(Math.abs(x))) j.forca = BFC.limitar(j.forca + Math.sign(x), 20, 95);
  };

  // ---------- Sugestões econômicas ----------

  // Cada sugestão: { id, texto, porque, ganho (por mês), custo, botao, aplicar } ou, quando a escolha é sua, { abrir, alvo }
  BFC.conselhos = function (st) {
    if (BFC.nivel(st) !== BFC.NIVEIS.amador) return null;
    const h = humanoDe(st), N = BFC.negocios, n = N.de(h), Es = BFC.estadio, D = BFC.dinheiro, p = N.previsao(st), jogos = N.REGRAS.jogosEmCasaMes[divDe(h)];
    const sobra = p.total - p.folha, livre = h.caixa - p.folha, out = []; // sempre guarda um mês de contas
    const por = (x) => out.push({ custo: 0, ...x, ganho: Math.round(x.ganho) });
    // Testa uma opção sem deixar rastro
    const com = (campo, valor, f) => { const antes = n[campo]; n[campo] = valor; try { return f(); } finally { n[campo] = antes; } };
    const melhorDe = (opcoes, atual, f) => { const v = Object.keys(opcoes).map((k) => [k, f(k)]), hoje = v.find(([k]) => k === atual)[1]; const [k, x] = v.sort((a, b) => b[1] - a[1])[0]; return { k, ganho: x - hoje, base: hoje }; };
    const vale = (ganho, base) => ganho >= Math.max(1, base * 0.03);

    if (!h.patrocinio && st.bast.ofertas.length) {
      const o = st.bast.ofertas.find((x) => x.tipo === "limpo") || st.bast.ofertas[0];
      por({ id: "patrocinio", texto: "Escolha um patrocinador", porque: o.tipo === "limpo" ? `A ${o.casa} paga sem fazer exigências.` : `A ${o.casa} paga bem, mas pode fazer pedidos antes dos jogos.`, ganho: o.valor / BFC.bastidores.mesesRestantes(st), botao: "Ver ofertas", abrir: "patrocinio" });
    }
    const bilheteria = (preco) => { const r = Es.calcular(st, h, null, preco); return (r.ingressos + r.bares) * jogos; };
    const precoHoje = Es.preco(h), baseIng = bilheteria(precoHoje);
    let melhor = { preco: precoHoje, v: baseIng };
    for (let f = 0.5; f <= 2; f += 0.05) { const preco = Math.max(1, Math.round(porte(REGRAS_EST.precoReferencia, h) * f)), v = bilheteria(preco); if (v > melhor.v) melhor = { preco, v }; }
    if (vale(melhor.v - baseIng, baseIng)) por({ id: "ingresso", texto: `${melhor.preco > precoHoje ? "Suba" : "Baixe"} o ingresso para R$ ${melhor.preco}`, porque: `Hoje custa R$ ${precoHoje}. ${melhor.preco > precoHoje ? "A torcida paga mais sem esvaziar o estádio." : "Com mais gente no estádio, a renda total sobe."}`, ganho: melhor.v - baseIng, botao: "Aplicar", aplicar: () => Es.definirPreco(st, melhor.preco) });

    const pl = melhorDe(N.PLANOS, n.plano, (k) => com("plano", k, () => N.alvoSocios(st, h) * N.mensalidade(h) / 1000 + bilheteria(precoHoje)));
    if (vale(pl.ganho, pl.base)) por({ id: "plano", texto: `Mude os sócios para o plano ${N.PLANOS[pl.k].nome.toLowerCase()}`, porque: `Traz ${N.PLANOS[pl.k].efeito}. O ganho chega aos poucos.`, ganho: pl.ganho, botao: "Aplicar", aplicar: () => N.definirPlano(st, pl.k) });
    const pc = melhorDe(N.PRECOS, n.preco, (k) => com("preco", k, () => N.camisas(st, h).renda));
    if (vale(pc.ganho, pc.base)) por({ id: "camisa", texto: `Venda a camisa a preço ${N.PRECOS[pc.k].nome.toLowerCase()}`, porque: `Com a fase atual do time, ${N.PRECOS[pc.k].efeito}.`, ganho: pc.ganho, botao: "Aplicar", aplicar: () => N.definirPreco(st, pc.k) });
    if (n.oferta) por({ id: "nome", texto: `Avalie a oferta da ${n.oferta.marca} pelo nome do estádio`, porque: "É renda fixa, mas parte dos sócios sai.", ganho: n.oferta.valor - N.rendaSocios(h) * N.REGRAS.nomePerdaSocios, botao: "Ver oferta", abrir: "nome" });

    // Investimentos: o que se paga mais rápido, sem gastar a reserva
    const linhas = Object.keys(N.LINHAS).map((k) => { const nv = N.nivel(h, k), custo = N.custo(st, h, k); return custo == null ? null : { k, custo, nv, ganho: N.renda(st, h, k, nv + 1) - N.renda(st, h, k) }; })
      .filter((x) => x && x.ganho >= 1 && x.custo <= livre).sort((a, b) => a.custo / a.ganho - b.custo / b.ganho);
    for (const x of linhas.slice(0, 2)) por({ id: "linha-" + x.k, texto: `Invista em ${N.LINHAS[x.k].nome.toLowerCase()}: ${N.LINHAS[x.k].niveis[x.nv + 1]}`, porque: `Se paga em cerca de ${Math.ceil(x.custo / x.ganho)} meses.`, ganho: x.ganho, custo: x.custo, botao: "Investir", aplicar: () => N.investir(st, x.k) });
    if (n.espera <= 0) {
      const custo = N.custoCamisa(h), hoje = N.camisas(st, h).renda, extra = [3, 2, 1].reduce((s, k) => s + com("camisa", k, () => N.camisas(st, h).renda) - hoje, 0);
      if (custo <= livre && extra > custo * 1.15) por({ id: "lancamento", texto: "Lance uma camisa nova", porque: `Deve vender ${D(extra)} a mais em três meses.`, ganho: (extra - custo) / 3, custo, botao: "Lançar", aplicar: () => N.lancarCamisa(st) });
    }

    // Cortes: só quando as contas não fecham
    if (sobra < 0) {
      const elenco = BFC.elencoDe(st, h), tit = new Set(h.titulares || []), minimo = { GOL: 2, DEF: 6, MEI: 6, ATA: 4 };
      const sobram = elenco.filter((j) => !tit.has(j.id) && !j.aVenda && !j.preContrato && elenco.filter((o) => o.pos === j.pos && !o.aVenda).length > minimo[j.pos]).sort((a, b) => b.contrato.salario - a.contrato.salario);
      for (const j of sobram.slice(0, 2)) por({ id: "vender-" + j.id, texto: `Venda ${j.nome}, que é reserva`, porque: `Libera o salário e ainda pode render perto de ${D(BFC.valorMercado(j) * 0.85)}.`, ganho: j.contrato.salario, botao: "Ver jogador", abrir: "venda", alvo: j.id });
      const verba = h.escola?.verba, economia = verba && verba !== "basica" ? BFC.escola.custoMensal(h) - BFC.escola.custoMensal(h, "basica") : 0;
      if (economia) por({ id: "base", texto: "Volte a verba da base para a básica", porque: "Os jovens evoluem mais devagar até as contas fecharem.", ganho: economia, botao: "Aplicar", aplicar: () => BFC.escola.definirVerba(st, "basica") });
    }
    const emp = BFC.banco.lista(h).filter((e) => BFC.banco.quitacao(e) <= livre * 0.5).sort((a, b) => b.parcela - a.parcela)[0];
    if (emp) por({ id: "quitar-" + emp.id, texto: "Quite um empréstimo", porque: "O caixa cobre com folga e você deixa de pagar juros.", ganho: emp.parcela, custo: BFC.banco.quitacao(emp), botao: "Quitar", aplicar: () => BFC.banco.quitar(st, emp.id) });

    return { sobra: Math.round(sobra), entra: Math.round(p.total), sai: Math.round(p.folha), meses: sobra < 0 ? Math.max(0, Math.floor(h.caixa / -sobra)) : null, lista: out.filter((x) => x.ganho > 0).sort((a, b) => b.ganho - a.ganho) };
  };
})();
