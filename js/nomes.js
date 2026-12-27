// Bastidores FC — uso privado, estudo. Não distribuir.
// Partes de nomes para gerar jogadores fictícios. Nenhum atleta real.
var BFC = window.BFC || (window.BFC = {});

BFC.nomes = {
  primeiros: [
    "Adriano", "Alan", "Alex", "Alisson", "Anderson", "André", "Antônio", "Arthur", "Breno", "Bruno",
    "Caio", "Carlos", "Cauã", "Cícero", "Cristiano", "Daniel", "Danilo", "Davi", "Diego", "Douglas",
    "Edson", "Eduardo", "Elias", "Emerson", "Enzo", "Erick", "Everton", "Fábio", "Felipe", "Fernando",
    "Flávio", "Francisco", "Gabriel", "Gilberto", "Guilherme", "Gustavo", "Heitor", "Henrique", "Hugo", "Igor",
    "Ítalo", "Jean", "Jefferson", "João", "Jonas", "Jorge", "José", "Júlio", "Kaio", "Kauã",
    "Kevin", "Leandro", "Léo", "Lucas", "Luan", "Luciano", "Luís", "Marcelo", "Marcos", "Mateus",
    "Maurício", "Miguel", "Murilo", "Natan", "Nicolas", "Otávio", "Pablo", "Paulo", "Pedro", "Rafael",
    "Raul", "Renan", "Renato", "Ricardo", "Robson", "Rodrigo", "Rogério", "Ruan", "Samuel", "Sandro",
    "Sérgio", "Thiago", "Tiago", "Valdir", "Vinícius", "Vitor", "Wagner", "Wallace", "Washington", "Wellington",
    "Wesley", "Willian", "Yago", "Yuri", "Zé Carlos", "Ademir", "Claudinei", "Jailson", "Josué", "Railan",
  ],
  sobrenomes: [
    "Almeida", "Alves", "Andrade", "Araújo", "Azevedo", "Barbosa", "Barros", "Batista", "Bezerra", "Borges",
    "Brito", "Cabral", "Campos", "Cardoso", "Carvalho", "Castro", "Cavalcante", "Correia", "Costa", "Cruz",
    "Cunha", "Dantas", "Dias", "Duarte", "Farias", "Fernandes", "Ferreira", "Figueiredo", "Fonseca", "Freitas",
    "Garcia", "Gomes", "Gonçalves", "Guimarães", "Lacerda", "Leal", "Leite", "Lima", "Lopes", "Macedo",
    "Machado", "Magalhães", "Maia", "Marques", "Martins", "Medeiros", "Melo", "Mendes", "Menezes", "Miranda",
    "Monteiro", "Moraes", "Moreira", "Moura", "Nascimento", "Neves", "Nogueira", "Nunes", "Oliveira", "Pacheco",
    "Paiva", "Pereira", "Pimentel", "Pinheiro", "Pinto", "Pires", "Prado", "Queiroz", "Ramos", "Rangel",
    "Rezende", "Ribeiro", "Rocha", "Rodrigues", "Sales", "Sampaio", "Santana", "Santos", "Silva", "Siqueira",
    "Soares", "Sousa", "Tavares", "Teixeira", "Torres", "Valente", "Vasconcelos", "Viana", "Vieira", "Xavier",
  ],
  // Apelidos de uma palavra, comuns no futebol brasileiro.
  apelidos: [
    "Juninho", "Toninho", "Zezinho", "Didi", "Neném", "Pitbull", "Tchê", "Baiano", "Mineiro", "Paraíba",
    "Gaúcho", "Pernambuco", "Carioca", "Bigode", "Careca", "Magrão", "Alemão", "Índio", "Pelado", "Xuxa",
    "Tico", "Biro", "Dodô", "Fumaça", "Pirulito", "Formiga", "Batata", "Canhoto", "Pezão", "Bolinha",
  ],
};

BFC.gerarNome = function () {
  const r = BFC.rng, n = BFC.nomes;
  const x = r.next();
  if (x < 0.12) return r.pick(n.apelidos);
  if (x < 0.30) return r.pick(n.primeiros);
  return r.pick(n.primeiros) + " " + r.pick(n.sobrenomes);
};
