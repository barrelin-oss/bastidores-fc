// Bastidores FC — uso privado, estudo. Não distribuir.
// Caso grave no STJD do clube do humano: a condenação não pune na hora. Ele recorre ou faz acordo, o título
// do ano fica em análise e a sentença sai em julho da temporada seguinte. Usa funções de bastidores.js e carreira.js.
var BFC = window.BFC || (window.BFC = {});
(function () {
  const S = (BFC.stjd = {});
  const REGRAS = (S.REGRAS = {
    absolvicaoBase: 0.1, absolvicaoPorNivel: 0.35, absolvicaoRecurso: 0.15, gravissimo: 0.08, // chance de absolvição; nível/100 do jurídico
    parteBranda: 0.45,          // do que sobra, quanto vira pena menor
    pontos: { acordo: [6, 9], menor: [5, 8], 2: [12, 18], 3: [18, 24] },
    honorarios: 3,              // × um processo comum
  });
  const EM_ANALISE = "campeão (título em análise no STJD)";
  const rng = () => BFC.rng, nomeC = (st, id) => st.clubes[id].nomeCurto;

  // Caso em aberto do clube que o humano dirige hoje
  S.caso = (st) => (st.bast.caso?.clube === st.humano ? st.bast.caso : null);
  S.sentenca = (c) => `julho de ${c.julga}`;
  S.custo = (st) => REGRAS.honorarios * BFC.carreira.custoProcesso(st);
  S.faixa = (tipo) => REGRAS.pontos[tipo];
  S.chances = function (st, c, recurso = c.escolha === "recurso") {
    const absolvido = BFC.limitar(REGRAS.absolvicaoBase + REGRAS.absolvicaoPorNivel * (c.clube === st.humano ? BFC.carreira.q(st, "juridico") : 0) + (recurso ? REGRAS.absolvicaoRecurso : 0) - (c.grav === 3 ? REGRAS.gravissimo : 0), 0.05, 0.65);
    const menor = (1 - absolvido) * REGRAS.parteBranda;
    return { absolvido, menor, cheia: 1 - absolvido - menor };
  };

  function acusar(c, atos) {
    for (const a of atos) c.acusacoes[a.tipo] = (c.acusacoes[a.tipo] || 0) + 1;
  }

  // Condenação em primeira instância. Outra condenação antes da sentença entra no mesmo caso
  S.abrir = function (st, clube, grav, atos) {
    const quem = clube.nomeCurto, velho = st.bast.caso?.clube === clube.id ? st.bast.caso : null;
    if (velho) {
      velho.grav = Math.max(velho.grav, grav);
      acusar(velho, atos);
      BFC.noticia(st, `Nova condenação do ${quem} no STJD entra no caso que já corre. A sentença sai em ${S.sentenca(velho)}.`);
      return velho;
    }
    if (st.bast.caso) decidir(st, st.bast.caso, true); // caso de um clube que você já deixou
    const c = (st.bast.caso = { id: "s" + st.car.prox++, clube: clube.id, ano: st.ano, julga: st.ano + 1, grav, acusacoes: {}, escolha: null, titulos: [] });
    acusar(c, atos);
    BFC.noticia(st, `O STJD condena o ${quem} em primeira instância. Nada muda até a sentença final, em ${S.sentenca(c)}: o clube pode recorrer.`);
    return c;
  };

  S.recorrer = function (st) {
    const c = S.caso(st), h = st.clubes[st.humano], custo = S.custo(st);
    if (!c || c.escolha) return null;
    if (custo > h.caixa) return `O caixa não cobre os honorários (${BFC.dinheiro(custo)}).`;
    h.caixa -= custo;
    c.escolha = "recurso";
    BFC.noticia(st, `O ${h.nomeCurto} recorre da condenação no STJD. A sentença sai em ${S.sentenca(c)}.`);
    return `Recurso aberto por ${BFC.dinheiro(custo)}. Até ${S.sentenca(c)}, nada muda: pontos, títulos e cargo ficam como estão.`;
  };

  // Acordo: pena pequena e certa, agora; encerra o caso e garante os títulos
  S.acordo = function (st) {
    const c = S.caso(st), h = st.clubes[st.humano];
    if (!c || c.escolha) return null;
    BFC.rng.semear(st.rng);
    const pena = tirarPontos(st, h, rng().int(...REGRAS.pontos.acordo));
    st.rng = BFC.rng.s;
    marcar(st, c, "campeão");
    st.bast.caso = null;
    const msg = `Acordo com o STJD: o ${h.nomeCurto} perde ${pena.pts} pontos ${pena.comp ? `no ${pena.comp.nome}` : `no Brasileiro de ${st.ano + 1}`} e o caso está encerrado${c.titulos.length ? ". O título é seu" : ""}.`;
    st.bast.sentenca = { tipo: "acordo", texto: msg };
    BFC.noticia(st, msg);
    return msg;
  };

  // Troca o texto dos títulos em análise no histórico
  function marcar(st, c, texto) {
    const linha = st.historico.find((x) => x.ano === c.ano && x.clube === nomeC(st, c.clube));
    if (linha) linha.campanha = linha.campanha.map((t) => t.replace(EM_ANALISE, texto));
  }

  // Fim do ano do caso: títulos nacionais ficam com o clube, em análise. Chamado depois de gravar o histórico
  S.aoFimTemporada = function (st, resumo) {
    const c = st.bast.caso;
    if (!c || c.ano !== st.ano) return;
    const nomes = [];
    for (const comp of Object.values(st.comps)) {
      if (comp.campeao !== c.clube || comp.tipo === "estadual") continue;
      c.titulos.push({ nome: comp.nome, vice: comp.vice || null });
      nomes.push(`${comp.nome}: campeão`);
    }
    const troca = (t) => (nomes.includes(t) ? t.replace(/campeão$/, EM_ANALISE) : t);
    const linha = st.historico.at(-1);
    if (linha?.ano === c.ano && linha.clube === nomeC(st, c.clube)) linha.campanha = linha.campanha.map(troca);
    resumo.campanha = resumo.campanha.map(troca);
  };

  function decidir(st, c, calado = false) {
    const clube = st.clubes[c.clube], meu = c.clube === st.humano, quem = clube.nomeCurto;
    const p = S.chances(st, c), x = rng().next();
    const tipo = x < p.absolvido ? "absolvido" : x < p.absolvido + p.menor ? "menor" : "cheia";
    st.bast.caso = null;
    const partes = [], lista = c.titulos.map((t) => `${t.nome} ${c.ano}`).join(" e ");
    if (tipo === "absolvido") {
      partes.push(`O STJD absolve o ${quem}.`);
      if (meu) st.tecnico.reputacao = Math.min(100, st.tecnico.reputacao + 3);
    } else {
      const pena = tirarPontos(st, clube, rng().int(...REGRAS.pontos[tipo === "menor" ? "menor" : c.grav]));
      partes.push(`O STJD ${tipo === "menor" ? "reduz a pena" : "confirma a condenação"} do ${quem}: menos ${pena.pts} pontos ${pena.comp ? `no ${pena.comp.nome}` : `no Brasileiro de ${st.ano + 1}`}.`);
    }
    if (tipo !== "cheia") {
      marcar(st, c, "campeão");
      if (lista) partes.push(`Título confirmado: ${lista}.`);
    } else {
      marcar(st, c, "título cassado pelo STJD");
      for (const t of c.titulos) partes.push(`Título cassado: ${t.nome} ${c.ano}${t.vice ? `, que passa para o ${nomeC(st, t.vice)}` : ""}.`);
      clube.reputacao = Math.max(0, clube.reputacao - (c.grav === 3 ? 25 : 15));
      if (meu) st.tecnico.reputacao = Math.max(0, st.tecnico.reputacao - (c.grav === 3 ? 25 : 12));
      if (c.grav === 3 && meu && st.tecnico.suspeita >= REGRAS_BAST.suspeitaParaDemitir) {
        st.bast.demitido = true;
        st.bast.motivoDemissao = "stjd";
        partes.push(`${st.tecnico.nome} é demitido.`);
      } else if (c.grav === 3) {
        clube.proibidoJanelas = REGRAS_BAST.janelasSemContratar;
        partes.push(`O clube fica ${REGRAS_BAST.janelasSemContratar} janelas sem contratar.`);
      }
    }
    BFC.noticia(st, partes.join(" "));
    if (meu && !calado) st.bast.sentenca = { tipo, texto: partes.join(" ") };
  }

  // Julgamento na primeira data de julho do ano seguinte
  S.aoFimDaData = function (st, idx) {
    const c = st.bast.caso;
    if (c && (st.ano > c.julga || (st.ano === c.julga && st.calendario[idx].data.slice(5, 7) >= "07"))) decidir(st, c);
  };
})();
