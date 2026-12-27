// Bastidores FC — uso privado, estudo. Não distribuir.
// Luz da partida ao vivo, desenhada sobre o campo: a bola com rastro, os passes que ficam acesos por um instante,
// a rede entre os jogadores de quem tem a bola e a explosão de pontos no gol. Só decoração; o jogo não depende dela.
// Só trabalha enquanto algo se move e nunca mede a página durante a animação.
(function () {
  const BFC = window.BFC || (window.BFC = {});
  const MARGEM = 0.045, TAU = Math.PI * 2;
  // Mesma curva das transições das fichas no CSS: cubic-bezier(0.4, 0, 0.3, 1)
  const curva = (x1, y1, x2, y2) => { const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3; return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; f(x1, x2, m) < x ? (a = m) : (b = m); } return f(y1, y2, (a + b) / 2); }; };
  const anda = curva(0.4, 0, 0.3, 1), rola = curva(0.3, 0.6, 0.4, 1);

  // campo: a caixa .campo2d. cores: [casa, fora]. Devolve null se não der para desenhar.
  BFC.campoLuz = function (campo, cores) {
    const tela = document.createElement("canvas"), g = tela.getContext("2d");
    if (!g) return null;
    const quieto = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    tela.className = "campo-luz"; tela.setAttribute("aria-hidden", "true");
    tela.style.cssText = `left:${-MARGEM * 100}%;top:${-MARGEM * 100}%;width:${100 + MARGEM * 200}%;height:${100 + MARGEM * 200}%`;
    campo.classList.add("com-luz"); campo.append(tela);
    const palco = campo.closest(".vivo-palco");
    let L = 0, A = 0, px = 1, nota = 1, pedido = 0, ate = 0, antes = 0, n = 0, soma = 0;
    const X = (x) => (x / 100 + MARGEM) / (1 + 2 * MARGEM) * L, Y = (y) => (y / 100 + MARGEM) / (1 + 2 * MARGEM) * A;
    const bola = { x: 50, y: 50, dx: 50, dy: 50, px: 50, py: 50, t0: 0, dur: 1 };
    let passes = [], faiscas = [], ondas = [], rastro = [], dono = null, elos = [], ligou = 0;
    const fichas = [...campo.querySelectorAll(".jog")].map((el) => ({ el, lado: el.classList.contains("l0") ? 0 : 1, l: "", t: "", x: 0, y: 0, fx: 0, fy: 0, dx: 0, dy: 0, t0: -1e9 }));

    // Um brilho pronto por cor: desenhar uma imagem custa bem menos que sombra ou degradê a cada quadro
    const brilhos = new Map();
    const brilho = (cor) => {
      if (!brilhos.has(cor)) {
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const q = c.getContext("2d"), d = q.createRadialGradient(32, 32, 0, 32, 32, 32);
        d.addColorStop(0, cor); d.addColorStop(0.25, cor); d.addColorStop(1, "transparent");
        q.globalAlpha = 0.85; q.fillStyle = d; q.fillRect(0, 0, 64, 64); brilhos.set(cor, c);
      }
      return brilhos.get(cor);
    };
    const ponto = (cor, x, y, r) => g.drawImage(brilho(cor), x - r, y - r, r * 2, r * 2);

    function medir() {
      L = tela.clientWidth; A = tela.clientHeight;
      if (!L || !A) return;
      px = Math.min(window.devicePixelRatio || 1, 1.5) * nota;
      tela.width = Math.round(L * px); tela.height = Math.round(A * px);
      acordar(200);
    }

    function lerFichas(agora) {
      for (const f of fichas) {
        const { left, top } = f.el.style;
        if (left !== f.l || top !== f.t) {
          const primeira = !f.l;
          f.l = left; f.t = top; f.dx = parseFloat(left); f.dy = parseFloat(top);
          f.fx = primeira ? f.dx : f.x; f.fy = primeira ? f.dy : f.y; f.t0 = primeira ? -1e9 : agora;
        }
        const k = quieto() ? 1 : anda((agora - f.t0) / 700);
        f.x = f.fx + (f.dx - f.fx) * k; f.y = f.fy + (f.dy - f.fy) * k;
      }
    }
    // Cada jogador do time com a bola se liga aos dois companheiros mais próximos
    function ligar() {
      const t = fichas.filter((f) => f.lado === dono && !f.el.classList.contains("saiu")), feito = new Set();
      elos = [];
      for (const a of t) for (const { b } of t.filter((b) => b !== a).map((b) => ({ b, d: Math.hypot((a.dx - b.dx) * 1.54, a.dy - b.dy) })).sort((p, q) => p.d - q.d).slice(0, 2)) {
        const k = [t.indexOf(a), t.indexOf(b)].sort().join("-");
        if (!feito.has(k)) { feito.add(k); elos.push([a, b]); }
      }
    }

    function desenhar(agora, dt) {
      g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, L, A);
      lerFichas(agora);
      g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      const u = L / 900;
      if (dono !== null) {
        ligar();
        g.strokeStyle = cores[dono]; g.lineWidth = 1.2; g.globalAlpha = 0.42 * Math.min(1, (agora - ligou) / 350 + 0.2);
        g.beginPath(); for (const [a, b] of elos) { g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); } g.stroke();
      }
      const k = Math.min(1, (agora - bola.t0) / bola.dur), e = rola(k);
      bola.x = bola.px + (bola.dx - bola.px) * e; bola.y = bola.py + (bola.dy - bola.py) * e;
      passes = passes.filter((p) => agora - p.t0 < p.vida);
      for (const p of passes) {
        const q = Math.min(1, (agora - p.t0) / p.dur), s = rola(q), some = 1 - (agora - p.t0) / p.vida, x = p.x0 + (p.x1 - p.x0) * s, y = p.y0 + (p.y1 - p.y0) * s;
        g.strokeStyle = p.cor; g.beginPath(); g.moveTo(X(p.x0), Y(p.y0)); g.lineTo(X(x), Y(y));
        g.globalAlpha = some * 0.22; g.lineWidth = p.chute ? 11 * u + 3 : 6 * u + 2; g.stroke();
        g.globalAlpha = some * 0.9; g.lineWidth = p.chute ? 2.6 : 1.5; g.stroke();
        g.globalAlpha = some * 0.8; ponto(p.cor, X(p.x0), Y(p.y0), 7);
      }
      // Rastro e bola
      if (!quieto()) { rastro.push([bola.x, bola.y, agora]); rastro = rastro.filter((r) => agora - r[2] < 260); } else rastro = [];
      for (let i = 1; i < rastro.length; i++) {
        const f = 1 - (agora - rastro[i][2]) / 260; g.globalAlpha = f * 0.8; g.strokeStyle = "#ffd23f"; g.lineWidth = 1 + f * 6 * Math.max(0.6, u);
        g.beginPath(); g.moveTo(X(rastro[i - 1][0]), Y(rastro[i - 1][1])); g.lineTo(X(rastro[i][0]), Y(rastro[i][1])); g.stroke();
      }
      // A ficha tem o tamanho dela na tela; a bola fica no canto dela, como sempre
      const cx = X(bola.x) + (bola.chute ? 0 : 11), cy = Y(bola.y) + (bola.chute ? 0 : 11);
      g.globalAlpha = 0.75; ponto("#ffd23f", cx, cy, 17);
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#fff"; g.beginPath(); g.arc(cx, cy, 5.2, 0, TAU); g.fill(); g.strokeStyle = "#0a1420"; g.lineWidth = 1.2; g.stroke();
      // Gol: ondas e pontos que se espalham pelo campo
      g.globalCompositeOperation = "lighter";
      ondas = ondas.filter((o) => agora - o.t0 < o.vida);
      for (const o of ondas) {
        const q = (agora - o.t0) / o.vida; if (q < 0) continue;
        g.globalAlpha = (1 - q) ** 1.5 * o.forca; g.strokeStyle = o.cor; g.lineWidth = 1 + 5 * (1 - q); g.beginPath(); g.arc(X(o.x), Y(o.y), (1 - (1 - q) ** 2) * o.r * L, 0, TAU); g.stroke();
      }
      faiscas = faiscas.filter((f) => (f.v -= dt / f.dura) > 0);
      const freio = Math.exp(-dt * 2.1);
      for (const f of faiscas) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= freio; f.vy *= freio; g.globalAlpha = Math.min(1, f.v * 1.6); ponto(f.cor, f.x, f.y, f.r); }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }

    function quadro(agora) {
      pedido = 0;
      if (!tela.isConnected) { obs.disconnect(); return; }
      const dt = Math.max(0, (agora - antes) / 1000); antes = agora;
      // Aparelho lento: menos resolução
      if (dt < 0.15) { n++; soma += dt; if (n >= 60) { if (soma / n > 0.021 && nota > 0.6) { nota *= 0.75; medir(); } n = soma = 0; } }
      const avista = L && A && (!palco || !palco.dataset.visao || palco.dataset.visao === "campo");
      if (avista) desenhar(agora, Math.min(dt, 0.05)); else passes = [], faiscas = [], ondas = [];
      if (agora < ate || passes.length || faiscas.length || ondas.length) pedido = requestAnimationFrame(quadro);
    }
    // Mantém a animação por mais ms; depois ela para sozinha, com o último quadro na tela
    function acordar(ms) {
      ate = Math.max(ate, performance.now() + ms);
      if (!pedido) { antes = performance.now(); n = soma = 0; pedido = requestAnimationFrame(quadro); }
    }
    const obs = new ResizeObserver(medir);
    obs.observe(campo); medir();

    return {
      bola(x, y, modo, seg) {
        const agora = performance.now(), dist = Math.hypot(x - bola.x, y - bola.y), chute = modo === "chute";
        Object.assign(bola, { px: bola.x, py: bola.y, dx: x, dy: y, t0: agora, dur: Math.max(1, seg * 1000), chute });
        if (dono !== null && dist > 1.5 && !quieto()) passes.push({ x0: bola.x, y0: bola.y, x1: x, y1: y, t0: agora, dur: bola.dur, vida: Math.max(500, bola.dur * (chute ? 4 : 5)), cor: chute ? "#ffffff" : cores[dono], chute });
        if (passes.length > 8) passes.shift();
        acordar(Math.max(900, seg * 5000));
      },
      // Quem tem a bola (0 casa, 1 fora, null ninguém)
      dono(lado) { if (lado !== dono) { ligou = performance.now(); dono = lado; if (lado === null) elos = []; } acordar(900); },
      gol(lado) {
        const agora = performance.now(), x = lado === 0 ? 100 : 0, dir = lado === 0 ? -1 : 1, cor = cores[lado];
        if (quieto() || !L) return;
        for (let i = 0; i < 4; i++) ondas.push({ x, y: 50, t0: agora + i * 170, vida: 1500, r: 0.75 - i * 0.12, forca: 0.8 - i * 0.15, cor: i % 2 ? "#ffd23f" : cor });
        for (let i = 0; i < 170; i++) { const a = (Math.random() - 0.5) * 2.9, v = (0.12 + Math.random() ** 1.6 * 1.25) * L; faiscas.push({ x: X(x), y: Y(50 + (Math.random() - 0.5) * 9), vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, r: 2 + Math.random() * 5, v: 1, dura: 0.9 + Math.random() * 1.3, cor: i % 3 ? cor : i % 2 ? "#ffd23f" : "#ffffff" }); }
        acordar(2600);
      },
      acordar,
    };
  };
})();
