// Bastidores FC — uso privado, estudo. Não distribuir.
// Forma de cada estádio para o 3D (js/cena3d.js). Medidas em metros, aproximadas a partir de fotos.
// O campo fica deitado no eixo leste-oeste: S e N são as laterais, L e O ficam atrás dos gols, c inclui as curvas entre os lados citados.
//   base      { a, b, n } oval (n = 2 elipse; maior, mais reto) ou { a, b, r } retângulo de cantos com raio r. a e b: do centro à primeira fila
//   pista     cor da pista de atletismo, se houver
//   setores   { onde, aneis: [{ f: filas, s: altura do degrau, vao: muro antes do anel, rec: recuo }], cor: [assentos], mistura, bloco, muro }
//   cobertura { onde, ini, sobra, h: [borda interna, meio, borda externa] acima do topo, cor: [], gomos, dobra, nervuras }
//   fachada   { tipo: costelas | galerias | petalas | listras | painel | talude, cor: [], n }
(function () {
  const branco = "#eef1f2", concreto = "#b9b6ae", F = {};
  const oval = (a, b, n = 2.3) => ({ a, b, n }), ret = (a, b, r) => ({ a, b, r });

  F.maracana = {
    cap: 78800, base: oval(69, 49, 2.35),
    setores: [{ onde: "tudo", aneis: [{ f: 27, s: 0.3 }, { f: 31, s: 0.42, vao: 3 }], cor: ["#e8c33a", "#2f74b8", "#e9edf0", "#5aa0d6"], mistura: true }],
    cobertura: [{ onde: "tudo", ini: 11, sobra: 7, h: [5, 7.6, 4], cor: [branco, "#dfe3e4"], gomos: 60, dobra: 1.1 }],
    fachada: { tipo: "galerias", cor: ["#cbc6b8", "#4a4d50"], n: 60 },
    entorno: { piso: "#a9a69c", casas: 0.9, arvores: 0.5, vizinhos: "maracana" },
  };
  F.mineirao = {
    cap: 61800, base: oval(70, 51, 2.3),
    setores: [{ onde: "tudo", aneis: [{ f: 24, s: 0.31 }, { f: 24, s: 0.44, vao: 3.4 }], cor: ["#8f979d", "#a9b0b5"], mistura: true }],
    cobertura: [
      { onde: "tudo", ini: 9, fim: 25, h: [6.2, 6.4, 6], cor: [branco] },
      { onde: "tudo", ini: 25, sobra: 7, h: [5.6, 5.2, 4], cor: ["#39424f", "#465161"], gomos: 88, nervuras: { n: 88, cor: "#c9c6bd", alt: 1.3 } },
    ],
    fachada: { tipo: "costelas", cor: [concreto, "#4c5258"], n: 88, pe: 1, boca: 7 },
    entorno: { piso: "#aeaaa0", casas: 0.3, arvores: 1, agua: 2.4 },
  };
  F.beirario = {
    cap: 50100, base: oval(66, 48, 2.5),
    setores: [{ onde: "tudo", aneis: [{ f: 24, s: 0.32 }, { f: 22, s: 0.45, vao: 3.2 }], cor: ["#c2202b", "#c2202b", "#a81a24"], bloco: 6 }],
    fachada: { tipo: "petalas", cor: [branco, "#818a90"], n: 65, ini: 8 },
    entorno: { piso: "#8f9391", casas: 0.2, arvores: 0.8, agua: 3.9, avenida: true },
  };
  F.mrv = {
    cap: 46000, base: ret(60, 42, 16),
    setores: [{ onde: "tudo", aneis: [{ f: 20, s: 0.4 }, { f: 7, s: 0.5, vao: 3.4 }, { f: 18, s: 0.62, vao: 3.4 }], cor: ["#5b6066", "#6d7278"], bloco: 8 }],
    fachada: { tipo: "listras", cor: ["#e9e4d8", "#57514b"], n: 46, ini: 11 },
    entorno: { piso: "#a29f98", casas: 0.5, arvores: 0.8 }, letreiro: true,
  };
  F.neoquimica = {
    cap: 49200, base: { ...ret(60, 41, 5), quina: true },
    setores: [
      { onde: "SN", aneis: [{ f: 20, s: 0.4 }, { f: 6, s: 0.5, vao: 3.4 }, { f: 18, s: 0.62, vao: 3.4 }], cor: ["#f1f3f3", "#dfe3e4"], bloco: 9, muro: ["#f0f2f2", "#7fa0b5"] },
      { onde: "LO", aneis: [{ f: 30, s: 0.42 }], cor: ["#f1f3f3", "#dfe3e4"], bloco: 9, muro: ["#cfd4d6", "#59636b"] },
    ],
    cobertura: [{ onde: "tudo", ini: 5, sobra: 9, h: [8, 9, 6.5], esp: 3.2, cor: [branco], pilares: "SN" }],
    fachada: { tipo: "painel", onde: "SN", cor: ["#f4f6f6", "#e6eaeb"], vidro: "#5f8aa6", n: 34 },
    entorno: { piso: "#7f8488", casas: 0.5, arvores: 0.35, vagas: true }, letreiro: true,
  };
  F.baixada = {
    cap: 42400, base: { ...ret(58, 39.5, 4), quina: true },
    setores: [{ onde: "tudo", aneis: [{ f: 20, s: 0.42 }, { f: 19, s: 0.62, vao: 4 }], cor: ["#b3222c", "#33373b", "#b3222c"], bloco: 7 }],
    cobertura: [{ onde: "tudo", ini: 3, sobra: 8, h: [8, 8, 8], esp: 3.6, cor: ["#d7dbdd", "#b9bfc3"], gomos: 64, planas: true }],
    fachada: { tipo: "painel", cor: ["#c9ced1", "#b4bbc0"], n: 90, aberto: 0.42, estrutura: "#7d868d" },
    entorno: { piso: "#8d9092", casas: 1, arvores: 0.9, perto: true },
  };
  F.fontenova = {
    cap: 47900, base: oval(66, 48, 2.4),
    setores: [
      { onde: "SNOc", aneis: [{ f: 18, s: 0.33 }, { f: 8, s: 0.4, vao: 3 }, { f: 17, s: 0.5, vao: 3 }], cor: ["#3aa7a0", "#2f918c", "#58bdb4"], bloco: 5 },
      { onde: "resto", aneis: [{ f: 18, s: 0.4 }], cor: ["#3aa7a0", "#2f918c"], bloco: 5 },
    ],
    cobertura: [{ onde: "tudo", ini: 9, sobra: 6, h: [5, 9, 3.5], cor: [branco, "#d9dedf"], gomos: 36, dobra: 1.9 }],
    fachada: { tipo: "galerias", cor: ["#e4e6e4", "#3f464c"], n: 72 },
    entorno: { piso: "#a8a093", casas: 1, arvores: 0.6, agua: 1.2 },
  };
  F.morumbis = {
    cap: 66800, base: oval(78, 55, 2.3), piso: "#7c4a40",
    setores: [{ onde: "tudo", aneis: [{ f: 14, s: 0.3 }, { f: 12, s: 0.4, vao: 3.6 }, { f: 26, s: 0.44, vao: 4 }], cor: ["#c0242e", "#c0242e", "#c0242e", "#b01f29", "#c0242e", "#dcdfe0"], bloco: 7 }],
    fachada: { tipo: "costelas", cor: ["#d2cfc6", "#8d8b85"], n: 72, pe: 5, boca: 1.5 },
    luzes: "borda", entorno: { piso: "#96958f", casas: 0.8, arvores: 0.9 },
  };
  F.allianz = {
    cap: 43700, base: ret(59, 41, 17),
    setores: [
      { onde: "SNLc", aneis: [{ f: 21, s: 0.4 }, { f: 6, s: 0.5, vao: 3.2 }, { f: 17, s: 0.62, vao: 3.4 }], cor: ["#1f7a45", "#2b9457", "#1f7a45"], bloco: 6 },
      { onde: "resto", aneis: [{ f: 21, s: 0.4 }, { f: 8, s: 0.55, vao: 3.4 }], cor: ["#1f7a45", "#2b9457"], bloco: 6 },
    ],
    cobertura: [{ onde: "tudo", ini: 6, sobra: 5, h: [8, 9.5, 6], esp: 2.6, cor: ["#d9dddf", "#c3c9cc"], gomos: 40, nervuras: { n: 40, cor: "#f3f5f5", alt: 2.2 } }],
    fachada: { tipo: "painel", cor: ["#c5cbce", "#99a1a6", "#dfe3e4"], n: 110, onda: 2.2 },
    entorno: { piso: "#8b8e90", casas: 0.4, arvores: 0.5, predios: true, perto: true }, letreiro: true,
  };
  F.saojanuario = {
    cap: 21900, base: { ...ret(62, 44, 40), ro: 6 },
    setores: [
      { onde: "N", aneis: [{ f: 22, s: 0.5 }], cor: ["#23272b", "#e6e9ea"], bloco: 7, muro: ["#eadfc6", "#7c6a50"] },
      { onde: "SLc", aneis: [{ f: 24, s: 0.44 }], cor: ["#e3e6e7", "#1f2326", "#1f2326"], bloco: 8, muro: ["#e4dcc8", "#8a7d68"] },
      { onde: "resto", aneis: [{ f: 24, s: 0.44 }], cor: ["#1f2326", "#e3e6e7"], bloco: 8, muro: ["#e4dcc8", "#8a7d68"], so: "NL" },
    ],
    cobertura: [{ onde: "N", ini: 2, sobra: 1, h: [6, 5.4, 4.4], cor: ["#c9c8c2"], pilares: "N" }],
    luzes: "torres", entorno: { piso: "#90908a", casas: 1, arvores: 0.4, perto: true, quadra: true },
  };
  F.niltonsantos = {
    cap: 44700, base: oval(92, 57, 2.7), pista: "#2f86c4",
    setores: [{ onde: "tudo", aneis: [{ f: 18, s: 0.42 }, { f: 18, s: 0.6, vao: 4 }], cor: ["#d9dde0", "#2a2e33", "#aeb5ba"], bloco: 7 }],
    cobertura: [
      { onde: "S", ini: 4, sobra: 5, h: [13, 11, 6], cor: ["#cfd5d9", "#bfc6cb"], gomos: 30 }, { onde: "N", ini: 4, sobra: 5, h: [13, 11, 6], cor: ["#cfd5d9", "#bfc6cb"], gomos: 30 },
      { onde: "L", ini: 8, sobra: 5, h: [10, 9, 6], cor: ["#cfd5d9", "#bfc6cb"], gomos: 30 }, { onde: "O", ini: 8, sobra: 5, h: [10, 9, 6], cor: ["#cfd5d9", "#bfc6cb"], gomos: 30 },
    ],
    arcos: { lat: 42, gol: 30, cor: "#f2f4f5" }, fachada: { tipo: "galerias", cor: ["#cdd1d3", "#454c53"], n: 56 },
    entorno: { piso: "#93918b", casas: 1, arvores: 0.3 },
  };
  F.mangueirao = {
    cap: 50000, base: oval(93, 60, 2.3), pista: "#b5553c",
    setores: [{ onde: "tudo", aneis: [{ f: 20, s: 0.32 }, { f: 17, s: 0.46, vao: 3.4 }], cor: ["#2b4ea0", "#e8ebec", "#b82d37"], bloco: 5 }],
    cobertura: [{ onde: "tudo", ini: 5, sobra: 6, h: [8.5, 7.5, 4], cor: [branco, "#dbe0e2"], gomos: 48, nervuras: { n: 48, cor: "#f5f7f7", alt: 1.1 } }],
    fachada: { tipo: "costelas", cor: ["#d8d3c6", "#8d5a45"], n: 60, pe: 2, boca: 6 },
    entorno: { piso: "#8b8c88", casas: 0.3, arvores: 1, vagas: true },
  };
  F.gremio = {
    cap: 55700, base: ret(60, 42, 20),
    setores: [{ onde: "tudo", aneis: [{ f: 22, s: 0.4 }, { f: 5, s: 0.5, vao: 3.2 }, { f: 5, s: 0.5, vao: 3.2 }, { f: 18, s: 0.64, vao: 3.4 }], cor: ["#1e78b8", "#1a69a3", "#1e78b8"], bloco: 6 }],
    cobertura: [{ onde: "tudo", ini: 6, sobra: 7, h: [7, 9, 5], esp: 2, cor: [branco, "#d8dddf"], gomos: 56, nervuras: { n: 56, cor: "#ffffff", alt: 2 } }],
    fachada: { tipo: "costelas", cor: ["#eef1f2", "#3f7fae"], n: 56, pe: 1.5, boca: 7, fina: true },
    entorno: { piso: "#9a9b98", casas: 0.5, arvores: 0.5, avenida: true }, letreiro: true,
  };
  F.vila = {
    cap: 16100, base: ret(56.5, 38, 3),
    setores: [
      { onde: "S", aneis: [{ f: 9, s: 0.42 }, { f: 10, s: 0.62, vao: 3.4 }], cor: ["#24282c", "#e8ebec"], bloco: 5, muro: ["#eceeee", "#33393f"] },
      { onde: "N", aneis: [{ f: 8, s: 0.42 }, { f: 7, s: 0.6, vao: 5.5 }], cor: ["#24282c", "#24282c", "#e8ebec"], bloco: 4, muro: ["#eceeee", "#33393f"] },
      { onde: "L", aneis: [{ f: 16, s: 0.52 }], cor: ["#24282c", "#e8ebec"], bloco: 4, muro: ["#e2e5e6", "#565d64"] },
      { onde: "O", aneis: [{ f: 7, s: 0.42 }, { f: 9, s: 0.62, vao: 4 }], cor: ["#24282c", "#e8ebec"], bloco: 4, muro: ["#e2e5e6", "#565d64"] },
    ],
    cobertura: [{ onde: "S", ini: 4, sobra: 1, h: [5.5, 5, 4], cor: [branco], pilares: "S" }, { onde: "N", ini: 5, sobra: 1, h: [5.2, 4.8, 4], cor: ["#d9dddf"], pilares: "N" }],
    luzes: "torres", entorno: { piso: "#85888a", casas: 1, predios: true, arvores: 0.3, perto: true },
  };
  F.barradao = {
    cap: 30800, base: ret(62, 43, 26),
    setores: [{ onde: "SLOc", aneis: [{ f: 34, s: 0.46 }], cor: ["#b9232d", "#23262a"], bloco: 10 }, { onde: "N", aneis: [{ f: 12, s: 0.44 }, { f: 6, s: 0.55, vao: 4 }], cor: ["#b9232d", "#23262a"], bloco: 8, muro: ["#d8d6d0", "#7d2830"] }],
    cobertura: [{ onde: "N", ini: 9, sobra: 1, h: [4.6, 4.3, 3.8], cor: ["#c9cdd0"] }],
    fachada: { tipo: "talude", onde: "SLOc", cor: ["#567a3c", "#4b6d35"] },
    luzes: "torres", entorno: { piso: "#6f8a52", casas: 0.3, arvores: 1 },
  };
  F.couto = {
    cap: 40500, base: oval(63, 45, 2.7),
    setores: [
      { onde: "SOc", aneis: [{ f: 24, s: 0.42 }, { f: 18, s: 0.62, vao: 4 }], cor: ["#1f7a45", "#e7ebe9", "#1f7a45"], bloco: 6, muro: ["#eef1ef", "#4e6a5a"] },
      { onde: "resto", aneis: [{ f: 26, s: 0.42 }], cor: ["#1f7a45", "#2a8f54"], bloco: 6, muro: ["#e2e6e4", "#4e6a5a"] },
    ],
    cobertura: [{ onde: "S", ini: 14, sobra: 2, h: [5, 4.6, 3.6], cor: ["#dfe3e2"] }],
    luzes: "torres", entorno: { piso: "#868a8a", casas: 0.8, predios: true, arvores: 0.5, perto: true }, letreiro: true,
  };
  F.conda = {
    cap: 20100, base: ret(57.5, 39, 4),
    setores: [
      { onde: "S", aneis: [{ f: 24, s: 0.48 }], cor: ["#1f7d46", "#e3b93a", "#1f7d46"], bloco: 5, muro: ["#e6eae7", "#52705f"] }, { onde: "N", aneis: [{ f: 22, s: 0.48 }], cor: ["#1f7d46", "#e9ecea"], bloco: 6, muro: ["#e6eae7", "#52705f"] },
      { onde: "LO", aneis: [{ f: 16, s: 0.45 }], cor: ["#1f7d46", "#e3b93a"], bloco: 4, muro: ["#dfe3e1", "#4f6f5d"] },
    ],
    cobertura: [{ onde: "N", ini: 5, sobra: 1, h: [5.4, 5, 4], cor: ["#2a8550"], pilares: "N" }],
    luzes: "torres", entorno: { piso: "#858987", casas: 0.7, predios: true, arvores: 0.5, perto: true },
  };
  F.cicero = {
    cap: 15000, base: ret(58, 40, 4),
    setores: [
      { onde: "S", aneis: [{ f: 20, s: 0.46 }], cor: ["#d4d8da", "#b9232d"], bloco: 8, muro: ["#eceeee", "#8a9299"] }, { onde: "N", aneis: [{ f: 18, s: 0.46 }], cor: ["#d4d8da", "#30353a"], bloco: 8, muro: ["#eceeee", "#8a9299"] },
      { onde: "LO", aneis: [{ f: 14, s: 0.46 }], cor: ["#c3c8cb"], muro: ["#aab1b6", "#5d656c"] },
    ],
    cobertura: [{ onde: "S", ini: 5, sobra: 1, h: [5, 4.7, 4], cor: [branco], pilares: "S" }],
    luzes: "torres", entorno: { piso: "#80867f", casas: 0.6, arvores: 0.8 },
  };
  F.maiao = {
    cap: 15000, base: oval(84, 52, 2.7), pista: "#55595c",
    setores: [
      { onde: "S", aneis: [{ f: 22, s: 0.48 }], cor: ["#e4c02f", "#1e7a45"], bloco: 6, muro: ["#eef0ee", "#5b7898"] }, { onde: "N", aneis: [{ f: 20, s: 0.46 }], cor: ["#2f6fb8", "#2a63a5"], bloco: 6, muro: ["#d9dcdc", "#6e7478"] },
      { onde: "LO", aneis: [{ f: 14, s: 0.44 }], cor: ["#1e7a45", "#e4c02f"], bloco: 6, muro: ["#e9e6da", "#8a8674"] },
    ],
    cobertura: [{ onde: "S", ini: 7, sobra: 1, h: [5, 4.8, 4], cor: ["#cfd4d6"], pilares: "S" }],
    luzes: "torres", entorno: { piso: "#7d8b66", casas: 0.5, arvores: 0.8 },
  };

  // ---------- Séries B e C: sem foto no álbum, montados pela forma geral conhecida ----------
  F.castelao = {
    cap: 63900, base: ret(62, 44, 24),
    setores: [{ onde: "tudo", aneis: [{ f: 24, s: 0.4 }, { f: 7, s: 0.5, vao: 3.4 }, { f: 22, s: 0.62, vao: 3.4 }], cor: ["#9aa3aa", "#2f6fb0", "#c9ced2"], mistura: true }],
    cobertura: [{ onde: "tudo", ini: 8, sobra: 8, h: [6, 7.5, 5], esp: 1.6, cor: [branco, "#dce0e2"], gomos: 60, nervuras: { n: 60, cor: "#f5f7f7", alt: 1.8 } }],
    fachada: { tipo: "costelas", cor: ["#e6e9ea", "#59636b"], n: 60, pe: 6, boca: 8, fina: true }, entorno: { piso: "#a19f98", casas: 0.8, arvores: 0.5, vagas: true },
  };
  F.pernambuco = {
    cap: 44300, base: ret(61, 42, 16),
    setores: [{ onde: "tudo", aneis: [{ f: 22, s: 0.4 }, { f: 6, s: 0.5, vao: 3.2 }, { f: 17, s: 0.62, vao: 3.4 }], cor: ["#c22a33", "#a8232b"], bloco: 6 }],
    cobertura: [{ onde: "tudo", ini: 7, sobra: 5, h: [7, 8, 5], esp: 1.6, cor: [branco, "#e0e4e6"], gomos: 44 }],
    fachada: { tipo: "painel", cor: ["#f3f6f7", "#d7e2e8"], n: 60, onda: 1.4 }, entorno: { piso: "#9b9a93", casas: 0, arvores: 1, vagas: true },
  };
  const quatro = (cores, teto) => ({ cap: 42800, base: ret(59, 41, 3), setores: ["S", "N", "L", "O"].map((onde) => ({ onde, aneis: [{ f: 20, s: 0.4 }, { f: 18, s: 0.62, vao: 4 }], cor: cores, mistura: true, muro: ["#dfe2e3", "#565f66"] })), cobertura: ["S", "N", "L", "O"].map((onde) => ({ onde, ini: 4, sobra: 4, h: [9, 8, 6], esp: 1.6, cor: teto, gomos: 20, nervuras: { n: 20, cor: "#e9ecee", alt: 1.5 } })), entorno: { piso: "#9a9b94", casas: 0.4, arvores: 1, vagas: true } });
  F.pantanal = quatro(["#3b8f4d", "#e2c33a", "#d98a2b", "#5aa764"], [branco, "#d9dde0"]);
  F.independencia = {
    cap: 23000, base: ret(57, 39, 5),
    setores: [{ onde: "SNO", aneis: [{ f: 14, s: 0.44 }, { f: 13, s: 0.66, vao: 3.6 }], cor: ["#2b7a4a", "#e3e6e7"], bloco: 6, muro: ["#e8eaea", "#4d565d"] }],
    cobertura: [{ onde: "S", ini: 4, sobra: 2, h: [6, 5.6, 4.4], cor: ["#cfd4d8"], pilares: "S" }, { onde: "N", ini: 4, sobra: 2, h: [6, 5.6, 4.4], cor: ["#cfd4d8"], pilares: "N" }],
    luzes: "torres", entorno: { piso: "#878a8b", casas: 1, predios: true, arvores: 0.4, perto: true },
  };
  F.coberta = { // Raulino de Oliveira, Fonte Luminosa: retangulares e cobertos
    cap: 20000, base: ret(58, 40, 6),
    setores: [{ onde: "tudo", aneis: [{ f: 26, s: 0.48 }], cor: ["clube", "#dfe3e5"], bloco: 6, muro: ["#e4e7e8", "#59626a"] }],
    cobertura: [{ onde: "tudo", ini: 5, sobra: 3, h: [7, 6.4, 5], cor: [branco, "#d7dcdf"], gomos: 44, pilares: "SNLO" }], entorno: { piso: "#8f918f", casas: 0.8, arvores: 0.6 },
  };
  F.olimpico = { // oval aberto, com pista
    cap: 16000, base: oval(88, 55, 2.6), pista: "#a5523c",
    setores: [{ onde: "S", aneis: [{ f: 26, s: 0.48 }], cor: ["clube", "#d6dadc"], bloco: 6, muro: ["#dcd9d0", "#7a766c"] }, { onde: "resto", aneis: [{ f: 17, s: 0.44 }], cor: ["#c4c2ba", "#b6b4ac"], bloco: 6, muro: ["#cbc8be", "#7a766c"] }],
    cobertura: [{ onde: "S", ini: 9, sobra: 1, h: [5, 4.6, 3.8], cor: ["#cfd3d4"], pilares: "S" }], luzes: "torres", entorno: { piso: "#7d8670", casas: 0.6, arvores: 0.8 },
  };
  F.tigela = { // oval fechado sem pista: Brinco de Ouro, Rei Pelé, Ilha do Retiro
    cap: 28000, base: oval(65, 46, 2.6),
    setores: [{ onde: "S", aneis: [{ f: 20, s: 0.44 }, { f: 12, s: 0.6, vao: 3.6 }], cor: ["clube", "#dfe2e3"], bloco: 6, muro: ["#e2e2dc", "#6e726f"] }, { onde: "resto", aneis: [{ f: 28, s: 0.44 }], cor: ["#c9c7bf", "clube"], bloco: 9, muro: ["#d6d3ca", "#7c7a72"] }],
    cobertura: [{ onde: "S", ini: 10, sobra: 1, h: [5, 4.7, 3.8], cor: ["#d2d6d8"] }], luzes: "torres", entorno: { piso: "#868983", casas: 0.8, arvores: 0.5 },
  };
  F.caldeirao = { // quatro arquibancadas separadas, junto ao campo
    cap: 14000, base: ret(57.5, 39, 3),
    setores: [{ onde: "S", aneis: [{ f: 22, s: 0.5 }], cor: ["clube", "#e2e5e6"], bloco: 6, muro: ["#e6e8e8", "clube"] }, { onde: "N", aneis: [{ f: 17, s: 0.46 }], cor: ["clube"], muro: ["#dfe1e1", "#666d73"] }, { onde: "LO", aneis: [{ f: 13, s: 0.44 }], cor: ["#c6c8c6", "clube"], bloco: 7, muro: ["#d5d6d2", "#74787a"] }],
    cobertura: [{ onde: "S", ini: 5, sobra: 1, h: [5, 4.7, 4], cor: ["#d5d9db"], pilares: "S" }], luzes: "torres", entorno: { piso: "#828684", casas: 0.9, arvores: 0.5, perto: true },
  };
  F.acanhado = { // uma ou duas arquibancadas
    cap: 5000, base: ret(57.5, 39, 3),
    setores: [{ onde: "S", aneis: [{ f: 14, s: 0.46 }], cor: ["clube", "#e2e5e6"], bloco: 6, muro: ["#e6e8e8", "clube"] }, { onde: "N", aneis: [{ f: 8, s: 0.42 }], cor: ["#c9cbc8"], muro: ["#d5d6d2", "#74787a"] }],
    cobertura: [{ onde: "S", ini: 4, sobra: 1, h: [4.4, 4.2, 3.6], cor: ["#d5d9db"], pilares: "S" }], luzes: "torres", entorno: { piso: "#7b8a6a", casas: 0.6, arvores: 0.8 },
  };

  const clubes = {
    maracana: "flamengo-rj fluminense-rj", mineirao: "cruzeiro-mg", beirario: "internacional-rs", mrv: "atletico-mg", neoquimica: "corinthians-sp", baixada: "athletico-pr", fontenova: "bahia-ba",
    morumbis: "sao-paulo-sp", allianz: "palmeiras-sp", saojanuario: "vasco-rj", niltonsantos: "botafogo-rj", mangueirao: "remo-pa", gremio: "gremio-rs", vila: "santos-sp", barradao: "vitoria-ba",
    couto: "coritiba-pr", conda: "chapecoense-sc", cicero: "bragantino-sp", maiao: "mirassol-sp", castelao: "ceara-ce fortaleza-ce", pernambuco: "santa-cruz-pe", pantanal: "cuiaba-mt", independencia: "america-mg",
    coberta: "volta-redonda-rj ferroviaria-sp", olimpico: "maranhao-ma botafogo-pb confianca-se itabaiana-se londrina-pr maringa-pr anapolis-go caxias-rs ypiranga-rs", tigela: "guarani-sp crb-al sport-pe botafogo-sp inter-de-limeira-sp",
  };
  const de = {};
  for (const [k, l] of Object.entries(clubes)) for (const c of l.split(" ")) de[c] = k;
  window.FORMAS_ESTADIOS = F;
  // Quem não tem ficha própria recebe um tipo pelo tamanho
  window.formaDoEstadio = (id, cap) => F[de[id]] || (cap < 6500 ? F.acanhado : cap < 20000 ? F.caldeirao : cap < 34000 ? F.tigela : F.coberta);
})();
