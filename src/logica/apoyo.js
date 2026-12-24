// Cuentas del contador de gastos (22 dic, a petición del usuario): lo que lleva gastado Futrack en Neon este mes menos lo
// donado en Ko-fi. Si un mes se dona de más, lo que sobra pasa al siguiente; lo que falta no se arrastra.

const centimos = (n) => Math.round(n * 100) / 100;

// Lo que se queda por el camino en cada donación (24 dic, a petición del usuario: de 1 € le llegaron 0,59 €). La parte
// fija es la de PayPal España; el porcentaje está ajustado a ese caso, entre el 2,9 % de PayPal solo y el 7,9 % con la de Ko-fi.
export const COMISION = { fija: 0.35, porcentaje: 0.06 };

/** Lo que llega de una donación, en euros, tras las comisiones. */
export const recibidoDe = (euros) => Math.max(0, centimos(euros - euros * COMISION.porcentaje - COMISION.fija));

/**
 * gastos: [{ mes: 'YYYY-MM', base, cronicas }] y donaciones: [{ mes, importes: [euros de cada una] }], en euros.
 * Devuelve las cuentas de `mes`: { mes, base, cronicas, gastado, donado, donaciones, comisiones, recibido, sobrante, falta, sobra, cubierto (0-100) }.
 * Cuenta lo recibido (`recibidoDe` de cada donación), no lo donado.
 */
export function cuentasApoyo(gastos, donaciones, mes) {
  const de = (m) => {
    const g = gastos.find((x) => x.mes === m) || {};
    const importes = (donaciones.find((x) => x.mes === m)?.importes || []).map(Number);
    // Se redondea cada línea y se suman las redondeadas, para que lo que se ve cuadre al céntimo
    const base = centimos(g.base || 0);
    const cronicas = centimos(g.cronicas || 0);
    const donado = centimos(importes.reduce((n, e) => n + e, 0));
    const recibido = centimos(importes.reduce((n, e) => n + recibidoDe(e), 0));
    return { base, cronicas, gastado: centimos(base + cronicas), donado, donaciones: importes.length, comisiones: centimos(donado - recibido), recibido };
  };
  const anteriores = [...new Set([...gastos, ...donaciones].map((x) => x.mes))].filter((m) => m < mes).sort();
  const sobrante = anteriores.reduce((bote, m) => { const x = de(m); return Math.max(0, centimos(bote + x.recibido - x.gastado)); }, 0);
  const x = de(mes);
  const saldo = centimos(sobrante + x.recibido - x.gastado);
  const cubierto = x.gastado > 0 ? Math.min(100, Math.floor(((sobrante + x.recibido) / x.gastado) * 100)) : 100;
  return { mes, ...x, sobrante, falta: Math.max(0, -saldo), sobra: Math.max(0, saldo), cubierto };
}
