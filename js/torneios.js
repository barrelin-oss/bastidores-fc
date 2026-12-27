// Bastidores FC — uso privado, estudo. Não distribuir.
// Ligas do exterior, Champions, Liga Europa e Copa do Mundo: só os resultados. Ninguém joga essas partidas.
// Tudo sai de contas próprias da semente do jogo, com sorteio separado, então quase nada pesa no jogo salvo:
// só a Copa do ano (grupos, força e convocados) e a lista de campeões mundiais.
(function () {
  const BFC = window.BFC, T = (BFC.torneios = {}), M = BFC.mundo, D = window.COPA;
  const LIGAS = window.MUNDO.ligas, CLUBES = window.MUNDO.clubes;

  // Camisa e escudo genérico dos clubes de fora. Nome repetido vale para o clube mais forte
  const vestido = new Set();
  for (const [id, nome, , , cor] of CLUBES.slice().sort((a, b) => b[3] - a[3])) {
    const k = !vestido.has(nome) && window.KITS_FORA[nome];
    vestido.add(nome);
    if (window.CORES[id] || (!k && !/^#[0-9a-f]{6}$/i.test(cor))) continue;
    const claro = !k && [1, 3, 5].reduce((s, i) => s + parseInt(cor.slice(i, i + 2), 16), 0) > 420;
    const [a, b, p] = k ? k.split(" ") : [cor, claro ? "#1c2b3a" : "#ffffff", "liso"];
    window.CORES[id] = `${a} ${b} ${p} ${b} ${a}`;
  }

  // ---------- Sorteio próprio ----------
  function dado(...chave) {
    let a = BFC.hashTexto(chave.join("|")) >>> 0;
    const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const embaralhar = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const gols = (m) => { let k = 0, p = Math.exp(-m), s = p; const u = next(); while (u > s && k < 9) { k++; p *= m / k; s += p; } return k; };
    const partida = (fa, fb, mando = 3) => [gols(1.3 * Math.exp((fa - fb + mando) / 18)), gols(1.3 * Math.exp((fb - fa - mando) / 18))];
    const confronto = (a, b, f, unico) => { // a decide em casa; placar sempre a x b
      const g = unico ? [partida(f(a), f(b), 0)] : [partida(f(b), f(a)).reverse(), partida(f(a), f(b))], t = [0, 1].map((i) => g.reduce((s, x) => s + x[i], 0)), c = { a, b, g, t };
      if (t[0] === t[1]) do { c.pen = [2 + Math.floor(next() * 4), 2 + Math.floor(next() * 4)]; } while (c.pen[0] === c.pen[1]);
      c.v = (c.pen ? c.pen[0] > c.pen[1] : t[0] > t[1]) ? a : b;
      return c;
    };
    return { next, embaralhar, partida, confronto };
  }

  // Contas prontas ficam em memória enquanto o jogo aberto for o mesmo
  let memo = {}, dono = null;
  const guardar = (st, chave, fn) => {
    if (dono !== st) { dono = st; memo = {}; }
    return (memo[chave] = memo[chave] || fn());
  };

  T.hoje = (st) => (st.fimPendente || st.dataIdx >= st.calendario.length ? `${st.ano}-12-31` : st.calendario[st.dataIdx].data);
  const somar = (tab, a, b, x, y) => {
    const A = tab[a], B = tab[b];
    A.j++; B.j++; A.gp += x; A.gc += y; B.gp += y; B.gc += x;
    if (x > y) { A.v++; B.d++; A.p += 3; } else if (x < y) { B.v++; A.d++; B.p += 3; } else { A.e++; B.e++; A.p++; B.p++; }
  };
  const zerada = (ids) => Object.fromEntries(ids.map((id) => [id, { p: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 }]));
  const ordenar = (ids, tab) => ids.slice().sort((x, y) => { const a = tab[x], b = tab[y]; return b.p - a.p || b.gp - b.gc - (a.gp - a.gc) || b.gp - a.gp || ids.indexOf(x) - ids.indexOf(y); });

  // ---------- Ligas ----------
  const idx = Object.fromEntries(LIGAS.map((l, i) => [l[0], i]));
  const ANO_CIVIL = new Set("USA1 ARG1 URU1 COL1 CHI1 PAR1 ECU1 PER1 KOR1 CHN1 SWE1 NOR1".split(" "));
  const PARES = ["ENG", "ESP", "ITA", "GER", "FRA"]; // têm segunda divisão, com três acessos e três quedas
  const REGIOES = { Europa: "ENG1 ESP1 ITA1 GER1 FRA1 POR1 NED1 BEL1 TUR1 ENG2 ESP2 ITA2 GER2 FRA2 SCO1 GRE1 RUS1 UKR1 AUT1 SUI1 DEN1 CRO1 SRB1 POL1 CZE1 ROU1 SWE1 NOR1", "Américas": "ARG1 URU1 COL1 CHI1 PAR1 ECU1 PER1 MEX1 USA1", "Ásia, África e Oceania": "KSA1 QAT1 UAE1 JPN1 KOR1 CHN1 AUS1 EGY1 RSA1 MAR1" };
  T.regioes = () => Object.entries(REGIOES).map(([nome, l]) => [nome, l.split(" ").filter((k) => k in idx)]);
  T.nomeLiga = (k) => LIGAS[idx[k]][1];
  T.paisLiga = (k) => LIGAS[idx[k]][2];
  T.temSegunda = (k) => PARES.includes(k.slice(0, 3)) && k.length === 4;
  T.temporadaDe = (k, data) => (+data.slice(5, 7) >= 7 || ANO_CIVIL.has(k) ? +data.slice(0, 4) : +data.slice(0, 4) - 1);
  T.temAnterior = (k, s) => s > (ANO_CIVIL.has(k) ? 2026 : 2025); // antes disso já aconteceu de verdade
  T.rotuloTemporada = (k, s) => (ANO_CIVIL.has(k) ? `${s}` : `${s}/${String(s + 1).slice(2)}`);

  // A força de um clube varia um pouco de um ano para o outro
  T.forca = (st, id, s) => st.fora?.forcas[`${id}|${s}`] ?? M.clube(id).forca + 3.5 * ([0, 1, 2].reduce((t, k) => t + (BFC.hashTexto(`${st.seed}|${id}|${s - k}`) % 1000) / 1000, 0) - 1.5);

  T.limpar = () => { memo = {}; };
  T.participantes = (st, k, s) => participantes(st, k, s);
  function participantes(st, k, s) {
    const base = (q) => CLUBES.filter((c) => c[2] === idx[q]).map((c) => c[0]);
    if (!T.temSegunda(k) || s <= 2026) return base(k);
    return guardar(st, `part|${k}|${s}`, () => {
      const p = k.slice(0, 3), a = final(st, p + "1", s - 1), b = final(st, p + "2", s - 1);
      return k[3] === "1" ? a.slice(0, -3).concat(b.slice(0, 3)) : b.slice(3).concat(a.slice(-3));
    });
  }

  function liga(st, k, s) {
    return guardar(st, `liga|${k}|${s}`, () => {
      const r = dado(st.seed, k, s), ids = r.embaralhar(participantes(st, k, s)), roda = ids.slice(), f = Object.fromEntries(ids.map((id) => [id, T.forca(st, id, s)]));
      if (roda.length % 2) roda.push(null);
      const n = roda.length, turno = [];
      for (let i = 0; i < n - 1; i++) {
        turno.push(Array.from({ length: n / 2 }, (_, j) => ((i + j) % 2 ? [roda[j], roda[n - 1 - j]] : [roda[n - 1 - j], roda[j]])).filter(([a, b]) => a && b));
        roda.splice(1, 0, roda.pop());
      }
      const todas = n > 24 ? turno : turno.concat(turno.map((l) => l.map(([a, b]) => [b, a])));
      const [ini, fim] = (ANO_CIVIL.has(k) ? [`${s}-02-21`, `${s}-12-05`] : [`${s}-08-15`, `${s + 1}-05-23`]).map((d) => Date.parse(d));
      return { ids, rodadas: todas.map((jogos, i) => ({ data: new Date(ini + ((fim - ini) * i) / (todas.length - 1)).toISOString().slice(0, 10), jogos: jogos.map(([a, b]) => [a, b, ...r.partida(f[a], f[b])]) })) };
    });
  }
  // Liga que você jogou vale pela tabela de verdade
  const jogada = (st, k, s) => st.fora?.finais[`${k}|${s}`];
  const final = (st, k, s) => jogada(st, k, s)?.ordem || guardar(st, `final|${k}|${s}`, () => tabelaAte(liga(st, k, s), "9999").ordem);
  function tabelaAte(l, hoje) {
    const tab = zerada(l.ids), feitas = l.rodadas.filter((r) => r.data < hoje).length;
    for (const r of l.rodadas.slice(0, feitas)) for (const [a, b, x, y] of r.jogos) somar(tab, a, b, x, y);
    return { tab, feitas, ordem: ordenar(l.ids, tab) };
  }
  // Liga como está hoje: { rodadas, feitas, tab, ordem, campeao }
  T.liga = function (st, k, s) {
    const f = jogada(st, k, s);
    if (f) return { tab: f.tab, ordem: f.ordem, feitas: 1, rodadas: [], campeao: f.ordem[0] };
    const l = liga(st, k, s), t = tabelaAte(l, T.hoje(st));
    return { ...t, rodadas: l.rodadas, campeao: t.feitas === l.rodadas.length ? t.ordem[0] : null };
  };

  // ---------- Champions e Liga Europa ----------
  const COTAS = {
    ucl: { ENG: 5, ESP: 5, ITA: 4, GER: 4, FRA: 3, POR: 2, NED: 2, BEL: 1, TUR: 1, SCO: 1, GRE: 1, AUT: 1, SUI: 1, DEN: 1, CRO: 1, CZE: 1, UKR: 1, NOR: 1 },
    uel: { ENG: 2, ESP: 2, ITA: 2, GER: 2, FRA: 2, POR: 2, NED: 2, BEL: 2, TUR: 2, SCO: 2, GRE: 2, SRB: 2, POL: 2, ROU: 2, AUT: 1, SUI: 1, DEN: 1, CRO: 1, CZE: 1, UKR: 1, SWE: 1, NOR: 1 },
  };
  T.cota = (k, qual) => (k[3] === "1" ? COTAS[qual][k.slice(0, 3)] || 0 : 0);
  T.NOMES = { ucl: "Champions League", uel: "Liga Europa", copa: "Copa do Mundo" };
  // "0" = ano em que a temporada começa, "1" = ano seguinte
  const DIAS = {
    ucl: { liga: ["0-09-16", "0-09-30", "0-10-21", "0-11-04", "0-11-25", "0-12-09", "1-01-20", "1-01-28"], fases: [["Repescagem", "1-02-24"], ["Oitavas", "1-03-17"], ["Quartas", "1-04-14"], ["Semifinal", "1-05-05"], ["Final", "1-05-30"]] },
    uel: { liga: ["0-09-24", "0-10-01", "0-10-22", "0-11-05", "0-11-26", "0-12-10", "1-01-21", "1-01-29"], fases: [["Repescagem", "1-02-25"], ["Oitavas", "1-03-18"], ["Quartas", "1-04-15"], ["Semifinal", "1-05-06"], ["Final", "1-05-20"]] },
  };
  const dia = (s, d) => `${s + +d[0]}${d.slice(1)}`;

  // Quem joga cada copa, pela tabela do ano anterior. Os dois campeões europeus entram na Champions
  const vagas = (st, s) => guardar(st, `vagas|${s}`, () => {
    const tabela = (p) => final(st, p + "1", s - 1), ucl = [];
    for (const [p, n] of Object.entries(COTAS.ucl)) ucl.push(...tabela(p).slice(0, n));
    if (s > 2025) for (const id of [europa(st, "ucl", s - 1).campeao, europa(st, "uel", s - 1).campeao]) if (!ucl.includes(id)) {
      // entra no lugar do último classificado do próprio país, ou do último país da lista
      const p = LIGAS[CLUBES.find((c) => c[0] === id)[2]][0].slice(0, 3), n = COTAS.ucl[p];
      const dono = europa(st, "ucl", s - 1).campeao;
      ucl[ucl.findLastIndex((x) => x !== dono && (!n || tabela(p).includes(x)))] = id;
    }
    const uel = [];
    for (const [p, n] of Object.entries(COTAS.uel)) uel.push(...tabela(p).filter((id) => !ucl.includes(id)).slice(0, n));
    return { ucl, uel };
  });

  function europa(st, k, s) {
    return guardar(st, `${k}|${s}`, () => {
      const r = dado(st.seed, k, s), ids = r.embaralhar(vagas(st, s)[k]), forcas = Object.fromEntries(ids.map((id) => [id, T.forca(st, id, s)])), f = (id) => forcas[id];
      const ja = new Set(), casa = Object.fromEntries(ids.map((id) => [id, 0])), tab = zerada(ids), pais = (id) => M.clube(id).pais;
      const rodadas = DIAS[k].liga.map((d) => {
        let pares = null;
        for (let t = 0; !pares; t++) { // sem repetir adversário e, se der, sem rival do mesmo país
          const l = r.embaralhar(ids), p = [];
          while (l.length) {
            const a = l.pop(), i = l.findIndex((b) => (t > 300 || !ja.has(a + b)) && (t > 150 || pais(a) !== pais(b)));
            if (i < 0) break;
            p.push([a, l.splice(i, 1)[0]]);
          }
          if (p.length === ids.length / 2) pares = p;
        }
        return { data: dia(s, d), jogos: pares.map(([a, b]) => {
          if (casa[a] > casa[b]) [a, b] = [b, a];
          casa[a]++; ja.add(a + b); ja.add(b + a);
          return [a, b, ...r.partida(f(a), f(b))];
        }) };
      });
      for (const x of rodadas) for (const [a, b, m, n] of x.jogos) somar(tab, a, b, m, n);
      const o = ordenar(ids, tab), v = (l) => l.map((c) => c.v), dupla = (l, unico) => Array.from({ length: l.length / 2 }, (_, i) => r.confronto(l[2 * i], l[2 * i + 1], f, unico));
      const rep = Array.from({ length: 8 }, (_, i) => r.confronto(o[8 + i], o[23 - i], f)); // 9º x 24º, 10º x 23º…
      const oit = [1, 8, 5, 4, 3, 6, 7, 2].map((n) => r.confronto(o[n - 1], rep[8 - n].v, f));
      const qua = dupla(v(oit)), sem = dupla(v(qua)), fin = dupla(v(sem), true);
      return { ids, rodadas, fases: [rep, oit, qua, sem, fin].map((conf, i) => ({ nome: DIAS[k].fases[i][0], data: dia(s, DIAS[k].fases[i][1]), conf })), campeao: fin[0].v };
    });
  }
  // Copa europeia como está hoje
  T.europa = function (st, k, s) {
    const e = europa(st, k, s), hoje = T.hoje(st), t = tabelaAte(e, hoje), fases = e.fases.filter((x) => x.data < hoje);
    return { ...t, ids: e.ids, rodadas: e.rodadas, fases, datas: e.fases.map((x) => [x.nome, x.data]), campeao: fases.length === 5 ? e.campeao : null };
  };
  // Até onde um clube foi na copa europeia, ou null se não jogou
  T.campanhaEuropa = function (st, k, s, id) {
    const t = T.europa(st, k, s);
    if (!t.ids.includes(id)) return null;
    if (t.campeao === id) return "campeão da Europa";
    const f = t.fases.findLast((x) => x.conf.some((y) => y.a === id || y.b === id)), p = t.ordem.indexOf(id) + 1;
    if (!f) return t.feitas < 8 ? (t.feitas ? `${p}º na fase de liga` : `estreia em ${t.rodadas[0].data.split("-").reverse().slice(0, 2).join("/")}`) : p > 24 ? `${p}º na fase de liga, eliminado` : `${p}º na fase de liga`;
    const x = f.conf.find((y) => y.a === id || y.b === id), na = { Repescagem: "na repescagem", Oitavas: "nas oitavas", Quartas: "nas quartas", Semifinal: "na semifinal" }[f.nome];
    return f.nome === "Final" ? "vice-campeão" : x.v === id ? `passou ${na.replace(/^n/, "d")}` : `caiu ${na}`;
  };
  // Campeão da Champions que terminou neste ano: vai ao Mundial
  T.campeaoEuropeu = (st, ano) => europa(st, "ucl", ano - 1).campeao;

  // ---------- Seleções ----------
  const contDe = {};
  for (const [c, l] of Object.entries(D.continentes)) for (const p of l.split(" ")) contDe[p] = c;
  const deFora = {};
  for (const [p, l] of Object.entries(D.estrangeiros)) for (const n of l.split("|")) deFora[n] = p;
  T.nacao = (j) => j.nac || (j.real && (deFora[j.nome] || deFora[`${j.nome}*${j.pos}`])) || "BRA";
  T.selecao = (id) => (id?.startsWith("n-") ? { id, nomeCurto: M.pais(id.slice(2)), selecao: true } : null);
  // Bandeira em emoji; as nações do Reino Unido têm código próprio
  T.bandeira = function (nac) {
    const x = window.MUNDO.paises[nac] || "", reino = { ENG: "gbeng", SCO: "gbsct", WAL: "gbwls" }[nac];
    if (reino) return "\u{1F3F4}" + [...reino].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join("") + "\u{E007F}";
    return x.length === 2 ? [...x].map((c) => String.fromCodePoint(0x1f1a5 + c.charCodeAt(0))).join("") : "\u{1F3F3}\uFE0F";
  };

  const LISTA = { GOL: 3, DEF: 8, MEI: 7, ATA: 5 }, TITULAR = { GOL: 1, DEF: 4, MEI: 3, ATA: 3 };
  function convocar(st) {
    const por = {};
    for (const j of Object.values(st.jogadores).concat(M.lista(st))) {
      if (j.lesao > 4 || !j.clube) continue;
      (por[T.nacao(j)] = por[T.nacao(j)] || []).push(j);
    }
    const out = {};
    for (const [p, l] of Object.entries(por)) {
      l.sort((a, b) => b.forca - a.forca);
      const vistos = new Set(), n = { GOL: 0, DEF: 0, MEI: 0, ATA: 0 }, lista = [];
      let time = 0, banco = 0, reservas = 0;
      for (const j of l) {
        if (n[j.pos] >= LISTA[j.pos] || vistos.has(j.nome)) continue;
        vistos.add(j.nome); lista.push([j.id, j.nome, j.pos, j.clube, j.forca]);
        if (n[j.pos]++ < TITULAR[j.pos]) time += j.forca; else { banco += j.forca; reservas++; }
      }
      const falta = (alvo, k) => Object.entries(alvo).reduce((s, [q, m]) => s + Math.max(0, m - n[q]), 0) * k; // quem falta conta como jogador fraco
      out[p] = { lista, forca: Math.max(60, (0.85 * (time + falta(TITULAR, 58))) / 11 + (0.15 * (banco + Math.max(0, 12 - reservas) * 58)) / Math.max(12, reservas)) };
    }
    return out;
  }

  // ---------- Copa do Mundo ----------
  const CONVOCACAO = "05-18", FASE_GRUPOS = ["06-17", "06-23", "06-27"];
  const FASES_COPA = [["Fase de 32", "07-02"], ["Oitavas", "07-06"], ["Quartas", "07-11"], ["Semifinal", "07-15"], ["Terceiro lugar", "07-18"], ["Final", "07-19"]];
  T.anoDeCopa = (ano) => ano >= 2026 && (ano - 2026) % 4 === 0;
  T.proximaCopa = (ano) => ano + ((4 - ((ano - 2026) % 4)) % 4 || 4);
  T.sedes = (ano) => D.sedes[ano] || [];
  T.DATAS_COPA = { convocacao: CONVOCACAO, grupos: FASE_GRUPOS, fases: FASES_COPA };

  function sortearGrupos(st) {
    if (st.ano === 2026) return D.grupos2026.map((g) => g.split(" "));
    const times = convocar(st), r = dado(st.seed, "eliminatorias", st.ano), nota = {}, sedes = T.sedes(st.ano);
    for (const p of Object.keys(contDe)) nota[p] = (times[p]?.forca || 55) + r.next() * 7;
    const melhores = (l) => l.sort((a, b) => sedes.includes(b) - sedes.includes(a) || nota[b] - nota[a]), vao = [], sobra = [];
    for (const [c, n] of Object.entries(D.vagas)) {
      const l = melhores(Object.keys(contDe).filter((p) => contDe[p] === c));
      vao.push(...l.slice(0, n));
      if (c !== "EUR") sobra.push(...l.slice(n));
    }
    vao.push(...melhores(sobra).slice(0, 2));
    melhores(vao);
    const potes = [0, 1, 2, 3].map((i) => vao.slice(12 * i, 12 * i + 12));
    let bom = null, menos = 99;
    for (let t = 0; t < 600 && menos; t++) { // até duas europeias por grupo e uma dos outros continentes
      const m = potes.map(r.embaralhar), g = m[0].map((_, i) => m.map((p) => p[i]));
      const ruim = g.reduce((s, x) => { const q = {}; for (const p of x) q[contDe[p]] = (q[contDe[p]] || 0) + 1; return s + Object.entries(q).reduce((u, [c, n]) => u + Math.max(0, n - (c === "EUR" ? 2 : 1)), 0); }, 0);
      if (ruim < menos) { menos = ruim; bom = g; }
    }
    return bom;
  }

  // Chave oficial de 48 seleções, na ordem em que os vencedores se cruzam. "1A" = primeiro do grupo A, "3ABC" = um terceiro desses grupos
  const CHAVE = ["1E 3ABCDF", "1I 3CDFGH", "2A 2B", "1F 2C", "2K 2L", "1H 2J", "1D 3BEFIJ", "1G 3AEHIJ", "1C 2F", "2E 2I", "1A 3CEFHI", "1L 3EHIJK", "1J 2H", "2D 2G", "1B 3EFGIJ", "1K 3DEIJL"].map((x) => x.split(" "));

  function jogarCopa(st, c) {
    return guardar(st, `copa|${c.ano}`, () => {
      const r = dado(st.seed, "copa", c.ano), sedes = T.sedes(c.ano), f = (id) => 75 + (c.forca[id.slice(2)] - 75) * 1.2 + (sedes.includes(id.slice(2)) ? 1.5 : 0);
      const grupos = c.grupos.map((g) => ({ ids: g.map((p) => "n-" + p) }));
      for (const g of grupos) {
        g.rodadas = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]]].map((l, i) => ({ data: `${c.ano}-${FASE_GRUPOS[i]}`, jogos: l.map(([a, b]) => [g.ids[a], g.ids[b], ...r.partida(f(g.ids[a]), f(g.ids[b]), 0)]) }));
        g.fim = tabelaAte(g, "9999");
      }
      const letra = (x) => "ABCDEFGHIJKL".indexOf(x), saldo = (l) => l.gp - l.gc;
      const terc = grupos.map((g, i) => ({ i, id: g.fim.ordem[2], l: g.fim.tab[g.fim.ordem[2]] })).sort((a, b) => b.l.p - a.l.p || saldo(b.l) - saldo(a.l) || b.l.gp - a.l.gp || a.i - b.i).slice(0, 8);
      // Encaixa os oito terceiros nas vagas permitidas para cada um
      const vaga = CHAVE.filter((x) => x[1][0] === "3").map((x) => x[1]), dono = {};
      const encaixar = (n) => n === vaga.length || terc.some((t) => {
        if (Object.values(dono).includes(t.id) || !vaga[n].slice(1).includes("ABCDEFGHIJKL"[t.i])) return false;
        dono[vaga[n]] = t.id;
        return encaixar(n + 1) || (delete dono[vaga[n]], false);
      });
      encaixar(0);
      const quem = (x) => (x[0] === "3" ? dono[x] : grupos[letra(x[1])].fim.ordem[+x[0] - 1]);
      const v = (l) => l.map((x) => x.v), perdeu = (x) => (x.v === x.a ? x.b : x.a), dupla = (l) => Array.from({ length: l.length / 2 }, (_, i) => r.confronto(l[2 * i], l[2 * i + 1], f, true));
      const d32 = dupla(CHAVE.flat().map(quem)), oit = dupla(v(d32)), qua = dupla(v(oit)), sem = dupla(v(qua)), ter = dupla(sem.map(perdeu)), fin = dupla(v(sem));
      const fases = [d32, oit, qua, sem, ter, fin].map((conf, i) => ({ nome: FASES_COPA[i][0], data: `${c.ano}-${FASES_COPA[i][1]}`, conf }));
      // Quem fez cada gol
      const gols = [], marcar = (id, n, data) => {
        const l = c.elencos?.[id.slice(2)] || [], peso = l.map((j) => ({ GOL: 0, DEF: 0.5, MEI: 2, ATA: 6 }[j[2]] * Math.exp((j[4] - 80) / 7))), total = peso.reduce((a, b) => a + b, 0);
        for (let i = 0; i < n && total; i++) { let x = r.next() * total, k = 0; while (k < l.length - 1 && (x -= peso[k]) > 0) k++; gols.push([data, id, l[k][1], l[k][3]]); }
      };
      for (const g of grupos) for (const x of g.rodadas) for (const [a, b, m, n] of x.jogos) { marcar(a, m, x.data); marcar(b, n, x.data); }
      for (const x of fases) for (const y of x.conf) { marcar(y.a, y.t[0], x.data); marcar(y.b, y.t[1], x.data); }
      return { grupos, fases, gols, terceiros: terc.map((t) => t.id), campeao: fin[0].v, vice: perdeu(fin[0]), terceiro: ter[0].v };
    });
  }

  function artilheiros(gols) {
    const n = {};
    for (const [, id, nome, clube] of gols) { const k = id + nome; (n[k] = n[k] || { id, nome, clube, gols: 0 }).gols++; }
    return Object.values(n).sort((a, b) => b.gols - a.gols || a.nome.localeCompare(b.nome));
  }

  // Copa como está hoje, ou null se não é ano de Copa
  T.copa = function (st) {
    const c = st.copaMundo, hoje = T.hoje(st);
    if (c?.ano !== st.ano) return null;
    if (!c.forca) return { ano: c.ano, rodada: 0, fases: [], gols: [], grupos: c.grupos.map((g) => { const ids = g.map((p) => "n-" + p); return { ordem: ids, tab: zerada(ids) }; }) };
    const j = jogarCopa(st, c), fases = j.fases.filter((x) => x.data < hoje), fim = fases.length === j.fases.length;
    return { ano: c.ano, elencos: c.elencos, rodada: FASE_GRUPOS.filter((d) => `${c.ano}-${d}` < hoje).length, grupos: j.grupos.map((g) => ({ ...tabelaAte(g, hoje), rodadas: g.rodadas })), terceiros: j.terceiros, fases, artilheiros: artilheiros(j.gols.filter((x) => x[0] < hoje)), campeao: fim ? j.campeao : null, vice: fim ? j.vice : null, terceiro: fim ? j.terceiro : null };
  };

  // Até onde uma seleção foi
  T.campanhaCopa = function (st, nac = "BRA") {
    const c = T.copa(st), id = "n-" + nac;
    if (!c) return null;
    const g = c.grupos.findIndex((x) => x.ordem.includes(id));
    if (g < 0) return "não se classificou";
    if (c.campeao === id) return "campeão do mundo";
    const f = c.fases.findLast((x) => x.conf.some((y) => y.a === id || y.b === id)), letra = "ABCDEFGHIJKL"[g];
    if (!f) return c.rodada === 0 ? `Grupo ${letra}, estreia em junho` : `${c.grupos[g].ordem.indexOf(id) + 1}º no Grupo ${letra}${c.fases.length ? ", eliminado" : ""}`;
    const y = f.conf.find((z) => z.a === id || z.b === id), na = { "Fase de 32": "na fase de 32", Oitavas: "nas oitavas", Quartas: "nas quartas", Semifinal: "na semifinal" }[f.nome];
    if (f.nome === "Terceiro lugar") return y.v === id ? "terceiro lugar" : "quarto lugar";
    if (f.nome === "Final") return "vice-campeão";
    return y.v === id ? `passou ${na.replace(/^n/, "d")}` : f.nome === "Semifinal" ? "vai disputar o terceiro lugar" : `caiu ${na}`;
  };

  // ---------- Andamento ----------
  T.POR_CONVOCADO = 1000; // o que a FIFA paga ao clube por jogador convocado, em R$ mil
  T.avancar = function (st) {
    const hoje = T.hoje(st), antes = st.torneiosAte || hoje, novo = (d) => d >= antes && d < hoje && Date.parse(hoje) - Date.parse(d) < 21 * 864e5;
    if (T.anoDeCopa(st.ano)) {
      if (st.copaMundo?.ano !== st.ano) st.copaMundo = { ano: st.ano, grupos: sortearGrupos(st) };
      const c = st.copaMundo, dataConv = `${st.ano}-${CONVOCACAO}`;
      if (!c.forca && dataConv < hoje) {
        const t = convocar(st), vao = c.grupos.flat();
        c.forca = Object.fromEntries(vao.map((p) => [p, Math.round(10 * (t[p]?.forca || 60)) / 10]));
        c.elencos = Object.fromEntries(vao.map((p) => [p, t[p]?.lista || []]));
        delete memo[`copa|${st.ano}`];
        if (novo(dataConv)) convocados(st, c);
      }
    }
    if (antes < hoje) noticias(st, novo);
    st.torneiosAte = hoje;
  };

  function convocados(st, c) {
    const h = st.clubes[st.humano], meus = [];
    for (const [p, l] of Object.entries(c.elencos)) for (const [id, nome, , clube] of l) if (clube === h.id && st.jogadores[id]) {
      st.jogadores[id].moral = Math.min(100, st.jogadores[id].moral + 8);
      meus.push(`${nome} (${M.pais(p)})`);
    }
    if (!meus.length) return void BFC.noticia(st, `Saem os convocados para a Copa do Mundo. Ninguém do ${h.nomeCurto} está na lista.`);
    h.caixa += T.POR_CONVOCADO * meus.length;
    BFC.noticia(st, `Convocados do ${h.nomeCurto} para a Copa do Mundo: ${meus.join(", ")}. A FIFA paga ${BFC.dinheiro(T.POR_CONVOCADO * meus.length)} ao clube.`);
  }

  function noticias(st, novo) {
    const n = (id) => (T.selecao(id) || M.clube(id)).nomeCurto, placar = (x) => `${n(x.a)} ${x.t[0]} x ${x.t[1]} ${n(x.b)}${x.pen ? ` (${x.pen[0]} x ${x.pen[1]} nos pênaltis)` : ""}`, s = st.ano - 1;
    for (const k of ["uel", "ucl"]) if (novo(dia(s, DIAS[k].fases[4][1]))) { const e = europa(st, k, s); BFC.noticia(st, `${n(e.campeao)} é campeão da ${T.NOMES[k]}. Final: ${placar(e.fases[4].conf[0])}.`); }
    if (novo(`${st.ano}-05-23`)) BFC.noticia(st, `Campeões na Europa: ${["ENG1", "ESP1", "ITA1", "GER1", "FRA1"].map((k) => `${n(final(st, k, s)[0])} (${T.paisLiga(k)})`).join(", ")}.`);
    const c = st.copaMundo;
    if (c?.ano !== st.ano || !c.forca) return;
    const j = jogarCopa(st, c);
    if (novo(`${st.ano}-${FASE_GRUPOS[2]}`) && c.forca.BRA) BFC.noticia(st, `Copa do Mundo: o Brasil termina a fase de grupos em ${j.grupos.find((g) => g.ids.includes("n-BRA")).fim.ordem.indexOf("n-BRA") + 1}º lugar.`);
    for (const f of j.fases) {
      if (!novo(f.data)) continue;
      const x = f.conf.find((y) => y.a === "n-BRA" || y.b === "n-BRA");
      if (f.nome === "Final") BFC.noticia(st, `Copa do Mundo: seleção campeã, ${n(j.campeao)}. Final: ${placar(x || f.conf[0])}.`);
      else if (x) BFC.noticia(st, `Copa do Mundo, ${f.nome.toLowerCase()}: ${placar(x)}. O Brasil ${f.nome === "Terceiro lugar" ? (x.v === "n-BRA" ? "fica em terceiro" : "fica em quarto") : x.v === "n-BRA" ? "avança" : f.nome === "Semifinal" ? "disputa o terceiro lugar" : "está fora"}.`);
    }
  }

  // Fim do ano, ainda no ano que termina: campeões do resumo e galeria da Copa. A lista de convocados sai do jogo salvo
  T.aoFimTemporada = function (st, resumo) {
    for (const k of ["ucl", "uel"]) resumo.campeoes.push({ comp: T.NOMES[k], clube: M.clube(europa(st, k, st.ano - 1).campeao).nomeCurto });
    const c = T.copa(st);
    if (!c?.campeao) return;
    const a = c.artilheiros[0];
    (st.copaHist = st.copaHist || []).unshift({ ano: st.ano, campeao: c.campeao, vice: c.vice, terceiro: c.terceiro, brasil: T.campanhaCopa(st), artilheiro: a ? [a.nome, a.gols] : null });
    resumo.campeoes.push({ comp: T.NOMES.copa, clube: T.selecao(c.campeao).nomeCurto });
    delete st.copaMundo;
  };
})();
