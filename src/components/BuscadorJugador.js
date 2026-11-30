// Buscador con autocompletado. Contrato (ver api/buscar.js): espera 300 ms desde la última tecla,
// no busca con menos de 2 caracteres, cachea, cancela la petición anterior y se pausa ante un 429.
// Las sugerencias solo traen el nombre (sin foto ni datos) para no dar pistas.
// Elegir una sugerencia envía el intento; así un error al teclear no gasta intentos.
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

  const input = h('input', {
    class: 'buscador__input', type: 'search', placeholder: 'Busca un jugador…', autocomplete: 'off', autocapitalize: 'words',
    spellcheck: false, enterkeyhint: 'search', 'aria-label': 'Busca un jugador', role: 'combobox',
    'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': idLista, disabled: deshabilitado,
  });
  const lista = h('ul', { class: 'buscador__lista', id: idLista, role: 'listbox', hidden: true });
  const aviso = h('p', { class: 'buscador__aviso', 'aria-live': 'polite' });
  const limpiar = h('button', { class: 'buscador__limpiar', type: 'button', 'aria-label': 'Borrar', hidden: true, onclick: () => { input.value = ''; cerrar(); input.focus(); limpiar.hidden = true; } }, icon('x', { size: 18 }));

  function cerrar() {
    lista.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activo = -1;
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
        onmousedown: (e) => e.preventDefault(),
        onclick: () => elegir(r),
      }, r.nombre, repetido ? h('span', { class: 'buscador__ya' }, 'ya probado') : null));
    });
    lista.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (activo >= 0) input.setAttribute('aria-activedescendant', `${idLista}-${activo}`);
  }

  async function buscar() {
    const q = input.value.trim();
    aviso.textContent = '';
    if (q.length < MIN_CARACTERES) { resultados = []; cerrar(); return; }
    try {
      resultados = await api.buscarJugadores(q);
      if (input.value.trim() !== q) return;
      activo = resultados.length ? 0 : -1;
      pintar();
    } catch (e) {
      if (e?.name === 'AbortError') return;
      if (e?.tipo === 'limite') aviso.textContent = `Demasiadas búsquedas seguidas: espera ${api.segundosBusquedaEnPausa() || 'unos'} segundos.`;
      else aviso.textContent = 'La búsqueda no responde ahora mismo.';
      cerrar();
    }
  }

  function elegir(r) {
    if (yaProbados.has(normalizar(r.nombre))) { aviso.textContent = 'Ya has probado con ese jugador.'; return; }
    cerrar();
    input.value = '';
    limpiar.hidden = true;
    onElegir?.(r);
  }

  input.addEventListener('input', () => {
    limpiar.hidden = !input.value;
    clearTimeout(temporizador);
    temporizador = setTimeout(buscar, ESPERA_MS);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && resultados.length) { e.preventDefault(); activo = (activo + 1) % resultados.length; pintar(); }
    else if (e.key === 'ArrowUp' && resultados.length) { e.preventDefault(); activo = (activo - 1 + resultados.length) % resultados.length; pintar(); }
    else if (e.key === 'Escape') cerrar();
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (!lista.hidden && resultados[activo]) elegir(resultados[activo]);
      else if (input.value.trim().length >= MIN_CARACTERES) aviso.textContent = 'Elige un jugador de la lista.';
    }
  });
  input.addEventListener('blur', () => setTimeout(cerrar, 120));

  const raiz = h('div', { class: 'buscador' },
    h('div', { class: 'buscador__caja' }, icon('search', { size: 20, className: 'buscador__lupa' }), input, limpiar),
    lista, aviso);
  raiz.enfocar = () => input.focus({ preventScroll: true });
  return raiz;
}
