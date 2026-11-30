// Equipo de la semana: formaciones de 7 (portero + 6), química y puntuación. Funciones puras.
// La semana va de lunes a domingo (hora de Madrid) y se cierra el domingo a las 20:00.

import { atributosCromo, POS_CORTA } from './atributos.js';
import { mejoresCromos, cromoVista } from './album.js';

export const CIERRE_HORA = 20;
export const MEDIA_CANTERANO = 60;

// Posiciones de cada formación con su sitio en el campo (x, y en %; el portero abajo).
export const FORMACIONES = {
  '2-3-1': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 30, y: 68 }, { pos: 'DEF', x: 70, y: 68 },
    { pos: 'MC', x: 18, y: 44 }, { pos: 'MC', x: 50, y: 48 }, { pos: 'MC', x: 82, y: 44 }, { pos: 'DEL', x: 50, y: 18 },
  ],
  '3-2-1': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 20, y: 66 }, { pos: 'DEF', x: 50, y: 70 }, { pos: 'DEF', x: 80, y: 66 },
    { pos: 'MC', x: 32, y: 44 }, { pos: 'MC', x: 68, y: 44 }, { pos: 'DEL', x: 50, y: 18 },
  ],
  '2-2-2': [
    { pos: 'POR', x: 50, y: 88 }, { pos: 'DEF', x: 30, y: 68 }, { pos: 'DEF', x: 70, y: 68 },
    { pos: 'MC', x: 30, y: 45 }, { pos: 'MC', x: 70, y: 45 }, { pos: 'DEL', x: 32, y: 20 }, { pos: 'DEL', x: 68, y: 20 },
  ],
};
export const FORMACION_INICIAL = '2-3-1';

// ── Fechas de la semana (todo en fechas 'YYYY-MM-DD' de Madrid) ──
function partes(ahora) {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(ahora);
  return Object.fromEntries(p.map((x) => [x.type, x.value]));
}
function sumar(iso, dias) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}
function diaSemana(iso) { // 0 = lunes … 6 = domingo
  const [y, m, d] = iso.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
export function lunesDe(iso) { return sumar(iso, -diaSemana(iso)); }

/** Semana en juego ahora: { lunes, domingo, cerrada, segundosParaCierre }. Tras el cierre del domingo sigue siendo la misma semana (cerrada) hasta el lunes. */
export function semanaActual(ahora = new Date()) {
  const p = partes(ahora);
  const hoy = `${p.year}-${p.month}-${p.day}`;
  const lunes = lunesDe(hoy);
  const segundosHoy = Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
  const restantes = (6 - diaSemana(hoy)) * 86400 + CIERRE_HORA * 3600 - segundosHoy;
  return { lunes, domingo: sumar(lunes, 6), cerrada: restantes <= 0, segundosParaCierre: Math.max(0, restantes), hoy };
}
export function semanaAnterior(lunes) { return sumar(lunes, -7); }
export function semanasEntre(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / (7 * 86400000)); }

/** Cromos que valen para el equipo de esa semana (conseguidos de lunes a domingo). */
export function cromosDeSemana(cromos, lunes) {
  const domingo = sumar(lunes, 6);
  return cromos.filter((c) => String(c.fecha).slice(0, 10) >= lunes && String(c.fecha).slice(0, 10) <= domingo);
}

// ── Química ──
function seSolapan(a, b) {
  return a.desde <= (b.hasta ?? b.desde) && b.desde <= (a.hasta ?? a.desde);
}
export function vinculo(fa, fb) {
  let mejor = null;
  for (const ta of fa.trayectoria || []) {
    for (const tb of fb.trayectoria || []) {
      if (ta.club !== tb.club) continue;
      if (seSolapan(ta, tb)) {
        const desde = Math.max(ta.desde, tb.desde);
        const hasta = Math.min(ta.hasta ?? ta.desde, tb.hasta ?? tb.desde);
        return { tipo: 'fuerte', puntos: 4, club: ta.club, desde, hasta };
      }
      if (!mejor) mejor = { tipo: 'debil', puntos: 1, club: ta.club };
    }
  }
  if (fa.seleccion?.pais && fa.seleccion.pais === fb.seleccion?.pais) return { tipo: 'medio', puntos: 2, pais: fa.seleccion.pais };
  return mejor;
}

/**
 * Calcula el equipo: casillas con su cromo (o canterano), vínculos de química y puntuación.
 * alineacion = [futbolistaId | null] en el orden de FORMACIONES[formacion].
 */
export function calcularEquipo(catalogo, cromosSemana, formacion, alineacion = []) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const mejor = mejoresCromos(cromosSemana);
  const usados = new Set();
  const casillas = sitios.map((s, i) => {
    const id = alineacion[i];
    if (id && mejor[id] && !usados.has(id) && catalogo.futbolistas[id]) {
      usados.add(id);
      const vista = cromoVista(catalogo, mejor[id]);
      const fuera = vista.pos !== s.pos;
      return { ...s, indice: i, cromo: vista, fueraDePosicion: fuera, media: fuera ? Math.max(1, vista.atributos.media - 10) : vista.atributos.media };
    }
    return { ...s, indice: i, cromo: null, canterano: true, media: MEDIA_CANTERANO };
  });
  // Todas las parejas con vínculo; luego cada jugador aporta solo su vínculo más fuerte
  // (se eligen de más fuerte a más débil, siempre que uno de los dos aún no tenga vínculo).
  const posibles = [];
  const conCromo = casillas.filter((c) => c.cromo);
  for (let i = 0; i < conCromo.length; i += 1) {
    for (let j = i + 1; j < conCromo.length; j += 1) {
      const v = vinculo(catalogo.futbolistas[conCromo[i].cromo.jugador], catalogo.futbolistas[conCromo[j].cromo.jugador]);
      if (v) posibles.push({ ...v, a: conCromo[i].indice, b: conCromo[j].indice, nombreA: conCromo[i].cromo.nombre, nombreB: conCromo[j].cromo.nombre,
        clubNombre: v.club ? catalogo.clubes[v.club]?.nombre || v.club : null });
    }
  }
  posibles.sort((x, y) => y.puntos - x.puntos);
  const conVinculo = new Set();
  const vinculos = [];
  for (const v of posibles) {
    if (conVinculo.has(v.a) && conVinculo.has(v.b)) continue;
    conVinculo.add(v.a); conVinculo.add(v.b);
    vinculos.push(v);
  }
  const penalizacion = casillas.filter((c) => c.fueraDePosicion).length;
  const quimica = vinculos.reduce((s, v) => s + v.puntos, 0) - penalizacion;
  const media = Math.round(casillas.reduce((s, c) => s + c.media, 0) / casillas.length);
  return { formacion, casillas, vinculos, quimica, media, puntuacion: media + quimica, canteranos: casillas.filter((c) => !c.cromo).length };
}

/** Alineación automática: el mejor cromo disponible para cada sitio, primero en su posición. */
export function alinearAutomatico(catalogo, cromosSemana, formacion) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const mejor = mejoresCromos(cromosSemana);
  const disponibles = Object.values(mejor).map((c) => {
    const f = catalogo.futbolistas[c.jugador];
    return f ? { id: f.id, pos: POS_CORTA[f.posicion], media: atributosCromo(f, c).media } : null;
  }).filter(Boolean).sort((a, b) => b.media - a.media);
  const usados = new Set();
  const alineacion = sitios.map((s) => {
    const x = disponibles.find((d) => !usados.has(d.id) && d.pos === s.pos);
    if (x) usados.add(x.id);
    return x ? x.id : null;
  });
  // Huecos libres: se rellenan con lo que quede aunque juegue fuera de su posición si mejora al canterano.
  alineacion.forEach((v, i) => {
    if (v) return;
    const x = disponibles.find((d) => !usados.has(d.id) && d.media - 10 > MEDIA_CANTERANO);
    if (x) { usados.add(x.id); alineacion[i] = x.id; }
  });
  return alineacion;
}

/** Jugadores de la semana para elegir en un sitio, con la química que aportarían. */
export function candidatos(catalogo, cromosSemana, formacion, alineacion, indice) {
  const sitios = FORMACIONES[formacion] || FORMACIONES[FORMACION_INICIAL];
  const mejor = mejoresCromos(cromosSemana);
  const base = calcularEquipo(catalogo, cromosSemana, formacion, alineacion);
  return Object.values(mejor).map((c) => {
    const prueba = [...alineacion];
    const antes = prueba.indexOf(c.jugador);
    if (antes >= 0) prueba[antes] = prueba[indice];
    prueba[indice] = c.jugador;
    const r = calcularEquipo(catalogo, cromosSemana, formacion, prueba);
    const vista = cromoVista(catalogo, c);
    return { cromo: vista, enSuPosicion: vista.pos === sitios[indice].pos, quimica: r.quimica - base.quimica, alineado: antes >= 0, puntuacion: r.puntuacion };
  }).sort((a, b) => Number(b.enSuPosicion) - Number(a.enSuPosicion) || b.puntuacion - a.puntuacion);
}
