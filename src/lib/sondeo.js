// Preguntas al servidor durante los partidos en vivo (24 dic): cuándo toca la siguiente, que una red mala no las deje
// colgadas y que al volver a la app se pregunte al momento.

/** Rechaza si la petición tarda más de `ms`: con mala cobertura es mejor volver a preguntar que quedarse esperando. */
export function conLimite(promesa, ms = 7000) {
  let t;
  const limite = new Promise((_, mal) => { t = setTimeout(() => mal(new Error('La conexión va lenta.')), ms); });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(t));
}

/**
 * Milisegundos hasta la siguiente pregunta: cada `cada` o, si antes pasa algo que solo sabe el servidor (`hitos`,
 * instantes en su reloj: empieza o acaba un partido, cambia el minuto), justo después de eso.
 */
export function esperaSondeo(ahora, cada, hitos = [], margen = 250) {
  const proximo = Math.min(...hitos.filter((t) => t > ahora));
  return Math.min(cada, proximo - ahora + margen);
}

/** Llama a `fn` al volver a la app o al recuperar la conexión, mientras `sigue()` sea cierto. */
export function alVolver(fn, sigue) {
  const mirar = () => {
    if (!sigue()) { document.removeEventListener('visibilitychange', mirar); window.removeEventListener('online', mirar); return; }
    if (!document.hidden) fn();
  };
  document.addEventListener('visibilitychange', mirar);
  window.addEventListener('online', mirar);
}
