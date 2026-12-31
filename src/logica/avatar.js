// Avatar de cada futbolista a partir de las piezas SVG de public/avatares/sprite.svg.
// Por defecto se elige todo de forma fija con el id del futbolista (siempre sale igual); se puede
// ajustar a mano con `futbolista.avatar` ({ piel, pelo, colorPelo, barba, cabeza, … }).
// La camiseta es la del club (patrón y colores); los porteros llevan guantes.

export const PIELES = [
  ['#f2d2b8', '#b98e75'], ['#e7b995', '#ad795e'], ['#c68a5a', '#895638'],
  ['#a96d45', '#74452f'], ['#75452f', '#4c2b21'], ['#4d3028', '#2e1d1a'],
];
export const COLORES_PELO = {
  negro: ['#17191e', '#555b65'], 'castano-oscuro': ['#34251f', '#75523f'], castano: ['#70452e', '#b17b50'],
  rubio: ['#c49a43', '#f0d47a'], pelirrojo: ['#9b4e2d', '#d98552'], canoso: ['#9da4aa', '#e0e4e7'],
  // Teñidos (20 dic): solo se eligen a mano (editor del míster y del futbolista, o futbolistas.avatar)
  platino: ['#d9cfae', '#fbf6e4'], ceniza: ['#a99a78', '#ddd2b4'], caoba: ['#6e2a24', '#b4574a'],
  azul: ['#28509e', '#7aa2e8'], rosa: ['#c2557f', '#f29cbd'],
  // Más colores (31 dic): también solo a mano
  'castano-claro': ['#94683f', '#cda071'], gris: ['#5d636b', '#9aa1a9'], blanco: ['#e6e8ea', '#ffffff'],
  rojo: ['#b8232b', '#f0747a'], naranja: ['#d9701c', '#ffb06a'], verde: ['#2f8a4a', '#83d79b'], turquesa: ['#1f9aa3', '#7fe0e6'], morado: ['#6d3fa3', '#b892e6'],
};
export const TENIDOS = ['platino', 'ceniza', 'caoba', 'azul', 'rosa', 'rojo', 'naranja', 'verde', 'turquesa', 'morado'];
export const PEINADOS = ['rapado', 'corto', 'tupe', 'rizado', 'afro', 'largo-coleta', 'melena', 'cresta', 'calvo', 'trenzas',
  'entradas', 'semicalvo', 'engominado', 'media-melena', 'mullet', 'rastas', 'mono', 'flequillo',
  // Peinados míticos (20 dic): solo a mano en futbolistas.avatar, nunca por defecto
  'media-luna', 'afro-xl', 'coletita', 'melena-rizada', 'melena-lisa', 'cresta-alta', 'rizos-80', 'trenzas-pegadas', 'pinchos', 'cortinilla', 'mono-alto', 'rapado-raya'];
// Peinados que solo tiene el retrato ilustrado: en el avatar SVG (reserva) se usa el más parecido
const PELO_SVG = { entradas: 'corto', semicalvo: 'calvo', engominado: 'corto', 'media-melena': 'melena', mullet: 'melena', rastas: 'trenzas', mono: 'largo-coleta', flequillo: 'corto',
  'media-luna': 'rapado', 'afro-xl': 'afro', 'coletita': 'corto', 'melena-rizada': 'melena', 'melena-lisa': 'melena', 'cresta-alta': 'cresta', 'rizos-80': 'rizado', 'trenzas-pegadas': 'trenzas', 'pinchos': 'tupe', 'cortinilla': 'corto', 'mono-alto': 'largo-coleta', 'rapado-raya': 'rapado' };
export const BARBAS = ['ninguna', 'sombra', 'perilla', 'corta', 'poblada', 'bigote', 'larga', 'frondosa'];
const PATRON_CAMISETA = { liso: 'lisa', rayas: 'rayas', mitad: 'mitad', banda: 'banda', franja: 'franja', cuadros: 'cuadros' };
// Retrato ilustrado (components/Retrato.js): modelo de camiseta según el patrón del club y peinados sin pieza propia
const CAMISETA_RETRATO = { liso: 'lisa', rayas: 'rayas-anchas', mitad: 'mitades', banda: 'banda', franja: 'franja-pecho', cuadros: 'lisa' };
const PELO_RETRATO = { 'largo-coleta': 'coleta', calvo: null };
const CARAS = ['a', 'b', 'c', 'd', 'e', 'f'];
// Rostros añadidos el 24 dic: a mano en futbolistas.avatar, nunca por defecto
export const CARAS_NUEVAS = ['g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', // sacadas de las seis
  'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10']; // dibujadas (tools/rostros_dibujados.py)
// Las leyendas de antes de los años 70 llevan la camiseta lisa de su club en versión retro (cuello de polo)
const retro = (camiseta, nacimiento) => (camiseta === 'lisa' && Number(nacimiento) && Number(nacimiento) < 1955 ? 'retro' : camiseta);
// Porteros: sudadera de portero con colores de portero (no los del club), fijos para cada futbolista
const COLORES_PORTERO = [
  ['#1a1a1a', '#3a3a3a', '#ffd400'], ['#ffd400', '#1d2a6b', '#1d2a6b'], ['#2e8b57', '#0b3d22', '#ffffff'],
  ['#ff6a00', '#111111', '#111111'], ['#5b6670', '#2b3138', '#c8d0d8'], ['#6a2c91', '#2a1340', '#ffffff'], ['#00a3e0', '#00507a', '#ffffff'],
];
const CUELLOS = ['redondo', 'pico', 'polo'];

function hash(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i += 1) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const elegir = (lista, semilla, sal) => lista[hash(`${semilla}|${sal}`) % lista.length];

/** Colores de pelo más habituales para un avatar por defecto (se puede fijar a mano). */
const PELO_POR_DEFECTO = ['negro', 'negro', 'castano-oscuro', 'castano-oscuro', 'castano', 'rubio'];
const PEINADO_POR_DEFECTO = ['rapado', 'corto', 'corto', 'tupe', 'rizado', 'melena', 'cresta', 'calvo', 'entradas', 'flequillo', 'media-melena', 'mono'];
const BARBA_POR_DEFECTO = ['ninguna', 'ninguna', 'sombra', 'sombra', 'perilla', 'corta', 'poblada', 'bigote'];

const ACCESORIOS_RETRATO = ['cinta', 'diadema', 'venda', 'gorra', 'gorra-atras', 'gorro', 'boina', 'sombrero', 'bandana', 'gafas-pasta', 'gafas-finas',
  'gafas-sol', 'gafas-redondas', 'gafas-deporte', 'pendiente', 'aro', 'tirita', 'piercing', 'cicatriz', 'pecas', 'cadena', 'tatuaje', 'pinganillo', 'lapiz'];

/**
 * futbolista = { id, posicion, avatar? }; club = { colores: [c1, c2], patron }
 * Devuelve las piezas y las variables CSS para pintar el avatar.
 */
export function avatarDe(futbolista, club) {
  const s = futbolista.id || futbolista.nombre || '?';
  const a = futbolista.avatar || {};
  const piel = PIELES[Number.isInteger(a.piel) ? Math.max(0, Math.min(5, a.piel)) : hash(`${s}|piel`) % 4];
  const colorPelo = COLORES_PELO[a.colorPelo] || COLORES_PELO[elegir(PELO_POR_DEFECTO, s, 'pelo')];
  const peinado = PEINADOS.includes(a.pelo) ? a.pelo : elegir(PEINADO_POR_DEFECTO, s, 'peinado');
  const barba = BARBAS.includes(a.barba) ? a.barba : elegir(BARBA_POR_DEFECTO, s, 'barba');
  const [c1, c2] = club?.colores || ['#1d4fb8', '#ffffff'];
  const piezas = [
    'av-cuerpo-base',
    `av-camiseta-${PATRON_CAMISETA[club?.patron] || 'lisa'}`,
    `av-cuello-${CUELLOS.includes(a.cuello) ? a.cuello : elegir(CUELLOS, s, 'cuello')}`,
    `av-cabeza-${[1, 2, 3].includes(a.cabeza) ? a.cabeza : 1 + (hash(`${s}|cabeza`) % 3)}`,
    `av-cejas-${1 + (hash(`${s}|cejas`) % 3)}`,
    `av-ojos-${1 + (hash(`${s}|ojos`) % 3)}`,
    `av-nariz-${1 + (hash(`${s}|nariz`) % 3)}`,
    `av-boca-${1 + (hash(`${s}|boca`) % 3)}`,
    `av-barba-${barba}`,
    `av-pelo-${PELO_SVG[peinado] || peinado}`,
  ];
  // Retrato ilustrado: misma piel, peinado, color y barba; una de las 6 caras (o la que se le ponga a mano); camiseta del club con su escudo
  // (los porteros, sudadera de portero)
  const portero = futbolista.posicion === 'Portero' && !a.camiseta;
  const retrato = {
    cara: CARAS.includes(a.cara) || CARAS_NUEVAS.includes(a.cara) ? a.cara : CARAS[hash(`${s}|cara`) % CARAS.length],
    piel: PIELES.indexOf(piel),
    pelo: peinado in PELO_RETRATO ? PELO_RETRATO[peinado] : peinado,
    colorPelo: colorPelo[0],
    barba: barba === 'ninguna' ? null : barba,
    camiseta: portero ? 'portero' : retro(a.camiseta || club?.camiseta || CAMISETA_RETRATO[club?.patron] || 'lisa', futbolista.nacimiento),
    colores: portero ? elegir(COLORES_PORTERO, s, 'portero') : [c1, c2, club?.colores?.[2] || c2],
    escudo: club?.url || null,
    // Accesorios del retrato (20 dic): a mano en futbolistas.avatar.accesorios (y la cinta de siempre, `cinta: true`)
    accesorios: [...new Set([...(Array.isArray(a.accesorios) ? a.accesorios : []), ...(a.cinta ? ['cinta'] : [])])].filter((x) => ACCESORIOS_RETRATO.includes(x)),
  };
  if (a.cinta) piezas.push('av-cinta-pelo');
  if (futbolista.posicion === 'Portero') piezas.push('av-guantes-portero');
  return {
    piezas,
    retrato,
    variables: {
      '--piel': piel[0], '--piel-sombra': piel[1], '--pelo': colorPelo[0], '--pelo-brillo': colorPelo[1], '--barba': colorPelo[0],
      '--ojos': '#202832', '--camiseta-1': c1, '--camiseta-2': c2, '--camiseta-detalle': c2,
    },
  };
}

/** Retrato de `avatarDe(f, null)` con la camiseta y el escudo del equipo con el que juega; el portero conserva la suya. */
export function vestirRetrato(retrato, escudo) {
  if (retrato.camiseta === 'portero') return { ...retrato, escudo: escudo?.url || null };
  const [c1, c2] = escudo?.colores || ['#1d4fb8', '#ffffff'];
  return { ...retrato, camiseta: CAMISETA_RETRATO[escudo?.patron] || 'lisa', colores: [c1, c2, c2], escudo: escudo?.url || null };
}

/** Avatar del canterano: genérico, camiseta gris. */
export const AVATAR_CANTERANO = avatarDe({ id: 'canterano', avatar: { piel: 2, colorPelo: 'castano-oscuro', pelo: 'corto', barba: 'ninguna' } },
  { colores: ['#5a6b7d', '#8b9bab'], patron: 'liso' });

/** Club con más años en la trayectoria (sin cesiones): su camiseta es la del avatar de la ficha final. */
export function clubPrincipal(futbolista) {
  const anos = {};
  for (const t of futbolista.trayectoria || []) {
    if (t.cedido) continue;
    anos[t.club] = (anos[t.club] || 0) + Math.max(1, (t.hasta ?? t.desde) - t.desde);
  }
  return Object.entries(anos).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
