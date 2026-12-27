// Bastidores FC — uso privado, estudo. Não distribuir.
// Fase 5: registro das regras editáveis. Cada módulo guarda suas constantes em objetos; aqui elas ganham
// nome, o padrão fica guardado e as mudanças feitas no Laboratório são aplicadas por cima, no jogo também.
var BFC = window.BFC || (window.BFC = {});

const CHAVE_REGRAS = "bastidores-fc-regras-v1";

// Trava: o jogo e o Laboratório só abrem no próprio computador ou no endereço publicado por tools/publicar.sh.
BFC.usoLocal = function () {
  const host = location.hostname;
  return location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]", "", "barrelin-oss.github.io"].includes(host) || host.endsWith(".localhost");
};

const R = (BFC.regras = {
  grupos: {
    partida: { nome: "Motor de partida", obj: REGRAS },
    posturas: { nome: "Posturas: ataque e exposição", obj: BFC.POSTURAS },
    influencia: { nome: "Influência sobre o árbitro", obj: INFLUENCIA },
    pedidos: { nome: "Pedidos das casas de apostas: bônus em fração do patrocínio", obj: PEDIDOS },
    bastidores: { nome: "Suspeita e investigação", obj: REGRAS_BAST },
    financas: {
      nome: "Finanças por divisão, em R$ mil",
      obj: { caixaInicial: CAIXA_INICIAL, tvPorRodada: TV_RODADA, sociosPorMes: SOCIOS_MES, patrocinioBase: PATROCINIO_BASE },
    },
    estadio: { nome: "Estádio: público, ingresso, bares, eventos e obras", obj: REGRAS_EST },
    negocios: { nome: "Negócios: sócios, camisas, produtos e serviços", obj: BFC.negocios.REGRAS },
    banco: { nome: "Banco: juros, prazos e análise de crédito", obj: BFC.banco.REGRAS },
    mercado: { nome: "Maior compra de um clube da IA, em R$ mil", obj: ORCAMENTO },
    evolucao: { nome: "Evolução anual da Força por idade (mínimo e máximo)", obj: EVOLUCAO },
    pessoas: { nome: "Pessoas e mercado", obj: REGRAS_PES },
    carreira: { nome: "Diretoria, propostas e imprensa", obj: REGRAS_CAR },
    tecnico: { nome: "Renda e carreira do técnico", obj: BFC.tecnico.REGRAS },
    treino: { nome: "Treinamento", obj: BFC.treino.REGRAS },
    escola: { nome: "Escola de base", obj: BFC.escola.REGRAS },
    niveis: { nome: "Níveis de dificuldade: fatores sobre o seu clube", obj: BFC.NIVEIS },
  },
});

// Folhas numéricas de um objeto como { "caminho.da.chave": valor }; textos ficam de fora
function folhas(obj, prefixo = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const c = prefixo ? `${prefixo}.${k}` : k;
    if (typeof v === "number") out[c] = v;
    else if (v && typeof v === "object") folhas(v, c, out);
  }
  return out;
}

function definir(obj, caminho, valor) {
  const partes = caminho.split(".");
  const ult = partes.pop();
  for (const p of partes) obj = obj[p];
  obj[ult] = valor;
}

R.atual = () => Object.fromEntries(Object.entries(R.grupos).map(([g, x]) => [g, folhas(x.obj)]));
R.padrao = R.atual();

// Só o que difere do padrão: { grupo: { caminho: valor } }
R.mudancas = function () {
  const atual = R.atual(), out = {};
  for (const [g, vals] of Object.entries(atual)) {
    for (const [c, v] of Object.entries(vals)) {
      if (v !== R.padrao[g][c]) (out[g] = out[g] || {})[c] = v;
    }
  }
  return out;
};

R.modificadas = () => Object.keys(R.mudancas()).length > 0;

// Volta ao padrão e aplica as mudanças. Devolve a lista de erros (chave desconhecida, valor inválido).
// Negativos só valem onde o padrão já é negativo (a curva de evolução).
R.aplicar = function (mudancas) {
  const erros = [];
  for (const [g, vals] of Object.entries(R.padrao)) for (const [c, v] of Object.entries(vals)) definir(R.grupos[g].obj, c, v);
  for (const [g, vals] of Object.entries(mudancas || {})) {
    if (!R.padrao[g]) { erros.push(`Grupo desconhecido: ${g}`); continue; }
    for (const [c, v] of Object.entries(vals)) {
      if (!(c in R.padrao[g])) erros.push(`Regra desconhecida: ${g}.${c}`);
      else if (typeof v !== "number" || !isFinite(v) || (v < 0 && R.padrao[g][c] >= 0)) erros.push(`Valor inválido em ${g}.${c}: ${v}`);
      else definir(R.grupos[g].obj, c, v);
    }
  }
  return erros;
};

R.salvar = function () {
  try {
    if (R.modificadas()) localStorage.setItem(CHAVE_REGRAS, JSON.stringify(R.mudancas()));
    else localStorage.removeItem(CHAVE_REGRAS);
  } catch (e) {
    console.warn("Não foi possível salvar as regras:", e);
  }
};

R.restaurar = function () {
  R.aplicar({});
  R.salvar();
};

// Roda fn com as regras padrão e devolve as mudanças ao final
R.comPadrao = async function (fn) {
  const m = R.mudancas();
  R.aplicar({});
  try {
    return await fn();
  } finally {
    R.aplicar(m);
  }
};

R.exportar = function () {
  const blob = new Blob([JSON.stringify({ jogo: "Bastidores FC", regras: R.mudancas() }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "bastidores-fc-regras.json";
  a.click();
  URL.revokeObjectURL(a.href);
};

R.importar = function (texto) {
  const dados = JSON.parse(texto);
  const erros = R.aplicar(dados.regras || dados);
  R.salvar();
  return erros;
};

// Regras salvas valem desde o carregamento da página
try {
  const salvas = JSON.parse(localStorage.getItem(CHAVE_REGRAS) || "null");
  if (salvas) {
    const erros = R.aplicar(salvas);
    if (erros.length) console.warn("Regras salvas com problemas:", erros);
  }
} catch (e) {
  console.warn("Regras salvas ilegíveis, usando o padrão.", e);
}
