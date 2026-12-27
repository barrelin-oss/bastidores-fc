// Bastidores FC — uso privado, estudo. Não distribuir.
// Entrada do jogo: tela de título com a cena de abertura.js, menu, novo jogo, carregar e configurações.
// Usa $, esc, dataBR, dadosSalvo e BASE de ui.js.
(function () {
  const BFC = window.BFC, ui = BFC.ui, CHAVE = "bastidores-fc-config";

  // ---------- Configurações do aparelho ----------
  const config = (ui.config = { nivel: "profissional", nome: "", movimento: true });
  try { Object.assign(config, JSON.parse(localStorage.getItem(CHAVE) || "{}")); } catch (e) { console.warn("Configurações ilegíveis, usando o padrão.", e); }
  if (!BFC.NIVEIS[config.nivel]) config.nivel = "profissional";
  function guardar(m) {
    Object.assign(config, m);
    try { localStorage.setItem(CHAVE, JSON.stringify(config)); } catch (e) { console.warn("Configurações não foram guardadas:", e); }
    BFC.abertura.parado(!config.movimento);
  }

  const MODOS = {
    elite: { nome: "Brasileiro Série A", desc: "Escolha um dos 20 clubes da elite. Mais dinheiro e mais cobrança: se cair, você perde o cargo.", divs: ["A"], escolhe: true },
    carreira: { nome: "Carreira", desc: "Comece sem nome num time sorteado das Séries B, C ou D. Com bons resultados, o caminho fica aberto para qualquer clube do mundo.", divs: ["B", "C", "D"] },
    mundial: { nome: "Mundial", desc: "Comece num time sorteado da Série A e receba convites para dirigir clubes da Europa, da Arábia Saudita e da Argentina.", divs: ["A"] },
  };

  ui.entrada = "titulo"; // titulo, menu, novo, carregar ou config
  const ir = (tela) => { ui.entrada = tela; ui.telaInicial(); };
  const daDivisao = (divs) => BASE.clubes.filter((c) => divs.includes(c.divisaoNacional2026));
  const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
  const forcaDe = (c) => { const l = window.ELENCOS_2025?.[c.id]; return l ? Math.round(l.map((x) => x.forca).sort((a, b) => b - a).slice(0, 16).reduce((t, x) => t + x, 0) / 16) : null; };

  // ---------- Cena ----------
  function mostrar(c) { // a cor do clube entra nos detalhes da cena
    const el = $("#cena-entrada");
    if (!el) return;
    BFC.abertura.parado(!config.movimento);
    if (BFC.abertura.montar(el)) BFC.abertura.cor(BFC.kitsDoJogo(c, { id: "visitante", nomeCurto: "Visitante" })[0].c1);
  }

  // A cena fica de pé enquanto só o miolo troca de tela
  ui.telaInicial = function () {
    let raiz = $("#tela > .portal");
    if (!raiz) {
      $("#tela").innerHTML = `<div class="portal"><div class="cena" id="cena-entrada"></div><div class="entrada-veu"></div><div class="entrada-miolo"></div></div>`;
      raiz = $("#tela > .portal");
      const r = BFC.salvos.recente(), salvo = r && BFC.salvos.lista[r - 1].atual.clube;
      mostrar(BASE.clubes.find((c) => c.id === salvo) || BFC.mundo.clube(salvo) || sorteia(daDivisao(["A"])));
    }
    raiz.dataset.tela = ui.entrada;
    const miolo = raiz.querySelector(".entrada-miolo");
    miolo.scrollTop = 0;
    TELAS[ui.entrada](miolo);
  };

  const topo = (titulo, volta = "menu") => `<div class="entrada-topo"><button data-ir="${volta}" class="voltar">‹ Voltar</button><h2>${titulo}</h2></div>`;
  const ligarIr = (m) => m.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => ir(b.dataset.ir)));

  const TELAS = {
    titulo(m) {
      m.innerHTML = `<button id="entrar" class="titulo-jogo"><span class="titulo-nome">Bastidores <i>FC</i></span><span class="titulo-lema">Campo, mercado e bastidores</span><span class="titulo-toque">Toque para começar</span></button>`;
      $("#entrar").onclick = () => ir("menu");
      $("#entrar").focus({ preventScroll: true });
    },

    menu(m) {
      const S = BFC.salvos, r = S.recente(), x = r && S.lista[r - 1].atual, n = S.lista.filter(Boolean).length;
      const op = (id, nome, texto, cls = "") => `<button id="${id}" class="menu-op ${cls}"><b>${nome}</b><span>${texto}</span></button>`;
      m.innerHTML = `<div class="menu-jogo">
        <h1 class="titulo-nome">Bastidores <i>FC</i></h1>
        <nav aria-label="Menu principal">
          ${x ? op("m-continuar", "Continuar", `${esc(x.nome)} · ${dataBR(x.data)}`, "principal") : ""}
          ${op("m-novo", "Novo jogo", "Série A, Carreira ou Mundial", x ? "" : "principal")}
          ${op("m-carregar", "Carregar jogo", n ? `${n} de ${S.ESPACOS} espaços usados` : "Nenhum jogo salvo")}
          ${op("m-config", "Configurações", "Dificuldade, técnico e movimento")}
        </nav>
        <p class="entrada-legal">Projeto de estudo, sem vínculo com clubes, jogadores ou competições. Os escudos são marcas dos clubes. Boatos, subornos e escândalos são ficção.</p>
      </div>`;
      if (x) $("#m-continuar").onclick = (e) => { const b = e.currentTarget; b.disabled = true; b.querySelector("span").textContent = "Abrindo…"; ui.abrirSalvo(r).finally(() => { if (b.isConnected) ir("menu"); }); };
      $("#m-novo").onclick = () => ir("novo");
      $("#m-carregar").onclick = () => ir("carregar");
      $("#m-config").onclick = () => ir("config");
    },

    carregar(m) {
      m.innerHTML = `<div class="entrada-painel">${topo("Carregar jogo")}${ui.blocoSalvos()}</div>`;
      ligarIr(m); ui.ligarSalvos(m);
    },

    config(m) {
      const O = BFC.offline;
      m.innerHTML = `<div class="entrada-painel">${topo("Configurações")}
        <h3>Dificuldade dos novos jogos</h3>${ui.blocoNiveis(config.nivel)}
        <p class="suave pequeno">Num jogo já começado, mude em Arquivo.</p>
        <h3>Técnico</h3><label class="opcao-linha">Seu nome <input type="text" id="c-nome" value="${esc(config.nome)}" placeholder="Técnico" maxlength="30"></label>
        <h3>Abertura</h3><label class="opcao-linha"><input type="checkbox" id="c-mov" ${config.movimento ? "checked" : ""}> Animação em movimento</label>
        <h3>Neste aparelho</h3><p data-offline>${O.texto()}</p>${O.versao === "local" ? "" : `<p class="suave">Versão ${O.versao}</p>`}
        <p><a href="laboratorio.html">Abrir o Laboratório</a> <span class="suave">· simular partidas e editar as regras</span></p>
        <p class="suave pequeno">${esc($("footer").textContent)}</p></div>`;
      ligarIr(m);
      ui.ligarNiveis(m, (k) => { guardar({ nivel: k }); ui.inicioNovo = null; });
      $("#c-nome").onchange = (e) => { guardar({ nome: e.target.value.trim() }); ui.inicioNovo = null; };
      $("#c-mov").onchange = (e) => guardar({ movimento: e.target.checked });
    },

    novo(m) {
      const N = (ui.inicioNovo = ui.inicioNovo || { modo: null, clube: null, nivel: config.nivel, nome: config.nome || "Técnico", semente: Math.floor(Math.random() * 1e6) });
      m.innerHTML = `<div class="entrada-painel">${topo("Novo jogo")}
        <div class="modos">${Object.entries(MODOS).map(([k, x]) => `<button class="modo" data-modo="${k}"><b>${x.nome}</b><span>${x.desc}</span></button>`).join("")}</div>
        <div id="novo-passo"></div></div>`;
      ligarIr(m);
      const clube = () => BASE.clubes.find((c) => c.id === N.clube);
      const sortear = () => { N.clube = sorteia(daDivisao([sorteia(MODOS[N.modo].divs)]).filter((c) => c.id !== N.clube)).id; };
      const passo = (rolar) => {
        const x = MODOS[N.modo];
        m.querySelectorAll("[data-modo]").forEach((b) => { b.classList.toggle("ativo", b.dataset.modo === N.modo); b.setAttribute("aria-pressed", b.dataset.modo === N.modo); });
        if (!x) return;
        const c = clube(), f = c && forcaDe(c);
        const lista = x.escolhe && daDivisao(x.divs).map((c) => ({ c, f: forcaDe(c) })).sort((a, b) => (b.f || 0) - (a.f || 0) || a.c.nomeCurto.localeCompare(b.c.nomeCurto));
        $("#novo-passo").innerHTML = `
          <h3>Seu clube</h3>
          ${x.escolhe ? `<div class="linha-acoes sorteio"><button id="sortear">🎲 Seleção automática</button><span class="suave" role="status">${c ? `Seu time: <b>${esc(c.nomeCurto)}</b>` : "Sorteie, ou escolha na lista."}</span></div>
            <div class="clubes">${lista.map(({ c, f }) => `<label><input type="radio" name="clube" value="${c.id}" ${c.id === N.clube ? "checked" : ""}>${BFC.escudo(c, 26)} ${esc(c.nomeCurto)} <span class="suave">${c.uf}${f ? ` · força ${f}` : ""}</span></label>`).join("")}</div>`
          : `<div class="clube-sorteado" role="status">${BFC.escudo(c, 64)}<div><b>${esc(c.nomeCurto)}</b><span class="suave">Série ${c.divisaoNacional2026} · ${esc(c.cidade)}-${c.uf}${f ? ` · força ${f}` : ""}</span></div><button id="sortear">🎲 Sortear outro</button></div>`}
          <h3>Dificuldade</h3>${ui.blocoNiveis(N.nivel)}
          <div class="linha-acoes comecar"><label>Seu nome <input type="text" id="nome-tecnico" value="${esc(N.nome)}" maxlength="30"></label>
            <button class="primario" id="comecar">Começar</button><span id="aviso" class="erro" role="alert"></span></div>
          <details><summary>Opções avançadas</summary><label title="A mesma semente gera o mesmo jogo">Semente <input type="number" id="semente" value="${N.semente}"></label> <span class="suave pequeno">A mesma semente gera o mesmo jogo.</span></details>`;
        ui.ligarNiveis($("#novo-passo"), (k) => { N.nivel = k; });
        $("#nome-tecnico").oninput = (e) => { N.nome = e.target.value; };
        $("#semente").oninput = (e) => { N.semente = e.target.value; };
        m.querySelectorAll("input[name=clube]").forEach((i) => (i.onchange = () => { N.clube = i.value; $(".sorteio [role=status]").innerHTML = `Seu time: <b>${esc(clube().nomeCurto)}</b>`; $("#aviso").textContent = ""; mostrar(clube()); }));
        $("#sortear").onclick = () => {
          sortear(); passo(); mostrar(clube());
          const i = m.querySelector("input[name=clube]:checked"), caixa = i?.closest(".clubes"), linha = i?.closest("label");
          if (i) caixa.scrollTop += linha.getBoundingClientRect().top - caixa.getBoundingClientRect().top - (caixa.clientHeight - linha.offsetHeight) / 2;
          $("#sortear").focus({ preventScroll: true });
        };
        $("#comecar").onclick = () => {
          if (!N.clube) return ($("#aviso").textContent = "Escolha um clube.");
          ui.escolherEspaco((espaco) => {
            $("#aviso").textContent = "Gerando elencos…";
            setTimeout(() => {
              BFC.ocupar(BFC.novoJogo(+N.semente || 1, N.nome.trim(), N.clube, N.modo, N.nivel), espaco);
              ui.inicioNovo = null;
              ui.entrada = "menu";
              ui.irPara("inicio");
            }, 20);
          });
        };
        if (rolar) $("#novo-passo").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      };
      m.querySelectorAll("[data-modo]").forEach((b) => (b.onclick = () => {
        if (N.modo !== b.dataset.modo) { N.modo = b.dataset.modo; N.clube = null; if (!MODOS[N.modo].escolhe) { sortear(); mostrar(clube()); } }
        passo(true);
      }));
      passo();
    },
  };
})();
