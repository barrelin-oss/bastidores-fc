// Bastidores FC — uso privado, estudo. Não distribuir.
// Tela ilustrada das vagas, da Libertadores, da Sul-Americana e do Mundial. Usa $, esc e dataBR de ui.js.
(function () {
  const BFC = window.BFC, ui = BFC.ui, K = BFC.continentais;
  const ABAS = { vagas: "Vagas", lib: "Libertadores", sul: "Sul-Americana", mun: "Mundial" };
  let serie = 0;

  // Taças desenhadas para o jogo, não são cópia das reais. apagada = ainda sem campeão
  const TACA = {
    lib: { cor: ["#f7fafc", "#9fb0bd", "#5f707e"], svg: `<path d="M30 14 H90 C90 52 78 70 60 74 C42 70 30 52 30 14 Z"/><path d="M30 22 C8 20 10 54 40 56 M90 22 C112 20 110 54 80 56" fill="none" stroke-width="6"/><path d="M55 72 H65 L69 98 H51 Z"/><circle cx="60" cy="8" r="7"/>`, base: "#6b4226" },
    sul: { cor: ["#fff3c4", "#e5b53a", "#94681a"], svg: `<path d="M38 8 H82 L74 60 C72 70 48 70 46 60 Z"/><path d="M38 14 L20 30 L45 52 M82 14 L100 30 L75 52" fill="none" stroke-width="6"/><path d="M56 66 H64 L72 98 H48 Z"/>`, base: "#1c2b3a" },
    mun: { cor: ["#fff7d6", "#f0c437", "#9a6d12"], svg: `<circle cx="60" cy="36" r="28"/><path d="M34 40 C38 72 48 78 50 98 H70 C72 78 82 72 86 40 C76 62 44 62 34 40 Z"/><path d="M60 8 V64 M33 28 H87 M34 46 H86" fill="none" stroke-width="2" stroke-opacity=".55" class="fio"/>`, base: "#0f5a3c" },
    ucl: { cor: ["#ffffff", "#b4c1d2", "#5d6c84"], svg: `<path d="M34 12 H86 L78 66 C74 78 46 78 42 66 Z"/><path d="M34 18 C4 14 12 62 43 60 M86 18 C116 14 108 62 77 60" fill="none" stroke-width="7"/><path d="M54 72 H66 L74 98 H46 Z"/>`, base: "#14274e" },
    uel: { cor: ["#f4f6f8", "#a8b3bd", "#59646f"], svg: `<path d="M40 8 H80 L88 34 L74 74 H46 L32 34 Z"/><path d="M40 8 L52 40 L46 74 M80 8 L68 40 L74 74" fill="none" stroke-width="2" stroke-opacity=".6" class="fio"/><path d="M48 74 H72 L78 98 H42 Z"/>`, base: "#c8581a" },
    copa: { cor: ["#fff4c2", "#eebc2e", "#8f6410"], svg: `<circle cx="60" cy="30" r="22"/><path d="M38 34 C30 58 50 66 46 98 H74 C70 66 90 58 82 34 C76 54 44 54 38 34 Z"/><path d="M60 8 V52 M39 24 H81 M40 38 H80" fill="none" stroke-width="2" stroke-opacity=".55" class="fio"/>`, base: "#1d6b46" },
  };
  function taca(k, tam, apagada) {
    const t = TACA[k], id = `taca${serie++}`;
    return `<svg class="taca ${apagada ? "apagada" : ""}" width="${tam}" height="${Math.round(tam * 1.1)}" viewBox="0 0 120 132" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1" y2=".6"><stop offset="0" stop-color="${t.cor[1]}"/><stop offset=".35" stop-color="${t.cor[0]}"/><stop offset="1" stop-color="${t.cor[2]}"/></linearGradient></defs>
      <g fill="url(#${id})" stroke="url(#${id})" stroke-linejoin="round" stroke-linecap="round">${t.svg}</g><rect x="42" y="98" width="36" height="9" rx="2" fill="${t.cor[1]}"/><rect x="36" y="107" width="48" height="19" rx="3" fill="${t.base}"/></svg>`;
  }

  const dia = (st, md) => dataBR(`${st.ano}-${md}`).slice(0, 5);
  const nome = (st, id) => esc(K.clube(st, id).nomeCurto);
  const escudo = (st, id, tam) => (id.startsWith("n-") ? `<span class="bandeira" style="font-size:${Math.round(tam * 0.95)}px" aria-hidden="true">${BFC.torneios.bandeira(id.slice(2))}</span>` : BFC.escudo(K.clube(st, id), tam));
  const classe = (st, id) => (id === st.humano ? "meu" : K.brasileiro(id) || id === "n-BRA" ? "br" : "");

  function cartao(st, c, titulo = "") {
    const lado = (id, i) => `<div class="cz-time ${c.v === id ? "passa" : "cai-fora"} ${classe(st, id)}">${escudo(st, id, 18)}<span>${nome(st, id)}</span><b>${c.t[i]}${c.pen ? `<sup>${c.pen[i]}</sup>` : ""}</b></div>`;
    return `<div class="cz" title="${c.g.map((g) => g.join(" x ")).join(" e ")}">${titulo ? `<small>${titulo}</small>` : ""}${lado(c.a, 0)}${lado(c.b, 1)}${c.g.length > 1 ? `<small>${c.g.map((g) => g.join("-")).join(" · ")}${c.pen ? " · pên." : ""}</small>` : c.pen ? "<small>nos pênaltis</small>" : ""}</div>`;
  }
  const vazio = (titulo = "") => `<div class="cz vazio">${titulo ? `<small>${titulo}</small>` : ""}<div class="cz-time"><i></i><span>a definir</span></div><div class="cz-time"><i></i><span>a definir</span></div></div>`;

  // Cartaz do alto: taça, campeão e placar da final
  function cartaz(st, k) {
    const c = st.cont[k], fim = c.campeao, f = fim && c.fases.at(-1).conf[0];
    const datas = K.FASES[k], prox = datas[c.fases.length];
    const estado = fim ? "" : c.grupos && c.rodada < 6 ? (c.rodada ? `Fase de grupos: ${c.rodada} de 6 rodadas` : "Grupos sorteados, começa em abril") : prox ? `Próxima fase: ${prox[0].toLowerCase()}, em ${dia(st, prox[1])}` : "";
    return moldura(st, { k, titulo: `${K.NOMES[k]} ${st.ano}`, campeao: fim, final: f, honra: `Campeão ${k === "mun" ? "mundial" : "do continente"}`, estado, dataFinal: dia(st, datas.at(-1)[1]) });
  }
  // p: { k, titulo, campeao, final, honra, estado, dataFinal, vazio }
  function moldura(st, p) {
    const fim = p.campeao, f = p.final, cor = fim && !fim.startsWith("n-") ? BFC.kit(K.clube(st, fim)) : { c1: "#22384a", c2: "#22384a" };
    return `<section class="cartaz" style="--c1:${cor.c1};--c2:${cor.c2}">
      ${taca(p.k, 104, !fim)}
      <div class="cartaz-texto"><small>${p.titulo}</small>
        ${fim ? `<h2>${nome(st, fim)}</h2><p>${p.honra}</p><p class="placar-final">${nome(st, f.a)} <b>${f.t[0]}${f.pen ? ` (${f.pen[0]})` : ""} x ${f.pen ? `(${f.pen[1]}) ` : ""}${f.t[1]}</b> ${nome(st, f.b)}</p>`
          : `<h2>${p.vazio || "Sem campeão ainda"}</h2><p>${p.estado}</p>${p.dataFinal ? `<p>Final em ${p.dataFinal}</p>` : ""}`}</div>
      ${fim ? `<div class="cartaz-escudo">${escudo(st, fim, 108)}</div>` : ""}
    </section>`;
  }

  // Chave dos dois lados, com a final no meio. No celular vira lista, da final para as oitavas
  function chave(st, k, c = st.cont[k]) {
    const pega = (n) => c.fases.find((f) => f.nome === n)?.conf;
    const O = pega("Oitavas"), Q = pega("Quartas"), S = pega("Semifinal"), F = pega("Final");
    const col = (l, ini, n, t, ordem, lado) => `<div class="col ${lado}" style="--o:${ordem}"><h4>${t}</h4><div class="col-jogos">${Array.from({ length: n }, (_, i) => (l ? cartao(st, l[ini + i]) : vazio())).join("")}</div></div>`;
    return `<div class="chave">
      ${col(O, 0, 4, "Oitavas", 6, "e")}${col(Q, 0, 2, "Quartas", 4, "e")}${col(S, 0, 1, "Semifinal", 2, "e")}
      <div class="col meio" style="--o:1"><h4>Final</h4><div class="col-jogos">${taca(k, 58, !F)}${F ? cartao(st, F[0]) : vazio()}</div></div>
      ${col(S, 1, 1, "Semifinal", 3, "d")}${col(Q, 2, 2, "Quartas", 5, "d")}${col(O, 4, 4, "Oitavas", 7, "d")}</div>`;
  }

  function grupos(st, k) {
    const c = st.cont[k], passa = k === "lib" ? ["sobe", "sobe", "meio", ""] : ["sobe", "meio", "", ""];
    return `<h3>Grupos</h3><p class="suave pequeno">${k === "lib" ? "Os dois primeiros vão às oitavas. O terceiro vai para a repescagem da Sul-Americana." : "O primeiro vai às oitavas. O segundo joga a repescagem contra um terceiro da Libertadores."}</p>
      <div class="grupos-c">${c.grupos.map((g, i) => `<div class="grupo-c"><h4>Grupo ${"ABCDEFGH"[i]}</h4>${K.ordemGrupo(st, g).map((id, p) => `<div class="cz-time ${c.rodada ? passa[p] : ""} ${classe(st, id)}">${escudo(st, id, 20)}<span>${nome(st, id)} <small>${K.pais(id)}</small></span><b>${g.t[id].p}</b></div>`).join("")}</div>`).join("")}</div>`;
  }

  function torneio(st, k) {
    const c = st.cont[k], rep = c.fases.find((f) => f.nome === "Repescagem");
    return `${cartaz(st, k)}<div class="card"><h3>Mata-mata</h3>${chave(st, k)}<p class="suave pequeno">O número grande soma ida e volta. A final é em jogo único.</p></div>
      ${rep ? `<div class="card"><h3>Repescagem</h3><div class="lista-cz">${rep.conf.map((x) => cartao(st, x)).join("")}</div></div>` : ""}
      <div class="card">${grupos(st, k)}</div>`;
  }

  function mundial(st) {
    const f = st.cont.mun.fases, t = ["Américas", "África x Ásia", "Semifinal", "Final"];
    return `${cartaz(st, "mun")}<div class="card"><h3>Caminho até a taça</h3>
      <div class="escada">${t.map((x, i) => `<div class="degrau d${i}"><span class="rotulo">${dia(st, K.FASES.mun[i][1])}</span>${f[i] ? cartao(st, f[i].conf[0], x) : vazio(x)}</div>`).join("")}</div>
      <p class="suave pequeno">O campeão da Libertadores representa o continente. O campeão europeu entra só na final. Todos em jogo único.</p></div>`;
  }

  function vagas(st) {
    const v = K.vagas(st), c = st.cont, h = st.contHist || [];
    const time = (id) => `<div class="vaga ${classe(st, id)}">${escudo(st, id, 46)}<b>${nome(st, id)}</b><small>${esc(v.origem[id])}</small></div>`;
    const este = (k) => c[k].grupos.flatMap((g) => g.ids).filter(K.brasileiro).map((id) => `<div class="vaga ${classe(st, id)}">${escudo(st, id, 46)}<b>${nome(st, id)}</b><small>${K.campanha(st, k, id) && c[k].rodada ? K.campanha(st, k, id) : "classificado"}</small></div>`).join("");
    const painel = (k, titulo, corpo) => `<section class="painel-vagas ${k}"><div class="pv-topo">${taca(k, 64)}<div><h3>${K.NOMES[k]}</h3><p>${titulo}</p></div></div><div class="vagas">${corpo}</div></section>`;
    const am = c.lib.campeao;
    return `<h2>Brasileiros em ${st.ano}</h2>
      ${painel("lib", "Quem disputa este ano", este("lib"))}${painel("sul", "Quem disputa este ano", este("sul"))}
      ${painel("mun", "Vaga do campeão da Libertadores", am ? `<div class="vaga ${classe(st, am)}">${escudo(st, am, 46)}<b>${nome(st, am)}</b><small>${c.mun.fases.length ? K.campanha(st, "mun", am) : "classificado"}</small></div>` : `<p class="suave">Sai na final, em ${dia(st, K.FASES.lib.at(-1)[1])}.</p>`)}
      <h2>Vagas para ${st.ano + 1}</h2>
      ${v.comecou ? `<p class="suave">${v.definido ? "Definidas." : "Se o Brasileirão terminasse hoje."}</p>${painel("lib", `${v.lib.length} vagas`, v.lib.map(time).join(""))}${painel("sul", `${v.sul.length} vagas`, v.sul.map(time).join(""))}`
        : `<p class="suave">Aparecem aqui quando o Brasileirão começar. O campeão da Copa do Brasil e os primeiros da tabela vão à Libertadores. Os seis seguintes vão à Sul-Americana.</p>`}
      ${h.length ? `<h2>Galeria de campeões</h2><div class="galeria">${h.map((x) => `<div class="card"><h3>${x.ano}</h3>${["lib", "sul", "mun"].map((k) => `<div class="cz-time ${classe(st, x[k])}">${escudo(st, x[k], 26)}<span>${nome(st, x[k])}<br><small>${K.NOMES[k]}</small></span></div>`).join("")}</div>`).join("")}</div>` : ""}`;
  }

  ui.pecas = { escudo, nome, classe, cartao, vazio, chave, moldura };
  ui.verContinental = (aba) => { ui.tabelaModo = "cont"; ui.contAba = aba || ui.contAba || "vagas"; ui.irPara("tabelas"); };

  ui.continentais = function () {
    const st = BFC.st, aba = ABAS[ui.contAba] ? ui.contAba : (ui.contAba = "vagas");
    K.avancar(st);
    $("#tela").innerHTML = `<div><div class="segmentado sub-abas">${Object.entries(ABAS).map(([k, n]) => `<button data-cont="${k}" class="${k === aba ? "ativo" : ""}" aria-pressed="${k === aba}">${n}</button>`).join("")}</div></div>
      <div class="continental">${aba === "vagas" ? vagas(st) : aba === "mun" ? mundial(st) : torneio(st, aba)}</div>`;
    document.querySelectorAll("[data-cont]").forEach((b) => (b.onclick = () => ui.verContinental(b.dataset.cont)));
  };
})();
