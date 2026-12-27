// Bastidores FC — uso privado, estudo. Não distribuir.
// Inicialização e jogo salvo. A trava de uso local fica em regras.js.
var BFC = window.BFC || (window.BFC = {});

// Pede a gravação do jogo no espaço dele. Quem quiser esperar pode usar a promessa devolvida.
BFC.salvar = function () {
  if (!BFC.st || !BFC.salvos.espaco || BFC.intervalo) return Promise.resolve(false); // no meio de uma data o estado não fecha; vale o de antes
  return BFC.salvos.guardar(BFC.st, BFC.salvos.espaco);
};

// Traz saves antigos para a versão atual.
// Versão 6: estaduais com formato real e Série D simulada (a temporada em curso termina no formato antigo).
// Versão 8: vida do técnico, vitrine de transferências e álbum do estádio.
// Versão 7: titulares por vaga da formação, treinamento e escola de base.
function migrar(st) {
  BFC.bastidores.migrar(st);
  BFC.pessoas.migrar(st);
  BFC.carreira.migrar(st);
  BFC.estadio.migrar(st);
  BFC.escola.migrar(st);
  BFC.banco.migrar(st);
  st.modo = st.modo || "carreira";
  BFC.tecnico.de(st);
  const h = st.clubes[st.humano];
  if (!h.est.album) BFC.estadio.registrar(st, h, "Primeira foto do álbum");
  if (st.versao < 8 && !Object.values(st.jogadores).some((j) => j.aVenda && j.clube !== st.humano)) {
    BFC.rng.semear(st.rng);
    BFC.pessoas.renovarVitrine(st);
    st.rng = BFC.rng.s;
  }
  BFC.garantirPosicoes(st);
  BFC.alinharTitulares(st, st.clubes[st.humano]);
  BFC.continentais.avancar(st);
  // Virada feita numa versão que não trazia propostas: elas chegam agora, se você ainda está no clube
  const r = st.resumoTemporada, nome = st.clubes[st.humano].nomeCurto;
  if (st.car.virada !== st.ano && r && r.ano === st.ano - 1 && st.historico.at(-1)?.clube === nome && !st.fimPendente && !st.car.propostas.length) {
    BFC.rng.semear(st.rng);
    const titulos = { nacionais: 0, estaduais: 0 };
    for (const c of r.campeoes) if (c.clube === nome) titulos[/Brasileiro|Copa do Brasil/.test(c.comp) ? "nacionais" : "estaduais"]++;
    BFC.carreira.ofertasDaVirada(st, { subiu: ["sobemB", "sobemC", "sobemD"].some((k) => r.mov[k].includes(nome)), cumpriu: !!r.objetivo?.includes(": cumprido"), titulos });
    st.rng = BFC.rng.s;
  }
  st.car.virada = st.ano;
  if (st.versao < 8) st.versao = 8;
}

// Abre o jogo de um espaço. qual: "atual" ou "anterior" (a cópia da rodada anterior, que troca de lugar com o atual).
BFC.carregar = async function (espaco, qual = "atual") {
  const st = await BFC.salvos.ler(espaco, qual);
  migrar(st);
  BFC.st = st;
  BFC.salvos.espaco = espaco;
  BFC.salvos.proteger();
  if (qual === "anterior") await BFC.salvar();
};

// Começa a usar um jogo novo, ou vindo de arquivo, no espaço escolhido
BFC.ocupar = function (st, espaco) {
  BFC.st = st;
  BFC.salvos.espaco = espaco;
  BFC.salvos.proteger();
  return BFC.salvar();
};

// Cópia em arquivo. No iPad e no celular abre o menu de compartilhar, que tem "Salvar em Arquivos" (iCloud Drive);
// no computador, baixa o arquivo. Devolve true se a cópia saiu.
BFC.exportar = async function () {
  const st = BFC.st, r = BFC.salvos.resumo(st);
  const antes = st.copiaEm;
  st.copiaEm = Date.now();
  const arquivo = new File([JSON.stringify(st)], `bastidores-fc-${r.clube}-${r.data}.json`, { type: "application/json" });
  let saiu = false;
  if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo] }); saiu = true; } catch (e) { if (e.name !== "AbortError") saiu = baixar(arquivo); }
  } else saiu = baixar(arquivo);
  if (saiu) BFC.salvar(); else st.copiaEm = antes;
  return saiu;
};
function baixar(arquivo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(arquivo);
  a.download = arquivo.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}

// Lê uma cópia em arquivo e devolve o jogo pronto, ou null se o arquivo não serve
BFC.lerCopia = async function (arquivo) {
  try {
    const st = JSON.parse(await arquivo.text());
    if (![1, 2, 3, 4, 5, 6, 7, 8].includes(st.versao) || !st.clubes || !st.humano) throw new Error("formato");
    migrar(st);
    return st;
  } catch (e) {
    return null;
  }
};

// Para testes no console: joga a temporada inteira e devolve estatísticas do motor.
BFC.lab = function () {
  const st = BFC.st;
  while (!st.fimPendente) BFC.jogarData(st);
  const jogados = Object.values(st.jogos).filter((g) => g.gc !== null);
  const gols = jogados.reduce((s, g) => s + g.gc + g.gf, 0);
  const casa = jogados.filter((g) => g.gc > g.gf).length, emp = jogados.filter((g) => g.gc === g.gf).length;
  return {
    jogos: jogados.length,
    golsPorJogo: +(gols / jogados.length).toFixed(2),
    vitoriaCasa: +(casa / jogados.length).toFixed(3),
    empates: +(emp / jogados.length).toFixed(3),
    campeoes: Object.values(st.comps).filter((c) => c.campeao).map((c) => `${c.nome}: ${st.clubes[c.campeao].nomeCurto}`),
  };
};

window.addEventListener("DOMContentLoaded", async () => {
  if (!BFC.usoLocal()) {
    document.getElementById("tela").innerHTML =
      `<div class="card bloqueio"><h2>Uso privado</h2><p>O Bastidores FC é um projeto de estudo e só roda a partir do próprio computador. Abra o arquivo index.html localmente.</p></div>`;
    return;
  }
  document.querySelectorAll("#abas button").forEach((b) => (b.onclick = () => BFC.ui.irPara(b.dataset.aba)));
  document.getElementById("btn-avancar").onclick = () => BFC.ui.avancar();
  BFC.st = null;
  document.getElementById("tela").innerHTML = `<p class="suave">Abrindo os jogos salvos…</p>`;
  await BFC.salvos.abrir();
  BFC.salvos.aoMudar = () => BFC.ui.salvamento();
  BFC.ui.salvamento();
  BFC.ui.render();
  BFC.offline.iniciar();
});
