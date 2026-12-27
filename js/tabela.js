// Bastidores FC — uso privado, estudo. Não distribuir.
// Tabela de jogadores: ordena por qualquer coluna, crescente ou decrescente, e filtra cada uma.
// Usa $ e esc de ui.js. A escolha de cada tabela vale até fechar o jogo.
(function () {
  const ui = BFC.ui, estados = {};
  const sem = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // cfg: { id, dados, colunas, max, vazio, linha(x) → atributos do <tr>, cartao(x) → HTML no lugar da tabela, so: { nome, teste }, pronto(el) }
  // coluna oculta (oculta: true) só ordena e filtra
  // coluna: { k, nome, valor(x) para ordenar e filtrar, html(x), cls, tipo: "num" | "texto" | "lista", rotulo(v), unidade }; sem valor, a coluna não ordena
  ui.tabela = function (el, cfg) {
    const E = (estados[cfg.id] = estados[cfg.id] || { col: "", dir: 1, filtros: {}, aberto: false, so: cfg.so?.inicio ?? true });
    const passo = cfg.max || 1000, cols = cfg.colunas.filter((c) => !c.oculta), usaveis = cfg.colunas.filter((c) => c.valor), col = (k) => usaveis.find((c) => c.k === k);
    let max = passo;
    const texto = (c) => c.tipo === "texto" || c.tipo === "lista";
    const ativos = () => Object.values(E.filtros).filter((f) => f.v || f.min != null || f.max != null).length;
    const passa = (x) => (!cfg.so || !E.so || cfg.so.teste(x)) && usaveis.every((c) => {
      const f = E.filtros[c.k];
      if (!f) return true;
      const v = c.valor(x);
      if (c.tipo === "lista") return !f.v || String(v) === f.v;
      if (c.tipo === "texto") return !f.v || sem(v).includes(sem(f.v));
      return (f.min == null || v >= f.min) && (f.max == null || v <= f.max);
    });
    const lista = () => {
      const l = cfg.dados.filter(passa), c = col(E.col);
      if (!c) return l;
      const chave = new Map(l.map((x) => [x, (c.ordem || c.valor)(x)]));
      return l.sort((a, b) => { const p = chave.get(a), q = chave.get(b); return E.dir * (typeof p === "string" ? p.localeCompare(q, "pt-BR") : p - q); });
    };
    const rotDir = () => { const c = col(E.col); return !c ? "" : c.tipo === "texto" || (c.tipo === "lista" && !c.ordem) ? (E.dir > 0 ? "A → Z" : "Z → A") : E.dir > 0 ? "Crescente" : "Decrescente"; };
    const ordenar = (k, dir) => { E.col = k; E.dir = dir ?? (k && (texto(col(k))) ? 1 : -1); max = passo; barra(); desenhar(); };

    const campo = (c) => {
      const f = E.filtros[c.k] || {};
      if (c.tipo === "lista") {
        const ops = [...new Map(cfg.dados.map((x) => [String(c.valor(x)), c.ordem ? c.ordem(x) : 0])).entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], "pt-BR"));
        return `<label>${c.nome}<select data-f="${c.k}" data-q="v"><option value="">Todos</option>${ops.map(([v]) => `<option value="${esc(v)}" ${v === f.v ? "selected" : ""}>${esc(c.rotulo ? c.rotulo(v) : v)}</option>`).join("")}</select></label>`;
      }
      if (c.tipo === "texto") return `<label>${c.nome}<input type="search" data-f="${c.k}" data-q="v" value="${esc(f.v || "")}" placeholder="contém" autocomplete="off"></label>`;
      return `<div class="faixa-filtro" role="group" aria-label="${c.nome}"><span>${c.nome}${c.unidade ? ` <small>(${c.unidade})</small>` : ""}</span><input type="number" inputmode="numeric" data-f="${c.k}" data-q="min" value="${f.min ?? ""}" placeholder="de" aria-label="${c.nome}, de"><input type="number" inputmode="numeric" data-f="${c.k}" data-q="max" value="${f.max ?? ""}" placeholder="até" aria-label="${c.nome}, até"></div>`;
    };

    el.innerHTML = `<div class="tab-barra"></div><div class="tab-filtros"></div><div class="tab-corpo"></div>`;
    const [B, F, C] = el.children;

    const barra = () => {
      B.innerHTML = `<label>Ordenar por <select data-ord><option value="">Padrão</option>${usaveis.map((c) => `<option value="${c.k}" ${c.k === E.col ? "selected" : ""}>${c.nome}</option>`).join("")}</select></label>
        ${E.col ? `<button data-dir title="Inverter a ordem">${E.dir > 0 ? "▲" : "▼"} ${rotDir()}</button>` : ""}
        <button data-abre-filtros class="${ativos() ? "ativo" : ""}" aria-expanded="${E.aberto}">Filtros${ativos() ? ` (${ativos()})` : ""}</button>
        ${cfg.so ? `<label class="tab-so"><input type="checkbox" data-so ${E.so ? "checked" : ""}> ${cfg.so.nome}</label>` : ""}
        ${ativos() ? `<button data-limpa class="link">Limpar filtros</button>` : ""}<span class="suave tab-conta" role="status"></span>`;
      B.querySelector("[data-ord]").onchange = (e) => ordenar(e.target.value);
      if (B.querySelector("[data-dir]")) B.querySelector("[data-dir]").onclick = () => ordenar(E.col, -E.dir);
      B.querySelector("[data-abre-filtros]").onclick = () => { E.aberto = !E.aberto; barra(); filtros(); contar(); };
      if (cfg.so) B.querySelector("[data-so]").onchange = (e) => { E.so = e.target.checked; max = passo; desenhar(); };
      if (B.querySelector("[data-limpa]")) B.querySelector("[data-limpa]").onclick = () => { E.filtros = {}; max = passo; barra(); filtros(); desenhar(); };
    };
    const filtros = () => {
      F.hidden = !E.aberto;
      F.innerHTML = E.aberto ? usaveis.map(campo).join("") : "";
      F.querySelectorAll("[data-f]").forEach((i) => (i.oninput = () => {
        const f = (E.filtros[i.dataset.f] = E.filtros[i.dataset.f] || {});
        f[i.dataset.q] = i.dataset.q === "v" ? i.value.trim() : i.value === "" || !isFinite(+i.value) ? null : +i.value;
        max = passo;
        barra();
        desenhar();
      }));
    };
    let total = 0;
    const contar = () => { B.querySelector(".tab-conta").textContent = total === cfg.dados.length ? `${total} jogador${total === 1 ? "" : "es"}` : `${total} de ${cfg.dados.length} jogadores`; };
    const desenhar = () => {
      const l = lista(), vis = l.slice(0, max);
      total = l.length;
      contar();
      const cab = cols.map((c) => `<th class="${c.cls || ""}" ${c.valor ? `aria-sort="${E.col !== c.k ? "none" : E.dir > 0 ? "ascending" : "descending"}"` : ""}>${c.valor ? `<button class="link ordena ${E.col === c.k ? "ativo" : ""}" data-col="${c.k}">${c.nome}<i>${E.col !== c.k ? "↕" : E.dir > 0 ? "▲" : "▼"}</i></button>` : c.nome || ""}</th>`).join("");
      C.innerHTML = !l.length ? `<p class="suave">${cfg.dados.length ? "Ninguém com esses filtros." : cfg.vazio || "Nenhum jogador."}</p>`
        : (cfg.cartao ? `<div class="talentos">${vis.map(cfg.cartao).join("")}</div>`
          : `<div class="tabela-rolagem"><table class="compacta ${cfg.classe || ""}"><tr>${cab}</tr>${vis.map((x) => `<tr ${cfg.linha ? cfg.linha(x) : ""}>${cols.map((c) => `<td class="${c.cls || ""}">${c.html(x)}</td>`).join("")}</tr>`).join("")}</table></div>`)
        + (l.length > max ? `<div class="linha-acoes"><button data-mais>Mostrar mais ${Math.min(passo, l.length - max)}</button></div>` : "");
      C.querySelectorAll("[data-col]").forEach((b) => (b.onclick = () => { const k = b.dataset.col; ordenar(k, k === E.col ? -E.dir : undefined); C.querySelector(`[data-col="${k}"]`)?.focus({ preventScroll: true }); }));
      if (C.querySelector("[data-mais]")) C.querySelector("[data-mais]").onclick = () => { max += passo; desenhar(); };
      ui.ligarFichas(C);
      cfg.pronto?.(C);
    };
    barra(); filtros(); desenhar();
  };
})();
