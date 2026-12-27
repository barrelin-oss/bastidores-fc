// Bastidores FC — uso privado, estudo. Não distribuir.
// Fase 4: staff (médico, jurídico, psicólogo), diretoria e cargo, propostas ao técnico, coletiva e boatos.
// Profissionais, veículos de imprensa e patrocinadores são fictícios.
// Usa divDe, humanoDe, CASAS e abrirInvestigacao de bastidores.js e rng de pessoas.js.
var BFC = window.BFC || (window.BFC = {});
const C = (BFC.carreira = {});

const PAPEIS = {
  medico: { nome: "Médico", efeito: "Lesões mais curtas e menos lesões em treino. Com nível 50 ou mais, aponta quem é propenso a lesões." },
  juridico: { nome: "Diretor jurídico", efeito: "A Suspeita cai mais rápido e o STJD condena menos." },
  psicologo: { nome: "Psicólogo", efeito: "Menos farras, brigas e crises pessoais. A moral do elenco se estabiliza mais alta." },
};
const SALARIO_TECNICO = { A: 280, B: 110, C: 45, D: 17 }; // R$ mil por mês, vai para o patrimônio do técnico
const BONUS_POR_FORA = { A: 1500, B: 600, C: 250, D: 100 };
const FONTES = [
  { nome: "Gazeta da Bola", cred: 0.8 },
  { nome: "Rádio Arquibancada", cred: 0.6 },
  { nome: "Portal Bastidor", cred: 0.45 },
  { nome: "Perfil anônimo nas redes", cred: 0.25 },
];
const COLETIVA = {
  elogiar: { nome: "Elogiar o elenco", desc: "Moral +3 para todos." },
  prometer: { nome: "Prometer vitória", desc: "Moral +4. Vencer dá prestígio; perder custa confiança e reputação." },
  paciencia: { nome: "Pedir paciência", desc: "Derrota e vitória pesam a metade com a diretoria." },
  arbitragem: { nome: "Reclamar da arbitragem", desc: "O mesmo que a pressão pública em Bastidores." },
};
// Diretoria, propostas e imprensa, editáveis no Laboratório
const REGRAS_CAR = {
  confiancaPorPonto: 3,        // por ponto acima ou abaixo do esperado no jogo
  reversao: 0.015,             // puxa a confiança para 60 a cada jogo
  limiteDemissao: 20,
  carenciaJogos: 8,
  objetivoCumprido: 15,
  objetivoFalho: 20,
  propostaPorData: 0.012,      // × (0,5 + reputação/100), depois de 10 jogos no clube
  propostaComSuborno: 0.35,
  boatoPorData: 0.15,
  processoBase: 0.15,          // chance de vitória num processo sem diretor jurídico
  processoPorNivel: 0.55,      // somado × nível/100 do jurídico
  honorarios: { A: 300, B: 120, C: 50, D: 20 }, // R$ mil por processo; metade com jurídico contratado
  defesaPorNivel: 0.3,         // quanto a defesa montada tira da chance de culpa, × nível/100 (mínimo 0,05)
};
C.PAPEIS = PAPEIS;
C.COLETIVA = COLETIVA;

const salarioStaff = (nivel) => Math.round(15 + Math.pow(nivel / 100, 2) * 335); // por mês

function gerarCandidatos() {
  return [0, 1, 2].map(() => {
    const nivel = Math.round(BFC.limitar(rng().normal(55, 20), 15, 98));
    return { nome: rng().pick(BFC.nomes.primeiros) + " " + rng().pick(BFC.nomes.sobrenomes), nivel, salario: salarioStaff(nivel) };
  }).sort((a, b) => b.nivel - a.nivel);
}

// ---------- Início e migração ----------

C.iniciar = function (st) {
  st.tecnico.bolso = st.tecnico.bolso ?? 0;
  st.car = { virada: st.ano || 2026, confianca: 60, jogosNoClube: 0, objetivo: null, coletivas: {}, boatos: [], propostas: [], prox: 1, sabotagem: null, candidatos: {} };
  for (const p of Object.keys(PAPEIS)) st.car.candidatos[p] = gerarCandidatos();
};

C.migrar = function (st) {
  if (st.car) return;
  BFC.rng.semear(st.rng);
  C.iniciar(st);
  C.definirObjetivo(st);
  st.versao = 4;
  st.rng = BFC.rng.s;
};

// ---------- Staff ----------

// Qualidade do profissional do clube humano, de 0 (ninguém) a 1
C.q = function (st, papel) {
  const s = humanoDe(st).staff?.[papel];
  return s ? s.nivel / 100 : 0;
};
const doHumano = (st, j) => j.clube === st.humano;
C.fatorLesao = (st, j) => (doHumano(st, j) ? 1 - 0.35 * C.q(st, "medico") : 1);
C.fatorLesaoTreino = (st) => 1 - 0.4 * C.q(st, "medico");
C.fatorEventos = (st) => 1 - 0.4 * C.q(st, "psicologo");
C.alvoMoral = (st, j) => 60 + (doHumano(st, j) ? 8 * C.q(st, "psicologo") + BFC.tecnico.moral(st) : 0);
C.decaimentoSuspeita = (st, clube) => REGRAS_BAST.decaimentoSuspeita + (clube.id === st.humano ? 0.6 * C.q(st, "juridico") : 0);
C.atenuanteCulpa = (st, clube) => (clube.id === st.humano ? 0.2 * C.q(st, "juridico") : 0);
C.mostraPropensao = (st, j) => j.propLesao > 1.2 && (j.lesoesTotais >= 2 || C.q(st, "medico") >= 0.5);
C.custoStaff = (clube) => Object.values(clube.staff || {}).reduce((s, x) => s + (x ? x.salario : 0), 0);

C.contratarStaff = function (st, papel, i) {
  const h = humanoDe(st), cand = st.car.candidatos[papel][i];
  if (!cand) return null;
  h.staff = h.staff || {};
  const saiu = h.staff[papel];
  h.staff[papel] = cand;
  st.car.candidatos[papel].splice(i, 1);
  BFC.rng.semear(st.rng);
  st.car.candidatos[papel].push(gerarCandidatos()[0]);
  st.rng = BFC.rng.s;
  BFC.noticia(st, `O ${h.nomeCurto} contrata ${cand.nome} como ${PAPEIS[papel].nome.toLowerCase()}.`);
  return `${cand.nome} contratado${saiu ? `, no lugar de ${saiu.nome}` : ""}.`;
};

C.dispensarStaff = function (st, papel) {
  const h = humanoDe(st), s = h.staff?.[papel];
  if (!s) return null;
  h.staff[papel] = null;
  return `${s.nome} deixa o clube.`;
};

// ---------- Diretoria e objetivo ----------

function rankForca(st, comp, h) {
  return comp.participantes.slice().sort((a, b) => BFC.forcaClube(st, st.clubes[b]) - BFC.forcaClube(st, st.clubes[a])).indexOf(h.id) + 1;
}

// Objetivo da temporada pela força do elenco dentro da liga (ou do estadual, para quem está fora das séries)
C.definirObjetivo = function (st) {
  const h = humanoDe(st);
  const liga = Object.values(st.comps).find((c) => c.tipo === "liga" && c.participantes.includes(h.id));
  const comp = liga || Object.values(st.comps).find((c) => c.tipo === "estadual" && c.participantes.includes(h.id));
  if (!comp) { st.car.objetivo = null; return; }
  const r = rankForca(st, comp, h);
  let alvo, texto;
  // Série D: medido pela fase alcançada no mata-mata (índice em comp.fases)
  if (liga?.div === "D") {
    const [fase, txt] = r <= 8 ? [4, "Acesso: chegar à semifinal da Série D"] : r <= 32 ? [2, "Chegar às oitavas de final da Série D"] : [0, "Passar da fase de grupos da Série D"];
    st.car.objetivo = { comp: comp.id, fase, texto: txt };
    return;
  }
  if (liga?.fora) [alvo, texto] = BFC.fora.objetivo(liga.fora, r, comp.participantes.length);
  else if (!liga) [alvo, texto] = r <= 4 ? [4, "Chegar à semifinal do estadual"] : [Math.ceil(comp.participantes.length / 2), "Terminar na metade de cima do estadual"];
  else if (liga.div === "A") [alvo, texto] = r <= 3 ? [2, "Brigar pelo título: terminar entre os 2 primeiros"] : r <= 8 ? [6, "Vaga continental: terminar entre os 6 primeiros"] : r <= 14 ? [12, "Meio de tabela: terminar entre os 12 primeiros"] : [16, "Escapar do rebaixamento"];
  else if (liga.div === "B") [alvo, texto] = r <= 5 ? [6, "Acesso: terminar entre os 6 e ir ao menos ao playoff"] : r <= 12 ? [12, "Meio de tabela: terminar entre os 12 primeiros"] : [16, "Escapar do rebaixamento"];
  else [alvo, texto] = r <= 5 ? [4, "Acesso: terminar entre os 4 primeiros"] : r <= 12 ? [10, "Terminar entre os 10 primeiros"] : [16, "Escapar do rebaixamento"];
  st.car.objetivo = { comp: comp.id, alvo, texto };
};

C.posicaoObjetivo = function (st) {
  const o = st.car.objetivo, comp = o && st.comps[o.comp];
  return comp ? BFC.posicaoNaComp(st, comp, st.humano) : null;
};

// Última fase do mata-mata em que o humano entrou (-1 = não passou da primeira fase)
C.faseAlcancada = function (st, comp) {
  let k = -1;
  comp.fases.forEach((f, i) => { if (f.confrontos?.some((c) => c.a === st.humano || c.b === st.humano)) k = i; });
  return k;
};

C.rotuloConfianca = (v) => (v >= 75 ? "Prestigiado" : v >= 50 ? "Estável" : v >= 35 ? "Pressionado" : "Cargo ameaçado");

function demitir(st, motivo) {
  if (st.bast.demitido) return; // vale o primeiro motivo
  const h = humanoDe(st);
  st.bast.demitido = true;
  st.bast.motivoDemissao = motivo;
  st.tecnico.reputacao = Math.max(0, st.tecnico.reputacao - 5);
  BFC.noticia(st, motivo === "rebaixamento" ? `O ${h.nomeCurto} cai de divisão e demite ${st.tecnico.nome}.` : motivo === "objetivo"
    ? `O ${h.nomeCurto} não renova com ${st.tecnico.nome} depois de uma temporada abaixo do esperado.`
    : `A diretoria do ${h.nomeCurto} demite ${st.tecnico.nome} após a sequência de maus resultados.`);
}

C.demitir = demitir;

// Chamado em BFC.bastidores.assumir: novo clube, nova diretoria
C.aoAssumir = function (st) {
  Object.assign(st.car, { confianca: 60, jogosNoClube: 0, coletivas: {}, propostas: [], sabotagem: null, boatos: [] });
  st.bast.motivoDemissao = null;
  C.definirObjetivo(st);
};

// ---------- Antes e depois do jogo ----------

function proximoJogo(st) {
  return Object.values(st.jogos)
    .filter((g) => g.gc === null && g.data >= st.dataIdx && (g.casa === st.humano || g.fora === st.humano))
    .sort((a, b) => a.data - b.data)[0];
}

// Técnico que aceitou sabotar o clube atual: o time entrega o jogo combinado
C.antesDoJogo = function (st, jogo) {
  const s = st.car.sabotagem;
  if (!s || s.jogo !== jogo.id) return {};
  return { entrega: jogo.casa === st.humano ? 0 : 1 };
};

C.depoisDoJogo = function (st, jogo) {
  const h = humanoDe(st);
  if (jogo.casa !== h.id && jogo.fora !== h.id) return;
  const lado = jogo.casa === h.id ? 0 : 1, adv = st.clubes[lado === 0 ? jogo.fora : jogo.casa];
  const saldo = lado === 0 ? jogo.gc - jogo.gf : jogo.gf - jogo.gc;
  const pts = saldo > 0 ? 3 : saldo < 0 ? 0 : 1;
  // Pontos esperados pela diferença de força, com mando
  const d = BFC.forcaClube(st, h) - BFC.forcaClube(st, adv) + (lado === 0 ? 2 : -2);
  const esperado = BFC.limitar(1.35 + 0.12 * d, 0.3, 2.6);
  let delta = (pts - esperado) * REGRAS_CAR.confiancaPorPonto;
  if (st.comps[jogo.comp].tipo === "estadual") delta *= 0.6;
  if (jogo.mata) delta *= 1.3;
  const col = st.car.coletivas[jogo.id];
  if (col === "paciencia") delta *= 0.5;
  if (col === "prometer") {
    if (pts === 3) { delta += 3; st.tecnico.reputacao = Math.min(100, st.tecnico.reputacao + 1); }
    if (pts === 0) { delta -= 4; st.tecnico.reputacao = Math.max(0, st.tecnico.reputacao - 1); }
  }
  delete st.car.coletivas[jogo.id];
  if (delta < 0) delta *= BFC.tecnico.fatorPressao(st) * BFC.nivel(st).cobranca;
  BFC.tecnico.depoisDoJogo(st, jogo);
  st.car.confianca = BFC.limitar(st.car.confianca + delta + (60 - st.car.confianca) * REGRAS_CAR.reversao, 0, 100);
  st.car.jogosNoClube++;
  if (st.car.sabotagem?.jogo === jogo.id) {
    st.car.sabotagem.feito = true;
    registrarAto(st, h, "jogo entregue pelo técnico", 12);
    h.suspeita = BFC.limitar(h.suspeita + 8, 0, 100);
  } else if (st.car.confianca < REGRAS_CAR.limiteDemissao && st.car.jogosNoClube >= REGRAS_CAR.carenciaJogos && !st.bast.demitido) {
    demitir(st, "resultados");
  }
};

// ---------- Coletiva ----------

C.coletiva = function (st, tipo) {
  const jogo = BFC.jogoHumanoNaData(st, st.dataIdx), h = humanoDe(st);
  if (!jogo) return "Seu time não joga nesta data.";
  if (st.car.coletivas[jogo.id]) return "Você já deu a coletiva deste jogo.";
  let msg;
  if (tipo === "arbitragem") {
    msg = BFC.bastidores.influenciar(st, "pressao");
  } else {
    const ganho = { elogiar: 3, prometer: 4, paciencia: 0 }[tipo];
    for (const j of BFC.elencoDe(st, h)) j.moral = Math.min(100, j.moral + ganho);
    msg = {
      elogiar: "Você elogia o grupo. O vestiário gostou.",
      prometer: `Você promete vitória contra o ${st.clubes[jogo.casa === h.id ? jogo.fora : jogo.casa].nomeCurto}. A torcida vai cobrar.`,
      paciencia: "Você pede paciência e fala em processo. A diretoria ouviu.",
    }[tipo];
  }
  st.car.coletivas[jogo.id] = tipo;
  return msg;
};

// ---------- Propostas ao técnico ----------

function gerarProposta(st) {
  if (st.car.propostas.length || st.car.sabotagem || st.car.jogosNoClube < 10 || st.bast.demitido) return;
  const rep = st.tecnico.reputacao;
  if (!rng().chance(REGRAS_CAR.propostaPorData * (0.5 + rep / 100) * BFC.tecnico.fatorPropostas(st) * (st.car.confianca >= 75 ? 2 : 1))) return; // quem vai bem é mais procurado
  const h = humanoDe(st);
  const pool = Object.values(st.clubes).filter((c) => c.id !== h.id && c.divisao && Math.abs(c.reputacao - rep) <= 12 && BFC.tecnico.podePagar(st, c));
  // Convites de fora: no Mundial eles vêm mais que os daqui
  const la = BFC.fora.interessados(st), c = la.length && (!pool.length || rng().chance(st.modo === "mundial" ? 0.75 : h.exterior ? 0.6 : 0.25)) ? rng().pick(la) : pool.length ? rng().pick(pool) : null;
  if (!c) return;
  const p = { id: "c" + st.car.prox++, clube: c.id, expira: st.dataIdx + 2, tipo: "normal", bonus: 0 };
  if (!c.exterior && !h.exterior && rng().chance(REGRAS_CAR.propostaComSuborno)) {
    const base = porte(BONUS_POR_FORA, c), prox = proximoJogo(st);
    if (prox && rng().chance(0.4)) {
      Object.assign(p, { tipo: "sabotagem", bonus: base * 3, jogo: prox.id });
      p.texto = `Um empresário ligado ao ${c.nomeCurto} oferece ${BFC.dinheiro(p.bonus)} por fora se você aceitar e o ${h.nomeCurto} perder o próximo jogo antes da sua saída.`;
    } else {
      Object.assign(p, { tipo: "luvas", bonus: base });
      p.texto = `A ${rng().pick(CASAS)}, patrocinadora do ${c.nomeCurto}, oferece ${BFC.dinheiro(p.bonus)} por fora para você aceitar.`;
    }
  }
  BFC.tecnico.completarOferta(st, p, rng().next());
  st.car.propostas.push(p);
  BFC.noticia(st, `O ${c.nomeCurto}${c.exterior ? ` (${c.pais})` : ""} procura ${st.tecnico.nome} com uma proposta de ${BFC.dinheiro(p.salario)} por mês. Veja em Início.`);
}

// Depois de um acesso, um título ou a meta cumprida, clubes do mesmo nível ou de um degrau acima procuram o técnico.
// Chamado com a temporada nova já montada; devolve as ofertas criadas.
C.ofertasDaVirada = function (st, { subiu, titulos, cumpriu }) {
  st.car.virada = st.ano;
  if (st.bast.demitido) return [];
  const h = humanoDe(st), DIVS = ["A", "B", "C", "D"], meu = DIVS.indexOf(divDe(h));
  const pontos = (subiu ? 2 : 0) + 2 * titulos.nacionais + titulos.estaduais + (cumpriu ? 1 : 0);
  const n = pontos >= 4 ? 3 : pontos >= 2 ? 2 : pontos && rng().chance(0.5) ? 1 : 0;
  // Lá fora o convite segue a sua fama. No Mundial sempre chega um, a não ser depois de um ano ruim
  const la = BFC.fora.interessados(st, pontos >= 2 ? 14 : 8);
  const querem = !la.length ? 0 : st.modo === "mundial" ? (pontos >= 2 ? 2 : pontos || st.car.confianca >= 45 ? 1 : 0) : pontos >= 2 ? 1 : pontos && rng().chance(0.4) ? 1 : 0;
  const alvo = Math.max(st.tecnico.reputacao, h.reputacao) + 5;
  const perto = Object.values(st.clubes)
    .filter((c) => c.id !== h.id && c.divisao && [meu, meu - 1].includes(DIVS.indexOf(c.divisao)) && BFC.tecnico.podePagar(st, c));
  // No máximo uma de divisão acima, e dos menores de lá
  const acima = perto.filter((c) => c.divisao !== h.divisao).sort((a, b) => a.reputacao - b.reputacao).slice(0, 6);
  const mesma = perto.filter((c) => c.divisao === h.divisao).sort((a, b) => Math.abs(a.reputacao - alvo) - Math.abs(b.reputacao - alvo)).slice(0, 8);
  const lista = [...rng().embaralhar(acima).slice(0, 1), ...rng().embaralhar(mesma)];
  const novas = [...rng().embaralhar(la).slice(0, querem), ...(h.exterior ? [] : lista.slice(0, Math.max(0, n - querem)))].map((c) => BFC.tecnico.completarOferta(st, { id: "c" + st.car.prox++, clube: c.id, expira: st.dataIdx + 8, tipo: "normal", bonus: 0 }, rng().next()));
  st.car.propostas.push(...novas);
  if (novas.length) BFC.noticia(st, `Depois da boa temporada, ${st.tecnico.nome} é procurado: ${novas.map((p) => BFC.clubeDe(st, p.clube).nomeCurto).join(", ")}. Veja em Início.`);
  return novas;
};

C.responderProposta = function (st, id, aceitar) {
  const p = st.car.propostas.find((x) => x.id === id);
  if (!p) return null;
  st.car.propostas = st.car.propostas.filter((x) => x !== p);
  BFC.tecnico.completarOferta(st, p);
  const c = BFC.clubeDe(st, p.clube), h = humanoDe(st);
  BFC.rng.semear(st.rng);
  let msg;
  if (!aceitar) {
    msg = `Você recusa o ${c.nomeCurto}.`;
    if (rng().chance(0.3)) {
      st.car.confianca = Math.min(100, st.car.confianca + 3);
      BFC.noticia(st, `${st.tecnico.nome} recusa sondagem do ${c.nomeCurto} e ganha pontos com a diretoria do ${h.nomeCurto}.`);
    }
  } else if (p.tipo === "sabotagem") {
    st.car.sabotagem = { clube: p.clube, jogo: p.jogo, bonus: p.bonus, salario: p.salario, assinatura: p.assinatura };
    st.tecnico.suspeita = BFC.limitar(st.tecnico.suspeita + 15, 0, 100);
    msg = `Combinado. Depois do próximo jogo você assume o ${c.nomeCurto} e recebe ${BFC.dinheiro(p.bonus)}.`;
  } else {
    if (p.tipo === "luvas") {
      BFC.tecnico.mover(st, p.bonus, "Dinheiro por fora");
      st.tecnico.suspeita = BFC.limitar(st.tecnico.suspeita + 10, 0, 100);
    }
    BFC.noticia(st, `${st.tecnico.nome} deixa o ${h.nomeCurto}.`);
    BFC.bastidores.assumir(st, c.id, p.salario);
    BFC.tecnico.mover(st, p.assinatura, "Bônus de assinatura");
    msg = `Você é o novo técnico do ${c.nomeCurto}, com salário de ${BFC.dinheiro(p.salario)} por mês${p.bonus ? `, com ${BFC.dinheiro(p.bonus)} por fora no bolso` : ""}.`;
  }
  st.rng = BFC.rng.s;
  return msg;
};

// ---------- Boatos ----------

// Cada gerador devolve um boato verdadeiro ou falso sobre o estado real do jogo, ou null se não houver material
const BOATOS = {
  insatisfeito(st, h, verdade) {
    const pool = BFC.elencoDe(st, h).filter((j) => !j.real && (verdade ? j.querSair || j.moral < 40 : !j.querSair && j.moral >= 55));
    const j = pool.length && rng().pick(pool);
    return j && { texto: `${j.nome} estaria insatisfeito no ${h.nomeCurto} e já conversa com outros clubes.` };
  },
  apostas(st, h, verdade) {
    const pool = BFC.elencoDe(st, h).filter((j) => !j.real && (verdade ? j.aliciado : !j.aliciado && j.disciplina < 50 && !(j.afastado > 0)));
    const j = pool.length && rng().pick(pool);
    return j && { texto: `${j.nome} estaria sendo assediado por apostadores.`, alvo: j.id, acao: "apurar" };
  },
  corrupcao(st, h, verdade) {
    const pool = Object.values(st.clubes).filter((c) => c.id !== h.id && ["A", "B", "C"].includes(c.divisao) && !!c.corrupto === verdade);
    const c = pool.length && rng().pick(pool);
    return c && { texto: `Dirigentes do ${c.nomeCurto} teriam ligação com membros da arbitragem.`, alvo: c.id, acao: "denunciar" };
  },
  cobica(st, h, verdade) {
    const j = BFC.elencoDe(st, h).sort((a, b) => b.forca - a.forca)[rng().int(0, 4)];
    const pool = Object.values(st.clubes).filter((c) => c.id !== h.id && (c.divisao || c.exterior) && BFC.forcaClube(st, c) >= j.forca - 8);
    const c = pool.length && rng().pick(pool);
    if (!c) return null;
    if (verdade) j.cobica = { clube: c.id, ate: st.dataIdx + 15 };
    return { texto: `O ${c.nomeCurto} estaria de olho em ${j.nome}.` };
  },
  diretoria(st, h, verdade) {
    if (verdade !== st.car.confianca < 35 || (!verdade && st.car.confianca < 50)) return null;
    return { texto: `A diretoria do ${h.nomeCurto} já teria sondado substitutos para ${st.tecnico.nome}.` };
  },
};

function gerarBoato(st) {
  if (!rng().chance(REGRAS_CAR.boatoPorData)) return;
  const h = humanoDe(st), fonte = rng().pick(FONTES), verdade = rng().chance(fonte.cred);
  // Ordem sorteada com peso: interesse de outro clube quase sempre tem material, então pesa menos
  const pesos = { insatisfeito: 3, apostas: 3, corrupcao: 2, cobica: 1, diretoria: 3 };
  const tipos = Object.keys(BOATOS);
  while (tipos.length) {
    const tipo = rng().pesado(tipos, (t) => pesos[t]);
    tipos.splice(tipos.indexOf(tipo), 1);
    const b = BOATOS[tipo](st, h, verdade);
    if (!b) continue;
    st.car.boatos.unshift({ id: "b" + st.car.prox++, data: st.calendario[st.dataIdx].data, fonte: fonte.nome, cred: fonte.cred, tipo, verdade, acao: null, alvo: null, resolvido: null, ...b });
    st.car.boatos.length = Math.min(st.car.boatos.length, 15);
    return;
  }
}

C.agirBoato = function (st, id) {
  const b = st.car.boatos.find((x) => x.id === id), h = humanoDe(st);
  if (!b || b.resolvido || !b.acao) return null;
  if (b.acao === "denunciar") {
    const c = st.clubes[b.alvo];
    if (b.verdade) {
      BFC.rng.semear(st.rng);
      abrirInvestigacao(st, c, true);
      st.rng = BFC.rng.s;
      st.tecnico.reputacao = Math.min(100, st.tecnico.reputacao + 2);
      BFC.noticia(st, `Após denúncia de ${st.tecnico.nome}, o STJD investiga o ${c.nomeCurto}.`);
      b.resolvido = "Denúncia aceita: o STJD abriu investigação.";
    } else {
      st.tecnico.reputacao = Math.max(0, st.tecnico.reputacao - 3);
      BFC.noticia(st, `${st.tecnico.nome} acusa o ${c.nomeCurto} sem provas e é criticado.`);
      b.resolvido = "Não havia nada. Sua acusação pegou mal.";
    }
  } else {
    const j = st.jogadores[b.alvo];
    if (!j || j.clube !== h.id) b.resolvido = "O jogador não está mais no clube.";
    else if (b.verdade && j.aliciado) {
      Object.assign(j, { aliciado: false, afastado: 180, justaCausa: true });
      h.reputacao = Math.max(0, h.reputacao - 1);
      BFC.noticia(st, `O ${h.nomeCurto} afasta ${j.nome} preventivamente após apuração interna sobre apostas.`);
      b.resolvido = `Era verdade. ${j.nome} está afastado e pode ser dispensado por justa causa.`;
    } else {
      j.moral = Math.max(0, j.moral - 20);
      b.resolvido = `Nada encontrado. ${j.nome} se sentiu acusado.`;
    }
  }
  return b.resolvido;
};

// ---------- Processos jurídicos ----------

// Oportunidades de processo abertas ao humano agora: impugnar arbitragem, recorrer de punição, defender-se
C.custoProcesso = (st) => Math.round(porte(REGRAS_CAR.honorarios, humanoDe(st)) * (humanoDe(st).staff?.juridico ? 0.5 : 1));
C.chanceProcesso = (st, extra = 0) => BFC.limitar(REGRAS_CAR.processoBase + REGRAS_CAR.processoPorNivel * C.q(st, "juridico") + extra, 0.05, 0.9);

C.registrarPunicao = function (st, dados) {
  st.car.recursos = st.car.recursos || [];
  st.car.recursos.push({ id: "r" + st.car.prox++, expira: st.dataIdx + 3, ...dados });
};

C.oportunidades = function (st) {
  const h = humanoDe(st), out = [], feitos = new Set((st.car.processos || []).map((p) => p.alvo));
  for (const g of Object.values(st.jogos)) {
    if (g.gc === null || !g.errosContra || g.data < st.dataIdx - 2 || feitos.has(g.id)) continue;
    if (g.casa !== h.id && g.fora !== h.id) continue;
    const adv = st.clubes[g.casa === h.id ? g.fora : g.casa];
    out.push({ tipo: "impugnar", alvo: g.id, chance: C.chanceProcesso(st, 0.08 * Math.min(3, g.errosContra) + (g.compradoContra ? 0.2 : 0)),
      texto: `Impugnar a arbitragem de ${h.nomeCurto} x ${adv.nomeCurto}: ${g.errosContra} lance(s) errado(s) contra você.` });
  }
  for (const r of st.car.recursos || []) {
    if (feitos.has(r.id) || r.expira < st.dataIdx) continue;
    const pena = r.grav === 0 ? `multa de ${BFC.dinheiro(r.multa)}` : r.pts ? `perda de ${r.pts} pontos` : "rebaixamento";
    out.push({ tipo: "recurso", alvo: r.id, chance: C.chanceProcesso(st, r.grav === 2 ? -0.1 : 0), texto: `Recorrer da punição do STJD: ${pena}.` });
  }
  for (const inv of st.bast.investigacoes) {
    if (inv.clube !== h.id || inv.defesa || feitos.has("inv-" + inv.aberta)) continue;
    out.push({ tipo: "defesa", alvo: "inv-" + inv.aberta, chance: null,
      texto: `Montar a defesa na investigação do STJD: a chance de condenação cai ${Math.round(100 * Math.max(0.05, REGRAS_CAR.defesaPorNivel * C.q(st, "juridico")))} pontos.` });
  }
  return out;
};

C.abrirProcesso = function (st, tipo, alvo) {
  const h = humanoDe(st), op = C.oportunidades(st).find((o) => o.tipo === tipo && o.alvo === alvo);
  if (!op) return "Esse processo não está mais disponível.";
  const custo = C.custoProcesso(st);
  if (custo > h.caixa) return `O caixa não cobre os honorários (${BFC.dinheiro(custo)}).`;
  h.caixa -= custo;
  st.car.processos = st.car.processos || [];
  if (tipo === "defesa") {
    const inv = st.bast.investigacoes.find((i) => "inv-" + i.aberta === alvo);
    inv.defesa = Math.max(0.05, REGRAS_CAR.defesaPorNivel * C.q(st, "juridico"));
    st.car.processos.push({ tipo, alvo, conclui: st.dataIdx, resolvido: true });
    return `Defesa montada por ${BFC.dinheiro(custo)}. A investigação segue no STJD.`;
  }
  st.car.processos.push({ tipo, alvo, chance: op.chance, conclui: st.dataIdx + 2, resolvido: false });
  return `Processo aberto por ${BFC.dinheiro(custo)}. O julgamento sai em duas datas.`;
};

function julgar(st, p) {
  const h = humanoDe(st);
  p.resolvido = true;
  const venceu = rng().chance(p.chance);
  if (p.tipo === "impugnar") {
    const g = st.jogos[p.alvo];
    if (!g) return;
    const adv = st.clubes[g.casa === h.id ? g.fora : g.casa], arb = st.arbitros[g.arbitro];
    if (!venceu) return BFC.noticia(st, `STJD nega o pedido do ${h.nomeCurto} contra a arbitragem de ${arb.nome}.`);
    arb.banido = true;
    st.tecnico.reputacao = Math.min(100, st.tecnico.reputacao + 2);
    BFC.noticia(st, `STJD dá razão ao ${h.nomeCurto}: o árbitro ${arb.nome} é afastado.`);
    if (g.compradoContra) {
      abrirInvestigacao(st, adv, true);
      BFC.noticia(st, `O processo revela contato de dirigentes do ${adv.nomeCurto} com a arbitragem. O STJD abre investigação.`);
    }
  } else if (p.tipo === "recurso") {
    const r = (st.car.recursos || []).find((x) => x.id === p.alvo);
    if (!r) return;
    if (!venceu) return BFC.noticia(st, `STJD mantém a punição ao ${h.nomeCurto}.`);
    if (r.grav === 0) { h.caixa += r.multa; BFC.noticia(st, `Recurso aceito: o ${h.nomeCurto} recupera a multa de ${BFC.dinheiro(r.multa)}.`); }
    else if (r.pts) {
      const comp = st.comps[r.comp];
      if (!comp) h.penaProxima = Math.max(0, (h.penaProxima || 0) - r.pts);
      if (comp) comp.tabela[h.id].pp = Math.max(0, (comp.tabela[h.id].pp || 0) - r.pts);
      BFC.noticia(st, `Recurso aceito: o ${h.nomeCurto} recupera ${r.pts} pontos.`);
    } else {
      h.rebaixamentoForcado = false;
      const comp = Object.values(st.comps).find((c) => c.tipo === "liga" && c.participantes.includes(h.id));
      if (comp) comp.tabela[h.id].pp = (comp.tabela[h.id].pp || 0) + 6;
      BFC.noticia(st, `Recurso aceito em parte: o rebaixamento do ${h.nomeCurto} vira perda de 6 pontos.`);
    }
  }
}

// ---------- Fim de cada data e de temporada ----------

// Salário do técnico, pago no fechamento do mês
C.aoFecharMes = function (st) {
  BFC.tecnico.aoFecharMes(st);
};

C.aoFimDaData = function (st, idx) {
  const h = humanoDe(st);
  const s = st.car.sabotagem;
  if (s?.feito) {
    st.car.sabotagem = null;
    BFC.tecnico.mover(st, s.bonus, "Dinheiro por fora");
    BFC.noticia(st, `${st.tecnico.nome} deixa o ${h.nomeCurto} logo após a derrota.`);
    BFC.bastidores.assumir(st, s.clube, s.salario);
    if (s.assinatura) BFC.tecnico.mover(st, s.assinatura, "Bônus de assinatura");
  } else if (s && !st.jogos[s.jogo]) {
    st.car.sabotagem = null; // jogo deixou de existir (virada de temporada)
  }
  BFC.tecnico.aoFimDaData(st, idx);
  gerarProposta(st);
  gerarBoato(st);
  for (const p of (st.car.processos || []).filter((x) => !x.resolvido && x.conclui <= idx)) julgar(st, p);
  for (const p of st.car.propostas.filter((x) => x.expira <= idx)) {
    st.car.propostas = st.car.propostas.filter((x) => x !== p);
    BFC.noticia(st, `Sem resposta, o ${BFC.clubeDe(st, p.clube).nomeCurto} desiste de ${st.tecnico.nome}.`);
  }
};

// Avalia o objetivo antes de as competições serem apagadas
C.aoFimTemporada = function (st) {
  const o = st.car.objetivo;
  if (!o) return null;
  if (o.fase != null) {
    const comp = st.comps[o.comp], k = comp ? C.faseAlcancada(st, comp) : -1;
    const cumpriu = k >= o.fase;
    st.car.confianca = BFC.limitar(st.car.confianca + (cumpriu ? REGRAS_CAR.objetivoCumprido : -REGRAS_CAR.objetivoFalho), 0, 100);
    st.tecnico.reputacao = BFC.limitar(st.tecnico.reputacao + (cumpriu ? 3 : -3), 0, 100);
    if (!cumpriu && st.car.confianca < 25) demitir(st, "objetivo");
    return `${o.texto}: ${cumpriu ? "cumprido" : "não cumprido"} (${k >= 0 ? `chegou à ${comp.fases[k].nome}` : "caiu na fase de grupos"}).`;
  }
  const pos = C.posicaoObjetivo(st), cumpriu = pos && pos <= o.alvo;
  st.car.confianca = BFC.limitar(st.car.confianca + (cumpriu ? REGRAS_CAR.objetivoCumprido : -REGRAS_CAR.objetivoFalho), 0, 100);
  st.tecnico.reputacao = BFC.limitar(st.tecnico.reputacao + (cumpriu ? 3 : -3), 0, 100);
  if (!cumpriu && st.car.confianca < 25) demitir(st, "objetivo");
  return `${o.texto}: ${cumpriu ? "cumprido" : "não cumprido"} (${pos}º).`;
};

C.aoIniciarTemporada = function (st) {
  st.car.coletivas = {};
  st.car.processos = [];
  st.car.recursos = [];
  st.car.propostas = [];
  for (const p of Object.keys(PAPEIS)) st.car.candidatos[p] = gerarCandidatos();
  C.definirObjetivo(st);
};
