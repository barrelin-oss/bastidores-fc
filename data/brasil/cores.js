// Bastidores FC — uso privado, estudo. Não distribuir.
// Uniformes usados nas camisas, no campo, no panorama 3D e nos escudos genéricos. Editável: "camisa detalhe padrão calção meião".
// Padrões: liso, listras (verticais), faixas (horizontais), diagonal. As cores são aproximadas, de memória.
// Clube que não está aqui recebe cores sorteadas pelo próprio id (sempre as mesmas).
window.CORES = {
  // Série A
  "bahia-ba": "#ffffff #1457a8 liso #1457a8 #c8202f", "vitoria-ba": "#c8202f #15181c faixas #15181c #c8202f",
  "atletico-mg": "#15181c #ffffff listras #15181c #ffffff", "cruzeiro-mg": "#1c4ba0 #ffffff liso #ffffff #1c4ba0",
  "remo-pa": "#14274e #ffffff liso #ffffff #14274e", "athletico-pr": "#c8202f #15181c listras #15181c #c8202f",
  "coritiba-pr": "#ffffff #0c6b43 faixas #15181c #ffffff", "botafogo-rj": "#15181c #ffffff listras #15181c #9aa3a8",
  "flamengo-rj": "#c4161f #15181c faixas #ffffff #c4161f", "fluminense-rj": "#7a1735 #0c6b43 listras #ffffff #ffffff",
  "vasco-rj": "#15181c #ffffff diagonal #15181c #15181c", "gremio-rs": "#3f9bd8 #15181c listras #15181c #ffffff",
  "internacional-rs": "#d01f2d #ffffff liso #ffffff #ffffff", "chapecoense-sc": "#0f8a4a #ffffff liso #0f8a4a #0f8a4a",
  "bragantino-sp": "#ffffff #c8202f liso #ffffff #ffffff", "corinthians-sp": "#ffffff #15181c liso #15181c #ffffff",
  "mirassol-sp": "#f4cf1c #0c6b43 liso #0c6b43 #f4cf1c", "palmeiras-sp": "#0a6b3c #ffffff liso #ffffff #0a6b3c",
  "santos-sp": "#ffffff #15181c liso #ffffff #ffffff", "sao-paulo-sp": "#ffffff #d01f2d faixas #ffffff #ffffff",
  // Série B
  "crb-al": "#d01f2d #ffffff liso #ffffff #d01f2d", "ceara-ce": "#15181c #ffffff listras #15181c #15181c",
  "fortaleza-ce": "#1a4fa3 #d01f2d faixas #1a4fa3 #1a4fa3", "atletico-go": "#c8202f #15181c faixas #ffffff #c8202f",
  "goias-go": "#0c7a45 #ffffff liso #ffffff #0c7a45", "vila-nova-go": "#d01f2d #ffffff liso #ffffff #d01f2d",
  "america-mg": "#0c7a45 #15181c listras #15181c #15181c", "athletic-mg": "#15181c #ffffff listras #15181c #15181c",
  "cuiaba-mt": "#f0c020 #0c6b43 liso #0c6b43 #f0c020", "nautico-pe": "#d01f2d #ffffff listras #ffffff #d01f2d",
  "sport-pe": "#c8202f #15181c faixas #15181c #15181c", "londrina-pr": "#58aee0 #ffffff listras #ffffff #58aee0",
  "operario-pr": "#15181c #ffffff listras #15181c #15181c", "juventude-rs": "#0f8a4a #ffffff listras #ffffff #0f8a4a",
  "avai-sc": "#1f6fc4 #ffffff listras #ffffff #1f6fc4", "criciuma-sc": "#f4cf1c #15181c listras #15181c #f4cf1c",
  "botafogo-sp": "#d01f2d #15181c liso #ffffff #d01f2d", "novorizontino-sp": "#f4cf1c #15181c listras #15181c #f4cf1c",
  "ponte-preta-sp": "#ffffff #15181c diagonal #15181c #ffffff", "sao-bernardo-sp": "#f4cf1c #15181c liso #15181c #f4cf1c",
  // Série C
  "amazonas-am": "#f0c020 #15181c liso #15181c #f0c020", "floresta-ce": "#0c7a45 #ffffff liso #ffffff #0c7a45",
  "anapolis-go": "#d01f2d #ffffff listras #1a4fa3 #d01f2d", "maranhao-ma": "#1a4fa3 #d01f2d listras #ffffff #1a4fa3",
  "paysandu-pa": "#4aa3dc #ffffff listras #4aa3dc #ffffff", "botafogo-pb": "#15181c #ffffff listras #15181c #d01f2d",
  "santa-cruz-pe": "#15181c #d01f2d faixas #ffffff #15181c", "maringa-pr": "#15181c #ffffff liso #15181c #15181c",
  "volta-redonda-rj": "#f4cf1c #15181c liso #15181c #f4cf1c", "caxias-rs": "#7a1735 #3f9bd8 liso #ffffff #7a1735",
  "ypiranga-rs": "#f4cf1c #0c7a45 liso #0c7a45 #f4cf1c", "barra-sc": "#1b8a8f #ffffff liso #1b8a8f #1b8a8f",
  "brusque-sc": "#f4cf1c #d01f2d liso #0c7a45 #f4cf1c", "figueirense-sc": "#15181c #ffffff listras #15181c #15181c",
  "confianca-se": "#1a4fa3 #ffffff liso #ffffff #1a4fa3", "itabaiana-se": "#1a4fa3 #d01f2d liso #ffffff #1a4fa3",
  "ferroviaria-sp": "#7a1f2e #ffffff liso #ffffff #7a1f2e", "guarani-sp": "#0c7a45 #ffffff liso #ffffff #0c7a45",
  "inter-de-limeira-sp": "#15181c #ffffff liso #15181c #15181c", "ituano-sp": "#c8202f #15181c listras #15181c #c8202f",
  // Alguns da Série D
  "abc-rn": "#ffffff #15181c listras #15181c #ffffff", "america-rn": "#d01f2d #ffffff liso #ffffff #d01f2d",
  "csa-al": "#1a4fa3 #ffffff liso #ffffff #1a4fa3", "asa-al": "#15181c #ffffff listras #15181c #15181c",
  "sampaio-correa-ma": "#f4cf1c #0c7a45 listras #d01f2d #f4cf1c", "moto-club-ma": "#c8202f #15181c listras #15181c #c8202f",
  "gama-df": "#0c7a45 #ffffff liso #ffffff #0c7a45", "brasiliense-df": "#f4cf1c #ffffff liso #ffffff #f4cf1c",
  "portuguesa-sp": "#c8202f #0c7a45 liso #ffffff #c8202f", "treze-pb": "#15181c #ffffff listras #15181c #15181c",
  "joinville-sc": "#15181c #d01f2d listras #15181c #15181c", "tuna-luso-pa": "#0c7a45 #ffffff liso #ffffff #0c7a45",
};

(function () {
  const BFC = window.BFC || (window.BFC = {});
  const PALETA = ["#d01f2d", "#1a4fa3", "#0c7a45", "#f4cf1c", "#15181c", "#4aa3dc", "#7a1735", "#e0711c", "#ffffff"];
  const PADROES = ["liso", "liso", "listras", "faixas"];

  const hash = (BFC.hashTexto = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; });
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (v) => "#" + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
  const mistura = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const luz = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const dist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])); };

  let serie = 0;
  BFC.kit = function (c) {
    let t = window.CORES[c.id];
    if (!t) {
      const h = hash(c.id), a = PALETA[h % 8], resto = PALETA.filter((x) => dist(x, a) > 120), b = resto[(h >>> 5) % resto.length];
      t = `${a} ${b} ${PADROES[(h >>> 9) % 4]} ${(h >>> 12) % 2 ? b : a} ${a}`;
    }
    const [c1, c2, padrao, calcao, meiao] = t.split(" ");
    return { c1, c2, padrao, calcao, meiao };
  };

  // Cor que domina a camisa vista de longe
  const media = (k) => (k.padrao === "listras" || k.padrao === "faixas" ? mistura(k.c1, k.c2, 0.4) : k.c1);

  // O visitante troca de uniforme quando as camisas se confundem
  BFC.kitsDoJogo = function (casa, fora) {
    const a = BFC.kit(casa), b = BFC.kit(fora);
    if (dist(media(a), media(b)) >= 130) return [a, b];
    const c = [b.c2, "#ffffff", "#15181c", "#f4cf1c"].find((x) => dist(x, media(a)) >= 170) || "#ffffff";
    const d = dist(c, b.c1) > 120 ? b.c1 : b.c2;
    return [a, { c1: c, c2: d, padrao: "liso", calcao: c, meiao: c }];
  };

  // Cor do clube legível sobre o painel escuro, e a cor do texto em cima dela
  BFC.corVisivel = function (cor) {
    let c = cor;
    for (let i = 0; i < 12 && contraste(c, "#121c26") < 3.2; i++) c = mistura(c, "#ffffff", 0.12);
    return c;
  };
  BFC.textoSobre = (cor) => (contraste(cor, "#0a1118") >= contraste(cor, "#ffffff") ? "#0a1118" : "#ffffff");

  // Duas cores do jogo para placar, barras e gráficos
  BFC.coresDoJogo = function (casa, fora) {
    const [a, b] = BFC.kitsDoJogo(casa, fora);
    const x = BFC.corVisivel(a.c1);
    let y = BFC.corVisivel(b.c1);
    if (dist(x, y) < 90) y = BFC.corVisivel(b.c2);
    if (dist(x, y) < 90) y = dist(x, "#4aa3dc") > 90 ? "#4aa3dc" : "#f4cf1c";
    return [x, y];
  };

  BFC.KIT_GOLEIRO = { c1: "#f08a1d", c2: "#15181c", padrao: "liso", calcao: "#f08a1d", meiao: "#f08a1d" };

  // Camisa vista de costas, com o número
  BFC.camisa = function (k, num, tam = 44) {
    const id = `cam${serie++}`, forma = "M22 6 Q32 13 42 6 L52 10 L62 24 L52 31 L49 27 V58 H15 V27 L12 31 L2 24 L12 10 Z";
    const desenho = k.padrao === "listras" ? [16, 26, 36, 46].map((x) => `<rect x="${x - 1}" width="4.5" height="64" fill="${k.c2}"/>`).join("")
      : k.padrao === "faixas" ? [14, 30, 46].map((y) => `<rect y="${y}" width="64" height="7" fill="${k.c2}"/>`).join("")
      : k.padrao === "diagonal" ? `<path d="M10 4 L20 4 L56 58 L46 58 Z" fill="${k.c2}"/>` : `<path d="M22 6 Q32 13 42 6 L45 7 Q32 18 19 7 Z M2 24 L12 31 L14 28 L4 21 Z M62 24 L52 31 L50 28 L60 21 Z" fill="${k.c2}"/>`;
    return `<svg class="camisa-svg" width="${tam}" height="${tam}" viewBox="0 0 64 62" aria-hidden="true"><defs><clipPath id="${id}"><path d="${forma}"/></clipPath></defs>
      <g clip-path="url(#${id})"><rect width="64" height="62" fill="${k.c1}"/>${desenho}</g>
      <path d="${forma}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linejoin="round"/>
      <text x="32" y="45" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="25" fill="${BFC.textoSobre(k.c1)}" stroke="${k.c1}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${num ?? ""}</text></svg>`;
  };

  // Escudos redondos cuja imagem veio com fundo branco: o recorte tira os cantos
  const FUNDO_BRANCO = new Set(["chapada-mt", "river-rr", "andraus-pr", "aruc-df", "maguary-pe"]);

  // Escudo real quando há imagem em data/brasil/escudos; senão, um genérico com as cores e as iniciais do clube
  BFC.escudo = function (c, tam = 48) {
    const real = window.ESCUDOS?.[c.id];
    if (real) return `<img class="escudo-svg escudo-real${FUNDO_BRANCO.has(c.id) ? " redondo" : ""}" width="${tam}" height="${Math.round(tam * 74 / 64)}" src="data/brasil/escudos/${real}" alt="" decoding="async">`;
    const k = BFC.kit(c), id = `esc${serie++}`, sigla = c.nomeCurto.normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
    const forma = "M32 2 L60 9 V38 C60 55 46 66 32 72 C18 66 4 55 4 38 V9 Z";
    const desenho = k.padrao === "listras" ? [10, 26, 42].map((x) => `<rect x="${x}" width="8" height="74" fill="${k.c2}"/>`).join("")
      : k.padrao === "faixas" ? [8, 48].map((y) => `<rect y="${y}" width="64" height="9" fill="${k.c2}"/>`).join("")
      : k.padrao === "diagonal" ? `<path d="M-4 2 L10 -6 L72 60 L58 72 Z" fill="${k.c2}"/>` : `<rect y="54" width="64" height="22" fill="${k.c2}"/>`;
    return `<svg class="escudo-svg" width="${tam}" height="${Math.round(tam * 74 / 64)}" viewBox="0 0 64 74" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${forma}"/></clipPath><linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient></defs>
      <g clip-path="url(#${id})"><rect width="64" height="74" fill="${k.c1}"/>${desenho}<rect y="24" width="64" height="24" fill="${k.c1}"/>
      <rect width="64" height="74" fill="url(#${id}l)"/></g>
      <path d="${forma}" fill="none" stroke="#dfe6ea" stroke-width="2.5"/>
      <text x="32" y="43" text-anchor="middle" font-family="'Barlow Condensed',sans-serif" font-weight="700" font-size="21" fill="${BFC.textoSobre(k.c1)}">${sigla}</text></svg>`;
  };
})();
