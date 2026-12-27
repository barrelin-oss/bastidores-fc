// Bastidores FC — uso privado, estudo. Não distribuir.
// Gerador pseudoaleatório com semente (mulberry32): a mesma semente reproduz a mesma temporada.
var BFC = window.BFC || (window.BFC = {});

BFC.rng = {
  s: 1,

  semear(seed) {
    this.s = (seed >>> 0) || 1;
  },

  next() {
    let t = (this.s = (this.s + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },

  int(a, b) {
    return a + Math.floor(this.next() * (b - a + 1));
  },

  chance(p) {
    return this.next() < p;
  },

  pick(lista) {
    return lista[Math.floor(this.next() * lista.length)];
  },

  normal(media, desvio) {
    const u = 1 - this.next(), v = this.next();
    return media + desvio * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  },

  embaralhar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  },

  // Escolhe um item com probabilidade proporcional a peso(item).
  pesado(lista, peso) {
    const total = lista.reduce((s, x) => s + peso(x), 0);
    let r = this.next() * total;
    for (const x of lista) {
      r -= peso(x);
      if (r <= 0) return x;
    }
    return lista[lista.length - 1];
  },
};

BFC.limitar = (x, a, b) => Math.max(a, Math.min(b, x));
