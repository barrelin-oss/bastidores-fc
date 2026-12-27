// Bastidores FC — uso privado, estudo. Não distribuir.
// Telas do jogo. Tudo é redesenhado a partir do estado em BFC.st.
// As abas mostram listas curtas; cada decisão abre numa janela pequena por cima (ui.janela).
var BFC = window.BFC || (window.BFC = {});

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dataBR = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const ORDEM_POS = { GOL: 0, DEF: 1, MEI: 2, ATA: 3 };

const ui = (BFC.ui = { aba: "inicio", compVista: null, tabelaModo: "comp", filtro: { pos: "", forcaMin: 0, valorMax: null } });

function clube(id) { return BFC.clubeDe(BFC.st, id); }
function humano() { return clube(BFC.st.humano); }
function nomeC(id) { return esc(clube(id).nomeCurto); }

function placar(g) {
  if (g.gc === null) return "x";
  return `${g.gc} x ${g.gf}` + (g.pen ? ` <span class="suave">(${g.pen[0]}–${g.pen[1]} pên.)</span>` : "");
}

function resultadoHumano(g) {
  const st = BFC.st, meu = g.casa === st.humano ? 0 : 1;
  const d = meu === 0 ? g.gc - g.gf : g.gf - g.gc;
  if (d === 0 && g.pen) return (g.pen[meu] > g.pen[1 - meu]) ? "V" : "D";
  return d > 0 ? "V" : d < 0 ? "D" : "E";
}

function barra(v) {
  const cor = v >= 80 ? "var(--bom)" : v >= 60 ? "var(--medio)" : "var(--ruim)";
  return `<span class="barra" title="${Math.round(v)}"><i style="width:${v}%;background:${cor}"></i></span>`;
}

function nivel(v) {
  return `<span class="barra"><i style="width:${v}%;background:var(--marca)"></i></span> <span class="suave">${Math.round(v)}</span>`;
}

function jogosDoHumano() {
  const st = BFC.st;
  return Object.values(st.jogos).filter((g) => g.casa === st.humano || g.fora === st.humano).sort((a, b) => a.data - b.data);
}

function linhaJogo(g, comResultado = true) {
  return `<div><span class="casa">${nomeC(g.casa)} ${BFC.escudo(clube(g.casa), 16)}</span><span class="placar">${comResultado ? placar(g) : "x"}</span><span class="fora">${BFC.escudo(clube(g.fora), 16)} ${nomeC(g.fora)}</span></div>`;
}

const jogador = (id) => BFC.jogadorDe(BFC.st, id);
// Colunas comuns das tabelas de jogadores (js/tabela.js). de(x) devolve o jogador da linha
const chipPos = (j) => { const f = BFC.fn(j); return `<span class="pos ${j.pos}" title="${BFC.nomeFuncao(f)}">${f}</span>`; };
const nomePe = (j) => { const p = BFC.pe(j); return `${p.nome}${p.lado === "A" ? "" : ` <span class="suave" title="Pé fraco: ${p.fraco} de 5">${"●".repeat(p.fraco)}${"○".repeat(5 - p.fraco)}</span>`}`; };
const nomesCar = (j) => BFC.caracteristicas(j).map((c) => `<span class="traco" title="${BFC.CARACTERISTICAS[c].desc}">${BFC.CARACTERISTICAS[c].nome}</span>`).join(" ");
const colPos = (de = (x) => x) => ({ k: "pos", nome: "Pos", tipo: "lista", valor: (x) => BFC.fn(de(x)), ordem: (x) => BFC.FUNCOES[BFC.fn(de(x))].ordem, rotulo: (v) => `${v} · ${BFC.nomeFuncao(v)}`, html: (x) => { const alt = BFC.alternativas(de(x)).slice(0, 2); return `${chipPos(de(x))}${alt.length ? ` <span class="suave pequeno">${alt.join(" ")}</span>` : ""}`; } });
// Só para ordenar e filtrar: setor, pé e características
const colsPerfil = (de = (x) => x) => [
  { k: "setor", nome: "Setor", tipo: "lista", oculta: true, valor: (x) => de(x).pos, ordem: (x) => ORDEM_POS[de(x).pos], rotulo: (v) => ({ GOL: "Goleiro", DEF: "Defesa", MEI: "Meio", ATA: "Ataque" })[v] },
  { k: "pe", nome: "Pé bom", tipo: "lista", oculta: true, valor: (x) => BFC.pe(de(x)).nome },
];
const colNome = (html, de = (x) => x) => ({ k: "nome", nome: "Nome", tipo: "texto", valor: (x) => de(x).nome, html });
const colNum = (k, nome, valor, html = (x) => valor(x), cls = "n", unidade = "") => ({ k, nome, tipo: "num", valor, html, cls, unidade });
const colForca = (de = (x) => x) => colNum("forca", "Força", (x) => de(x).forca, (x) => `<b>${de(x).forca}</b>`);
const linkJogador = (j) => `<button class="link" data-ficha="${j.id}">${esc(j.nome)}</button>`;

// ---------- Janela ----------

ui.janela = function (titulo, corpo, montar) {
  const d = $("#janela");
  d.className = "";
  d.innerHTML = `<div class="janela-topo"><h2>${titulo}</h2><button class="fechar" aria-label="Fechar">×</button></div><div class="janela-corpo">${corpo}</div>`;
  d.querySelector(".fechar").onclick = () => d.close();
  if (!d.open) d.showModal();
  ligarFichas(d);
  if (montar) montar(d);
  trocarTribunal(d);
};

// Num clube de fora, as telas falam do tribunal da liga, não do STJD
function trocarTribunal(raiz) {
  if (!BFC.st?.clubes[BFC.st.humano].exterior) return;
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (w.currentNode.data.includes("STJD")) w.currentNode.data = BFC.semSTJD(w.currentNode.data);
}

ui.fecharJanela = () => { if ($("#janela").open) $("#janela").close(); };

// Fecha a janela, salva e redesenha com um aviso no topo
function feito(msg) {
  ui.fecharJanela();
  if (msg) ui.aviso = msg;
  BFC.salvar();
  ui.render();
}

// Cards e blocos da tela entram em cascata
function animarEntrada(raiz) {
  raiz.querySelectorAll(".card:not(.painel-escala, .intervalo-painel), .aviso, .time-card, .versus, .resultado-topo").forEach((el, i) => {
    el.classList.add("entra");
    el.style.setProperty("--atraso", `${Math.min(i, 10) * 45}ms`);
  });
}

ui.ligarFichas = ligarFichas;
function ligarFichas(raiz) {
  raiz.querySelectorAll("[data-ficha]").forEach((b) => (b.onclick = () => ui.ficha(b.dataset.ficha)));
}

// ---------- Avisos de ofertas ----------
// Cada oferta nova vira um cartão no canto, uma vez só. Fora do dia de jogo, para não atrapalhar a partida.

ui.avisar = function () {
  const st = BFC.st, caixa = $("#avisos");
  if (!st || st.bast.demitido) return void (caixa.innerHTML = "");
  const itens = itensEntrada(), vivos = new Set(itens.map((x) => x.chave));
  caixa.querySelectorAll("[data-chave]").forEach((c) => { if (ui.aba === "dia" || !vivos.has(c.dataset.chave)) c.remove(); });
  if (ui.aba === "dia") return;
  st.avisados = (st.avisados || []).filter((k) => vivos.has(k));
  const novos = itens.filter((x) => x.avisa && !st.avisados.includes(x.chave)).sort((a, b) => !!b.urgente - !!a.urgente || (b.dinheiro || 0) - (a.dinheiro || 0));
  if (!novos.length) return;
  novos.forEach((x) => st.avisados.push(x.chave));
  BFC.salvar();
  const resto = novos.length - 3;
  novos.slice(0, 3).forEach((x, i) => {
    const c = document.createElement("div");
    c.className = "aviso-oferta";
    c.dataset.chave = x.chave;
    c.style.setProperty("--atraso", `${i * 120}ms`);
    c.innerHTML = `<div class="ao-topo"><span>${esc(x.rotulo)}</span><button class="fechar" aria-label="Fechar aviso">×</button></div>
      <p>${esc(x.texto)}</p>
      <div class="ao-acoes"><button class="primario">${x.rotulo === "Finanças" ? "Ver sugestões" : x.rotulo === "Jurídico" ? "Ver punição" : x.rotulo === "Contratos" ? "Ver contratos" : x.rotulo === "STJD" ? "Ver o caso" : "Ver oferta"}</button><button data-depois>Depois</button>${i === 2 && resto > 0 ? `<small class="suave">e mais ${resto} na caixa de entrada</small>` : ""}</div><i class="ao-tempo"></i>`;
    const sair = () => c.remove();
    c.querySelector(".fechar").onclick = c.querySelector("[data-depois]").onclick = sair;
    c.querySelector(".primario").onclick = () => { sair(); x.abrir(); };
    c.querySelector(".ao-tempo").onanimationend = sair; // para enquanto o mouse ou o foco está no cartão
    caixa.append(c);
  });
  while (caixa.children.length > 3) caixa.firstChild.remove();
};

// ---------- Moldura ----------

ui.render = function () {
  BFC.offline.desenhar();
  if (!BFC.st) {
    $("#topo").hidden = $("#abas").hidden = true;
    $("#avisos").innerHTML = "";
    return ui.telaInicial();
  }
  if (BFC.st.bast.demitido) return ui.telaDemissao();
  // Jogo parado no intervalo: não dá para sair dele sem terminar a data
  if (BFC.intervalo) {
    ui.dj = ui.dj || { gId: BFC.intervalo.meu, jogado: true, noIntervalo: true };
    ui.aba = "dia";
    ui.dj.passo = 4;
    ui.fecharJanela();
  }
  ui.moldura();
  ({ inicio: ui.inicio, elenco: ui.elenco, mercado: ui.mercado, clube: ui.clube, tabelas: ui.tabelas, arquivo: ui.arquivo, dia: ui.dia })[ui.aba]();
  animarEntrada($("#tela"));
  if (ui.aviso) {
    $("#tela").insertAdjacentHTML("afterbegin", `<div class="aviso">${esc(ui.aviso)}</div>`);
    ui.aviso = null;
  }
  ligarFichas($("#tela"));
  trocarTribunal($("#tela"));
  ui.avisar();
};

ui.moldura = function () {
  const st = BFC.st, h = humano();
  $("#topo").hidden = $("#abas").hidden = false;
  $("#btn-avancar").disabled = false;
  $("#topo-escudo").innerHTML = BFC.escudo(h, 30);
  document.documentElement.style.setProperty("--clube", BFC.corVisivel(BFC.kit(h).c1));
  $("#topo-clube").innerHTML = `${esc(h.nomeCurto)}<span class="divisao"> · ${BFC.rotuloDivisao(h)}</span> · ${BFC.dinheiro(h.caixa)}${BFC.regras.modificadas() ? " · regras modificadas" : ""}`;
  $("#topo-bolso").innerHTML = `<small>Você</small>${BFC.dinheiro(st.tecnico.bolso ?? 0)}`;
  $("#topo-bolso").onclick = () => { if (!BFC.intervalo) ui.irClube("tecnico"); };
  const jogoAgora = !st.fimPendente && BFC.jogoHumanoNaData(st, st.dataIdx);
  const data = st.calendario[st.dataIdx];
  $("#topo-data").textContent = st.fimPendente ? `Temporada ${st.ano} encerrada` : `${dataBR(data.data)}${h.exterior ? (jogoAgora ? ` · ${st.comps[jogoAgora.comp].nome}` : "") : ` · ${data.rotulo}`}${BFC.pessoas.janela(st) ? " · mercado aberto" : ""}`;
  $("#btn-avancar").textContent = st.fimPendente ? "Encerrar temporada" : jogoAgora ? "Dia de jogo ▶" : "Avançar ▶";
  document.querySelectorAll("#abas button").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === ui.aba));
  const n = itensEntrada().length, sino = $("#abas .contagem");
  sino.hidden = !n; sino.textContent = n; sino.title = `${n} item(ns) na caixa de entrada`;
};

ui.irPara = function (aba) {
  ui.aba = aba;
  if (aba !== "dia" && ui.dj?.jogado && !BFC.intervalo) ui.dj = null;
  ui.fecharJanela();
  ui.render();
  window.scrollTo(0, 0);
};

ui.avancar = function (virar = false) {
  const st = BFC.st;
  if (st.fimPendente) {
    if (!virar && !st.bast.demitido && BFC.elencoDe(st, humano()).some((j) => j.contrato.ate <= st.ano)) return ui.janelaVirada();
    const resumo = BFC.fimTemporada(st);
    BFC.salvar();
    return ui.telaResumo(resumo);
  }
  if (ui.dj?.jogado) ui.dj = null;
  // Jogo do seu time: abre o dia de jogo em etapas
  if (BFC.jogoHumanoNaData(st, st.dataIdx)) return ui.diaDeJogo();
  while (!st.fimPendente && !st.bast.demitido && !BFC.jogoHumanoNaData(st, st.dataIdx)) BFC.jogarData(st);
  BFC.salvar();
  ui.irPara("inicio");
};

// ---------- Níveis de dificuldade ----------

ui.blocoNiveis = (atual) => `<div class="escolhas niveis">${Object.entries(BFC.NIVEIS).map(([k, x]) => `<button data-nivel="${k}" class="${k === atual ? "ativo" : ""}" aria-pressed="${k === atual}"><b>${x.nome}</b><span>${x.desc}</span></button>`).join("")}</div>`;
ui.ligarNiveis = (raiz, mudar) => raiz.querySelectorAll("[data-nivel]").forEach((b) => (b.onclick = () => {
  raiz.querySelectorAll("[data-nivel]").forEach((x) => { x.classList.toggle("ativo", x === b); x.setAttribute("aria-pressed", x === b); });
  mudar(b.dataset.nivel);
}));

// Sugestões econômicas do nível amador, em Início e em Clube > Negócios. Fora dele devolve vazio
ui.blocoConselhos = function (max = 9) {
  const c = BFC.conselhos(BFC.st);
  if (!c) return "";
  const estado = c.sobra >= 0 ? `Num mês comum sobram <b class="sobe">${BFC.dinheiro(c.sobra)}</b>.` : `Num mês comum faltam <b class="cai">${BFC.dinheiro(-c.sobra)}</b>. ${BFC.st.clubes[BFC.st.humano].caixa <= 0 ? "O caixa já acabou." : c.meses < 1 ? "O caixa não cobre um mês assim." : `O caixa aguenta cerca de ${c.meses} ${c.meses === 1 ? "mês" : "meses"}.`}`;
  return `<div class="card conselhos"><h3>Sugestões para ${c.sobra >= 0 ? "seguir" : "voltar"} no azul</h3><p>${estado}</p>
    ${c.lista.slice(0, max).map((x) => `<div class="entrada"><span class="texto"><b>${esc(x.texto)}</b><br><span class="suave">${esc(x.porque)}${x.custo ? ` Custa ${BFC.dinheiro(x.custo)}.` : ""}</span></span><span class="ganho sobe">+${BFC.dinheiro(x.ganho)}<small>por mês</small></span><button data-conselho="${x.id}">${x.botao}</button></div>`).join("") || `<p class="suave">Nenhuma mudança vale a pena agora. As contas estão bem ajustadas.</p>`}
    ${c.lista.length > max ? `<button class="link" data-mais-conselhos>Ver todas (${c.lista.length})</button>` : ""}</div>`;
};
ui.ligarConselhos = function () {
  const st = BFC.st;
  document.querySelectorAll("[data-conselho]").forEach((b) => (b.onclick = () => {
    const x = BFC.conselhos(st)?.lista.find((c) => c.id === b.dataset.conselho); // refaz a conta: algo pode ter mudado
    if (!x) return ui.render();
    if (x.abrir) return { patrocinio: ui.janelaPatrocinio, nome: ui.janelaNomeEstadio, venda: () => ui.ficha(x.alvo) }[x.abrir]();
    ui.aviso = x.aplicar();
    BFC.salvar();
    ui.render();
  }));
  const mais = document.querySelector("[data-mais-conselhos]");
  if (mais) mais.onclick = () => ui.irClube("negocios");
};

// ---------- Jogos salvos ----------

const dataHora = (ms) => new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const doBase = (id) => BASE.clubes.find((c) => c.id === id) || BFC.mundo.clube(id);
const ondeFica = (c) => (c.exterior ? c.pais : `${c.cidade}-${c.uf}`);
const dadosSalvo = (r) => `${doBase(r.clube) ? BFC.escudo(doBase(r.clube), 40) : ""}<div class="salvo-dados"><b>${esc(r.nome)}</b><span>${esc(r.tecnico)} · ${dataBR(r.data)}</span><small class="suave">Salvo em ${dataHora(r.quando)}</small></div>`;

ui.blocoSalvos = function () {
  const S = BFC.salvos, recente = S.recente(), cheios = S.lista.filter(Boolean).length;
  return `${cheios ? `<div class="salvos">${S.lista.map((x, i) => (x ? `<div class="salvo">${dadosSalvo(x.atual)}
        <div class="salvo-acoes"><button data-abrir="${i + 1}" class="${i + 1 === recente ? "primario" : ""}">Continuar</button><button data-mais="${i + 1}" aria-label="Mais opções de ${esc(x.atual.nome)}">Opções</button></div></div>` : "")).join("")}</div>` : `<p class="suave">Nenhum jogo salvo neste aparelho.</p>`}
    <div class="linha-acoes"><button data-abrir-copia>Abrir cópia de um arquivo</button><input type="file" data-arquivo accept=".json,application/json" hidden><span class="suave">${cheios} de ${S.ESPACOS} espaços usados</span></div>`;
};

// Abre um jogo salvo. Se o atual estiver danificado, oferece a cópia da rodada anterior
ui.abrirSalvo = async function (espaco, qual = "atual") {
  try {
    await BFC.carregar(espaco, qual);
  } catch (e) {
    console.warn("Jogo salvo não abriu:", e);
    if (qual === "atual" && BFC.salvos.lista[espaco - 1]?.anterior && confirm("Este jogo não abriu. Quer abrir a cópia da rodada anterior?")) return ui.abrirSalvo(espaco, "anterior");
    return ui.janela("O jogo não abriu", `<p>Não foi possível ler este jogo salvo. Se você tem uma cópia em arquivo, use "Abrir cópia de um arquivo".</p>`);
  }
  ui.dj = null;
  if (qual === "anterior") ui.aviso = `Você voltou para ${dataBR(BFC.salvos.resumo(BFC.st).data)}. O jogo de antes ficou guardado como rodada anterior.`;
  ui.irPara("inicio");
};

ui.voltarRodada = function (espaco) {
  const r = BFC.salvos.lista[espaco - 1]?.anterior;
  if (r && confirm(`Voltar para ${dataBR(r.data)}, com o ${r.nome}? O jogo de agora fica guardado como rodada anterior.`)) ui.abrirSalvo(espaco, "anterior");
};

// Entrega um espaço para um jogo que vai começar: o primeiro vazio ou, com todos cheios, o que a pessoa escolher substituir
ui.escolherEspaco = function (usar) {
  const S = BFC.salvos, livre = S.livre();
  if (livre) return usar(livre);
  ui.janela("Os três espaços estão cheios", `<p>Escolha qual jogo o novo vai substituir. O jogo substituído é apagado.</p>
    <div class="salvos">${S.lista.map((x, i) => `<div class="salvo">${dadosSalvo(x.atual)}<div class="salvo-acoes"><button data-trocar="${i + 1}">Substituir</button></div></div>`).join("")}</div>`,
  (d) => d.querySelectorAll("[data-trocar]").forEach((b) => (b.onclick = () => {
    const x = S.lista[b.dataset.trocar - 1].atual;
    if (!confirm(`Apagar o jogo do ${x.nome}, de ${x.tecnico}, e pôr o novo no lugar? Não dá para desfazer.`)) return;
    ui.fecharJanela();
    usar(+b.dataset.trocar);
  })));
};

ui.ligarSalvos = function (raiz) {
  const S = BFC.salvos;
  raiz.querySelectorAll("[data-abrir]").forEach((b) => (b.onclick = () => { b.disabled = true; b.textContent = "Abrindo…"; ui.abrirSalvo(+b.dataset.abrir).finally(() => { b.disabled = false; b.textContent = "Continuar"; }); }));
  raiz.querySelectorAll("[data-mais]").forEach((b) => (b.onclick = () => {
    const n = +b.dataset.mais, x = S.lista[n - 1];
    ui.janela(`Jogo do ${esc(x.atual.nome)}`, `<div class="salvo">${dadosSalvo(x.atual)}</div>
      <div class="linha-acoes">${x.anterior ? `<button data-voltar>Voltar para ${dataBR(x.anterior.data)}</button>` : ""}<button data-apagar class="perigo">Apagar jogo</button></div>`, (d) => {
      if (x.anterior) d.querySelector("[data-voltar]").onclick = () => ui.voltarRodada(n);
      d.querySelector("[data-apagar]").onclick = async () => {
        if (!confirm(`Apagar o jogo do ${x.atual.nome}, de ${x.atual.tecnico}? Não dá para desfazer.`)) return;
        try { await S.apagar(n); } catch (e) { return ui.janela("Não foi possível apagar", `<p>O navegador recusou. Tente de novo.</p>`); }
        ui.fecharJanela();
        ui.render();
      };
    });
  }));
  const abrir = raiz.querySelector("[data-abrir-copia]"), campo = raiz.querySelector("[data-arquivo]");
  if (!abrir) return;
  abrir.onclick = () => campo.click();
  campo.onchange = async () => {
    const arquivo = campo.files[0];
    campo.value = "";
    if (!arquivo) return;
    const st = await BFC.lerCopia(arquivo);
    if (!st) return ui.janela("Arquivo inválido", `<p>Este arquivo não é um jogo salvo do Bastidores FC.</p>`);
    ui.escolherEspaco((espaco) => {
      BFC.ocupar(st, espaco);
      ui.dj = null;
      ui.aviso = "Cópia aberta. Ela ocupa um espaço próprio e não mexe nos outros jogos.";
      ui.irPara("inicio");
    });
  };
};

// Aviso fixo enquanto o jogo não consegue salvar; some quando voltar a salvar
ui.salvamento = function () {
  const faixa = $("#sem-salvar"), S = BFC.salvos;
  faixa.hidden = !S.erro;
  if (!S.erro) return;
  faixa.innerHTML = `<p><b>${BFC.st ? "O jogo não está sendo salvo." : "Não foi possível abrir os jogos salvos."}</b> ${S.erro.name === "QuotaExceededError" ? "Falta espaço no aparelho." : "O navegador recusou o acesso."} ${BFC.st ? "Guarde uma cópia antes de fechar." : ""}</p><div>${BFC.st ? `<button data-copia class="primario">Guardar cópia</button>` : ""}<button data-tentar>Tentar de novo</button></div>`;
  if (BFC.st) faixa.querySelector("[data-copia]").onclick = () => (BFC.intervalo ? alert("Termine a partida antes de guardar a cópia.") : BFC.exportar());
  faixa.querySelector("[data-tentar]").onclick = async (e) => {
    e.target.disabled = true;
    if (BFC.st && S.espaco) await BFC.salvar();
    else { S.erro = null; await S.abrir(); ui.render(); }
    e.target.disabled = false;
    ui.salvamento();
  };
};

// ---------- Início ----------

function situacaoNaComp(comp) {
  const st = BFC.st, h = st.humano;
  if (comp.campeao === h) return "Campeão";
  if (comp.tipo === "copa") {
    if (comp.fases[0].confrontos && !comp.participantes.includes(h)) return "Não se classificou";
    for (const f of comp.fases) {
      const c = f.confrontos?.find((x) => x.a === h || x.b === h);
      if (!c) continue;
      if (c.vencedor && c.vencedor !== h) return `Eliminado ${BFC.naFase(f.nome)}`;
      if (!c.vencedor) return `Disputando: ${f.nome}`;
    }
    if (!comp.fases[0].confrontos) return comp.fora ? "Ainda não começou" : "Começa em abril";
    const entra = comp.entradas && FORMATOS.copa.find((f) => f.entram && comp.entradas[f.entram]?.includes(h));
    return entra ? `Entra na ${entra.nome}` : "Classificado";
  }
  if (comp.tabela[h].j === 0) return comp.fora ? "Ainda não começou" : comp.tipo === "estadual" ? "Começa em janeiro" : comp.div === "D" ? "Começa em abril" : "Começa em março";
  const pos = BFC.posicaoNaComp(st, comp, h);
  const elim = comp.fases.find((f) => f.confrontos?.some((c) => (c.a === h || c.b === h) && c.vencedor && c.vencedor !== h));
  const vivo = !elim && [...comp.fases].reverse().find((f) => f.confrontos?.some((c) => c.a === h || c.b === h));
  return `${pos}º lugar${comp.div === "D" ? " no grupo" : ""}` + (elim ? ` · eliminado ${BFC.naFase(elim.nome)}` : vivo ? ` · ${BFC.naFase(vivo.nome)}` : "");
}

// Tudo que espera uma decisão sua, num lugar só
function itensEntrada() {
  const st = BFC.st, h = humano(), Cr = BFC.carreira, itens = [];
  const p = st.bast.pedido;
  if (p && !p.resposta && !BFC.bastidores.pedidoPelaDiretriz(st)) itens.push({ chave: "pedido-" + p.jogo, avisa: true, urgente: true, rotulo: "Casa de apostas", texto: `${p.texto} no próximo jogo.`, abrir: ui.janelaPedido });
  for (const x of st.pes.pend) {
    itens.push({ chave: x.id, avisa: x.tipo !== "disciplina", dinheiro: x.tipo === "proposta" ? x.valor : null, urgente: x.tipo === "disciplina", rotulo: { proposta: "Proposta", aumento: "Aumento", disciplina: "Disciplina" }[x.tipo], texto: x.texto, abrir: () => ui.janelaPendencia(x.id) });
  }
  for (const x of st.car.propostas.map((p) => BFC.tecnico.completarOferta(st, p))) itens.push({ chave: x.id, avisa: true, rotulo: "Oferta para você", texto: `O ${clube(x.clube).nomeCurto} (${BFC.rotuloDivisao(clube(x.clube))}) quer você como técnico: ${BFC.dinheiro(x.salario)} por mês. Hoje você ganha ${BFC.dinheiro(BFC.tecnico.salario(st))}.`, abrir: () => ui.janelaPropostaTecnico(x.id) });
  for (const o of BFC.tecnico.de(st).ofertas) itens.push({ chave: o.id, avisa: true, dinheiro: o.valor, rotulo: "Publicidade", texto: `A ${o.marca} oferece ${BFC.dinheiro(o.valor)} por mês para ter você na publicidade.`, abrir: () => ui.janelaPublicidade(o.id) });
  const nomeEst = h.neg?.oferta;
  if (nomeEst) itens.push({ chave: nomeEst.id, avisa: true, dinheiro: nomeEst.valor, rotulo: "Nome do estádio", texto: `${nomeEst.marca} oferece ${BFC.dinheiro(nomeEst.valor)} por mês para dar nome ao estádio.`, abrir: ui.janelaNomeEstadio });
  for (const o of st.esc.ofertas) {
    const y = BFC.escola.jovemDa(st, o), quem = BFC.escola.comprador(st, o);
    if (y) itens.push({ chave: o.id, avisa: true, dinheiro: o.valor, rotulo: "Oferta na base", texto: `${quem.replace(/^um /, "Um ")} oferece ${BFC.dinheiro(o.valor)} por ${y.nome}, de ${y.idade} anos.`, abrir: () => ui.janelaOfertaBase(o.id) });
  }
  const caso = BFC.stjd.caso(st);
  if (st.bast.sentenca) itens.push({ chave: "sentenca-" + st.ano, avisa: true, urgente: true, rotulo: "STJD", texto: st.bast.sentenca.texto, abrir: ui.janelaSTJD });
  if (caso && !caso.escolha) itens.push({ chave: "caso-" + caso.id, avisa: true, urgente: true, rotulo: "STJD", texto: `O clube foi condenado em primeira instância. Recorra ou faça um acordo: a sentença sai em ${BFC.stjd.sentenca(caso)}.`, abrir: ui.janelaSTJD });
  for (const o of Cr.oportunidades(st)) itens.push({ ...(o.tipo === "recurso" ? { chave: "stjd-" + st.ano + o.alvo, avisa: true, urgente: true } : {}), rotulo: "Jurídico", texto: o.texto, abrir: () => ui.janelaProcesso(o.tipo, o.alvo) });
  if (!h.patrocinio && st.bast.ofertas.length) itens.push({ chave: "patro-" + st.ano + h.id, avisa: true, rotulo: "Patrocínio", texto: `${st.bast.ofertas.length} oferta(s) de patrocínio esperando.`, abrir: ui.janelaPatrocinio });
  const fim = BFC.elencoDe(st, h).filter((j) => j.contrato.ate <= st.ano && !j.preContrato);
  if (fim.length && (st.fimPendente || st.calendario[st.dataIdx].data.slice(5, 7) >= "07")) {
    itens.push({ chave: `contratos-${st.ano}`, avisa: true, rotulo: "Contratos", texto: `${fim.length} contrato(s) terminam em ${st.ano}. Sem renovar, outros clubes já podem assinar com eles.`, abrir: ui.janelaContratos });
  }
  const saem = h.escola.jovens.filter((y) => y.idade >= 19);
  if (saem.length && (st.fimPendente || st.calendario[st.dataIdx].data.slice(5, 7) >= "10")) {
    itens.push({ rotulo: "Base", texto: `${saem.length} jovem(ns) deixam a base no fim do ano: promova ou venda.`, abrir: () => ui.irElenco("base") });
  }
  for (const b of st.car.boatos.filter((x) => x.acao && !x.resolvido).slice(0, 2)) itens.push({ rotulo: "Boato", texto: b.texto, abrir: () => ui.janelaBoato(b.id) });
  if (BFC.pessoas.janela(st) && st.pes.leilao.length) itens.push({ chave: `leilao-${st.ano}-${st.calendario[st.dataIdx]?.data.slice(5, 7) >= "07" ? 2 : 1}`, avisa: true, rotulo: "Leilão", texto: `${st.pes.leilao.length} jogador(es) livres em leilão.`, abrir: () => ui.irPara("mercado") });
  const eco = BFC.conselhos(st);
  if (eco && eco.sobra < 0 && eco.lista.length) itens.push({ chave: `eco-${st.calendario[Math.min(st.dataIdx, st.calendario.length - 1)].data.slice(0, 7)}`, avisa: true, rotulo: "Finanças", texto: `As contas não fecham: faltam ${BFC.dinheiro(-eco.sobra)} por mês. Há ${eco.lista.length} ${eco.lista.length === 1 ? "sugestão" : "sugestões"} para melhorar.`, abrir: () => ui.irClube("negocios") });
  return itens;
}

// Copas europeias do clube de fora: até junho a temporada que está acabando, depois a que começa
function europa(st, h) {
  if (!h.exterior) return [];
  const T = BFC.torneios, s = T.hoje(st).slice(5, 7) < "07" ? st.ano - 1 : st.ano;
  return ["ucl", "uel"].map((k) => [k, T.NOMES[k], T.campanhaEuropa(st, k, s, h.id)]).filter((x) => x[2]);
}

ui.inicio = function () {
  const st = BFC.st, h = humano(), Cr = BFC.carreira;
  const agora = !st.fimPendente && BFC.jogoHumanoNaData(st, st.dataIdx);
  let proximo;
  if (st.fimPendente) {
    proximo = `<p>A temporada ${st.ano} terminou. Use <b>Encerrar temporada</b> para ver o resumo e começar ${st.ano + 1}.</p>`;
  } else if (agora) {
    const feita = st.car.coletivas[agora.id], inf = st.bast.influencias[agora.id];
    const ladoP = (c) => `<div class="heroi-time">${BFC.escudo(c, 72)}<b>${esc(c.nomeCurto)}</b><span>força ${BFC.forcaClube(st, c).toFixed(0)}</span></div>`;
    proximo = `
      <p class="suave">${esc(st.comps[agora.comp].nome)} · ${esc(agora.rotulo)}</p>
      <div class="heroi-jogo">${ladoP(clube(agora.casa))}<span class="heroi-x">x</span>${ladoP(clube(agora.fora))}</div>
      <button class="primario" onclick="BFC.ui.avancar()">Preparar o jogo ▶</button>
      <p class="suave pequeno">Árbitro ${esc(st.arbitros[agora.arbitro].nome)} · ${BFC.bastidores.diretriz(st).definida ? `<button class="link" onclick="BFC.ui.janelaDiretriz()">diretriz dos bastidores definida</button>` : `coletiva ${feita ? "dada" : "pendente"} · arbitragem ${inf ? "resolvida" : "pendente"}`}</p>`;
  } else {
    proximo = `<p>Seu time não joga nesta data.</p><button class="primario" onclick="BFC.ui.avancar()">Avançar ▶</button>`;
  }
  const itens = itensEntrada();
  const comps = Object.values(st.comps).filter((c) => c.participantes.includes(h.id) || (c.tipo === "copa" && !c.fora && !h.exterior && !c.fases[0].confrontos));
  const ultimos = jogosDoHumano().filter((g) => g.gc !== null).slice(-5).reverse();
  const o = st.car.objetivo, perda = Object.values(st.comps).find((c) => c.tipo === "liga" && c.participantes.includes(h.id))?.tabela[h.id].pp;
  $("#tela").innerHTML = `
    <section class="heroi"><div class="cena" id="cena-inicio"></div><div class="heroi-texto">${proximo}</div></section>
    <div class="grade">
      <div class="card"><h3>Caixa de entrada</h3>
        ${itens.length ? itens.map((x, i) => `<div class="entrada ${x.urgente ? "urgente" : ""}"><span class="rotulo">${x.rotulo}</span><span class="texto">${esc(x.texto)}</span><button data-item="${i}">Ver</button></div>`).join("") : `<p class="suave">Nada esperando por você.</p>`}
      </div>
      ${ui.blocoConselhos(3)}
      <div class="card"><h3>Situação</h3><table>
        ${o ? `<tr><td>Objetivo</td><td>${esc(o.texto)}${Cr.posicaoObjetivo(st) ? ` <span class="suave">· hoje ${Cr.posicaoObjetivo(st)}º${o.fase != null ? " no grupo" : ""}</span>` : ""}</td></tr>` : ""}
        <tr><td>Diretoria</td><td>${nivel(st.car.confianca)} ${Cr.rotuloConfianca(st.car.confianca)}</td></tr>
        ${ui.linhaSTJD()}${perda ? `<tr><td>Punição</td><td><span class="erro">${perda} pontos a menos na liga</span></td></tr>` : ""}
        <tr><td>Imprensa</td><td>${BFC.bastidores.climaImprensa(h.suspeita)}</td></tr>
        ${comps.map((c) => `<tr><td><button class="link" data-comp="${c.id}">${esc(c.nome)}</button></td><td>${situacaoNaComp(c)}</td></tr>`).join("")}
        ${["lib", "sul", "mun"].map((k) => [k, BFC.continentais.campanha(st, k, h.id)]).filter((x) => x[1]).map(([k, t]) => `<tr><td><button class="link" onclick="BFC.ui.verContinental('${k}')">${BFC.continentais.NOMES[k]}</button></td><td>${t}</td></tr>`).join("")}
        ${europa(st, h).map(([k, nome, t]) => `<tr><td><button class="link" onclick="BFC.ui.verExterior('${k}')">${nome}</button></td><td>${t}</td></tr>`).join("")}
        ${BFC.torneios.copa(st) ? `<tr><td><button class="link" onclick="BFC.ui.verCopa()">Copa do Mundo</button></td><td>Brasil: ${esc(BFC.torneios.campanhaCopa(st))}</td></tr>` : ""}
      </table></div>
      <div class="card"><h3>Últimos jogos</h3>
        ${ultimos.length ? `<table>${ultimos.map((g) => `<tr><td><span class="res ${resultadoHumano(g)}">${resultadoHumano(g)}</span></td><td>${nomeC(g.casa)} ${placar(g)} ${nomeC(g.fora)}</td></tr>`).join("")}</table>` : `<p class="suave">Nenhum jogo ainda.</p>`}
        <h3 style="margin-top:14px">Notícias</h3>
        ${st.noticias.slice(0, 5).map((n) => `<p class="noticia"><span class="suave">${dataBR(n.data)}</span> ${esc(n.texto)}</p>`).join("")}
        <button class="link" id="b-noticias">Todas as notícias</button>
      </div>
    </div>`;
  document.querySelectorAll("[data-item]").forEach((b) => (b.onclick = () => itens[+b.dataset.item].abrir()));
  document.querySelectorAll("[data-comp]").forEach((b) => (b.onclick = () => ui.verComp(b.dataset.comp)));
  ui.ligarConselhos();
  const local = agora ? clube(agora.casa) : h;
  BFC.cena3d.montar($("#cena-inicio"), { alvo: -24, casa: local, fora: agora ? clube(agora.fora) : null, publico: BFC.estadio.calcular(st, local, agora || null).publico });
  $("#b-noticias").onclick = () => ui.janela("Notícias", st.noticias.map((n) => `<p class="noticia"><span class="suave">${dataBR(n.data)}</span> ${esc(n.texto)}</p>`).join(""));
};

// ---------- Janelas do jogo ----------

ui.janelaColetiva = function () {
  const st = BFC.st, Cr = BFC.carreira, jogo = BFC.jogoHumanoNaData(st, st.dataIdx);
  if (!jogo) return;
  const feita = st.car.coletivas[jogo.id];
  ui.janela("Coletiva", feita ? `<p>Você já falou: <b>${Cr.COLETIVA[feita].nome}</b>.</p>`
    : Object.entries(Cr.COLETIVA).map(([k, c]) => `<div class="opcao"><button data-col="${k}">${c.nome}</button><span class="suave">${c.desc}</span></div>`).join(""),
  (d) => d.querySelectorAll("[data-col]").forEach((b) => (b.onclick = () => feito(Cr.coletiva(st, b.dataset.col)))));
};

ui.janelaArbitragem = function () {
  const st = BFC.st, Bs = BFC.bastidores, jogo = BFC.jogoHumanoNaData(st, st.dataIdx);
  if (!jogo) return;
  const a = st.arbitros[jogo.arbitro], feito_ = st.bast.influencias[jogo.id];
  const opcoes = [
    ["pressao", "Pressão pública", "Reclamar na coletiva. Viés pequeno, risco baixo."],
    ["agrado", "Agrado", "Presentes e favores. Viés moderado."],
    ["suborno", "Suborno", "Dinheiro direto. Viés forte nos lances duvidosos."],
  ];
  ui.janela(`Árbitro: ${esc(a.nome)}`, `
    <table>
      <tr><td>Rigor</td><td>${nivel(a.rigor)}</td></tr>
      <tr><td>Competência</td><td>${nivel(a.competencia)}</td></tr>
      <tr><td>Integridade</td><td>${a.conhecido ? nivel(a.integridade) : `<span class="suave">desconhecida</span>`}</td></tr>
      <tr><td>Visibilidade do jogo</td><td>${jogo.vis}</td></tr>
    </table>
    ${feito_ ? `<p>Já feito neste jogo: <b>${feito_.tipo}</b>${feito_.aceito ? "" : " (recusado)"}.</p>` : `
      ${opcoes.map(([k, nome, desc]) => `<div class="opcao"><button data-inf="${k}">${nome}</button><span class="suave">${desc} ${k === "pressao" ? "Grátis." : BFC.dinheiro(Bs.custoInfluencia(st, jogo, k)) + "."}</span></div>`).join("")}
      <p class="suave">Cada ação soma Suspeita. Árbitros íntegros recusam e podem denunciar.</p>
      <div id="confirmar-inf"></div>`}`,
  (d) => d.querySelectorAll("[data-inf]").forEach((b) => (b.onclick = () => {
    const tipo = b.dataset.inf;
    if (tipo === "pressao") return feito(Bs.influenciar(st, tipo));
    d.querySelector("#confirmar-inf").innerHTML = `<p class="erro">Oferecer ${tipo} a ${esc(a.nome)}? A ação fica registrada e pode ser descoberta.</p><button class="primario" id="sim-inf">Confirmar</button>`;
    d.querySelector("#sim-inf").onclick = () => feito(Bs.influenciar(st, tipo));
  })));
};

ui.janelaPedido = function () {
  const st = BFC.st, p = st.bast.pedido, h = humano();
  if (!p || p.resposta) return;
  ui.janela(`Pedido da ${esc(h.patrocinio?.casa || "casa de apostas")}`, `
    <p><b>${esc(p.texto)}</b> no próximo jogo.</p>
    <p>Bônus de <b>${BFC.dinheiro(p.bonus)}</b> se cumprir.</p>
    <p class="suave">Aceitar soma Suspeita, e resultado estranho chama investigação. Recusar pode romper o contrato ou vazar para a imprensa. Sem resposta, o jogo não começa.</p>
    <div class="linha-acoes"><button class="primario" id="aceitar">Aceitar</button><button id="recusar">Recusar</button></div>`,
  (d) => {
    d.querySelector("#aceitar").onclick = () => { BFC.bastidores.responderPedido(st, true); feito("Pedido aceito. O time vai a campo para cumprir o combinado."); };
    d.querySelector("#recusar").onclick = () => { BFC.bastidores.responderPedido(st, false); feito("Pedido recusado."); };
  });
};

ui.janelaPendencia = function (id) {
  const st = BFC.st, Ps = BFC.pessoas, p = st.pes.pend.find((x) => x.id === id);
  if (!p) return;
  const j = jogador(p.j);
  const botoes = p.tipo === "disciplina"
    ? Object.entries(Ps.DISCIPLINA).map(([k, nome]) => `<button data-op="${k}">${nome}</button>`).join("")
    : `<button class="primario" data-op="aceitar">Aceitar</button><button data-op="recusar">Recusar</button>`;
  ui.janela({ proposta: "Proposta por jogador", aumento: "Pedido de aumento", disciplina: "Disciplina" }[p.tipo], `
    <p>${esc(p.texto)}</p>
    ${j ? `<p class="suave">${linkJogador(j)} · ${BFC.nomeFuncao(BFC.fn(j))} · ${j.idade} anos · Força ${j.forca} · salário ${BFC.dinheiro(j.contrato.salario)} por mês</p>` : ""}
    <div class="linha-acoes">${botoes}</div>
    <p class="suave">Responda até ${dataBR(st.calendario[p.expira]?.data)}. Sem resposta, propostas e aumentos são recusados e a disciplina é relevada.</p>`,
  (d) => d.querySelectorAll("[data-op]").forEach((b) => (b.onclick = () => feito(Ps.responder(st, id, b.dataset.op)))));
};

ui.janelaPropostaTecnico = function (id) {
  const st = BFC.st, p = st.car.propostas.find((x) => x.id === id);
  if (!p) return;
  const c = clube(p.clube), h = humano(), K = BFC.tecnico, f = (x) => BFC.forcaClube(st, x);
  K.completarOferta(st, p);
  const hoje = K.salario(st), dif = Math.round((p.salario - hoje) * 10) / 10;
  const linha = (nome, a, b, melhora) => `<tr><td>${nome}</td><td class="n">${a}</td><td class="n"><b class="${melhora > 0 ? "sobe" : melhora < 0 ? "cai" : ""}">${b}</b></td></tr>`;
  ui.janela(`Oferta do ${esc(c.nomeCurto)}`, `
    <p class="oferta-resumo">${dif > 0 ? `Você passa a ganhar <b class="sobe">${BFC.dinheiro(dif)} a mais</b> por mês (+${Math.round(100 * dif / hoje)}%).` : dif < 0 ? `Você passa a ganhar <b class="cai">${BFC.dinheiro(-dif)} a menos</b> por mês (−${Math.round(-100 * dif / hoje)}%).` : "O salário é igual ao de hoje."}</p>
    <table class="compacta comparar"><tr><th></th><th class="n">Hoje: ${esc(h.nomeCurto)}</th><th class="n">Oferta: ${esc(c.nomeCurto)}</th></tr>
      ${linha("Salário por mês", BFC.dinheiro(hoje), BFC.dinheiro(p.salario), dif)}
      ${linha("Bônus de assinatura", "—", BFC.dinheiro(p.assinatura), 1)}
      ${linha("Prêmio por vitória", BFC.dinheiro(K.premioVitoria(hoje)), BFC.dinheiro(K.premioVitoria(p.salario)), K.premioVitoria(p.salario) - K.premioVitoria(hoje))}
      ${linha("Divisão", BFC.rotuloDivisao(h), BFC.rotuloDivisao(c), h.exterior || c.exterior ? 0 : (h.divisao || "E").charCodeAt(0) - (c.divisao || "E").charCodeAt(0))}
      ${linha("Força do elenco", f(h).toFixed(0), f(c).toFixed(0), Math.round(f(c)) - Math.round(f(h)))}
      ${linha("Reputação do clube", Math.round(h.reputacao), Math.round(c.reputacao), Math.round(c.reputacao) - Math.round(h.reputacao))}
    </table>
    <p class="suave">${esc(ondeFica(c))}. Seu dinheiro, bens e cursos vão com você. Responda até ${dataBR(st.calendario[Math.min(p.expira, st.calendario.length - 1)].data)}.</p>
    ${p.texto ? `<p class="erro">${esc(p.texto)}</p>` : `<p class="suave">Proposta limpa, sem dinheiro por fora.</p>`}
    <div class="linha-acoes"><button class="primario" id="aceitar">Aceitar</button><button id="recusar">Recusar</button></div>
    <div id="confirmar"></div>`,
  (d) => {
    d.querySelector("#recusar").onclick = () => feito(BFC.carreira.responderProposta(st, id, false));
    d.querySelector("#aceitar").onclick = () => {
      const texto = p.tipo === "normal" ? `Deixar o ${humano().nomeCurto} e assumir o ${c.nomeCurto}?` : "Aceitar com dinheiro por fora? Isso soma Suspeita pessoal, que vai com você para o novo clube.";
      d.querySelector("#confirmar").innerHTML = `<p>${esc(texto)}</p><button class="primario" id="sim">Confirmar</button>`;
      d.querySelector("#sim").onclick = () => feito(BFC.carreira.responderProposta(st, id, true));
    };
  });
};

// Situação do clube no STJD, em uma linha de tabela; vazio se não há nada
ui.linhaSTJD = function () {
  const st = BFC.st, c = BFC.stjd.caso(st), inv = st.bast.investigacoes.find((i) => i.clube === st.humano);
  if (!c && !inv) return "";
  const texto = c ? (c.escolha ? `Recurso em análise, sentença em ${BFC.stjd.sentenca(c)}` : `Condenado em primeira instância, sentença em ${BFC.stjd.sentenca(c)}`) : "Investigação aberta contra o clube";
  return `<tr><td>STJD</td><td><span class="erro">${texto}</span> <button class="link" onclick="BFC.ui.janelaSTJD()">ver</button></td></tr>`;
};

ui.janelaSTJD = function () {
  const st = BFC.st, S = BFC.stjd, h = humano(), sent = st.bast.sentenca;
  if (sent) {
    const t = { absolvido: "Absolvido", menor: "Pena reduzida", cheia: "Condenação confirmada", acordo: "Acordo fechado" }[sent.tipo];
    return ui.janela(`STJD: ${t}`, `<p>${esc(sent.texto)}</p><p class="suave">O caso está encerrado.</p><div class="linha-acoes"><button class="primario" id="entendi">Entendi</button></div>`,
      (d) => (d.querySelector("#entendi").onclick = () => { st.bast.sentenca = null; feito(); }));
  }
  const c = S.caso(st), inv = st.bast.investigacoes.find((i) => i.clube === st.humano);
  const lista = (ac) => Object.entries(ac).map(([t, n]) => `<li>${esc(t[0].toUpperCase() + t.slice(1))}${n > 1 ? `, ${n} vezes` : ""}</li>`).join("");
  const etapas = (n) => `<ol class="stjd-etapas">${["Investigação", "Condenação", "Recurso ou acordo", `Sentença${c ? ` (${S.sentenca(c)})` : ""}`].map((x, i) => `<li class="${i < n ? "feita" : i === n ? "agora" : ""}">${x}</li>`).join("")}</ol>`;
  if (!c) {
    if (!inv) return;
    const ac = {}; for (const a of h.atos) ac[a.tipo] = (ac[a.tipo] || 0) + 1;
    const op = BFC.carreira.oportunidades(st).find((o) => o.tipo === "defesa");
    return ui.janela("O STJD investiga o clube", `${etapas(0)}
      <h3>O que podem achar</h3><ul>${lista(ac) || "<li>Nada: sem provas, a investigação é arquivada.</li>"}</ul>
      <p>O resultado sai até ${dataBR(st.calendario[Math.min(inv.conclui, st.calendario.length - 1)].data)}. Caso leve dá multa, caso médio tira de 3 a 12 pontos e caso grave vira processo, com direito a recurso.</p>
      <div class="linha-acoes">${op ? `<button class="primario" id="defesa">Montar defesa</button>` : `<span class="suave">Defesa montada.</span>`}</div>`,
    (d) => { if (op) d.querySelector("#defesa").onclick = () => ui.janelaProcesso(op.tipo, op.alvo); });
  }
  const pct = (x) => `${Math.round(100 * x)}%`, pts = (k) => S.faixa(k).join(" a "), sem = S.chances(st, c, false), com = S.chances(st, c, true), p = c.escolha ? com : sem;
  const titulo = c.titulos.length ? `<b>${c.titulos.map((t) => `${esc(t.nome)} ${c.ano}`).join(", ")}</b>: em análise. ${c.titulos.length > 1 ? "Os títulos são seus" : "O título é seu"} até a sentença.` : c.ano === st.ano ? `Se você ganhar um título nacional em ${c.ano}, ele é seu, mas fica em análise até a sentença.` : "Nenhum título nacional em jogo.";
  const pior = `Condenação mantida: menos ${pts(c.grav)} pontos no Brasileiro de ${c.julga}${c.titulos.length || c.ano === st.ano ? ", perda do título" : ""}${c.grav === 3 ? ", demissão ou duas janelas sem contratar" : ""}`;
  ui.janela(`STJD: caso ${c.grav === 3 ? "gravíssimo" : "grave"}`, `${etapas(c.escolha ? 3 : 2)}
    <h3>Do que o clube é acusado</h3><ul>${lista(c.acusacoes)}</ul>
    <h3>Títulos</h3><p>${titulo}</p>
    <h3>O que pode acontecer em ${S.sentenca(c)}</h3>
    <div class="tabela-rolagem"><table class="compacta"><tr><th>Sentença</th>${c.escolha ? `<th class="n">Chance</th>` : `<th class="n">Recorrendo</th><th class="n">Sem recorrer</th>`}</tr>
      ${[["absolvido", "Absolvido: nada muda"], ["menor", `Pena menor: menos ${pts("menor")} pontos, título mantido`], ["cheia", pior]].map(([k, t]) => `<tr><td>${t}</td>${c.escolha ? `<td class="n"><b>${pct(p[k])}</b></td>` : `<td class="n"><b>${pct(com[k])}</b></td><td class="n">${pct(sem[k])}</td>`}</tr>`).join("")}</table></div>
    <p class="suave">Até lá, pontos, títulos e cargo ficam como estão. Um diretor jurídico melhor aumenta a chance até o dia da sentença.</p>
    ${c.escolha ? `<p>Você recorreu. Agora é esperar.</p>` : `<div class="linha-acoes"><button class="primario" id="recorrer">Recorrer · ${BFC.dinheiro(S.custo(st))}</button><button id="acordo">Fazer acordo: menos ${pts("acordo")} pontos</button></div>
    <p class="suave pequeno">O acordo encerra o caso agora, garante os títulos e desconta os pontos ${Object.values(st.comps).some((x) => x.tipo === "liga" && x.participantes.includes(h.id) && !x.ligaEncerrada) ? "neste Brasileiro" : "no próximo Brasileiro"}.</p>`}`,
  (d) => {
    if (c.escolha) return;
    d.querySelector("#recorrer").onclick = () => feito(S.recorrer(st));
    d.querySelector("#acordo").onclick = () => { const m = S.acordo(st); st.bast.sentenca = null; feito(m); };
  });
};

ui.janelaProcesso = function (tipo, alvo) {
  const st = BFC.st, Cr = BFC.carreira, op = Cr.oportunidades(st).find((o) => o.tipo === tipo && o.alvo === alvo);
  if (!op) return;
  const adv = humano().staff?.juridico;
  ui.janela({ impugnar: "Impugnar arbitragem", recurso: "Recurso no STJD", defesa: "Defesa no STJD" }[tipo], `
    <p>${esc(op.texto)}</p>
    <table>
      <tr><td>Honorários</td><td><b>${BFC.dinheiro(Cr.custoProcesso(st))}</b>${adv ? "" : ` <span class="suave">(o dobro sem diretor jurídico)</span>`}</td></tr>
      ${op.chance != null ? `<tr><td>Chance de ganhar</td><td><b>${Math.round(op.chance * 100)}%</b></td></tr>` : ""}
      <tr><td>Diretor jurídico</td><td>${adv ? `${esc(adv.nome)}, nível ${adv.nivel}` : "nenhum"}</td></tr>
    </table>
    <p class="suave">Quanto melhor o jurídico, maior a chance. Contrate um na aba Clube.</p>
    <div class="linha-acoes"><button class="primario" id="abrir">Abrir processo</button></div>`,
  (d) => (d.querySelector("#abrir").onclick = () => feito(Cr.abrirProcesso(st, tipo, alvo))));
};

ui.janelaPatrocinio = function () {
  const st = BFC.st;
  ui.janela("Patrocínio", st.bast.ofertas.map((o, i) => `<div class="opcao"><button data-assinar="${i}">Assinar</button>
    <span><b>${esc(o.casa)}</b> · ${BFC.dinheiro(o.valor)} na temporada<br><span class="suave">${o.tipo === "limpo" ? "Limpo: sem exigências." : "Agressivo: paga mais, mas faz pedidos sobre resultados, cartões e escalação."}</span></span></div>`).join("")
    + `<p class="suave">Patrocínio limpo só aparece com reputação 45 ou mais.</p>`,
  (d) => d.querySelectorAll("[data-assinar]").forEach((b) => (b.onclick = () => { BFC.bastidores.assinar(st, +b.dataset.assinar); feito("Patrocínio assinado."); })));
};

// Antes de virar o ano: quem está em fim de contrato, com a renovação já sugerida
ui.janelaVirada = function () {
  const st = BFC.st, h = humano(), Ps = BFC.pessoas;
  const fim = BFC.elencoDe(st, h).filter((j) => j.contrato.ate <= st.ano).sort((a, b) => b.forca - a.forca);
  const meus = fim.filter((j) => !j.preContrato), foram = fim.filter((j) => j.preContrato);
  const pede = new Map(meus.map((j) => [j.id, Ps.salarioPedido(st, j, h)]));
  const opcoes = (j) => [1, 2, 3].map((n) => `<option value="${st.ano + n}" ${n === (j.idade >= 33 ? 1 : 2) ? "selected" : ""}>Renovar até ${st.ano + n}</option>`).join("") + `<option value="">Deixar sair</option>`;
  ui.janela(`Quem fica para ${st.ano + 1}?`, `
    ${meus.length ? `<p>${meus.length === 1 ? "Um contrato termina" : `${meus.length} contratos terminam`} agora. Quem não renovar deixa o clube.</p>
    <div class="virada">${meus.map((j) => `<div class="virada-j">${chipPos(j)}<span class="texto"><b>${esc(j.nome)}</b><small class="suave">${j.idade} anos · força ${j.forca} · ${BFC.dinheiro(j.contrato.salario)} → ${BFC.dinheiro(pede.get(j.id))}/mês</small></span><select data-j="${j.id}" aria-label="Contrato de ${esc(j.nome)}">${opcoes(j)}</select></div>`).join("")}</div>
    <p id="virada-conta" class="suave"></p>` : ""}
    ${foram.length ? `<p class="suave">Já assinaram com outro clube: ${foram.map((j) => `${esc(j.nome)} (${nomeC(j.preContrato)})`).join(", ")}.</p>` : ""}
    <div class="linha-acoes"><button class="primario" id="virar">Encerrar ${st.ano}</button>${meus.length ? `<button id="ninguem">Deixar todos saírem</button>` : ""}</div>`,
  (d) => {
    const sel = [...d.querySelectorAll("select[data-j]")];
    const conta = () => {
      if (!sel.length) return;
      const ficam = sel.filter((s) => s.value);
      d.querySelector("#virada-conta").textContent = `Ficam ${ficam.length}, saem ${sel.length - ficam.length}. Os contratos novos somam ${BFC.dinheiro(ficam.reduce((x, s) => x + pede.get(s.dataset.j), 0))} por mês; os de hoje, ${BFC.dinheiro(meus.reduce((x, j) => x + j.contrato.salario, 0))}.`;
    };
    sel.forEach((s) => (s.onchange = conta));
    conta();
    if (d.querySelector("#ninguem")) d.querySelector("#ninguem").onclick = () => { sel.forEach((s) => (s.value = "")); conta(); };
    d.querySelector("#virar").onclick = () => {
      for (const s of sel) if (s.value) Ps.renovar(st, s.dataset.j, +s.value);
      ui.fecharJanela();
      ui.avancar(true);
    };
  });
};

ui.janelaContratos = function () {
  const st = BFC.st, fim = BFC.elencoDe(st, humano()).filter((j) => j.contrato.ate <= st.ano).sort((a, b) => b.forca - a.forca);
  ui.janela(`Contratos que terminam em ${st.ano}`, `<div id="tab-contratos"></div><p class="suave">Abra o jogador para renovar. Sem renovação, ele sai em dezembro.</p>`, (d) => ui.tabela(d.querySelector("#tab-contratos"), {
    id: "contratos", dados: fim,
    colunas: [colPos(), ...colsPerfil(), colNome((j) => linkJogador(j)), colNum("idade", "Idade", (j) => j.idade), colForca(), colNum("salario", "Salário", (j) => j.contrato.salario, (j) => BFC.dinheiro(j.contrato.salario), "n", "R$ mil"),
      { html: (j) => (j.preContrato ? `<span class="erro">pré-contrato com ${nomeC(j.preContrato)}</span>` : "") }],
  }));
};

ui.janelaBoato = function (id) {
  const st = BFC.st, b = st.car.boatos.find((x) => x.id === id);
  if (!b) return;
  ui.janela("Boato", `
    <p>${esc(b.texto)}</p>
    <p class="suave">${esc(b.fonte)} · credibilidade ${Math.round(b.cred * 100)}%</p>
    ${b.resolvido ? `<p>${esc(b.resolvido)}</p>` : b.acao ? `<p class="suave">Se o boato for falso, ${b.acao === "denunciar" ? "a acusação sem provas derruba sua reputação" : "o jogador se sente acusado e perde moral"}.</p>
      <div class="linha-acoes"><button class="primario" id="agir">${b.acao === "denunciar" ? "Denunciar ao STJD" : "Apurar internamente"}</button></div>` : ""}`,
  (d) => { if (d.querySelector("#agir")) d.querySelector("#agir").onclick = () => feito(BFC.carreira.agirBoato(st, id)); });
};

// ---------- Elenco ----------

const propostasPor = (id) => BFC.st.pes.pend.filter((p) => p.tipo === "proposta" && p.j === id).sort((a, b) => b.valor - a.valor);

// Etiquetas de compra e venda, sempre no mesmo lugar e na mesma cor em todas as telas
function etiquetasMercado(j) {
  const t = [], meu = j.clube === BFC.st.humano, of = meu ? propostasPor(j.id) : [];
  if (of.length) t.push(`<span class="etq proposta">Proposta ${BFC.dinheiro(of[0].valor)}</span>`);
  if (j.aVenda) t.push(`<span class="etq venda">À venda</span>`);
  if (j.querSair) t.push(`<span class="etq sair">Quer sair</span>`);
  if (!j.preContrato && j.contrato?.ate <= BFC.st.ano) t.push(`<span class="etq fim">Fim de contrato</span>`);
  return t.join(" ");
}

// Linha inteira abre a janela do jogador (os botões dentro dela têm ação própria)
function ligarLinhas(raiz) {
  raiz.querySelectorAll("tr[data-abre]").forEach((tr) => (tr.onclick = (e) => { if (!e.target.closest("button, select, input, a")) ui.ficha(tr.dataset.abre); }));
}

function situacaoJogador(j) {
  const t = [];
  if (j.lesao) t.push(`<span class="erro">Lesionado ${j.lesao <= 7 ? j.lesao + " dias" : Math.ceil(j.lesao / 7) + " sem."}</span>`);
  if (j.afastado > 0) t.push(`<span class="erro">Afastado ${j.afastado} dias</span>`);
  if (j.suspenso) t.push(`<span class="erro">Suspenso</span>`);
  if (j.amarelos && !j.suspenso) t.push(`${j.amarelos} amarelo(s)`);
  if (j.preContrato) t.push(`<span class="erro">Sai para ${nomeC(j.preContrato)}</span>`);
  if (BFC.carreira.mostraPropensao(BFC.st, j)) t.push(`<span class="suave">propenso a lesões</span>`);
  return t.join(" · ");
}

const ABAS_ELENCO = { time: "Escalação", treino: "Treino", base: "Escola de base" };

ui.elenco = function () {
  const sub = ABAS_ELENCO[ui.elencoAba] ? ui.elencoAba : (ui.elencoAba = "time");
  $("#tela").innerHTML = `<div class="segmentado sub-abas">${Object.entries(ABAS_ELENCO).map(([k, n]) => `<button data-sub="${k}" class="${k === sub ? "ativo" : ""}" aria-pressed="${k === sub}">${n}</button>`).join("")}</div><div id="sub-tela"></div>`;
  document.querySelectorAll("[data-sub]").forEach((b) => (b.onclick = () => ui.irElenco(b.dataset.sub)));
  ({ time: ui.elencoTime, treino: ui.treino, base: ui.base })[sub]($("#sub-tela"));
};

ui.irElenco = (sub) => { ui.elencoAba = sub; ui.irPara("elenco"); };

ui.elencoTime = function (el) {
  const st = BFC.st, h = humano(), Ps = BFC.pessoas, janela = Ps.janela(st);
  const elenco = BFC.elencoDe(st, h), negocio = (j) => propostasPor(j.id).length * 4 + (j.aVenda ? 2 : 0) + (j.querSair ? 1 : 0);
  const vitrine = elenco.filter((j) => negocio(j)).sort((a, b) => negocio(b) - negocio(a) || b.forca - a.forca);
  const jogs = elenco.sort((a, b) => ORDEM_POS[a.pos] - ORDEM_POS[b.pos] || b.forca - a.forca);
  el.innerHTML = `
    <div id="escalador"></div>
    <div class="card vitrine" style="margin-top:16px">
      <div class="linha-acoes"><h2 style="margin:0">Compra e venda</h2><span class="suave">${janela ? esc(janela) : "Janela fechada"}</span><span style="flex:1"></span><button class="primario" id="ir-mercado">Contratar jogadores</button></div>
      ${vitrine.length ? `<div class="cartoes-venda">${vitrine.map((j) => { const p = propostasPor(j.id)[0]; return `<div class="cartao-venda ${p ? "tem-proposta" : ""}"><button class="cv-nome" data-ficha="${j.id}">${chipPos(j)}<b>${esc(j.nome)}</b><span class="n">${j.forca}</span></button>
          <div>${etiquetasMercado(j)}</div><p class="suave pequeno">Vale ${BFC.dinheiro(BFC.valorMercado(j))}</p>
          ${p ? `<button class="primario" data-pend="${p.id}">Ver proposta</button>` : `<button data-vender="${j.id}">Negociar</button>`}</div>`; }).join("")}</div>`
        : `<p class="suave">Nenhum jogador seu à venda. Use "Vender" na lista abaixo para anunciar alguém.</p>`}
    </div>
    <div class="card" style="margin-top:16px">
      <div class="linha-acoes"><h2 style="margin:0">Elenco completo</h2><span style="flex:1"></span>
        <label>Multa por cartões <select id="multas">${Object.entries(Ps.POLITICAS_MULTA).map(([k, p]) => `<option value="${k}" ${k === (h.politicaMulta || "padrao") ? "selected" : ""}>${p.nome}</option>`).join("")}</select></label></div>
      <p class="suave">Toque em qualquer jogador, aqui ou no campo, para abrir a janela dele. Os titulares têm a linha destacada.</p>
      <div id="tab-elenco"></div>
      <p class="suave pequeno">A multa desconta uma parte do salário do jogador por amarelo e por expulsão. Ela derruba a moral e melhora a disciplina com o tempo. O STJD multa o clube por expulsão em qualquer caso.</p>
    </div>`;
  ui.escalador($("#escalador"), () => {
    const agora = new Set(h.titulares || []);
    document.querySelectorAll("[data-linha]").forEach((l) => l.classList.toggle("titular", agora.has(l.dataset.linha)));
  }, { janela: true });
  ui.tabela($("#tab-elenco"), {
    id: "elenco", dados: jogs, classe: "clicavel",
    linha: (j) => `data-linha="${j.id}" data-abre="${j.id}" class="${(h.titulares || []).includes(j.id) ? "titular" : ""} ${negocio(j) ? "em-negocio" : ""}"`,
    colunas: [colPos(), ...colsPerfil(), colNome((j) => `${linkJogador(j)} ${etiquetasMercado(j)}<div class="pequeno">${situacaoJogador(j)}</div>`),
      colNum("idade", "Idade", (j) => j.idade, undefined, "n esconde-celular"), colForca(),
      colNum("forma", "Forma", (j) => Math.round(j.forma), (j) => barra(j.forma), "esconde-celular"), colNum("moral", "Moral", (j) => Math.round(j.moral), undefined, "n esconde-celular"),
      colNum("contrato", "Contrato", (j) => j.contrato.ate, (j) => (j.contrato.ate <= st.ano ? `<span class="erro">${j.contrato.ate}</span>` : j.contrato.ate), "n esconde-celular"),
      colNum("valor", "Valor", (j) => BFC.valorMercado(j), (j) => BFC.dinheiro(BFC.valorMercado(j)), "n esconde-celular", "R$ mil"),
      { cls: "n", html: (j) => `<button class="b-vender" data-vender="${j.id}">Vender</button>` }],
    pronto: (c) => { ligarLinhas(c); c.querySelectorAll("[data-vender]").forEach((b) => (b.onclick = () => ui.janelaVenda(b.dataset.vender))); },
  });
  $("#ir-mercado").onclick = () => ui.irPara("mercado");
  el.querySelectorAll("[data-vender]").forEach((b) => (b.onclick = () => ui.janelaVenda(b.dataset.vender)));
  el.querySelectorAll("[data-pend]").forEach((b) => (b.onclick = () => ui.janelaPendencia(b.dataset.pend)));
  $("#multas").onchange = (e) => { h.politicaMulta = e.target.value; BFC.salvar(); };
};

// ---------- Treino ----------

ui.treino = function (el) {
  const st = BFC.st, h = humano(), T = BFC.treino, t = T.de(h);
  const jogs = BFC.elencoDe(st, h).sort((a, b) => T.ritmo(st, h, b) - T.ritmo(st, h, a) || b.forca - a.forca);
  const vagas = T.vagasIndividuais(h), usadas = Object.keys(t.individual).filter((id) => h.jogadores.includes(id));
  const opcoes = (obj, atual, attr) => Object.entries(obj).map(([k, o]) => `<button class="escolha ${k === atual ? "ativo" : ""}" ${attr}="${k}" aria-pressed="${k === atual}"><b>${o.nome}</b>${o.desc ? `<small>${o.desc}</small>` : ""}</button>`).join("");
  const custo = T.REGRAS.custoCT[h.ct.nivel + 1], rel = t.relatorio;
  const risco = T.fatorLesao(st);
  el.innerHTML = `
    <div class="grade treino-topo">
      <div class="card treino-plano"><h3>Foco da semana</h3>
        <div class="escolhas">${opcoes(T.FOCOS, t.foco, "data-foco")}</div>
        <h3 style="margin-top:14px">Intensidade</h3>
        <div class="segmentado">${Object.entries(T.INTENSIDADES).map(([k, o]) => `<button data-inten="${k}" class="${k === t.intensidade ? "ativo" : ""}" aria-pressed="${k === t.intensidade}">${o.nome}</button>`).join("")}</div>
        <p class="suave pequeno">Risco de lesão no treino: <b class="${risco > 1.2 ? "cai" : risco < 0.8 ? "sobe" : ""}">${risco > 1.2 ? "alto" : risco < 0.8 ? "baixo" : "normal"}</b>. Treino forte evolui mais, mas cansa e desgasta a moral. O plano vale até você mudar.</p>
      </div>
      <div class="card"><h3>Resumo</h3><table>
        <tr><td>Entrosamento</td><td>${nivel(t.entrosamento)}</td></tr>
        <tr><td>Centro de treinamento</td><td>nível <b>${h.ct.nivel}</b> de 5</td></tr>
        <tr><td>Treino individual</td><td>${usadas.length} de ${vagas} vagas</td></tr></table>
        ${h.ct.obra ? `<p class="suave">Obra em andamento: faltam ${h.ct.obra} mês(es).</p>` : custo ? `<div class="linha-acoes"><button id="melhorar-ct" ${custo > h.caixa ? "disabled" : ""}>Subir para o nível ${h.ct.nivel + 1} · ${BFC.dinheiro(custo)}</button></div>${custo > h.caixa ? `<p class="suave pequeno">O caixa ainda não cobre a obra.</p>` : ""}` : ""}
        <h3 style="margin-top:12px">Última semana</h3>
        ${rel?.itens.length ? rel.itens.map((x) => { const j = jogador(x.j); return j ? `<p class="treino-item">${x.subiu ? `<span class="sobe">▲</span>` : "★"} ${linkJogador(j)} <span class="suave">${esc(x.texto)}</span></p>` : ""; }).join("") : `<p class="suave">${rel ? "Ninguém mudou de nível nesta semana." : "O primeiro relatório sai depois do próximo jogo."}</p>`}
      </div>
    </div>
    <div class="card" style="margin-top:16px"><h3>Jogadores</h3>
      <p class="suave">Na ordem padrão, quem está em cima evolui mais depressa. Dê atenção individual a até ${vagas} jogadores.</p>
      <div id="tab-treino"></div>
      <p class="suave pequeno">Aprender uma posição leva de 3 a ${Math.round(T.REGRAS.datasNovaPosicao * 1.3)} datas: quanto mais parecida com a dele, mais rápido. Depois disso o jogador rende 98% nela. O pé fraco sobe um ponto a cada ${T.REGRAS.datasPeFraco} datas.</p>
    </div>`;
  const salvar = () => { BFC.salvar(); ui.render(); };
  el.querySelectorAll("[data-foco]").forEach((b) => (b.onclick = () => { t.foco = b.dataset.foco; salvar(); }));
  el.querySelectorAll("[data-inten]").forEach((b) => (b.onclick = () => { t.intensidade = b.dataset.inten; salvar(); }));
  const indDe = (j) => (j.lesao ? "Lesionado" : t.individual[j.id] ? T.INDIVIDUAIS[t.individual[j.id].tipo] : "Com o grupo");
  ui.tabela($("#tab-treino"), {
    id: "treino", dados: jogs, linha: (j) => (t.individual[j.id] ? 'class="titular"' : ""),
    colunas: [colPos(), ...colsPerfil(), colNome((j) => linkJogador(j)), colNum("idade", "Idade", (j) => j.idade), colForca(),
      colNum("prog", "Próximo ponto", (j) => (T.ritmo(st, h, j) > 0 ? Math.round(100 * Math.min(1, j.prog || 0)) : 0), (j) => (T.ritmo(st, h, j) > 0 ? barraSimples(100 * Math.min(1, j.prog || 0)) : `<span class="suave">—</span>`), "", "%"),
      { k: "margem", nome: "Margem", tipo: "lista", cls: "pequeno", valor: (j) => T.rotuloPotencial(j), ordem: (j) => ["no auge", "perto do auge", "ainda cresce", "muito a crescer"].indexOf(T.rotuloPotencial(j)), html: (j) => T.rotuloPotencial(j) },
      colNum("forma", "Forma", (j) => Math.round(j.forma), (j) => barra(j.forma), ""),
      { k: "ind", nome: "Individual", tipo: "lista", valor: indDe, html: (j) => { const ind = t.individual[j.id]; return j.lesao ? `<span class="erro">lesionado</span>` : `<select data-ind="${j.id}" aria-label="Treino individual de ${esc(j.nome)}"><option value="">Com o grupo</option>${T.opcoesIndividuais(j).map(([k, n]) => `<option value="${k}" ${ind?.tipo === k ? "selected" : ""}>${n}${ind?.tipo === k && (k === "pefraco" || BFC.FUNCOES[k]) ? ` (${ind.feito}/${ind.datas || (k === "pefraco" ? T.REGRAS.datasPeFraco : T.REGRAS.datasNovaPosicao)})` : ""}</option>`).join("")}</select>`; } }],
    pronto: (c) => c.querySelectorAll("[data-ind]").forEach((x) => (x.onchange = () => feito(T.definirIndividual(st, x.dataset.ind, x.value)))),
  });
  if (el.querySelector("#melhorar-ct")) el.querySelector("#melhorar-ct").onclick = () => feito(T.melhorarCT(st));
};

const barraSimples = (v) => `<span class="barra" title="${Math.round(v)}%"><i style="width:${v}%;background:var(--marca)"></i></span>`;

// ---------- Escola de base ----------

const estrelas = (n) => `<span class="estrelas" aria-label="${n} de 5 estrelas">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;

ui.base = function (el) {
  const st = BFC.st, h = humano(), E = BFC.escola, e = h.escola, cap = E.capacidade(h), custo = E.REGRAS.custoNivel[e.nivel + 1];
  const jovens = e.jovens.slice().sort((a, b) => E.estrelas(b, e.nivel) - E.estrelas(a, e.nivel) || b.forca - a.forca);
  const potN = (y) => { const [a, b] = E.faixa(y, e.nivel); return (a + b) / 2; };
  const alvos = E.alvos(st).sort((a, b) => E.faixa(b.y, e.nivel)[1] - E.faixa(a.y, e.nivel)[1] || b.y.forca - a.y.forca);
  const pot = (y) => { const [a, b] = E.faixa(y, e.nivel); return a === b ? a : `${a}–${b}`; };
  el.innerHTML = `
    <div class="grade">
      <div class="card"><h3>Escola</h3><table>
        <tr><td>Nível</td><td><b>${e.nivel}</b> de 5</td></tr>
        <tr><td>Jovens</td><td>${e.jovens.length} de ${cap}</td></tr></table>
        ${e.obra ? `<p class="suave">Obra em andamento: faltam ${e.obra} mês(es).</p>` : custo ? `<div class="linha-acoes"><button id="melhorar-base" ${custo > h.caixa ? "disabled" : ""}>Subir para o nível ${e.nivel + 1} · ${BFC.dinheiro(custo)}</button></div>` : ""}
        <p class="suave pequeno">Nível mais alto revela jovens melhores, com espaço para mais gente e avaliação mais precisa.</p>
      </div>
      <div class="card"><h3>Investimento mensal</h3>
        <div class="escolhas">${Object.entries(E.VERBAS).map(([k, v]) => `<button class="escolha ${k === e.verba ? "ativo" : ""}" data-verba="${k}" aria-pressed="${k === e.verba}"><b>${v.nome}</b><small>${BFC.dinheiro(E.custoMensal(h, k))} por mês</small></button>`).join("")}</div>
        <p class="suave pequeno">Mais verba acelera a evolução e traz mais jovens nas peneiras de janeiro e junho.</p>
      </div>
      <div class="card"><h3>Ofertas pelos seus jovens</h3>
        ${st.esc.ofertas.length ? st.esc.ofertas.map((o) => { const y = E.jovemDa(st, o); return `<div class="entrada"><span class="texto"><b>${esc(y.nome)}</b> · ${esc(E.comprador(st, o))}<br><b class="sobe">${BFC.dinheiro(o.valor)}</b> <span class="suave">vale ${BFC.dinheiro(E.valor(y))}</span></span><button data-oferta="${o.id}">Ver</button></div>`; }).join("") : `<p class="suave">Nenhuma oferta agora. Abra um jovem e use "Procurar compradores".</p>`}
      </div>
    </div>
    <h2 class="sub-titulo">Seus talentos</h2>
    <div id="tab-jovens"></div>
    <div class="card" style="margin-top:16px">
      <h3 style="margin:0">Talentos de outros clubes</h3>
      <div id="tab-alvos"></div>
    </div>`;
  const deY = (x) => x.y;
  ui.tabela($("#tab-jovens"), {
    id: "jovens", dados: jovens, vazio: "A escola está vazia. A próxima peneira traz gente nova.",
    colunas: [colPos(), ...colsPerfil(), colNome(), colNum("idade", "Idade", (y) => y.idade), colForca(), colNum("pot", "Potencial", potN), colNum("valor", "Valor", (y) => E.valor(y), undefined, "n", "R$ mil")],
    cartao: (y) => `<button class="talento" data-jovem="${y.id}">
        <span class="talento-topo">${chipPos(y)}<b>${esc(y.nome)}</b></span>${estrelas(E.estrelas(y, e.nivel))}
        <span class="talento-num"><span><small>Idade</small>${y.idade}</span><span><small>Força</small>${y.forca}</span><span><small>Potencial</small>${pot(y)}</span></span>
        <span class="suave pequeno">${BFC.dinheiro(E.valor(y))}${y.aVenda ? " · à venda" : ""}${y.idade >= 19 ? ` · <span class="cai">último ano</span>` : ""}</span></button>`,
    pronto: (c) => c.querySelectorAll("[data-jovem]").forEach((b) => (b.onclick = () => ui.janelaJovem(b.dataset.jovem))),
  });
  ui.tabela($("#tab-alvos"), {
    id: "alvos", dados: alvos, max: 20, so: { nome: "Só quem o caixa paga", teste: (x) => x.preco <= h.caixa }, vazio: "Nenhum jovem disponível agora.",
    colunas: [colPos(deY), ...colsPerfil(deY), colNome((x) => `${esc(x.y.nome)}<small class="so-celular suave">${x.y.idade} anos · ${nomeC(x.c.id)}</small>`, deY), colNum("idade", "Idade", (x) => x.y.idade, undefined, "n esconde-celular"), colForca(deY), colNum("pot", "Potencial", (x) => potN(x.y), (x) => pot(x.y)),
      { k: "clube", nome: "Clube", tipo: "texto", cls: "esconde-celular", valor: (x) => x.c.nomeCurto, html: (x) => nomeC(x.c.id) },
      colNum("preco", "Preço", (x) => x.preco, (x) => `<button data-comprar="${x.y.id}" data-clube="${x.c.id}" data-preco="${x.preco}" data-nome="${esc(x.y.nome)}" ${x.preco > h.caixa ? "disabled" : ""}>${BFC.dinheiro(x.preco)}</button>`, "n", "R$ mil")],
    pronto: (c) => c.querySelectorAll("[data-comprar]").forEach((b) => (b.onclick = () => ui.janela(`Contratar ${esc(b.dataset.nome)}`, `<p>Pagar <b>${BFC.dinheiro(+b.dataset.preco)}</b> ao ${nomeC(b.dataset.clube)}? Ele entra na sua escola de base.</p><div class="linha-acoes"><button class="primario" id="sim">Contratar</button></div>`,
      (d) => (d.querySelector("#sim").onclick = () => feito(E.comprar(st, b.dataset.clube, b.dataset.comprar)))))),
  });
  if ($("#melhorar-base")) $("#melhorar-base").onclick = () => feito(E.melhorar(st));
  el.querySelectorAll("[data-verba]").forEach((b) => (b.onclick = () => feito(E.definirVerba(st, b.dataset.verba))));
  el.querySelectorAll("[data-oferta]").forEach((b) => (b.onclick = () => ui.janelaOfertaBase(b.dataset.oferta)));
};

ui.janelaJovem = function (id) {
  const st = BFC.st, h = humano(), E = BFC.escola, y = h.escola.jovens.find((x) => x.id === id);
  if (!y) return;
  const [a, b] = E.faixa(y, h.escola.nivel), menor = y.idade < 16;
  ui.janela(esc(y.nome), `
    <p>${chipPos(y)} ${y.idade} anos ${estrelas(E.estrelas(y, h.escola.nivel))}</p>
    <table><tr><td>Força hoje</td><td><b>${y.forca}</b></td></tr><tr><td>Potencial estimado</td><td><b>${a}${a === b ? "" : `–${b}`}</b></td></tr>
      <tr><td>Disciplina</td><td>${y.disciplina}</td></tr><tr><td>Valor</td><td>${BFC.dinheiro(E.valor(y))}</td></tr></table>
    <p class="suave">${menor ? "Com 15 anos ele ainda não pode assinar nem ser negociado." : y.idade >= 19 ? "É o último ano dele na base: promova ou venda até o fim da temporada." : "Na base ele evolui todo mês. No elenco, evolui no treino e pode jogar."}</p>
    <div class="linha-acoes"><button class="primario" id="promover" ${menor ? "disabled" : ""}>Subir para o elenco</button>
      <button id="oferecer" ${menor ? "disabled" : ""}>Procurar compradores</button>
      ${y.aVenda ? `<button id="tirar">Tirar da venda</button>` : ""}
      <button id="dispensar">Dispensar</button></div><div id="confirmar"></div><p id="resposta" class="erro"></p>`,
  (d) => {
    d.querySelector("#promover").onclick = () => { const n = h.jogadores.length, msg = E.promover(st, id); h.jogadores.length > n ? feito(msg) : (d.querySelector("#resposta").textContent = msg); };
    d.querySelector("#oferecer").onclick = () => feito(E.oferecer(st, id));
    if (d.querySelector("#tirar")) d.querySelector("#tirar").onclick = () => feito(E.alternarVenda(st, id));
    d.querySelector("#dispensar").onclick = () => {
      d.querySelector("#confirmar").innerHTML = `<p>Dispensar ${esc(y.nome)}? Ele não volta.</p><button id="sim">Confirmar dispensa</button>`;
      d.querySelector("#sim").onclick = () => feito(E.dispensar(st, id));
    };
  });
};

ui.janelaOfertaBase = function (id) {
  const st = BFC.st, E = BFC.escola, o = st.esc.ofertas.find((x) => x.id === id), y = o && E.jovemDa(st, o);
  if (!y) return;
  const [a, b] = E.faixa(y, humano().escola.nivel);
  ui.janela(`Oferta por ${esc(y.nome)}`, `
    <p class="oferta-valor">${BFC.dinheiro(o.valor)}</p>
    <p>${o.clube ? `Clube: <b>${nomeC(o.clube)}</b> (${BFC.rotuloDivisao(clube(o.clube))})` : `<b>Clube ${o.pais}</b>`}.</p><p>${esc(y.nome)}: ${BFC.nomeFuncao(BFC.fn(y)).toLowerCase()}, ${y.idade} anos, Força ${y.forca}, potencial ${a}–${b}.</p>
    <p class="suave">Valor estimado: ${BFC.dinheiro(E.valor(y))}. A oferta vale até ${dataBR(st.calendario[o.expira]?.data) || "o fim da temporada"}.</p>
    <div class="linha-acoes"><button class="primario" data-op="aceitar">Vender</button>${o.subiu ? "" : `<button data-op="pedirMais">Pedir 25% a mais</button>`}<button data-op="recusar">Recusar</button></div>
    ${o.subiu ? "" : `<p class="suave pequeno">Pedir mais dá certo metade das vezes. Se não der, o comprador desiste.</p>`}`,
  (d) => d.querySelectorAll("[data-op]").forEach((x) => (x.onclick = () => feito(E.responder(st, id, x.dataset.op)))));
};

function rotuloEmp(st, j) {
  const e = BFC.pessoas.empresario(st, j);
  return `${esc(e.nome)} <span class="suave">(${BFC.pessoas.perfilEmpresario(e)})</span>`;
}

// Ficha do jogador: do seu elenco (renovar, vender, rescindir) ou de outro clube (negociar)
// Cabeçalho comum das janelas de jogador
function topoJogador(j) {
  const c = j.clube && clube(j.clube);
  return `<div class="ficha-topo">${c ? BFC.camisa(j.pos === "GOL" ? BFC.KIT_GOLEIRO : BFC.kit(c), "", 58) : ""}
    <div><p>${chipPos(j)}${BFC.alternativas(j).map((x) => ` <span class="pos ${BFC.setorDe(x)}" title="${BFC.nomeFuncao(x)}">${x}</span>`).join("")} ${j.idade} anos${c ? ` · ${nomeC(c.id)}${c.exterior ? ` (${esc(c.liga)})` : ""}` : " · sem clube"}${j.nac ? ` · ${BFC.mundo.pais(j.nac)}` : ""}${j.real ? "" : ` <span class="suave">· fictício</span>`}</p>
      <p class="ficha-perfil">${BFC.nomeFuncao(BFC.fn(j))} · ${nomePe(j)} ${nomesCar(j)}</p>
      <p>${etiquetasMercado(j)} <span class="pequeno">${situacaoJogador(j)}</span></p></div>
    <div class="ficha-forca"><b>${j.forca}</b><small>Força</small></div></div>`;
}

// Janela do jogador do seu elenco: dados e tudo que dá para fazer com ele. De outro clube, abre a negociação.
ui.ficha = function (id) {
  const st = BFC.st, h = humano(), Ps = BFC.pessoas, T = BFC.treino, j = jogador(id);
  if (!j) return;
  if (j.clube && j.clube !== h.id) return ui.janelaCompra(id);
  const meu = j.clube === h.id, of = meu ? propostasPor(id) : [], titular = (h.titulares || []).includes(id);
  const ind = meu && T.de(h).individual[id], espera = Ps.esperaConversa(st, j), anos = [st.ano + 1, st.ano + 2, st.ano + 3];
  const dado = (rot, v) => `<div><small>${rot}</small>${v}</div>`;
  const naoJoga = !BFC.disponivel(j);
  ui.janela(esc(j.nome), `
    ${topoJogador(j)}
    <div class="ficha-dados">
      ${dado("Forma", barra(j.forma))}${dado("Moral", Math.round(j.moral))}${dado("Disciplina", j.disciplina)}
      ${dado("Jogos e gols", `${j.jogos} / ${j.gols}`)}${dado("Evolução", T.rotuloPotencial(j))}${dado("Valor", BFC.dinheiro(BFC.valorMercado(j)))}
      ${j.contrato ? dado("Salário", `${BFC.dinheiro(j.contrato.salario)}/mês`) + dado("Contrato", `até ${j.contrato.ate}`) + dado("Multa", BFC.dinheiro(j.contrato.multa)) : ""}
    </div>
    ${j.hist?.length ? `<details class="ficha-hist"><summary>Temporadas anteriores (${j.hist.length})</summary><table class="compacta"><tr><th>Ano</th><th>Clube</th><th class="n">Jogos</th><th class="n">Gols</th><th class="n">Força</th></tr>${j.hist.map(([a, c, n, g, f]) => `<tr><td>${a}</td><td>${esc(c)}</td><td class="n">${n}</td><td class="n">${g}</td><td class="n">${f}</td></tr>`).reverse().join("")}</table></details>` : ""}
    ${meu ? `
      ${of.map((p) => `<div class="faixa-proposta"><span>${nomeC(p.clube)} oferece <b>${BFC.dinheiro(p.valor)}</b></span><button class="primario" data-pend="${p.id}">Responder</button></div>`).join("")}
      <div class="ficha-acoes">
        <button class="acao vender" data-acao="vender"><b>Vender</b><small>${j.aVenda ? "está à venda" : "anunciar ou achar comprador"}</small></button>
        <button class="acao" data-acao="trocar" ${naoJoga ? "disabled" : ""}><b>${titular ? "Substituir" : "Escalar"}</b><small>${naoJoga ? "não pode jogar" : titular ? "escolher quem entra" : "escolher quem sai"}</small></button>
        <button class="acao" data-acao="renovar" ${j.preContrato ? "disabled" : ""}><b>Renovar</b><small>${j.preContrato ? "já assinou com outro" : `pede ${BFC.dinheiro(Ps.salarioPedido(st, j, h))}/mês`}</small></button>
        <button class="acao" data-acao="conversar" ${espera ? "disabled" : ""}><b>Conversar</b><small>${espera ? `de novo em ${espera} data(s)` : "moral e disciplina"}</small></button>
        <button class="acao" data-acao="treinar"><b>Treinar</b><small>${ind ? T.INDIVIDUAIS[ind.tipo].toLowerCase() : "treino individual"}</small></button>
        <button class="acao" data-acao="dispensar"><b>Dispensar</b><small>custa ${BFC.dinheiro(Ps.custoRescisao(st, j))}</small></button>
      </div>
      <div id="ficha-painel"></div>` : `<p class="suave">Jogador livre: dispute no leilão do Mercado durante a janela.</p>${Ps.janela(st) && st.pes.leilao.some((l) => l.j === id) ? `<button class="primario" id="lance-ir">Dar lance</button>` : ""}`}
    <p class="suave pequeno">Empresário: ${j.empresario != null ? rotuloEmp(st, j) : "—"}</p>`,
  (d) => {
    if (d.querySelector("#lance-ir")) d.querySelector("#lance-ir").onclick = () => ui.janelaLance(id);
    if (!meu) return;
    const painel = d.querySelector("#ficha-painel");
    const mostrar = (html) => { painel.innerHTML = `<div class="ficha-painel">${html}</div>`; painel.scrollIntoView({ block: "nearest" }); };
    d.querySelectorAll("[data-pend]").forEach((b) => (b.onclick = () => ui.janelaPendencia(b.dataset.pend)));
    const acoes = {
      vender: () => ui.janelaVenda(id),
      trocar: () => { ui.escalarDepois = id; ui.fecharJanela(); ui.irElenco("time"); },
      renovar: () => {
        mostrar(`<p>Por <b>${BFC.dinheiro(Ps.salarioPedido(st, j, h))}</b> por mês, até quando?</p><div class="linha-acoes">${anos.map((a) => `<button data-ate="${a}">Até ${a}</button>`).join("")}</div>`);
        painel.querySelectorAll("[data-ate]").forEach((b) => (b.onclick = () => feito(Ps.renovar(st, id, +b.dataset.ate))));
      },
      conversar: () => {
        mostrar(`<div class="linha-acoes"><button data-c="elogiar">Elogiar <small class="suave">moral +7</small></button><button data-c="cobrar">Cobrar <small class="suave">disciplina +3, moral −4</small></button><button data-c="ouvir">Ouvir <small class="suave">${j.querSair ? "pode desistir de sair" : "moral +4"}</small></button></div>`);
        painel.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => feito(Ps.conversar(st, id, b.dataset.c))));
      },
      treinar: () => {
        const op = T.opcoesIndividuais(j).map(([k, n]) => [k, BFC.FUNCOES[k] ? `${n} <small class="suave">${T.datasPosicao(j, k)} datas</small>` : n]);
        mostrar(`<div class="linha-acoes">${op.map(([k, n]) => `<button data-t="${k}" class="${ind?.tipo === k ? "primario" : ""}">${n}</button>`).join("")}${ind ? `<button data-t="">Voltar ao grupo</button>` : ""}</div>`);
        painel.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => feito(T.definirIndividual(st, id, b.dataset.t))));
      },
      dispensar: () => {
        mostrar(`<p>Dispensar ${esc(j.nome)} por ${BFC.dinheiro(Ps.custoRescisao(st, j))}? Ele vai para o leilão de livres e você não recebe nada. Vender costuma valer mais.</p><button id="sim">Confirmar dispensa</button>`);
        painel.querySelector("#sim").onclick = () => feito(Ps.rescindir(st, id));
      },
    };
    d.querySelectorAll("[data-acao]").forEach((b) => (b.onclick = acoes[b.dataset.acao]));
  });
};

ui.janelaVenda = function (id) {
  const st = BFC.st, Ps = BFC.pessoas, j = jogador(id), janela = Ps.janela(st), of = propostasPor(id);
  ui.janela(`Vender ${esc(j.nome)}`, `
    ${topoJogador(j)}
    <p class="oferta-valor">${BFC.dinheiro(BFC.valorMercado(j))} <small class="suave">valor de mercado</small></p>
    ${of.map((p) => `<div class="faixa-proposta"><span>${nomeC(p.clube)} (${BFC.rotuloDivisao(clube(p.clube))}) oferece <b>${BFC.dinheiro(p.valor)}</b></span><button class="primario" data-pend="${p.id}">Responder</button></div>`).join("")}
    ${janela ? "" : `<p class="erro">A janela está fechada. As propostas chegam quando ela abrir, no início da temporada e em julho.</p>`}
    <div class="ficha-acoes">
      <button class="acao vender" id="procurar" ${janela ? "" : "disabled"}><b>Procurar compradores</b><small>resposta na hora, com algum desconto</small></button>
      <button class="acao" id="anunciar"><b>${j.aVenda ? "Tirar da venda" : "Pôr à venda"}</b><small>${j.aVenda ? "as propostas diminuem" : "propostas ao longo da janela, moral −5"}</small></button>
    </div>
    <p class="linha-acoes"><button class="link" data-ficha="${id}">Voltar ao jogador</button></p>`,
  (d) => {
    d.querySelectorAll("[data-pend]").forEach((b) => (b.onclick = () => ui.janelaPendencia(b.dataset.pend)));
    d.querySelector("#procurar").onclick = () => {
      const n = of.length, msg = Ps.oferecer(st, id);
      if (propostasPor(id).length === n) return feito(msg);
      BFC.salvar(); ui.render(); ui.janelaVenda(id); // mostra as propostas novas na própria janela
    };
    d.querySelector("#anunciar").onclick = () => { Ps.alternarVenda(st, id); feito(j.aVenda ? `${j.nome} está à venda.` : `${j.nome} saiu da lista de venda.`); };
  });
};

ui.janelaCompra = function (id) {
  const st = BFC.st, h = humano(), Ps = BFC.pessoas, j = jogador(id);
  const janela = Ps.janela(st), min = Ps.precoMinimo(st, j);
  const folha = BFC.elencoDe(st, h).reduce((s, x) => s + x.contrato.salario, 0), pedido = Ps.salarioPedido(st, j, h), pesa = j.ext && pedido > folha * 0.15;
  const anos = [st.ano, st.ano + 1, st.ano + 2, st.ano + 3];
  ui.janela(`Contratar ${esc(j.nome)}`, `
    ${topoJogador(j)}
    <table>
      <tr><td>O clube pede</td><td><b>${BFC.dinheiro(min)}</b>${j.aVenda ? ` <span class="sobe">com desconto: está à venda</span>` : ""}</td></tr>
      <tr><td>Valor de mercado</td><td>${BFC.dinheiro(BFC.valorMercado(j))}</td></tr>
      <tr><td>Multa rescisória</td><td>${BFC.dinheiro(j.contrato.multa)}</td></tr>
      <tr><td>Salário pedido</td><td><b>${BFC.dinheiro(Ps.salarioPedido(st, j, h))}</b> por mês</td></tr>
      <tr><td>Empresário</td><td>${rotuloEmp(st, j)}, ${BFC.dinheiro(Ps.comissao(st, j, 1000))} de comissão por R$ 1M</td></tr>
      ${j.ext ? `<tr><td>Sua folha de salários</td><td>${BFC.dinheiro(folha)} → <b class="${pesa ? "cai" : ""}">${BFC.dinheiro(folha + pedido)}</b> por mês</td></tr>` : ""}
    </table>
    ${pesa ? `<p class="erro">Só o salário dele come ${Math.round(100 * pedido / Math.max(1, folha))}% do que você paga hoje ao elenco inteiro.</p>` : ""}
    ${janela ? `<div class="linha-acoes">
        <label>Oferta (R$ K) <input type="number" id="oferta" value="${min}" step="50" style="width:110px"></label>
        <label>Contrato até <select id="ate">${anos.map((a) => `<option ${a === st.ano + 2 ? "selected" : ""}>${a}</option>`).join("")}</select></label>
      </div>
      <div class="linha-acoes"><button class="primario" id="propor">Enviar proposta</button><button id="multa">Pagar a multa</button></div>
      <p id="resposta" class="erro"></p>` : `<p class="erro">A janela está fechada. Abre no início da temporada e em julho.</p>`}`,
  (d) => {
    if (!janela) return;
    const enviar = (multa) => {
      BFC.rng.semear(st.rng);
      const msg = Ps.proporCompra(st, id, +d.querySelector("#oferta").value, +d.querySelector("#ate").value, multa);
      st.rng = BFC.rng.s;
      if (jogador(id).clube === h.id) return feito(msg);
      d.querySelector("#resposta").textContent = msg;
    };
    d.querySelector("#propor").onclick = () => enviar(false);
    d.querySelector("#multa").onclick = () => enviar(true);
  });
};

ui.janelaLance = function (id) {
  const st = BFC.st, Ps = BFC.pessoas, lote = st.pes.leilao.find((l) => l.j === id), j = jogador(id);
  if (!lote) return;
  ui.janela(`Leilão: ${esc(j.nome)}`, `
    <p>${BFC.nomeFuncao(BFC.fn(j))} · ${j.idade} anos · Força <b>${j.forca}</b>${j.exClube ? ` · ex-${nomeC(j.exClube)}` : ""}</p>
    <p>Lance mínimo ${BFC.dinheiro(lote.minimo)} em luvas · salário pedido ${BFC.dinheiro(Ps.salarioPedido(st, j, humano()))} por mês · fecha depois de ${dataBR(st.calendario[lote.fecha]?.data)}.</p>
    <div class="linha-acoes"><label>Seu lance (R$ K) <input type="number" id="lance" value="${lote.lance || lote.minimo}" step="10" style="width:110px"></label>
      <button class="primario" id="dar">${lote.lance ? "Mudar lance" : "Dar lance"}</button></div>
    <p class="suave">Os clubes da IA dão os lances deles no fechamento. O maior leva.</p>
    <p id="resposta" class="erro"></p>`,
  (d) => (d.querySelector("#dar").onclick = () => {
    const msg = Ps.darLance(st, id, +d.querySelector("#lance").value);
    if (lote.lance) return feito(msg);
    d.querySelector("#resposta").textContent = msg;
  }));
};

ui.mercado = function () {
  const st = BFC.st, h = humano(), Ps = BFC.pessoas;
  const janela = Ps.janela(st);
  const folha = BFC.elencoDe(st, h).reduce((s, j) => s + j.contrato.salario, 0);
  const forcaMeu = BFC.forcaClube(st, h), possivel = (j) => h.reputacao + 25 >= clube(j.clube).reputacao;
  const oportunidades = Object.values(st.jogadores)
    .filter((j) => j.clube && j.clube !== h.id && (j.aVenda || j.querSair) && possivel(j) && Ps.precoMinimo(st, j) <= h.caixa && j.forca >= forcaMeu - 8)
    .sort((a, b) => b.forca - a.forca || BFC.valorMercado(a) - BFC.valorMercado(b)).slice(0, 8);
  const meus = BFC.elencoDe(st, h).filter((j) => j.aVenda || propostasPor(j.id).length).sort((a, b) => propostasPor(b.id).length - propostasPor(a.id).length || b.forca - a.forca);
  const fora = ui.buscaFora = ui.buscaFora ?? false;
  const achados = fora ? BFC.mundo.lista(st).slice().sort((a, b) => b.forca - a.forca || a.idade - b.idade) : Object.values(st.jogadores).filter((j) => j.clube && j.clube !== h.id).sort((a, b) => !!b.aVenda - !!a.aVenda || b.forca - a.forca || a.idade - b.idade);
  const precos = new Map(), preco = (j) => { if (!precos.has(j.id)) precos.set(j.id, Ps.precoMinimo(st, j)); return precos.get(j.id); };
  const lotes = st.pes.leilao.map((l) => ({ l, j: jogador(l.j) })).sort((a, b) => b.j.forca - a.j.forca);
  $("#tela").innerHTML = `
    <div class="card">
      ${h.proibidoJanelas > 0 ? `<p class="erro">O STJD proibiu o clube de contratar por mais ${h.proibidoJanelas} janela(s).</p>` : ""}
      <p><b>${janela ? esc(janela) : "Janela fechada"}</b> · caixa ${BFC.dinheiro(h.caixa)} · folha ${BFC.dinheiro(folha)} por mês · ${h.jogadores.length} de 32 jogadores</p>
    </div>
    <div class="grade mercado-topo">
      <div class="card vitrine"><h2>Comprar: à venda agora</h2>
        ${oportunidades.length ? oportunidades.map((j) => `<div class="linha-negocio"><button class="cv-nome" data-ficha="${j.id}">${chipPos(j)}<span><b>${esc(j.nome)}</b><small class="suave">${j.idade} anos · ${nomeC(j.clube)}</small></span><span class="n">${j.forca}</span></button>
            <button class="primario" data-ficha="${j.id}">${janela ? "Comprar" : "Ver"} · ${BFC.dinheiro(Ps.precoMinimo(st, j))}</button></div>`).join("") : `<p class="suave">Ninguém à venda que caiba no caixa e melhore o time agora.</p>`}
      </div>
      <div class="card vitrine"><h2>Vender: seus jogadores</h2>
        ${meus.length ? meus.map((j) => { const p = propostasPor(j.id)[0]; return `<div class="linha-negocio"><button class="cv-nome" data-ficha="${j.id}">${chipPos(j)}<span><b>${esc(j.nome)}</b><small class="suave">${etiquetasMercado(j)}</small></span><span class="n">${j.forca}</span></button>
            ${p ? `<button class="primario" data-pend="${p.id}">Responder</button>` : `<button data-vender="${j.id}">Negociar</button>`}</div>`; }).join("") : `<p class="suave">Você não pôs ninguém à venda.</p>`}
        <div class="linha-acoes"><button id="ir-elenco">Escolher no elenco</button></div>
      </div>
    </div>
    <div class="card" style="margin-top:16px"><h2>Buscar jogadores</h2>
      <div class="segmentado busca-onde">${[[false, h.exterior ? "Sua liga e Brasil" : "No Brasil"], [true, "No exterior"]].map(([k, n]) => `<button data-fora="${k}" class="${k === fora ? "ativo" : ""}" aria-pressed="${k === fora}">${n}</button>`).join("")}</div>
      <div id="tab-busca"></div>
      <p class="suave">${fora ? "Lá fora os salários são bem mais altos, e o jogador pede para ganhar mais do que já ganha. Preços e salários são estimativas do jogo." : "Na ordem padrão, quem está à venda aparece primeiro."} À venda sai com desconto.${janela ? "" : " Fora da janela dá para pesquisar, mas não contratar."}</p>
    </div>
    ${janela ? `<div class="card" style="margin-top:16px"><h3>Leilão de livres</h3><div id="tab-leilao"></div></div>` : ""}`;
  const deJ = (x) => x.j;
  ui.tabela($("#tab-busca"), {
    id: fora ? "busca-fora" : "busca", dados: achados, max: 30, classe: "clicavel", so: { nome: "Só quem o caixa paga", inicio: !fora, teste: (j) => preco(j) <= h.caixa },
    linha: (j) => `data-abre="${j.id}" class="${j.aVenda ? "em-negocio" : ""}"`,
    colunas: [colPos(), ...colsPerfil(), colNome((j) => `${linkJogador(j)} ${etiquetasMercado(j)}${fora ? `<small class="linha-baixo suave">${esc(BFC.mundo.pais(j.nac))}</small>` : ""}<small class="so-celular suave">${j.idade} anos · ${nomeC(j.clube)}</small>`), colNum("idade", "Idade", (j) => j.idade, undefined, "n esconde-celular"), colForca(),
      { k: "clube", nome: "Clube", tipo: "texto", cls: "esconde-celular", valor: (j) => clube(j.clube).nomeCurto, html: (j) => nomeC(j.clube) + (fora ? `<small class="linha-baixo suave">${esc(clube(j.clube).liga)}</small>` : "") },
      ...(fora ? [
        { k: "liga", nome: "Liga", tipo: "lista", oculta: true, valor: (j) => clube(j.clube).liga },
        { k: "nac", nome: "País", tipo: "lista", oculta: true, valor: (j) => BFC.mundo.pais(j.nac) },
        colNum("salario", "Salário", (j) => j.contrato.salario, (j) => BFC.dinheiro(j.contrato.salario), "n esconde-celular", "R$ mil"),
      ] : [{ k: "serie", nome: h.exterior ? "Liga" : "Série", tipo: "lista", cls: "esconde-celular", valor: (j) => clube(j.clube).liga || clube(j.clube).divisao || "Sem série", html: (j) => esc(clube(j.clube).liga || clube(j.clube).divisao || "—") }]),
      colNum("preco", "Pedem", preco, (j) => BFC.dinheiro(preco(j)), "n", "R$ mil"),
      { cls: "n", html: (j) => `<button class="${janela ? "b-comprar" : ""}" data-ficha="${j.id}">${janela ? "Comprar" : "Ver"}</button>` }],
    pronto: ligarLinhas,
  });
  if (janela) ui.tabela($("#tab-leilao"), {
    id: "leilao", dados: lotes, max: 15, vazio: "Nenhum jogador livre agora.",
    colunas: [colPos(deJ), ...colsPerfil(deJ), colNome((x) => esc(x.j.nome), deJ), colNum("idade", "Idade", (x) => x.j.idade), colForca(deJ), colNum("minimo", "Mínimo", (x) => x.l.minimo, (x) => BFC.dinheiro(x.l.minimo), "n", "R$ mil"),
      { cls: "n", html: ({ l }) => `<button data-lance="${l.j}">${l.lance ? `Seu lance: ${BFC.dinheiro(l.lance)}` : "Dar lance"}</button>` }],
    pronto: (c) => c.querySelectorAll("[data-lance]").forEach((b) => (b.onclick = () => ui.janelaLance(b.dataset.lance))),
  });
  document.querySelectorAll("[data-fora]").forEach((b) => (b.onclick = () => { ui.buscaFora = b.dataset.fora === "true"; const y = scrollY; ui.render(); scrollTo(0, y); }));
  $("#ir-elenco").onclick = () => ui.irElenco("time");
  document.querySelectorAll("[data-vender]").forEach((b) => (b.onclick = () => ui.janelaVenda(b.dataset.vender)));
  document.querySelectorAll("[data-pend]").forEach((b) => (b.onclick = () => ui.janelaPendencia(b.dataset.pend)));
};

// ---------- Clube: finanças, diretoria, staff, jurídico, imprensa ----------

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeMes = (chave) => `${MESES[+chave.slice(5, 7) - 1]} de ${chave.slice(0, 4)}`;
const somaV = (o) => Object.values(o || {}).reduce((s, x) => s + x, 0);
const ROTULO_CONTA = {
  ingressos: "Ingressos", bares: "Alimentação", camarotes: "Camarotes", camisas: "Camisas", produtos: "Produtos", digital: "Canal e redes", tour: "Visitas ao estádio", nome: "Nome do estádio", eventos: "Shows no estádio", tv: "TV", socios: "Sócios", patrocinio: "Patrocínio",
  salarios: "Salários", staff: "Staff", estadio: "Manutenção do estádio", base: "Escola de base", emprestimo: "Parcelas do banco",
};

ui.janelaExtrato = function () {
  const st = BFC.st, ex = st.bast.extrato, m = st.bast.mes;
  const linhas = (o, sinal) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `<tr><td>${ROTULO_CONTA[k] || k}</td><td class="n">${BFC.dinheiro(sinal * v)}</td></tr>`).join("");
  const bloco = (e) => `<h3 style="margin-top:12px">${nomeMes(e.mes)}</h3><table class="compacta">
      ${linhas(e.receitas, 1)}${linhas(e.despesas, -1)}
      <tr class="humano"><td>Saldo das contas</td><td class="n">${BFC.dinheiro(e.saldo)}</td></tr>
      <tr><td class="suave">Variação do caixa no mês</td><td class="n suave">${BFC.dinheiro(e.variacao)}</td></tr>
      <tr><td class="suave">Caixa no fechamento</td><td class="n suave">${BFC.dinheiro(e.caixa)}</td></tr></table>`;
  ui.janela("Extrato mensal", `
    ${m ? `<p>Mês em andamento (${nomeMes(m.chave)}): entrou ${BFC.dinheiro(somaV(m.receitas))} em jogos e TV. Salários, sócios, patrocínio e custos entram no fechamento.</p>` : ""}
    ${ex.length ? ex.slice(0, 6).map(bloco).join("") : `<p class="suave">O primeiro mês ainda não fechou.</p>`}
    <p class="suave">A variação do caixa inclui o que não é conta do mês: transferências, multas, obras, influências e processos.</p>`);
};

ui.janelaEstadio = function () {
  const st = BFC.st, h = humano(), ES = BFC.estadio, refP = Math.max(5, porte(REGRAS_EST.precoReferencia, h));
  const precos = [0.6, 0.8, 1, 1.25, 1.5, 2].map((f) => Math.max(1, Math.round(refP * f)));
  const atual = ES.preco(h);
  if (!precos.includes(atual)) precos.push(atual);
  precos.sort((a, b) => a - b);
  const linhaPreco = (p) => { const r = ES.calcular(st, h, null, p); return `<tr class="${p === atual ? "titular" : ""}"><td>R$ ${p}</td><td class="n">${r.publico.toLocaleString("pt-BR")}${r.lotado ? " (lotado)" : ""}</td><td class="n">${BFC.dinheiro(r.ingressos + r.bares + r.camarotes)}</td><td>${p === atual ? "atual" : `<button data-preco="${p}">Usar</button>`}</td></tr>`; };
  const obra = (tipo, texto, meses) => `<div class="opcao"><button data-obra="${tipo}" ${h.est.obra ? "disabled" : ""}>${texto}</button><span class="suave">${BFC.dinheiro(ES.custoObra(h, tipo))} · ${meses} meses</span></div>`;
  ui.janela(esc(h.est.nome), `
    <p>${h.est.capacidade.toLocaleString("pt-BR")} lugares · estrutura ${h.est.estrutura} · manutenção de ${BFC.dinheiro(ES.manutencao(h))} por mês</p>
    <h3>Preço do ingresso</h3>
    <table class="compacta"><tr><th>Ingresso</th><th class="n">Público estimado</th><th class="n">Renda por jogo</th><th></th></tr>${precos.map(linhaPreco).join("")}</table>
    <p class="suave">Estimativa para um jogo comum com a fase atual do time. Jogos grandes, mata-mata e boa fase enchem mais; estadual enche menos. A renda inclui alimentação e camarotes.</p>
    <h3 style="margin-top:12px">Obras</h3>
    ${h.est.obra ? `<p>Obra de ${h.est.obra.tipo === "ampliar" ? "ampliação" : "reforma"} em andamento: faltam ${h.est.obra.meses} mês(es).</p>` : ""}
    ${obra("ampliar", `Ampliar +${REGRAS_EST.lugaresPorAmpliacao.toLocaleString("pt-BR")} lugares`, REGRAS_EST.mesesAmpliacao)}
    ${obra("melhorar", "Reformar: estrutura +10", REGRAS_EST.mesesMelhoria)}
    <p class="suave">Estrutura melhor atrai mais público, aumenta o consumo nos bares e o valor do aluguel para shows, mas encarece a manutenção. Durante a ampliação, 20% das arquibancadas ficam fechadas.</p>
    <p id="resposta" class="erro"></p>`,
  (d) => {
    d.querySelectorAll("[data-preco]").forEach((b) => (b.onclick = () => { ES.definirPreco(st, +b.dataset.preco); BFC.salvar(); ui.janelaEstadio(); }));
    d.querySelectorAll("[data-obra]").forEach((b) => (b.onclick = () => {
      const msg = ES.iniciarObra(st, b.dataset.obra);
      if (h.est.obra) return feito(msg);
      d.querySelector("#resposta").textContent = msg;
    }));
  });
};

ui.janelaEmprestimo = function (aviso) {
  const st = BFC.st, h = humano(), Bk = BFC.banco, a = Bk.analise(st), lista = Bk.lista(h), prazos = Bk.prazos();
  const pct = (x) => `${(x * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`, maior = Math.max(...prazos.map(a.livre));
  ui.janela("Banco", `
    ${typeof aviso === "string" ? `<div class="aviso">${esc(aviso)}</div>` : ""}
    <h3>Análise do banco</h3>
    <div class="resumo-mes"><div><span class="suave">Nota</span><b>${a.nota} · ${a.conceito}</b></div><div><span class="suave">Juros</span><b>${pct(a.juros)} ao ano</b></div><div><span class="suave">Limite total</span><b>${BFC.dinheiro(a.limite)}</b></div><div><span class="suave">Dívida</span><b>${BFC.dinheiro(a.divida)}</b></div></div>
    <div class="fontes">${a.fatores.map((f) => `<span>${f.nome}</span><i><u style="width:${Math.round(100 * f.v)}%"></u></i><b>${Math.round(100 * f.v)}</b>`).join("")}</div>
    <h3 style="margin-top:14px">Novo empréstimo</h3>
    ${maior > 0 ? `
      <div class="segmentado" id="prazos">${prazos.map((n) => `<button data-prazo="${n}" ${a.livre(n) > 0 ? "" : "disabled"}>${n} meses</button>`).join("")}</div>
      <label class="campo-valor">Valor: <b id="e-valor"></b><input type="range" id="e-faixa" min="1" max="100" value="50" aria-label="Valor do empréstimo"></label>
      <p id="e-conta"></p>
      <div class="linha-acoes"><button id="e-pedir" class="primario">Pegar empréstimo</button></div>`
      : `<p>O banco não libera mais crédito agora. Aumente a renda, pague parcelas ou feche os meses no azul para melhorar a análise.</p>`}
    ${lista.length ? `<h3 style="margin-top:14px">Empréstimos em aberto</h3><table class="compacta"><tr><th>Valor</th><th>Parcela</th><th>Faltam</th><th></th></tr>${lista.map((e) => `<tr><td>${BFC.dinheiro(e.valor)}</td><td>${BFC.dinheiro(e.parcela)}</td><td>${e.restantes} de ${e.meses}</td><td class="n"><button data-quitar="${e.id}" ${Bk.quitacao(e) > h.caixa ? "disabled" : ""}>Quitar por ${BFC.dinheiro(Bk.quitacao(e))}</button></td></tr>`).join("")}</table><p class="suave">As parcelas somam ${BFC.dinheiro(a.parcelas)} por mês. Quitar antes tira os juros que faltam.</p>` : ""}`,
  (d) => {
    const refazer = (msg) => { BFC.salvar(); ui.render(); ui.janelaEmprestimo(msg); };
    d.querySelectorAll("[data-quitar]").forEach((b) => (b.onclick = () => refazer(Bk.quitar(st, +b.dataset.quitar))));
    if (!(maior > 0)) return;
    let prazo = prazos.find((n) => a.livre(n) > 0), valor = 0;
    const faixa = d.querySelector("#e-faixa");
    const mostrar = () => {
      const max = a.livre(prazo), passo = max >= 2000 ? 100 : max >= 200 ? 10 : 1;
      valor = +faixa.value >= 100 ? max : Math.max(1, Math.round(max * faixa.value / 100 / passo) * passo);
      const s = Bk.simular(valor, prazo, a.juros);
      d.querySelector("#e-valor").textContent = BFC.dinheiro(valor);
      d.querySelector("#e-conta").innerHTML = `${prazo} parcelas de <b>${BFC.dinheiro(s.parcela)}</b>. Total de ${BFC.dinheiro(s.total)}, com ${BFC.dinheiro(s.total - valor)} de juros. <span class="suave">Máximo neste prazo: ${BFC.dinheiro(max)}.</span>`;
      d.querySelectorAll("[data-prazo]").forEach((b) => { const on = +b.dataset.prazo === prazo; b.classList.toggle("ativo", on); b.setAttribute("aria-pressed", on); });
    };
    faixa.oninput = mostrar;
    d.querySelectorAll("[data-prazo]").forEach((b) => (b.onclick = () => { prazo = +b.dataset.prazo; mostrar(); }));
    d.querySelector("#e-pedir").onclick = () => refazer(Bk.pedir(st, valor, prazo));
    mostrar();
  });
};

ui.janelaStaff = function (papel) {
  const st = BFC.st, Cr = BFC.carreira, atual = humano().staff?.[papel], info = Cr.PAPEIS[papel];
  ui.janela(info.nome, `
    <p class="suave">${info.efeito}</p>
    ${atual ? `<p>Hoje: <b>${esc(atual.nome)}</b>, nível ${atual.nivel}, ${BFC.dinheiro(atual.salario)} por mês. <button id="dispensar">Dispensar</button></p>` : `<p>Vaga aberta.</p>`}
    <table>${st.car.candidatos[papel].map((c, i) => `<tr><td>${esc(c.nome)}<br><span class="suave">nível ${c.nivel} · ${BFC.dinheiro(c.salario)} por mês</span></td><td class="n"><button data-cand="${i}">Contratar</button></td></tr>`).join("")}</table>`,
  (d) => {
    d.querySelectorAll("[data-cand]").forEach((b) => (b.onclick = () => feito(Cr.contratarStaff(st, papel, +b.dataset.cand))));
    if (d.querySelector("#dispensar")) d.querySelector("#dispensar").onclick = () => feito(Cr.dispensarStaff(st, papel));
  });
};

const ABAS_CLUBE = { clube: "Clube", negocios: "Negócios", tecnico: "Você" };

ui.clube = function () {
  const sub = ABAS_CLUBE[ui.clubeAba] ? ui.clubeAba : (ui.clubeAba = "clube");
  ({ tecnico: ui.tecnico, negocios: ui.negocios }[sub] || ui.clubeGeral)();
  $("#tela").insertAdjacentHTML("afterbegin", `<div class="segmentado sub-abas">${Object.entries(ABAS_CLUBE).map(([k, n]) => `<button data-subc="${k}" class="${k === sub ? "ativo" : ""}" aria-pressed="${k === sub}">${n}</button>`).join("")}</div>`);
  document.querySelectorAll("[data-subc]").forEach((b) => (b.onclick = () => ui.irClube(b.dataset.subc)));
};
ui.irClube = (sub) => { ui.clubeAba = sub; ui.irPara("clube"); };

// ---------- Negócios: sócios, camisas, produtos e serviços ----------

ui.janelaNomeEstadio = function () {
  const st = BFC.st, h = humano(), o = BFC.negocios.de(h).oferta;
  if (!o) return;
  ui.janela("Nome do estádio", `
    <p>A <b>${esc(o.marca)}</b> quer dar nome ao ${esc(h.est.nome)}.</p>
    <p>Paga <b>${BFC.dinheiro(o.valor)}</b> por mês durante ${o.meses} meses. Parte da torcida não gosta: cerca de ${Math.round(BFC.negocios.REGRAS.nomePerdaSocios * 100)}% dos sócios saem.</p>
    <div class="linha-acoes"><button class="primario" data-nome="1">Aceitar</button><button data-nome="">Recusar</button></div>`,
  (d) => d.querySelectorAll("[data-nome]").forEach((b) => (b.onclick = () => feito(BFC.negocios.responderNome(st, !!b.dataset.nome)))));
};

ui.negocios = function () {
  const st = BFC.st, h = humano(), N = BFC.negocios, n = N.de(h), p = N.previsao(st), num = (x) => Math.round(x).toLocaleString("pt-BR");
  const cam = N.camisas(st, h), sobra = p.total - p.folha, cobre = Math.round(100 * p.total / Math.max(1, p.folha));
  const fontes = Object.entries(p.rec).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]), maior = fontes[0]?.[1] || 1;
  const escolha = (lista, atual, attr) => `<div class="escolhas">${Object.entries(lista).map(([k, x]) => `<button data-${attr}="${k}" class="${k === atual ? "ativo" : ""}" aria-pressed="${k === atual}"><b>${x.nome}</b><span>${x.efeito}</span></button>`).join("")}</div>`;
  const acao = (id, texto, custo, espera, nota) => `<div class="opcao"><button id="${id}" ${espera > 0 || custo > h.caixa ? "disabled" : ""}>${texto}</button><span class="suave">${espera > 0 ? `disponível em ${espera} mês(es)` : `${BFC.dinheiro(custo)} · ${nota}${custo > h.caixa ? " · falta caixa" : ""}`}</span></div>`;
  const linha = ([k, L]) => {
    const nv = N.nivel(h, k), c = N.custo(st, h, k), hoje = N.renda(st, h, k), mais = c == null ? 0 : N.renda(st, h, k, nv + 1) - hoje;
    return `<div class="negocio"><div class="negocio-topo"><b>${L.nome}</b><span class="pinos" role="img" aria-label="nível ${nv} de 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= nv ? "on" : ""}"></i>`).join("")}</span></div>
      <p class="suave">${L.efeito} Hoje: ${L.niveis[nv]}${hoje >= 0.5 ? `, ${BFC.dinheiro(Math.round(hoje))} por mês` : ""}.</p>
      ${c == null ? `<p class="suave">Nível máximo.</p>` : `<div class="opcao"><button data-linha="${k}" ${c > h.caixa ? "disabled" : ""}>${L.niveis[nv + 1][0].toUpperCase() + L.niveis[nv + 1].slice(1)}</button><span class="suave">${BFC.dinheiro(c)} · <b class="sobe">+${BFC.dinheiro(Math.round(mais))}</b> por mês${c > h.caixa ? " · falta caixa" : ""}</span></div>`}</div>`;
  };
  $("#tela").innerHTML = `${ui.blocoConselhos()}
    <div class="grade grade-negocios">
      <div class="card"><h3>Um mês comum</h3>
        <div class="resumo-mes"><div><span class="suave">Entra</span><b>${BFC.dinheiro(Math.round(p.total))}</b></div><div><span class="suave">Sai</span><b>${BFC.dinheiro(Math.round(p.folha))}</b></div><div><span class="suave">${sobra >= 0 ? "Sobra" : "Falta"}</span><b class="${sobra >= 0 ? "sobe" : "cai"}">${BFC.dinheiro(Math.round(Math.abs(sobra)))}</b></div></div>
        <p class="suave">A renda cobre ${cobre}% dos custos fixos. Estimativa pela média do ano, com a fase atual do time.</p>
        <div class="fontes">${fontes.map(([k, v]) => `<span>${ROTULO_CONTA[k]}</span><i><u style="width:${Math.max(2, 100 * v / maior)}%"></u></i><b>${BFC.dinheiro(Math.round(v))}</b>`).join("")}</div>
      </div>
      <div class="card"><h3>Sócio-torcedor</h3>
        <p><b class="grande">${num(n.socios)}</b> sócios a R$ ${N.mensalidade(h)}: ${BFC.dinheiro(Math.round(N.rendaSocios(h)))} por mês</p>
        <p class="suave">Tendência com a fase e o plano atuais: ${num(N.alvoSocios(st, h))} sócios.</p>
        ${escolha(N.PLANOS, n.plano, "plano")}
        ${acao("b-campanha", "Fazer campanha", N.custoCampanha(h), n.campanha, `+${num(n.socios * N.REGRAS.campanhaGanho)} sócios`)}
      </div>
      <div class="card"><h3>Camisas</h3>
        <p><b class="grande">${num(cam.qtd)}</b> camisas por mês: ${BFC.dinheiro(Math.round(cam.renda))}</p>
        <p class="suave">${cam.idolo ? `Mais vendida: ${esc(cam.idolo.nome)}. ` : ""}Um craque acima do resto do time e a boa fase vendem mais.${n.camisa > 0 ? ` Camisa nova: mais ${n.camisa} mês(es) de procura alta.` : ""}</p>
        ${escolha(N.PRECOS, n.preco, "preco-camisa")}
        ${acao("b-camisa", "Lançar camisa nova", N.custoCamisa(h), n.espera, "vendas sobem por 3 meses")}
      </div>
      <div class="card"><h3>Nome do estádio</h3>
        ${n.nome ? `<p><b>${esc(n.nome.marca)}</b> paga ${BFC.dinheiro(n.nome.valor)} por mês. Faltam ${n.nome.meses} mês(es).</p>` : n.oferta ? `<p>A ${esc(n.oferta.marca)} oferece ${BFC.dinheiro(n.oferta.valor)} por mês.</p><div class="linha-acoes"><button id="b-nome" class="primario">Ver oferta</button></div>` : `<p class="suave">Nenhuma oferta agora. Empresas podem procurar o clube no fim de cada mês.</p>`}
      </div>
    </div>
    <div class="card"><h3>Investir para render mais</h3><div class="negocios">${Object.entries(N.LINHAS).map(linha).join("")}</div></div>`;
  const pronto = (msg) => { ui.aviso = msg; BFC.salvar(); ui.render(); };
  const liga = (sel, f) => document.querySelectorAll(sel).forEach((b) => (b.onclick = () => pronto(f(b))));
  liga("[data-linha]", (b) => N.investir(st, b.dataset.linha));
  liga("[data-plano]", (b) => N.definirPlano(st, b.dataset.plano));
  liga("[data-preco-camisa]", (b) => N.definirPreco(st, b.dataset.precoCamisa));
  liga("#b-campanha", () => N.campanha(st));
  liga("#b-camisa", () => N.lancarCamisa(st));
  if ($("#b-nome")) $("#b-nome").onclick = ui.janelaNomeEstadio;
  ui.ligarConselhos();
};

// ---------- Você: renda, bens e carreira do técnico ----------

ui.tecnico = function () {
  const st = BFC.st, K = BFC.tecnico, v = K.de(st), bolso = st.tecnico.bolso, pres = K.prestigio(st), sal = K.salario(st);
  const gastoMes = v.equipe.reduce((s, e) => s + K.custoEquipe(st, e), 0) + v.bens.reduce((s, b) => s + K.BENS[b].mes, 0);
  const falta = (c) => (c > bolso ? "disabled" : "");
  $("#tela").innerHTML = `
    <section class="card carteira">
      <div><small>Seu dinheiro</small><b class="carteira-valor">${BFC.dinheiro(bolso)}</b><span class="suave">ganhou ${BFC.dinheiro(v.ganho)} na carreira</span></div>
      <div><small>Todo mês</small><p>Salário <b class="sobe">+${BFC.dinheiro(sal)}</b></p>${v.publicidade ? `<p>${esc(v.publicidade.marca)} <b class="sobe">+${BFC.dinheiro(v.publicidade.valor)}</b> <span class="suave">por ${v.publicidade.meses} mês(es)</span></p>` : ""}${gastoMes ? `<p>Equipe e bens <b class="cai">−${BFC.dinheiro(gastoMes)}</b></p>` : ""}</div>
      <div><small>Prêmios</small><p>Vitória <b>${BFC.dinheiro(sal * K.REGRAS.vitoria)}</b></p><p>Objetivo cumprido <b>${BFC.dinheiro(sal * K.REGRAS.metaCumprida)}</b></p><p>Título nacional <b>${BFC.dinheiro(sal * K.REGRAS.tituloNacional)}</b></p></div>
      <div><small>Estilo de vida</small><p><b>${K.estilo(pres)}</b> <span class="suave">prestígio ${pres}</span></p><p>Reputação ${nivel(st.tecnico.reputacao)}</p></div>
    </section>
    ${v.ofertas.map((o) => `<div class="faixa-proposta"><span>A <b>${esc(o.marca)}</b> quer você na publicidade: <b>${BFC.dinheiro(o.valor)}</b> por mês, por ${o.meses} meses</span><button class="primario" data-pub="${o.id}">Ver</button></div>`).join("")}
    <h2 class="sub-titulo">Melhorar o desempenho</h2>
    <div class="grade">
      <div class="card"><h3>Agora, com o elenco</h3>${Object.entries(K.ACOES).map(([k, a]) => { const c = K.custoAcao(st, k), e = K.esperaAcao(st, k), ativo = k === "premio" && v.premio; return `<div class="loja"><span><b>${a.nome}</b><small>${a.desc}</small></span><button data-agir="${k}" ${e || st.fimPendente ? "disabled" : falta(c)}>${ativo ? "valendo" : e ? `em ${e} data(s)` : BFC.dinheiro(c)}</button></div>`; }).join("")}</div>
      <div class="card"><h3>Cursos</h3>${v.cursando ? `<p class="suave">Cursando ${K.CURSOS[v.cursando.id].nome}: ${v.cursando.meses === 1 ? "falta 1 mês" : `faltam ${v.cursando.meses} meses`}.</p>` : `<p class="suave">O que você aprende vai junto para qualquer clube.</p>`}${Object.entries(K.CURSOS).map(([k, c]) => { const n = K.nivelCurso(st, k), custo = K.custoCurso(st, k); return `<div class="loja"><span><b>${c.nome}</b> <span class="pontos" aria-label="nível ${n} de 3">${"●".repeat(n)}<i>${"●".repeat(3 - n)}</i></span><small>${c.efeito}</small></span>${custo == null ? `<span class="suave">máximo</span>` : `<button data-curso="${k}" ${v.cursando ? "disabled" : falta(custo)}>${BFC.dinheiro(custo)}</button>`}</div>`; }).join("")}</div>
      <div class="card"><h3>Sua equipe pessoal</h3><p class="suave">Você paga por mês, e ela acompanha você.</p>${Object.entries(K.EQUIPE).map(([k, e]) => { const c = K.custoEquipe(st, k), t = v.equipe.includes(k); return `<div class="loja"><span><b>${e.nome}</b><small>${e.efeito}</small></span><button data-equipe="${k}" class="${t ? "ativo" : ""}" ${t ? "" : falta(c)}>${t ? "Dispensar" : `${BFC.dinheiro(c)}/mês`}</button></div>`; }).join("")}</div>
    </div>
    <h2 class="sub-titulo">Aproveitar</h2>
    <div class="bens">${Object.entries(K.BENS).map(([k, b]) => { const t = v.bens.includes(k); return `<div class="bem ${t ? "meu-bem" : ""}">${ICONE_BEM[k]}<b>${b.nome}</b><small class="suave">prestígio +${b.prestigio}${b.mes ? ` · ${BFC.dinheiro(b.mes)}/mês` : ""}</small><button data-bem="${k}" ${t ? "" : falta(b.custo)}>${t ? `Vender por ${BFC.dinheiro(b.custo * K.REGRAS.revenda)}` : BFC.dinheiro(b.custo)}</button></div>`; }).join("")}</div>
    <p class="suave pequeno">Prestígio atrai publicidade melhor e mais propostas de outros clubes.</p>
    <h2 class="sub-titulo">Investir</h2>
    <div class="grade">
      ${Object.entries(K.APLICACOES).map(([k, a]) => { const x = v.aplic[k]; return `<div class="card"><h3>${a.nome}</h3><p class="suave">${a.desc}</p>
        ${x ? `<p>Saldo <b>${BFC.dinheiro(x.saldo)}</b> <span class="${x.saldo >= x.posto ? "sobe" : "cai"}">${x.saldo >= x.posto ? "+" : "−"}${BFC.dinheiro(Math.abs(x.saldo - x.posto))}</span>${x.ultimo != null ? ` <span class="suave">· último mês ${x.ultimo < 0 ? "−" : "+"}${BFC.dinheiro(Math.abs(x.ultimo))}</span>` : ""}</p>` : ""}
        <div class="linha-acoes">${[0.25, 0.5, 1].map((f) => `<button data-aplicar="${k}" data-f="${f}" ${bolso * f >= 1 ? "" : "disabled"}>${f === 1 ? "Aplicar tudo" : `${f * 100}%`}</button>`).join("")}${x ? `<button data-resgatar="${k}">Resgatar</button>` : ""}</div></div>`; }).join("")}
      <div class="card"><h3>Últimos movimentos</h3>${v.extrato.length ? `<table class="compacta">${v.extrato.slice(0, 8).map((m) => `<tr><td>${esc(m.texto)}</td><td class="n"><b class="${m.valor < 0 ? "cai" : "sobe"}">${m.valor < 0 ? "−" : "+"}${BFC.dinheiro(Math.abs(m.valor))}</b></td></tr>`).join("")}</table>` : `<p class="suave">O primeiro dinheiro entra na próxima vitória ou no fim do mês.</p>`}</div>
    </div>`;
  const liga = (attr, fn) => document.querySelectorAll(`[data-${attr}]`).forEach((b) => (b.onclick = () => fn(b.dataset[attr], b)));
  liga("agir", (k) => feito(K.agir(st, k)));
  liga("curso", (k) => feito(K.cursar(st, k)));
  liga("equipe", (k) => feito(K.alternarEquipe(st, k)));
  liga("bem", (k) => feito(v.bens.includes(k) ? K.venderBem(st, k) : K.comprarBem(st, k)));
  liga("aplicar", (k, b) => feito(K.aplicar(st, k, Math.floor(bolso * +b.dataset.f))));
  liga("resgatar", (k) => feito(K.resgatar(st, k)));
  liga("pub", (k) => ui.janelaPublicidade(k));
};

const icone = (d) => `<svg viewBox="0 0 48 32" aria-hidden="true">${d}</svg>`;
const ICONE_BEM = {
  relogio: icone('<path d="M19 2h10l1 6H18zM18 24h12l-1 6H19z"/><circle cx="24" cy="16" r="9"/><path d="M24 11v5l4 2"/>'),
  carro: icone('<path d="M3 22v-5l9-2 7-7h12l7 7 7 2v5z"/><circle cx="13" cy="23" r="4"/><circle cx="36" cy="23" r="4"/><path d="M17 15h18"/>'),
  apartamento: icone('<path d="M12 30V4h14v26M26 30V12h10v18M8 30h32"/><path d="M16 9h2M21 9h2M16 15h2M21 15h2M16 21h2M21 21h2M30 17h2M30 23h2"/>'),
  praia: icone('<path d="M10 28V16l10-8 10 8v12zM17 28v-7h6v7M38 28c-1-8 0-12 1-16M39 12c-4-3-7-2-8 1M39 12c1-5 5-6 7-3M4 28h42"/>'),
  barco: icone('<path d="M3 20h42l-7 8H9zM12 20l4-8h13l6 8M20 16h7"/><path d="M29 12V4"/>'),
  mansao: icone('<path d="M4 28V15h10v13M34 28V15h10v13M14 28V11l10-7 10 7v17zM21 28v-8h6v8M8 20h2M38 20h2M2 28h44"/>'),
};

ui.janelaPublicidade = function (id) {
  const st = BFC.st, K = BFC.tecnico, o = K.de(st).ofertas.find((x) => x.id === id);
  if (!o) return;
  ui.janela(`Publicidade: ${esc(o.marca)}`, `<p class="oferta-valor">${BFC.dinheiro(o.valor)} <small class="suave">por mês</small></p>
    <p>Contrato de ${o.meses} meses, total de ${BFC.dinheiro(o.valor * o.meses)}. O dinheiro é seu, não do clube.</p>
    <div class="linha-acoes"><button class="primario" data-r="1">Aceitar</button><button data-r="">Recusar</button></div>`,
  (d) => d.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => feito(K.responderPublicidade(st, id, !!b.dataset.r)))));
};

// ---------- Álbum dos estádios ----------
// Junta fotos reais (data/brasil/fotos-estadios.js, se houver) e imagens do estádio do jogo em cada marco.

// Fotos que o jogador tirou do álbum: ficam fora do save, valem para todos os jogos neste navegador
const CHAVE_OCULTAS = "bastidores-fc-fotos-ocultas";
const fotosOcultas = () => { try { return JSON.parse(localStorage.getItem(CHAVE_OCULTAS)) || []; } catch { return []; } };
const guardarOcultas = (l) => { try { localStorage.setItem(CHAVE_OCULTAS, JSON.stringify(l)); } catch {} };

ui.janelaAlbum = function (id = BFC.st.humano) {
  const st = BFC.st, c = clube(id), ocultas = fotosOcultas(), todas = window.FOTOS_ESTADIOS?.[c.id] || [];
  const reais = todas.filter((f) => !ocultas.includes(f.arquivo)), fora = todas.length - reais.length;
  const marcos = (c.est.album || []).slice().reverse();
  const fotos = marcos, vista = (ui.vistaAlbum = ui.vistaAlbum || { dia: true, dentro: false });
  // Quem tem fotos reais aparece sempre; os demais, só os da sua divisão
  const comFotos = (x) => !!window.FOTOS_ESTADIOS?.[x.id]?.length;
  const lista = Object.values(st.clubes).filter((x) => comFotos(x) || (x.divisao === humano().divisao && x.codigo === humano().codigo) || x.id === id).sort((a, b) => a.nomeCurto.localeCompare(b.nomeCurto));
  const grupo = (rot, l) => l.length ? `<optgroup label="${rot}">${l.map((x) => `<option value="${x.id}" ${x.id === id ? "selected" : ""}>${esc(x.nomeCurto)}</option>`).join("")}</optgroup>` : "";
  ui.janela(`Álbum: ${esc(c.est.nome)}`, `
    <div class="linha-acoes"><label>Estádio de <select id="alb-clube">${grupo("Com fotos reais", lista.filter(comFotos))}${grupo("Só imagens do jogo", lista.filter((x) => !comFotos(x)))}</select></label><span class="suave">${c.est.capacidade.toLocaleString("pt-BR")} lugares · ${esc(ondeFica(c))}</span></div>
    <div class="cena cena-album" id="cena-album"><div class="cena-botoes"><button data-dia="1">Dia</button><button data-dia="">Noite</button><span></span><button data-dentro="">Por fora</button><button data-dentro="1">Da arquibancada</button></div></div>
    <p class="suave pequeno">Arraste para girar.</p>
    ${reais.length ? `<h3>História em fotos</h3><div class="album">${reais.map((f) => `<figure><img src="${esc(f.arquivo)}" alt="${esc(c.est.nome)} em ${esc(f.ano)}" loading="lazy"><button class="tirar-foto" data-tirar="${esc(f.arquivo)}">Tirar</button><figcaption><b>${esc(f.ano)}</b> ${esc(f.legenda || "")}<small class="suave">${esc(f.autor)} · ${esc(f.licenca)}</small></figcaption></figure>`).join("")}</div>` : ""}
    ${fora ? `<p><button class="link" id="alb-voltar">Mostrar de novo ${fora === 1 ? "a foto tirada" : `as ${fora} fotos tiradas`}</button></p>` : ""}
    ${fotos.length ? "<h3>No seu jogo</h3>" : ""}
    <div class="album">${fotos.map((f, i) => `<figure><div class="foto-jogo" data-foto="${i}"></div><figcaption><b>${dataBR(f.data)}</b> ${esc(f.texto)}<small class="suave">${f.capacidade.toLocaleString("pt-BR")} lugares${f.publico ? ` · público de ${f.publico.toLocaleString("pt-BR")}` : ""}</small></figcaption></figure>`).join("")}</div>
    <p class="suave pequeno">O álbum do seu clube ganha uma foto a cada obra pronta e a cada recorde de público.</p>`,
  (d) => {
    d.className = "larga";
    d.querySelector("#alb-clube").onchange = (e) => ui.janelaAlbum(e.target.value);
    d.querySelectorAll("[data-tirar]").forEach((b) => (b.onclick = () => { guardarOcultas([...fotosOcultas(), b.dataset.tirar]); ui.janelaAlbum(id); }));
    if (fora) d.querySelector("#alb-voltar").onclick = () => { guardarOcultas(fotosOcultas().filter((a) => !todas.some((f) => f.arquivo === a))); ui.janelaAlbum(id); };
    const C3 = BFC.cena3d, palco = d.querySelector("#cena-album");
    const marcar = () => palco.querySelectorAll("button").forEach((b) => { const on = "dia" in b.dataset ? !!b.dataset.dia === vista.dia : !!b.dataset.dentro === vista.dentro; b.classList.toggle("ativo", on); b.setAttribute("aria-pressed", on); });
    marcar();
    palco.querySelectorAll("[data-dia]").forEach((b) => (b.onclick = () => { vista.dia = !!b.dataset.dia; C3.luz?.(vista.dia); marcar(); }));
    palco.querySelectorAll("[data-dentro]").forEach((b) => (b.onclick = () => { vista.dentro = !!b.dataset.dentro; C3.dentro?.(vista.dentro); marcar(); }));
    d.addEventListener("close", () => C3.retomar?.(), { once: true });
    // As fotos do álbum usam a mesma tela 3D: uma por vez e, no fim, o estádio para girar
    let i = 0;
    const proxima = () => {
      if (!d.open || !palco.isConnected) return;
      const alvo = d.querySelector(`[data-foto="${i}"]`);
      if (!alvo || !fotos[i]) return C3.montar(palco, { casa: c, publico: c.est.ultimoPublico ?? c.est.capacidade * 0.6, dia: vista.dia, dentro: vista.dentro, alvo: -6 });
      const url = C3.foto?.({ casa: { ...c, est: { ...c.est, capacidade: fotos[i].capacidade } }, publico: fotos[i].publico ?? fotos[i].capacidade * 0.6, angulo: 0.65 + i * 1.1 });
      if (url) alvo.innerHTML = `<img src="${url}" alt="${esc(c.est.nome)}, ${esc(fotos[i].texto)}">`;
      i++;
      setTimeout(proxima, 30);
    };
    setTimeout(proxima, 60);
  });
};

ui.clubeGeral = function () {
  const st = BFC.st, h = humano(), Cr = BFC.carreira, Bs = BFC.bastidores;
  const p = h.patrocinio;
  const ops = Cr.oportunidades(st);
  const andamento = (st.car.processos || []).filter((x) => !x.resolvido);
  const invs = st.bast.investigacoes;
  const conhecidos = Object.values(st.arbitros).filter((a) => a.conhecido || a.banido);
  const mesAgora = st.bast.mes, folhaMes = BFC.elencoDe(st, h).reduce((s, j) => s + j.contrato.salario, 0) + Cr.custoStaff(h);
  $("#tela").innerHTML = `
    <section class="heroi heroi-clube"><div class="cena" id="cena-clube"></div><div class="heroi-texto heroi-nome">${BFC.escudo(h, 64)}<div><h1>${esc(h.nomeCurto)}</h1><p>${esc(h.est.nome)} · ${h.est.capacidade.toLocaleString("pt-BR")} lugares · ${esc(ondeFica(h))}</p></div></div></section>
    <div class="grade">
      <div class="card"><h3>Finanças</h3><table>
        <tr><td>Caixa</td><td><b>${BFC.dinheiro(h.caixa)}</b></td></tr>
        <tr><td>Patrocínio</td><td>${p ? `${esc(p.casa)} <span class="suave">(${p.tipo}, falta receber ${BFC.dinheiro(p.valor)})</span>` : st.bast.ofertas.length ? `<button id="b-patrocinio">Escolher patrocínio</button>` : `<span class="suave">nenhum nesta temporada</span>`}</td></tr>
        <tr><td>Empréstimos</td><td>${BFC.banco.lista(h).length ? `${BFC.banco.lista(h).length} em aberto, ${BFC.dinheiro(BFC.banco.parcelas(h))} por mês ` : ""}<button id="b-emprestimo">Ir ao banco</button></td></tr>
        ${h.proibidoJanelas > 0 ? `<tr><td colspan="2" class="erro">Proibido de contratar por mais ${h.proibidoJanelas} janela(s).</td></tr>` : ""}
        <tr><td>Mês em andamento</td><td>${mesAgora ? `entrou ${BFC.dinheiro(somaV(mesAgora.receitas))} até agora` : "—"} <span class="suave">· contas fecham no fim do mês</span></td></tr>
        <tr><td>Folha mensal</td><td>${BFC.dinheiro(folhaMes)} <span class="suave">jogadores e staff</span></td></tr>
        ${st.bast.extrato[0] ? `<tr><td>Último mês</td><td>${nomeMes(st.bast.extrato[0].mes)}: saldo <b>${BFC.dinheiro(st.bast.extrato[0].saldo)}</b></td></tr>` : ""}
      </table><div class="linha-acoes"><button id="b-extrato">Extrato mensal</button><button id="b-negocios" class="primario">Aumentar a renda</button></div></div>
      <div class="card"><h3>Estádio</h3><table>
        <tr><td>${esc(h.est.nome)}</td><td>${h.est.capacidade.toLocaleString("pt-BR")} lugares · estrutura ${h.est.estrutura}</td></tr>
        <tr><td>Ingresso médio</td><td>R$ ${BFC.estadio.preco(h)}</td></tr>
        <tr><td>Último público</td><td>${h.est.ultimoPublico != null ? `${h.est.ultimoPublico.toLocaleString("pt-BR")} (${Math.round(100 * h.est.ultimoPublico / h.est.capacidade)}% de ocupação)` : "—"}</td></tr>
        ${h.est.obra ? `<tr><td colspan="2">Obra de ${h.est.obra.tipo === "ampliar" ? "ampliação" : "reforma"}: faltam ${h.est.obra.meses} mês(es)</td></tr>` : ""}
      </table><div class="linha-acoes"><button id="b-estadio">Gerenciar estádio</button><button id="b-album">Álbum de fotos</button></div></div>
      <div class="card"><h3>Você e a diretoria</h3><table>
        <tr><td>Reputação</td><td>${nivel(st.tecnico.reputacao)}</td></tr>
        <tr><td>Seu dinheiro</td><td><b>${BFC.dinheiro(st.tecnico.bolso)}</b> <button class="link" id="b-voce">usar</button></td></tr>
        <tr><td>Diretoria</td><td>${nivel(st.car.confianca)} ${Cr.rotuloConfianca(st.car.confianca)}</td></tr>
        <tr><td>Imprensa</td><td>${Bs.climaImprensa(h.suspeita)}</td></tr>
        <tr><td>Bastidores</td><td>${ui.resumoDiretriz()} <button class="link" onclick="BFC.ui.janelaDiretriz()">mudar</button></td></tr>
        ${st.car.sabotagem ? `<tr><td colspan="2" class="erro">Você sai para o ${nomeC(st.car.sabotagem.clube)} depois do próximo jogo, que o time vai entregar.</td></tr>` : ""}
      </table></div>
      <div class="card"><h3>Staff</h3><table>
        ${Object.entries(Cr.PAPEIS).map(([k, papel]) => { const s = h.staff?.[k]; return `<tr><td>${papel.nome}</td><td>${s ? `${esc(s.nome)} <span class="suave">nível ${s.nivel}</span>` : `<span class="suave">vago</span>`}</td><td class="n"><button data-staff="${k}">${s ? "Trocar" : "Contratar"}</button></td></tr>`; }).join("")}
      </table></div>
      <div class="card"><h3>Jurídico</h3>
        <table>${ui.linhaSTJD()}</table>
        ${ops.length ? ops.map((o, i) => `<div class="entrada"><span class="texto">${esc(o.texto)}</span><button data-op="${i}">Ver</button></div>`).join("") : `<p class="suave">Nada para contestar agora. Erros de arbitragem contra você, punições do STJD e investigações abertas aparecem aqui.</p>`}
        ${andamento.length ? `<p class="suave">${andamento.length} processo(s) aguardando julgamento.</p>` : ""}
        ${invs.length ? `<p><b>Investigações no país:</b> ${invs.map((i) => nomeC(i.clube)).join(", ")}</p>` : ""}
      </div>
      <div class="card"><h3>Boatos</h3>
        ${st.car.boatos.slice(0, 6).map((b) => `<div class="entrada"><span class="texto"><span class="suave">${esc(b.fonte)} ${Math.round(b.cred * 100)}% ·</span> ${esc(b.texto)}</span>${b.acao && !b.resolvido ? `<button data-boato="${b.id}">Agir</button>` : ""}</div>`).join("") || `<p class="suave">Nenhum boato por enquanto.</p>`}
      </div>
      <div class="card"><h3>Árbitros conhecidos</h3>
        ${conhecidos.length ? `<table class="compacta">${conhecidos.map((a) => `<tr><td>${esc(a.nome)}</td><td>${a.banido ? `<span class="erro">afastado</span>` : `integridade ${a.integridade}`}</td></tr>`).join("")}</table>` : `<p class="suave">Você descobre a integridade de um árbitro ao tentar agradá-lo ou suborná-lo.</p>`}
      </div>
    </div>`;
  if ($("#b-patrocinio")) $("#b-patrocinio").onclick = ui.janelaPatrocinio;
  $("#b-emprestimo").onclick = () => ui.janelaEmprestimo();
  BFC.cena3d.montar($("#cena-clube"), { alvo: -10, casa: h, publico: h.est.ultimoPublico ?? BFC.estadio.calcular(st, h, null).publico });
  $("#b-extrato").onclick = ui.janelaExtrato;
  $("#b-negocios").onclick = () => ui.irClube("negocios");
  $("#b-estadio").onclick = ui.janelaEstadio;
  $("#b-album").onclick = () => ui.janelaAlbum();
  $("#b-voce").onclick = () => ui.irClube("tecnico");
  document.querySelectorAll("[data-staff]").forEach((b) => (b.onclick = () => ui.janelaStaff(b.dataset.staff)));
  document.querySelectorAll("[data-op]").forEach((b) => (b.onclick = () => { const o = ops[+b.dataset.op]; ui.janelaProcesso(o.tipo, o.alvo); }));
  document.querySelectorAll("[data-boato]").forEach((b) => (b.onclick = () => ui.janelaBoato(b.dataset.boato)));
};

// ---------- Tabelas ----------

ui.verComp = function (id) {
  ui.compVista = id;
  ui.rodadaVista = null;
  ui.tabelaModo = "comp";
  ui.irPara("tabelas");
};

function zona(comp, pos, n, id, vagas) {
  if (comp.fora) return BFC.fora.zona(comp.fora, pos, n);
  if (comp.tipo === "estadual") return pos <= comp.mata.diretos ? "sobe" : pos <= comp.mata.classificam ? "meio" : "";
  if (comp.div === "D") return pos <= FORMATOS.serieD.classificam ? "sobe" : "";
  if (comp.div === "A") return vagas.lib.includes(id) ? "sobe" : vagas.sul.includes(id) ? "meio" : pos > n - 4 ? "cai" : "";
  if (comp.div === "B") return pos <= 2 ? "sobe" : pos <= 6 ? "meio" : pos > n - 4 ? "cai" : "";
  if (comp.div === "C") return pos <= 4 ? "sobe" : pos > n - 4 ? "cai" : "";
  return "";
}

ui.tabelas = function () {
  ui.tabelasMiolo();
  const modo = ["cont", "ext", "copa"].includes(ui.tabelaModo) ? ui.tabelaModo : "comp";
  $("#tela").insertAdjacentHTML("afterbegin", `<div><div class="segmentado sub-abas">${[["comp", humano().exterior ? "Ligas" : "Brasil"], ["cont", "América e Mundial"], ["ext", "Exterior"], ["copa", "Copa do Mundo"]].map(([k, t]) => `<button id="t-${k}" class="${k === modo ? "ativo" : ""}" aria-pressed="${k === modo}">${t}</button>`).join("")}</div></div>`);
  $("#t-comp").onclick = () => { ui.tabelaModo = "comp"; ui.render(); };
  $("#t-cont").onclick = () => ui.verContinental();
  $("#t-ext").onclick = () => ui.verExterior();
  $("#t-copa").onclick = () => ui.verCopa();
};

ui.tabelasMiolo = function () {
  const st = BFC.st, h = st.humano;
  if (ui.tabelaModo === "cont") return ui.continentais();
  if (ui.tabelaModo === "ext") return ui.exterior();
  if (ui.tabelaModo === "copa") return ui.copaDoMundo();
  if (ui.tabelaModo === "cal") {
    $("#tela").innerHTML = `<div class="card">
      <div class="linha-acoes"><button id="modo">Ver tabelas</button><b>Seus jogos em ${st.ano}</b></div>
      <div class="tabela-rolagem"><table class="compacta">
        ${jogosDoHumano().map((g) => `<tr><td>${dataBR(st.calendario[g.data].data)}</td><td class="esconde-celular">${esc(st.comps[g.comp].nome)}</td><td>${nomeC(g.casa)} ${placar(g)} ${nomeC(g.fora)}</td>
          <td>${g.gc !== null ? `<span class="res ${resultadoHumano(g)}">${resultadoHumano(g)}</span>` : ""}</td></tr>`).join("")}
      </table></div><p class="suave">Jogos de mata-mata aparecem quando o confronto é definido.</p></div>`;
    $("#modo").onclick = () => { ui.tabelaModo = "comp"; ui.render(); };
    return;
  }
  const todas = Object.values(st.comps);
  const minhas = todas.filter((c) => c.participantes.includes(h) || (c.tipo === "copa" && !c.fora && !humano().exterior));
  if (ui.compDe !== h) { ui.compDe = h; if (!minhas.some((c) => c.id === ui.compVista)) ui.compVista = null; } // trocou de clube: abre na liga nova
  if (!ui.compVista || !st.comps[ui.compVista]) ui.compVista = minhas[0]?.id || todas[0].id;
  const comp = st.comps[ui.compVista];
  const grupo = (titulo, lista) => `<optgroup label="${titulo}">${lista.map((c) => `<option value="${c.id}" ${c.id === comp.id ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}</optgroup>`;
  const estaduais = todas.filter((c) => c.tipo === "estadual").sort((a, b) => a.uf.localeCompare(b.uf));
  let tabela = "";
  const vagas = comp.div === "A" ? BFC.continentais.vagas(st) : null;
  const tabelaDe = (cl, titulo = "") => `<div>${titulo ? `<h3 style="margin-top:12px">${titulo}</h3>` : ""}<div class="tabela-rolagem"><table class="compacta">
      <tr><th class="n">#</th><th>Clube</th><th class="n">P</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th><th class="n">SG</th></tr>
      ${cl.map((id, i) => { const l = comp.tabela[id]; return `<tr class="${zona(comp, i + 1, cl.length, id, vagas)} ${id === h ? "humano" : ""}">
        <td class="n">${i + 1}</td><td>${BFC.escudo(clube(id), 18)} ${nomeC(id)} <span class="suave pequeno">${clube(id).uf}</span></td><td class="n"><b>${BFC.pontos(l)}</b>${l.pp ? ` <span class="erro" title="pontos perdidos no STJD">−${l.pp}</span>` : ""}</td><td class="n">${l.j}</td><td class="n">${l.v}</td><td class="n">${l.e}</td><td class="n">${l.d}</td><td class="n">${l.gp - l.gc}</td></tr>`; }).join("")}
    </table></div></div>`;
  if (comp.tipo !== "copa") {
    const cl = BFC.classificacao(st, comp);
    if (comp.div === "D") {
      // Grupo do seu clube primeiro, depois os outros
      const ordem = comp.grupos.map((g, i) => i).sort((a, b) => comp.grupos[b].includes(h) - comp.grupos[a].includes(h));
      tabela = `<div class="grupos-d">${ordem.map((i) => tabelaDe(cl.filter((x) => comp.grupos[i].includes(x)), `Grupo ${i + 1}`)).join("")}</div>`;
    } else tabela = tabelaDe(cl);
    if (comp.tipo === "estadual") {
      const m = comp.mata, f = comp.formato;
      const prim = f.primeira === "returno" ? "turno e returno" : f.primeira === "cruzado" ? `${f.grupos} grupos que enfrentam os clubes dos outros grupos` : "turno único";
      tabela = `<p class="suave pequeno">Primeira fase em ${prim}. ${m.diretos ? `Os ${m.diretos} primeiros vão direto à ${comp.fases[1].nome.toLowerCase()}; do ${m.diretos + 1}º ao ${m.classificam}º jogam a ${comp.fases[0].nome.toLowerCase()}.` : `Os ${m.classificam} primeiros vão ao mata-mata.`} ${comp.fases.map((x) => `${x.nome} em ${x.pernas === 2 ? "ida e volta" : "jogo único"}`).join(", ")}.</p>` + tabela;
    }
  }
  const fases = comp.fases.filter((f) => f.confrontos).map((f) => `<h3 style="margin-top:14px">${esc(f.nome)}</h3><div class="lista-jogos">
    ${f.confrontos.map((c) => c.jogos.map((id) => linhaJogo(st.jogos[id])).join("") + (c.vencedor ? `<p class="suave" style="margin:2px 0 8px">Classificado: <b>${nomeC(c.vencedor)}</b></p>` : "")).join("")}</div>`).join("");
  let rodadas = "";
  if (comp.tipo !== "copa") {
    const jogos = Object.values(st.jogos).filter((g) => g.comp === comp.id && g.liga);
    const nomes = [...new Set(jogos.map((g) => g.rotulo))];
    const jogadas = nomes.filter((n) => jogos.some((g) => g.rotulo === n && g.gc !== null));
    const vista = ui.rodadaVista && nomes.includes(ui.rodadaVista) ? ui.rodadaVista : (jogadas[jogadas.length - 1] || nomes[0]);
    rodadas = `<h3 style="margin-top:14px">Rodadas</h3>
      <select id="rodada">${nomes.map((n) => `<option ${n === vista ? "selected" : ""}>${n}</option>`).join("")}</select>
      <div class="lista-jogos" style="margin-top:8px">${jogos.filter((g) => g.rotulo === vista).map((g) => linhaJogo(g)).join("")}</div>`;
  }
  $("#tela").innerHTML = `
    <div class="card">
      <div class="linha-acoes"><select id="comp">
        ${grupo("Suas competições", minhas)}
        ${grupo("Nacionais", todas.filter((c) => c.tipo !== "estadual" && !minhas.includes(c)).sort((a, b) => (a.nivel || 9) - (b.nivel || 9)))}
        ${grupo("Estaduais", estaduais.filter((c) => !minhas.includes(c)))}
      </select>
      <button id="modo">Seus jogos</button>
      ${comp.campeao ? `<span>Campeão: <b>${nomeC(comp.campeao)}</b></span>` : ""}</div>
      <h2>${esc(comp.nome)} ${st.ano}</h2>
      ${comp.fora && comp.tipo === "liga" ? `<p class="suave pequeno">${BFC.fora.legenda(comp.fora)}</p>` : ""}
      ${comp.fora && comp.tipo === "copa" ? `<p class="suave pequeno">Os 16 clubes mais fortes da liga, em jogos únicos.</p>` : ""}
      ${comp.tipo === "copa" && !comp.fora && !comp.fases[0].confrontos ? `<p class="suave">A Copa do Brasil começa depois dos estaduais, com 126 clubes: 28 na 1ª fase, 74 na 2ª, os campeões da Série C e da Série D na 3ª e a Série A na 5ª.</p>` : ""}
      ${comp.div === "A" ? `<p class="suave pequeno">Verde: zona da Libertadores. Azul: zona da Sul-Americana. <button class="link" id="ver-vagas">Ver as vagas</button></p>` : ""}
      ${tabela}${fases}${rodadas}
    </div>`;
  $("#comp").onchange = (e) => BFC.ui.verComp(e.target.value);
  $("#modo").onclick = () => { ui.tabelaModo = "cal"; ui.render(); };
  if ($("#ver-vagas")) $("#ver-vagas").onclick = () => ui.verContinental("vagas");
  const sel = $("#rodada");
  if (sel) sel.onchange = (e) => { ui.rodadaVista = e.target.value; ui.render(); };
};

// ---------- Arquivo ----------

ui.arquivo = function () {
  const st = BFC.st, antes = BFC.salvos.lista[BFC.salvos.espaco - 1]?.anterior;
  $("#tela").innerHTML = `
    <div class="grade">
      <div class="card"><h3>Jogo salvo</h3>
        <p>O jogo salva sozinho neste aparelho a cada mudança.</p>
        <p>${st.copiaEm ? `Última cópia em arquivo: <b>${dataHora(st.copiaEm)}</b>` : `<b>Você ainda não guardou uma cópia em arquivo.</b>`}</p>
        <p class="suave">A cópia protege o jogo se o navegador apagar os dados e leva o jogo para outro aparelho. No iPad e no iPhone, toque em "Guardar cópia" e escolha "Salvar em Arquivos", no iCloud Drive.</p>
        <div class="linha-acoes">
          <button id="exportar" class="primario">Guardar cópia</button>
          ${antes ? `<button id="voltar-rodada">Voltar para ${dataBR(antes.data)}</button>` : ""}
          <button id="novo">Sair para o menu</button>
        </div>
        <p data-offline>${BFC.offline.texto()}</p>
        <p class="suave">Semente: ${st.seed}${BFC.offline.versao === "local" ? "" : ` · Versão ${BFC.offline.versao}`}</p>
      </div>
      <div class="card" id="card-nivel"><h3>Dificuldade</h3>
        ${ui.blocoNiveis(BFC.NIVEIS[st.nivel] ? st.nivel : "profissional")}
        <p class="suave">Vale a partir de agora. O dinheiro e os jogadores que você já tem não mudam.</p>
      </div>
      <div class="card"><h3>Propostas do exterior</h3>
        <label class="opcao-linha"><input type="checkbox" id="exterior" ${BFC.fora.aberto(st) ? "checked" : ""}> Clubes de fora podem me chamar</label>
        <p class="suave">Inglaterra, Espanha, Itália, Alemanha, França, Portugal, Holanda, Arábia Saudita e Argentina. Os convites seguem a sua reputação.</p>
      </div>
      <div class="card"><h3>Laboratório</h3>
        <p class="suave">Simule milhares de partidas, compare formações, rode temporadas em lote e edite as regras.</p>
        <p>${BFC.regras.modificadas() ? `<b>As regras estão modificadas.</b> ` : ""}<a href="laboratorio.html">Abrir o Laboratório</a></p>
      </div>
      <div class="card"><h3>Histórico do técnico</h3>
        ${st.historico.length ? st.historico.map((h) => `<p><b>${h.ano} · ${esc(h.clube)}</b><br>${h.campanha.map(esc).join("<br>")}</p>`).join("") : `<p class="suave">A primeira temporada ainda não terminou.</p>`}
      </div>
    </div>`;
  ui.ligarNiveis($("#card-nivel"), (k) => { st.nivel = k; ui.aviso = `Dificuldade: ${BFC.NIVEIS[k].nome}.`; BFC.salvar(); ui.render(); });
  $("#exterior").onchange = (e) => { st.exterior = e.target.checked; BFC.salvar(); };
  $("#exportar").onclick = async () => { if (await BFC.exportar()) { ui.aviso = "Cópia guardada."; ui.render(); } };
  if (antes) $("#voltar-rodada").onclick = () => ui.voltarRodada(BFC.salvos.espaco);
  $("#novo").onclick = async () => {
    if (!(await BFC.salvar()) && !confirm("O jogo não foi salvo. Sair mesmo assim e perder o que falta?")) return;
    BFC.st = null;
    BFC.salvos.espaco = null;
    ui.entrada = "menu";
    ui.irPara("inicio");
  };
};

// ---------- Fim de temporada ----------

ui.telaResumo = function (r) {
  const st = BFC.st, ofertas = st.car.propostas.filter((p) => r.ofertas?.includes(p.id));
  $("#avisos").innerHTML = ""; // cartões do ano que acabou
  const elenco = (r.elenco || []).map(([id, a, b]) => [jogador(id), a, b]).filter((x) => x[0]).sort((x, y) => y[2] - x[2]);
  const bloco = (titulo, lista) => `<p><b>${titulo}:</b> ${lista.map(esc).join(", ") || "—"}</p>`;
  $("#tela").innerHTML = `
    <div class="card" style="max-width:820px;margin:0 auto">
      <h2>Fim da temporada ${r.ano}</h2>
      <h3>Sua campanha</h3>${r.campanha.map((c) => `<p>${esc(c)}</p>`).join("")}
      ${r.objetivo ? `<p><b>Objetivo:</b> ${esc(r.objetivo)}</p>` : ""}
      ${BFC.stjd.caso(st) ? `<div class="aviso">O clube responde a um caso no STJD. ${/em análise/.test(r.campanha.join()) ? "O título é seu, mas está em análise. " : ""}A sentença sai em ${BFC.stjd.sentenca(BFC.stjd.caso(st))}. <button onclick="BFC.ui.janelaSTJD()">Ver o caso</button></div>` : ""}
      ${r.premios?.length ? `<h3 style="margin-top:14px">Seus prêmios</h3><table>${r.premios.map((p) => `<tr><td>${esc(p.texto)}</td><td class="n"><b class="sobe">+${BFC.dinheiro(p.valor)}</b></td></tr>`).join("")}</table>` : ""}
      ${st.bast.demitido ? `<p class="erro">Você perdeu o cargo: ${{ rebaixamento: "o time terminou na zona de rebaixamento", objetivo: "o objetivo não foi cumprido e a diretoria já não confiava" }[st.bast.motivoDemissao] || "decisão da diretoria"}. As propostas vêm na próxima tela.</p>` : ""}
      ${ofertas.length ? `<h3 style="margin-top:14px">Propostas para você</h3>${ofertas.map((p) => `<div class="faixa-proposta"><span><b>${nomeC(p.clube)}</b> (${BFC.rotuloDivisao(clube(p.clube))}) · ${BFC.dinheiro(p.salario)} por mês</span><button data-oferta="${p.id}">Ver proposta</button></div>`).join("")}<p class="suave pequeno">Elas também ficam na caixa de entrada por algumas datas.</p>` : ""}
      ${r.saidas?.length ? `<h3 style="margin-top:14px">Deixam o clube</h3><p>${r.saidas.map(esc).join(", ")}</p>` : ""}
      ${r.aposentados?.length ? `<h3 style="margin-top:14px">Aposentam-se</h3><p>${r.aposentados.map(esc).join("; ")}</p>` : ""}
      ${elenco.length ? `<h3 style="margin-top:14px">Seu elenco em ${r.ano + 1}</h3><p class="suave">Todos fizeram um ano a mais.</p><div class="tabela-rolagem virada-elenco"><table class="compacta"><tr><th>Pos</th><th>Nome</th><th class="n">Idade</th><th class="n">Força</th></tr>${elenco.map(([j, a, b]) => `<tr><td>${chipPos(j)}</td><td>${esc(j.nome)}</td><td class="n">${j.idade}</td><td class="n">${a} → <b class="${b > a ? "sobe" : b < a ? "cai" : ""}">${b}</b></td></tr>`).join("")}</table></div>` : ""}
      <h3 style="margin-top:14px">Acessos e rebaixamentos</h3>
      ${(r.movFora || []).map((m) => `${m.sobem.length ? bloco(`Sobem da ${esc(m.liga)}`, m.sobem) : ""}${m.caem.length ? bloco(`Caem da ${esc(m.liga)}`, m.caem) : ""}`).join("")}
      ${bloco("Caem da Série A", r.mov.caemA)}${bloco("Sobem para a Série A", r.mov.sobemB)}
      ${bloco("Caem da Série B", r.mov.caemB)}${bloco("Sobem para a Série B", r.mov.sobemC)}
      ${bloco("Caem da Série C", r.mov.caemC)}${bloco("Sobem da Série D", r.mov.sobemD)}
      ${r.continentais ? `<h3 style="margin-top:14px">Vagas para ${r.ano + 1}</h3>${bloco("Libertadores", r.continentais.lib)}${bloco("Sul-Americana", r.continentais.sul)}` : ""}
      <h3 style="margin-top:14px">Campeões</h3>
      <div class="tabela-rolagem"><table class="compacta">${r.campeoes.map((c) => `<tr><td>${esc(c.comp)}</td><td><b>${esc(c.clube)}</b></td></tr>`).join("")}</table></div>
      <p class="copia-lembrete">Bom momento para guardar uma cópia do jogo${navigator.maxTouchPoints > 1 ? " no iCloud Drive" : ""}.</p>
      <div class="linha-acoes"><button class="primario" onclick="BFC.ui.irPara('inicio')">Começar ${r.ano + 1}</button><button id="copia-fim">Guardar cópia</button></div>
    </div>`;
  document.querySelectorAll("[data-oferta]").forEach((b) => (b.onclick = () => ui.janelaPropostaTecnico(b.dataset.oferta)));
  $("#copia-fim").onclick = async (e) => { const b = e.currentTarget; if (await BFC.exportar()) b.textContent = "Cópia guardada"; };
  ui.moldura();
  document.querySelectorAll("#abas button").forEach((b) => b.classList.remove("ativa"));
  $("#topo-data").textContent = `Pré-temporada ${r.ano + 1}`;
};

// ---------- Demissão ----------

ui.telaDemissao = function () {
  const st = BFC.st;
  ui.fecharJanela();
  $("#avisos").innerHTML = "";
  $("#topo").hidden = $("#abas").hidden = true;
  // Versões antigas rebaixavam por punição quem terminou fora da zona: dá para refazer o fim do ano, agora pela tabela
  const lugar = (st.historico.at(-1)?.campanha || []).find((c) => c.startsWith("Campeonato Brasileiro Série A:")) || "";
  const engano = st.bast.motivoDemissao === "rebaixamento" && (/campeão/.test(lugar) || parseInt(lugar.split(": ")[1]) <= 16) && BFC.salvos.lista[BFC.salvos.espaco - 1]?.anterior;
  if (!st.bast.propostas) { BFC.rng.semear(st.rng); st.bast.propostas = BFC.bastidores.propostas(st); st.rng = BFC.rng.s; BFC.salvar(); }
  $("#tela").innerHTML = `
    <div class="card" style="max-width:640px;margin:0 auto">
      <h2>${esc(st.tecnico.nome)} foi demitido</h2>
      <p>${{ stjd: "A condenação confirmada no STJD custou seu cargo", resultados: "A sequência de maus resultados derrubou você", objetivo: "A temporada abaixo do objetivo custou seu cargo", rebaixamento: "O rebaixamento custou seu cargo" }[st.bast.motivoDemissao] || "A condenação no STJD derrubou você"} no ${nomeC(st.humano)}.${st.bast.motivoDemissao === "stjd" && st.bast.sentenca ? ` ${esc(st.bast.sentenca.texto)}` : ""} Sua reputação agora é ${Math.round(st.tecnico.reputacao)}, e a Suspeita pessoal acompanha você no próximo clube.</p>
      ${engano ? `<div class="aviso">Esta demissão foi um erro do jogo: pela tabela, o time não caiu (${esc(lugar.split(": ")[1])}). A condenação no STJD vira um processo, com recurso e sentença no ano seguinte. Volte à rodada anterior e encerre a temporada de novo. <button class="primario" id="desfazer">Voltar e manter o cargo</button></div>` : ""}
      <h3>Propostas</h3>
      ${st.bast.propostas.map((id) => `<p><b>${nomeC(id)}</b> <span class="suave">· ${BFC.rotuloDivisao(clube(id))} · ${esc(ondeFica(clube(id)))} · salário de ${BFC.dinheiro(BFC.tecnico.salarioDe(clube(id)))} por mês</span> <button data-assumir="${id}">Assumir</button></p>`).join("")}
    </div>`;
  if (engano) $("#desfazer").onclick = () => ui.voltarRodada(BFC.salvos.espaco);
  document.querySelectorAll("[data-assumir]").forEach((b) => (b.onclick = () => {
    BFC.bastidores.assumir(st, b.dataset.assumir);
    st.bast.propostas = null;
    BFC.salvar();
    ui.irPara("inicio");
  }));
};
