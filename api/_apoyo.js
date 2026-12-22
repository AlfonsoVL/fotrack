// Contador de gastos y donaciones (22 dic): cuánto lleva gastado Futrack en Neon este mes y cuánto se ha donado en Ko-fi.
// Solo servidor. Hacen falta KOFI_PAGINA (el nombre de la página: ko-fi.com/<nombre>) y NEON_API_KEY (clave de Neon
// limitada a este proyecto); sin ellas, o si Neon nunca ha contestado, la app no enseña nada.
// Una clave limitada al proyecto no puede leer la factura (haría falta una de administrador de toda la organización), así
// que el gasto se calcula con el uso del proyecto y las tarifas públicas. Fuera quedan el almacenamiento (~0,01 $ al mes
// con 19 MB) y las ramas de más.
import { db } from './_comun.js';
import { cuentasApoyo } from '../src/logica/apoyo.js';

const PROYECTO = 'lucky-feather-82892543';
// Tarifas del plan Launch (https://neon.com/docs/introduction/plans, 22 dic 2026)
const TARIFA = { horaComputo: 0.106, gbTransferencia: 0.09, gbIncluidos: 500 };
// Claude Haiku 5.5 en el AI Gateway de Neon, por token
const TARIFA_IA = { entrada: 0.10 / 1e6, salida: 0.50 / 1e6 };
const CAMBIO_RESERVA = 1.07; // dólares por euro, solo si el BCE no ha contestado nunca
const MES = `date_trunc('month', now() at time zone 'utc')::date`;

export const paginaKofi = () => {
  const p = String(process.env.KOFI_PAGINA || '').trim();
  return /^[A-Za-z0-9_]{1,60}$/.test(p) ? p : null;
};

/** Dólares del uso de un proyecto en su periodo de facturación (`GET /projects/{id}` de Neon). */
export function costeNeon(p) {
  const horas = Number(p.compute_time_seconds || 0) / 3600;
  const gb = Number(p.data_transfer_bytes || 0) / 1e9;
  return horas * TARIFA.horaComputo + Math.max(0, gb - TARIFA.gbIncluidos) * TARIFA.gbTransferencia;
}

/** Cambio de una moneda en la hoja diaria del BCE (unidades por euro) o null. */
export function cambioEnHoja(xml, moneda) {
  if (moneda === 'EUR') return 1;
  if (!/^[A-Z]{3}$/.test(moneda)) return null;
  const n = Number(xml.match(new RegExp(`currency=["']${moneda}["']\\s+rate=["']([\\d.]+)["']`))?.[1]);
  return n > 0 ? n : null;
}

async function hojaBCE() {
  const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error(`BCE ${r.status}`);
  return r.text();
}

async function usoNeon() {
  const r = await fetch(`https://console.neon.tech/api/v2/projects/${PROYECTO}`, {
    headers: { authorization: `Bearer ${process.env.NEON_API_KEY}`, accept: 'application/json' }, signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error(`Neon ${r.status}`);
  return (await r.json()).project;
}

/** Como mucho una vez por hora entre todos (la fila del mes hace de turno): apunta el gasto y el cambio del día. */
async function actualizarGasto() {
  const turno = await db().query(`insert into futrack.gastos_neon (mes) values (${MES})
    on conflict (mes) do update set consultado_at = now() where gastos_neon.consultado_at < now() - interval '1 hour' returning mes`);
  if (!turno.length) return;
  const [uso, hoja] = await Promise.allSettled([usoNeon(), hojaBCE()]);
  if (hoja.status === 'rejected') console.error('[futrack] cambio del BCE', hoja.reason?.message);
  if (uso.status === 'rejected') { console.error('[futrack] gasto de Neon', uso.reason?.message); return; }
  // El mes sale del periodo de Neon: a primeros de mes puede contestar todavía con el anterior. Dentro del mes el gasto
  // solo sube (`greatest`), por si un cambio de plan pone el contador a cero.
  await db().query(`insert into futrack.gastos_neon (mes, usd, usd_por_euro, actualizado_at)
    values (date_trunc('month', $1::timestamptz at time zone 'utc')::date, $2, $3, now())
    on conflict (mes) do update set usd = greatest(gastos_neon.usd, excluded.usd),
      usd_por_euro = coalesce(excluded.usd_por_euro, gastos_neon.usd_por_euro), actualizado_at = now()`,
  [uso.value.consumption_period_start, costeNeon(uso.value), hoja.status === 'fulfilled' ? cambioEnHoja(hoja.value, 'USD') : null]);
}

let memoria = { hasta: 0, valor: null };

/** { activo: false } o { activo, pagina, actualizado, …cuentas } (ver cuentasApoyo). Es igual para todos los jugadores. */
export async function estadoApoyo() {
  const pagina = paginaKofi();
  if (!pagina || !process.env.NEON_API_KEY) return { activo: false };
  if (memoria.hasta > Date.now()) return memoria.valor;
  await actualizarGasto();
  const [f] = await db().query(`select to_char(${MES}, 'YYYY-MM') as mes,
    (select max(actualizado_at) from futrack.gastos_neon) as actualizado,
    (select usd_por_euro::float8 from futrack.gastos_neon where usd_por_euro is not null order by mes desc limit 1) as cambio,
    (select coalesce(jsonb_agg(jsonb_build_object('mes', to_char(mes, 'YYYY-MM'), 'usd', usd, 'cambio', usd_por_euro)), '[]') from futrack.gastos_neon) as gastos,
    (select coalesce(jsonb_agg(x), '[]') from (select to_char(pedida_at at time zone 'utc', 'YYYY-MM') as mes,
      coalesce(sum(tokens_entrada), 0) as entrada, coalesce(sum(tokens_salida), 0) as salida from futrack.cronicas group by 1) x) as cronicas,
    (select coalesce(jsonb_agg(x), '[]') from (select to_char(donada_at at time zone 'utc', 'YYYY-MM') as mes,
      sum(euros) as euros, count(*) as cuantas from futrack.donaciones where euros is not null group by 1) x) as donaciones`);
  let valor = { activo: false };
  if (f.actualizado) {
    const meses = [...new Set([...f.gastos, ...f.cronicas].map((x) => x.mes))];
    const gastos = meses.map((mes) => {
      const g = f.gastos.find((x) => x.mes === mes);
      const c = f.cronicas.find((x) => x.mes === mes);
      const cambio = Number(g?.cambio) || f.cambio || CAMBIO_RESERVA;
      return { mes, base: Number(g?.usd || 0) / cambio,
        cronicas: c ? (c.entrada * TARIFA_IA.entrada + c.salida * TARIFA_IA.salida) / cambio : 0 };
    });
    valor = { activo: true, pagina, actualizado: f.actualizado, ...cuentasApoyo(gastos, f.donaciones, f.mes) };
  }
  memoria = { hasta: Date.now() + 60000, valor };
  return valor;
}

/** Guarda un pago de Ko-fi. Si Ko-fi lo repite (mismo message_id), no se suma dos veces. */
export async function guardarDonacion({ id, importe, moneda, fecha }) {
  let cambio = moneda === 'EUR' ? 1 : null;
  if (!cambio) {
    try { cambio = cambioEnHoja(await hojaBCE(), moneda); } catch (e) { console.error('[futrack] cambio del BCE', e?.message); }
  }
  if (!cambio) console.error('[futrack] donación sin cambio a euros, rellenar a mano:', id, moneda);
  await db().query(`insert into futrack.donaciones (id, importe, moneda, euros, donada_at) values ($1, $2, $3, $4, $5)
    on conflict (id) do nothing`, [id, importe, moneda, cambio ? Math.round((importe / cambio) * 100) / 100 : null, fecha]);
  memoria.hasta = 0;
}
