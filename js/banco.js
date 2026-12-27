// Bastidores FC — uso privado, estudo. Não distribuir.
// Banco: análise de crédito e empréstimos do clube. Vários contratos ao mesmo tempo, até onde a análise permite.
// Valores em milhares de reais. A dívida é do clube: se o técnico sai, ela fica. Usa humanoDe (bastidores.js).
(function () {
  const BFC = window.BFC;
  const K = (BFC.banco = {});

  K.REGRAS = {
    jurosMin: 0.03, jurosMax: 0.09,       // por ano, da melhor à pior nota
    prazoCurto: 12, prazoMedio: 24, prazoLongo: 36, // meses
    limiteMin: 0.5, limiteMax: 3.5,       // dívida total aceita, em meses de renda, da pior à melhor nota
    parcelaMaxima: 0.25,                  // soma das parcelas, em fração da renda mensal
    notaMinima: 25,                       // abaixo disso o banco recusa
    pesoRenda: 35, pesoCaixa: 20, pesoDivida: 20, pesoHistorico: 25,
    caixaMeses: 3,                        // meses de custo guardados que valem nota cheia
    historicoMaximo: 12, pontosAtraso: 3, // cada mês em dia vale 1 ponto; fechar no vermelho tira pontosAtraso
  };
  const RG = K.REGRAS, lim = BFC.limitar;
  const soma = (l, f) => l.reduce((s, x) => s + f(x), 0);

  K.lista = (c) => (c.emprestimos = c.emprestimos || []);
  // Quitar antes tira os juros dos meses que faltam
  K.quitacao = (e) => Math.min(e.parcela * e.restantes, Math.ceil(e.valor * e.restantes / e.meses));
  K.divida = (c) => soma(K.lista(c), K.quitacao);
  K.parcelas = (c) => soma(K.lista(c), (e) => e.parcela);
  K.prazos = () => [RG.prazoCurto, RG.prazoMedio, RG.prazoLongo].map((n) => Math.max(1, Math.round(n)));

  // Saves antigos: um empréstimo só, guardado fora do clube. As condições dele não mudam
  K.migrar = function (st) {
    const e = st.bast?.emprestimo;
    if (e) K.lista(st.clubes[st.humano]).push({ id: 1, valor: e.valor, meses: Math.max(12, e.restantes), parcela: e.parcela, restantes: e.restantes });
    if (st.bast) delete st.bast.emprestimo;
  };

  K.analise = function (st) {
    const c = humanoDe(st), p = BFC.negocios.previsao(st), renda = p.total, custos = Math.max(1, p.folha - p.parcelas);
    const divida = K.divida(c), parcelas = K.parcelas(c), hist = c.credito || 0;
    const fatores = [
      { nome: "Renda para pagar as contas", v: lim((renda / custos - 0.6) / 0.6, 0, 1), peso: RG.pesoRenda },
      { nome: "Caixa, descontada a dívida", v: lim((c.caixa - divida) / (custos * RG.caixaMeses), 0, 1), peso: RG.pesoCaixa },
      { nome: "Folga nas parcelas", v: lim(1 - parcelas / Math.max(1, renda * RG.parcelaMaxima), 0, 1), peso: RG.pesoDivida },
      { nome: "Histórico de pagamento", v: lim((hist + RG.historicoMaximo) / (2 * RG.historicoMaximo), 0, 1), peso: RG.pesoHistorico },
    ];
    const nota = Math.round(100 * soma(fatores, (f) => f.v * f.peso) / Math.max(1, soma(fatores, (f) => f.peso)));
    const juros = Math.round((RG.jurosMax - (RG.jurosMax - RG.jurosMin) * nota / 100) * 1000) / 1000;
    const limite = nota < RG.notaMinima ? 0 : Math.round(renda * (RG.limiteMin + (RG.limiteMax - RG.limiteMin) * nota / 100));
    const folga = Math.max(0, renda * RG.parcelaMaxima - parcelas);
    // Quanto cabe em cada prazo: o que sobra do limite e da folga nas parcelas
    const livre = (meses) => Math.max(0, Math.floor(Math.min(limite - divida, folga * meses / (1 + juros * meses / 12))));
    return { nota, conceito: nota >= 75 ? "Ótima" : nota >= 55 ? "Boa" : nota >= 35 ? "Regular" : "Fraca", fatores, juros, limite, divida, parcelas, livre };
  };

  K.simular = function (valor, meses, juros) {
    const parcela = Math.ceil(valor * (1 + juros * meses / 12) / meses);
    return { parcela, total: parcela * meses };
  };

  K.pedir = function (st, valor, meses) {
    const c = humanoDe(st), a = K.analise(st);
    valor = Math.round(valor);
    if (!K.prazos().includes(meses)) return "O banco não oferece esse prazo.";
    const max = a.livre(meses);
    if (!(valor > 0) || valor > max) return max > 0 ? `Nesse prazo o banco empresta até ${BFC.dinheiro(max)}.` : "O banco recusou o pedido.";
    const s = K.simular(valor, meses, a.juros), l = K.lista(c);
    l.push({ id: 1 + Math.max(0, ...l.map((e) => e.id)), valor, meses, juros: a.juros, parcela: s.parcela, restantes: meses });
    c.caixa += valor;
    BFC.noticia(st, `O ${c.nomeCurto} toma ${BFC.dinheiro(valor)} emprestados no banco.`);
    return `Empréstimo de ${BFC.dinheiro(valor)}: ${meses} parcelas de ${BFC.dinheiro(s.parcela)}.`;
  };

  K.quitar = function (st, id) {
    const c = humanoDe(st), e = K.lista(c).find((x) => x.id === id);
    if (!e) return "Esse empréstimo já foi pago.";
    const v = K.quitacao(e);
    if (v > c.caixa) return `O caixa não cobre a quitação (${BFC.dinheiro(v)}).`;
    c.caixa -= v;
    c.emprestimos = c.emprestimos.filter((x) => x !== e);
    return `Empréstimo quitado por ${BFC.dinheiro(v)}.`;
  };

  // Cobra as parcelas do mês; chamado antes de fechar o caixa
  K.cobrar = function (st) {
    const c = humanoDe(st);
    BFC.bastidores.lancar(st, "despesas", "emprestimo", K.parcelas(c));
    for (const e of K.lista(c)) if (--e.restantes <= 0) BFC.noticia(st, `O ${c.nomeCurto} quita um empréstimo de ${BFC.dinheiro(e.valor)}.`);
    c.emprestimos = c.emprestimos.filter((e) => e.restantes > 0);
  };

  // Depois do caixa fechado: em dia com dívida soma, no vermelho tira
  K.avaliarMes = function (st, devia) {
    const c = humanoDe(st), d = c.caixa < 0 ? -RG.pontosAtraso : devia ? 1 : 0;
    c.credito = lim((c.credito || 0) + d, -RG.historicoMaximo, RG.historicoMaximo);
  };
})();
