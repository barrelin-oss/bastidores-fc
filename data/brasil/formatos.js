// Bastidores FC — uso privado, estudo. Não distribuir.
// Formatos dos estaduais e vagas nacionais, a partir das pesquisas em data/brasil/competicoes.json.
// Pode ser corrigido à mão. Simplificações estão anotadas em cada estado.
//
// primeira: "turno" (todos contra todos, uma vez), "returno" (ida e volta) ou "cruzado" (grupos que
//   enfrentam só os clubes dos outros grupos, com classificação geral). grupos: quantos, no cruzado.
// classificam: quantos vão ao mata-mata. diretos: quantos desses pulam a primeira fase do mata-mata.
// fases: o mata-mata, na ordem; pernas 1 = jogo único, 2 = ida e volta. Cruzamento sempre pela campanha
//   (melhor contra pior); quem tem a melhor campanha decide em casa.
window.FORMATOS = {
  estaduais: {
    BA: { primeira: "turno", classificam: 4, fases: [["Semifinal", 1], ["Final", 1]] },
    PE: { primeira: "turno", classificam: 6, diretos: 2, fases: [["Segunda fase", 2], ["Semifinal", 2], ["Final", 2]] },
    // Real: 2 grupos de 5 e uma segunda fase em grupos; aqui, turno único com os 4 melhores
    CE: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    RN: { primeira: "turno", classificam: 6, diretos: 2, fases: [["Mata-mata classificatório", 2], ["Semifinal", 2], ["Final", 2]] },
    PB: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    AL: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    SE: { primeira: "turno", classificam: 7, diretos: 1, fases: [["Segunda fase", 1], ["Semifinal", 2], ["Final", 2]] },
    PI: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    MA: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    PA: { primeira: "cruzado", grupos: 2, classificam: 8, fases: [["Quartas de final", 1], ["Semifinal", 1], ["Final", 2]] },
    // Real: dois turnos, cada um com mata-mata, e final entre os campeões; aqui, um turno só
    AM: { primeira: "turno", classificam: 4, fases: [["Semifinal", 1], ["Final", 1]] },
    AC: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 1]] },
    RO: { primeira: "returno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    RR: { primeira: "turno", classificam: 4, fases: [["Semifinal", 1], ["Final", 1]] },
    AP: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 1]] },
    TO: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 2]] },
    GO: { primeira: "cruzado", grupos: 3, classificam: 8, fases: [["Quartas de final", 2], ["Semifinal", 2], ["Final", 2]] },
    MT: { primeira: "turno", classificam: 6, diretos: 2, fases: [["Segunda fase", 1], ["Semifinal", 2], ["Final", 2]] },
    MS: { primeira: "turno", classificam: 6, diretos: 2, fases: [["Segunda fase", 2], ["Semifinal", 2], ["Final", 2]] },
    DF: { primeira: "turno", classificam: 4, fases: [["Semifinal", 2], ["Final", 1]] },
    // Real: 4 potes de 4, 8 jogos por clube; aqui, 2 grupos de 8 que se cruzam (também 8 jogos)
    SP: { primeira: "cruzado", grupos: 2, classificam: 8, fases: [["Quartas de final", 1], ["Semifinal", 1], ["Final", 2]] },
    RJ: { primeira: "cruzado", grupos: 2, classificam: 8, fases: [["Quartas de final", 1], ["Semifinal", 2], ["Final", 1]] },
    // Real: 3 líderes e o melhor 2º; aqui, os 4 melhores da classificação geral
    MG: { primeira: "cruzado", grupos: 3, classificam: 4, fases: [["Semifinal", 2], ["Final", 1]] },
    ES: { primeira: "turno", classificam: 8, fases: [["Quartas de final", 2], ["Semifinal", 2], ["Final", 2]] },
    PR: { primeira: "cruzado", grupos: 2, classificam: 8, fases: [["Quartas de final", 2], ["Semifinal", 2], ["Final", 2]] },
    SC: { primeira: "cruzado", grupos: 2, classificam: 8, fases: [["Quartas de final", 2], ["Semifinal", 2], ["Final", 2]] },
    RS: { primeira: "cruzado", grupos: 2, classificam: 8, fases: [["Quartas de final", 1], ["Semifinal", 2], ["Final", 2]] },
  },

  // Copa do Brasil (formato de 2026, 126 clubes). Vagas por federação pelo ranking da CBF:
  // 1º–2º: 6, 3º–5º: 5, 6º–14º: 4, 15º–27º: 3 (102 no total). A ordem das federações é estimada.
  rankingFederacoes: ["SP", "RJ", "MG", "RS", "PR", "SC", "BA", "GO", "CE", "PE", "PA", "AL", "MT", "RN",
    "MA", "PB", "SE", "ES", "DF", "MS", "PI", "AM", "TO", "AC", "RO", "AP", "RR"],
  vagasCopaPorFaixa: [[2, 6], [5, 5], [14, 4], [27, 3]],
  // Fases da Copa: entram os 28 piores do grupo dos estaduais na 1ª, os outros 74 na 2ª,
  // os campeões da Série C e da Série D (e dois convidados) na 3ª e a Série A inteira na 5ª.
  copa: [
    { nome: "1ª fase", pernas: 1, entram: "piores" },
    { nome: "2ª fase", pernas: 1, entram: "estaduais" },
    { nome: "3ª fase", pernas: 1, entram: "campeoes" },
    { nome: "4ª fase", pernas: 1 },
    { nome: "5ª fase", pernas: 2, entram: "serieA" },
    { nome: "Oitavas de final", pernas: 2 },
    { nome: "Quartas de final", pernas: 2 },
    { nome: "Semifinal", pernas: 2 },
    { nome: "Final", pernas: 1 },
  ],
  copaPiores: 28,
  // Na 3ª fase de 2026 entraram os campeões de Copa do Nordeste, Copa Verde, Série C e Série D de 2025
  copaCampeoes2026: ["paysandu-pa", "ponte-preta-sp", "barra-sc", "confianca-se"],

  // Série D (formato de 2026, 96 clubes): 16 grupos regionais de 6, ida e volta; 4 de cada grupo ao mata-mata
  // em ida e volta. Real: 6 acessos (4 semifinalistas e 2 de um playoff entre perdedores das quartas);
  // aqui sobem os 4 semifinalistas, porque a Série C do jogo segue com 20 clubes.
  serieD: {
    grupos: 16, porGrupo: 6, classificam: 4,
    fases: [["Segunda fase", 2], ["Terceira fase", 2], ["Oitavas de final", 2], ["Quartas de final", 2], ["Semifinal", 2], ["Final", 2]],
    // Para a Série D do ano seguinte: 4 rebaixados da C + quem chegou à terceira fase e não subiu (28)
    // + vagas pelos estaduais (64) + o que faltar pelo ranking (força do elenco)
    continuam: 28,
  },
  vagasSerieDPorUF: { SP: 4, RJ: 3, MG: 3, RS: 3, PR: 3, CE: 3, GO: 3, SC: 3, BA: 3 }, // demais federações: 2
  vagasSerieDPadrao: 2,
  // Ordem regional para montar os grupos da Série D: vizinhos ficam no mesmo grupo
  regioes: ["AC", "RO", "AM", "RR", "PA", "AP", "TO", "MA", "PI", "CE", "RN", "PB", "PE", "AL", "SE", "BA",
    "MT", "MS", "GO", "DF", "MG", "ES", "RJ", "SP", "PR", "SC", "RS"],
};
