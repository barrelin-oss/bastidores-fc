// Bastidores FC — uso privado, estudo. Não distribuir.
// Dia de jogo em etapas: adversário, escalação, bastidores, ao vivo e resultado.
// O campo é visto de cima. A escalação (também na aba Elenco) e o intervalo usam a mesma troca: dois toques ou arrastar.
// Usa as funções de tela de ui.js ($, esc, clube, humano, nomeC, jogador, linhaJogo, resultadoHumano, situacaoNaComp).
(function () {
  const PASSOS = ["Adversário", "Escalação", "Bastidores", "Ao vivo", "Resultado"];
  const reduzido = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // ---------- Campo ----------

  // Posições em % do campo (x = comprimento, 0 = gol da esquerda; y = largura). O lado 0 ataca para a direita.
  // No jogo os dois times se intercalam: o ataque de um fica diante da defesa do outro
  const FAIXA_X = { GOL: 5, DEF: 20, MEI: 37, ATA: 57 };

  function posicoes(escalados, lado, campoInteiro) {
    const grupos = { GOL: [], DEF: [], MEI: [], ATA: [] };
    for (const e of escalados) grupos[e.pos].push(e);
    const out = [];
    for (const pos of BFC.POSICOES) {
      const g = grupos[pos], n = g.length;
      g.forEach((e, k) => {
        let x = FAIXA_X[pos];
        if (campoInteiro) x = { GOL: 7, DEF: 30, MEI: 55, ATA: 80 }[pos];
        // Laterais e pontas um pouco mais avançados que os do meio
        if (n >= 4 && pos !== "GOL" && (k === 0 || k === n - 1)) x += campoInteiro ? 5 : 3;
        let y = n === 1 ? 50 : 12 + (76 * k) / (n - 1);
        if (e.lg) { // lugar escolhido por você; no jogo o campo é dos dois times e o avanço encolhe na mesma proporção
          x += e.lg[0] * (campoInteiro ? 1 : 0.7);
          y += e.lg[1];
        }
        if (!campoInteiro && pos !== "GOL") y += lado === 0 ? -3 : 3; // evita sobrepor quem está na mesma linha
        out.push({ e, x: lado === 0 ? x : 100 - x, y });
      });
    }
    return out;
  }

  function sobrenome(nome) {
    const p = String(nome).split(" ");
    return p.length > 1 && p[p.length - 1].length > 2 ? p[p.length - 1] : p[0];
  }

  // Número da camisa: ordem no elenco por posição e força, igual na escalação e no jogo
  function numeros(st, c) {
    return new Map(BFC.elencoDe(st, c).slice().sort((a, b) => ORDEM_POS[a.pos] - ORDEM_POS[b.pos] || b.forca - a.forca).map((j, i) => [j.id, i + 1]));
  }

  // Ficha do ao vivo: disco com o número na cor da camisa
  function chip(p, cls, kit, num) {
    const j = p.e.j, k = p.e.pos === "GOL" ? BFC.KIT_GOLEIRO : kit;
    return `<div class="jog ${cls}" data-j="${j.id}" data-pos="${p.e.pos}" style="left:${p.x}%;top:${p.y}%;--c1:${k.c1};--c2:${k.c2};--ct:${BFC.textoSobre(k.c1)}" data-x="${p.x}" data-y="${p.y}">
      <b>${num}</b><em>${esc(sobrenome(j.nome))}</em></div>`;
  }

  // Marcações em metros; em pé, o campo gira, o seu gol fica embaixo e o fundo do ataque é cortado
  function campo(conteudo, emPe = false) {
    const marcas = `<path d="M0 0H105V68H0ZM52.5 0V68M0 13.84H16.5V54.16H0M0 24.84H5.5V43.16H0M105 13.84H88.5V54.16H105M105 24.84H99.5V43.16H105M16.5 26.7A9.15 9.15 0 0 1 16.5 41.3M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3M61.65 34A9.15 9.15 0 1 1 43.35 34A9.15 9.15 0 1 1 61.65 34"/>`;
    const pontos = Array.from({ length: 19 * 12 }, (_, i) => `M${(5.25 + (i % 19) * 5.25).toFixed(2)} ${(5.1 + Math.floor(i / 19) * 5.25).toFixed(2)}h.01`).join("");
    const rede = [0, 1].map((l) => `<path class="rede" d="${[29, 31, 33, 35, 37, 39].map((y) => `M${l ? 105 : 0} ${y}h${l ? 2.4 : -2.4}`).join("")}${[0.8, 1.6].map((x) => `M${l ? 105 + x : -x} 29V39`).join("")}"/>`).join("");
    const linhas = `<path class="malha" d="${pontos}"/><g class="halo">${marcas}</g>${marcas}${rede}<path class="trave" d="M0 29H-2.4V39H0M105 29H107.4V39H105"/>
      <circle class="cheio" cx="52.5" cy="34" r=".5"/><circle class="cheio" cx="11" cy="34" r=".4"/><circle class="cheio" cx="94" cy="34" r=".4"/>`;
    return `<div class="campo2d ${emPe ? "em-pe" : ""}"><svg class="linhas" viewBox="${emPe ? "0 10.5 68 94.5" : "0 0 105 68"}" aria-hidden="true"><g ${emPe ? 'transform="translate(0 105) rotate(-90)"' : ""}>${linhas}</g></svg>${conteudo}</div>`;
  }
  // Linhas de luz entre cada jogador e os dois companheiros mais próximos (pontos em % da tela)
  function elos(pts) {
    const feito = new Set();
    pts.forEach((a, i) => pts.map((b, k) => ({ k, d: Math.hypot(a.x - b.x, (a.y - b.y) * 1.39) })).filter((q) => q.k !== i).sort((p, q) => p.d - q.d).slice(0, 2).forEach(({ k }) => feito.add([Math.min(i, k), Math.max(i, k)].join())));
    return `<svg class="elos" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${[...feito].map((c) => { const [a, b] = c.split(",").map((k) => pts[k]); return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`; }).join("")}"/></svg>`;
  }

  // ---------- Troca de jogadores ----------
  // Cada peça tem uma chave em data-item: "c…" está em campo, "b…" está no banco.
  // Dois toques, em qualquer ordem, ou arrastar. Arrastar no gramado muda o lugar do jogador, dentro do perímetro dele.
  // Tela do campo em pé: left = 2 + y × 0,96 e top = (90 − x) / 0,9, em %.

  // Limites do lugar de uma peça: até onde ela sai da posição padrão, sem sair do campo. O goleiro quase não anda
  function limites(pos, x, y, lg) {
    const bx = x - (lg?.[0] || 0), by = y - (lg?.[1] || 0), P = BFC.PERIMETRO, gol = pos === "GOL";
    return { bx, by, x0: gol ? bx : Math.max(8, bx - P.x), x1: gol ? bx + 5 : Math.min(85, bx + P.x), y0: Math.max(7, by - (gol ? 8 : P.y)), y1: Math.min(93, by + (gol ? 8 : P.y)) };
  }
  // O que o novo lugar muda, para a mensagem
  function efeitoLugar(pos, lg) {
    const a = pos === "GOL" ? 0 : lg[0] / BFC.PERIMETRO.x;
    if (Math.abs(a) < 0.15) return "O avanço dele não muda a força do time.";
    return { DEF: a > 0 ? "Mais meio-campo, menos defesa." : "Mais defesa, menos meio-campo.", MEI: a > 0 ? "Mais ataque, menos meio-campo." : "Mais defesa, menos meio-campo.", ATA: a > 0 ? "Mais ataque, menos meio-campo." : "Mais meio-campo, menos ataque." }[pos];
  }
  const DICA_ARRASTE = "Arraste no campo para mudar o lugar do jogador; solte sobre outro para trocar.";

  const nivelForca = (f) => (f >= 75 ? "alta" : f >= 60 ? "media" : "baixa");
  // No celular o dedo rola a tela; no iPad e no celular deitado, com campo e reservas lado a lado, ele também arrasta
  const DEITADO = () => document.documentElement.classList.contains("fone") && innerWidth > innerHeight;
  const ARRASTA = () => document.documentElement.classList.contains("tablet") || DEITADO();
  const noCampo = (k) => !!k && k[0] === "c";

  // Campo em pé com as camisas. x: { key, j (null = vaga aberta), pos, forca, tag, travado, alvo, mexeu }
  function campoTroca(lista, sel, kit, nums) {
    const lugares = posicoes(lista, 0, true);
    return campo(elos(lugares.map(({ x, y }) => ({ x: 2 + y * 0.96, y: (90 - x) / 0.9 }))) + lugares.map(({ e, x, y }) => {
      const k = e.pos === "GOL" ? BFC.KIT_GOLEIRO : kit;
      const cls = ["peca", sel === e.key && "sel", e.travado && "travada", sel && sel !== e.key && (e.alvo ? "alvo" : "fora"), e.mexeu && "mexeu", !e.j && "vazia"].filter(Boolean).join(" ");
      return `<button class="${cls}" data-item="${e.key}" aria-pressed="${sel === e.key}" ${e.travado ? 'aria-disabled="true"' : ""} data-lim="${esc(JSON.stringify(limites(e.pos, x, y, e.lg)))}"
        title="${e.j ? esc(e.j.nome) : "Vaga aberta"} · ${BFC.nomeFuncao(e.fn || e.pos)}${e.tag ? ` · ${esc(e.tag)}` : ""}" style="left:${2 + y * 0.96}%;top:${(90 - x) / 0.9}%">${e.j
          ? `${BFC.camisa(k, nums.get(e.j.id))}<s class="${e.fator >= 0.97 ? "" : e.fator >= 0.88 ? "quase" : "longe"}">${e.fn}</s><b class="${nivelForca(e.forca)}">${e.forca}</b><em>${esc(sobrenome(e.j.nome))}</em>${e.tag ? `<i class="${e.alerta ? "alerta" : ""}">${esc(e.tag)}</i>` : ""}`
          : `<span class="mais">+</span><em>${e.fn || e.pos}</em>`}</button>`;
    }).join(""), true);
  }

  // Reservas. x: { key, j, pos, forca, tag, travado, d (diferença), serve, natural }; quem serve na vaga tocada vem primeiro
  function bancoTroca(lista, sel, comparando) {
    const peso = (x) => (x.travado ? 3 : !x.serve ? 2 : x.natural ? 0 : 1);
    const ordem = lista.slice().sort((a, b) => (comparando ? peso(a) - peso(b) || b.forca - a.forca : BFC.FUNCOES[BFC.fn(a.j)].ordem - BFC.FUNCOES[BFC.fn(b.j)].ordem || b.forca - a.forca));
    return `<div class="banco">${ordem.map((x) => `<button class="reserva ${sel === x.key ? "sel" : ""} ${x.travado || (comparando && !x.serve) ? "travada" : ""} ${x.mexeu ? "mexeu" : ""}" data-item="${x.key}" aria-pressed="${sel === x.key}" ${x.travado ? 'aria-disabled="true"' : ""}>
        ${chipPos(x.j)}<span class="nome">${esc(x.j.nome)}${x.tag ? `<small>${esc(x.tag)}</small>` : ""}</span>${comparando && x.serve && !x.travado && x.d != null ? `<i class="${x.d > 0 ? "sobe" : x.d < 0 ? "cai" : "suave"}">${x.d > 0 ? "+" : x.d < 0 ? "−" : "="}${x.d ? Math.abs(x.d) : ""}</i>` : ""}<b class="${nivelForca(x.forca)}">${x.forca}</b></button>`).join("")}</div>`;
  }

  // Liga toques e arraste uma vez só; o conteúdo de el pode ser redesenhado à vontade
  function ligarTroca(el, tocar, juntar, mudarLugar) {
    let arr = null, solto = false;
    const item = (t) => { const b = t?.closest?.("[data-item]"); return b && el.contains(b) ? b : null; };
    el.addEventListener("click", (e) => { const b = item(e.target); if (b && !solto) tocar(b.dataset.item); });
    el.addEventListener("dragstart", (e) => e.preventDefault());
    // Peça do campo: acompanha o dedo dentro do perímetro. Devolve o lugar e se o dedo saiu dele
    const andar = (e) => {
      const q = arr.campo.getBoundingClientRect(), L = arr.lim, bw = arr.campo.clientLeft;
      const y = ((e.clientX - arr.dx - q.left - bw) / arr.campo.clientWidth * 100 - 2) / 0.96, x = 90 - (e.clientY - arr.dy - q.top - bw) / arr.campo.clientHeight * 100 * 0.9;
      const nx = BFC.limitar(x, L.x0, L.x1), ny = BFC.limitar(y, L.y0, L.y1);
      arr.b.style.left = `${2 + ny * 0.96}%`; arr.b.style.top = `${(90 - nx) / 0.9}%`;
      const ajusta = (v) => (Math.abs(v) < 1.2 ? 0 : Math.round(v * 10) / 10); // perto do padrão, encaixa no padrão
      arr.lg = [ajusta(nx - L.bx), ajusta(ny - L.by)];
      return Math.abs(nx - x) > 3 || Math.abs(ny - y) > 3;
    };
    // Outra camisa debaixo do dedo: só conta perto do centro dela, para não trocar sem querer
    const camisaPerto = (e) => [...arr.campo.querySelectorAll("[data-item]")].find((p) => { if (p === arr.b) return false; const r = p.getBoundingClientRect(); return Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < 24; });
    const mover = (e) => {
      if (!arr) return;
      if (!arr.fantasma) {
        if (Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 7) return;
        arr.fantasma = document.createElement("div");
        arr.fantasma.className = "arrastando";
        arr.fantasma.innerHTML = (arr.b.querySelector(".camisa-svg")?.outerHTML || "") + `<em>${arr.b.querySelector("em, .nome")?.firstChild?.textContent || ""}</em>`;
        document.body.append(arr.fantasma);
        arr.b.classList.add("saindo");
        if (arr.lim) {
          const L = arr.lim, p = (arr.area = document.createElement("div"));
          p.className = "perimetro";
          Object.assign(p.style, { left: `${2 + L.y0 * 0.96}%`, width: `${(L.y1 - L.y0) * 0.96}%`, top: `${(90 - L.x1) / 0.9}%`, height: `${(L.x1 - L.x0) / 0.9}%` });
          arr.campo.append(p);
          arr.b.classList.add("andando");
        }
      }
      e.preventDefault();
      arr.fantasma.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      let alvo = item(document.elementFromPoint(e.clientX, e.clientY));
      if (arr.lim) {
        const longe = andar(e);
        if (!alvo || noCampo(alvo.dataset.item)) alvo = camisaPerto(e) || null;
        arr.fantasma.hidden = !longe && !alvo;
      }
      if (alvo !== arr.alvo) { arr.alvo?.classList.remove("sobre"); arr.alvo = alvo === arr.b ? null : alvo; arr.alvo?.classList.add("sobre"); }
    };
    const soltar = (e) => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      const a = arr;
      arr = null;
      if (!a?.fantasma) return;
      a.fantasma.remove();
      a.b.classList.remove("saindo", "andando");
      a.area?.remove();
      a.alvo?.classList.remove("sobre");
      solto = true; // o clique que vem depois de soltar não conta
      setTimeout(() => (solto = false), 0);
      if (a.lim) { a.b.style.left = a.de[0]; a.b.style.top = a.de[1]; }
      if (e.type !== "pointerup") return;
      if (a.alvo) juntar(a.b.dataset.item, a.alvo.dataset.item);
      else if (a.lim && a.lg) mudarLugar(a.b.dataset.item, a.lg);
    };
    el.addEventListener("pointerdown", (e) => {
      const b = item(e.target);
      if (!b || (e.pointerType === "touch" && !ARRASTA() && !noCampo(b.dataset.item)) || e.button || b.getAttribute("aria-disabled") || b.classList.contains("vazia")) return;
      arr = { b, x: e.clientX, y: e.clientY, alvo: null, fantasma: null };
      if (noCampo(b.dataset.item) && mudarLugar) {
        const r = b.getBoundingClientRect();
        Object.assign(arr, { campo: b.closest(".campo2d"), lim: JSON.parse(b.dataset.lim), de: [b.style.left, b.style.top], dx: e.clientX - r.x - r.width / 2, dy: e.clientY - r.y - r.height / 2 });
      }
      window.addEventListener("pointermove", mover);
      window.addEventListener("pointerup", soltar);
      window.addEventListener("pointercancel", soltar);
    });
  }

  // Redesenha sem perder a rolagem do banco nem o foco. No celular, o banco abre como folha
  // embaixo quando há alguém do campo tocado, e o tocado fica à vista.
  function redesenhar(el, html, sel, selAntes) {
    const topo = el.querySelector(".banco")?.scrollTop || 0, foco = el.contains(document.activeElement) && document.activeElement.dataset?.item;
    el.innerHTML = html;
    const banco = el.querySelector(".banco");
    if (banco) banco.scrollTop = noCampo(sel) && sel !== selAntes ? 0 : topo;
    if (foco) el.querySelector(`[data-item="${foco}"]`)?.focus({ preventScroll: true });
    if (innerWidth > 760 || DEITADO() || sel === selAntes || !sel) return;
    const alvo = noCampo(sel) ? el.querySelector(`[data-item="${sel}"]`) : el.querySelector(".esc-campo");
    alvo?.scrollIntoView({ block: noCampo(sel) ? "nearest" : "start", behavior: reduzido() ? "auto" : "smooth" });
  }

  const segmentos = (opcoes, atual, attr) => `<div class="segmentado">${opcoes.map((p) => `<button ${attr}="${p}" class="${p === atual ? "ativo" : ""}" aria-pressed="${p === atual}">${p}</button>`).join("")}</div>`;
  const diferenca = (d) => (d ? ` <b class="dif">${d > 0 ? "+" : "−"}${Math.abs(d)}</b>` : "");

  // Escalação do seu time, no dia de jogo e na aba Elenco. aoMudar roda depois de cada mudança.
  ui.escalador = function (el, aoMudar, opcoes = {}) {
    const st = BFC.st, h = humano(), kit = BFC.kit(h), nums = numeros(st, h), J = st.jogadores;
    let sel = null, antes = null, msg = null, mexeu = [], verBatedores = false;
    const desfazer = [];
    const hoje = (j, pos) => Math.round(BFC.efetivaNoJogo(st, j, pos)); // posição, cansaço e moral: a mesma conta da partida
    const motivo = (j) => (BFC.disponivel(j) ? "" : j.lesao ? "lesionado" : j.suspenso ? "suspenso" : "afastado");
    const tit = () => BFC.alinharTitulares(st, h);
    const ler = (k) => (noCampo(k) ? { i: +k.slice(1), j: J[tit()[+k.slice(1)]] || null } : { j: J[k.slice(1)] });
    const foto = () => ({ titulares: tit().slice(), formacao: h.formacao, postura: h.postura, lugares: JSON.stringify(h.lugares || {}) });
    const temLugar = () => Object.keys(h.lugares?.[h.formacao] || {}).length > 0;

    const guardar = (f, texto, ids = []) => {
      desfazer.push(f);
      if (desfazer.length > 20) desfazer.shift();
      sel = null; msg = { texto }; mexeu = ids;
      BFC.salvar(); desenhar(); aoMudar?.();
    };
    const erro = (texto) => { msg = { texto, erro: true }; desenhar(); };

    const juntar = (a, b) => {
      if (!noCampo(a) && noCampo(b)) [a, b] = [b, a];
      if (!noCampo(a)) { sel = b; msg = null; return desenhar(); } // dois reservas: vale o último
      const A = ler(a), B = ler(b), vagas = BFC.vagas(h.formacao), pa = vagas[A.i], fa = BFC.funcoes(h)[A.i];
      const f = foto(), lista = f.titulares.slice();
      if (noCampo(b)) {
        const pb = vagas[B.i];
        if (!A.j && !B.j) { sel = b; return desenhar(); }
        if ((A.j && !BFC.podeNaVaga(A.j, pb)) || (B.j && !BFC.podeNaVaga(B.j, pa))) return erro("Goleiro e jogador de linha não trocam de lugar.");
        [lista[A.i], lista[B.i]] = [lista[B.i], lista[A.i]];
        h.titulares = lista;
        const nomes = [A.j, B.j].filter(Boolean).map((j) => `<b>${esc(sobrenome(j.nome))}</b>`);
        return guardar(f, nomes.length === 2 ? `${nomes.join(" e ")} trocam de lugar.` : `${nomes[0]} muda de vaga.`, [A.j?.id, B.j?.id]);
      }
      if (motivo(B.j)) return erro(`${esc(B.j.nome)} está ${motivo(B.j)} e não pode jogar.`);
      if (!BFC.podeNaVaga(B.j, pa)) return erro(pa === "GOL" ? "Só goleiro pode jogar no gol." : `${esc(B.j.nome)} é goleiro e só joga no gol.`);
      lista[A.i] = B.j.id;
      h.titulares = lista;
      guardar(f, `Entra <b>${esc(B.j.nome)}</b>${A.j ? `, sai ${esc(A.j.nome)}` : ""}.${A.j ? diferenca(hoje(B.j, fa) - hoje(A.j, fa)) : ""}`, [B.j.id, A.j?.id]);
    };
    const mudarLugar = (k, lg) => {
      const f = foto(), { i, j } = ler(k);
      if (!j) return;
      BFC.definirLugar(h, i, lg);
      guardar(f, `<b>${esc(sobrenome(j.nome))}</b>${lg[0] || lg[1] ? ` em novo lugar. ${BFC.fatorPos(j, BFC.funcoes(h)[i]) < 0.88 ? "Improvisado de" : "Joga de"} ${BFC.nomeFuncao(BFC.funcoes(h)[i]).toLowerCase()}. ${efeitoLugar(BFC.vagas(h.formacao)[i], lg)}` : " volta ao lugar padrão."}`);
    };
    const tocar = (k) => {
      const x = ler(k);
      if (sel === k) { sel = null; msg = null; return desenhar(); }
      if (sel) return juntar(sel, k);
      // Na aba Elenco, tocar num jogador abre a janela dele; "Substituir" ou "Escalar" volta para a troca
      if (opcoes.janela && x.j) { msg = null; return ui.ficha(x.j.id); }
      if (!noCampo(k) && motivo(x.j)) return erro(`${esc(x.j.nome)} está ${motivo(x.j)} e não pode jogar.`);
      // Vaga aberta e reserva que serve: entra direto
      if (!noCampo(k)) { const vazia = tit().findIndex((id, i) => !id && BFC.podeNaVaga(x.j, BFC.vagas(h.formacao)[i])); if (vazia >= 0) return juntar("c" + vazia, k); }
      sel = k; msg = null; mexeu = []; desenhar();
    };

    const desenhar = () => {
      const v = BFC.escalacaoHumana(st, h), vagas = BFC.vagas(h.formacao), fns = BFC.funcoes(h), ids = tit(), S = sel ? ler(sel) : null, vaga = noCampo(sel) ? fns[S.i] : null;
      const campo_ = ids.map((id, i) => {
        const j = J[id] || null, pos = vagas[i], fn = fns[i], fator = j ? BFC.fatorPos(j, fn) : 1, fora = j && motivo(j), improviso = fator < 0.88;
        const alvo = !S ? false : noCampo(sel) ? (!S.j || BFC.podeNaVaga(S.j, pos)) && (!j || BFC.podeNaVaga(j, vaga)) : BFC.podeNaVaga(S.j, pos);
        return { key: "c" + i, j, pos, fn, fator, lg: BFC.lugarDe(h, i), forca: j ? hoje(j, fn) : 0, tag: fora || (improviso ? `é ${BFC.fn(j)}` : j && j.forma < 75 ? "cansado" : ""), alerta: !!fora, alvo, mexeu: j && mexeu.includes(j.id) };
      });
      const noTime = new Set(ids);
      const banco = BFC.elencoDe(st, h).filter((j) => !noTime.has(j.id)).map((j) => {
        const forca = vaga && BFC.podeNaVaga(j, vaga) ? hoje(j, vaga) : hoje(j, j.pos);
        return { key: "b" + j.id, j, pos: j.pos, forca, serve: vaga ? BFC.podeNaVaga(j, vaga) : true, natural: vaga && BFC.fatorPos(j, vaga) > 0.9, travado: !!motivo(j), mexeu: mexeu.includes(j.id),
          tag: motivo(j) || (vaga && BFC.podeNaVaga(j, vaga) && BFC.fatorPos(j, vaga) < 0.88 ? "fora de posição" : BFC.alternativas(j).length ? `também ${BFC.alternativas(j).join(", ")}` : ""), d: S?.j && vaga ? forca - hoje(S.j, vaga) : null };
      });
      const media = campo_.reduce((t, x) => t + (x.j && !x.alerta ? BFC.efetivaNoJogo(st, x.j, x.fn) : 0), 0) / 11;
      const dica = msg ? msg.texto : vaga ? (S.j ? `<b>${esc(S.j.nome)}</b>: escolha quem entra, ou outro titular para trocar de lugar.` : `Vaga de ${BFC.nomeFuncao(vaga).toLowerCase()}: escolha quem entra.`)
        : S ? `Entra <b>${esc(S.j.nome)}</b>. Toque em quem sai.` : v.erro ? esc(v.erro) : opcoes.janela ? `Toque num jogador para abrir a janela dele. ${DICA_ARRASTE}` : `Toque em dois jogadores para trocar. ${DICA_ARRASTE}`;
      const tom = msg?.erro || (!sel && !msg && v.erro) ? "erro" : sel ? "ativa" : msg ? "ok" : "";
      // No celular fica no fim das reservas, que rolam; nas telas maiores, junto da postura
      const noFone = document.documentElement.classList.contains("fone"), bate = `<details class="esc-batedores" ${verBatedores ? "open" : ""}><summary>Pênaltis: ${esc(sobrenome(BFC.batedor(h, ids.map((id) => J[id]).filter(Boolean), "pen")?.nome || "—"))} · Faltas: ${esc(sobrenome(BFC.batedor(h, ids.map((id) => J[id]).filter(Boolean), "falta")?.nome || "—"))}</summary>
            ${[["pen", "Pênaltis"], ["falta", "Faltas"]].map(([k, n]) => `<label>${n} <select data-bate="${k}"><option value="">O melhor em campo</option>${ids.map((id) => J[id]).filter((j) => j && j.pos !== "GOL").map((j) => `<option value="${j.id}" ${h.batedores?.[k] === j.id ? "selected" : ""}>${esc(j.nome)}${BFC.caracteristicas(j).includes("cobrador") ? " ★" : ""}</option>`).join("")}</select></label>`).join("")}</details>`;
      redesenhar(el, `<div class="escala">
        <div class="esc-campo">${campoTroca(campo_, sel, kit, nums)}</div>
        <div class="card painel-escala">
          <div class="esc-topo"><label>Formação <select id="esc-form">${Object.keys(BFC.FORMACOES).map((f) => `<option ${f === h.formacao ? "selected" : ""}>${f}</option>`).join("")}</select></label>
            <span class="esc-forca" title="Força média do time hoje, contando posição, cansaço e moral. Vaga aberta ou jogador fora vale zero">Time <b>${media.toFixed(1).replace(".", ",")}</b></span>
            <button id="esc-auto">Escalar os melhores</button></div>
          <div class="esc-postura"><span>Postura</span>${segmentos(Object.keys(BFC.POSTURAS), h.postura || "equilibrada", "data-post")}</div>
          ${noFone ? "" : bate}
          <div class="troca-lista ${noCampo(sel) ? "folha" : ""}">
            <div class="dica ${tom}" role="status"><span>${dica}</span>${!sel && temLugar() ? `<button data-alinha title="Todos de volta ao lugar padrão da formação">Alinhar</button>` : ""}${sel ? `<button data-cancela>Cancelar</button>` : desfazer.length ? `<button data-desfaz>Desfazer</button>` : ""}</div>
            ${noFone && !sel ? bancoTroca(banco, sel, !!vaga).replace(/<\/div>$/, `${bate}</div>`) : bancoTroca(banco, sel, !!vaga)}
          </div>
        </div></div>`, sel, antes);
      antes = sel;
      el.querySelector("#esc-form").onchange = (e) => { const f = foto(); h.formacao = e.target.value; tit(); guardar(f, `Formação ${h.formacao}. Quem já jogava ficou onde havia vaga.`); };
      el.querySelector("#esc-auto").onclick = () => { const f = foto(); BFC.escalarTitulares(st, h); guardar(f, h.titulares.every((id) => f.titulares.includes(id)) ? "Seu time já era o melhor possível nesta formação." : "O melhor time de hoje para esta formação, contando cansaço e moral.", h.titulares.filter((id) => !f.titulares.includes(id))); };
      el.querySelectorAll("[data-post]").forEach((b) => (b.onclick = () => { h.postura = b.dataset.post; BFC.salvar(); desenhar(); aoMudar?.(); }));
      if (el.querySelector("[data-cancela]")) el.querySelector("[data-cancela]").onclick = () => { sel = null; msg = null; desenhar(); };
      if (el.querySelector("[data-desfaz]")) el.querySelector("[data-desfaz]").onclick = () => {
        const f = desfazer.pop();
        Object.assign(h, { formacao: f.formacao, titulares: f.titulares, vagasDe: f.formacao, lugares: JSON.parse(f.lugares) });
        sel = null; mexeu = []; msg = { texto: "Mudança desfeita." };
        BFC.salvar(); desenhar(); aoMudar?.();
      };
      if (el.querySelector(".esc-batedores")) el.querySelector(".esc-batedores").ontoggle = (e) => (verBatedores = e.target.open);
      el.querySelectorAll("[data-bate]").forEach((s) => (s.onchange = () => { (h.batedores = h.batedores || {})[s.dataset.bate] = s.value || null; BFC.salvar(); desenhar(); }));
      if (el.querySelector("[data-alinha]")) el.querySelector("[data-alinha]").onclick = () => { const f = foto(); delete h.lugares[h.formacao]; guardar(f, "Todos de volta ao lugar padrão da formação."); };
    };
    ligarTroca(el, tocar, juntar, mudarLugar);
    // Veio da janela do jogador com "Substituir" ou "Escalar": já começa com ele escolhido
    const id = opcoes.janela && ui.escalarDepois, vaga = id ? tit().indexOf(id) : -1;
    if (opcoes.janela) ui.escalarDepois = null;
    if (id && J[id]) sel = vaga >= 0 ? "c" + vaga : "b" + id;
    desenhar();
  };

  // ---------- Estado ----------

  ui.diaDeJogo = function (passo) {
    const st = BFC.st, g = BFC.jogoHumanoNaData(st, st.dataIdx);
    if (!ui.dj || (g && ui.dj.gId !== g.id && !ui.dj.jogado)) ui.dj = { gId: g?.id, passo: 1, jogado: false };
    if (passo) ui.dj.passo = passo;
    ui.aba = "dia";
    ui.render();
    window.scrollTo(0, 0);
  };

  ui.sairDia = function () {
    ui.dj = null;
    ui.irPara("inicio");
  };

  // Chamado por ui.render quando ui.aba === "dia"
  ui.dia = function () {
    const st = BFC.st, dj = ui.dj;
    if (!dj || !st.jogos[dj.gId]) { ui.dj = null; ui.aba = "inicio"; return ui.inicio(); }
    const g = st.jogos[dj.gId];
    const comp = st.comps[g.comp];
    const passo = dj.passo;
    $("#btn-avancar").disabled = passo === 4 && !dj.terminou;
    const stepper = `<ol class="passos">${PASSOS.map((p, i) => {
      const n = i + 1, feito = n < passo, bloqueado = dj.jogado ? n < 4 || (n === 5 && !dj.terminou) : n > 3;
      return `<li class="${n === passo ? "atual" : ""} ${feito ? "feito" : ""}"><button data-passo="${n}" ${bloqueado || n === passo ? "disabled" : ""}><span>${feito ? "✓" : n}</span>${p}</button></li>`;
    }).join("")}<i class="progresso" style="--p:${(passo - 1) / (PASSOS.length - 1)}"></i></ol>`;
    const [corCasa, corFora] = BFC.coresDoJogo(clube(g.casa), clube(g.fora)), souCasa = g.casa === st.humano;
    $("#tela").innerHTML = `
      <div class="dia" data-passo-atual="${passo}" style="--meu:${souCasa ? corCasa : corFora};--deles:${souCasa ? corFora : corCasa}">
        <p class="suave dia-sub">${esc(comp.nome)} · ${esc(g.rotulo)} · ${esc(clube(g.casa).est?.nome || clube(g.casa).estadio || "")}</p>
        ${stepper}
        <div class="dia-corpo" id="dia-corpo"></div>
      </div>`;
    document.querySelectorAll("[data-passo]").forEach((b) => (b.onclick = () => ui.diaDeJogo(+b.dataset.passo)));
    ({ 1: adversario, 2: escalacao, 3: bastidores, 4: aoVivo, 5: resultado })[passo](st, g, $("#dia-corpo"));
  };

  function navegacao(voltar, avancar, rotulo) {
    return `<div class="linha-acoes dia-nav">
      ${voltar ? `<button id="dj-voltar">← ${voltar}</button>` : `<button id="dj-sair">Voltar ao início</button>`}
      <span style="flex:1"></span>
      <button class="primario" id="dj-avancar">${rotulo || avancar} →</button></div>`;
  }

  function ligarNav(passo) {
    $("#dj-voltar") && ($("#dj-voltar").onclick = () => ui.diaDeJogo(passo - 1));
    $("#dj-sair") && ($("#dj-sair").onclick = ui.sairDia);
    $("#dj-avancar").onclick = () => (passo === 3 ? comecar() : ui.diaDeJogo(passo + 1));
  }

  // ---------- 1. Adversário ----------

  function ultimosDe(st, id, n = 5) {
    return Object.values(st.jogos).filter((x) => x.gc !== null && (x.casa === id || x.fora === id)).sort((a, b) => b.data - a.data).slice(0, n)
      .map((x) => { const d = x.casa === id ? x.gc - x.gf : x.gf - x.gc; return d > 0 ? "V" : d < 0 ? "D" : "E"; });
  }

  function posicaoNaComp(st, comp, id) {
    if (comp.tipo === "copa" || !comp.tabela?.[id] || comp.tabela[id].j === 0) return null;
    return BFC.posicaoNaComp(st, comp, id);
  }

  function adversario(st, g, el) {
    const h = humano(), advId = g.casa === h.id ? g.fora : g.casa, adv = clube(advId), comp = st.comps[g.comp];
    const fH = BFC.forcaClube(st, h), fA = BFC.forcaClube(st, adv);
    const destaques = BFC.elencoDe(st, adv).filter(BFC.disponivel).sort((a, b) => b.forca - a.forca).slice(0, 3);
    const fora = BFC.elencoDe(st, h).filter((j) => !BFC.disponivel(j));
    const arb = st.arbitros[g.arbitro];
    const est = g.casa === h.id ? BFC.estadio.calcular(st, h, g) : null;
    const pH = posicaoNaComp(st, comp, h.id), pA = posicaoNaComp(st, comp, advId);
    const souCasa = g.casa === h.id, kits = BFC.kitsDoJogo(clube(g.casa), clube(g.fora));
    const lado = (c, f, ult, pos, cls, k) => `
      <div class="time-card ${cls}">
        <div class="time-marca">${BFC.escudo(c, 64)}${BFC.camisa(k, 10, 58)}</div>
        <h2>${esc(c.nomeCurto)}</h2>
        <p class="suave">${BFC.rotuloDivisao(c)}${pos ? ` · ${pos}º lugar` : ""}</p>
        <div class="ultimos">${ult.length ? ult.map((r) => `<span class="res ${r}">${r}</span>`).join("") : `<span class="suave pequeno">sem jogos</span>`}</div>
      </div>`;
    // Força média de cada setor dos dois times prováveis
    const setor = (lista, p) => { const l = lista.filter((x) => x.pos === p); return l.length ? Math.round(l.reduce((s, x) => s + x.j.forca, 0) / l.length) : 0; };
    const meus = BFC.escalacaoHumana(st, h).escalados || [];
    const time = [meus.length ? meus : BFC.escalarAuto(st, h, h.formacao), BFC.escalarAuto(st, adv, adv.formacao)];
    const setores = [["Goleiro", "GOL"], ["Defesa", "DEF"], ["Meio", "MEI"], ["Ataque", "ATA"]].map(([nome, p]) => {
      const [a, b] = time.map((t) => setor(t, p));
      return `<div class="setor"><b class="${a > b ? "maior" : ""}">${a}</b><div class="setor-barra meu"><i style="--w:${a}%"></i></div><span>${nome}</span><div class="setor-barra deles"><i style="--w:${b}%"></i></div><b class="${b > a ? "maior" : ""}">${b}</b></div>`;
    }).join("");
    const dif = fH - fA;
    const leitura = dif > 4 ? "Seu time é favorito." : dif < -4 ? "O adversário é favorito. Uma postura defensiva pode segurar o resultado." : "Jogo equilibrado.";
    el.innerHTML = `
      <div class="confronto">
        ${lado(h, fH, ultimosDe(st, h.id), pH, "meu", kits[souCasa ? 0 : 1])}
        <div class="versus"><span>x</span><small>${souCasa ? "em casa" : "fora de casa"}</small></div>
        ${lado(adv, fA, ultimosDe(st, advId), pA, "deles", kits[souCasa ? 1 : 0])}
      </div>
      <div class="card setores"><p class="leitura">${leitura}</p>${setores}</div>
      <div class="grade" style="margin-top:16px">
        <div class="card"><h3>Fique de olho</h3>
          ${destaques.map((j) => `<p class="destaque">${chipPos(j)}${esc(j.nome)}<b class="${nivelForca(j.forca)}">${j.forca}</b></p>`).join("")}</div>
        <div class="card"><h3>Ambiente</h3>
          <p>Árbitro <b>${esc(arb.nome)}</b> <span class="suave">· ${arb.rigor >= 65 ? "rigoroso" : arb.rigor <= 35 ? "tolerante" : "rigor médio"}</span></p>
          ${est ? `<p>Público esperado: <b>${est.publico.toLocaleString("pt-BR")}</b> de ${BFC.estadio.capacidadeUtil(h).toLocaleString("pt-BR")} lugares${est.lotado ? " · casa cheia" : ""}</p>` : `<p class="suave">Jogo fora: a renda fica com o mandante.</p>`}
          ${fora.length ? `<p class="erro">Fora do jogo: ${fora.map((j) => esc(j.nome)).join(", ")}</p>` : `<p class="suave">Elenco todo à disposição.</p>`}</div>
      </div>
      ${navegacao(null, "Escalação")}`;
    ligarNav(1);
  }

  // ---------- 2. Escalação ----------

  function escalacao(st, g, el) {
    const pular = BFC.bastidores.diretriz(st).pular;
    el.innerHTML = `<div id="escalador"></div>${navegacao("Adversário", "Bastidores", pular ? "Ir para o jogo" : "")}`;
    ui.escalador($("#escalador"));
    ligarNav(2);
    if (pular) {
      $("#dj-avancar").onclick = comecar;
      $("#dj-avancar").insertAdjacentHTML("beforebegin", `<button id="dj-bast" title="${esc(ui.resumoDiretriz())}">Bastidores</button>`);
      $("#dj-bast").onclick = () => ui.diaDeJogo(3);
    }
  }

  // ---------- 3. Bastidores ----------

  const OPCOES = {
    coletiva: [[null, "Não falar"], ["elogiar", "Elogiar"], ["prometer", "Prometer vitória"], ["paciencia", "Pedir paciência"]],
    arbitragem: [[null, "Não agir"], ["pressao", "Pressão pública"], ["agrado", "Agrado"], ["suborno", "Suborno"]],
    pedido: [[null, "Perguntar"], ["aceitar", "Aceitar"], ["recusar", "Recusar"]],
  };
  const rotuloOp = (campo, v) => OPCOES[campo].find(([k]) => k === v)[1];

  const efeito = (campo, v) => ({
    coletiva: BFC.carreira.COLETIVA[v]?.desc || "Nenhuma coletiva antes dos jogos.",
    arbitragem: { pressao: "Viés pequeno, grátis. Soma um pouco de Suspeita por jogo.", agrado: "Viés moderado. Custa dinheiro e soma Suspeita em todo jogo.", suborno: "Viés forte. Custa caro, soma muita Suspeita e pode ser denunciado." }[v] || "Nenhuma ação sobre os árbitros.",
    pedido: { aceitar: "Aceita sozinho e soma Suspeita. Pedido para barrar jogador ainda pergunta, porque muda a escalação.", recusar: "Recusa sozinho. A casa pode romper o patrocínio ou vazar a história." }[v] || "O jogo espera a sua resposta.",
  })[campo];

  // Resumo curto, para o Início e o Clube
  ui.resumoDiretriz = function () {
    const d = BFC.bastidores.diretriz(BFC.st);
    if (!d.definida) return "não definida";
    return `coletiva: ${rotuloOp("coletiva", d.coletiva).toLowerCase()} · arbitragem: ${rotuloOp("arbitragem", d.arbitragem).toLowerCase()} · pedidos: ${rotuloOp("pedido", d.pedido).toLowerCase()}`;
  };

  // As três escolhas permanentes. extra: { campo: html } com o que já houve neste jogo e o botão de exceção
  function painelDiretriz(alvo, extra = {}) {
    const st = BFC.st, B = BFC.bastidores;
    const desenhar = (confirmar) => {
      const d = B.diretriz(st);
      const linha = (campo, titulo) => `<div class="card diretriz"><div class="diretriz-topo"><h3>${titulo}</h3>${extra[campo] || ""}</div>
        <div class="segmentado" role="group" aria-label="${titulo}">${OPCOES[campo].map(([k, n]) => `<button data-dir="${campo}" data-valor="${k || ""}" class="${d[campo] === k ? "ativo" : ""}" aria-pressed="${d[campo] === k}">${n}</button>`).join("")}</div>
        ${confirmar?.campo === campo ? `<p class="erro">Oferecer ${confirmar.valor} em todas as partidas? O clube paga a cada jogo, e qualquer oferta pode ser descoberta.</p><div class="linha-acoes"><button class="primario" data-dir-sim>Confirmar</button><button data-dir-nao>Cancelar</button></div>` : `<p class="suave">${efeito(campo, d[campo])}</p>`}</div>`;
      alvo.innerHTML = `<p class="suave">O que você marcar vale para todas as partidas, até você mudar.</p>
        <div class="etapas">${linha("coletiva", "Coletiva")}${linha("arbitragem", "Arbitragem")}${linha("pedido", "Pedidos da casa de apostas")}</div>
        <label class="diretriz-pular"><input type="checkbox" data-pular ${d.pular ? "checked" : ""}> Pular esta etapa e ir da escalação direto para o jogo</label>`;
      const grava = (campo, valor) => { B.definirDiretriz(st, campo, valor); BFC.salvar(); desenhar(); };
      alvo.querySelectorAll("[data-dir]").forEach((b) => (b.onclick = () => {
        const campo = b.dataset.dir, valor = b.dataset.valor || null;
        if ((valor === "agrado" || valor === "suborno") && d[campo] !== valor) return desenhar({ campo, valor });
        grava(campo, valor);
      }));
      if (confirmar) {
        alvo.querySelector("[data-dir-sim]").onclick = () => grava(confirmar.campo, confirmar.valor);
        alvo.querySelector("[data-dir-nao]").onclick = () => desenhar();
      }
      alvo.querySelector("[data-pular]").onchange = (e) => grava("pular", e.target.checked);
      alvo.querySelectorAll("[data-so]").forEach((b) => (b.onclick = { coletiva: ui.janelaColetiva, arbitragem: ui.janelaArbitragem, pedido: ui.janelaPedido }[b.dataset.so]));
    };
    desenhar();
  }

  ui.janelaDiretriz = () => ui.janela("Diretriz dos bastidores", `<div id="diretriz-corpo"></div><div class="linha-acoes"><button class="primario" id="dir-ok">Pronto</button></div>`, (d) => {
    painelDiretriz(d.querySelector("#diretriz-corpo"));
    d.querySelector("#dir-ok").onclick = () => feito();
  });

  function bastidores(st, g, el) {
    const feita = st.car.coletivas[g.id], inf = st.bast.influencias[g.id], ped = st.bast.pedido;
    const so = (campo, texto) => `<button data-so="${campo}">${texto}</button>`;
    el.innerHTML = `<div id="diretriz-corpo"></div>${navegacao("Escalação", "", "Ir para o jogo")}`;
    painelDiretriz($("#diretriz-corpo"), {
      coletiva: feita ? `<span class="suave">Neste jogo: ${BFC.carreira.COLETIVA[feita].nome.toLowerCase()}</span>` : so("coletiva", "Só neste jogo"),
      arbitragem: inf ? `<span class="suave">Já resolvido neste jogo</span>` : so("arbitragem", "Só neste jogo"),
      pedido: !ped ? "" : ped.resposta ? `<span class="suave">Pedido deste jogo ${ped.resposta}</span>` : so("pedido", "Ver o pedido de hoje"),
    });
    ligarNav(3);
  }

  // Joga os outros jogos da data, começa o seu e passa para o ao vivo
  function comecar() {
    const st = BFC.st;
    if (st.bast.pedido && !st.bast.pedido.resposta && !BFC.bastidores.pedidoPelaDiretriz(st)) return ui.janelaPedido();
    const v = BFC.escalacaoHumana(st, humano());
    if (v.erro) { ui.aviso = v.erro; return ui.diaDeJogo(2); }
    const g = st.jogos[ui.dj.gId];
    const comp = st.comps[g.comp];
    ui.dj.antes = comp.tipo === "copa" ? null : posicaoNaComp(st, comp, st.humano);
    ui.dj.situacaoAntes = situacaoNaComp(comp);
    ui.dj.diretriz = BFC.bastidores.aplicarDiretriz(st);
    ui.aviso = ui.dj.diretriz.filter((x) => x.campo !== "coletiva").map((x) => x.texto).join(" ") || null;
    BFC.jogarData(st, { intervalo: true });
    Object.assign(ui.dj, { jogado: true, terminou: false, noIntervalo: false, mexendo: false, segundo: false });
    ui.diaDeJogo(4);
  }

  // ---------- 4. Ao vivo ----------

  // O campo segue a linha do tempo do motor: a posse de cada minuto decide quem troca passes e quanto
  // o bloco avança; cada finalização vira uma jogada (meio, finalizador, chute) com o desfecho real.
  function aoVivo(st, g, el) {
    const dj = ui.dj, meu = g.casa === st.humano ? 0 : 1, pausa_ = BFC.intervalo;
    // Vaga de cada titular seu, que pode ser diferente da posição dele
    const hv = humano(), vagas = BFC.vagas(hv.formacao), vagaDe = new Map((hv.titulares || []).map((id, k) => [id, vagas[k]])), lugarDe = new Map((hv.titulares || []).map((id, k) => [id, BFC.lugarDe(hv, k)]));
    const vagaDoTitular = (id) => vagaDe.get(id) || st.jogadores[id].pos;
    // Partida em andamento: quem está em campo agora. Partida encerrada: os titulares registrados
    const titulares = (i) => {
      if (pausa_) return pausa_.parcial.lados[i].campo.map((x) => ({ j: st.jogadores[x.id], pos: x.pos, lg: x.lg }));
      const ids = (g.jogaram?.[i] || []).slice(0, 11);
      const c = clube(i === 0 ? g.casa : g.fora);
      return ids.length === 11 ? ids.map((id) => ({ j: st.jogadores[id], pos: vagaDoTitular(id), lg: i === meu ? lugarDe.get(id) : null })) : BFC.escalarAuto(st, c, c.formacao);
    };
    const kits = BFC.kitsDoJogo(clube(g.casa), clube(g.fora));
    const ladoTime = (i) => { const nums = numeros(st, clube(i === 0 ? g.casa : g.fora)); return posicoes(titulares(i), i, false).map((p) => chip(p, `${i === meu ? "meu" : "deles"} l${i}`, kits[i], nums.get(p.e.j.id) || "")).join(""); };
    const cor = (i) => (i === meu ? "meu" : "deles"), visoes = ui.visoes(st, g);
    el.innerHTML = `
      <div class="placar-vivo">
        <div class="t ${cor(0)}">${nomeC(g.casa)} ${BFC.escudo(clube(g.casa), 34)}</div>
        <div class="centro"><div class="gols" id="pg">0 <span>x</span> 0</div><div class="relogio" id="relogio">0'</div></div>
        <div class="t ${cor(1)}">${BFC.escudo(clube(g.fora), 34)} ${nomeC(g.fora)}</div>
      </div>
      <div class="vivo">
        <div class="vivo-principal" id="vivo-principal">
          ${visoes.html}
          <div class="vivo-palco">
            ${campo(ladoTime(0) + ladoTime(1) + `<div class="bola" id="bola" style="left:50%;top:50%"><i></i></div><div class="flash" id="flash"></div>`)}
            ${visoes.painel}
            <div class="lance" id="lance" role="status"></div>
          </div>
          <div class="linha-acoes vivo-controles" id="controles">
            <div class="segmentado" id="vel" title="Velocidade"><button data-v="1" class="ativo">1×</button><button data-v="2">2×</button><button data-v="4">4×</button></div>
            <button id="pausar">Pausar</button>
            <button id="mexer" class="primario">Mexer no time</button>
            <button id="pular">Pular para o intervalo</button>
            <button class="primario" id="dj-res" hidden>Ver resultado →</button>
          </div>
        </div>
        <div id="painel-intervalo"></div>
        <aside class="vivo-lado">
          <div class="card">
            <div class="vs-linha"><span id="vs-p0">50%</span><div class="dupla vs-posse"><i class="${cor(0)} cheio" id="vs-b0" style="--w:50%"></i><i class="${cor(1)} cheio" id="vs-b1" style="--w:50%"></i></div><span id="vs-p1">50%</span><small>Posse</small></div>
            <div class="vs-chutes"><b id="vs-c0">0</b><small>Finalizações</small><b id="vs-c1">0</b></div>
            <div class="momento" id="momento" title="Pressão minuto a minuto: para cima, ${esc(clube(g.casa).nomeCurto)}; para baixo, ${esc(clube(g.fora).nomeCurto)}">
              ${Array.from({ length: 90 }, (_, k) => `<span data-m="${k + 1}" class="${k === 44 ? "meio-tempo" : ""}"></span>`).join("")}
            </div>
            <small class="suave momento-rot">Pressão minuto a minuto</small>
          </div>
          <div class="card vivo-lances"><h3>Lances</h3><ul class="narracao" id="narracao"></ul></div>
        </aside>
      </div>`;

    visoes.ligar(el);
    const lista = $("#narracao"), bola = $("#bola"), placarVivo = [0, 0];
    const chips = [...el.querySelectorAll(".jog")];
    const doDia = getComputedStyle(el.querySelector(".campo2d")), luz = BFC.campoLuz?.(el.querySelector(".campo2d"), [0, 1].map((i) => doDia.getPropertyValue(`--${cor(i)}`).trim()));
    let eventos = (pausa_ ? pausa_.parcial.eventos : g.eventos).slice();
    let linha = linhaDe(pausa_ ? pausa_.parcial : g, eventos);
    let lidos = eventos.length, minuto = 0, vel = dj.vel || 1, timer = null, rodando = false, pendente = null;
    const U = () => (reduzido() ? 40 : 380) / vel; // duração de um passe

    const chipDe = (id) => el.querySelector(`.jog[data-j="${id}"]`);
    const ladoDe = (c) => (c.classList.contains("l0") ? 0 : 1);
    const ativos = (i) => chips.filter((c) => ladoDe(c) === i && !c.classList.contains("saiu"));
    const posDe = (c) => [parseFloat(c.style.left) || +c.dataset.x, parseFloat(c.style.top) || +c.dataset.y];

    // Bloco de quem tem a bola sobe, o de quem defende recua; todos puxam um pouco para o lado da bola
    const posicionar = (lado, dominio, by) => {
      for (const c of chips) {
        const l = ladoDe(c), dir = l === 0 ? 1 : -1, gol = c.dataset.pos === "GOL";
        const desl = (l === lado ? 4 + 8 * dominio : -3 - 6 * dominio) * dir * (gol ? 0.25 : 1);
        c.style.left = `${BFC.limitar(+c.dataset.x + desl + (Math.random() - 0.5) * 2.5, 2, 98)}%`;
        c.style.top = `${BFC.limitar(+c.dataset.y + (by - 50) * (gol ? 0.05 : 0.14) + (Math.random() - 0.5) * 2.5, 4, 96)}%`;
      }
    };
    const portador = (c) => { chips.forEach((x) => x.classList.remove("com-bola")); c?.classList.add("com-bola"); luz?.dono(c ? ladoDe(c) : null); };
    const bolaEm = (x, y, modo = "passe") => {
      bola.className = `bola ${modo}`;
      const dura = (modo === "chute" ? 0.7 : 1) * U() / 1000 + 0.05;
      bola.style.setProperty("--dur", `${dura}s`);
      luz?.bola(x, y, modo, dura);
      bola.style.left = `${x}%`; bola.style.top = `${y}%`;
    };
    const passarPara = (c) => {
      if (!c) return;
      const [x, y] = posDe(c);
      portador(c);
      bolaEm(x + (ladoDe(c) === 0 ? 1.2 : -1.2), y);
    };
    // Escolhe quem recebe: com domínio, a bola chega mais à frente
    const receptor = (lado, dominio) => {
      const pesos = dominio > 0.6 ? { ATA: 3, MEI: 3, DEF: 0.6, GOL: 0 } : dominio > 0.4 ? { ATA: 1.2, MEI: 3, DEF: 1.5, GOL: 0.1 } : { ATA: 0.4, MEI: 2, DEF: 3, GOL: 0.6 };
      const cs = ativos(lado), soma = cs.reduce((s, c) => s + pesos[c.dataset.pos], 0);
      let r = Math.random() * soma;
      for (const c of cs) { r -= pesos[c.dataset.pos]; if (r <= 0) return c; }
      return cs[0];
    };

    const flash = (cls) => {
      const f = $("#flash");
      f.className = `flash ${cls}`; void f.offsetWidth; f.classList.add("on");
      const pg = $("#pg");
      pg.classList.remove("pulso"); void pg.offsetWidth; pg.classList.add("pulso");
    };
    const mostrarLance = (e) => {
      const l = $("#lance");
      l.className = `lance ${e.tipo} on`;
      l.innerHTML = `<b>${e.min}'</b> ${esc(e.texto)}`;
      clearTimeout(l._t);
      if (!["intervalo", "fim", "penaltis"].includes(e.tipo)) l._t = setTimeout(() => l.classList.remove("on"), e.tipo === "gol" ? 2000 / Math.sqrt(vel) : 2200);
    };
    const trocarChip = (sai, entra) => {
      const c = chipDe(sai), j = st.jogadores[entra];
      if (!c || !j) return;
      c.dataset.j = j.id;
      c.dataset.pos = j.pos === "GOL" ? "GOL" : c.dataset.pos === "GOL" ? "GOL" : j.pos;
      c.classList.remove("amarelo", "vermelho", "lesao", "saiu", "entrou");
      c.querySelector("b").textContent = numeros(st, clube(ladoDe(c) === 0 ? g.casa : g.fora)).get(j.id) || "";
      c.querySelector("em").textContent = sobrenome(j.nome);
      void c.offsetWidth;
      c.classList.add("entrou");
    };
    // Mostra um evento da narração; animar = false quando está só alcançando o tempo
    const mostrar = (e, animar = true) => {
      if (e.tipo === "gol") { placarVivo[e.lado]++; visoes.gol(e); if (animar) { flash(e.lado === meu ? "gol-meu" : "gol-deles"); luz?.gol(e.lado); } }
      else if (e.tipo === "amarelo") chipDe(e.j)?.classList.add("amarelo");
      else if (e.tipo === "vermelho" || e.tipo === "lesao") {
        const c = chipDe(e.sai);
        if (c) {
          c.classList.add(e.tipo);
          const fim = () => (e.entra ? trocarChip(e.sai, e.entra) : c.classList.add("saiu"));
          animar ? setTimeout(fim, 900) : fim();
        }
      } else if (e.tipo === "sub") trocarChip(e.sai, e.entra);
      $("#pg").innerHTML = `${placarVivo[0]} <span>x</span> ${placarVivo[1]}`;
      if (animar && e.min > 0) mostrarLance(e);
      const time = e.lado !== null && e.tipo !== "gol" ? ` <span class="suave">· ${nomeC(e.lado === 0 ? g.casa : g.fora)}</span>` : "";
      lista.insertAdjacentHTML("afterbegin", `<li class="${e.tipo}"><b>${e.min}'</b> ${esc(e.texto)}${time}</li>`);
    };
    // Tira da fila o evento narrado que corresponde a uma finalização (mesmo minuto e autor)
    const eventoDoChute = (f) => {
      const k = eventos.findIndex((e) => e.min === f.m && e.lado === f.l && (e.j === f.j || !e.j) && ["gol", "chance", "duvida"].includes(e.tipo) && (f.r === "gol") === (e.tipo === "gol"));
      return k >= 0 ? eventos.splice(k, 1)[0] : null;
    };

    // Estatísticas e gráfico de pressão até o minuto m
    const atualizarPainel = (m) => {
      const ps = linha.posse.slice(0, Math.min(m, linha.posse.length));
      const p0 = ps.length ? Math.round(ps.reduce((s, x) => s + x, 0) / ps.length) : 50;
      $("#vs-p0").textContent = `${p0}%`; $("#vs-p1").textContent = `${100 - p0}%`;
      $("#vs-b0").style.setProperty("--w", `${p0}%`); $("#vs-b1").style.setProperty("--w", `${100 - p0}%`);
      const ch = [0, 1].map((i) => linha.fin.filter((f) => f.m <= m && f.l === i && !f.lance).length);
      $("#vs-c0").textContent = ch[0]; $("#vs-c1").textContent = ch[1];
      visoes.atualizar(m, rodando);
    };
    const marcarMomento = (m) => {
      const s = el.querySelector(`.momento [data-m="${Math.min(m, 90)}"]`);
      if (!s || s.dataset.feito) return;
      s.dataset.feito = 1;
      const viz = [m - 2, m - 1, m].map((k) => linha.posse[k - 1]).filter((x) => x != null);
      let v = viz.length ? (viz.reduce((a, b) => a + b, 0) / viz.length - 50) / 50 : 0;
      const fs = linha.fin.filter((f) => f.m === m);
      for (const f of fs) v += (f.l === 0 ? 1 : -1) * (f.r === "gol" ? 0.9 : 0.55);
      v = BFC.limitar(v * 2.6, -1, 1);
      const lado = v >= 0 ? 0 : 1;
      s.innerHTML = `<i class="${cor(lado)} ${lado === 0 ? "cima" : "baixo"}" style="--h:${Math.round(Math.abs(v) * 100)}%"></i>${fs.filter((f) => f.r === "gol").map((f) => `<b class="${cor(f.l)} ${f.l === 0 ? "cima" : "baixo"}"></b>`).join("")}`;
    };

    // Monta as ações de um minuto: [{ dur, fn }]
    const planoMinuto = (m) => {
      const acoes = [], p = linha.posse[m - 1] ?? linha.posse.at(-1) ?? 50;
      const fins = linha.fin.filter((f) => f.m === m);
      for (const f of fins) {
        const lado = f.l, dom = 0.75, alvo = lado === 0 ? 100 : 0, dir = lado === 0 ? 1 : -1;
        const autor = chipDe(f.j) || receptor(lado, 0.9);
        acoes.push({ dur: 1, fn: () => { posicionar(lado, dom, 50); passarPara(receptor(lado, 0.5)); } });
        // O autor corre até uma posição de chute (a marca, no pênalti) e recebe a bola lá
        const dist = f.pen ? 11.5 : autor.dataset.pos === "DEF" ? 14 + Math.random() * 12 : 9 + Math.random() * 10;
        const px = alvo - dir * dist, py = f.pen ? 50 : 50 + (Math.random() - 0.5) * 34;
        acoes.push({ dur: 1.6, fn: () => { posicionar(lado, 0.95, py); autor.style.left = `${px}%`; autor.style.top = `${py}%`; passarPara(autor); } });
        acoes.push({ dur: f.r === "gol" ? 6 : 2, fn: () => {
          const e = eventoDoChute(f);
          portador(null);
          if (f.r === "gol" || f.r === "anulado") {
            bolaEm(alvo + dir * 0.8, 50 + (Math.random() - 0.5) * 6, "chute");
          } else if (f.r === "defesa") {
            const gk = ativos(1 - lado).find((c) => c.dataset.pos === "GOL");
            const [x, y] = gk ? posDe(gk) : [alvo - dir * 4, 50];
            bolaEm(x - dir * 0.8, y, "chute");
            if (gk) { gk.classList.remove("defende"); void gk.offsetWidth; gk.classList.add("defende"); }
          } else {
            bolaEm(alvo + dir * 1.5, 50 + (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 8), "chute");
          }
          if (e) setTimeout(() => mostrar(e), U() * 0.7);
        } });
      }
      if (!fins.length) {
        const lado = Math.random() * 100 < p ? 0 : 1, dom = (lado === 0 ? p : 100 - p) / 100;
        acoes.push({ dur: 1, fn: () => { const c = receptor(lado, dom); posicionar(lado, dom, posDe(c)[1]); passarPara(c); } });
      }
      return acoes;
    };

    // ---------- Andamento ----------
    // O motor joga um minuto por vez, logo antes de ele aparecer: por isso dá para mexer no time a qualquer momento.

    const ehMudanca = (e) => ["sub", "postura", "formacao"].includes(e.tipo);
    const passoDoMotor = (mudancas) => {
      BFC.avancarMinuto(st, mudancas);
      const p = BFC.intervalo, todos = p ? p.parcial.eventos : g.eventos.filter((e) => e.min > 0);
      eventos.push(...todos.slice(lidos));
      lidos = todos.length;
      linha = p ? p.parcial.linha : linhaDe(g, todos);
    };
    const jogarMinuto = (m) => {
      if (!BFC.intervalo) return;
      const minhas = pendente;
      pendente = null;
      passoDoMotor(minhas);
      if (m >= 90) while (BFC.intervalo) passoDoMotor(); // acréscimos
      while (eventos.length && ehMudanca(eventos[0])) mostrar(eventos.shift());
      if (minhas?.campo) reposicionar(minhas.campo);
      if (BFC.intervalo) return;
      g.eventos.filter((e) => e.min === 0).forEach((e) => lista.insertAdjacentHTML("beforeend", `<li class="${e.tipo}"><b>0'</b> ${esc(e.texto)}</li>`));
      BFC.salvar();
    };
    // Leva as suas fichas para os lugares novos depois de uma mudança
    const reposicionar = (campo_) => {
      for (const { e, x, y } of posicoes(campo_.map((c) => ({ j: st.jogadores[c.id], pos: c.pos, lg: c.lg })), meu, false)) {
        const c = chipDe(e.j.id);
        if (!c) continue;
        Object.assign(c.dataset, { x, y, pos: e.pos });
        c.style.left = `${x}%`; c.style.top = `${y}%`;
      }
      luz?.acordar(900);
    };

    // Avança sem animação até o minuto m (pular, pausar, rever)
    const alcancar = (m) => {
      clearTimeout(timer);
      rodando = false;
      const esvaziar = (k) => { while (eventos.length && eventos[0].min <= k) mostrar(eventos.shift(), false); };
      esvaziar(minuto);
      for (let k = minuto + 1; k <= m; k++) { jogarMinuto(k); esvaziar(k); }
      for (let k = 1; k <= m; k++) marcarMomento(k);
      minuto = m;
      atualizarPainel(m);
      portador(null);
      posicionar(0, 0, 50);
      bolaEm(50, 50);
    };

    const controles = () => {
      const p = BFC.intervalo, restam = p ? BFC.REGRAS.substituicoes - p.parcial.lados[meu].subs : 0;
      $("#pausar").textContent = rodando ? "Pausar" : "Continuar";
      $("#mexer").textContent = `Mexer no time (${restam})`;
      $("#mexer").title = `${restam} substituições restantes. Também muda formação e postura.`;
      $("#pausar").hidden = $("#mexer").hidden = !p;
      $("#pular").textContent = dj.segundo ? "Ver tudo" : "Pular para o intervalo";
    };

    // Para o jogo e abre o painel do time no lugar do campo
    const mexer = () => {
      if (!BFC.intervalo) return;
      if (minuto === 45 && !dj.segundo) return intervalo();
      alcancar(minuto);
      abrirPainel({ titulo: `Jogo parado aos ${minuto}'`, botao: "Voltar ao jogo →" }, "mexendo");
    };
    const intervalo = () => {
      alcancar(45);
      $("#relogio").textContent = "Intervalo";
      abrirPainel({ titulo: "Intervalo", botao: "Começar o 2º tempo →" }, "noIntervalo");
    };
    const abrirPainel = (textos, estado) => {
      dj[estado] = true;
      $("#vivo-principal").hidden = true;
      painelMexer(st, g, meu, $("#painel-intervalo"), textos, (mudancas) => {
        dj[estado] = false;
        if (estado === "noIntervalo") dj.segundo = true;
        pendente = mudancas;
        $("#painel-intervalo").innerHTML = "";
        $("#lance").classList.remove("on");
        $("#vivo-principal").hidden = false;
        seguir();
        verCampo();
      });
    };

    const terminar = () => {
      alcancar(90);
      while (eventos.length) mostrar(eventos.shift(), false);
      $("#relogio").textContent = "Fim";
      visoes.atualizar(90, false, true);
      $("#pular").hidden = $("#vel").hidden = $("#pausar").hidden = $("#mexer").hidden = true;
      $("#dj-res").hidden = false;
      dj.terminou = true;
      apagar();
      $("#btn-avancar").disabled = false;
    };

    // Um minuto por vez: o motor joga, as ações são animadas e depois vem o que sobrou de eventos
    const proximoMinuto = () => {
      if (!rodando) return;
      if (minuto >= 90) return terminar();
      if (minuto === 45 && !dj.segundo) return intervalo();
      minuto++;
      $("#relogio").textContent = `${minuto}'`;
      jogarMinuto(minuto);
      controles();
      const acoes = planoMinuto(minuto);
      let i = 0;
      const passo = () => {
        if (!rodando) return;
        if (i < acoes.length) { const a = acoes[i++]; a.fn(); timer = setTimeout(passo, a.dur * U()); return; }
        while (eventos.length && eventos[0].min <= minuto && !(eventos[0].tipo === "intervalo" && eventos[0].min === 45)) mostrar(eventos.shift());
        marcarMomento(minuto);
        atualizarPainel(minuto);
        proximoMinuto();
      };
      passo();
    };
    // A tela do iPad não apaga durante a partida
    let trava = null;
    const acender = async () => { try { trava = trava || (await navigator.wakeLock?.request("screen")) || null; } catch { trava = null; } };
    const apagar = () => { trava?.release?.(); trava = null; };
    const seguir = () => { acender(); rodando = true; controles(); proximoMinuto(); };
    // Deixa placar, pressão e campo à vista
    const verCampo = () => setTimeout(() => { const p = el.querySelector(".placar-vivo"); if (p) window.scrollTo({ top: p.getBoundingClientRect().top + window.scrollY - $("#topo").offsetHeight - 8, behavior: reduzido() ? "auto" : "smooth" }); }, 300);

    if (!pausa_) {
      terminar();
    } else {
      // Volta de onde parou, se a tela foi redesenhada no meio do jogo
      const m = pausa_.parcial.min - 1;
      while (eventos.length) mostrar(eventos.shift(), false);
      for (let k = 1; k <= m; k++) marcarMomento(k);
      minuto = m;
      atualizarPainel(m);
      $("#relogio").textContent = `${m}'`;
      controles();
      if (dj.noIntervalo) intervalo();
      else if (dj.mexendo) mexer();
      else { seguir(); verCampo(); }
    }
    $("#pausar").onclick = () => { if (rodando) { alcancar(minuto); controles(); } else seguir(); };
    $("#mexer").onclick = mexer;
    $("#pular").onclick = () => (dj.segundo ? terminar() : intervalo());
    $("#dj-res").onclick = () => ui.diaDeJogo(5);
    el.querySelectorAll("[data-v]").forEach((b) => {
      b.classList.toggle("ativo", +b.dataset.v === vel);
      b.onclick = () => {
        vel = dj.vel = +b.dataset.v;
        el.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("ativo", x === b));
      };
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(bola)) { rodando = false; clearTimeout(timer); apagar(); obs.disconnect(); } });
    obs.observe($("#tela"), { childList: true });
  }

  // Linha do tempo do jogo; jogos salvos antes dela ganham uma aproximada (posse média e lances narrados)
  function linhaDe(fonte, eventos) {
    if (fonte?.linha?.posse?.length) return fonte.linha;
    const p = Array.isArray(fonte?.posse) ? fonte.posse[0] : fonte?.posse ?? 50;
    return {
      posse: Array.from({ length: 90 }, () => p),
      fin: eventos.filter((e) => ["gol", "chance"].includes(e.tipo) && e.lado !== null).map((e) => ({ m: e.min, l: e.lado, r: e.tipo === "gol" ? "gol" : "defesa", j: e.j })),
    };
  }

  // Vagas da formação para quem ainda está em campo: com um a menos sai um atacante, depois um meia
  function vagasPara(formacao, n, temGoleiro) {
    const vagas = BFC.vagas(formacao).filter((p) => p !== "GOL" || temGoleiro);
    while (vagas.length > n) {
      const conta = (p) => vagas.filter((x) => x === p).length;
      const p = conta("ATA") > 1 ? "ATA" : conta("MEI") > 1 ? "MEI" : "DEF";
      vagas.splice(vagas.lastIndexOf(p), 1);
    }
    return vagas;
  }

  // Painel do time com o jogo parado: ocupa o lugar do campo ao vivo. Trocas, formação e postura só valem ao confirmar.
  function painelMexer(st, g, meu, el, textos, confirmar) {
    const p = BFC.intervalo.parcial, eu = p.lados[meu], h = humano(), J = st.jogadores;
    const max = BFC.REGRAS.substituicoes - eu.subs, kit = BFC.kitsDoJogo(clube(g.casa), clube(g.fora))[meu], nums = numeros(st, h);
    const base = new Set(eu.campo.map((x) => x.id)), info = new Map([...eu.campo, ...eu.banco].map((x) => [x.id, x]));
    const DIA = { bom: "dia bom", ruim: "dia ruim" };
    let E = { campo: eu.campo.map(({ id, pos, lg }) => ({ id, pos, lg: lg || null })), formacao: eu.formacao || h.formacao, postura: eu.postura || "equilibrada" };
    let sel = null, antes = null, msg = null;
    const desfazer = [], copia = () => ({ ...E, campo: E.campo.map((x) => ({ ...x })) });
    const entraram = (campo_ = E.campo) => campo_.filter((x) => !base.has(x.id));
    const forca = (id, pos) => Math.round(BFC.efetiva(J[id], pos));
    const fnDe = (campo_, x) => BFC.funcoesDe(campo_)[campo_.indexOf(x)];
    const erro = (texto) => { msg = { texto, erro: true }; desenhar(); };
    const mudar = (novo, texto) => { desfazer.push(copia()); E = novo; sel = null; msg = { texto }; desenhar(); };
    const nome = (id) => `<b>${esc(sobrenome(J[id].nome))}</b>`;

    const juntar = (a, b) => {
      if (!noCampo(a) && noCampo(b)) [a, b] = [b, a];
      if (!noCampo(a)) { sel = b; msg = null; return desenhar(); }
      const N = copia(), x = N.campo.find((c) => c.id === a.slice(1));
      if (noCampo(b)) {
        const y = N.campo.find((c) => c.id === b.slice(1));
        if (!BFC.podeNaVaga(J[x.id], y.pos) || !BFC.podeNaVaga(J[y.id], x.pos)) return erro("Goleiro e jogador de linha não trocam de lugar.");
        [x.id, y.id] = [y.id, x.id];
        return mudar(N, `${nome(x.id)} e ${nome(y.id)} trocam de lugar.`);
      }
      const entra = b.slice(1), sai = x.id;
      // Sem goleiro em campo, o goleiro reserva pode entrar no lugar de qualquer um
      if (J[entra].pos === "GOL" && !N.campo.some((c) => c.pos === "GOL")) x.pos = "GOL";
      if (!BFC.podeNaVaga(J[entra], x.pos)) return erro(x.pos === "GOL" ? "Só goleiro pode entrar no gol." : "Goleiro só entra no lugar do goleiro.");
      x.id = entra;
      if (entraram(N.campo).length > max) return erro("Você não tem mais substituições.");
      mudar(N, `Entra ${nome(entra)}, sai ${nome(sai)}.${diferenca(forca(entra, fnDe(N.campo, x)) - forca(sai, fnDe(N.campo, x)))}`);
    };
    const tocar = (k) => {
      if (sel === k) { sel = null; msg = null; return desenhar(); }
      if (sel) return juntar(sel, k);
      sel = k; msg = null; desenhar();
    };
    const mudarLugar = (k, lg) => {
      const N = copia(), x = N.campo.find((c) => c.id === k.slice(1));
      x.lg = lg[0] || lg[1] ? lg : null;
      mudar(N, `${nome(x.id)}${x.lg ? ` em novo lugar. Joga de ${BFC.nomeFuncao(fnDe(N.campo, x)).toLowerCase()}. ${efeitoLugar(x.pos, lg)}` : " volta ao lugar padrão."}`);
    };
    const trocarFormacao = (f) => {
      const ids = E.campo.map((x) => J[x.id]), vagas = vagasPara(f, ids.length, E.campo.some((x) => x.pos === "GOL"));
      const lugar = BFC.encaixar(ids, BFC.funcoesDe(vagas.map((pos, i) => ({ pos, lg: vagas.length === 11 ? BFC.lugarDe(h, i, f) : null }))));
      if (lugar.some((j) => !j)) return erro("Não dá para usar esta formação com quem está em campo.");
      mudar({ ...copia(), formacao: f, campo: vagas.map((pos, i) => ({ id: lugar[i].id, pos, lg: vagas.length === 11 ? BFC.lugarDe(h, i, f) : null })) }, `Formação ${f}. Toque em dois jogadores para trocar de lugar.`);
    };
    const desenhar = () => {
      const emCampo = new Set(E.campo.map((x) => x.id)), novos = entraram(), restam = max - novos.length;
      const S = sel && { id: sel.slice(1), pos: noCampo(sel) ? E.campo.find((x) => x.id === sel.slice(1)).pos : null };
      const semGol = !E.campo.some((x) => x.pos === "GOL"), fns = BFC.funcoesDe(E.campo), Sfn = S?.pos ? fns[E.campo.findIndex((x) => x.id === S.id)] : null;
      const tag = (id, pos) => [!base.has(id) && emCampo.has(id) && "entra", DIA[info.get(id).dia], info.get(id).amarelo && "amarelo", BFC.fatorPos(J[id], pos) < 0.88 && `é ${BFC.fn(J[id])}`].filter(Boolean).slice(0, 2).join(", ");
      const campo_ = E.campo.map((x, i) => ({ key: "c" + x.id, j: J[x.id], pos: x.pos, fn: fns[i], fator: BFC.fatorPos(J[x.id], fns[i]), lg: x.lg, forca: forca(x.id, fns[i]), tag: tag(x.id, fns[i]), mexeu: !base.has(x.id),
        alvo: S && (S.pos ? BFC.podeNaVaga(J[S.id], x.pos) && BFC.podeNaVaga(J[x.id], S.pos) : BFC.podeNaVaga(J[S.id], x.pos) || (semGol && J[S.id].pos === "GOL")) }));
      const banco = [...info.keys()].filter((id) => !emCampo.has(id)).map((id) => {
        const serve = !S?.pos || BFC.podeNaVaga(J[id], S.pos) || (semGol && J[id].pos === "GOL"), pos = S?.pos && BFC.podeNaVaga(J[id], S.pos) ? Sfn : J[id].pos, f = forca(id, pos);
        return { key: "b" + id, j: J[id], pos: J[id].pos, forca: f, serve, natural: S?.pos && BFC.fatorPos(J[id], Sfn) > 0.9, d: S?.pos ? f - forca(S.id, Sfn) : null,
          tag: [base.has(id) && "saiu", DIA[info.get(id).dia], S?.pos && serve && BFC.fatorPos(J[id], Sfn) < 0.88 && "fora de posição"].filter(Boolean).join(", ") };
      });
      const meus = p.gols[meu], deles = p.gols[1 - meu];
      const dica = msg ? msg.texto : S?.pos ? `<b>${esc(J[S.id].nome)}</b>: escolha quem entra, ou outro titular para trocar de lugar.` : S ? `Entra <b>${esc(J[S.id].nome)}</b>. Toque em quem sai.` : `Toque em dois jogadores para trocar. ${DICA_ARRASTE}`;
      const mudou = novos.length || E.formacao !== (eu.formacao || h.formacao) || E.postura !== (eu.postura || "equilibrada") || E.campo.some((x, i) => x.id !== eu.campo[i].id || x.pos !== eu.campo[i].pos || String(x.lg || "") !== String(eu.campo[i].lg || ""));
      redesenhar(el, `<div class="card intervalo-painel">
          <div class="int-topo"><div><h2>${textos.titulo}</h2><p class="suave">Você está ${meus > deles ? "vencendo" : meus < deles ? "perdendo" : "empatando"} por ${meus} x ${deles}. ${restam} de ${BFC.REGRAS.substituicoes} substituições restantes.</p></div>
            <button class="primario" id="i-ok">${mudou ? textos.botao.replace("Voltar ao jogo", "Confirmar e voltar") : textos.botao}</button></div>
          <div class="escala"><div class="esc-campo">${campoTroca(campo_, sel, kit, nums)}</div>
            <div class="painel-escala">
              <div class="esc-topo"><label>Formação <select id="i-form">${Object.keys(BFC.FORMACOES).map((f) => `<option ${f === E.formacao ? "selected" : ""}>${f}</option>`).join("")}</select></label>
                ${segmentos(Object.keys(BFC.POSTURAS), E.postura, "data-ip")}</div>
              <div class="troca-lista ${noCampo(sel) ? "folha" : ""}">
                <div class="dica ${msg?.erro ? "erro" : sel ? "ativa" : msg ? "ok" : ""}" role="status"><span>${dica}</span>${sel ? `<button data-cancela>Cancelar</button>` : desfazer.length ? `<button data-desfaz>Desfazer</button>` : ""}</div>
                ${bancoTroca(banco, sel, noCampo(sel))}
              </div>
            </div></div>
        </div>`, sel, antes);
      antes = sel;
      $("#i-form").onchange = (e) => trocarFormacao(e.target.value);
      el.querySelectorAll("[data-ip]").forEach((b) => (b.onclick = () => { if (b.dataset.ip !== E.postura) mudar({ ...copia(), postura: b.dataset.ip }, `Postura ${b.dataset.ip}.`); }));
      if (el.querySelector("[data-cancela]")) el.querySelector("[data-cancela]").onclick = () => { sel = null; msg = null; desenhar(); };
      if (el.querySelector("[data-desfaz]")) el.querySelector("[data-desfaz]").onclick = () => { E = desfazer.pop(); sel = null; msg = { texto: "Mudança desfeita." }; desenhar(); };
      $("#i-ok").onclick = () => {
        if (!mudou) return confirmar(null);
        // Cada um que entra faz par com quem saiu, de preferência da mesma posição
        const sairam = eu.campo.filter((x) => !emCampo.has(x.id));
        const subs = novos.map((x) => { const k = Math.max(0, sairam.findIndex((y) => y.pos === x.pos)); return { sai: sairam.splice(k, 1)[0].id, entra: x.id }; });
        confirmar({ postura: E.postura, formacao: E.formacao, subs, campo: E.campo });
      };
    };
    ligarTroca(el, tocar, juntar, mudarLugar);
    desenhar();
    window.scrollTo({ top: 0, behavior: reduzido() ? "auto" : "smooth" });
  }

  // ---------- 5. Resultado ----------

  function resultado(st, g, el) {
    const meu = g.casa === st.humano ? 0 : 1, res = resultadoHumano(g), comp = st.comps[g.comp];
    const dias = g.dias?.[meu] || {};
    const nomes = (d) => Object.entries(dias).filter(([, x]) => x === d).map(([id]) => esc(jogador(id)?.nome || ""));
    const marc = (i) => (g.marcadores || []).filter((m) => m.lado === i).map((m) => esc(jogador(m.j)?.nome || "")).join(", ");
    const agora = comp.tipo === "copa" ? null : posicaoNaComp(st, comp, st.humano);
    const antes = ui.dj.antes;
    const mov = agora && antes ? (agora < antes ? `<span class="sobe">▲ ${antes - agora}</span>` : agora > antes ? `<span class="cai">▼ ${agora - antes}</span>` : `<span class="suave">=</span>`) : "";
    const barraDupla = (rot, a, b, pct) => {
      const pa = pct ? a : a + b ? (100 * a) / (a + b) : 50;
      return `<div class="stat"><span class="n">${a}${pct ? "%" : ""}</span><div class="dupla"><i class="${meu === 0 ? "meu" : "deles"}" style="--w:${pa}%"></i><i class="${meu === 1 ? "meu" : "deles"}" style="--w:${100 - pa}%"></i></div><span class="n">${b}${pct ? "%" : ""}</span><small>${rot}</small></div>`;
    };
    const cart = (i, tipo) => (g.cartoes || []).filter((c) => c.tipo === tipo && (g.jogaram?.[i] || []).includes(c.j)).length;
    const outros = st.calendario[g.data].jogos.map((id) => st.jogos[id]).filter((x) => x.comp === g.comp && x.id !== g.id);
    const titulo = { V: "Vitória", E: "Empate", D: "Derrota" }[res];
    el.innerHTML = `
      <div class="resultado-topo r-${res}">
        <div class="selo-res">${titulo}</div>
        <div class="placar-grande"><span>${BFC.escudo(clube(g.casa), 52)} ${nomeC(g.casa)}</span><span class="gols">${placar(g)}</span><span>${nomeC(g.fora)} ${BFC.escudo(clube(g.fora), 52)}</span></div>
        <p class="suave pequeno">${marc(0) || "—"} &nbsp;|&nbsp; ${marc(1) || "—"}</p>
      </div>
      <div class="grade" style="margin-top:16px">
        <div class="card"><h3>Estatísticas</h3>
          ${barraDupla("Posse de bola", g.posse[0], g.posse[1], true)}
          ${barraDupla("Finalizações", g.chutes[0], g.chutes[1])}
          ${barraDupla("Amarelos", cart(0, "amarelo"), cart(1, "amarelo"))}
          ${barraDupla("Expulsões", cart(0, "vermelho"), cart(1, "vermelho"))}
        </div>
        <div class="card"><h3>Seu time</h3>
          ${nomes("bom").length ? `<p><span class="tag bom">dia bom</span> ${nomes("bom").join(", ")}</p>` : ""}
          ${nomes("ruim").length ? `<p><span class="tag ruim">dia ruim</span> ${nomes("ruim").join(", ")}</p>` : ""}
          ${!nomes("bom").length && !nomes("ruim").length ? `<p class="suave">Todos jogaram no nível normal.</p>` : ""}
          ${g.publico ? `<p>Público <b>${g.publico.toLocaleString("pt-BR")}</b> · renda <b>${BFC.dinheiro(g.renda)}</b></p>` : ""}
          ${g.premioTecnico ? `<p class="ganhou">Seu prêmio: <b>+${BFC.dinheiro(g.premioTecnico)}</b> <span class="suave">no seu bolso</span></p>` : ""}
          ${ui.dj.diretriz?.length ? `<p class="suave">Sua diretriz: ${ui.dj.diretriz.map((x) => esc(x.texto)).join(" ")}</p>` : ""}
          <p>${esc(comp.nome)}: ${agora ? `<b>${agora}º lugar</b> ${mov}` : esc(situacaoNaComp(comp))}</p>
        </div>
        ${outros.length ? `<div class="card"><h3>Outros jogos</h3><div class="lista-jogos">${outros.map((x) => linhaJogo(x)).join("")}</div></div>` : ""}
      </div>
      <div class="linha-acoes dia-nav"><button id="dj-tab">Ver a tabela</button><span style="flex:1"></span><button class="primario" id="dj-fim">Continuar →</button></div>`;
    requestAnimationFrame(() => el.querySelectorAll(".dupla i").forEach((i) => i.classList.add("cheio")));
    $("#dj-fim").onclick = ui.sairDia;
    $("#dj-tab").onclick = () => { const id = g.comp; ui.dj = null; ui.verComp(id); };
  }

})();
