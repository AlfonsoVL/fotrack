// Ficha pública de un equipo de la liga (6 dic, a petición del usuario: «al hacer click en un equipo, un pop up con
// la información pública: racha, resultados, última alineación…, nada secreto»). Todo sale de lo que la liga ya
// enseña en la pestaña Jornadas (partidos jugados y terminados de esta temporada): nada de la semana en curso (ni
// alineación, ni táctica, ni plan B, ni marcaje, ni entrenamiento, ni quiniela, ni habilidades del míster). El césped
// solo el de partidos ya jugados en casa (el de esta semana no se ve hasta el partido).
import { domingoDe } from '../logica/equipo.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { abrirHoja } from './Hoja.js';
import { Escudo } from './Escudo.js';
import { EscudoEquipo } from './EscudoEquipo.js';
import { RetratoMister } from './AvatarEntrenador.js';
import { Alineacion, abrirPartido } from './Partido.js';
import { tactica as tacticaDe } from '../logica/manager.js';
import { estadioDe } from '../logica/condiciones.js';
import { AFORO } from '../logica/previa.js';

/** Partidos de un equipo (por su clave) en las jornadas jugadas, del más antiguo al más reciente. */
export function partidosDeEquipo(jornadas, clave) {
  const out = [];
  for (const j of jornadas || []) {
    if (j.descansaClave === clave) { out.push({ jornada: j, descansa: true }); continue; }
    for (const p of j.partidos || []) {
      const lado = p.claves?.local === clave ? 'local' : p.claves?.visitante === clave ? 'visitante' : null;
      if (!lado) continue;
      const otro = lado === 'local' ? 'visitante' : 'local';
      const mios = lado === 'local' ? p.golesLocal : p.golesVisitante; const suyos = lado === 'local' ? p.golesVisitante : p.golesLocal;
      out.push({ jornada: j, p, lado, otro, rival: p.equipos[otro], mios, suyos, res: mios > suyos ? 'G' : mios === suyos ? 'E' : 'P' });
    }
  }
  return out.sort((a, b) => (a.jornada.numero || 0) - (b.jornada.numero || 0));
}

/** «corto y regado», «alto», «normal»… (lo normal solo se dice si todo es normal). */
export function textoCesped(c) {
  const partes = [c?.altura && c.altura !== 'normal' ? c.altura : null, c?.riego && c.riego !== 'normal' ? c.riego : null].filter(Boolean);
  return partes.length ? partes.join(' y ') : 'normal';
}

function racha(jugados) {
  if (!jugados.length) return null;
  const ult = jugados[jugados.length - 1].res;
  let n = 0;
  for (let i = jugados.length - 1; i >= 0 && jugados[i].res === ult; i -= 1) n += 1;
  let sinPerder = 0;
  for (let i = jugados.length - 1; i >= 0 && jugados[i].res !== 'P'; i -= 1) sinPerder += 1;
  if (ult === 'G') return n > 1 ? `${n} victorias seguidas` : sinPerder > 1 ? `${sinPerder} partidos sin perder` : 'Viene de ganar';
  if (ult === 'E') return sinPerder > 1 ? `${sinPerder} partidos sin perder` : 'Viene de empatar';
  return n > 1 ? `${n} derrotas seguidas` : 'Viene de perder';
}

export function abrirEquipoLiga(fila, d) {
  const lista = partidosDeEquipo(d.jornadas, fila.clave);
  const jugados = lista.filter((x) => !x.descansa);
  const ultimo = jugados[jugados.length - 1] || null;
  // Goleadores, tarjetas, MVP y tácticas de la temporada
  const goleadores = {}; const asistentes = {}; let amarillas = 0; let rojas = 0; let mvps = 0; const tacticas = {}; let porteriasCero = 0;
  for (const x of jugados) {
    for (const g of x.p.goles || []) if (g.equipo === x.lado) {
      if (g.autor) goleadores[g.autor] = (goleadores[g.autor] || 0) + 1;
      if (g.asistencia) asistentes[g.asistencia] = (asistentes[g.asistencia] || 0) + 1; // desde el 30 dic
    }
    for (const hh of x.p.hechos || []) if (hh.equipo === x.lado) { if (hh.tipo === 'amarilla') amarillas += 1; if (hh.tipo === 'roja') rojas += 1; }
    if (x.p.mvp && (x.p.mvp.equipo ? x.p.mvp.equipo === x.lado : false)) mvps += 1;
    const t = x.p.equipos[x.lado]?.tactica; if (t) tacticas[t] = (tacticas[t] || 0) + 1;
    if (!x.suyos) porteriasCero += 1;
  }
  const top = Object.entries(goleadores).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topPases = Object.entries(asistentes).sort((a, b) => b[1] - a[1]).slice(0, 3);
  // Estadio: nombre y medidas (con su aforo); para ligas sin el dato, el nombre del último partido en casa
  const est = fila.estadio || null;
  const estadio = est?.nombre || jugados.find((x) => x.lado === 'local' && x.p.condiciones?.nombre)?.p.condiciones.nombre;
  // Césped que ha preparado en casa (6 dic): se ve en la ficha de cada partido ya jugado; aquí, % por combinación
  const enCasa = jugados.filter((x) => x.lado === 'local' && x.p.condiciones?.cesped);
  const cespedes = {};
  for (const x of enCasa) { const k = textoCesped(x.p.condiciones.cesped); cespedes[k] = (cespedes[k] || 0) + 1; }
  const lineaCesped = Object.entries(cespedes).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${Math.round((100 * n) / enCasa.length)} %`).join(' · ');
  const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const escudo = (tamano) => (fila.escudo ? Escudo(fila.escudo, { tamano, etiqueta: `Escudo de ${fila.equipo}` }) : EscudoEquipo(fila.equipo, { tamano }));
  const mister = fila.mister ? (/^m[ií]ster\b/i.test(fila.mister) ? fila.mister : `Míster ${fila.mister}`) : null;
  const dato = (valor, texto) => h('span', { class: 'ficha-equipo__dato' }, h('strong', {}, String(valor)), h('small', {}, texto));

  abrirHoja({
    titulo: fila.soyYo ? `${fila.equipo} (tú)` : fila.equipo,
    clase: 'hoja--ficha-equipo',
    contenido: ({ cerrar }) => h('div', { class: 'ficha-equipo' },
      h('header', { class: 'ficha-equipo__cabecera' },
        escudo('lg'),
        h('div', { class: 'ficha-equipo__quien' },
          h('strong', {}, `${fila.posicion}.º · ${fila.pts} ${fila.pts === 1 ? 'punto' : 'puntos'}`),
          mister ? h('span', { class: 'ficha-equipo__mister' }, fila.misterAvatar ? RetratoMister(fila.misterAvatar.avatar, { escudo: fila.escudo, nombre: fila.mister, tamano: 'md' }) : null, mister) : null,
          estadio ? h('small', { class: 'ficha-equipo__estadio' }, icon('landmark', { size: 14 }), h('span', {}, h('b', {}, estadio),
            est?.medidas ? ` · campo ${estadioDe(est.medidas).nombre.toLowerCase()} · ${miles(AFORO[est.medidas] || AFORO.normal)} de aforo` : '')) : null,
          h('small', { class: 'ficha-equipo__estadio' }, icon('sprout', { size: 14 }), h('span', {}, enCasa.length
            ? [h('b', {}, 'Césped: '), lineaCesped, ` (${enCasa.length} ${enCasa.length === 1 ? 'partido' : 'partidos'} en casa)`]
            : 'Césped: aún no ha jugado en casa')),
          fila.entroTarde ? h('small', {}, 'Entró con la temporada empezada') : null)),
      h('div', { class: 'ficha-equipo__datos' },
        dato(fila.pj, 'jugados'), dato(`${fila.g}-${fila.e}-${fila.p}`, 'G-E-P'), dato(`${fila.gf}:${fila.gc}`, 'goles'), dato(porteriasCero, 'a cero')),
      // Forma: últimos 5
      h('section', { class: 'ficha-equipo__seccion' },
        h('h3', {}, icon('flame', { size: 16 }), 'Forma'),
        jugados.length ? h('div', { class: 'ficha-equipo__forma' },
          h('span', { class: 'ficha-equipo__chips', 'aria-label': 'Últimos resultados, del más antiguo al más reciente' },
            jugados.slice(-5).map((x) => h('b', { class: `res res--${x.res}`, title: `${x.rival.nombre} ${x.mios}-${x.suyos}` }, x.res === 'G' ? 'V' : x.res === 'E' ? 'E' : 'D'))),
          h('span', {}, racha(jugados))) : h('p', { class: 'texto-suave' }, 'Aún no ha jugado ningún partido esta temporada.')),
      // Resultados
      lista.length ? h('section', { class: 'ficha-equipo__seccion' },
        h('h3', {}, icon('list-ordered', { size: 16 }), 'Resultados'),
        h('ul', { class: 'ficha-equipo__resultados' }, [...lista].reverse().map((x) => (x.descansa
          ? h('li', { class: 'is-descanso' }, h('span', { class: 'ficha-equipo__j' }, `J${x.jornada.numero}`), h('span', {}, 'Descansó'))
          : h('li', {}, h('button', { type: 'button', onclick: () => { cerrar(); abrirPartido(x.p, { jornada: x.jornada.numero, fecha: domingoDe(x.jornada.semana) }); } },
            h('span', { class: 'ficha-equipo__j' }, `J${x.jornada.numero}`),
            h('span', { class: 'ficha-equipo__rival' }, x.lado === 'local' ? 'vs ' : 'en ', x.rival.escudo ? Escudo(x.rival.escudo, { tamano: 'xs', etiqueta: '' }) : null, x.rival.nombre),
            h('span', { class: `res res--${x.res}` }, `${x.mios}-${x.suyos}`), icon('chevron-right', { size: 16 }))))))) : null,
      // Goleadores, tarjetas, tácticas
      jugados.length ? h('section', { class: 'ficha-equipo__seccion' },
        h('h3', {}, icon('goal', { size: 16 }), 'Temporada'),
        top.length ? h('ul', { class: 'ficha-equipo__goleadores' }, top.map(([n, g]) => h('li', {}, h('span', {}, n), h('b', {}, `${g} ${g === 1 ? 'gol' : 'goles'}`)))) : h('p', { class: 'texto-suave' }, 'Aún sin goles.'),
        topPases.length ? h('ul', { class: 'ficha-equipo__goleadores' }, topPases.map(([n, g]) => h('li', {}, h('span', {}, n), h('b', {}, `${g} ${g === 1 ? 'asistencia' : 'asistencias'}`)))) : null,
        h('p', { class: 'ficha-equipo__linea' }, h('span', { class: 'tarjeta tarjeta--amarilla' }), ` ${amarillas}  `, h('span', { class: 'tarjeta tarjeta--roja' }), ` ${rojas}`, mvps ? ` · MVP del partido: ${mvps}` : ''),
        Object.keys(tacticas).length ? h('p', { class: 'ficha-equipo__linea' }, icon('clipboard-list', { size: 14 }),
          ` Tácticas: ${Object.entries(tacticas).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${tacticaDe(t).nombre.toLowerCase()}${n > 1 ? ` ×${n}` : ''}`).join(', ')}`) : null) : null,
      // Última alineación (la del último partido jugado: pública en la ficha de ese partido)
      ultimo ? h('section', { class: 'ficha-equipo__seccion' },
        h('h3', {}, icon('shirt', { size: 16 }), `Última alineación · J${ultimo.jornada.numero}`),
        Alineacion(ultimo.p, ultimo.lado)) : null,
      h('p', { class: 'texto-suave ficha-equipo__nota' }, 'Solo lo que ya se ha jugado: su alineación y su táctica de esta semana no se ven hasta el partido.')),
  });
}
