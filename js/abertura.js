// Bastidores FC — uso privado, estudo. Não distribuir.
// Abertura do jogo: pontos e linhas de luz que formam a bola, viram um campo tático com a troca de passes e depois um gol. Só decoração.
// Feita para ser leve: menos de dez desenhos por quadro, sem luz, sombra nem textura; o movimento é calculado na placa de vídeo.
(function () {
  const BFC = window.BFC || (window.BFC = {}), T = window.THREE;
  const A = (BFC.abertura = { montar: () => false, cor() {}, parado() {}, atual: () => null });
  if (!T) return;
  const FICA = 5, MUDA = 1.7, PASSO = FICA + MUDA; // segundos em cada forma e na passagem entre elas
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
  const suave = (u) => { u = lim(u, 0, 1); return u * u * (3 - 2 * u); };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const sorteio = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const reduzido = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // ---------- Formas: listas de trechos [início, fim, tom]. Tom: 0 claro, 1 dourado, 2 cor do clube ----------

  function bola() { // as 90 costuras de uma bola clássica, dobradas sobre a esfera
    const f = (1 + Math.sqrt(5)) / 2, vs = [], pts = [], tr = [];
    for (const a of [-1, 1]) for (const b of [-f, f]) vs.push(V(0, a, b), V(a, b, 0), V(b, 0, a));
    for (const p of vs) for (const q of vs) if (p !== q && p.distanceTo(q) < 2.1) pts.push({ v: p.clone().multiplyScalar(2).add(q).divideScalar(3), de: p });
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[i].v.distanceTo(pts[j].v) < 0.68) {
      const penta = pts[i].de === pts[j].de; let a = pts[i].v.clone().normalize();
      for (let k = 1; k <= 5; k++) { const b = pts[i].v.clone().lerp(pts[j].v, k / 5).normalize(); tr.push([a, b, penta ? 1 : 0]); a = b; }
    }
    return tr;
  }
  const CE = 0.05, cx = (x) => x * CE, CY = -0.55; // campo: 105 x 68 em escala
  const NOS = [[-46, 0], [-30, -20], [-33, -7], [-33, 7], [-30, 20], [-14, 0], [-6, -13], [-6, 13], [18, -21], [24, 0], [18, 21]];
  const RIVAIS = [[47, 0], [33, -19], [36, -6], [36, 6], [33, 19], [15, -8], [15, 8], [3, -22], [3, 22], [-10, -5], [-12, 7]];
  const PASSES = [0, 2, 5, 7, 10, 9].map((i) => V(cx(NOS[i][0]), CY, cx(NOS[i][1]))).concat(V(cx(52.5), CY + 0.12, 0.05));
  function campo() {
    const tr = [], p = (x, z) => V(cx(x), CY, cx(z)), li = (a, b, c = 0) => { const n = Math.max(1, Math.round(a.distanceTo(b) / 0.35)); for (let i = 0; i < n; i++) tr.push([a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n), c]); };
    const ret = (x, z, w, h) => { li(p(x, z), p(x + w, z)); li(p(x + w, z), p(x + w, z + h)); li(p(x + w, z + h), p(x, z + h)); li(p(x, z + h), p(x, z)); };
    const arco = (x, z, r, i, f, c = 0, n = 28) => { for (let k = 0; k < n; k++) { const g = mix(i, f, k / n), h = mix(i, f, (k + 1) / n); tr.push([p(x + Math.cos(g) * r, z + Math.sin(g) * r), p(x + Math.cos(h) * r, z + Math.sin(h) * r), c]); } };
    ret(-52.5, -34, 105, 68); li(p(0, -34), p(0, 34)); arco(0, 0, 9.15, 0, 6.2832, 0, 40);
    for (const s of [-1, 1]) { ret(s < 0 ? -52.5 : 36, -20.16, 16.5, 40.32); ret(s < 0 ? -52.5 : 47, -9.16, 5.5, 18.32); const q = Math.acos(5.5 / 9.15); s < 0 ? arco(-41.5, 0, 9.15, -q, q, 0, 12) : arco(41.5, 0, 9.15, Math.PI - q, Math.PI + q, 0, 12); }
    for (const [x, z] of NOS) { arco(x, z, 1.9, 0, 6.2832, 1, 14); arco(x, z, 0.7, 0, 6.2832, 1, 6); }
    for (const [x, z] of RIVAIS) arco(x, z, 1.5, 0, 6.2832, 2, 10);
    return tr;
  }
  const GL = 1.75, GA = 1.2, GF = 0.85, GY = -0.62; // gol: meia largura, altura, fundo e chão
  function gol() {
    const tr = [], li = (a, b, n, c = 0) => { for (let i = 0; i < n; i++) tr.push([a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n), c]); };
    for (const d of [0, 0.03]) { li(V(-GL - d, GY, 0), V(-GL - d, GY + GA + d, 0), 8, 1); li(V(GL + d, GY, 0), V(GL + d, GY + GA + d, 0), 8, 1); li(V(-GL - d, GY + GA + d, 0), V(GL + d, GY + GA + d, 0), 20, 1); }
    const topo = -GF * 0.45, nu = 22, nv = 9;
    for (let i = 0; i <= nu; i++) { const x = mix(-GL, GL, i / nu); li(V(x, GY, -GF), V(x, GY + GA, topo), nv); li(V(x, GY + GA, topo), V(x, GY + GA, 0), 3); }
    for (let j = 0; j <= nv; j++) { const u = j / nv, z = mix(-GF, topo, u), y = GY + GA * u; li(V(-GL, y, z), V(GL, y, z), nu); for (const s of [-1, 1]) li(V(s * GL, y, 0), V(s * GL, y, z), 4); }
    for (const s of [-1, 1]) for (let k = 1; k < 4; k++) li(V(s * GL, GY, -GF * k / 4), V(s * GL, GY + GA, topo * k / 4), nv);
    li(V(-3.4, GY, 0), V(3.4, GY, 0), 14, 2);
    return tr;
  }
  const ALVO = V(1.0, GY + 0.84, -0.6), SAIDA = V(-1.7, GY + 0.05, 4.2), BATE = 1.75; // chute e o instante em que toca a rede

  // ---------- Desenho ----------

  const COMUM = `uniform float uT, uOnda, uGiro, uZ; uniform vec3 uC1, uC2;
    vec3 tom(float c){ return c < .5 ? vec3(.62, .74, .9) : c < 1.5 ? uC1 : uC2; }
    vec3 gira(vec3 p){ float a = uGiro, b = .38; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy; return p; }
    vec3 rede(vec3 p){ // a rede cede e a onda corre a partir do ponto do chute
      if (uOnda <= 0. || p.z > -.02) return p; float d = distance(p.xy, vec2(${ALVO.x.toFixed(2)}, ${ALVO.y.toFixed(2)}));
      p.z -= smoothstep(0., -.35, p.z) * (exp(-d * d * 5.) * .5 * exp(-uOnda * 1.6) * cos(uOnda * 5.) + .05 * sin(d * 14. - uOnda * 11.) * exp(-uOnda * 1.3) * smoothstep(uOnda * 1.6 + .1, uOnda * 1.6 - .4, d)); return p; }`;

  function criar(el) {
    let rend;
    try { rend = new T.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" }); } catch (e) { return null; }
    rend.setClearColor(0, 0); rend.outputColorSpace = T.LinearSRGBColorSpace; rend.domElement.className = "tela3d"; rend.domElement.style.animation = "abertura-entra 0.9s both";
    const cena = new T.Scene(), cam = new T.PerspectiveCamera(38, 1.5, 0.1, 60), lixo = [], g0 = (x) => (lixo.push(x), x);
    const u = { uT: { value: 0 }, uOnda: { value: 0 }, uGiro: { value: 0 }, uC1: { value: V(1, 0.8, 0.22) }, uC2: { value: V(0.2, 0.75, 0.5) }, uPx: { value: 1 }, uZ: { value: 1 } };
    const jeito = { transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, premultipliedAlpha: true };
    const formas = [bola(), campo(), gol()];

    // Linhas: cada forma se desenha e se apaga; pulsos de luz correm por elas
    const linhas = formas.map((tr, i) => {
      const pos = new Float32Array(tr.length * 6), k = new Float32Array(tr.length * 4), r = sorteio(3 + i);
      tr.forEach(([a, b, c], j) => { pos.set([a.x, a.y, a.z, b.x, b.y, b.z], j * 6); const o = r(); k.set([j / tr.length, c + o * 0.4, (j + 1) / tr.length, c + o * 0.4], j * 4); });
      const g = g0(new T.BufferGeometry()); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("k", new T.BufferAttribute(k, 2));
      const m = g0(new T.ShaderMaterial({ ...jeito, uniforms: { ...u, uVe: { value: 0 } }, vertexShader: `${COMUM} attribute vec2 k; uniform float uVe; varying vec4 c;
        void main(){ vec3 p = ${["gira(position)", "position", "rede(position)"][i]}; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q;
          float ordem = fract(k.y * 2.5), ve = smoothstep(ordem * .6, ordem * .6 + .4, uVe), corre = fract(k.x * ${["9.", "14.", "18."][i]} - uT * .28), t = floor(k.y + .05);
          float fundo = ${i === 0 ? "smoothstep(-.55, .75, normalize(p).z) * .85 + .15" : "smoothstep(9., 3., -q.z / uZ) * .8 + .2"};
          c = vec4(tom(t) * (${["1.5", "1.15", ".62"][i]} * (t > .5 ? 1.5 : 1.) + smoothstep(.84, 1., corre) * 2.2), ve * fundo); }`,
        fragmentShader: "varying vec4 c; void main(){ gl_FragColor = vec4(c.rgb * c.a, 0.); }" }));
      const l = new T.LineSegments(g, m); l.frustumCulled = false; cena.add(l);
      return l;
    });

    // Pontos: a mesma nuvem passa de uma forma para a outra
    const N = innerWidth < 700 ? 3400 : 5000, r = sorteio(41), dados = formas.map(() => new Float32Array(N * 4)), sem = new Float32Array(N * 2);
    formas.forEach((tr, i) => {
      const soma = []; let s = 0; for (const [a, b, c] of tr) soma.push((s += a.distanceTo(b) * (c === 1 ? 1.8 : 1)));
      for (let n = 0; n < N; n++) {
        let p, c = 0;
        if (r() < [0.72, 0.8, 0.78][i]) { const x = r() * s; let a = 0, b = soma.length - 1; while (a < b) { const m = (a + b) >> 1; soma[m] < x ? (a = m + 1) : (b = m); } p = tr[a][0].clone().lerp(tr[a][1], r()); c = tr[a][2]; }
        else if (i === 0) { const y = r() * 2 - 1, g = r() * 6.2832, q = Math.sqrt(1 - y * y), d = r() < 0.4 ? 1.15 + r() * r() * 1.6 : 1; p = V(Math.cos(g) * q * d, y * d, Math.sin(g) * q * d); c = d > 1 ? 2 : 0; }
        else p = V((r() - 0.5) * 9, i === 1 ? CY + r() * r() * 1.6 : GY + r() * r() * 2.4, (r() - 0.7) * 6);
        dados[i].set([p.x, p.y, p.z, c], n * 4);
      }
    });
    for (let n = 0; n < N; n++) sem.set([r(), r()], n * 2);
    const pg = g0(new T.BufferGeometry()); pg.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3)); dados.forEach((d, i) => pg.setAttribute("a" + i, new T.BufferAttribute(d, 4))); pg.setAttribute("s", new T.BufferAttribute(sem, 2));
    const pm = g0(new T.ShaderMaterial({ ...jeito, uniforms: { ...u, uDe: { value: V(1, 0, 0) }, uPara: { value: V(0, 1, 0) }, uM: { value: 0 } },
      vertexShader: `${COMUM} attribute vec4 a0, a1, a2; attribute vec2 s; uniform vec3 uDe, uPara; uniform float uM, uPx; varying vec3 c;
        void main(){ vec3 b = gira(a0.xyz), f = a1.xyz, g = rede(a2.xyz);
          float m = smoothstep(s.x * .4, s.x * .4 + .6, uM), voo = sin(m * 3.1416);
          vec3 p = mix(b * uDe.x + f * uDe.y + g * uDe.z, b * uPara.x + f * uPara.y + g * uPara.z, m);
          float ang = s.y * 6.2832 + uT * .6; p += voo * vec3(cos(ang) * .75, .35 + sin(ang * 1.7) * .45, sin(ang) * .75) * (.4 + s.x);
          p += .012 * vec3(sin(uT * 1.3 + s.x * 40.), cos(uT * 1.1 + s.y * 40.), 0.);
          vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q;
          gl_PointSize = clamp((2.2 + 5. * s.y * s.y * s.y + voo * 1.4) * uPx * 5.5 * uZ / -q.z, 1.5, 14. * uPx);
          float t = mix(dot(vec3(a0.w, a1.w, a2.w), uDe), dot(vec3(a0.w, a1.w, a2.w), uPara), step(.5, m));
          float tras = mix(1., smoothstep(-1.1, .7, p.z) * .8 + .2, uDe.x * (1. - m) + uPara.x * m);
          c = tom(t) * (.55 + .45 * sin(uT * 2. + s.x * 60.)) * tras * (.75 + voo * .7) * smoothstep(12., 4., -q.z / uZ); }`,
      fragmentShader: "varying vec3 c; void main(){ vec2 d = gl_PointCoord - .5; gl_FragColor = vec4(c * (smoothstep(.25, 0., dot(d, d)) * .5 + smoothstep(.06, .01, dot(d, d))), 0.); }" }));
    const pontos = new T.Points(pg, pm); pontos.frustumCulled = false; cena.add(pontos);

    // Piso: malha que some ao longe
    const pp = []; for (let i = -14; i <= 14; i++) for (let j = -14; j < 14; j++) pp.push(i * 0.6, 0, j * 0.6, i * 0.6, 0, (j + 1) * 0.6, j * 0.6, 0, i * 0.6, (j + 1) * 0.6, 0, i * 0.6);
    const fg = g0(new T.BufferGeometry()); fg.setAttribute("position", new T.Float32BufferAttribute(pp, 3));
    const piso = new T.LineSegments(fg, g0(new T.ShaderMaterial({ ...jeito, uniforms: u, vertexShader: `${COMUM} varying vec3 c; void main(){ float d = length(position.xz), onda = smoothstep(.5, 0., abs(d - mod(uT * 1.5, 11.))); c = mix(vec3(.3, .42, .6), uC2, onda) * (.16 + onda * .45) * smoothstep(7.5, 1., d); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: "varying vec3 c; void main(){ gl_FragColor = vec4(c, 0.); }" })));
    piso.position.y = -1.32; piso.frustumCulled = false; cena.add(piso);

    // A bola pequena que corre pelo campo e entra no gol, com rastro
    const R = 48, rp = new Float32Array(R * 3), rk = Float32Array.from({ length: R }, (_, i) => i / (R - 1)), rg = g0(new T.BufferGeometry());
    rg.setAttribute("position", new T.BufferAttribute(rp, 3)); rg.setAttribute("k", new T.BufferAttribute(rk, 1));
    const cometa = new T.Points(rg, g0(new T.ShaderMaterial({ ...jeito, uniforms: { ...u, uVe: { value: 0 } }, vertexShader: "attribute float k; uniform float uPx, uVe; uniform vec3 uC1; varying vec3 c; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; float z = 1. - k; gl_PointSize = clamp((k == 0. ? 20. : 9. * z + 1.) * uPx * 5.5 / -q.z, 1., 60. * uPx); c = (k == 0. ? vec3(1., .97, .88) : uC1 * z * z * .55) * uVe; }", fragmentShader: "varying vec3 c; void main(){ vec2 d = gl_PointCoord - .5; float r = dot(d, d) * 4.; gl_FragColor = vec4(c * (smoothstep(1., 0., r) * .45 + smoothstep(.16, .06, r)), 0.); }" })));
    cometa.frustumCulled = false; cena.add(cometa);

    // ---------- Tempo ----------

    const passe = (x) => { // caminho entre os jogadores, com arco e uma pausa curta em cada um
      const n = PASSES.length - 1, q = lim(x / 4.6, 0, 0.9999) * n, i = Math.floor(q), k = suave((q - i) / 0.82);
      return PASSES[i].clone().lerp(PASSES[i + 1], k).add(V(0, Math.sin(k * Math.PI) * PASSES[i].distanceTo(PASSES[i + 1]) * 0.22, 0));
    };
    const chute = (x) => { const k = lim((x - 0.7) / (BATE - 0.7), 0, 1), p = SAIDA.clone().lerp(ALVO, k); p.x += Math.sin(k * Math.PI) * 0.75; p.y += Math.sin(k * Math.PI) * 0.4; if (x > BATE) p.y = Math.max(GY + 0.05, p.y - (x - BATE) ** 2 * 1.3); return p; };
    const CAM = [ // [posição, alvo] de cada forma, com um passeio lento
      (x) => [V(Math.sin(x * 0.22) * 0.5, 0.12, 4.3 - x * 0.05), V(0, 0, 0)],
      (x) => (cam.aspect < 0.9 // em pé, o ataque sobe na tela
        ? [V(-4.3 + x * 0.06, 2.9, mix(-0.5, 0.5, x / PASSO)), V(0.15, -0.5, 0)]
        : [V(mix(-1.3, 0.9, x / PASSO), 2.35 - x * 0.06, 4.5), V(mix(-0.35, 0.35, x / PASSO), -0.5, 0.15)]),
      (x) => (cam.aspect < 0.9 ? [V(mix(-2.9, -2.2, x / PASSO), 0.5, mix(3.1, 3.4, x / PASSO)), V(0.1, -0.1, -0.3)] : [V(mix(-1.7, -0.5, x / PASSO), 0.18, mix(4.3, 3.7, x / PASSO)), V(0.05, -0.02, -0.3)]),
    ];
    let t = 0, lado = 0, larg = 0, alt = 0, nota = 1;

    function quadro(dt, quieto) {
      if (quieto) t = 2.4;
      else t += dt;
      const i = Math.floor(t / PASSO) % 3, x = t % PASSO, m = lim((x - FICA) / MUDA, 0, 1), j = (i + 1) % 3, eixo = (k) => V(+(k === 0), +(k === 1), +(k === 2));
      u.uT.value = quieto ? 1 : t; u.uGiro.value = u.uT.value * 0.34;
      pm.uniforms.uDe.value.copy(eixo(i)); pm.uniforms.uPara.value.copy(eixo(j)); pm.uniforms.uM.value = m;
      const nasce = t < PASSO && !quieto ? suave(t / 1.6) : 1;
      linhas.forEach((l, k) => { const v = k === i ? Math.min(nasce, 1 - suave(m / 0.45)) : k === j ? suave((m - 0.55) / 0.45) : 0; l.material.uniforms.uVe.value = v; l.visible = v > 0.001; });
      u.uOnda.value = i === 2 ? Math.max(0, x - BATE) : 0;

      const anda = i === 1 ? passe : i === 2 ? chute : null, ve = anda ? Math.min(suave((x - (i === 2 ? 0.6 : 0)) / 0.25), 1 - suave((x - FICA + 0.3) / 0.4)) : 0;
      cometa.visible = ve > 0.01; cometa.material.uniforms.uVe.value = ve;
      if (cometa.visible) { for (let k = 0; k < R; k++) { const p = anda(Math.max(0, x - k * 0.0085)); rp.set([p.x, p.y, p.z], k * 3); } rg.attributes.position.needsUpdate = true; }

      const e = suave(m), [p, y] = CAM[i](x), [p2, y2] = CAM[j](0), pe = cam.aspect, longe = pe < 1.25 ? [1.75, 1.3, 2].map((v) => 1 + (v - 1) * lim((1.25 - pe) / 0.75, 0, 1)) : [1, 1, 1];
      p.lerp(p2, e); y.lerp(y2, e); u.uZ.value = mix(longe[i], longe[j], e); cam.position.copy(y).add(p.sub(y).multiplyScalar(u.uZ.value)); cam.lookAt(y);
      // A imagem sobe para dar lugar ao nome e vai para a direita quando o menu está aberto
      const quer = document.querySelector(".portal")?.dataset.tela === "menu" && pe > 1 ? 1 : 0;
      lado += (quer - lado) * (quieto ? 1 : 1 - Math.exp(-dt * 4));
      cam.setViewOffset(1000, 1000, -190 * lado, pe > 1 ? 120 * (1 - lado) : 170, 1000, 1000); cam.aspect = pe; cam.updateProjectionMatrix();
      rend.render(cena, cam);
    }

    function medir() {
      larg = el.clientWidth; alt = el.clientHeight;
      if (!larg || !alt) return;
      const px = Math.min(window.devicePixelRatio || 1, 1.5) * nota;
      rend.setPixelRatio(px); rend.setSize(larg, alt, false); cam.aspect = larg / alt; u.uPx.value = px;
    }
    return {
      el, rend, quadro, medir, u,
      ir: (x) => { t = x; }, // testes: pula para um instante
      menos() { if (nota > 0.55) { nota *= 0.8; medir(); return true; } return false; },
      fim() { for (const x of lixo) x.dispose(); rend.dispose(); rend.forceContextLoss(); rend.domElement.remove(); },
    };
  }

  // ---------- Vida da cena ----------

  let vivo = null, pedido = 0, antes = 0, quieto = false, obs = null, n = 0, soma = 0, metade = false, vez = 0;
  function sair() { cancelAnimationFrame(pedido); pedido = 0; obs?.disconnect(); obs = null; vivo?.fim(); vivo = null; }
  function passo(agora) {
    if (!vivo) return;
    if (!vivo.el.isConnected) return sair();
    const parada = quieto || reduzido();
    pedido = requestAnimationFrame(passo);
    if (metade && ++vez & 1) return;
    const dt = Math.max(0, agora - antes) / 1000; antes = agora;
    if (parada && vivo.pronta === vivo.el.closest(".portal")?.dataset.tela) return; // parada: só redesenha se a tela mudar
    vivo.pronta = parada ? vivo.el.closest(".portal")?.dataset.tela : null;
    // Aparelho lento: baixa a resolução e, por último, desenha um quadro sim, outro não. Acima de 150 ms é aba escondida
    if (!parada && !metade && dt < 0.15) { n++; soma += dt; if (n >= 40) { if (soma / n > 0.0205 && !vivo.menos()) metade = true; n = soma = 0; } }
    vivo.quadro(Math.min(dt, 0.05), parada);
  }
  A.montar = function (el) {
    if (vivo?.el === el) return true;
    sair(); n = soma = 0; metade = false;
    vivo = criar(el);
    if (!vivo) return false;
    el.prepend(vivo.rend.domElement);
    vivo.rend.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (vivo) sair(); });
    obs = new ResizeObserver(() => { vivo?.medir(); if (vivo) vivo.pronta = null; }); obs.observe(el);
    vivo.medir(); antes = performance.now(); pedido = requestAnimationFrame(passo);
    return true;
  };
  A.cor = (hex) => { if (vivo) { const c = new T.Color(hex); c.convertLinearToSRGB(); const b = Math.max(c.r, c.g, c.b, 0.01), k = 0.95 / b; vivo.u.uC2.value.set(mix(c.r * k, 0.5, 0.12), mix(c.g * k, 0.5, 0.12), mix(c.b * k, 0.5, 0.12)); vivo.el.style.setProperty("--clube", hex); vivo.pronta = null; } };
  A.parado = (sim) => { quieto = sim; if (vivo) vivo.pronta = null; };
  A.atual = () => vivo;
})();
