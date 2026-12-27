// Bastidores FC — uso privado, estudo. Não distribuir.
// Jogo sem internet: registra o sw.js, mostra o andamento do download e oferece a versão nova.
// Só vale na cópia publicada, em que tools/publicar.sh troca a versão abaixo.
var BFC = window.BFC || (window.BFC = {});

(() => {
  const VERSAO = "a3246ef";
  const O = (BFC.offline = { versao: VERSAO, estado: null, feitos: 0, total: 0 });
  let reg = null, trocando = false, visto = 0, adiado = false, avisoPronto = false;

  O.texto = () => ({
    baixando: `Guardando o jogo neste aparelho${O.total ? `: ${Math.floor((O.feitos / O.total) * 100)}%.` : "…"} Deixe aberto até terminar.`,
    pronto: "✓ Pronto para jogar sem internet",
    nova: "Nova versão disponível",
    falhou: "O jogo ainda não foi todo guardado neste aparelho. O download continua na próxima vez que você abrir com internet.",
  })[O.estado] || "";

  // Atualiza os textos da tela e a faixa do topo. No dia de jogo a faixa não aparece
  O.desenhar = function () {
    document.querySelectorAll("[data-offline]").forEach((el) => (el.textContent = O.texto()));
    const faixa = document.querySelector("#offline"), livre = !BFC.intervalo && !(BFC.st && BFC.ui.aba === "dia");
    const mostra = livre && ((O.estado === "nova" && !adiado) || (O.estado === "pronto" && avisoPronto));
    faixa.hidden = !mostra;
    if (!mostra || faixa.dataset.estado === O.estado) return;
    faixa.dataset.estado = O.estado;
    if (O.estado === "pronto") {
      faixa.innerHTML = `<p><b>Pronto para jogar sem internet.</b></p>`;
      setTimeout(() => { avisoPronto = false; O.desenhar(); }, 7000);
      return;
    }
    faixa.innerHTML = `<p><b>Nova versão disponível.</b> Seus jogos salvos continuam iguais.</p><div><button class="primario" data-ja>Atualizar agora</button><button data-depois>Depois</button></div>`;
    faixa.querySelector("[data-depois]").onclick = () => { adiado = true; O.desenhar(); };
    faixa.querySelector("[data-ja]").onclick = async (e) => {
      const b = e.currentTarget;
      if (!reg.waiting) return location.reload();
      b.disabled = true;
      if (BFC.st) await BFC.salvar();
      if (BFC.st && BFC.salvos.erro && !confirm("O jogo não foi salvo. Atualizar mesmo assim e perder o que falta?")) return void (b.disabled = false);
      b.textContent = "Atualizando…";
      trocando = true;
      reg.waiting.postMessage("atualizar");
    };
  };
  const mudar = (estado) => { O.estado = estado; O.desenhar(); };

  // Acompanha uma versão que está sendo baixada: a primeira, ou uma atualização
  const acompanhar = (w) => {
    if (!w) return;
    const primeira = !reg.active;
    if (primeira) mudar("baixando");
    w.addEventListener("statechange", () => {
      if (w.state === "installed" && !primeira) { adiado = false; mudar("nova"); }
      if (w.state === "activated" && primeira) { avisoPronto = true; mudar("pronto"); }
      if (w.state === "redundant" && primeira) mudar("falhou");
    });
  };
  const registrar = async () => {
    try {
      reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    } catch (e) {
      console.warn("Não foi possível preparar o jogo sem internet:", e);
      if (navigator.serviceWorker.controller) mudar("pronto");
      return;
    }
    if (reg.waiting && reg.active) mudar("nova");
    else if (reg.active) mudar("pronto");
    reg.onupdatefound = () => acompanhar(reg.installing);
    acompanhar(reg.installing);
  };

  O.iniciar = async function () {
    if (VERSAO === "local" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data?.tipo !== "baixando") return;
      Object.assign(O, { feitos: e.data.feitos, total: e.data.total });
      O.desenhar();
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (trocando) location.reload(); });
    // O app da Tela de Início pode ficar dias aberto: ao voltar para ele, procura versão nova, no máximo uma vez por hora
    const procurar = () => {
      if (document.hidden || !navigator.onLine || Date.now() - visto < 36e5) return;
      visto = Date.now();
      if (!reg || O.estado === "falhou") registrar();
      else reg.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", procurar);
    window.addEventListener("online", () => { visto = 0; procurar(); });
    visto = Date.now();
    await registrar();
  };
})();
