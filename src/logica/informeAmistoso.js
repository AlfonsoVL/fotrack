// Informe del segundo entrenador tras el amistoso del viernes (26 dic 2026, a petición del usuario): qué funcionó y qué no.
// Las conclusiones salen todas de aquí, de los datos del partido; la IA (api/_cronica.js) solo las redacta, y sin ella se
// ven estas mismas frases. Es privado: cada míster ve el suyo.
import { TACTICAS, tactica, ventajaTactica } from './manager.js';
import { PARTIDO_PREPARADO } from './liga.js';
import { notasCompletas } from './notas.js';
import { ROLES } from './equipo.js';

const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const REMATES = ['parada', 'palo', 'fuera', 'tiro_bloqueado'];

/** [{ tono: 'bien' | 'mal' | 'nota', texto }] de `lado` en el amistoso `p`. */
export function puntosInforme(p, lado) {
  const otro = lado === 'local' ? 'visitante' : 'local';
  const yo = p.equipos[lado]; const el = p.equipos[otro];
  const k = lado === 'local' ? 0 : 1;
  const mia = tactica(yo.tactica); const suya = tactica(el.tactica);
  const goles = (l, desde = 0, hasta = 999) => (p.goles || []).filter((g) => g.equipo === l && g.minuto >= desde && g.minuto <= hasta).length;
  const hechos = p.hechos || []; const mios = hechos.filter((h) => h.equipo === lado);
  const out = [];
  const di = (tono, texto) => out.push({ tono, texto });

  // La pizarra y el encaje
  const v = ventajaTactica(mia.id, suya.id); const encaje = p.encaje?.[lado];
  const mejor = TACTICAS.find((t) => t.gana === suya.id);
  if (v > 0 && encaje >= 40) di('bien', `${mia.nombre} le gana la pizarra a ${suya.nombre}, y tu equipo la domina (encaje del ${encaje} %).`);
  else if (v > 0) di('mal', `${mia.nombre} le gana la pizarra a ${suya.nombre}, pero tu equipo no está hecho para ella (encaje del ${encaje} %).`);
  else if (v < 0) di('mal', `${mia.nombre} pierde la pizarra contra ${suya.nombre}.${mejor ? ` A esa táctica le gana ${mejor.nombre}.` : ''}`);
  else if (mia.id === suya.id) di('nota', `Jugasteis los dos con ${mia.nombre}: nadie gana la pizarra. Tu encaje fue del ${encaje} %.${mejor ? ` Contra ella, la mejor es ${mejor.nombre}.` : ''}`);
  else di('nota', `${mia.nombre} y ${suya.nombre} no se ganan la pizarra una a otra; tu encaje fue del ${encaje} %.${mejor && mejor.id !== mia.id ? ` A ${suya.nombre} le gana ${mejor.nombre}.` : ''}`);

  // Ocasiones
  const e = p.estadisticas;
  if (e?.aPuerta) {
    const [a, b] = [e.aPuerta[k], e.aPuerta[1 - k]];
    const t = `${veces(a, 'tiro a puerta tuyo', 'tiros a puerta tuyos')} y ${b} del rival`;
    if (a >= b + 2) di('bien', `Llegaste más: ${t}.`); else if (b >= a + 2) di('mal', `Te llegaron más: ${t}.`); else di('nota', `Ocasiones parecidas: ${t}.`);
  }

  // Marcaje al hombre
  const m = mios.find((h) => h.tipo === 'marcaje');
  if (m?.libre) di('nota', `${m.autor} no tuvo a quién marcar: el rival no tenía una estrella clara.`);
  else if (m) {
    const g = (p.goles || []).filter((x) => x.equipo === otro && x.autor === m.objetivo).length;
    if (g) di('mal', `El marcaje no bastó: ${m.objetivo} marcó ${veces(g, 'gol', 'goles')} con ${m.autor} encima.`);
    else di('bien', `El marcaje funcionó: ${m.objetivo} se fue sin marcar.`);
  }

  // Plan B
  const b = mios.find((h) => h.tipo === 'tactica');
  if (b) {
    const [f, c] = [goles(lado, b.minuto), goles(otro, b.minuto)];
    di(f > c ? 'bien' : f < c ? 'mal' : 'nota', `El plan B (${tactica(b.a).nombre}) entró en el ${b.minuto}' y desde ahí ${f || c ? `hubo ${veces(f, 'gol tuyo', 'goles tuyos')} y ${c} del rival` : 'no hubo más goles'}.`);
  }

  // Final de partido y cansancio
  const cansados = mios.filter((h) => h.tipo === 'cambio' && h.motivo === 'cansado').map((h) => h.sale);
  const tarde = goles(otro, 61);
  if (cansados.length) di('mal', `Pidió el cambio por cansancio: ${cansados.join(' y ')}.`);
  if (tarde >= 2) di('mal', `Te marcaron ${tarde} goles a partir del 61'.`);

  // Roles cambiados en la pizarra: ¿remataron?
  for (const j of yo.jugadores) {
    if (!['llegador', 'falso9', 'lateral'].includes(j.rol) || j.cantera) continue;
    const g = (p.goles || []).filter((x) => x.equipo === lado && x.autor === j.nombre).length;
    const r = g + mios.filter((h) => REMATES.includes(h.tipo) && h.autor === j.nombre).length;
    const rol = (Object.values(ROLES).flat().find((x) => x.id === j.rol)?.nombre || j.rol).toLowerCase();
    if (g) di('bien', `${j.nombre}, de ${rol}, marcó ${veces(g, 'gol', 'goles')}.`);
    else if (j.rol === 'llegador') di(r ? 'nota' : 'mal', r ? `${j.nombre}, de ${rol}, llegó a rematar, pero sin gol.` : `${j.nombre}, de ${rol}, no llegó a rematar.`);
  }

  // Quién destacó y quién no
  const notas = notasCompletas(p, lado); const [alta, baja] = [notas[0], notas[notas.length - 1]];
  const nota = (x) => String(x.nota).replace('.', ',');
  if (alta) di('bien', `El mejor de los tuyos fue ${alta.nombre}, con un ${nota(alta)}.`);
  if (baja && baja !== alta && baja.nota < 6) di('mal', `El más flojo fue ${baja.nombre}, con un ${nota(baja)}.`);
  const les = mios.filter((h) => h.tipo === 'lesion').map((h) => h.autor);
  if (les.length) di('mal', `Se pierde el domingo por lesión: ${les.join(' y ')}.`);

  di('nota', `Si tu rival del domingo sale con ${suya.nombre}, la tienes ensayada: tendrás un ${Math.round(PARTIDO_PREPARADO * 100)} % más de ocasiones mientras juegue así.`);
  return out;
}

/** Lo que recibe la IA. */
export function hechosInforme(p, lado) {
  const otro = lado === 'local' ? 'visitante' : 'local';
  const gana = p.golesLocal === p.golesVisitante ? 'Empate' : `Gana ${p.equipos[p.golesLocal > p.golesVisitante ? 'local' : 'visitante'].nombre}`;
  return [`Tu equipo: ${p.equipos[lado].nombre} (${lado})`, `Rival: ${p.equipos[otro].nombre} (${otro})`,
    `Resultado (local-visitante): ${p.golesLocal}-${p.golesVisitante}. ${gana}`, 'Conclusiones:',
    ...puntosInforme(p, lado).map((x) => `- [${{ bien: 'funcionó', mal: 'no funcionó', nota: 'dato' }[x.tono]}] ${x.texto}`)].join('\n');
}
