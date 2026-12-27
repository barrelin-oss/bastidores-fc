// Bastidores FC — uso privado, estudo. Não distribuir.
// Fase 5: Laboratório. Simulação em lote para estudar o equilíbrio das regras, sem tocar no jogo salvo.
var BFC = window.BFC || (window.BFC = {});

const LAB = { aba: "confronto", resultados: {}, rodando: false, cancelar: false };
const el = (sel) => document.querySelector(sel);
const escL = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pausa = () => new Promise((r) => setTimeout(r, 0));
const pct = (x) => `${(100 * x).toFixed(1).replace(".", ",")}%`;
const num = (x, casas = 2) => (isFinite(x) ? x.toFixed(casas).replace(".", ",") : "—");

// ---------- Times sintéticos ----------

const FORMACOES_TESTE = {
  ...BFC.FORMACOES,
  "5-0-5": { DEF: 5, MEI: 0, ATA: 5 }, // o abuso clássico: sem meio-campo
  "4-6-0": { DEF: 4, MEI: 6, ATA: 0 },
  "2-3-5": { DEF: 2, MEI: 3, ATA: 5 },
};

function timeSintetico(lab, nome, forca) {
  const clube = { id: nome, nomeCurto: nome, jogadores: [], divisao: null, reputacao: 50 };
  BFC.gerarElenco(lab, clube, forca);
  return clube;
}

// Os melhores para cada vaga, como BFC.escalarAuto, mas aceita formações fora da lista do jogo
function escalar(lab, clube, formacao) {
  const n = FORMACOES_TESTE[formacao], vagas = ["GOL", ...["DEF", "MEI", "ATA"].flatMap((p) => Array(n[p]).fill(p))], fns = BFC.funcoesDe(vagas.map((pos) => ({ pos })));
  const livres = BFC.elencoDe(lab, clube).slice(), escalados = [];
  for (const [i, fn] of fns.entries()) {
    let melhor = null, valor = -1;
    for (const j of livres) {
      const v = BFC.efetiva(j, fn);
      if (v > valor) { melhor = j; valor = v; }
    }
    if (!melhor) break;
    livres.splice(livres.indexOf(melhor), 1);
    escalados.push({ j: melhor, pos: vagas[i], fn });
  }
  return escalados;
}

const lado = (lab, clube, formacao, postura) => ({ clube, escalados: escalar(lab, clube, formacao), banco: BFC.elencoDe(lab, clube), postura });

// ---------- Confronto em lote ----------

async function rodarConfronto(cfg, progresso) {
  BFC.rng.semear(cfg.semente);
  const a = { n: 0, v: 0, e: 0, d: 0, gc: 0, gf: 0, amarelos: 0, vermelhos: 0, lesoes: 0, penaltis: 0, errosCasa: 0, errosFora: 0, posse: 0, chutes: 0, placares: {} };
  let lab, casa, fora;
  for (let i = 0; i < cfg.n; i++) {
    if (LAB.cancelar) break;
    // Elencos novos a cada 50 jogos: o resultado não depende de um sorteio de elenco só
    if (i % 50 === 0) {
      lab = { proxJogador: 1, jogadores: {} };
      casa = timeSintetico(lab, "Casa", cfg.forcaCasa);
      fora = timeSintetico(lab, "Fora", cfg.forcaFora);
    }
    const ctx = {
      casa: lado(lab, casa, cfg.formCasa, cfg.postCasa),
      fora: lado(lab, fora, cfg.formFora, cfg.postFora),
      neutro: cfg.neutro,
      arbitro: { rigor: cfg.rigor, competencia: cfg.competencia },
    };
    if (cfg.influencia !== "nenhuma") ctx.vies = { lado: 0, forca: INFLUENCIA[cfg.influencia].forca };
    if (cfg.entrega) ctx.entrega = 0;
    const r = BFC.simularPartida(ctx);
    a.n++;
    a.gc += r.gols[0]; a.gf += r.gols[1];
    if (r.gols[0] > r.gols[1]) a.v++; else if (r.gols[0] < r.gols[1]) a.d++; else a.e++;
    a.amarelos += r.cartoes.filter((c) => c.tipo === "amarelo").length;
    a.vermelhos += r.cartoes.filter((c) => c.tipo === "vermelho").length;
    a.lesoes += r.lesoes.length;
    a.penaltis += r.eventos.filter((e) => e.texto.startsWith("Pênalti")).length;
    a.errosCasa += r.erros[0]; a.errosFora += r.erros[1];
    a.posse += r.posse[0];
    a.chutes += r.chutes[0] + r.chutes[1];
    const p = `${r.gols[0]} x ${r.gols[1]}`;
    a.placares[p] = (a.placares[p] || 0) + 1;
    if (i % 250 === 249) { progresso((i + 1) / cfg.n); await pausa(); }
  }
  return a;
}

function medidasConfronto(a) {
  const n = Math.max(1, a.n);
  return [
    ["Partidas", a.n, String(a.n)],
    ["Vitórias da casa", a.v / n, pct(a.v / n)],
    ["Empates", a.e / n, pct(a.e / n)],
    ["Vitórias do visitante", a.d / n, pct(a.d / n)],
    ["Gols da casa por jogo", a.gc / n, num(a.gc / n)],
    ["Gols do visitante por jogo", a.gf / n, num(a.gf / n)],
    ["Gols por jogo", (a.gc + a.gf) / n, num((a.gc + a.gf) / n)],
    ["Finalizações por jogo", a.chutes / n, num(a.chutes / n, 1)],
    ["Posse da casa", a.posse / n / 100, pct(a.posse / n / 100)],
    ["Amarelos por jogo", a.amarelos / n, num(a.amarelos / n)],
    ["Vermelhos por jogo", a.vermelhos / n, num(a.vermelhos / n)],
    ["Lesões por jogo", a.lesoes / n, num(a.lesoes / n)],
    ["Pênaltis marcados por jogo", a.penaltis / n, num(a.penaltis / n)],
    ["Erros do árbitro a favor da casa", a.errosCasa / n, num(a.errosCasa / n)],
    ["Erros do árbitro a favor do visitante", a.errosFora / n, num(a.errosFora / n)],
  ];
}

// ---------- Matriz de formações ----------

async function rodarFormacoes(cfg, progresso) {
  BFC.rng.semear(cfg.semente);
  const nomes = Object.keys(FORMACOES_TESTE);
  const m = {}; // m[a][b] = { pts, gp, gc, n } de a contra b
  for (const a of nomes) { m[a] = {}; for (const b of nomes) m[a][b] = { pts: 0, gp: 0, gc: 0, n: 0 }; }
  const pares = [];
  for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) pares.push([nomes[i], nomes[j]]);
  let lab, t1, t2, feitos = 0;
  for (const [fa, fb] of pares) {
    for (let k = 0; k < cfg.n; k++) {
      if (LAB.cancelar) return { nomes, m };
      if (k % 50 === 0) {
        lab = { proxJogador: 1, jogadores: {} };
        t1 = timeSintetico(lab, "A", cfg.forca);
        t2 = timeSintetico(lab, "B", cfg.forca);
      }
      // Metade dos jogos com cada formação em casa, e os elencos trocam de formação, para anular mando e sorteio
      const inverte = k % 2 === 1;
      const [casaF, foraF] = inverte ? [fb, fa] : [fa, fb];
      const [casaT, foraT] = k % 4 < 2 ? [t1, t2] : [t2, t1];
      const r = BFC.simularPartida({ casa: lado(lab, casaT, casaF, cfg.postura), fora: lado(lab, foraT, foraF, cfg.postura), arbitro: { rigor: 50, competencia: 65 } });
      const [ga, gb] = inverte ? [r.gols[1], r.gols[0]] : [r.gols[0], r.gols[1]];
      const pa = ga > gb ? 3 : ga === gb ? 1 : 0, pb = gb > ga ? 3 : ga === gb ? 1 : 0;
      Object.assign(m[fa][fb], { pts: m[fa][fb].pts + pa, gp: m[fa][fb].gp + ga, gc: m[fa][fb].gc + gb, n: m[fa][fb].n + 1 });
      Object.assign(m[fb][fa], { pts: m[fb][fa].pts + pb, gp: m[fb][fa].gp + gb, gc: m[fb][fa].gc + ga, n: m[fb][fa].n + 1 });
    }
    feitos++;
    progresso(feitos / pares.length);
    await pausa();
  }
  return { nomes, m };
}

// ---------- Temporadas completas ----------

// Decisões automáticas do técnico em cada data: "passivo" joga limpo, "corrupto" suborna e aceita pedidos
function decidirData(st, estrategia, renovou) {
  const h = st.clubes[st.humano];
  if (st.bast.pedido && !st.bast.pedido.resposta) BFC.bastidores.responderPedido(st, estrategia === "corrupto");
  for (const p of st.car.propostas.slice()) BFC.carreira.responderProposta(st, p.id, false);
  if (!renovou.has(st.ano) && st.calendario[st.dataIdx].data.slice(5, 7) === "06") {
    renovou.add(st.ano);
    const ref = BFC.forcaClube(st, h) - 6;
    for (const j of BFC.elencoDe(st, h)) if (j.contrato.ate <= st.ano && j.forca >= ref) BFC.pessoas.renovar(st, j.id, st.ano + 2);
  }
  if (BFC.escalacaoHumana(st, h).erro) BFC.escalarTitulares(st, h);
  const jogo = BFC.jogoHumanoNaData(st, st.dataIdx);
  if (estrategia === "corrupto" && jogo && BFC.bastidores.custoInfluencia(st, jogo, "suborno") <= h.caixa) BFC.bastidores.influenciar(st, "suborno");
}

function assinarPatrocinio(st, estrategia) {
  const h = st.clubes[st.humano];
  if (h.patrocinio || !st.bast.ofertas.length) return;
  const i = st.bast.ofertas.findIndex((o) => o.tipo === (estrategia === "corrupto" ? "agressivo" : "limpo"));
  BFC.bastidores.assinar(st, Math.max(0, i));
}

function assumirPrimeira(st, estrategia) {
  BFC.rng.semear(st.rng);
  BFC.bastidores.assumir(st, BFC.bastidores.propostas(st)[0]);
  st.rng = BFC.rng.s;
  assinarPatrocinio(st, estrategia);
}

function medirTemporada(st, noticias) {
  const jogados = Object.values(st.jogos).filter((g) => g.gc !== null);
  const n = Math.max(1, jogados.length);
  const liga = (div) => Object.values(st.comps).find((c) => c.tipo === "liga" && c.div === div);
  const A = liga("A"), tA = BFC.classificacao(st, A).map((id) => BFC.pontos(A.tabela[id]));
  const forca = (div) => {
    const f = Object.values(st.clubes).filter((c) => c.divisao === div).map((c) => BFC.forcaClube(st, c));
    return f.reduce((s, x) => s + x, 0) / f.length;
  };
  const h = st.clubes[st.humano];
  const minha = Object.values(st.comps).find((c) => c.tipo === "liga" && c.participantes.includes(h.id));
  const conta = (re) => noticias.filter((t) => re.test(t)).length;
  return {
    ano: st.ano,
    golsPorJogo: jogados.reduce((s, g) => s + g.gc + g.gf, 0) / n,
    mandante: jogados.filter((g) => g.gc > g.gf).length / n,
    empates: jogados.filter((g) => g.gc === g.gf).length / n,
    ptsCampeao: tA[0], ptsQuarto: tA[3], ptsPrimeiroRebaixado: tA[16], ptsLanterna: tA[19],
    forcaA: forca("A"), forcaB: forca("B"), forcaC: forca("C"),
    condenacoes: conta(/conclui culpa/),
    clube: h.nomeCurto,
    divisao: h.divisao || "D",
    posicao: minha ? BFC.classificacao(st, minha).indexOf(h.id) + 1 : null,
    caixa: Math.round(h.caixa),
    clubeCondenado: conta(new RegExp(`conclui culpa do ${h.nomeCurto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)),
  };
}

async function rodarTemporadas(cfg, progresso) {
  const linhas = [], total = cfg.carreiras * cfg.temporadas;
  const original = BFC.noticia;
  let noticias = [];
  BFC.noticia = (st, t) => { noticias.push(t); original(st, t); };
  try {
    for (let c = 0; c < cfg.carreiras; c++) {
      const st = BFC.novoJogo(cfg.semente + c, "Laboratório", cfg.clube);
      const renovou = new Set();
      for (let t = 0; t < cfg.temporadas; t++) {
        noticias = [];
        let demissoes = 0;
        assinarPatrocinio(st, cfg.estrategia);
        while (!st.fimPendente) {
          if (LAB.cancelar) return linhas;
          decidirData(st, cfg.estrategia, renovou);
          BFC.jogarData(st);
          if (st.bast.demitido) { demissoes++; assumirPrimeira(st, cfg.estrategia); }
          if (st.dataIdx % 3 === 0) {
            progresso((linhas.length + st.dataIdx / st.calendario.length) / total);
            await pausa();
          }
        }
        const linha = { carreira: cfg.semente + c, ...medirTemporada(st, noticias) };
        const resumo = BFC.fimTemporada(st);
        if (st.bast.demitido) { demissoes++; assumirPrimeira(st, cfg.estrategia); }
        linha.objetivo = resumo.objetivo ? (resumo.objetivo.includes(": cumprido") ? "cumprido" : "não cumprido") : "—";
        linha.demissoes = demissoes;
        linhas.push(linha);
      }
    }
  } finally {
    BFC.noticia = original;
  }
  return linhas;
}

const COLUNAS_TEMPORADA = [
  ["carreira", "Semente", (v) => v],
  ["ano", "Ano", (v) => v],
  ["golsPorJogo", "Gols/jogo", (v) => num(v)],
  ["mandante", "Mandante", pct],
  ["empates", "Empates", pct],
  ["ptsCampeao", "Pts campeão A", (v) => v],
  ["ptsQuarto", "Pts 4º A", (v) => v],
  ["ptsPrimeiroRebaixado", "Pts 17º A", (v) => v],
  ["ptsLanterna", "Pts lanterna A", (v) => v],
  ["forcaA", "Força A", (v) => num(v, 1)],
  ["forcaB", "Força B", (v) => num(v, 1)],
  ["forcaC", "Força C", (v) => num(v, 1)],
  ["condenacoes", "Condenações no país", (v) => v],
  ["clube", "Seu clube", (v) => escL(v)],
  ["divisao", "Série", (v) => v],
  ["posicao", "Posição", (v) => (v ? v + "º" : "—")],
  ["objetivo", "Objetivo", (v) => v],
  ["demissoes", "Demissões", (v) => v],
  ["clubeCondenado", "Seu clube condenado", (v) => v],
  ["caixa", "Caixa (R$ K)", (v) => v],
];

// ---------- CSV ----------

function baixarCSV(nome, cabecalho, linhas) {
  const cel = (v) => (typeof v === "number" ? String(+v.toFixed(4)) : `"${String(v ?? "").replace(/"/g, '""')}"`);
  const texto = [cabecalho.map(cel).join(","), ...linhas.map((l) => l.map(cel).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  a.download = nome;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- Telas ----------

function aviso() {
  return BFC.regras.modificadas()
    ? `<p class="erro">As regras estão modificadas: ${Object.entries(BFC.regras.mudancas()).map(([g, v]) => `${Object.keys(v).length} em ${escL(BFC.regras.grupos[g].nome)}`).join("; ")}.</p>`
    : `<p class="suave">Regras no padrão.</p>`;
}

function barraProgresso() {
  return `<div class="linha-acoes" id="progresso" hidden><span class="barra" style="width:220px"><i id="progresso-barra" style="width:0%;background:var(--marca)"></i></span><span id="progresso-texto" class="suave"></span><button id="cancelar">Cancelar</button></div>`;
}

async function executar(botao, fn) {
  if (LAB.rodando) return;
  LAB.rodando = true;
  LAB.cancelar = false;
  document.querySelectorAll("button.primario").forEach((b) => (b.disabled = true));
  el("#progresso").hidden = false;
  el("#cancelar").onclick = () => (LAB.cancelar = true);
  const t0 = performance.now();
  const progresso = (f) => {
    el("#progresso-barra").style.width = `${Math.round(100 * f)}%`;
    el("#progresso-texto").textContent = `${Math.round(100 * f)}% · ${Math.round((performance.now() - t0) / 1000)} s`;
  };
  try {
    await fn(progresso);
  } catch (e) {
    console.error(e);
    alert("O experimento falhou: " + e.message);
  } finally {
    LAB.rodando = false;
    LAB.render();
  }
}

const campo = (id, rotulo, html) => `<label>${rotulo} ${html.replace(/^<(\w+)/, `<$1 id="${id}"`)}</label>`;
const numero = (id, rotulo, valor, extra = "") => campo(id, rotulo, `<input type="number" value="${valor}" style="width:80px" ${extra}>`);
const opcoes = (id, rotulo, lista, sel) => campo(id, rotulo, `<select>${lista.map(([v, t]) => `<option value="${v}" ${v === sel ? "selected" : ""}>${t}</option>`).join("")}</select>`);

LAB.cfg = {
  confronto: { n: 2000, semente: 1, forcaCasa: 70, forcaFora: 70, formCasa: "4-4-2", formFora: "4-4-2", postCasa: "equilibrada", postFora: "equilibrada", neutro: false, influencia: "nenhuma", entrega: false, rigor: 50, competencia: 65, comparar: true },
  formacoes: { n: 200, semente: 1, forca: 70, postura: "equilibrada" },
  temporadas: { carreiras: 2, temporadas: 2, semente: 100, clube: "bahia-ba", estrategia: "passivo" },
};

function lerCampos(cfg) {
  for (const k of Object.keys(cfg)) {
    const c = el(`#c-${k}`);
    if (!c) continue;
    cfg[k] = c.type === "checkbox" ? c.checked : c.type === "number" ? +c.value : c.value;
  }
}

LAB.confronto = function () {
  const c = LAB.cfg.confronto;
  const forms = Object.keys(FORMACOES_TESTE).map((f) => [f, f]);
  const posts = Object.keys(BFC.POSTURAS).map((p) => [p, p]);
  const res = LAB.resultados.confronto;
  let saida = "";
  if (res) {
    const atual = medidasConfronto(res.atual), padrao = res.padrao && medidasConfronto(res.padrao);
    saida = `<div class="card" style="margin-top:16px"><h3>Resultado</h3>
      <div class="tabela-rolagem"><table><tr><th>Medida</th><th class="n">${padrao ? "Regras atuais" : "Valor"}</th>${padrao ? `<th class="n">Padrão</th><th class="n">Diferença</th>` : ""}</tr>
      ${atual.map(([nome, v, txt], i) => `<tr><td>${nome}</td><td class="n">${txt}</td>${padrao ? `<td class="n">${padrao[i][2]}</td><td class="n">${i === 0 ? "" : (v - padrao[i][1] >= 0 ? "+" : "") + num(nome.match(/Vitórias|Empates|Posse/) ? 100 * (v - padrao[i][1]) : v - padrao[i][1]) + (nome.match(/Vitórias|Empates|Posse/) ? " p.p." : "")}</td>` : ""}</tr>`).join("")}
      </table></div>
      <h3 style="margin-top:14px">Placares mais comuns</h3>
      <p>${Object.entries(res.atual.placares).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([p, k]) => `${p} <span class="suave">${pct(k / res.atual.n)}</span>`).join(" · ")}</p>
      <button id="csv">Baixar CSV</button></div>`;
  }
  el("#tela").innerHTML = `
    <div class="card"><h2>Confronto em lote</h2>
      <p class="suave">Dois times sintéticos de força fixa jogam muitas vezes. Os elencos são sorteados de novo a cada 50 jogos.</p>
      ${aviso()}
      <div class="linha-acoes">${numero("c-n", "Partidas", c.n, 'min="100" step="500"')}${numero("c-semente", "Semente", c.semente)}</div>
      <div class="linha-acoes"><b>Casa</b>${numero("c-forcaCasa", "Força", c.forcaCasa)}${opcoes("c-formCasa", "Formação", forms, c.formCasa)}${opcoes("c-postCasa", "Postura", posts, c.postCasa)}</div>
      <div class="linha-acoes"><b>Fora</b>${numero("c-forcaFora", "Força", c.forcaFora)}${opcoes("c-formFora", "Formação", forms, c.formFora)}${opcoes("c-postFora", "Postura", posts, c.postFora)}</div>
      <div class="linha-acoes"><b>Árbitro</b>${numero("c-rigor", "Rigor", c.rigor)}${numero("c-competencia", "Competência", c.competencia)}
        ${opcoes("c-influencia", "Influência da casa", [["nenhuma", "nenhuma"], ["pressao", "pressão pública"], ["agrado", "agrado"], ["suborno", "suborno"]], c.influencia)}</div>
      <div class="linha-acoes">
        <label><input type="checkbox" id="c-entrega" ${c.entrega ? "checked" : ""}> Casa entrega o jogo</label>
        <label><input type="checkbox" id="c-neutro" ${c.neutro ? "checked" : ""}> Campo neutro</label>
        <label><input type="checkbox" id="c-comparar" ${c.comparar ? "checked" : ""}> Comparar com as regras padrão</label>
      </div>
      <div class="linha-acoes"><button class="primario" id="rodar">Rodar</button></div>
      ${barraProgresso()}
    </div>${saida}`;
  el("#rodar").onclick = () => executar(el("#rodar"), async (prog) => {
    lerCampos(c);
    const comparar = c.comparar && BFC.regras.modificadas();
    const atual = await rodarConfronto(c, (f) => prog(comparar ? f / 2 : f));
    const padrao = comparar && !LAB.cancelar ? await BFC.regras.comPadrao(() => rodarConfronto(c, (f) => prog(0.5 + f / 2))) : null;
    LAB.resultados.confronto = { atual, padrao };
  });
  if (el("#csv")) el("#csv").onclick = () => {
    const atual = medidasConfronto(res.atual), padrao = res.padrao && medidasConfronto(res.padrao);
    baixarCSV("laboratorio-confronto.csv", padrao ? ["medida", "atual", "padrao"] : ["medida", "valor"], atual.map(([n, v], i) => (padrao ? [n, v, padrao[i][1]] : [n, v])));
  };
};

LAB.formacoes = function () {
  const c = LAB.cfg.formacoes, res = LAB.resultados.formacoes;
  let saida = "";
  if (res) {
    const { nomes, m } = res;
    const media = (a) => {
      const xs = nomes.filter((b) => b !== a && m[a][b].n);
      const pts = xs.reduce((s, b) => s + m[a][b].pts, 0), n = xs.reduce((s, b) => s + m[a][b].n, 0);
      return { ppj: pts / Math.max(1, n), gp: xs.reduce((s, b) => s + m[a][b].gp, 0) / Math.max(1, n), gc: xs.reduce((s, b) => s + m[a][b].gc, 0) / Math.max(1, n) };
    };
    const ranking = nomes.map((a) => ({ a, ...media(a) })).sort((x, y) => y.ppj - x.ppj);
    const marca = (ppj) => (ppj >= 1.75 ? "erro" : ppj <= 1.0 ? "suave" : "");
    saida = `<div class="card" style="margin-top:16px"><h3>Pontos por jogo contra todas as outras</h3>
      <table><tr><th>Formação</th><th class="n">Pts/jogo</th><th class="n">Gols pró</th><th class="n">Gols contra</th><th></th></tr>
      ${ranking.map((r) => `<tr><td><b>${r.a}</b></td><td class="n ${marca(r.ppj)}">${num(r.ppj)}</td><td class="n">${num(r.gp)}</td><td class="n">${num(r.gc)}</td>
        <td>${r.ppj >= 1.75 ? `<span class="erro">dominante: regra quebrada</span>` : r.ppj <= 1.0 ? "fraca" : ""}</td></tr>`).join("")}</table>
      <p class="suave">Entre times iguais a média é perto de 1,35 ponto por jogo. Uma formação acima de 1,75 vence quase sempre e quebra o pilar "sem metas quebradas".</p>
      <h3 style="margin-top:14px">Pontos por jogo da linha contra a coluna</h3>
      <div class="tabela-rolagem"><table><tr><th></th>${nomes.map((b) => `<th class="n">${b}</th>`).join("")}</tr>
      ${nomes.map((a) => `<tr><td><b>${a}</b></td>${nomes.map((b) => (a === b ? `<td class="n suave">—</td>` : `<td class="n ${marca(m[a][b].pts / Math.max(1, m[a][b].n))}">${num(m[a][b].pts / Math.max(1, m[a][b].n))}</td>`)).join("")}</tr>`).join("")}
      </table></div>
      <button id="csv">Baixar CSV</button></div>`;
  }
  el("#tela").innerHTML = `
    <div class="card"><h2>Matriz de formações</h2>
      <p class="suave">Cada par de formações joga entre times de força igual, metade dos jogos com cada uma em casa. Inclui formações extremas que o jogo não oferece, como 5-0-5, para conferir que não vencem sempre.</p>
      ${aviso()}
      <div class="linha-acoes">${numero("c-n", "Jogos por par", c.n, 'min="20" step="50"')}${numero("c-forca", "Força dos times", c.forca)}
        ${opcoes("c-postura", "Postura", Object.keys(BFC.POSTURAS).map((p) => [p, p]), c.postura)}${numero("c-semente", "Semente", c.semente)}</div>
      <p class="suave">${Object.keys(FORMACOES_TESTE).length} formações, ${(Object.keys(FORMACOES_TESTE).length * (Object.keys(FORMACOES_TESTE).length - 1)) / 2} pares.</p>
      <div class="linha-acoes"><button class="primario" id="rodar">Rodar</button></div>
      ${barraProgresso()}
    </div>${saida}`;
  el("#rodar").onclick = () => executar(el("#rodar"), async (prog) => {
    lerCampos(c);
    LAB.resultados.formacoes = await rodarFormacoes(c, prog);
  });
  if (el("#csv")) el("#csv").onclick = () => {
    const { nomes, m } = res, linhas = [];
    for (const a of nomes) for (const b of nomes) if (a !== b) linhas.push([a, b, m[a][b].n, m[a][b].pts / Math.max(1, m[a][b].n), m[a][b].gp / Math.max(1, m[a][b].n), m[a][b].gc / Math.max(1, m[a][b].n)]);
    baixarCSV("laboratorio-formacoes.csv", ["formacao", "adversaria", "jogos", "pts_por_jogo", "gols_pro", "gols_contra"], linhas);
  };
};

LAB.temporadas = function () {
  const c = LAB.cfg.temporadas, res = LAB.resultados.temporadas;
  const clubes = BASE.clubes.filter((x) => ["A", "B", "C"].includes(x.divisaoNacional2026))
    .sort((a, b) => a.divisaoNacional2026.localeCompare(b.divisaoNacional2026) || a.nomeCurto.localeCompare(b.nomeCurto))
    .map((x) => [x.id, `${x.nomeCurto} (${x.divisaoNacional2026})`]);
  let saida = "";
  if (res && res.length) {
    const numericas = COLUNAS_TEMPORADA.filter(([k]) => typeof res[0][k] === "number" && !["carreira", "ano", "posicao"].includes(k));
    const media = Object.fromEntries(numericas.map(([k]) => [k, res.reduce((s, l) => s + l[k], 0) / res.length]));
    saida = `<div class="card" style="margin-top:16px"><h3>Resultado: ${res.length} temporada(s)</h3>
      <div class="tabela-rolagem"><table>
        <tr>${COLUNAS_TEMPORADA.map(([, t]) => `<th>${t}</th>`).join("")}</tr>
        ${res.map((l) => `<tr>${COLUNAS_TEMPORADA.map(([k, , f]) => `<td class="n">${f(l[k])}</td>`).join("")}</tr>`).join("")}
        <tr class="humano">${COLUNAS_TEMPORADA.map(([k, , f], i) => `<td class="n">${i === 0 ? "Média" : k in media ? (Number.isInteger(res[0][k]) && k !== "caixa" ? num(media[k], 1) : f(k === "caixa" ? Math.round(media[k]) : media[k])) : ""}</td>`).join("")}</tr>
      </table></div>
      <p class="suave">Força é a média dos 16 melhores de cada elenco. A força das séries ao longo das temporadas mostra se o mercado da IA desequilibra as divisões.</p>
      <button id="csv">Baixar CSV</button></div>`;
  }
  el("#tela").innerHTML = `
    <div class="card"><h2>Temporadas completas</h2>
      <p class="suave">Joga o calendário inteiro, todos os sistemas ligados, com um técnico automático no clube escolhido. Cada temporada leva alguns segundos.</p>
      ${aviso()}
      <div class="linha-acoes">${opcoes("c-clube", "Clube", clubes, c.clube)}
        ${opcoes("c-estrategia", "Técnico", [["passivo", "passivo: joga limpo"], ["corrupto", "corrupto: suborna e aceita pedidos"]], c.estrategia)}</div>
      <div class="linha-acoes">${numero("c-carreiras", "Carreiras (sementes)", c.carreiras, 'min="1" max="20"')}${numero("c-temporadas", "Temporadas por carreira", c.temporadas, 'min="1" max="10"')}${numero("c-semente", "Primeira semente", c.semente)}</div>
      <p class="suave">O técnico automático escala o melhor time, renova em junho quem está no nível do elenco, recusa propostas de outros clubes e assume a primeira oferta se for demitido.</p>
      <div class="linha-acoes"><button class="primario" id="rodar">Rodar</button></div>
      ${barraProgresso()}
    </div>${saida}`;
  el("#rodar").onclick = () => executar(el("#rodar"), async (prog) => {
    lerCampos(c);
    LAB.resultados.temporadas = await rodarTemporadas(c, prog);
  });
  if (el("#csv")) el("#csv").onclick = () => baixarCSV("laboratorio-temporadas.csv", COLUNAS_TEMPORADA.map(([k]) => k), res.map((l) => COLUNAS_TEMPORADA.map(([k]) => l[k])));
};

LAB.regras = function () {
  const R = BFC.regras, atual = R.atual(), msg = LAB.msgRegras;
  LAB.msgRegras = null;
  const grupos = Object.entries(R.grupos).map(([g, info]) => `
    <div class="card"><h3>${escL(info.nome)}</h3><table>
      ${Object.entries(atual[g]).map(([k, v]) => {
        const mudou = v !== R.padrao[g][k];
        return `<tr${mudou ? ` class="titular"` : ""}><td>${escL(k.split(".").join(" · "))}</td>
          <td class="n"><input type="number" step="any" data-g="${g}" data-k="${escL(k)}" value="${v}" style="width:100px"></td>
          <td class="suave n">${mudou ? `padrão ${R.padrao[g][k]}` : ""}</td></tr>`;
      }).join("")}
    </table></div>`).join("");
  el("#tela").innerHTML = `
    ${msg ? `<div class="card" style="margin-bottom:16px"><b>${escL(msg)}</b></div>` : ""}
    <div class="card" style="margin-bottom:16px"><h2>Regras</h2>
      <p>As regras salvas aqui valem no Laboratório e no jogo, inclusive no jogo salvo, a partir da próxima rodada. As modificadas aparecem destacadas, com o valor padrão ao lado.</p>
      ${aviso()}
      <div class="linha-acoes">
        <button class="primario" id="aplicar">Aplicar e salvar</button>
        <button id="restaurar">Restaurar o padrão</button>
        <button id="exportar">Exportar arquivo</button>
        <label><button onclick="this.nextElementSibling.click()">Importar arquivo</button><input type="file" id="importar" accept=".json" hidden></label>
      </div>
    </div>
    <div class="grade">${grupos}</div>`;
  el("#aplicar").onclick = () => {
    const mudancas = {};
    document.querySelectorAll("[data-g]").forEach((i) => {
      const g = i.dataset.g, k = i.dataset.k, v = i.value === "" ? NaN : +i.value;
      if (v !== R.padrao[g][k]) (mudancas[g] = mudancas[g] || {})[k] = v;
    });
    const erros = R.aplicar(mudancas);
    R.salvar();
    const n = Object.values(R.mudancas()).reduce((s, x) => s + Object.keys(x).length, 0);
    LAB.msgRegras = erros.length ? `Algumas mudanças foram ignoradas: ${erros.join("; ")}` : n ? `${n} regra(s) diferente(s) do padrão, salvas.` : "Todas as regras estão no padrão.";
    LAB.render();
  };
  el("#restaurar").onclick = () => {
    if (!confirm("Voltar todas as regras ao padrão?")) return;
    R.restaurar();
    LAB.msgRegras = "Regras restauradas ao padrão.";
    LAB.render();
  };
  el("#exportar").onclick = R.exportar;
  el("#importar").onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    f.text().then((t) => {
      try {
        const erros = R.importar(t);
        LAB.msgRegras = erros.length ? `Importado com avisos: ${erros.join("; ")}` : "Regras importadas e salvas.";
      } catch (err) {
        LAB.msgRegras = "Arquivo de regras inválido.";
      }
      LAB.render();
    });
  };
};

LAB.render = function () {
  document.querySelectorAll("#abas button").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === LAB.aba));
  el("#topo-data").textContent = BFC.regras.modificadas() ? "Regras modificadas" : "Regras no padrão";
  LAB[LAB.aba]();
};

window.addEventListener("DOMContentLoaded", () => {
  if (!BFC.usoLocal()) {
    el("#tela").innerHTML = `<div class="card bloqueio"><h2>Uso privado</h2><p>O Bastidores FC é um projeto de estudo e só roda a partir do próprio computador.</p></div>`;
    el("#abas").hidden = true;
    return;
  }
  document.querySelectorAll("#abas button").forEach((b) => (b.onclick = () => {
    if (LAB.rodando) return;
    LAB.aba = b.dataset.aba;
    LAB.render();
  }));
  LAB.render();
});
