// Bastidores FC — uso privado, estudo. Não distribuir.
// Motor de partida por setores: o meio decide a posse, o ataque contra defesa e goleiro decide o gol.
var BFC = window.BFC || (window.BFC = {});

BFC.POSTURAS = {
  defensiva: { atk: 0.8, exp: 0.85 },
  equilibrada: { atk: 1, exp: 1 },
  ofensiva: { atk: 1.2, exp: 1.15 },
};

const REGRAS = {
  chancesPorJogo: 24,    // soma das chances dos dois times quando a posse é 50/50
  conversaoBase: 0.069,  // chance de gol de uma finalização entre times iguais
  expoente: 2.3,         // quanto a diferença ataque × defesa pesa na conversão
  posseMin: 0.2,         // piso de posse, evita o abuso de tirar todo o meio-campo
  expoentePosse: 3,      // quanto a diferença de meio-campo pesa na posse (1 = proporcional)
  mandante: 0.05,
  amareloPorMin: 0.027,
  vermelhoPorMin: 0.0006,
  cautelaAmarelado: 0.3, // peso de quem já tem amarelo no sorteio do próximo cartão (1 = sem cautela)
  lesaoPorMin: 0.0012,
  substituicoes: 5,
  lanceDuvidosoPorMin: 0.005, // pênaltis e impedimentos que dependem do árbitro
  conversaoPenalti: 0.76,
  // Retorno decrescente por setor: cada jogador a mais vale esta fração do anterior (1 = soma simples).
  // Sem isso, empilhar atacantes vence sempre (2-3-5 fazia 1,98 ponto por jogo no Laboratório).
  retornoDefesa: 0.95,
  retornoMeio: 0.7,
  retornoAtaque: 0.4,
  // Forma do dia: cada jogador sorteia, antes do jogo, se está num dia ruim, normal ou bom.
  // A moral desloca as chances: moral 85 tira 10 pontos do dia ruim e põe no bom.
  diaRuim: 0.2,
  diaBom: 0.2,
  fatorDiaRuim: 0.86,
  fatorDiaBom: 1.14,
  posicionamento: 0.3,   // quanto adiantar ou recuar uma linha inteira transfere entre setores
  faltaDireta: 0.06,     // parte das finalizações que é falta direta, com o batedor
  conversaoFalta: 0.8,   // quanto a falta converte em relação a uma finalização comum
  pesoFinalizador: 1,    // quanto a qualidade de quem chuta pesa na conversão (0 = só o setor importa)
};
BFC.REGRAS = REGRAS;

const NARRA = {
  finalizacao: [
    "bate cruzado, sem chance para o goleiro",
    "sobe mais que a zaga e cabeceia no canto",
    "aproveita o rebote e empurra para as redes",
    "chuta forte de fora da área, no ângulo",
    "toca por cobertura na saída do goleiro",
    "domina na área, gira e finaliza",
    "completa o cruzamento rasteiro de primeira",
  ],
  falta: ["cobra a falta por cima da barreira, no ângulo", "bate falta rasteira no canto do goleiro", "solta uma bomba de falta"],
  faltaPerdida: ["{j} cobra a falta e a bola explode na barreira.", "Falta perigosa! {j} bate colocado e {g} espalma.", "{j} cobra a falta por cima do gol."],
  perdida: [
    "{j} arrisca de longe, a bola passa raspando a trave.",
    "{j} cabeceia firme, {g} faz grande defesa.",
    "Chance clara! {j} fica cara a cara e manda por cima.",
    "{j} acerta a trave!",
    "{j} finaliza mascado, fácil para {g}.",
    "{g} sai bem do gol e abafa o chute de {j}.",
  ],
};

function preencher(modelo, dados) {
  return modelo.replace(/\{(\w)\}/g, (_, k) => dados[k] ?? "");
}

// Quanto cada característica muda a contribuição do jogador ao setor em que joga
const TRACO = { marcador: { DEF: 1.03, MEI: 1.02 }, velocista: { DEF: 1.01, MEI: 1.02, ATA: 1.02 }, maestro: { MEI: 1.03 }, driblador: { MEI: 1.01, ATA: 1.03 }, muralha: { GOL: 1.04 }, aereo: { DEF: 1.01 } };
const PUXA = { VOL: -0.3, MA: 0.3 }; // volante ajuda atrás, meia-atacante ajuda na frente

const SETOR = { DEF: ["retornoDefesa", 4], MEI: ["retornoMeio", 4], ATA: ["retornoAtaque", 2] }; // regra e número de referência

// Quem joga adiantado ou recuado (lg = [avanço, lado], em % do campo) tira força de um setor e dá a outro.
// O peso de cada setor no resultado mantém a troca neutra entre times iguais: vale pelo adversário, não sempre.
const PESO_SETOR = { DEF: 1.5, MEI: 3, ATA: 2.3 };
const AVANCA = { DEF: ["DEF", "MEI"], MEI: ["MEI", "ATA"], ATA: ["MEI", "ATA"] };  // [perde, ganha]
const RECUA = { DEF: ["MEI", "DEF"], MEI: ["MEI", "DEF"], ATA: ["ATA", "MEI"] };
function posicionar(lado, s, v) {
  for (const e of lado.campo) {
    const puxa = PUXA[e.fn] || 0;
    if ((!e.lg?.[0] && !puxa) || e.pos === "GOL") continue;
    const parte = lado.ef(e) / Math.max(1, v[e.pos].reduce((t, x) => t + x, 0)), a = BFC.limitar((e.lg?.[0] || 0) / BFC.PERIMETRO.x + puxa, -1, 1);
    const [perde, ganha] = (a > 0 ? AVANCA : RECUA)[e.pos], q = REGRAS.posicionamento * Math.abs(a) * parte;
    s[perde] *= Math.max(0.5, 1 - q / PESO_SETOR[perde]);
    s[ganha] *= 1 + q / PESO_SETOR[ganha];
  }
}

// Força de cada setor. Na formação de referência (4 defensores, 4 meias, 2 atacantes) vale a média dos
// jogadores; acima disso cada um a mais rende menos, do melhor para o pior.
function setores(lado) {
  const v = { GOL: [], DEF: [], MEI: [], ATA: [] };
  let soma = 0;
  for (const e of lado.campo) {
    const x = lado.ef(e) * lado.traco(e);
    v[e.pos].push(x);
    soma += x;
  }
  const s = { GOL: v.GOL.length ? v.GOL[0] : 0.4 * soma / Math.max(1, lado.campo.length) };
  for (const [pos, [regra, ref]] of Object.entries(SETOR)) {
    const d = Math.min(REGRAS[regra], 0.9999);
    let total = 0, peso = 1;
    for (const x of v[pos].sort((a, b) => b - a)) { total += x * peso; peso *= d; }
    s[pos] = total * (1 - d) / (1 - Math.pow(d, ref));
  }
  posicionar(lado, s, v);
  return s;
}

// Sorteia a forma do dia de cada jogador do elenco relacionado
function sortearDia(jogadores) {
  const dia = new Map();
  for (const j of jogadores) {
    const desvio = ((j.moral ?? 60) - 60) / 250;
    const pRuim = BFC.limitar(REGRAS.diaRuim - desvio, 0, 1), pBom = BFC.limitar(REGRAS.diaBom + desvio, 0, 1);
    const x = BFC.rng.next();
    dia.set(j.id, x < pRuim ? "ruim" : x < pRuim + pBom ? "bom" : "normal");
  }
  return dia;
}

const FATOR_DIA = { ruim: () => REGRAS.fatorDiaRuim, bom: () => REGRAS.fatorDiaBom, normal: () => 1 };

// Completa a posição detalhada de quem veio só com o setor
const comFuncao = (campo) => { const f = campo.every((e) => e.fn) ? null : BFC.funcoesDe(campo); return campo.map((e, i) => ({ ...e, fn: e.fn || f[i] })); };

function prepararLado(t, entrega) {
  const emCampo = new Set(t.escalados.map((e) => e.j.id));
  const dia = sortearDia([...t.escalados.map((e) => e.j), ...t.banco.filter((j) => !emCampo.has(j.id))]);
  const postura = { ...BFC.POSTURAS[t.postura || "equilibrada"] };
  // Time que entrega o jogo ataca menos e se expõe mais
  if (entrega) { postura.atk *= 0.65; postura.exp *= 1.35; }
  return {
    clube: t.clube,
    postura,
    campo: comFuncao(t.escalados),
    banco: t.banco.filter((j) => !emCampo.has(j.id)),
    jogaram: new Set(emCampo),
    amarelados: new Set(),
    subs: 0,
    posturaNome: t.postura || "equilibrada",
    formacao: t.clube?.formacao || null,
    entrega: !!entrega,
    dia,
    // Posição, forma, moral e dia não mudam durante o jogo: a conta fica guardada até ele trocar de função
    ef(e) {
      if (e.guarda !== e.fn || !e.fn) { e.base = BFC.efetiva(e.j, e.fn || e.pos) * FATOR_DIA[dia.get(e.j.id) || "normal"]() * (t.bonus || 1); e.guarda = e.fn; }
      return e.base * (this.reta && this.tem(e.j, "decisivo") ? 1.05 : 1) * (this.lider ? 1.01 : 1);
    },
    // Características de cada um, calculadas uma vez por jogo
    tem(j, c) { let l = this.tracos.get(j.id); if (!l) this.tracos.set(j.id, (l = BFC.caracteristicas(j))); return l.includes(c); },
    traco(e) {
      if (e.trPos !== e.pos) { this.tem(e.j, ""); e.tr = 1; for (const c of this.tracos.get(e.j.id)) e.tr *= TRACO[c]?.[e.pos] || 1; e.trPos = e.pos; }
      return e.tr;
    },
    tracos: new Map(), reta: false, lider: false,
  };
}

// Simula 90 minutos. ctx: { casa, fora, neutro } com { clube, escalados, banco, postura } em cada lado.
// Bastidores (opcionais): arbitro { rigor, competencia }, vies { lado, forca 0–1 } a favor de um lado,
// entrega (lado que entrega o jogo), cartaoCedo (lado que precisa levar amarelo antes dos 20').
// É um gerador: com ctx.pausar, para antes de cada minuto, devolve o parcial e recebe as mudanças de cada lado.
function* motorPartida(ctx) {
  const r = BFC.rng;
  const L = [prepararLado(ctx.casa, ctx.entrega === 0), prepararLado(ctx.fora, ctx.entrega === 1)];
  const arb = ctx.arbitro || { rigor: 50, competencia: 60 };
  const vies = ctx.vies || null;
  const fatorRigor = 0.6 + (arb.rigor / 100) * 0.8;
  const fatorCartao = (i) => (!vies ? 1 : vies.lado === i ? 1 - 0.5 * vies.forca : 1 + 0.6 * vies.forca);
  const minCartaoCedo = ctx.cartaoCedo != null ? r.int(4, 18) : -1;
  const erros = [0, 0]; // lances errados a favor de cada lado
  const gols = [0, 0], chutes = [0, 0], eventos = [], cartoes = [], lesoes = [], marcadores = [];
  let somaPosse = 0, minutos = 0;
  // Linha do tempo para o campo ao vivo: posse do mandante em cada minuto e cada finalização
  // { m, l: lado, r: "gol" | "defesa" | "fora" | "anulado", j: autor }. Não consome sorteios.
  const linhaPosse = [], finalizacoes = [];
  const fin = (m, l, res, j, extra) => finalizacoes.push({ m, l, r: res, j, ...extra });
  const nome = (i) => L[i].clube.nomeCurto;
  const ev = (min, lado, tipo, texto, extra) => eventos.push({ min, lado, tipo, texto, ...extra });

  const goleiro = (i) => (L[i].campo.find((e) => e.pos === "GOL") || L[i].campo[0] || { j: { nome: "o goleiro" } }).j.nome;

  // Pênalti: bate o escolhido, ou o melhor em campo. A qualidade dele e a do goleiro mudam a chance
  const cobrador = (i) => BFC.batedor(L[i].clube, L[i].campo.map((e) => e.j), "pen");
  const chancePenalti = (i) => {
    const j = cobrador(i), gol = L[1 - i].campo.find((e) => e.pos === "GOL");
    return BFC.limitar(REGRAS.conversaoPenalti + (j.forca - 74) * 0.003 + (L[i].tem(j, "cobrador") ? 0.07 : 0) - (gol && L[1 - i].tem(gol.j, "penalti") ? 0.1 : 0), 0.5, 0.93);
  };

  function substituir(i, saiu) {
    const lado = L[i];
    if (lado.subs >= REGRAS.substituicoes || !lado.banco.length) return null;
    const mesmaPos = lado.banco.filter((j) => j.pos === saiu.pos);
    const opcoes = mesmaPos.length ? mesmaPos : lado.banco;
    const entra = opcoes.reduce((a, b) => (lado.ef({ j: b, pos: saiu.pos, fn: saiu.fn }) > lado.ef({ j: a, pos: saiu.pos, fn: saiu.fn }) ? b : a));
    lado.banco.splice(lado.banco.indexOf(entra), 1);
    lado.campo.push({ j: entra, pos: saiu.pos, fn: saiu.fn, lg: saiu.lg });
    lado.jogaram.add(entra.id);
    lado.subs++;
    return entra;
  }

  // Situação antes do minuto min, para a tela mostrar e decidir as mudanças.
  // A forma do dia só aparece depois dos 20 minutos: antes disso ninguém viu o jogador em campo.
  const parcial = (min) => ({
    min,
    gols: gols.slice(),
    chutes: chutes.slice(),
    posse: Math.round((100 * somaPosse) / Math.max(1, minutos)),
    linha: { posse: linhaPosse.slice(), fin: finalizacoes.slice() },
    eventos: eventos.slice(),
    lados: L.map((l) => ({
      campo: l.campo.map((e) => ({ id: e.j.id, pos: e.pos, fn: e.fn, lg: e.lg || null, dia: (min > 20 && l.dia.get(e.j.id)) || "normal", amarelo: l.amarelados.has(e.j.id) })),
      banco: l.banco.map((j) => ({ id: j.id, pos: j.pos, dia: (min > 20 && l.dia.get(j.id)) || "normal" })),
      subs: l.subs,
      postura: l.posturaNome,
      formacao: l.formacao,
    })),
  });

  // Mudanças: [{ lado, postura, formacao, subs: [{ sai, entra }], campo: [{ id, pos, lg }] }].
  // campo diz a vaga de cada um depois das trocas; sem ele, quem entra joga na própria posição.
  function aplicar(mudancas, min) {
    const quando = min === 46 ? 45 : Math.min(min, 90);
    for (const m of mudancas || []) {
      const lado = L[m.lado];
      if (!lado) continue;
      for (const t of m.subs || []) {
        if (lado.subs >= REGRAS.substituicoes) break;
        const sai = lado.campo.find((e) => e.j.id === t.sai), entra = lado.banco.find((j) => j.id === t.entra);
        if (!sai || !entra) continue;
        lado.campo.splice(lado.campo.indexOf(sai), 1);
        lado.banco.splice(lado.banco.indexOf(entra), 1);
        lado.campo.push({ j: entra, pos: entra.pos, fn: sai.pos === entra.pos ? sai.fn : BFC.fn(entra) });
        lado.jogaram.add(entra.id);
        lado.subs++;
        ev(quando, m.lado, "sub", `Sai ${sai.j.nome}, entra ${entra.nome} (${nome(m.lado)}).`, { sai: sai.j.id, entra: entra.id });
      }
      if (m.campo?.length === lado.campo.length) {
        const novo = m.campo.map((c) => { const e = lado.campo.find((x) => x.j.id === c.id); return e && { j: e.j, pos: c.pos, lg: c.lg || null }; });
        if (novo.every((e) => e && BFC.podeNaVaga(e.j, e.pos)) && new Set(novo.map((e) => e.j.id)).size === novo.length && novo.filter((e) => e.pos === "GOL").length <= 1) { BFC.funcoesDe(novo).forEach((f, i) => (novo[i].fn = f)); lado.campo = novo; }
      }
      if (m.formacao && m.formacao !== lado.formacao) {
        lado.formacao = m.formacao;
        ev(quando, m.lado, "formacao", `O ${nome(m.lado)} passa a jogar no ${m.formacao}.`);
      }
      if (m.postura && m.postura !== lado.posturaNome && BFC.POSTURAS[m.postura]) {
        lado.posturaNome = m.postura;
        lado.postura = { ...BFC.POSTURAS[m.postura] };
        if (lado.entrega) { lado.postura.atk *= 0.65; lado.postura.exp *= 1.35; }
        ev(quando, m.lado, "postura", `O ${nome(m.lado)} ${min === 46 ? "volta do intervalo com" : "muda para a"} postura ${m.postura}.`);
      }
    }
  }

  const acrescimos = r.int(1, 6);
  for (let min = 1; min <= 90 + acrescimos; min++) {
    if (min === 46) ev(45, null, "intervalo", `Intervalo: ${nome(0)} ${gols[0]} x ${gols[1]} ${nome(1)}.`);
    if (ctx.pausar) aplicar(yield parcial(min), min);
    else if (min === 46 && ctx.mudancasIntervalo) aplicar(ctx.mudancasIntervalo(parcial(min)), min);
    for (const l of L) { l.reta = min > 75; l.lider = l.campo.some((e) => l.tem(e.j, "lider")); }
    const S = [setores(L[0]), setores(L[1])];
    const mc = Math.pow(S[0].MEI, REGRAS.expoentePosse), mf = Math.pow(S[1].MEI, REGRAS.expoentePosse);
    let posse = mc / Math.max(1e-9, mc + mf);
    if (!ctx.neutro) posse += REGRAS.mandante;
    posse = BFC.limitar(posse, REGRAS.posseMin, 1 - REGRAS.posseMin);
    somaPosse += posse;
    minutos++;
    linhaPosse.push(Math.round(posse * 100));
    const minTxt = Math.min(min, 90);

    for (let i = 0; i < 2; i++) {
      const o = 1 - i, meuPosse = i === 0 ? posse : 1 - posse;
      const pChance = (REGRAS.chancesPorJogo * meuPosse * L[i].postura.atk * L[o].postura.exp) / 90;
      if (r.chance(pChance)) {
        chutes[i]++;
        const bloqueio = 0.65 * S[o].DEF + 0.35 * S[o].GOL;
        const conv = BFC.limitar(REGRAS.conversaoBase * Math.pow(S[i].ATA / Math.max(1, bloqueio), REGRAS.expoente), 0.03, 0.4);
        const linha = L[i].campo.filter((e) => e.pos !== "GOL");
        if (!linha.length) continue;
        // Bom no alto aparece mais na área; ponta de pé trocado corta para dentro e chuta mais
        const invertido = (e) => (e.fn === "PD" || e.fn === "PE") && !!e.j && BFC.pe(e.j).lado === (e.fn === "PD" ? "E" : "D");
        const peso = (e) => BFC.FUNCOES[e.fn].chute * (L[i].tem(e.j, "aereo") ? 1.4 : 1) * (invertido(e) ? 1.15 : 1) * L[i].ef(e) + 0.01;
        const deFalta = r.chance(REGRAS.faltaDireta), quemBate = deFalta && BFC.batedor(L[i].clube, linha.map((e) => e.j), "falta");
        const escolhido = quemBate ? linha.find((e) => e.j === quemBate) : r.pesado(linha, peso), autor = escolhido.j;
        // Craque converte mais, jogador fraco desperdiça: compara quem chutou com a média esperada de quem chuta
        const esperado = linha.reduce((s, e) => s + peso(e) * L[i].ef(e), 0) / linha.reduce((s, e) => s + peso(e), 0);
        const fatorAutor = BFC.limitar(Math.pow(L[i].ef(escolhido) / Math.max(1, esperado), REGRAS.pesoFinalizador), 0.6, 1.6)
          * (deFalta ? REGRAS.conversaoFalta * (L[i].tem(autor, "cobrador") ? 1.4 : 1) : L[i].tem(autor, "finalizador") ? 1.07 : 1);
        if (r.chance(BFC.limitar(conv * fatorAutor, 0.02, 0.5))) {
          gols[i]++;
          marcadores.push({ j: autor.id, lado: i, min });
          ev(minTxt, i, "gol", `GOL do ${nome(i)}! ${autor.nome} ${deFalta ? r.pick(NARRA.falta) : r.pick(NARRA.finalizacao)}. ${gols[0]} x ${gols[1]}.`, { j: autor.id });
          fin(minTxt, i, "gol", autor.id);
        } else {
          // Defesa ou para fora: alterna de forma fixa, sem sorteio, para não mudar os resultados
          fin(minTxt, i, (min + chutes[i]) % 5 < 3 ? "defesa" : "fora", autor.id);
          if (r.chance(0.35)) ev(minTxt, i, "chance", preencher(r.pick(deFalta ? NARRA.faltaPerdida : NARRA.perdida), { j: autor.nome, g: goleiro(o) }), { j: autor.id });
        }
      }

      // Lance duvidoso: o árbitro decide, com erro pela competência e viés se foi influenciado
      const inventa = vies && vies.lado === i ? 1 + 1.5 * vies.forca : 1;
      if (r.chance(REGRAS.lanceDuvidosoPorMin * inventa) && L[i].campo.some((e) => e.pos !== "GOL")) {
        const verdade = r.chance(0.5);
        let decisao = r.chance(0.6 + (arb.competencia / 100) * 0.35) ? verdade : !verdade;
        if (vies && vies.lado === i && !decisao && r.chance(vies.forca)) decisao = true;
        if (vies && vies.lado === o && decisao && r.chance(vies.forca)) decisao = false;
        const errou = decisao !== verdade;
        if (errou) erros[decisao ? i : o]++;
        const linha = L[i].campo.filter((e) => e.pos !== "GOL");
        const autor = r.pesado(linha, (e) => BFC.FUNCOES[e.fn].chute + 0.01).j;
        if (r.chance(0.55)) {
          if (!decisao) {
            ev(minTxt, i, "duvida", `${autor.nome} cai na área e o árbitro manda seguir.${errou ? " Parecia pênalti claro." : ""}`);
          } else if (r.chance(chancePenalti(i))) {
            const autor = cobrador(i);
            gols[i]++;
            marcadores.push({ j: autor.id, lado: i, min });
            ev(minTxt, i, "gol", `Pênalti${errou ? " muito contestado" : ""} para o ${nome(i)}! ${autor.nome} cobra e marca. ${gols[0]} x ${gols[1]}.`, { j: autor.id });
            fin(minTxt, i, "gol", autor.id, { pen: true, lance: true });
          } else {
            const autor = cobrador(i);
            ev(minTxt, i, "duvida", `Pênalti${errou ? " muito contestado" : ""} para o ${nome(i)}, mas ${goleiro(o)} defende a cobrança de ${autor.nome}!`, { j: autor.id });
            fin(minTxt, i, "defesa", autor.id, { pen: true, lance: true });
          }
        } else if (decisao) {
          gols[i]++;
          marcadores.push({ j: autor.id, lado: i, min });
          ev(minTxt, i, "gol", `GOL do ${nome(i)}! ${autor.nome} marca em posição${errou ? " claramente irregular, mas o bandeirinha não vê" : " duvidosa e o gol é validado"}. ${gols[0]} x ${gols[1]}.`, { j: autor.id });
          fin(minTxt, i, "gol", autor.id, { lance: true });
        } else {
          ev(minTxt, i, "duvida", `Gol de ${autor.nome} anulado por impedimento.${errou ? " O replay mostra posição legal." : ""}`, { j: autor.id });
          fin(minTxt, i, "anulado", autor.id, { lance: true });
        }
      }

      // Pedido de casa de apostas: amarelo antes dos 20 minutos
      if (ctx.cartaoCedo === i && min === minCartaoCedo && L[i].campo.length) {
        const limpos = L[i].campo.filter((x) => !L[i].amarelados.has(x.j.id));
        const e = r.pick(limpos.length ? limpos : L[i].campo);
        L[i].amarelados.add(e.j.id);
        cartoes.push({ j: e.j.id, tipo: "amarelo" });
        ev(minTxt, i, "amarelo", `Cartão amarelo para ${e.j.nome} (${nome(i)}), por uma falta sem necessidade no meio-campo.`, { j: e.j.id });
      }

      // Cartões: quem tem menos disciplina leva mais
      if (r.chance(REGRAS.amareloPorMin * fatorRigor * fatorCartao(i)) && L[i].campo.length) {
        const e = r.pesado(L[i].campo, (x) => (110 - x.j.disciplina) * (L[i].amarelados.has(x.j.id) ? REGRAS.cautelaAmarelado : 1));
        if (L[i].amarelados.has(e.j.id)) {
          L[i].campo.splice(L[i].campo.indexOf(e), 1);
          cartoes.push({ j: e.j.id, tipo: "vermelho" });
          ev(minTxt, i, "vermelho", `Segundo amarelo para ${e.j.nome} (${nome(i)}), que está fora do jogo.`, { sai: e.j.id });
        } else {
          L[i].amarelados.add(e.j.id);
          cartoes.push({ j: e.j.id, tipo: "amarelo" });
          ev(minTxt, i, "amarelo", `Cartão amarelo para ${e.j.nome} (${nome(i)}).`, { j: e.j.id });
        }
      }
      if (r.chance(REGRAS.vermelhoPorMin * fatorRigor * fatorCartao(i)) && L[i].campo.length) {
        const e = r.pesado(L[i].campo, (x) => 110 - x.j.disciplina);
        L[i].campo.splice(L[i].campo.indexOf(e), 1);
        cartoes.push({ j: e.j.id, tipo: "vermelho" });
        ev(minTxt, i, "vermelho", `EXPULSO! Entrada dura de ${e.j.nome} e o ${nome(i)} fica com um a menos.`, { sai: e.j.id });
      }

      if (r.chance(REGRAS.lesaoPorMin) && L[i].campo.length) {
        const e = r.pesado(L[i].campo, (x) => x.j.propLesao);
        const faixa = r.pesado([[3, 10, 6], [11, 45, 3], [46, 210, 1.5 - arb.rigor / 100]], (x) => x[2]);
        lesoes.push({ j: e.j.id, dias: r.int(faixa[0], faixa[1]) });
        L[i].campo.splice(L[i].campo.indexOf(e), 1);
        const entra = substituir(i, e);
        ev(minTxt, i, "lesao", entra
          ? `${e.j.nome} sente a coxa e pede para sair. Entra ${entra.nome}.`
          : `${e.j.nome} se machuca e o ${nome(i)} fica com um a menos, sem substituições.`, { sai: e.j.id, entra: entra?.id });
      }
    }
  }
  const posseCasa = Math.round((100 * somaPosse) / minutos);
  ev(90, null, "fim", `Fim de jogo: ${nome(0)} ${gols[0]} x ${gols[1]} ${nome(1)}.`);

  return {
    gols,
    chutes,
    posse: [posseCasa, 100 - posseCasa],
    eventos,
    cartoes,
    lesoes,
    marcadores,
    erros,
    jogaram: [[...L[0].jogaram], [...L[1].jogaram]],
    linha: { posse: linhaPosse, fin: finalizacoes },
    // Quem jogou fora do normal: { id: "ruim" | "bom" }
    dias: [0, 1].map((i) => Object.fromEntries([...L[i].jogaram].map((id) => [id, L[i].dia.get(id)]).filter(([, d]) => d && d !== "normal"))),
  };
}

// Simula 90 minutos de uma vez (Laboratório e jogos sem o humano)
BFC.simularPartida = function (ctx) {
  const g = motorPartida({ ...ctx, pausar: false });
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
};

// Começa uma partida que para antes de cada minuto: next() devolve o parcial; next(mudancas) joga o minuto.
// No fim, devolve o resultado com done
BFC.iniciarPartida = (ctx) => motorPartida({ ...ctx, pausar: true });

// Disputa de pênaltis: 5 cobranças e depois alternadas até alguém errar.
BFC.penaltis = function () {
  const r = BFC.rng, p = [0, 0];
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < 2; i++) if (r.chance(0.75)) p[i]++;
  }
  while (p[0] === p[1]) {
    const a = r.chance(0.75), b = r.chance(0.75);
    p[0] += a; p[1] += b;
  }
  return p;
};
