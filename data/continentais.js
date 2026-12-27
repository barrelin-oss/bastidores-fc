// Bastidores FC — uso privado, estudo. Não distribuir.
// Clubes de fora que aparecem na Libertadores, na Sul-Americana e no Mundial. Editável.
// "Nome | força | camisa detalhe padrão". Forças e cores são aproximadas; os escudos são desenhados pelo jogo.
window.CONTINENTAIS = {
  // Classificados brasileiros de 2026, pelos resultados de 2025
  vagas2026: {
    lib: ["flamengo-rj", "corinthians-sp", "palmeiras-sp", "cruzeiro-mg", "mirassol-sp", "fluminense-rj", "botafogo-rj", "bahia-ba"],
    sul: ["sao-paulo-sp", "gremio-rs", "bragantino-sp", "atletico-mg", "santos-sp", "vasco-rj"],
  },
  // Vagas dos outros países em cada torneio
  cotas: {
    lib: { ARG: 6, COL: 3, EQU: 3, PAR: 3, URU: 2, CHI: 2, PER: 2, BOL: 2, VEN: 1 },
    sul: { ARG: 6, COL: 4, URU: 3, CHI: 3, EQU: 2, PAR: 2, PER: 2, BOL: 2, VEN: 2 },
  },
  america: {
    ARG: ["River Plate | 80 | #ffffff #d01f2d diagonal", "Boca Juniors | 79 | #1a3f8f #f4cf1c faixas", "Racing | 79 | #7fc0ea #ffffff listras", "Estudiantes | 77 | #d01f2d #ffffff listras", "Lanús | 77 | #7a1735 #ffffff liso", "Vélez Sarsfield | 76 | #ffffff #1a4fa3 liso", "Rosario Central | 76 | #1a4fa3 #f4cf1c listras", "Argentinos Juniors | 76 | #d01f2d #ffffff diagonal", "Independiente | 75 | #d01f2d #ffffff liso", "Talleres | 75 | #14274e #ffffff listras", "San Lorenzo | 74 | #1a4fa3 #d01f2d listras", "Huracán | 74 | #ffffff #d01f2d liso", "Defensa y Justicia | 73 | #f4cf1c #0c7a45 liso", "Platense | 73 | #ffffff #5a3a22 faixas", "Tigre | 73 | #1a4fa3 #d01f2d faixas", "Newell's Old Boys | 72 | #d01f2d #15181c listras", "Independiente Rivadavia | 72 | #1a4fa3 #ffffff liso"],
    URU: ["Peñarol | 76 | #f4cf1c #15181c listras", "Nacional-URU | 75 | #ffffff #1a4fa3 liso", "Defensor Sporting | 69 | #5b2a86 #ffffff liso", "Liverpool-URU | 69 | #1a4fa3 #15181c listras", "Montevideo City Torque | 69 | #7fc0ea #ffffff liso", "Cerro Largo | 66 | #1a4fa3 #ffffff listras"],
    COL: ["Atlético Nacional | 76 | #0c7a45 #ffffff listras", "Junior | 74 | #d01f2d #ffffff listras", "Millonarios | 73 | #1a4fa3 #ffffff liso", "Santa Fe | 73 | #d01f2d #ffffff liso", "América de Cali | 73 | #d01f2d #15181c liso", "Medellín | 73 | #d01f2d #1a4fa3 liso", "Tolima | 72 | #7a1735 #f4cf1c liso", "Bucaramanga | 70 | #f4cf1c #0c7a45 liso"],
    CHI: ["Universidad de Chile | 74 | #1a4fa3 #d01f2d liso", "Colo-Colo | 73 | #ffffff #15181c liso", "Universidad Católica | 73 | #ffffff #1a4fa3 faixas", "Coquimbo Unido | 71 | #f4cf1c #15181c liso", "O'Higgins | 69 | #7fc0ea #ffffff liso", "Palestino | 69 | #ffffff #0c7a45 listras"],
    EQU: ["LDU | 76 | #ffffff #1a4fa3 liso", "Independiente del Valle | 76 | #15181c #1a4fa3 listras", "Barcelona-EQU | 73 | #f4cf1c #15181c liso", "Emelec | 70 | #1a4fa3 #9aa3a8 liso", "U. Católica-EQU | 69 | #7fc0ea #d01f2d liso", "Deportivo Cuenca | 67 | #d01f2d #15181c liso"],
    PAR: ["Cerro Porteño | 74 | #1a4fa3 #d01f2d listras", "Libertad | 73 | #15181c #ffffff listras", "Olimpia | 72 | #ffffff #15181c faixas", "Guaraní-PAR | 69 | #f4cf1c #15181c listras", "Nacional-PAR | 67 | #ffffff #d01f2d liso", "Recoleta | 66 | #f4cf1c #15181c liso"],
    PER: ["Universitario | 73 | #efe3c2 #7a1735 liso", "Alianza Lima | 72 | #14274e #ffffff listras", "Sporting Cristal | 71 | #7fc0ea #ffffff liso", "Melgar | 69 | #d01f2d #15181c listras", "Cusco | 69 | #e0b020 #15181c liso", "Cienciano | 67 | #d01f2d #ffffff liso"],
    BOL: ["Bolívar | 72 | #7fc0ea #ffffff liso", "The Strongest | 69 | #f4cf1c #15181c listras", "Always Ready | 69 | #ffffff #d01f2d diagonal", "Blooming | 65 | #7fc0ea #1a4fa3 liso", "San Antonio | 64 | #7a1735 #ffffff liso"],
    VEN: ["Deportivo Táchira | 66 | #f4cf1c #15181c listras", "Universidad Central | 66 | #f4cf1c #d01f2d liso", "Carabobo | 66 | #7a1735 #ffffff liso", "Deportivo La Guaira | 66 | #e0711c #15181c liso", "Caracas | 66 | #d01f2d #15181c liso", "Puerto Cabello | 65 | #1a4fa3 #d01f2d liso"],
  },
  mundo: {
    EUR: ["Paris Saint-Germain | 91 | #14274e #d01f2d liso", "Real Madrid | 90 | #ffffff #c9a227 liso", "Manchester City | 90 | #7fc0ea #ffffff liso", "Bayern | 90 | #d01f2d #ffffff liso", "Barcelona | 90 | #1a3f8f #a01b3c listras", "Arsenal | 90 | #d01f2d #ffffff liso", "Liverpool | 89 | #c4161f #ffffff liso", "Inter de Milão | 88 | #1a4fa3 #15181c listras", "Chelsea | 88 | #1a4fa3 #ffffff liso"],
    CNC: ["Toluca | 75 | #d01f2d #ffffff liso", "América-MEX | 75 | #f4cf1c #14274e liso", "Monterrey | 75 | #14274e #ffffff listras", "Tigres | 75 | #f4b51c #1a4fa3 liso", "Inter Miami | 75 | #f4a6c0 #15181c liso", "Cruz Azul | 74 | #1a4fa3 #ffffff liso", "LAFC | 74 | #15181c #c9a227 liso", "Pachuca | 73 | #1a4fa3 #ffffff listras"],
    AFR: ["Al Ahly | 74 | #d01f2d #ffffff liso", "Pyramids | 73 | #1a4fa3 #7fc0ea liso", "Mamelodi Sundowns | 73 | #f4cf1c #1a4fa3 liso", "Espérance | 71 | #d01f2d #f4cf1c listras", "RS Berkane | 71 | #e0711c #ffffff liso", "Wydad | 71 | #d01f2d #ffffff faixas"],
    ASI: ["Al-Hilal | 80 | #1a4fa3 #ffffff liso", "Al-Ahli | 78 | #0c7a45 #ffffff liso", "Al-Nassr | 78 | #f4cf1c #1a4fa3 liso", "Urawa Reds | 72 | #d01f2d #15181c liso", "Vissel Kobe | 72 | #7a1735 #ffffff liso", "Ulsan | 71 | #1a4fa3 #f4cf1c liso"],
  },
};
