// Buscador con autocompletado. Contrato (ver api/buscar.js): espera 300 ms desde la última tecla,
// no busca con menos de 3 caracteres, cachea, cancela la petición anterior y se pausa ante un 429.
// Las sugerencias solo traen el nombre (sin foto ni datos) para no dar pistas.
// Tocar una sugerencia completa el nombre en la caja y aparece «Probar», que envía el intento: un
// error al teclear o un toque sin querer no gastan intentos.
// Móvil (iOS y Android): la lista se cierra al tocar fuera (no con «blur», que en iOS llega antes que
// el toque), la caja sube arriba al abrir el teclado y la lista nunca queda debajo del teclado.
import { h, uid } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { ESPERA_MS, MIN_CARACTERES } from '../api/buscar.js';
import { normalizar } from '../lib/format.js';

export function BuscadorJugador({ onElegir, deshabilitado = false, probados = [] }) {
  const idLista = uid('sug');
  const yaProbados = new Set(probados.map(normalizar));
  let resultados = [];
  let activo = -1;
  let temporizador = null;
  let elegido = null;

  const input = h('input', {
    class: 'buscador__input', type: 'text', inputmode: 'search', placeholder: 'Busca un jugador…', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words',
    spellcheck: false, enterkeyhint: 'go', 'aria-label': 'Busca un jugador', role: 'combobox',
    'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': idLista, disabled: deshabilitado,
  });
  const lista = h('ul', { class: 'buscador__lista', id: idLista, role: 'listbox', hidden: true });
  const aviso = h('p', { class: 'buscador__aviso', 'aria-live': 'polite' });
  const limpiar = h('button', { class: 'buscador__limpiar', type: 'button', 'aria-label': 'Borrar', hidden: true, onclick: () => { input.value = ''; quitarElegido(); cerrar(); input.focus(); limpiar.hidden = true; } }, icon('x', { size: 18 }));
  const probar = h('button', { class: 'buscador__probar', type: 'button', hidden: true, onclick: () => enviar() }, 'Probar');

  function quitarElegido() { elegido = null; probar.hidden = true; }

  function cerrar() {
    lista.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activo = -1;
  }

  /** La lista ocupa como mucho el hueco visible entre la caja y el teclado; si abajo no cabe, se abre hacia arriba. */
  function ajustarAlto() {
    const vv = window.visualViewport;
    const arriba0 = vv ? vv.offsetTop : 0;
    const alto = vv ? vv.height + vv.offsetTop : window.innerHeight;
    const caja = raiz.querySelector('.buscador__caja').getBoundingClientRect();
    const abajo = alto - caja.bottom - 12;
    const arriba = caja.top - arriba0 - 12;
    const haciaArriba = abajo < 200 && arriba > abajo;
    lista.classList.toggle('is-arriba', haciaArriba);
    lista.style.maxHeight = `${Math.max(120, Math.min(320, haciaArriba ? arriba : abajo))}px`;
  }

  function pintar() {
    lista.replaceChildren();
    if (!resultados.length) {
      if (input.value.trim().length >= MIN_CARACTERES) {
        lista.append(h('li', { class: 'buscador__vacio', role: 'option', 'aria-disabled': 'true' }, 'Sin resultados'));
        lista.hidden = false;
      } else cerrar();
      return;
    }
    resultados.forEach((r, i) => {
      const repetido = yaProbados.has(normalizar(r.nombre));
      lista.append(h('li', {
        id: `${idLista}-${i}`, role: 'option', class: ['buscador__opcion', i === activo && 'is-activa', repetido && 'is-probado'],
        'aria-selected': i === activo ? 'true' : 'false', 'aria-disabled': repetido ? 'true' : null,
        // Sin esto, el ratón quita el foco a la caja antes del clic y se cierra el teclado.
        onmousedown: (e) => e.preventDefault(),
        onclick: () => autocompletar(r),
      }, r.nombre, repetido ? h('span', { class: 'buscador__ya' }, 'ya probado') : null));
    });
    lista.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (activo >= 0) input.setAttribute('aria-activedescendant', `${idLista}-${activo}`);
    ajustarAlto();
  }

  async function buscar() {
    const q = input.value.trim();
    aviso.textContent = '';
    if (q.length < MIN_CARACTERES) {
      resultados = []; cerrar();
      if (q.length) aviso.textContent = `Escribe al menos ${MIN_CARACTERES} letras.`;
      return;
    }
    try {
      resultados = await api.buscarJugadores(q);
      if (input.value.trim() !== q || elegido) return;
      activo = resultados.length ? 0 : -1;
      pintar();
    } catch (e) {
      if (e?.name === 'AbortError') return;
      if (e?.tipo === 'limite') aviso.textContent = `Demasiadas búsquedas seguidas: espera ${api.segundosBusquedaEnPausa() || 'unos'} segundos.`;
      else aviso.textContent = 'La búsqueda no responde ahora mismo.';
      cerrar();
    }
  }

  function autocompletar(r) {
    if (yaProbados.has(normalizar(r.nombre))) { aviso.textContent = 'Ya has probado con ese jugador.'; return; }
    clearTimeout(temporizador);
    elegido = r;
    input.value = r.nombre;
    limpiar.hidden = false;
    probar.hidden = false;
    aviso.textContent = '';
    cerrar();
    probar.focus({ preventScroll: true });
  }

  function enviar() {
    if (!elegido) {
      if (!lista.hidden && resultados[activo]) autocompletar(resultados[activo]);
      else if (input.value.trim().length >= MIN_CARACTERES) aviso.textContent = 'Elige un jugador de la lista.';
      else if (input.value.trim()) aviso.textContent = `Escribe al menos ${MIN_CARACTERES} letras.`;
      return;
    }
    const r = elegido;
    quitarElegido();
    cerrar();
    input.value = '';
    limpiar.hidden = true;
    input.blur();
    onElegir?.(r);
  }

  input.addEventListener('input', () => {
    if (elegido && input.value !== elegido.nombre) quitarElegido();
    limpiar.hidden = !input.value;
    clearTimeout(temporizador);
    temporizador = setTimeout(buscar, ESPERA_MS);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && resultados.length && !lista.hidden) { e.preventDefault(); activo = (activo + 1) % resultados.length; pintar(); }
    else if (e.key === 'ArrowUp' && resultados.length && !lista.hidden) { e.preventDefault(); activo = (activo - 1 + resultados.length) % resultados.length; pintar(); }
    else if (e.key === 'Escape') cerrar();
    else if (e.key === 'Enter') { e.preventDefault(); enviar(); }
  });
  // Al abrir el teclado en el móvil, la caja sube arriba para que la lista quepa encima del teclado.
  input.addEventListener('focus', () => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    setTimeout(() => { raiz.scrollIntoView({ block: 'start', behavior: 'smooth' }); ajustarAlto(); }, 280);
  });
  window.visualViewport?.addEventListener('resize', () => { if (!lista.hidden) ajustarAlto(); });

  const raiz = h('div', { class: 'buscador' },
    h('div', { class: 'buscador__caja' }, icon('search', { size: 20, className: 'buscador__lupa' }), input, limpiar, probar),
    lista, aviso);
  // Cerrar al tocar fuera (pointerdown funciona igual con dedo y ratón).
  const fuera = (e) => {
    if (!raiz.isConnected) { document.removeEventListener('pointerdown', fuera, true); return; }
    if (!raiz.contains(e.target)) cerrar();
  };
  document.addEventListener('pointerdown', fuera, true);
  raiz.enfocar = () => input.focus({ preventScroll: true });
  return raiz;
}
