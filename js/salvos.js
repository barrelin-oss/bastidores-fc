// Bastidores FC — uso privado, estudo. Não distribuir.
// Jogos salvos no banco de dados do navegador (IndexedDB), comprimidos. São três espaços; cada um guarda o jogo atual
// e a cópia da rodada anterior. BFC.salvos.lista é o resumo em memória, para as telas não esperarem o banco.
var BFC = window.BFC || (window.BFC = {});

(() => {
  const BANCO = "bastidores-fc", LOJA = "jogos", CHAVE_ANTIGA = "bastidores-fc-save-v1";
  const S = (BFC.salvos = { ESPACOS: 3, lista: [], espaco: null, erro: null, aoMudar: null });
  let banco = null, gravando = null;
  const fila = new Map(); // espaço → último estado pedido

  // ---------- Banco ----------

  const pedido = (r) => new Promise((ok, falha) => { r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });
  const conectar = () => (banco = banco || new Promise((ok, falha) => {
    const r = indexedDB.open(BANCO, 1);
    const prazo = setTimeout(() => falha(new Error("O banco de dados do navegador não respondeu")), 6000);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
    r.onerror = () => { clearTimeout(prazo); falha(r.error); };
    r.onsuccess = () => {
      clearTimeout(prazo);
      const db = r.result;
      db.onclose = db.onversionchange = () => { db.close(); banco = null; };
      ok(db);
    };
  }).catch((e) => { banco = null; throw e; }));

  // Roda fn(loja) numa transação, que vale inteira ou não vale. O Safari às vezes derruba a conexão com o jogo em segundo plano: tenta de novo uma vez
  async function transacao(modo, fn, denovo = true) {
    try {
      const db = await conectar(), tx = db.transaction(LOJA, modo);
      const fim = new Promise((ok, falha) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => falha(tx.error || new Error("Gravação interrompida")); });
      fim.catch(() => {});
      const valor = await fn(tx.objectStore(LOJA));
      await fim;
      return valor;
    } catch (e) {
      if (!denovo || e?.name === "QuotaExceededError") throw e;
      (await banco?.catch(() => null))?.close();
      banco = null;
      return transacao(modo, fn, false);
    }
  }

  // ---------- Conteúdo ----------

  const temGzip = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";
  const passar = (dados, fluxo) => new Response(new Blob([dados]).stream().pipeThrough(fluxo));
  const embalar = async (txt) => (temGzip() ? { gz: true, dados: await passar(txt, new CompressionStream("gzip")).arrayBuffer() } : { gz: false, dados: txt });
  const abrirPacote = async (p) => JSON.parse(p.gz ? await passar(p.dados, new DecompressionStream("gzip")).text() : p.dados);

  S.resumo = function (st) {
    const c = st.clubes[st.humano], data = st.calendario?.[Math.min(st.dataIdx, st.calendario.length - 1)]?.data || `${st.ano}-01-01`;
    return { id: st.idJogo, rodada: `${st.ano}-${st.dataIdx}`, tecnico: st.tecnico.nome, clube: c.id, nome: c.nomeCurto, ano: st.ano, data, quando: Date.now() };
  };

  // ---------- Gravar ----------

  // O estado vira texto na hora, antes que o jogo mude; comprimir e gravar acontece em seguida, sem travar a tela
  S.guardar = function (st, espaco) {
    st.idJogo = st.idJogo || Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    fila.set(espaco, { txt: JSON.stringify(st), resumo: S.resumo(st) });
    return S.esvaziar();
  };

  // Devolve true se tudo o que estava na fila foi gravado
  S.esvaziar = () => (gravando = gravando || (async () => {
    let erro = null;
    await null; // sem isto, com a fila vazia, a função acabaria antes de "gravando" receber a promessa
    while (fila.size && !erro) {
      const [espaco, item] = fila.entries().next().value;
      fila.delete(espaco);
      try {
        await gravar(espaco, item);
      } catch (e) {
        console.warn("Não foi possível salvar:", e);
        erro = e;
        if (!fila.has(espaco)) fila.set(espaco, item); // fica para a próxima tentativa
      }
    }
    gravando = null;
    S.erro = erro;
    S.aoMudar?.();
    return !erro;
  })());

  async function gravar(espaco, { txt, resumo }) {
    const novo = { resumo, ...(await embalar(txt)) };
    const anterior = await transacao("readwrite", async (loja) => {
      const velho = await pedido(loja.get(`${espaco}:atual`));
      let guardado = velho?.resumo.id === resumo.id ? (await pedido(loja.get(`${espaco}:anterior`))) || null : null;
      if (velho && velho.resumo.id !== resumo.id) loja.delete(`${espaco}:anterior`); // outro jogo ocupou o espaço
      else if (velho && velho.resumo.rodada !== resumo.rodada) loja.put((guardado = velho), `${espaco}:anterior`);
      loja.put(novo, `${espaco}:atual`);
      return guardado?.resumo || null;
    });
    S.lista[espaco - 1] = { atual: resumo, anterior };
  }

  // ---------- Ler e apagar ----------

  S.ler = async function (espaco, qual = "atual") {
    await S.esvaziar();
    const p = await transacao("readonly", (loja) => pedido(loja.get(`${espaco}:${qual}`)));
    if (!p) throw new Error("Espaço vazio");
    return abrirPacote(p);
  };

  S.apagar = async function (espaco) {
    await gravando;
    fila.delete(espaco);
    await transacao("readwrite", (loja) => { loja.delete(`${espaco}:atual`); loja.delete(`${espaco}:anterior`); });
    S.lista[espaco - 1] = null;
  };

  S.livre = () => { for (let i = 1; i <= S.ESPACOS; i++) if (!S.lista[i - 1] && !fila.has(i)) return i; return null; };
  // Espaço do jogo salvo por último
  S.recente = () => S.lista.reduce((m, x, i) => (x && (!m || x.atual.quando > S.lista[m - 1].atual.quando) ? i + 1 : m), null);

  // ---------- Abertura ----------

  // Lê os resumos e, uma única vez, traz o jogo do sistema antigo (localStorage) para um espaço. O original não é apagado.
  S.abrir = async function () {
    S.lista = Array(S.ESPACOS).fill(null);
    try {
      const ler = async (chave) => transacao("readonly", (loja) => pedido(loja.get(chave)));
      for (let i = 1; i <= S.ESPACOS; i++) {
        const a = await ler(`${i}:atual`);
        if (a) S.lista[i - 1] = { atual: a.resumo, anterior: (await ler(`${i}:anterior`))?.resumo || null };
      }
      if (!(await ler("antigo-trazido"))) await trazerAntigo();
    } catch (e) {
      console.warn("Jogos salvos indisponíveis:", e);
      S.erro = e;
    }
  };

  async function trazerAntigo() {
    const txt = localStorage.getItem(CHAVE_ANTIGA);
    let st = null;
    try { st = JSON.parse(txt || "null"); } catch {}
    if (st?.clubes && st.humano) {
      const espaco = S.livre();
      if (!espaco) return;
      if (!(await S.guardar(st, espaco))) throw S.erro;
      const volta = await S.ler(espaco); // confere antes de dar por feito
      if (volta.humano !== st.humano || volta.dataIdx !== st.dataIdx) throw new Error("A cópia do jogo antigo não confere");
    }
    await transacao("readwrite", (loja) => { loja.put(Date.now(), "antigo-trazido"); });
  }

  // Pede ao navegador para não apagar os jogos quando faltar espaço no aparelho
  S.proteger = () => { navigator.storage?.persist?.().catch(() => {}); };
})();
