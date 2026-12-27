// Bastidores FC — uso privado, estudo. Não distribuir.
// Panorama do estádio em 3D (WebGL, com Three.js em vendor/three) para o Início e a aba Clube. Só decoração:
// não altera o jogo nem consome sorteios do motor. Sem WebGL, a caixa fica com o fundo definido no CSS.
(function () {
  const BFC = window.BFC || (window.BFC = {});
  const T = window.THREE;
  const C = (BFC.cena3d = { montar: () => false });
  if (!T) return;

  const reduzido = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const GOL = { l: 10, a: 3.6, f: 2.8 }; // maior que o real, para aparecer de longe
  const sorteio = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  let rend, cena, cam, sol, relogio, quadro = 0, falhou = false;
  let atual = null;                 // tela montada agora
  let estadio = null, chaveEstadio = "";
  let tempo = 0;
  const uTempo = { value: 0 }, uAgito = { value: 0.12 };

  // ---------- Materiais e texturas ----------

  const mats = new Map();
  const mat = (cor, rug = 0.8) => {
    const k = cor + rug;
    if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: cor, roughness: rug }));
    return mats.get(k);
  };

  function tela(l, a, desenhar) {
    const c = document.createElement("canvas");
    c.width = l; c.height = a;
    desenhar(c.getContext("2d"), l, a);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = rend ? Math.min(8, rend.capabilities.getMaxAnisotropy()) : 4;
    return t;
  }

  // ---------- Estádio ----------

  const PELES = ["#f0c8a4", "#d9a47c", "#b57b52", "#8a5a3a", "#5f3d28"];

  // Contorno da primeira fila: oval { a, b, n } ou retângulo de cantos redondos { a, b, r }, em N trechos iguais.
  // Cada ponto traz a normal para fora; afastar pela normal dá as filas, a fachada e a cobertura.
  function contorno(f, N) {
    const fino = [], M = 1600;
    if (f.r) {
      const { a, b, r } = f, u = f.ro ?? r, q = Math.PI / 2, raios = [r, u, u, r], lados = [[a, -(b - r), 0, 2 * (b - r)], [a - r, b, 1, 2 * a - r - u], [-a, b - u, 2, 2 * (b - u)], [-(a - u), -b, 3, 2 * a - r - u]]; // ro: raio das curvas do lado O
      const C0 = [[a - r, b - r], [-(a - u), b - u], [-(a - u), -(b - u)], [a - r, -(b - r)]], dir = [[0, 1], [-1, 0], [0, -1], [1, 0]], nor = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      lados.forEach(([x, z, k, c]) => {
        for (let i = 0; i < 260; i++) fino.push({ x: x + dir[k][0] * c * i / 260, z: z + dir[k][1] * c * i / 260, nx: nor[k][0], nz: nor[k][1] });
        for (let i = 0; i < 140; i++) { const g = k * q + (i / 140) * q; fino.push({ x: C0[k][0] + Math.cos(g) * raios[k], z: C0[k][1] + Math.sin(g) * raios[k], nx: Math.cos(g), nz: Math.sin(g) }); }
      });
    } else for (let i = 0; i < M; i++) {
      const t = (i / M) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / f.n, x = f.a * Math.sign(c) * Math.abs(c) ** e, z = f.b * Math.sign(s) * Math.abs(s) ** e;
      const gx = Math.sign(x) * Math.abs(x / f.a) ** (f.n - 1) / f.a, gz = Math.sign(z) * Math.abs(z / f.b) ** (f.n - 1) / f.b, l = Math.hypot(gx, gz);
      fino.push({ x, z, nx: gx / l, nz: gz / l });
    }
    fino.push(fino[0]);
    const ac = [0];
    for (let i = 1; i < fino.length; i++) ac.push(ac[i - 1] + Math.hypot(fino[i].x - fino[i - 1].x, fino[i].z - fino[i - 1].z));
    const tot = ac[ac.length - 1], sai = [];
    for (let i = 0, j = 0; i < N; i++) {
      const alvo = (i / N) * tot;
      while (ac[j + 1] < alvo) j++;
      const t = (alvo - ac[j]) / (ac[j + 1] - ac[j] || 1), p = fino[j], q = fino[j + 1], nx = p.nx + (q.nx - p.nx) * t, nz = p.nz + (q.nz - p.nz) * t, l = Math.hypot(nx, nz);
      sai.push({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, nx: nx / l, nz: nz / l, i });
    }
    sai.push({ ...sai[0], i: N });
    return sai;
  }
  // "S", "N", "L", "O" para os lados e dois lados para uma curva ("SL")
  const ladoDe = (q, f) => { if (q.l) return q.l; const m = f.r ? 0.985 : 0.75; return q.nz > m ? "S" : q.nz < -m ? "N" : q.nx > m ? "L" : q.nx < -m ? "O" : (q.nz > 0 ? "S" : "N") + (q.nx > 0 ? "L" : "O"); };
  function serve(onde, lado) { return onde === "tudo" || (lado.length === 1 ? onde.includes(lado) : onde.includes("c") && onde.includes(lado[0]) && onde.includes(lado[1])); }
  // Pedaços seguidos do contorno que passam no teste
  function pedacos(cam, teste) {
    const n = cam.length - 1, ok = cam.slice(0, n).map(teste), ini = ok.indexOf(false);
    if (ini < 0) return [cam];
    const sai = []; let run = [];
    for (let k = 1; k <= n; k++) { const i = (ini + k) % n; if (ok[i]) run.push(cam[i]); else { if (run.length > 1) sai.push(run); run = []; } }
    return sai;
  }

  // Arrasta um perfil [distância, altura] pelo caminho. perfil e cor podem variar ao longo dele: perfil(q), cor(trecho, q).
  function varrer(cam, perfil, cor, liso) {
    const p = [], c = [], idx = [], k3 = new T.Color(), f = typeof perfil === "function" ? perfil : () => perfil, cc = new Map();
    const tinta = (x) => { if (!cc.has(x)) { k3.set(x); cc.set(x, [k3.r, k3.g, k3.b]); } return cc.get(x); };
    const perfis = cam.map(f), n = perfis[0].length;
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < cam.length - 1; i++) {
      const o = p.length / 3, t = tinta(typeof cor === "function" ? cor(k, cam[i]) : cor[k % cor.length]);
      for (const [j, m] of [[i, k], [i, k + 1], [i + 1, k], [i + 1, k + 1]]) { const q = cam[j], [d, h] = perfis[j][m]; p.push(q.x + q.nx * d, h, q.z + q.nz * d); c.push(...t); }
      idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (liso) { // normais iguais nos vértices repetidos, para superfícies curvas sem facetas
      const nm = g.attributes.normal, m = new Map();
      for (let i = 0; i < p.length; i += 3) { const ch = `${p[i].toFixed(2)},${p[i + 1].toFixed(2)},${p[i + 2].toFixed(2)}`, v = m.get(ch) || [0, 0, 0, []]; v[0] += nm.array[i]; v[1] += nm.array[i + 1]; v[2] += nm.array[i + 2]; v[3].push(i); m.set(ch, v); }
      for (const [x, y, z, l] of m.values()) { const q = Math.hypot(x, y, z) || 1; for (const i of l) { nm.array[i] = x / q; nm.array[i + 1] = y / q; nm.array[i + 2] = z / q; } }
    }
    return g;
  }
  // Fecha a ponta de uma arquibancada que não dá a volta
  function tampa(q, perfil, cor) {
    const p = [], idx = [], c = new T.Color(cor), k = [];
    perfil.forEach(([d, h]) => { p.push(q.x + q.nx * d, h, q.z + q.nz * d, q.x + q.nx * d, 0, q.z + q.nz * d); k.push(c.r, c.g, c.b, c.r, c.g, c.b); });
    for (let i = 0; i < perfil.length - 1; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(k, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // Peças iguais em volta (nervuras, pilares, costelas): poli é o recorte em [distância, altura]
  function laminas(pontos, poli, esp, cor) {
    const f = new T.Shape(poli.map(([x, y]) => new T.Vector2(x, y))), g = new T.ExtrudeGeometry(f, { depth: esp, bevelEnabled: false }); g.translate(0, 0, -esp / 2);
    const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: cor }), pontos.length), o = new T.Object3D();
    pontos.forEach((q, i) => { o.position.set(q.x, 0, q.z); o.rotation.y = Math.atan2(-q.nz, q.nx); o.scale.x = Math.hypot(q.nx, q.nz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.frustumCulled = false;
    return m;
  }

  function gramado() {
    const E = 18, M = 4;
    return tela((105 + 2 * M) * E, (68 + 2 * M) * E, (g, l, a) => {
      const r = sorteio(7);
      for (let i = -1; i < 21; i++) { g.fillStyle = i & 1 ? "#3c8f45" : "#327f3c"; g.fillRect((M + i * 5.25) * E, 0, 5.25 * E + 1, a); }
      for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,190,.05)" : "rgba(0,30,0,.08)"; g.fillRect(r() * l, r() * a, 2, 5); }
      for (const x of [6, 99]) for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(120,100,50,.07)"; g.beginPath(); g.arc((M + x + (r() - 0.5) * 7) * E, (M + 34 + (r() - 0.5) * 13) * E, r() * 14, 0, 7); g.fill(); }
      g.translate(M * E, M * E); g.scale(E, E);
      g.strokeStyle = g.fillStyle = "rgba(250,255,250,.92)"; g.lineWidth = 0.17;
      const ret = (x, y, w, h) => g.strokeRect(x, y, w, h);
      const arco = (x, y, q, i, f) => { g.beginPath(); g.arc(x, y, q, i, f); g.stroke(); };
      ret(0, 0, 105, 68); g.beginPath(); g.moveTo(52.5, 0); g.lineTo(52.5, 68); g.stroke();
      arco(52.5, 34, 9.15, 0, 7);
      for (const s of [0, 1]) {
        const x = (d) => (s ? 105 - d : d);
        ret(Math.min(x(0), x(16.5)), 13.84, 16.5, 40.32); ret(Math.min(x(0), x(5.5)), 24.84, 5.5, 18.32);
        const q = Math.acos(5.5 / 9.15);
        s ? arco(94, 34, 9.15, Math.PI - q, Math.PI + q) : arco(11, 34, 9.15, -q, q);
        g.beginPath(); g.arc(x(11), 34, 0.28, 0, 7); g.fill();
      }
      g.beginPath(); g.arc(52.5, 34, 0.32, 0, 7); g.fill();
      for (const [x, y, i] of [[0, 0, 0], [105, 0, 1], [105, 68, 2], [0, 68, 3]]) arco(x, y, 1, i * Math.PI / 2, (i + 1) * Math.PI / 2);
    });
  }

  function trave(lado) {
    const g = new T.Group(), b = mat("#f7f9fa", 0.35), r = 0.1;
    const tubo = (c, x, y, z, eixo) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, c, 10), b); m.position.set(x, y, z); if (eixo === "z") m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); };
    tubo(GOL.a, 0, GOL.a / 2, -GOL.l / 2); tubo(GOL.a, 0, GOL.a / 2, GOL.l / 2); tubo(GOL.l + 0.2, 0, GOL.a, 0, "z");
    const malha = tela(64, 64, (c) => { c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 6; c.strokeRect(0, 0, 64, 64); });
    malha.wrapS = malha.wrapT = T.RepeatWrapping;
    const rede = new T.Group();
    const painel = (pts, u, v) => {
      const q = new T.BufferGeometry();
      q.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3));
      q.setAttribute("uv", new T.Float32BufferAttribute([0, 0, u, 0, 0, v, u, v], 2));
      q.setIndex([0, 1, 2, 1, 3, 2]);
      rede.add(new T.Mesh(q, new T.MeshBasicMaterial({ map: malha, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })));
    };
    const L = GOL.l / 2, f = GOL.f, a = GOL.a, t = f * 0.45, n = 2.6;
    painel([[f, 0, -L], [f, 0, L], [t, a, -L], [t, a, L]], GOL.l * n, a * n);
    painel([[t, a, -L], [t, a, L], [0, a, -L], [0, a, L]], GOL.l * n, t * n);
    for (const z of [-L, L]) painel([[0, 0, z], [f, 0, z], [0, a, z], [t, a, z]], f * n, a * n);
    g.add(rede); g.rede = rede;
    g.position.x = lado === 0 ? -52.5 : 52.5; if (lado === 0) g.scale.x = -1;
    return g;
  }

  let luzTex = null;
  function brilho(x, y, z, tam, cor = "#dfeaff", op = 0.9) {
    luzTex = luzTex || tela(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.15, "rgba(255,255,255,.65)"); r.addColorStop(0.45, "rgba(255,255,255,.13)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: luzTex, color: cor, blending: T.AdditiveBlending, transparent: true, opacity: op, depthWrite: false, fog: false }));
    s.position.set(x, y, z); s.scale.setScalar(tam);
    return s;
  }

  function construirEstadio(o) {
    const g = new T.Group(), rnd = sorteio(BFC.hashTexto(o.chave)), F = window.formaDoEstadio(o.id || o.chave, o.capacidade), base = F.base, casa = o.kitCasa, fora = o.kitFora;
    // O tamanho do jogo muda com as obras: mais ou menos filas que o estádio real
    const fator = lim(o.capacidade / F.cap, 0.75, 1.35), std = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    const doClube = BFC.corVisivel(casa.c1), tom = (c) => (c === "clube" ? doClube : c), escurecer = (c, v) => "#" + new T.Color(c).lerp(new T.Color("#20262b"), v).getHexString();
    const cam = contorno(base, 168), lado = (q) => ladoDe(q, base);
    g.noite = new T.Group(); g.add(g.noite); g.led = []; g.bairro = []; g.pisos = [];
    const poe = (geo, m = std, sombra = true) => { const x = new T.Mesh(geo, m); x.castShadow = sombra; x.receiveShadow = true; g.add(x); return x; };

    // ---- Arquibancadas ----
    const usados = F.setores.filter((s) => s.onde !== "resto").map((s) => s.onde), lugaresDe = [], medidas = {};
    for (const s of F.setores) {
      const trechos = pedacos(cam, (q) => { const l = lado(q); return s.onde === "resto" ? !usados.some((u) => serve(u, l)) && (!s.so || l === s.so) : serve(s.onde, l); });
      const cores = s.cor.map(tom), escuras = cores.map((c) => escurecer(c, 0.22)), bloco = s.bloco || 6;
      const perfil = [[0, 0], [0, 1.2]], tipo = ["muro"], filas = [];
      let d = 0, h = 1.2;
      s.aneis.forEach((a, k) => {
        if (k) { perfil.push([d, h + a.vao]); tipo.push("vao"); h += a.vao; }
        const n = Math.max(4, Math.round(a.f * fator));
        for (let i = 0; i < n; i++) { filas.push([d + 0.45, h]); d += 0.85; perfil.push([d, h]); tipo.push("piso"); h += a.s; perfil.push([d, h]); tipo.push("assento"); }
      });
      d += 1.4; perfil.push([d, h]); tipo.push("borda"); perfil.push([d, h + 1.1]); tipo.push("borda");
      const topo = h + 1.1, qual = (q) => (s.mistura ? BFC.hashTexto(`${q.i}`) % cores.length : Math.floor(q.i / bloco) % cores.length);
      const muro = (s.muro || ["#c3c5c4", "#3d444b"]).map(tom), corDe = (k, q) => (tipo[k] === "assento" ? cores[s.mistura ? (q.i * 7 + k * 5 + ((q.i * k) % 3)) % cores.length : qual(q)] : tipo[k] === "piso" ? escuras[s.mistura ? (q.i * 5 + k * 3) % cores.length : qual(q)] : tipo[k] === "vao" ? "#59636b" : "#a3a9ad");
      for (const t of trechos) {
        poe(varrer(t, perfil, corDe));
        // Muro de fora com andares de janelas
        const fora_ = [], cf = []; for (let y = 0; y < topo - 0.5; y += 4.2) { fora_.push([d, y], [d, Math.min(topo, y + 1.7)]); cf.push(muro[0], muro[1]); } fora_.push([d, topo]);
        poe(varrer(t, fora_, cf));
        if (t !== cam) { poe(tampa(t[0], perfil, "#8b9298")); poe(tampa(t[t.length - 1], perfil, "#8b9298")); }
        lugaresDe.push([t, filas]);
        for (const q of t) { const l = lado(q), m = (medidas[l] = medidas[l] || { d: 0, h: 0 }); m.d = Math.max(m.d, d); m.h = Math.max(m.h, topo); }
      }
    }
    const maior = (onde) => { const l = Object.entries(medidas).filter(([k]) => onde === "tudo" || serve(onde, k)).map(([, m]) => m); return { d: Math.max(...l.map((m) => m.d)), h: Math.max(...l.map((m) => m.h)) }; };
    const geral = maior("tudo"), fundo = geral.d;

    // ---- Coberturas ----
    // Contorno repartido pela borda de fora: listras, painéis e nervuras saem com a mesma largura nas curvas
    const quina = (n) => contorno({ a: base.a + fundo, b: base.b + fundo, r: 0.5 }, n).map((q) => {
      const x = lim(q.x, -base.a, base.a), z = lim(q.z, -base.b, base.b), l = ladoDe(q, { r: 1 });
      return { x, z, nx: (q.x - x) / fundo, nz: (q.z - z) / fundo, i: q.i, l: l.length === 1 ? l : l[0] };
    });
    const porFora = (n) => (base.quina ? quina(n) : base.r ? contorno({ a: base.a + fundo, b: base.b + fundo, r: base.r + fundo, ro: (base.ro ?? base.r) + fundo }, n).map((q) => ({ ...q, x: q.x - q.nx * fundo, z: q.z - q.nz * fundo })) : contorno(base, n));
    const espacados = (onde, n) => porFora(n).slice(0, n).filter((q) => serve(onde, lado(q)));
    for (const k of F.cobertura || []) {
      const m = maior(k.onde), N = k.gomos ? k.gomos * 4 : 168, ini = k.ini * (0.6 + 0.4 * fator), fim = k.fim ? k.fim * fator : m.d + k.sobra, meio = (ini + fim) / 2, [hi, hm, he] = k.h.map((x) => x + m.h), e = k.esp || 0.7;
      const onda = (q) => (k.dobra ? Math.abs(((q.i % 4) / 4) - 0.5) * 2 * k.dobra : 0), cor = k.cor;
      for (const t of pedacos(porFora(N), (q) => serve(k.onde, lado(q)))) {
        const cima = (q) => { const w = onda(q); return [[ini, hi - e], [ini, hi + w * 0.4], [(ini + meio) / 2, (hi + hm) / 2 + 0.5 + w], [meio, hm + 0.6 + w], [(meio + fim) / 2, (hm + he) / 2 + 0.7 + w], [fim, he + w * 0.4], [fim, he - e]]; };
        poe(varrer(t, cima, (x, q) => (x === 0 || x === 5 ? escurecer(cor[0], 0.12) : cor[k.gomos ? Math.floor(q.i / (k.planas ? 2 : 4)) % cor.length : 0]), !k.gomos));
        poe(varrer(t, [[fim, he - e], [meio, hm - e], [ini, hi - e]], ["#8f9aa2", "#aab4bb"]), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: "#39434c" }), false);
        g.noite.add(new T.Mesh(varrer(t, [[ini - 0.06, hi - e - 0.1], [ini - 0.06, hi - e + 0.3]], ["#fff"]), new T.MeshBasicMaterial({ color: "#f6faff", side: T.DoubleSide })));
      }
      const faixa = espacados(k.onde, 40); faixa.forEach((q, i) => { if (i % 2) g.noite.add(brilho(q.x + q.nx * ini, hi - e, q.z + q.nz * ini, 11, "#e6efff", 0.5)); });
      if (k.nervuras) poe2(laminas(espacados(k.onde, k.nervuras.n), [[ini, hi], [meio, hm + 0.6], [fim, he], [fim, he + 0.5], [meio, hm + 0.6 + k.nervuras.alt], [ini, hi + 0.4]], 0.35, k.nervuras.cor));
      if (k.pilares) poe2(laminas(espacados(k.pilares, 72), [[m.d + 0.2, 0], [m.d + 0.9, 0], [m.d + 0.9, he], [m.d + 0.2, he]], 0.6, "#c9ced1"));
    }
    function poe2(x) { x.castShadow = true; g.add(x); }

    // ---- Fachadas ----
    let externo = fundo + Math.max(0, ...(F.cobertura || []).map((k) => k.sobra || 0));
    const fa = F.fachada, H = geral.h, D = fundo;
    if (fa) {
      const onde = fa.onde || "tudo", N = (fa.n || 40) * 4, ct = () => pedacos(porFora(N), (q) => serve(onde, lado(q))), alterna = (q, m) => fa.cor[Math.floor(q.i / m) % fa.cor.length];
      if (fa.tipo === "costelas") {
        poe(varrer(cam, [[D + 0.1, 0], [D + 0.1, H * 0.3], [D + 0.1, H * 0.36], [D + 0.1, H * 0.66], [D + 0.1, H * 0.72], [D + 0.1, H + 3]], [fa.cor[1], fa.cor[0], fa.cor[1], fa.cor[0], fa.cor[1]]));
        poe2(laminas(espacados(onde, fa.n), [[D, 0], [D + fa.pe, 0], [D + fa.boca, H + 3.4], [D, H + 3.4]], fa.fina ? 0.45 : 0.9, fa.cor[0]));
        externo = Math.max(externo, D + fa.boca);
      } else if (fa.tipo === "galerias") {
        const p = [], c = []; for (let y = 0; y < H + 2; y += 5.4) { p.push([D + 0.2, y], [D + 0.2, y + 3.9], [D + 2.6, y + 3.9], [D + 2.6, y + 5.1], [D + 0.2, y + 5.3]); c.push(fa.cor[1], fa.cor[0], fa.cor[0], fa.cor[0], fa.cor[1]); }
        poe(varrer(cam, p, c)); poe2(laminas(espacados(onde, fa.n), [[D + 1.6, 0], [D + 2.9, 0], [D + 2.9, H + 4], [D + 1.6, H + 4]], 0.9, fa.cor[0]));
        externo = Math.max(externo, D + 3);
      } else if (fa.tipo === "petalas") { // Beira-Rio: folhas que sobem do chão e dobram por cima da arquibancada
        const i0 = fa.ini, w = (q) => 1 - Math.abs(((q.i % 4) / 4) - 0.5) * 2;
        for (const t of ct()) {
          poe(varrer(t, (q) => { const b = w(q) * 1.7; return [[D + 3 + b, 4], [D + 7.5 + b, H * 0.45], [D + 9 + b, H * 0.8], [D + 7 + b, H + 4 + b * 0.5], [D * 0.75, H + 8.2 + b], [D * 0.45, H + 9 + b], [i0, H + 7.5 + b * 0.6]]; }, (k, q) => fa.cor[q.i % 4 === 3 ? 1 : 0]));
          poe(varrer(t, [[i0, H + 7], [D * 0.5, H + 8], [D + 5, H + 3.4]], ["#a7b0b6", "#8f9aa2"]), std, false);
        }
        poe(varrer(cam, [[D + 0.2, 0], [D + 0.2, H + 2]], ["#7d2a30"]));
        contorno(base, 20).slice(0, 20).forEach((q) => g.noite.add(brilho(q.x + q.nx * i0, H + 6.8, q.z + q.nz * i0, 11, "#e6efff", 0.5)));
        externo = D + 10;
      } else if (fa.tipo === "listras") { // Arena MRV: casca listrada que vira cobertura
        for (const t of ct()) {
          poe(varrer(t, [[D + 4, 5], [D + 7.5, H * 0.42], [D + 8.5, H * 0.72], [D + 6.5, H + 3], [D + 1, H + 6.6], [D * 0.62, H + 7.6], [fa.ini, H + 7.4], [fa.ini, H + 5.6]], (k, q) => (k < 6 ? alterna(q, 4) : "#8d8a84"), false));
          poe(varrer(t, [[fa.ini, H + 5.6], [D + 4, H + 2]], ["#77736d"]), std, false);
        }
        poe(varrer(cam, [[D + 0.3, 0], [D + 0.3, H + 1]], ["#3a3f44"]));
        contorno(base, 20).slice(0, 20).forEach((q) => g.noite.add(brilho(q.x + q.nx * fa.ini, H + 5.6, q.z + q.nz * fa.ini, 11, "#e6efff", 0.5)));
        externo = D + 9;
      } else if (fa.tipo === "painel") {
        const y0 = fa.aberto ? H * fa.aberto : 0, ex = D + 5;
        for (const t of ct()) {
          const w = (q) => (fa.onda ? Math.sin((q.i / N) * Math.PI * 2 * 14) * fa.onda * 0.5 : 0);
          poe(varrer(t, (q) => [[ex + w(q), y0], [ex + 0.8 - w(q), (y0 + H) / 2], [ex + w(q), H + 6]], (k, q) => alterna(q, 4)));
          if (fa.vidro) poe(varrer(t, [[ex + 0.95, H * 0.16], [ex + 0.95, H * 0.62]], (k, q) => (q.i % 4 ? fa.vidro : "#dfe6ea")));
        }
        if (fa.estrutura) poe2(laminas(espacados(onde, 80), [[ex - 1, 0], [ex, 0], [ex, y0 + 1], [ex - 1, y0 + 1]], 0.6, fa.estrutura));
        externo = Math.max(externo, ex + 1);
      } else if (fa.tipo === "talude") {
        for (const t of ct()) poe(varrer(t, [[D, H - 0.6], [D + 4, H - 0.8], [D + 4 + H * 1.7, 0]], (k, q) => fa.cor[q.i % 2]));
        externo = D + 4;
      }
    }
    const raio = base.a + externo;

    // ---- Arcos sobre as coberturas (Nilton Santos) ----
    if (F.arcos) {
      const tubo = (pts, r) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 40, r, 8), new T.MeshLambertMaterial({ color: F.arcos.cor })); poe2(m); };
      const arco = (compr, alt, pos) => { const n = 14, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return pos(t * compr, 5 + alt * (1 - t * t) + (H - 5) * Math.min(1, (1 - Math.abs(t)) * 5)); }); tubo(pts, 1); };
      const zz = base.b + D * 0.42, xx = base.a + D * 0.5;
      for (const s of [-1, 1]) {
        arco(base.a * 0.98, F.arcos.lat - 10, (u, y) => [u, y, s * zz]); arco(base.b * 0.95, F.arcos.gol - 8, (u, y) => [s * xx, y, u]);
        for (let i = -6; i <= 6; i++) { const t = i / 7.2, y = 5 + (F.arcos.lat - 10) * (1 - t * t) + H - 5; for (const k of [-6, 6]) tubo([[t * base.a, y, s * zz], [t * base.a + k * 0.3, (y + H + 11) / 2, s * (zz + k * 0.6)], [t * base.a + k * 0.6, H + 11, s * (zz + k * 1.2)]], 0.16); }
      }
    }

    // ---- Iluminação ----
    if (F.luzes) {
      const refl = tela(128, 96, (c) => { c.fillStyle = "#1a2129"; c.fillRect(0, 0, 128, 96); c.fillStyle = "#fff"; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(14 + i * 25, 12 + j * 24, 9, 0, 7); c.fill(); } });
      const alto = Math.max(27, H + 13), pts = F.luzes === "borda" ? contorno(base, 12).slice(0, 12).filter((q) => Math.abs(q.nz) > 0.3) : [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ x: sx * (base.a - 4), z: sz * (base.b - 3), nx: sx * 0.7, nz: sz * 0.7 })));
      for (const q of pts) {
        const af = F.luzes === "borda" ? D - 1 : Math.max(10, D * 0.75), x = q.x + q.nx * af, z = q.z + q.nz * af;
        const poste = new T.Mesh(new T.CylinderGeometry(0.35, 0.75, alto, 8), mat("#a9b3ba")); poste.position.set(x, alto / 2, z); poste.castShadow = true; g.add(poste);
        const p = new T.Mesh(new T.PlaneGeometry(8, 6), new T.MeshBasicMaterial({ map: refl, fog: false, side: T.DoubleSide })); p.position.set(x, alto + 2, z); p.lookAt(0, 0, 0); g.add(p);
        g.noite.add(brilho(x * 0.99, alto + 2, z * 0.99, 30, "#dfeaff", 0.8));
      }
    }

    // ---- Chão de dentro, pista e entorno ----
    const placaDe = (pts, cor, y, m) => { const f = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), x = new T.Mesh(new T.ShapeGeometry(f), m || new T.MeshLambertMaterial({ color: cor })); x.rotation.x = -Math.PI / 2; x.position.y = y; x.receiveShadow = true; g.add(x); return x; };
    placaDe(cam.map((q) => [q.x + q.nx, q.z + q.nz]), F.pista || F.piso || "#2f7a3c", -0.06);
    if (F.pista || F.piso) {
      const dentro = (r) => { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 2, c = Math.cos(t); p.push([(c >= 0 ? 1 : -1) * (F.pista ? 42 : 34) + c * r, Math.sin(t) * r]); } return p; };
      placaDe(dentro(F.pista ? 40 : 44), "#2f7a3c", -0.045);
      if (F.pista) for (let k = 1; k < 7; k++) { const p = dentro(40 + k * 1.3), l = new T.LineLoop(new T.BufferGeometry().setFromPoints(p.map(([x, z]) => new T.Vector3(x, -0.02, z))), new T.LineBasicMaterial({ color: "#f3f5f5", transparent: true, opacity: 0.55 })); g.add(l); }
    }
    entorno(g, F.entorno || {}, rnd, base, externo, raio);
    if (F.letreiro) {
      const nome = o.estadio.replace(/\s*\(.*/, "").toUpperCase(), t = tela(1024, 128, (c) => { c.font = "700 104px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = "rgba(20,26,32,.85)"; c.strokeText(nome, 512, 68, 1000); c.fillStyle = "#fff"; c.fillText(nome, 512, 68, 1000); });
      for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(46, 5.75), new T.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(0, H * 0.72, s * (base.b + externo + 0.8)); if (s < 0) m.rotation.y = Math.PI; g.add(m); }
    }
    Object.assign(g, { raio, topo: H, forma: base, fundo });

    // Torcida: um corpo e uma cabeça por lugar ocupado; o visitante fica num setor do lado leste
    const lugares = [];
    for (const [p, filas] of lugaresDe) for (const [dd, hh] of filas) for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], ax = a.x + a.nx * dd, az = a.z + a.nz * dd, bx = b.x + b.nx * dd, bz = b.z + b.nz * dd, c = Math.hypot(bx - ax, bz - az), q = Math.floor(c / 0.95);
      for (let k = 0; k < q; k++) { const t = (k + 0.5) / q; if (rnd() < o.ocupacao) lugares.push([ax + (bx - ax) * t, hh, az + (bz - az) * t, Math.atan2(-(a.nx + b.nx), -(a.nz + b.nz))]); }
    }
    const max = innerWidth < 700 ? 4500 : 9000, fica = Math.min(1, max / Math.max(1, lugares.length)), pub = lugares.filter(() => rnd() < fica);
    const pula = (m) => { m.onBeforeCompile = (s) => {
      s.uniforms.uT = uTempo; s.uniforms.uA = uAgito;
      s.vertexShader = "uniform float uT; uniform float uA;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        float fz = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 2.3;
        transformed.y += (abs(sin(uT * (3.0 + 2.5 * uA) + fz)) * 0.55 + max(0.0, sin(uT * 1.6 - instanceMatrix[3][0] * 0.07)) * 0.25) * uA;`);
    }; return m; };
    if (pub.length) {
      const corpo = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.85, 0.42), pula(new T.MeshLambertMaterial()), pub.length);
      const cab = new T.InstancedMesh(new T.OctahedronGeometry(0.24, 0), pula(new T.MeshLambertMaterial()), pub.length);
      const o3 = new T.Object3D(), c = new T.Color(), neutras = ["#e9edf0", "#39434c", "#8b98a3", "#c9b28f", "#20262c"];
      pub.forEach(([x, y, z, ang], i) => {
        const visita = x > base.a - 1 && z < -4, k = visita ? fora : casa, r = rnd();
        o3.position.set(x, y + 0.55, z); o3.rotation.y = ang; o3.updateMatrix(); corpo.setMatrixAt(i, o3.matrix);
        corpo.setColorAt(i, c.set(r < 0.55 ? k.c1 : r < 0.78 ? k.c2 : neutras[Math.floor(rnd() * 5)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08));
        o3.position.y = y + 1.18; o3.updateMatrix(); cab.setMatrixAt(i, o3.matrix); cab.setColorAt(i, c.set(PELES[Math.floor(rnd() * 5)]));
      });
      corpo.frustumCulled = cab.frustumCulled = false;
      g.add(corpo, cab);
    }
    // Placas de LED em volta do campo
    const led = tela(2048, 64, (c, l, a) => {
      const textos = ["BASTIDORES FC", o.nome.toUpperCase(), "SÓCIO-TORCEDOR", o.estadio.toUpperCase()], w = l / 4;
      textos.forEach((t, i) => {
        c.fillStyle = i % 2 ? casa.c1 : "#0c1319"; c.fillRect(i * w, 0, w, a);
        c.fillStyle = i % 2 ? BFC.textoSobre(casa.c1) : "#ffd23f"; c.font = "700 42px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, (i + 0.5) * w, a / 2 + 3, w - 30);
      });
    });
    led.wrapS = T.RepeatWrapping;
    const placa = (comp, x, z, ry) => {
      const t = led.clone(); t.repeat.x = comp / 42; g.led.push(t);
      const p = new T.Mesh(new T.PlaneGeometry(comp, 1.3), new T.MeshBasicMaterial({ map: t })); p.position.set(x, 0.65, z); p.rotation.y = ry; g.add(p);
      const v = new T.Mesh(new T.PlaneGeometry(comp, 1.3), mat("#141c23")); v.position.set(x, 0.65, z); v.rotation.y = ry + Math.PI; g.add(v);
    };
    placa(104, 0, -37.6, 0); placa(104, 0, 37.6, Math.PI);
    for (const s of [-1, 1]) for (const z of [-22, 22]) placa(29, s * 56.4, z, -s * Math.PI / 2);
    return g;
  }

  // Ruas, casas, árvores e água em volta: dão a escala e o lugar
  function entorno(g, e, rnd, base, externo, raio) {
    const chapa = (geo, cor, x, y, z) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: cor })); m.material.dia = m.material.color.clone(); g.pisos.push(m.material); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
    const pf = contorno(base, 80), folga = e.perto ? 12 : 34, f = new T.Shape(pf.map((q) => new T.Vector2(q.x + q.nx * (externo + folga), -(q.z + q.nz * (externo + folga)))));
    const piso = chapa(new T.ShapeGeometry(f), e.piso || "#8a8d8c", 0, -0.09, 0); piso.rotation.x = -Math.PI / 2;
    const agua = e.agua != null ? [Math.cos(e.agua), Math.sin(e.agua)] : null, naAgua = (x, z, m = 0) => agua && x * agua[0] + z * agua[1] > raio + 62 - m;
    if (agua) { const m = new T.Mesh(new T.PlaneGeometry(900, 420), new T.MeshStandardMaterial({ color: "#3f7ea6", roughness: 0.25, metalness: 0.2 })); m.rotation.set(-Math.PI / 2, 0, -e.agua - Math.PI / 2); m.position.set(agua[0] * (raio + 272), 0.05, agua[1] * (raio + 272)); g.add(m); }
    const dentro = (x, z, m) => { const a = base.a + externo + folga + m, b = base.b + externo + folga + m; return base.r ? Math.abs(x) < a && Math.abs(z) < b : (x / a) ** 2 + (z / b) ** 2 < 1; };
    const viz = e.vizinhos === "maracana" ? [[-raio - 6, raio * 0.62, 46], [-raio * 0.1, raio + 46, 46]] : [], ocupado = (x, z) => viz.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
    const inst = (geo, lista, material, noite) => { if (!lista.length) return; const m = new T.InstancedMesh(geo, material || new T.MeshLambertMaterial(), lista.length), o = new T.Object3D(), c = new T.Color(); lista.forEach((q, i) => { o.position.set(...q.p); o.scale.set(...q.s); o.rotation.y = q.r || 0; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q.c)); }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; g.add(m); m.material.noite = noite; m.material.malha = m; g.bairro.push(m.material); };
    const casas = [], telhados = [], copas = [], troncos = [], esc = (l) => l[Math.floor(rnd() * l.length)];
    // Quarteirões em grade, com ruas a cada 44 m
    if (e.casas) for (let x = -330; x <= 330; x += 11) for (let z = -330; z <= 330; z += 11) {
      const px = x + (rnd() - 0.5) * 3, pz = z + (rnd() - 0.5) * 3;
      if (Math.abs(x % 44) < 6 || Math.abs(z % 55) < 6 || Math.hypot(px, pz) > 330 || dentro(px, pz, 8) || naAgua(px, pz, 14) || ocupado(px, pz) || rnd() > e.casas * 0.85) continue;
      const alto = e.predios && rnd() < 0.09 ? 18 + rnd() * 34 : 3.5 + rnd() * 4.5, l = 7 + rnd() * 3.5, c = 7 + rnd() * 3.5;
      casas.push({ p: [px, alto / 2, pz], s: [l, alto, c], c: esc(["#e4ddcf", "#d9cfc0", "#cfd3d4", "#e8e4da", "#c9b8a2", "#d5c9c0"]) });
      if (alto < 10) telhados.push({ p: [px, alto + 0.7, pz], s: [l * 0.76, 1.6, c * 0.76], r: Math.PI / 4, c: esc(["#a5583c", "#b56a48", "#8f4f39", "#9c9a94", "#b0735a"]) });
    }
    inst(new T.BoxGeometry(1, 1, 1), casas, blocoDeLuz()); inst(new T.CylinderGeometry(0.35, 1, 1, 4), telhados, null, "some");
    for (let i = 0; i < 520 * (e.arvores || 0); i++) {
      const a = rnd() * 6.283, d = raio + folga * 0.5 + rnd() ** 1.6 * 190, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.94;
      if (dentro(x, z, -folga * 0.25) || naAgua(x, z, 4) || ocupado(x, z)) continue;
      const t = 2.4 + rnd() * 2.6; troncos.push({ p: [x, t * 0.6, z], s: [0.3, t * 1.2, 0.3], c: "#5b4632" }); copas.push({ p: [x, t * 1.7, z], s: [t, t * 0.9, t], c: esc(["#3f6b33", "#4b7a3a", "#35602f", "#588544"]) });
    }
    inst(new T.CylinderGeometry(1, 1, 1, 5), troncos, null, "some"); inst(new T.IcosahedronGeometry(1, 0), copas, null, "arame");
    if (e.vagas || e.avenida) { // carros no estacionamento ou na avenida
      const carros = [], cor = () => esc(["#e8eaeb", "#2b2f33", "#8d9499", "#9c2a2a", "#2d4f7c", "#c9cdd0"]);
      if (e.vagas) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let x = -base.a - 20; x < base.a + 20; x += 3) if (rnd() < 0.5) carros.push({ p: [x, 0.7, s * (base.b + externo + 11 + k * 5.6)], s: [1.8, 1.4, 4.2], c: cor() });
      if (e.avenida) { const x0 = -(raio + folga + 9), m = chapa(new T.PlaneGeometry(16, 640), "#4b5054", x0, -0.02, 0); m.rotation.x = -Math.PI / 2; for (let z = -300; z < 300; z += 9) if (rnd() < 0.5) carros.push({ p: [x0 + (rnd() < 0.5 ? -4 : 4), 0.7, z], s: [1.8, 1.4, 4.2], c: cor() }); }
      inst(new T.BoxGeometry(1, 1, 1), carros);
    }
    if (e.quadra) { const m = chapa(new T.PlaneGeometry(70, 42), "#5c8a45", 6, 0.02, base.b + externo + 40); m.rotation.x = -Math.PI / 2; }
    if (e.vizinhos === "maracana") { // Maracanãzinho e o parque aquático
      const [[mx, mz]] = viz, m = (geo, c, y) => { const q = chapa(geo, c, mx, y, mz); q.castShadow = true; };
      m(new T.CylinderGeometry(35, 33, 11, 40), "#cfccc2", 5.5); m(new T.CylinderGeometry(8, 38, 5, 40), "#e9eae6", 13.5); m(new T.CylinderGeometry(7, 7, 1.6, 24), "#c3c5c2", 16.6);
      const [, [px, pz]] = viz; for (const [dx, c] of [[-16, 20], [16, 34]]) { const q = chapa(new T.PlaneGeometry(c, 18), "#3fa9d8", px + dx, 0.05, pz); q.rotation.x = -Math.PI / 2; }
    }
  }

  function descartar(g) {
    g.traverse((o) => {
      if (o.isSprite) return o.material.dispose();
      if (!o.geometry) return;
      o.geometry.dispose(); o.dispose?.();
      if (![...mats.values()].includes(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    cena.remove(g);
  }

  // À noite a cidade vira desenho: blocos escuros só com as arestas acesas, como na abertura
  const uNoite = { value: 1 };
  function blocoDeLuz() {
    const m = new T.MeshLambertMaterial();
    m.onBeforeCompile = (s) => {
      s.uniforms.uNoite = uNoite;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLoc, vEsc;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLoc = position; vEsc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNoite; varying vec3 vLoc, vEsc;").replace("#include <opaque_fragment>", `#include <opaque_fragment>
        if (uNoite > .5) { vec3 d = (.5 - abs(vLoc)) * vEsc; float a = max(min(d.x, d.y), min(max(d.x, d.y), d.z)), w = fwidth(a);
          gl_FragColor.rgb = mix(vec3(.006, .014, .026), vec3(.16, .33, .5), (1. - smoothstep(.12, .12 + w * 1.6, a)) * min(1., .5 / max(w, .001) + .25)); }`);
    };
    return m;
  }
  const uDia = { value: 0 };
  let hemi, contra, estrelas, predios, chao, ehDia = null;
  // Dia ou noite: mesmo estádio, outra luz. De dia a cobertura faz sombra no campo; à noite valem os refletores.
  function luz(dia) {
    if (estadio) { estadio.noite.visible = !dia; for (const m of estadio.pisos) dia ? m.color.copy(m.dia) : m.color.set("#10202f"); uNoite.value = dia ? 0 : 1; for (const m of estadio.bairro) { m.color.setScalar(dia ? 1 : 0.42); m.malha.visible = dia || m.noite !== "some"; if (m.noite === "arame") m.wireframe = !dia; } }
    if (ehDia === dia) return;
    ehDia = dia; uDia.value = dia ? 1 : 0;
    cena.fog.color.set(dia ? "#c3d5e4" : "#081526"); cena.fog.near = dia ? 260 : 190; cena.fog.far = dia ? 760 : 560;
    hemi.color.set(dia ? "#dbe9f7" : "#bcd2ff"); hemi.groundColor.set(dia ? "#7d8570" : "#2c5138"); hemi.intensity = dia ? 1.75 : 1.25;
    sol.color.set(dia ? "#fff1d8" : "#fff6e6"); sol.intensity = dia ? 3 : 2; contra.intensity = dia ? 0.35 : 0.9;
    rend.toneMappingExposure = dia ? 0.92 : 1.25; estrelas.visible = !dia; predios.material = predios.pele[dia ? 1 : 0]; chao.material = chao.pele[dia ? 1 : 0];
  }
  function mundoFixo() {
    const malha = new T.ShaderMaterial({ uniforms: { uT: uTempo }, vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform float uT; varying vec2 p; void main(){ vec2 q = abs(fract(p / 22. - .5) - .5) * 22., w = fwidth(p); float l = max(1. - smoothstep(.1, .1 + w.x * 1.5, q.x), 1. - smoothstep(.1, .1 + w.y * 1.5, q.y)), d = length(p), onda = smoothstep(26., 0., abs(d - mod(uT * 34., 520.))); vec3 c = vec3(.010, .022, .040) + vec3(.10, .24, .38) * l * (.55 + onda * 1.6) * smoothstep(420., 90., d) * min(1., 1.2 / max(w.x, w.y)); gl_FragColor = vec4(mix(vec3(.012, .026, .048), c, smoothstep(560., 260., d)), 1.);\n#include <colorspace_fragment>\n}" });
    chao = new T.Mesh(new T.CircleGeometry(620, 48), malha); chao.pele = [malha, new T.MeshStandardMaterial({ color: "#8b9384", roughness: 1 })]; chao.rotation.x = -Math.PI / 2; chao.position.y = -0.12; cena.add(chao);
    const campo = new T.Mesh(new T.PlaneGeometry(113, 76), new T.MeshStandardMaterial({ map: gramado(), roughness: 0.95 })); campo.rotation.x = -Math.PI / 2; campo.receiveShadow = true; cena.add(campo);
    cena.add(trave(0), trave(1));
    for (const x of [-52.5, 52.5]) for (const z of [-34, 34]) {
      const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.4, 6), mat("#f4f6f7")); p.position.set(x, 1.2, z); cena.add(p);
      const f = new T.Mesh(new T.PlaneGeometry(0.9, 0.6), new T.MeshBasicMaterial({ color: "#ffd23f", side: T.DoubleSide })); f.position.set(x + 0.45, 2.1, z); cena.add(f);
    }
    // Céu de começo de noite, estrelas e a cidade em volta
    const ceu = new T.Mesh(new T.SphereGeometry(700, 32, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { uDia },
      vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: "uniform float uDia; varying vec3 p; void main(){ float h = max(p.y, 0.); vec3 a = vec3(.05,.12,.20), b = vec3(.022,.05,.10), c = vec3(.008,.018,.036); vec3 k = mix(a, b, smoothstep(0., .16, h)); k = mix(k, c, smoothstep(.12, .7, h)); vec3 d = mix(vec3(.80,.87,.93), vec3(.24,.47,.76), smoothstep(0., .55, h)); gl_FragColor = vec4(mix(k, d, uDia), 1.); }",
    }));
    cena.add(ceu);
    const r = sorteio(11), est = [];
    for (let i = 0; i < 500; i++) { const a = r() * 6.283, y = 0.2 + r() * 0.8, q = Math.sqrt(1 - Math.min(1, y * y)); est.push(Math.cos(a) * q * 660, y * 660, Math.sin(a) * q * 660); }
    const eg = new T.BufferGeometry(); eg.setAttribute("position", new T.Float32BufferAttribute(est, 3));
    estrelas = new T.Points(eg, new T.PointsMaterial({ color: "#cfdcf5", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.6, fog: false })); cena.add(estrelas);
    const janela = (fundo, luzes, apagada) => tela(128, 512, (g) => { g.fillStyle = fundo; g.fillRect(0, 0, 128, 512); for (let x = 5; x < 122; x += 10) for (let y = 6; y < 506; y += 13) { const v = r(); g.fillStyle = v < 0.16 ? luzes[0] : v < 0.24 ? luzes[1] : apagada; g.fillRect(x, y, 5, 6); } });
    const contornoDeLuz = () => tela(128, 512, (g) => { g.fillStyle = "#050c15"; g.fillRect(0, 0, 128, 512); g.strokeStyle = "#3d6c94"; g.lineWidth = 5; g.strokeRect(2, 2, 124, 508); for (let x = 16; x < 116; x += 14) for (let y = 14; y < 500; y += 15) { const v = r(); if (v > 0.12) continue; g.fillStyle = v < 0.05 ? "#ffd23f" : "#7fb2dd"; g.fillRect(x, y, 5, 5); } });
    const pred = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ map: contornoDeLuz() }), 230), o = new T.Object3D();
    for (let i = 0; i < 230; i++) { const a = r() * 6.283, q = 335 + r() * 200, alt = 14 + r() * r() * 70; o.position.set(Math.cos(a) * q, alt / 2, Math.sin(a) * q); o.scale.set(10 + r() * 14, alt, 10 + r() * 14); o.rotation.y = r() * 3; o.updateMatrix(); pred.setMatrixAt(i, o.matrix); }
    pred.frustumCulled = false; cena.add(pred);
    predios = pred; pred.pele = [pred.material, new T.MeshLambertMaterial({ map: janela("#d8d5cc", ["#9fb4c4", "#8aa0b0"], "#74828c") })];
  }

  function iniciar() {
    if (rend) return true;
    if (falhou) return false;
    try {
      rend = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch (e) { falhou = true; return false; }
    rend.toneMapping = T.ACESFilmicToneMapping; rend.toneMappingExposure = 1.3;
    rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFSoftShadowMap;
    rend.domElement.className = "tela3d";
    rend.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); falhou = true; parar(); });
    cena = new T.Scene(); cena.fog = new T.Fog("#081526", 190, 560);
    cam = new T.PerspectiveCamera(35, 2, 0.5, 1500);
    hemi = new T.HemisphereLight("#bcd2ff", "#2c5138", 1.25); cena.add(hemi);
    sol = new T.DirectionalLight("#fff6e6", 2.6); sol.position.set(-95, 190, 120); sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04;
    Object.assign(sol.shadow.camera, { left: -62, right: 62, top: 48, bottom: -48, near: 10, far: 520 });
    contra = new T.DirectionalLight("#9fc2ff", 1.1); contra.position.set(50, 60, -60);
    cena.add(sol, sol.target, contra);
    mundoFixo(); rend.shadowMap.autoUpdate = false;
    relogio = new T.Clock();
    document.addEventListener("pointermove", arrastar); document.addEventListener("pointerup", soltar); document.addEventListener("pointercancel", soltar);
    rend.domElement.addEventListener("pointerdown", (e) => { if (!atual?.orbita) return; atual.arrasta = [e.clientX, e.clientY]; });
    return true;
  }
  function arrastar(e) {
    if (!atual?.arrasta) return;
    const o = atual.orbita, [x, y] = atual.arrasta;
    o.a -= (e.clientX - x) * 0.006; o.b = lim(o.b + (e.clientY - y) * 0.004, 0.08, 1.45); atual.arrasta = [e.clientX, e.clientY];
  }
  function soltar() { if (atual) atual.arrasta = null; }

  function quadroAtual() {
    quadro = 0;
    const t = atual;
    if (!t || !t.el.isConnected) return parar();
    quadro = requestAnimationFrame(quadroAtual);
    const dt = Math.min(0.25, relogio.getDelta());
    if (!t.visivel) return;
    // Máquina lenta: baixa a resolução aos poucos. Acima de 150 ms é aba em segundo plano, não lentidão
    if (dt < 0.15) { ritmo.n++; ritmo.s += dt; }
    if (ritmo.n >= 45) { if (ritmo.s / ritmo.n > 0.027 && qualidade > 0.5) { qualidade *= 0.8; medir(); } ritmo.n = ritmo.s = 0; }
    desenhar(dt);
  }
  // A câmera gira devagar em volta do estádio; arrastar muda o ângulo
  function camera(dt) {
    const o = atual.orbita, asp = cam.aspect, e = estadio, dentro = atual.dentro;
    if (!atual.arrasta && !reduzido()) o.a += dt * 0.045;
    if (dentro) { // sentado na arquibancada, olhando para o campo
      const f = 0.62; cam.position.set(Math.sin(o.a) * (e.forma.a + e.fundo * f) * 0.97, e.topo * f + 3.4 + (o.b - 0.5) * 12, Math.cos(o.a) * (e.forma.b + e.fundo * f) * 0.97); cam.lookAt(0, 3, 0);
    } else { cam.position.set(Math.sin(o.a) * Math.cos(o.b) * o.r, Math.sin(o.b) * o.r + o.y, Math.cos(o.a) * Math.cos(o.b) * o.r); cam.lookAt(0, o.y, 0); }
    const abre = dentro ? 58 : 36, f = asp < 1.6 ? lim(2 * Math.atan(Math.tan(abre * Math.PI / 360) * 1.6 / asp) * 180 / Math.PI, abre, 72) : abre;
    if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); }
  }

  function desenhar(dt) {
    const t = atual;
    tempo += dt; uTempo.value = reduzido() ? 0 : tempo;
    for (const l of estadio?.led || []) l.offset.x = reduzido() ? 0 : (tempo * 0.03) % 1;
    camera(dt);
    rend.render(cena, cam);
  }
  const ritmo = { n: 0, s: 0 };
  let qualidade = 1;
  function parar() { if (quadro) cancelAnimationFrame(quadro); quadro = 0; }

  function medir() {
    const t = atual;
    if (!t) return;
    const l = t.el.clientWidth, a = t.el.clientHeight;
    if (!l || !a) return;
    t.larg = l; t.alt = a;
    rend.setPixelRatio(Math.min(window.devicePixelRatio || 1, l < 700 ? 1.5 : 1.75) * qualidade);
    rend.setSize(l, a, false);
    cam.aspect = l / a; cam.updateProjectionMatrix();
  }

  // el: caixa com posição relativa e altura definida. o: { casa, fora, publico, alvo }. Devolve false sem WebGL.
  // Foto do estádio para o álbum: desenha um quadro à parte e devolve um JPEG. Depois, chame C.retomar.
  let ultima = null;
  C.foto = function (o, l = 640, a = 360) {
    if (!iniciar()) return null;
    parar();
    const fora = { id: "visitante", nomeCurto: "Visitante" }, cap = o.casa.est.capacidade, ocup = lim(o.publico / cap, 0.03, 1);
    const chave = ["foto", o.casa.id, cap, ocup.toFixed(1)].join("|");
    if (chave !== chaveEstadio) {
      if (estadio) descartar(estadio);
      const kits = BFC.kitsDoJogo(o.casa, fora);
      estadio = construirEstadio({ id: o.casa.id, chave: o.casa.id, capacidade: cap, ocupacao: ocup, kitCasa: kits[0], kitFora: kits[1], nome: o.casa.nomeCurto, estadio: o.casa.est.nome });
      por(chave);
    }
    luz(o.dia !== false); sombra();
    rend.setPixelRatio(1); rend.setSize(l, a, false);
    cam.aspect = l / a; cam.fov = 36; cam.updateProjectionMatrix();
    const r = distancia(), b = 0.5;
    cam.position.set(Math.sin(o.angulo) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(o.angulo) * Math.cos(b) * r);
    cam.lookAt(0, 0, 0);
    rend.render(cena, cam);
    return rend.domElement.toDataURL("image/jpeg", 0.82);
  };
  const distancia = () => estadio.raio * 2.2 + 14;
  function por(chave) { cena.add(estadio); chaveEstadio = chave; }
  function sombra() {
    const q = estadio.raio + 14, c = sol.shadow.camera;
    Object.assign(c, { left: -q, right: q, top: q, bottom: -q }); c.updateProjectionMatrix();
    // À noite os refletores iluminam por cima da cobertura, então ela não escurece o campo
    if (estadio.sombraDia !== ehDia) { estadio.sombraDia = ehDia; estadio.traverse((m) => { if (m.isMesh) { m.sombreia = m.sombreia ?? m.castShadow; m.castShadow = ehDia && m.sombreia; } }); }
    rend.shadowMap.needsUpdate = true;
  }
  // Volta a cena para a página depois de uma janela que usou o 3D
  C.retomar = () => { if (ultima?.el.isConnected) C.montar(ultima.el, ultima.o); };
  C.luz = (dia) => { if (atual && estadio) { luz(dia); sombra(); } };
  C.dentro = (sim) => { if (atual) atual.dentro = sim; };

  C.montar = function (el, o) {
    if (!el || !iniciar()) return false;
    if (!el.closest("dialog")) ultima = { el, o };
    const casa = o.casa, fora = o.fora || { id: "visitante", nomeCurto: "Visitante" };
    const kits = BFC.kitsDoJogo(casa, fora), cap = casa.est?.capacidade || 45000, ocup = lim((o.publico ?? cap * 0.7) / cap, 0.03, 1);
    const chave = [casa.id, fora.id, cap, ocup.toFixed(1)].join("|");
    if (chave !== chaveEstadio) {
      if (estadio) descartar(estadio);
      estadio = construirEstadio({ id: casa.id, chave: casa.id, capacidade: cap, ocupacao: ocup, kitCasa: kits[0], kitFora: kits[1], nome: casa.nomeCurto, estadio: casa.est?.nome || casa.estadio || "Estádio" });
      por(chave);
    }
    luz(!!o.dia); sombra();
    atual?.obs?.disconnect(); atual?.vista?.disconnect();
    const t = (atual = { el, visivel: true, dentro: !!o.dentro, orbita: { a: 0.65, b: 0.52, r: distancia(), y: (o.alvo ?? 2) * estadio.raio / 92 } });
    el.prepend(rend.domElement);
    t.obs = new ResizeObserver(medir); t.obs.observe(el);
    t.vista = new IntersectionObserver((x) => (t.visivel = x[x.length - 1].isIntersecting)); t.vista.observe(el);
    medir(); relogio.getDelta();
    if (t.larg) desenhar(0.001);
    if (!quadro) quadro = requestAnimationFrame(quadroAtual);
    return true;
  };
  // Desenha um quadro sem depender do relógio do navegador (testes com a aba escondida)
  C.quadro = (dt = 0.033, n = 1) => { for (let i = 0; i < n; i++) if (atual) desenhar(dt); };
})();
