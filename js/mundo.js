// Bastidores FC — uso privado, estudo. Não distribuir.
// Jogadores do exterior. Ficam fora de st.clubes e st.jogadores, para não pesar nas rodadas nem no jogo salvo:
// a lista de cada ano sai de data/mundo.js com contas próprias da semente do jogo. O salvo guarda só quem mudou de lugar.
var BFC = window.BFC || (window.BFC = {});
(function () {
  const M = (BFC.mundo = {});
  // Fama do clube na escala dos daqui: 81 de força vale um bom clube da Série A, 91 fica acima do Flamengo
  const fama = (forca) => Math.round(BFC.limitar(45 + (forca - 72) * 2.5, 30, 96));
  const DADOS = () => window.MUNDO || { ligas: [], clubes: [], jogadores: [] };
  const POS = ["GOL", "DEF", "MEI", "ATA"];
  const TETO = 95; // mesma escala dos jogadores do Brasil

  M.ehJogador = (id) => /^m\d/.test(id);
  M.ehClube = (id) => typeof id === "string" && id.startsWith("x-");

  // Sorteio fixo: a mesma semente, o mesmo jogador e o mesmo ano dão sempre o mesmo número, de 0 a 1
  const sorte = (...partes) => {
    let h = 2166136261;
    for (const ch of partes.join("|")) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const inteiro = (x, a, b) => a + Math.floor(x * (b - a + 1));

  // ---------- Clubes e ligas ----------

  let clubes = null;
  const mapaClubes = () => {
    if (clubes) return clubes;
    clubes = new Map();
    DADOS().clubes.forEach(([id, nome, liga, forca, cor], i) => {
      const L = DADOS().ligas[liga];
      clubes.set(id, { id, i, nome, nomeCurto: nome, forca, cor, liga: L[1], pais: L[2], fatorSalario: L[3], reputacao: fama(forca), divisao: null, uf: L[2], cidade: "", exterior: true, jogadores: [] });
    });
    return clubes;
  };
  M.clube = (id) => mapaClubes().get(id);
  BFC.clubeDe = (st, id) => st.clubes[id] || M.clube(id);

  // Código da seleção (FIFA/COI) → nome do país em português
  const nomes = new Intl.DisplayNames(["pt-BR"], { type: "region" }), sabidos = {};
  M.pais = (nac) => (sabidos[nac] = sabidos[nac] || (() => { const x = DADOS().paises?.[nac]; if (!x) return nac || "—"; try { return x.length === 2 ? nomes.of(x) : x; } catch (e) { return nac; } })());

  // ---------- Dinheiro: a partir de Força 78, lá fora se paga cada vez mais do que no Brasil ----------

  const premio = (forca, k) => Math.exp(Math.max(0, forca - 78) * k);
  M.fatorValor = (j) => premio(j.forca, 0.11);
  M.salario = (j, fator, sal) => Math.max(3, Math.round(sal || BFC.salarioJusto(j) * premio(j.forca, 0.122) * fator));
  const salarioDe = (j, c, sal) => M.salario(j, c.fatorSalario, sal);

  // ---------- Jogadores ----------

  const mudar = (idade, x) => (idade <= 21 ? inteiro(x, 0, 4) : idade <= 24 ? inteiro(x, 0, 2) : idade <= 29 ? inteiro(x, -1, 1) : idade <= 31 ? inteiro(x, -2, 1) : idade <= 33 ? inteiro(x, -3, 0) : inteiro(x, -4, -1));
  let porPais = null;
  // Quem se aposenta dá lugar a um garoto fictício do mesmo país, com nome e sobrenome de jogadores diferentes
  M.nomeNovo = (nac, semente) => nomeNovo(nac, semente);
  function nomeNovo(nac, semente) {
    if (!porPais) { porPais = {}; for (const l of DADOS().jogadores) if (l[1].includes(" ")) (porPais[l[6]] = porPais[l[6]] || []).push(l[1]); }
    const l = porPais[nac]?.length > 5 ? porPais[nac] : porPais.ENG || ["Alex Novo"];
    const a = l[Math.floor(sorte(semente, "a") * l.length)].split(" ")[0], b = l[Math.floor(sorte(semente, "b") * l.length)].split(" ").slice(1).join(" ");
    return `${a} ${b}`;
  }

  function montar(st, [q, nome, ci, pos, nasc, forca, nac, sal]) {
    const base = DADOS().clubes[ci], mov = st.mundo?.mov?.["m" + q];
    let id = "m" + q, clube = base[0], idade = 2026 - nasc, ano = 2026, real = true;
    if (mov) ({ clube, idade, forca, ano } = mov), (sal = 0);
    while (ano < st.ano) {
      ano++; idade++;
      if (idade >= 38 || (idade >= 35 && sorte(st.seed, id, ano, "fim") < 0.4)) {
        id = `m${q}-${ano}`; clube = base[0]; real = false; sal = 0;
        idade = inteiro(sorte(st.seed, id, "i"), 17, 19); forca = Math.round(base[3] - 14 + sorte(st.seed, id, "f") * 8); nome = nomeNovo(nac, st.seed + id);
      } else forca = Math.max(35, Math.min(TETO, forca + mudar(idade, sorte(st.seed, id, ano))));
    }
    if (st.mundo?.fora?.[id]) return null; // já foi contratado por um clube daqui
    const c = M.clube(clube), h = Math.floor(sorte(id, "c") * 1000), j = {
      id, nome, pos: typeof pos === "string" ? BFC.setorDe(pos.split(/[ |]/)[0]) : POS[pos], idade, forca, nac, clube, ext: true, real, forma: 95, moral: 60, disciplina: 45 + (h % 45), propLesao: +(0.6 + (h % 9) / 10).toFixed(2),
      lesao: 0, suspenso: 0, amarelos: 0, jogos: 0, gols: 0, lesoesTotais: 0, afastado: 0, empresario: "e" + (1 + (h % 30)),
    };
    if (typeof pos === "string") BFC.aplicarPosicaoReal(j, pos);
    j.contrato = { ate: st.ano + Math.max(forca >= 88 ? 1 : 0, (((h - st.ano) % 4) + 4) % 4), salario: salarioDe(j, c, sal), multa: 0 };
    j.contrato.multa = Math.round(BFC.valorMercado(j) * (2 + (h % 10) / 10));
    j.aVenda = forca < TETO - 5 && sorte(st.seed, id, st.ano, "venda") < 0.07;
    return j;
  }

  // Lista do ano, guardada em memória até o ano ou o jogo mudar
  let cache = { chave: "" };
  function doAno(st) {
    const chave = `${st.seed}|${st.ano}|${st.idJogo || ""}|${st.mundo?.n || 0}`;
    if (cache.chave !== chave || cache.st !== st) {
      const lista = DADOS().jogadores.map((l) => montar(st, l)).filter((j) => j && !st.clubes[j.clube]);
      cache = { chave, st, lista, mapa: new Map(lista.map((j) => [j.id, j])) };
    }
    return cache;
  }
  M.lista = (st) => doAno(st).lista;
  M.jogador = (st, id) => (M.ehJogador(id) ? doAno(st).mapa.get(id) : undefined);
  BFC.jogadorDe = (st, id) => st.jogadores[id] || M.jogador(st, id);

  const estado = (st) => (st.mundo = st.mundo || { fora: {}, mov: {}, n: 0 });

  // ---------- Entrar e sair do Brasil ----------

  // O jogador passa a existir no jogo de verdade; quem chama faz a transferência
  M.trazer = function (st, id) {
    const j = { ...M.jogador(st, id) }, m = estado(st);
    j.contrato = { ...j.contrato };
    m.fora[id] = 1; delete m.mov[id.split("-")[0]]; m.n++;
    j.exClube = j.clube; j.clube = null; j.aVenda = false; j.veioEm = st.ano;
    st.jogadores[id] = j;
    return j;
  };
  // Uma liga inteira entra ou sai do motor (js/ligas-fora.js)
  M.importar = function (st, lista) {
    const m = estado(st);
    for (const j of lista) { m.fora[j.id] = 1; delete m.mov[j.id.split("-")[0]]; st.jogadores[j.id] = { ...j, contrato: { ...j.contrato } }; }
    m.n++;
  };
  M.exportar = function (st, lista) {
    const m = estado(st);
    for (const j of lista) {
      if (M.ehJogador(j.id)) { delete m.fora[j.id]; if (!j.id.includes("-")) m.mov[j.id] = { clube: j.clube, idade: j.idade, forca: j.forca, ano: st.ano }; }
      delete st.jogadores[j.id];
    }
    m.n++;
  };
  // Vendido para fora: quem veio de lá volta para a lista do exterior; quem é daqui sai do jogo
  M.levar = function (st, j, clubeId) {
    const m = estado(st);
    if (M.ehJogador(j.id) && !j.id.includes("-")) { m.mov[j.id] = { clube: clubeId, idade: j.idade, forca: j.forca, ano: st.ano }; delete m.fora[j.id]; }
    m.n++;
    delete st.jogadores[j.id];
  };

  // Clube de fora que pagaria por ele. Só entra quando o preço passa do que os clubes daqui podem pagar
  M.LIMITE_DAQUI = 25000;
  M.compradores = function (st, j, oferta) {
    if ((oferta <= M.LIMITE_DAQUI && !j.ext) || j.veioEm === st.ano) return []; // sem revenda no mesmo ano da compra
    return BFC.rng.embaralhar([...mapaClubes().values()].filter((c) => !st.clubes[c.id] && c.id !== j.exClube && c.forca >= j.forca - 9 && c.forca <= j.forca + 6 && c.fatorSalario >= 0.5));
  };
})();
