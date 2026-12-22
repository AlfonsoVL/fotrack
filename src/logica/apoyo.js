// Cuentas del contador de gastos (22 dic, a petición del usuario): lo que lleva gastado Futrack en Neon este mes menos lo
// donado en Ko-fi. Si un mes se dona de más, lo que sobra pasa al siguiente; lo que falta no se arrastra.

const centimos = (n) => Math.round(n * 100) / 100;

/**
 * gastos: [{ mes: 'YYYY-MM', base, cronicas }] y donaciones: [{ mes, euros, cuantas }], en euros.
 * Devuelve las cuentas de `mes`: { mes, base, cronicas, gastado, donado, donaciones, sobrante, falta, sobra, cubierto (0-100) }.
 */
export function cuentasApoyo(gastos, donaciones, mes) {
  const de = (m) => {
    const g = gastos.find((x) => x.mes === m) || {};
    const d = donaciones.find((x) => x.mes === m) || {};
    // Se redondea cada línea y se suman las redondeadas, para que lo que se ve cuadre al céntimo
    const base = centimos(g.base || 0);
    const cronicas = centimos(g.cronicas || 0);
    return { base, cronicas, gastado: centimos(base + cronicas), donado: centimos(d.euros || 0), donaciones: d.cuantas || 0 };
  };
  const anteriores = [...new Set([...gastos, ...donaciones].map((x) => x.mes))].filter((m) => m < mes).sort();
  const sobrante = anteriores.reduce((bote, m) => { const x = de(m); return Math.max(0, centimos(bote + x.donado - x.gastado)); }, 0);
  const x = de(mes);
  const saldo = centimos(sobrante + x.donado - x.gastado);
  const cubierto = x.gastado > 0 ? Math.min(100, Math.floor(((sobrante + x.donado) / x.gastado) * 100)) : 100;
  return { mes, ...x, sobrante, falta: Math.max(0, -saldo), sobra: Math.max(0, saldo), cubierto };
}
