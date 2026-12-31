/* =====================================================================
 * 1. CODEX ASTRA DATA — 12 CICLI, EVENTI FISSI & CATALOGO CELESTE
 * ===================================================================== */

const STORAGE_KEY = "alkara_codex_astra_v2";

const CYCLES = [
  { id: 1, name: "Il Vascello", season: "Stagione Umida", startDeg: 0, endDeg: 30, glyph: "vascello", color: "#c9a93c", lore: "Prima Nebula Magna della Stagione Umida: annuncia l'inizio del nuovo anno lunare con l'Occhio Assopito." },
  { id: 2, name: "Ramesh o Seoloni", season: "Stagione Umida", startDeg: 30, endDeg: 60, glyph: "ramesh", color: "#3e9eb5", lore: "Costellazione di passaggio dalle sabbie dorate alle polveri acquamarine del cielo settentrionale." },
  { id: 3, name: "Sciacallo o Cane a Due Teste", season: "Stagione Umida", startDeg: 60, endDeg: 90, glyph: "sciacallo", color: "#269e6d", lore: "Guardiano bifronte del firmamento, legato ai viaggi notturni tra le dune." },
  { id: 4, name: "La Stele", season: "Stagione Umida", startDeg: 90, endDeg: 120, glyph: "stele", color: "#2cc773", lore: "Cuore verde smeraldo della Stagione Umida, anticamente usata per calibrare le meridiane." },
  { id: 5, name: "Il Grifone o il Leone", season: "Stagione Umida", startDeg: 120, endDeg: 150, glyph: "grifone", color: "#d95a30", lore: "Brilla di bagliori cremisi e ruggine mentre guida l'arco verso l'apice dell'anno." },
  { id: 6, name: "Il Re Caduto", season: "Stagione Umida", startDeg: 150, endDeg: 180, glyph: "re_caduto", color: "#7a4fb8", lore: "Ultimo ciclo della Stagione Umida, avvolto da nubi indaco e viola regale." },
  { id: 7, name: "La Furia", season: "Stagione Secca", startDeg: 180, endDeg: 210, glyph: "furia", color: "#2da4cc", lore: "Apre la Stagione Secca con il suo emblema di folgore sopra le distese zaffiro." },
  { id: 8, name: "La Condannata", season: "Stagione Secca", startDeg: 210, endDeg: 240, glyph: "condannata", color: "#1d6da6", lore: "Segnata da un taglio azzurro intenso e dal bagliore obliquo dell'oro astrale." },
  { id: 9, name: "Akemantes", season: "Stagione Secca", startDeg: 240, endDeg: 270, glyph: "akemantes", color: "#cfa047", lore: "La grande fascia d'oro e bronzo traversa questo settore illuminando Aquila e Bilancia." },
  { id: 10, name: "Il Dragone", season: "Stagione Secca", startDeg: 270, endDeg: 300, glyph: "dragone", color: "#4d6fb3", lore: "Vento freddo e astri indaco dominano questo tratto della Stagione Secca." },
  { id: 11, name: "Calice Versato o Fiordaliso", season: "Stagione Secca", startDeg: 300, endDeg: 330, glyph: "calice", color: "#d44288", lore: "Ospita il 4° giorno la Notte Senza Stelle (11-4)." },
  { id: 12, name: "Il Serpente", season: "Stagione Secca", startDeg: 330, endDeg: 360, glyph: "serpente", color: "#a84c6c", lore: "Chiude la ruota del Codex Astra riallacciandosi a Scudo e Cintura verso il nuovo anno." }
];

const FIXED_EVENTS = {
  "11-4": {
    title: "Notte Senza Stelle",
    shortLabel: "Notte Senza Stelle",
    desc: "Nel quarto giorno del ciclo di Calice Versato o Fiordaliso (11-4), il sole, la luna e tutti gli astri vengono coperti per un intero giorno da una Nebulosa Oscura chiamata la Divoratrice. Questo giorno viene chiamato Giorno delle Luci Divorate e corrisponde con la festa nanica Kasar-kar."
  }
};

const TAG_META = {
  note: { label: "Nota", badge: "bg-amber-500/20 text-amber-300 border-amber-500/40", dot: "bg-amber-400" },
  festival: { label: "Festività", badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", dot: "bg-emerald-400" },
  eclipse: { label: "Evento", badge: "bg-purple-500/20 text-purple-300 border-purple-500/40", dot: "bg-purple-400" },
  danger: { label: "Scontro", badge: "bg-rose-500/20 text-rose-300 border-rose-500/40", dot: "bg-rose-400" }
};

// Coordinate polari (theta in gradi 0..360 in senso orario, r in 0..1)
// Dati calibrati manualmente da alkara-calibrazione-sessione.json
// Nota: rimosso labelPos obsoleto [348, 0.44] da Cintura così il centro è calcolato dai nodi attuali.
const CONSTELLATIONS = [
  {
    id: "const-cintura", name: "Cintura", color: "#e6c97a",
    nodes: [[6.2, 0.813, 1.6], [0.5, 0.813, 1.6], [359.4, 0.805, 1.6], [355.2, 0.805, 1.6], [351.3, 0.806, 1.6], [341.6, 0.808, 1.6], [355.1, 0.805, 1.6], [356.9, 0.822, 1.6], [358.2, 0.82, 1.6], [359.4, 0.805, 1.6], [357.1, 0.795, 1.6], [355.1, 0.805, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[6,7],[7,8],[8,9],[9,10],[10,11]]
  },
  {
    id: "nuova-35-2xs", name: "Scudo", color: "#c4b5fd",
    nodes: [[357, 0.907, 1.6], [356.4, 0.858, 1.6], [357.7, 0.839, 1.6], [1.5, 0.851, 1.6], [4, 0.906, 1.6], [357, 0.906, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5]]
  },
  {
    id: "nuova-3-6qh", name: "Costellazione 1", color: "#c4b5fd",
    nodes: [[328.4, 0.909, 1.6], [333.4, 0.949, 1.6], [338.7, 0.957, 1.6], [343.5, 0.943, 1.6], [347.3, 0.914, 1.6], [347.8, 0.898, 1.6], [345.2, 0.842, 1.6], [339.6, 0.835, 1.6], [332.2, 0.865, 1.6], [333.7, 0.914, 1.6], [340.2, 0.909, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10]]
  },
  {
    id: "nuova-4-a71", name: "Freccia", color: "#86efac",
    nodes: [[314.7, 0.554, 1.6], [313.8, 0.572, 1.6], [308.6, 0.573, 1.6], [313.6, 0.573, 1.6], [334.9, 0.732, 1.6], [328.7, 0.719, 1.6], [334.9, 0.732, 1.6], [336, 0.673, 1.6]],
    edges: [[0,1],[1,2],[3,4],[5,6],[6,7]]
  },
  {
    id: "nuova-5-62g", name: "Costellazione 2", color: "#fca5a5",
    nodes: [[358.3, 0.476, 1.6], [352.9, 0.475, 1.6], [354.4, 0.494, 1.6], [0.6, 0.475, 1.6], [3.6, 0.461, 1.6], [358.6, 0.432, 1.6], [351.6, 0.428, 1.6], [348.4, 0.402, 1.6], [356.8, 0.386, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]
  },
  {
    id: "nuova-6-lfw", name: "Costellazione 3", color: "#67e8f9",
    nodes: [[336.5, 0.376, 1.6], [353.6, 0.336, 1.6], [6.4, 0.412, 1.6], [336.4, 0.376, 1.6]],
    edges: [[0,1],[1,2],[2,3]]
  },
  {
    id: "nuova-7-3xo", name: "Ibis", color: "#fdba74",
    nodes: [[284.7, 0.298, 1.6], [302.3, 0.315, 1.6], [307.7, 0.372, 1.6], [295.7, 0.356, 1.6], [307.6, 0.373, 1.6], [314.7, 0.371, 1.6], [307.6, 0.372, 1.6], [310.7, 0.415, 1.6], [325, 0.427, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]
  },
  {
    id: "nuova-8-108", name: "Bufalo", color: "#f9a8d4",
    nodes: [[237.4, 0.254, 1.6], [239.8, 0.23, 1.6], [240.9, 0.184, 1.6], [254.2, 0.203, 1.6], [254.5, 0.225, 1.6], [261.4, 0.243, 1.6], [254.5, 0.226, 1.6], [248.5, 0.237, 1.6], [240.5, 0.23, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]
  },
  {
    id: "nuova-9-ro4", name: "Troll", color: "#93c5fd",
    nodes: [[198.1, 0.259, 1.6], [219.6, 0.264, 1.6], [220.8, 0.287, 1.6], [212.7, 0.318, 1.6], [208, 0.313, 1.6], [209.9, 0.288, 1.6], [221.1, 0.288, 1.6], [236.4, 0.319, 1.6], [232.6, 0.358, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]
  },
  {
    id: "nuova-10-j28", name: "Costellazione 4", color: "#fde68a",
    nodes: [[257.4, 0.29, 1.6], [256.9, 0.4, 1.6], [256.2, 0.6, 1.6], [261.4, 0.613, 1.6], [260.1, 0.648, 1.6], [254.3, 0.656, 1.6], [250.3, 0.622, 1.6], [255.9, 0.6, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]
  },
  {
    id: "nuova-11-u6o", name: "Costellazione 5", color: "#c4b5fd",
    nodes: [[300.2, 0.567, 1.6], [290.1, 0.582, 1.6], [292.4, 0.579, 1.6], [292.1, 0.607, 1.6], [292.3, 0.579, 1.6], [290.8, 0.56, 1.6], [284.1, 0.554, 1.6], [280.8, 0.575, 1.6], [274.2, 0.562, 1.6], [280.7, 0.575, 1.6], [286.5, 0.601, 1.6], [289.7, 0.633, 1.6], [286.4, 0.601, 1.6], [280.7, 0.575, 1.6], [280.6, 0.616, 1.6], [275.6, 0.649, 1.6], [268.2, 0.64, 1.6], [269.2, 0.594, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17]]
  },
  {
    id: "nuova-12-51n", name: "Aquila", color: "#86efac",
    nodes: [[282.2, 0.69, 1.6], [257, 0.712, 1.6], [273.6, 0.748, 1.6], [266.3, 0.73, 1.6], [269.4, 0.714, 1.6], [266.6, 0.701, 1.6], [264.1, 0.715, 1.6], [266.2, 0.73, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]
  },
  {
    id: "nuova-14-34v", name: "Costellazione 6", color: "#67e8f9",
    nodes: [[310.4, 0.806, 1.6], [304, 0.809, 1.6], [306.5, 0.829, 1.6], [307.7, 0.806, 1.6], [304.5, 0.786, 1.6]],
    edges: [[0,1],[2,3],[3,4]]
  },
  {
    id: "nuova-14-gbu", name: "Bilancia", color: "#67e8f9",
    nodes: [[301.1, 0.732, 1.6], [304, 0.737, 1.6], [302.6, 0.711, 1.6], [297.7, 0.726, 1.6], [301.1, 0.731, 1.6], [294.8, 0.774, 1.6], [288.6, 0.768, 1.6], [289.3, 0.73, 1.6], [292.8, 0.734, 1.6], [290.9, 0.709, 1.6], [286.4, 0.726, 1.6], [289.2, 0.73, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11]]
  },
  {
    id: "nuova-15-0ub", name: "Silivax", color: "#fdba74",
    nodes: [[291.3, 0.76, 1.6], [284.6, 0.809, 1.6], [293.1, 0.837, 1.6], [286.3, 0.87, 1.6], [296.5, 0.911, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4]]
  },
  {
    id: "nuova-16-ofy", name: "Costellazione 7", color: "#f9a8d4",
    nodes: [[238.2, 0.839, 1.6], [235.7, 0.747, 1.6], [246.9, 0.815, 1.6], [243.5, 0.791, 1.6], [238.3, 0.81, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4]]
  },
  {
    id: "nuova-17-moy", name: "Costellazione 8", color: "#93c5fd",
    nodes: [[225.8, 0.519, 1.6], [227.9, 0.537, 1.6], [218, 0.538, 1.6], [221, 0.568, 1.6], [206.7, 0.656, 1.6], [217.7, 0.582, 1.6], [227.5, 0.611, 1.6], [217.7, 0.582, 1.6], [207.3, 0.572, 1.6], [199.7, 0.583, 1.6], [195.1, 0.593, 1.6], [187.2, 0.618, 1.6], [182.8, 0.609, 1.6], [180.7, 0.589, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13]]
  },
  {
    id: "nuova-18-y7x", name: "Spada", color: "#fde68a",
    nodes: [[195.6, 0.699, 1.6], [225.1, 0.776, 1.6], [215.9, 0.746, 1.6], [214.4, 0.767, 1.6], [217.5, 0.725, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4]]
  },
  {
    id: "nuova-19-nme", name: "Fonte", color: "#c4b5fd",
    nodes: [[187.3, 0.811, 1.6], [191.4, 0.823, 1.6], [196.1, 0.771, 1.6], [196.8, 0.831, 1.6], [201.2, 0.83, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4]]
  },
  {
    id: "nuova-20-wsu", name: "Costellazione 9", color: "#86efac",
    nodes: [[165.4, 0.74, 1.6], [154.8, 0.715, 1.6], [148.8, 0.818, 1.6], [156.6, 0.784, 1.6], [157.4, 0.8, 1.6], [158.3, 0.841, 1.6], [165.3, 0.742, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]
  },
  {
    id: "nuova-21-gdy", name: "Cerontide", color: "#fca5a5",
    nodes: [[126.2, 0.722, 1.6], [129.2, 0.73, 1.6], [128.5, 0.745, 1.6], [131.3, 0.694, 1.6], [130.1, 0.671, 1.6], [131.2, 0.694, 1.6], [142.1, 0.703, 1.6], [143.6, 0.683, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]
  },
  {
    id: "nuova-22-0yy", name: "Atrax", color: "#67e8f9",
    nodes: [[106.3, 0.759, 1.6], [107.9, 0.85, 1.6], [107.3, 0.799, 1.6], [115.3, 0.801, 1.6], [99.1, 0.8, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4]]
  },
  {
    id: "nuova-23-hip", name: "Altare", color: "#fdba74",
    nodes: [[85.9, 0.84, 1.6], [87.6, 0.795, 1.6], [94, 0.84, 1.6], [103, 0.83, 1.6], [101.9, 0.871, 1.6], [85.9, 0.841, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5]]
  },
  {
    id: "nuova-24-14m", name: "Gru", color: "#f9a8d4",
    nodes: [[119.5, 0.571, 1.6], [113.3, 0.582, 1.6], [115.7, 0.577, 1.6], [118.8, 0.607, 1.6], [121.2, 0.627, 1.6], [126.3, 0.625, 1.6], [126.9, 0.603, 1.6], [122.9, 0.593, 1.6], [116.3, 0.63, 1.6], [117.3, 0.655, 1.6], [123, 0.671, 1.6], [123.5, 0.661, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11]]
  },
  {
    id: "nuova-25-neh", name: "Costellazione 10", color: "#93c5fd",
    nodes: [[133.5, 0.613, 1.6], [128.2, 0.507, 1.6], [140.9, 0.606, 1.6], [135.7, 0.495, 1.6]],
    edges: [[0,1],[2,3]]
  },
  {
    id: "nuova-26-qs5", name: "Costellazione 11", color: "#fde68a",
    nodes: [[106.5, 0.609, 1.6], [93.1, 0.653, 1.6], [103.6, 0.731, 1.6], [112.7, 0.738, 1.6], [116.1, 0.692, 1.6], [106.5, 0.609, 1.6], [99.8, 0.659, 1.6], [107.5, 0.633, 1.6], [100.1, 0.688, 1.6], [108.6, 0.658, 1.6], [103.2, 0.703, 1.6], [111.5, 0.675, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[6,7],[8,9],[10,11]]
  },
  {
    id: "nuova-27-x55", name: "Costellazione 12", color: "#c4b5fd",
    nodes: [[75, 0.668, 1.6], [81.1, 0.618, 1.6], [66.9, 0.624, 1.6], [83.1, 0.733, 1.6], [89.6, 0.676, 1.6], [75.2, 0.668, 1.6], [88.8, 0.636, 1.6], [95.1, 0.617, 1.6], [95.8, 0.611, 1.6], [95.6, 0.594, 1.6], [88.8, 0.593, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10]]
  },
  {
    id: "nuova-28-kut", name: "Pavone", color: "#86efac",
    nodes: [[55, 0.726, 1.6], [54.1, 0.745, 1.6], [55.3, 0.753, 1.6], [53.3, 0.761, 1.6], [52.6, 0.75, 1.6], [55.4, 0.753, 1.6], [59.6, 0.762, 1.6], [68.5, 0.719, 1.6], [70.9, 0.765, 1.6], [70.5, 0.789, 1.6], [67, 0.821, 1.6], [64.2, 0.825, 1.6], [60.9, 0.823, 1.6], [55.6, 0.792, 1.6], [70.5, 0.789, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14]]
  },
  {
    id: "nuova-29-pux", name: "Costellazione 13", color: "#fca5a5",
    nodes: [[40.3, 0.893, 1.6], [43.3, 0.944, 1.6], [49.6, 0.929, 1.6], [50.2, 0.891, 1.6], [46, 0.863, 1.6], [43.1, 0.823, 1.6], [44.4, 0.767, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]
  },
  {
    id: "nuova-30-2zt", name: "Costellazione 14", color: "#67e8f9",
    nodes: [[25.9, 0.89, 1.6], [17.4, 0.874, 1.6], [8.7, 0.863, 1.6], [7.8, 0.961, 1.6], [23.6, 0.966, 1.6], [23.6, 0.926, 1.6], [25.9, 0.89, 1.6], [15.3, 0.964, 1.6], [18.4, 0.835, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[7,8]]
  },
  {
    id: "nuova-31-7og", name: "Carro", color: "#fdba74",
    nodes: [[13.1, 0.689, 1.6], [21.9, 0.721, 1.6], [35.8, 0.786, 1.6], [28.1, 0.801, 1.6], [20.2, 0.784, 1.6], [16.5, 0.774, 1.6], [23, 0.712, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]
  },
  {
    id: "nuova-32-now", name: "Fenice", color: "#f9a8d4",
    nodes: [[40.1, 0.702, 1.6], [45.4, 0.71, 1.6], [47.4, 0.698, 1.6], [48.3, 0.672, 1.6], [39.6, 0.636, 1.6], [33.6, 0.614, 1.6], [36, 0.589, 1.6], [41, 0.576, 1.6], [36.1, 0.588, 1.6], [33.4, 0.572, 1.6], [37, 0.679, 1.6], [37.5, 0.647, 1.6], [42.2, 0.629, 1.6], [45.3, 0.629, 1.6], [48.2, 0.632, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[8,9],[10,11],[11,12],[12,13],[13,14]]
  },
  {
    id: "nuova-33-rk4", name: "Vortice", color: "#93c5fd",
    nodes: [[17.4, 0.468, 1.6], [48.1, 0.552, 1.6], [64.6, 0.43, 1.6], [17.4, 0.468, 1.6]],
    edges: [[0,1],[1,2],[2,3]]
  },
  {
    id: "nuova-34-6mg", name: "Pastore", color: "#fde68a",
    nodes: [[102.8, 0.14, 1.6], [98.8, 0.191, 1.6], [114.7, 0.253, 1.6], [112.2, 0.271, 1.6], [97.2, 0.277, 1.6], [88.6, 0.237, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5]]
  },
  {
    id: "nuova-35-n9w", name: "Pesce", color: "#c4b5fd",
    nodes: [[92.5, 0.437, 1.6], [92.8, 0.409, 1.6], [91.8, 0.32, 1.6], [84.4, 0.28, 1.6], [77.6, 0.276, 1.6], [75, 0.336, 1.6], [97.3, 0.432, 1.6], [75.3, 0.39, 1.6], [75.4, 0.337, 1.6], [92.2, 0.32, 1.6], [104.4, 0.343, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[7,8],[8,9],[9,10]]
  },
  {
    id: "nuova-36-fmb", name: "Granchio", color: "#86efac",
    nodes: [[133.5, 0.291, 1.6], [142.4, 0.254, 1.6], [133.1, 0.251, 1.6], [165.7, 0.216, 1.6], [158.2, 0.237, 1.6], [178.1, 0.248, 1.6], [143.4, 0.229, 1.6], [142.2, 0.254, 1.6], [152.3, 0.26, 1.6], [158.9, 0.247, 1.6], [158.2, 0.237, 1.6], [154.3, 0.227, 1.6], [143.6, 0.229, 1.6]],
    edges: [[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12]]
  },
  {
    id: "nuova-37-37y", name: "Vomere", color: "#fca5a5",
    nodes: [[105.1, 0.47, 1.6], [121.9, 0.44, 1.6], [111.6, 0.483, 1.6], [114.6, 0.526, 1.6]],
    edges: [[0,1],[1,2],[2,3]]
  },
  {
    id: "nuova-38-dy7", name: "Giraffa", color: "#67e8f9",
    nodes: [[160.9, 0.354, 1.6], [150, 0.359, 1.6], [149.5, 0.387, 1.6], [152.2, 0.415, 1.6], [156.2, 0.43, 1.6], [156.3, 0.445, 1.6], [156.1, 0.43, 1.6], [144.5, 0.445, 1.6], [145.9, 0.46, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[6,7],[7,8]]
  },
  {
    id: "nuova-39-a9n", name: "Al'Salac", color: "#fdba74",
    nodes: [[160.1, 0.466, 1.6], [155.9, 0.55, 1.6], [180.9, 0.474, 1.6], [160.1, 0.466, 1.6], [152.7, 0.517, 1.6], [156.5, 0.557, 1.6], [168, 0.559, 1.6], [177.9, 0.525, 1.6], [180.6, 0.474, 1.6], [176.6, 0.456, 1.6], [167.7, 0.451, 1.6], [160.2, 0.464, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11]]
  },
  {
    id: "nuova-40-e63", name: "Due Gobbe", color: "#f9a8d4",
    nodes: [[69.4, 0.54, 1.6], [74.5, 0.557, 1.6], [76.8, 0.553, 1.6], [75.4, 0.539, 1.6], [72.8, 0.528, 1.6], [75.5, 0.539, 1.6], [78.9, 0.547, 1.6], [81, 0.542, 1.6], [78.9, 0.53, 1.6], [71.2, 0.505, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9]]
  },
  {
    id: "nuova-41-tzf", name: "Camaleonte", color: "#93c5fd",
    nodes: [[17.6, 0.602, 1.6], [11.5, 0.638, 1.6], [6.8, 0.642, 1.6], [3.3, 0.637, 1.6], [6.6, 0.582, 1.6], [8.4, 0.604, 1.6], [3.3, 0.637, 1.6], [356.3, 0.645, 1.6], [3.2, 0.637, 1.6], [356.8, 0.618, 1.6], [355.4, 0.582, 1.6], [1.9, 0.534, 1.6]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[6,7],[8,9],[9,10],[10,11]]
  }
];

const NAMED_STARS = [
  // Stagione Umida
  { id: "star-feldaya", name: "Feldaya", theta: 9.9, r: 0.739, season: "Stagione Umida", color: "#f5e39c", mag: 1.7 },
  { id: "star-titania", name: "Titania", theta: 22.7, r: 0.524, season: "Stagione Umida", color: "#b5e6ef", mag: 1.7 },
  { id: "star-urga", name: "Urga", theta: 17.4, r: 0.467, season: "Stagione Umida", color: "#9ee3d5", mag: 1.6 },
  { id: "star-curalai", name: "Curalai", theta: 78.5, r: 0.825, season: "Stagione Umida", color: "#8ee6be", mag: 1.8 },
  { id: "star-simeon", name: "Simeon", theta: 41.1, r: 0.578, season: "Stagione Umida", color: "#8ce3bd", mag: 1.6 },
  { id: "star-letus", name: "Letus", theta: 75.2, r: 0.669, season: "Stagione Umida", color: "#85e8b2", mag: 1.7 },
  { id: "star-kilam", name: "Kilam", theta: 48.3, r: 0.552, season: "Stagione Umida", color: "#85e8b2", mag: 1.5 },
  { id: "star-djinn", name: "Djinn", theta: 86.5, r: 0.755, season: "Stagione Umida", color: "#79eba8", mag: 1.9 },
  { id: "star-alorai", name: "Alorai", theta: 71.1, r: 0.504, season: "Stagione Umida", color: "#79eba8", mag: 1.5 },
  { id: "star-dalai", name: "Dalai", theta: 93.3, r: 0.653, season: "Stagione Umida", color: "#7df2a4", mag: 1.7 },
  { id: "star-oxi", name: "Oxi", theta: 88.7, r: 0.593, season: "Stagione Umida", color: "#88f2ac", mag: 1.6 },
  { id: "star-kalami", name: "Kalami", theta: 64.6, r: 0.43, season: "Stagione Umida", color: "#88f2ac", mag: 1.6 },
  { id: "star-kr", name: "Ka", theta: 103.3, r: 0.704, season: "Stagione Umida", color: "#90f5b5", mag: 1.5 },
  { id: "star-solani", name: "Solani", theta: 99.9, r: 0.659, season: "Stagione Umida", color: "#8cf5ad", mag: 1.8 },
  { id: "star-pax", name: "Pax", theta: 108.8, r: 0.657, season: "Stagione Umida", color: "#9ff7b7", mag: 1.7 },
  { id: "star-sci-cal", name: "Sci'Cal", theta: 75.5, r: 0.432, season: "Stagione Umida", color: "#a5eba3", mag: 1.6 },
  { id: "star-pirak", name: "Pirak", theta: 115.9, r: 0.691, season: "Stagione Umida", color: "#c2eb96", mag: 1.8 },
  { id: "star-silus", name: "Silus", theta: 125.1, r: 0.82, season: "Stagione Umida", color: "#e8c487", mag: 1.7 },
  { id: "star-yel-tai", name: "Yel'Tai", theta: 76.5, r: 0.338, season: "Stagione Umida", color: "#d6db93", mag: 1.5 },
  { id: "star-rex", name: "Rex", theta: 91.8, r: 0.32, season: "Stagione Umida", color: "#f0c890", mag: 1.8 },
  { id: "star-morder", name: "Morder", theta: 33.4, r: 0.21, season: "Stagione Umida", color: "#e6a687", mag: 1.6 },
  { id: "star-sarek", name: "Sarek", theta: 148.8, r: 0.817, season: "Stagione Umida", color: "#ff9b75", mag: 2.2 },
  { id: "star-pider", name: "Pider", theta: 89, r: 0.237, season: "Stagione Umida", color: "#d6b0ed", mag: 1.6 },
  { id: "star-argentia", name: "Argentia", theta: 155.8, r: 0.549, season: "Stagione Umida", color: "#e0e7ff", mag: 2 },
  { id: "star-sofi", name: "Sofi", theta: 165.3, r: 0.741, season: "Stagione Umida", color: "#ff9f80", mag: 2 },
  { id: "star-amun-kan", name: "Amun'Kan", theta: 155.9, r: 0.429, season: "Stagione Umida", color: "#c7b8f5", mag: 1.8 },
  { id: "star-dolica", name: "Dolica", theta: 180, r: 0.475, season: "Stagione Umida", color: "#c0b2f0", mag: 1.6 },
  { id: "star-limus", name: "Limus", theta: 176, r: 0.82, season: "Stagione Umida", color: "#b8a6f0", mag: 1.7 },
  // Stagione Secca
  { id: "star-la-sola", name: "La Sola", theta: 185.5, r: 0.431, season: "Stagione Secca", color: "#93d5f5", mag: 1.9 },
  { id: "star-murat", name: "Murat", theta: 195.2, r: 0.346, season: "Stagione Secca", color: "#80c9f0", mag: 1.6 },
  { id: "star-la-zanna", name: "La Zanna", theta: 198, r: 0.259, season: "Stagione Secca", color: "#85c7ed", mag: 1.7 },
  { id: "star-lamia", name: "Lamia", theta: 206.5, r: 0.657, season: "Stagione Secca", color: "#93d5f5", mag: 1.8 },
  { id: "star-artek", name: "Artek", theta: 225.7, r: 0.519, season: "Stagione Secca", color: "#7cc7f2", mag: 1.7 },
  { id: "star-akis", name: "Akis", theta: 257.4, r: 0.289, season: "Stagione Secca", color: "#88cbf0", mag: 1.6 },
  { id: "star-lur", name: "Lur", theta: 217.7, r: 0.581, season: "Stagione Secca", color: "#93d5f5", mag: 1.6 },
  { id: "star-manaya", name: "Manaya", theta: 247.3, r: 0.501, season: "Stagione Secca", color: "#85cff5", mag: 1.7 },
  { id: "star-aduret", name: "Anuret", theta: 267.5, r: 0.484, season: "Stagione Secca", color: "#8fd4f5", mag: 1.6 },
  { id: "star-geronte", name: "Geronte", theta: 256.2, r: 0.6, season: "Stagione Secca", color: "#99d9f5", mag: 1.8 },
  { id: "star-al-shain", name: "Al'Shain", theta: 289.9, r: 0.449, season: "Stagione Secca", color: "#bce6f7", mag: 1.9 },
  { id: "star-teri", name: "Teri", theta: 239.8, r: 0.719, season: "Stagione Secca", color: "#e8d6a0", mag: 1.7 },
  { id: "star-karnak", name: "Karnak", theta: 269.2, r: 0.593, season: "Stagione Secca", color: "#f0dfa8", mag: 1.9 },
  { id: "star-karad", name: "Karad", theta: 260.3, r: 0.648, season: "Stagione Secca", color: "#f7dc8d", mag: 1.8 },
  { id: "star-solimantes", name: "Solimantes", theta: 266.8, r: 0.882, season: "Stagione Secca", color: "#ffea9e", mag: 2.1 },
  { id: "star-la-prima", name: "La Prima", theta: 308.4, r: 0.533, season: "Stagione Secca", color: "#f5dc93", mag: 1.7 },
  { id: "star-l-ultima", name: "L'Ultima", theta: 303.3, r: 0.648, season: "Stagione Secca", color: "#f5d787", mag: 1.7 },
  { id: "star-lotis", name: "Lotis", theta: 272.1, r: 0.821, season: "Stagione Secca", color: "#e8d8ad", mag: 1.7 },
  { id: "star-ghil-dara", name: "Ghil'Dara", theta: 291.3, r: 0.76, season: "Stagione Secca", color: "#c9d9f0", mag: 1.8 },
  { id: "star-yu-ku", name: "Yu'ku", theta: 331.7, r: 0.582, season: "Stagione Secca", color: "#b5d3f0", mag: 1.6 },
  { id: "star-caluda-maggiore", name: "Caluda Maggiore", theta: 341.3, r: 0.634, season: "Stagione Secca", color: "#9dc2ed", mag: 1.8 },
  { id: "star-orinox", name: "Orinox", theta: 293, r: 0.839, season: "Stagione Secca", color: "#9ec4f5", mag: 1.9 },
  { id: "star-parid", name: "Parid", theta: 315.6, r: 0.733, season: "Stagione Secca", color: "#b0b8f0", mag: 1.6 },
  { id: "star-caluda-minore", name: "Caluda Minore", theta: 296.5, r: 0.911, season: "Stagione Secca", color: "#b8baf0", mag: 1.7 },
  { id: "star-niade", name: "Niade", theta: 310.7, r: 0.805, season: "Stagione Secca", color: "#d1a8eb", mag: 1.8 },
  // Astri aggiunti/spostati dal calibratore
  { id: "stella-54-1bb", name: "L'Amante", theta: 15.2, r: 0.964, season: "Stagione Umida", color: "#fef3c7", mag: 1.8 },
  { id: "stella-55-f9i", name: "L'Oracolo", theta: 18.5, r: 0.835, season: "Stagione Umida", color: "#fef3c7", mag: 1.8 },
  { id: "stella-56-p1q", name: "La Veggente", theta: 25.9, r: 0.89, season: "Stagione Umida", color: "#fef3c7", mag: 1.8 },
  { id: "stella-57-x56", name: "Al'Saki", theta: 40.6, r: 0.894, season: "Stagione Umida", color: "#fef3c7", mag: 1.8 },
  { id: "stella-58-icq", name: "Lira", theta: 156.6, r: 0.785, season: "Stagione Umida", color: "#fef3c7", mag: 1.8 },
  { id: "stella-59-02a", name: "La Mano", theta: 180.7, r: 0.588, season: "Stagione Secca", color: "#fef3c7", mag: 1.8 },
  { id: "stella-60-25u", name: "Il Crepitacolo", theta: 328.4, r: 0.907, season: "Stagione Secca", color: "#fef3c7", mag: 1.8 },
  { id: "stella-61-c9e", name: "La Forcola", theta: 340.4, r: 0.908, season: "Stagione Secca", color: "#fef3c7", mag: 1.8 },
  { id: "stella-62-qly", name: "Il Viandante", theta: 335.1, r: 0.732, season: "Stagione Secca", color: "#fef3c7", mag: 1.8 }
];

// Catalogo unificato ricercabile
const SPECIAL_OBJECTS = [
  {
    id: "special-divoratrice",
    name: "La Divoratrice",
    type: "fenomeno",
    typeLabel: "Nebula Oscura",
    theta: 304,
    r: 0.52,
    cycleId: 11,
    season: "Stagione Secca",
    color: "#6366f1",
    codexDesc: "Singolarità astrale priva di luce propria. Nel quarto giorno di Calice Versato o Fiordaliso (11-4) occulta il sole, la luna e ogni stella nel Giorno delle Luci Divorate."
  }
];

function buildUnifiedCatalog() {
  const items = [];
  CYCLES.forEach(c => {
    items.push({
      id: `nebula-${c.id}`,
      name: c.name,
      type: "nebula",
      typeLabel: "Nebula Magna",
      theta: (c.startDeg + c.endDeg) / 2,
      r: 0.94,
      cycleId: c.id,
      season: c.season,
      color: c.color,
      codexDesc: ""
    });
  });
  CONSTELLATIONS.forEach(cn => {
    let avgT = 0, avgR = 0;
    if (cn.labelPos) {
      avgT = cn.labelPos[0]; avgR = cn.labelPos[1];
    } else {
      // safe circular mean
      let sx = 0, sy = 0;
      cn.nodes.forEach(n => {
        const rad = n[0] * Math.PI / 180;
        sx += Math.cos(rad); sy += Math.sin(rad);
        avgR += n[1];
      });
      avgT = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
      avgR /= cn.nodes.length;
    }
    const cycleId = Math.min(12, Math.floor(avgT / 30) + 1);
    items.push({
      id: cn.id,
      name: cn.name,
      type: "constellation",
      typeLabel: "Costellazione",
      theta: avgT,
      r: avgR,
      cycleId,
      season: CYCLES[cycleId - 1].season,
      color: cn.color,
      codexDesc: ""
    });
  });
  NAMED_STARS.forEach(st => {
    const cycleId = Math.min(12, Math.floor(st.theta / 30) + 1);
    items.push({
      id: st.id,
      name: st.name,
      type: "star",
      typeLabel: "Astro",
      theta: st.theta,
      r: st.r,
      cycleId,
      season: st.season,
      color: st.color,
      codexDesc: ""
    });
  });
  SPECIAL_OBJECTS.forEach(sp => items.push(sp));
  return items;
}

const CELESTIAL_CATALOG = buildUnifiedCatalog();
const CATALOG_MAP = Object.fromEntries(CELESTIAL_CATALOG.map(it => [it.id, it]));

// Seeded PRNG per stelle di sfondo deterministiche (~420 stelle)
function createPRNG(seed) {
  let s = seed >>> 0;
  return function() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DUST_STARS = (() => {
  const rand = createPRNG(20260411);
  const arr = [];
  for (let i = 0; i < 420; i++) {
    arr.push({
      theta: rand() * 360,
      r: 0.08 + Math.sqrt(rand()) * 0.80,
      size: 0.45 + rand() * 1.35,
      alpha: 0.25 + rand() * 0.65,
      twinkleSpeed: 0.8 + rand() * 2.4,
      phase: rand() * Math.PI * 2,
      hue: rand() > 0.7 ? "#fde68a" : (rand() > 0.5 ? "#bae6fd" : "#e2e8f0")
    });
  }
  return arr;
})();

// Nubi nebulose aggiornate da alkara-data-calibrato_2.js
const NEBULA_CLOUDS = [
  { id: "nebula-1", name: "Nebulosa 1", theta: 9.2, r: 0.705, radius: 0.35, color: "201,169,60", alpha: 0.58 },
  { id: "nebula-3", name: "Nebulosa 2", theta: 46.9, r: 0.821, radius: 0.24, color: "62,158,181", alpha: 0.68 },
  { id: "nebula-4", name: "Nebulosa 3", theta: 89.1, r: 0.353, radius: 0.25, color: "40,103,125", alpha: 0.9 },
  { id: "nebula-5", name: "Nebulosa 4", theta: 90.8, r: 0.693, radius: 0.345, color: "30,158,86", alpha: 0.66 },
  { id: "nebula-9", name: "Nebulosa 5", theta: 152, r: 0.76, radius: 0.29, color: "158,50,31", alpha: 0.69 },
  { id: "nebula-10", name: "Nebulosa 6", theta: 151.4, r: 0.528, radius: 0.135, color: "94,64,171", alpha: 0.9 },
  { id: "nebula-12", name: "Nebulosa 7", theta: 196, r: 0.56, radius: 0.235, color: "29,109,166", alpha: 0.9 },
  { id: "nebula-13", name: "Nebulosa 8", theta: 224.5, r: 0.455, radius: 0.335, color: "45,164,204", alpha: 0.55 },
  { id: "nebula-15", name: "Nebulosa 9", theta: 245.3, r: 0.679, radius: 0.27, color: "207,160,71", alpha: 0.49 },
  { id: "nebula-18", name: "Nebulosa 10", theta: 290, r: 0.62, radius: 0.34, color: "90,70,133", alpha: 0.8 },
  { id: "nebula-19", name: "Nebulosa 11", theta: 322.6, r: 0.833, radius: 0.19, color: "168,32,108", alpha: 0.64 },
  { id: "nebula-21", name: "Nebulosa 12", theta: 344, r: 0.54, radius: 0.26, color: "87,29,92", alpha: 0.62 },
];