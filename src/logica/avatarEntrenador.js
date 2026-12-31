// Avatar del entrenador (5 dic, a petición del usuario): el jugador se monta su míster con las mismas piezas
// ilustradas que los retratos de los cromos (public/jugadores/, components/Retrato.js): tono de piel, cara,
// peinado y color de pelo, barba y su color (`colorBarba`; los avatares de antes del 31 dic no lo traen: el del pelo), prenda y sus tres colores, y si lleva el escudo del club en el pecho.
// Se guarda en `entrenadores.avatar` (jsonb). Funciones puras: sirven en el servidor, la demo y el editor.

import { CARAS_NUEVAS, COLORES_PELO, TENIDOS } from './avatar.js';
import { COLORES_CLUB } from './manager.js';

export const PIEL_ENTRENADOR = [0, 1, 2, 3, 4, 5];
export const CARAS_ENTRENADOR = ['a', 'b', 'c', 'd', 'e', 'f', ...CARAS_NUEVAS];
// Peinados del retrato (29 piezas: 17 y los 12 «míticos» del 20 dic) más «calvo» (sin pieza de pelo)
export const PEINADOS_ENTRENADOR = ['corto', 'engominado', 'entradas', 'semicalvo', 'calvo', 'rapado', 'tupe', 'flequillo', 'rizado', 'media-melena',
  'melena', 'mullet', 'mono', 'coleta', 'afro', 'rastas', 'trenzas', 'cresta',
  'media-luna', 'afro-xl', 'coletita', 'melena-rizada', 'melena-lisa', 'cresta-alta', 'rizos-80', 'trenzas-pegadas', 'pinchos', 'cortinilla', 'mono-alto', 'rapado-raya'];
export const NOMBRE_PEINADO = {
  corto: 'Corto', engominado: 'Engominado', entradas: 'Con entradas', semicalvo: 'Semicalvo', calvo: 'Calvo', rapado: 'Rapado', tupe: 'Tupé',
  flequillo: 'Flequillo', rizado: 'Rizado', 'media-melena': 'Media melena', melena: 'Melena', mullet: 'Mullet', mono: 'Moño', coleta: 'Coleta',
  afro: 'Afro', rastas: 'Rastas', trenzas: 'Trenzas', cresta: 'Cresta',
  'media-luna': 'Media luna', 'afro-xl': 'Afro gigante', 'coletita': 'Coletita', 'melena-rizada': 'Melena rizada', 'melena-lisa': 'Melena lisa', 'cresta-alta': 'Cresta alta', 'rizos-80': 'Rizos ochenteros', 'trenzas-pegadas': 'Trenzas pegadas', 'pinchos': 'Pinchos', 'cortinilla': 'Cortinilla', 'mono-alto': 'Moño alto', 'rapado-raya': 'Rapado con raya',
};
// Valen para el pelo y para la barba; en el editor, primero los naturales (de oscuro a claro) y luego los teñidos
export const COLORES_PELO_ENTRENADOR = ['negro', 'castano-oscuro', 'castano', 'castano-claro', 'pelirrojo', 'rubio', 'gris', 'canoso', 'blanco', ...TENIDOS];
export const NOMBRE_COLOR_PELO = { negro: 'Negro', 'castano-oscuro': 'Castaño oscuro', castano: 'Castaño', rubio: 'Rubio', pelirrojo: 'Pelirrojo', canoso: 'Canoso',
  platino: 'Rubio platino', ceniza: 'Rubio ceniza', caoba: 'Caoba', azul: 'Teñido azul', rosa: 'Teñido rosa',
  'castano-claro': 'Castaño claro', gris: 'Gris oscuro', blanco: 'Blanco', rojo: 'Teñido rojo', naranja: 'Teñido naranja', verde: 'Teñido verde', turquesa: 'Teñido turquesa', morado: 'Teñido morado' };
export const BARBAS_ENTRENADOR = ['ninguna', 'sombra', 'perilla', 'corta', 'poblada', 'larga', 'frondosa', 'bigote'];
export const NOMBRE_BARBA = { ninguna: 'Afeitado', sombra: 'Sombra', perilla: 'Perilla', corta: 'Barba corta', poblada: 'Barba poblada', larga: 'Barba larga', frondosa: 'Barba frondosa', bigote: 'Bigote' };
// Accesorios (20 dic, ilustraciones del usuario, tools/preparar_accesorios.py): como mucho uno de cada grupo.
// Lo de la cabeza que es de tela (cinta, diadema, gorras, gorro, boina, sombrero, bandana) lleva los colores del club; lo demás, los suyos.
export const ACCESORIOS = {
  gafas: ['gafas-pasta', 'gafas-finas', 'gafas-sol', 'gafas-redondas', 'gafas-deporte'],
  cabeza: ['cinta', 'diadema', 'venda', 'gorra', 'gorra-atras', 'gorro', 'boina', 'sombrero', 'bandana'],
  oreja: ['pendiente', 'aro'],
  cara: ['tirita', 'piercing', 'cicatriz', 'pecas'],
  cuello: ['cadena', 'tatuaje'],
  complemento: ['pinganillo', 'lapiz'],
};
export const NOMBRE_GRUPO_ACCESORIO = { gafas: 'Gafas', cabeza: 'En la cabeza', oreja: 'Orejas', cara: 'En la cara', cuello: 'Cuello', complemento: 'Del banquillo' };
export const NOMBRE_ACCESORIO = { cinta: 'Cinta', diadema: 'Diadema', venda: 'Venda', gorra: 'Gorra', 'gorra-atras': 'Gorra del revés', gorro: 'Gorro de lana',
  boina: 'Boina', sombrero: 'Sombrero', bandana: 'Bandana', 'gafas-pasta': 'Gafas de pasta', 'gafas-finas': 'Gafas doradas', 'gafas-sol': 'Gafas de sol',
  'gafas-redondas': 'Gafas redondas', 'gafas-deporte': 'Gafas deportivas', pendiente: 'Pendientes', aro: 'Aros', tirita: 'Tiritas', piercing: 'Piercing',
  cicatriz: 'Cicatriz', pecas: 'Pecas', cadena: 'Cadena de oro', tatuaje: 'Tatuaje', pinganillo: 'Pinganillo', lapiz: 'Lápiz en la oreja' };
export const GRUPO_ACCESORIO = Object.fromEntries(Object.entries(ACCESORIOS).flatMap(([g, l]) => l.map((x) => [x, g])));
/** Lista de accesorios válida: ids conocidos, sin repetir grupo (gana el último). */
export function accesoriosLimpios(lista) {
  const porGrupo = {};
  for (const x of Array.isArray(lista) ? lista : []) if (GRUPO_ACCESORIO[x]) porGrupo[GRUPO_ACCESORIO[x]] = x;
  return Object.keys(ACCESORIOS).map((g) => porGrupo[g]).filter(Boolean);
}
/** Pone o quita un accesorio (si ya lo lleva, se lo quita; si no, sustituye al de su grupo). */
export function alternarAccesorio(lista, x) {
  const l = accesoriosLimpios(lista);
  if (l.includes(x)) return l.filter((y) => y !== x);
  return accesoriosLimpios([...l.filter((y) => GRUPO_ACCESORIO[y] !== GRUPO_ACCESORIO[x]), x]);
}
// Prendas: traje y abrigo (dibujados para el míster con tools/prendas_mister.py) y modelos de camiseta del retrato con
// nombre de banquillo. Zonas de color: traje = chaqueta, camisa, corbata; abrigo = abrigo, bufanda, rayas de la bufanda.
export const ROPA_ENTRENADOR = ['traje', 'abrigo', 'retro', 'mangas', 'portero', 'lisa', 'v-pecho', 'franja-pecho'];
export const NOMBRE_ROPA = { traje: 'Traje', abrigo: 'Abrigo y bufanda', retro: 'Polo', mangas: 'Chándal', portero: 'Sudadera', lisa: 'Camiseta', 'v-pecho': 'Cuello en V', 'franja-pecho': 'Camiseta de franja' };
// Qué es cada uno de los tres colores según la prenda
export const ZONAS_ROPA = {
  traje: ['Chaqueta', 'Camisa', 'Corbata'], abrigo: ['Abrigo', 'Bufanda', 'Rayas de la bufanda'],
  defecto: ['Color principal', 'Color secundario', 'Detalles (cuello y ribetes)'],
};
/** Iniciales del míster por defecto: la primera letra de cada palabra del nombre (como mucho 3). */
export const inicialesDe = (nombre) => String(nombre || '').trim().split(/\s+/).filter(Boolean).map((p) => p[0]).join('').toUpperCase().slice(0, 3);
const inicialesLimpias = (t) => String(t ?? '').toUpperCase().replace(/[^A-ZÑÁÉÍÓÚÜÇ]/g, '').slice(0, 3);
// Colores de la ropa: los del club y algunos de vestir
export const COLORES_ROPA = [...COLORES_CLUB, '#2b2f36', '#1b2a4a', '#8a8f98', '#c8b48a', '#0e6b6b'];

const hash = (t) => { let x = 2166136261; for (const ch of String(t)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const color = (c) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : null);

/** Avatar de partida para quien aún no lo ha hecho: fijo por su nombre y con los colores del club. */
export function avatarPorDefecto(semilla = '', colores = null) {
  const n = hash(semilla || 'mister');
  const [c1, c2] = colores?.length ? colores : ['#1b2a4a', '#ffffff'];
  return {
    piel: n % 4, cara: CARAS_ENTRENADOR[(n >> 3) % 6], pelo: ['corto', 'engominado', 'entradas', 'semicalvo', 'tupe'][(n >> 6) % 5],
    colorPelo: ['negro', 'castano-oscuro', 'castano', 'canoso'][(n >> 9) % 4], barba: ['ninguna', 'sombra', 'corta', 'perilla'][(n >> 12) % 4],
    ropa: 'traje', colores: ['#1b2a4a', '#ffffff', c1], escudo: true, iniciales: null,
  };
}

/** Avatar al azar (botón «Sorpréndeme» del editor). */
export function avatarAlAzar(azar = Math.random, colores = null) {
  const de = (lista) => lista[Math.floor(azar() * lista.length)];
  const natural = de(COLORES_PELO_ENTRENADOR.filter((c) => !TENIDOS.includes(c)));
  const c1 = de(COLORES_ROPA); let c2 = de(COLORES_ROPA);
  if (c2 === c1) c2 = c1 === '#ffffff' ? '#111111' : '#ffffff';
  return {
    piel: de(PIEL_ENTRENADOR), cara: de(CARAS_ENTRENADOR), pelo: de(PEINADOS_ENTRENADOR), colorPelo: azar() < 0.1 ? de(TENIDOS) : natural,
    barba: de(BARBAS_ENTRENADOR), colorBarba: natural, // si el pelo sale teñido, la barba se queda natural
    ropa: de(ROPA_ENTRENADOR), colores: colores?.length ? [colores[0], colores[1], colores[1]] : [c1, c2, c2], escudo: true, iniciales: null,
    accesorios: accesoriosLimpios([azar() < 0.15 && de(ACCESORIOS.cabeza), azar() < 0.25 && de(ACCESORIOS.gafas), azar() < 0.12 && de(ACCESORIOS.oreja),
      azar() < 0.1 && de(ACCESORIOS.cara), azar() < 0.06 && de(ACCESORIOS.cuello)]),
  };
}

/** Deja solo valores válidos (o null si no hay avatar). */
export function avatarEntrenadorLimpio(a) {
  if (!a || typeof a !== 'object') return null;
  const de = (lista, v, defecto) => (lista.includes(v) ? v : defecto);
  const cs = Array.isArray(a.colores) ? a.colores.map(color) : [];
  return {
    piel: de(PIEL_ENTRENADOR, Number(a.piel), 1),
    cara: de(CARAS_ENTRENADOR, a.cara, 'a'),
    pelo: de(PEINADOS_ENTRENADOR, a.pelo, 'corto'),
    colorPelo: de(COLORES_PELO_ENTRENADOR, a.colorPelo, 'castano-oscuro'),
    barba: de(BARBAS_ENTRENADOR, a.barba, 'ninguna'),
    colorBarba: de(COLORES_PELO_ENTRENADOR, a.colorBarba, de(COLORES_PELO_ENTRENADOR, a.colorPelo, 'castano-oscuro')),
    ropa: de(ROPA_ENTRENADOR, a.ropa, 'retro'),
    colores: [cs[0] || '#1b2a4a', cs[1] || '#ffffff', cs[2] || cs[1] || '#ffffff'],
    escudo: a.escudo !== false,
    // null = las del nombre del míster; '' = sin iniciales
    iniciales: a.iniciales == null ? null : inicialesLimpias(a.iniciales),
    accesorios: accesoriosLimpios(a.accesorios),
  };
}

/** Lo que pinta components/Retrato.js: { cara, piel, pelo, colorPelo (hex), barba, colorBarba (hex), camiseta, colores, accesorios }. El escudo
 * y las iniciales del pecho los pone encima RetratoMister (components/AvatarEntrenador.js). club = { colores, url } del escudo
 * del club, para la cinta y la gorra (sin club, los colores de la ropa). */
export function retratoEntrenador(a, club = null) {
  const x = avatarEntrenadorLimpio(a);
  if (!x) return null;
  const cc = Array.isArray(club?.colores) ? club.colores.map(color).filter(Boolean) : [];
  return {
    cara: x.cara, piel: x.piel, pelo: x.pelo === 'calvo' ? null : x.pelo, colorPelo: COLORES_PELO[x.colorPelo][0],
    barba: x.barba === 'ninguna' ? null : x.barba, colorBarba: COLORES_PELO[x.colorBarba][0], camiseta: x.ropa, colores: x.colores, escudo: null,
    accesorios: x.accesorios, coloresAccesorio: cc.length ? [cc[0], cc[1] || '#ffffff', '#ffffff'] : [x.colores[0], x.colores[1], '#ffffff'],
    escudoGorra: club?.url || null,
  };
}
