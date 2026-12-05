// Subir una imagen como escudo (5 dic): el del club del entrenador y el de la liga (su creador). Prepara la imagen en
// el navegador (lib/imagen.js: sin fondo, cuadrada y ligera), enseña cómo queda sobre un damero y avisa con
// onCambio(dataUrl | null) — null = volver al escudo dibujado. Quien la usa decide cuándo guardarla.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { prepararEscudo, MAX_ARCHIVO } from '../lib/imagen.js';

export function SubirEscudo({ actual = null, onCambio }) {
  let archivo = null;
  let quitar = true;
  let valor = actual; // lo que se ve ahora (url guardada, data URL nueva o null)
  const vista = h('div', { class: 'subir-escudo__vista' });
  const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
  const nota = h('p', { class: 'subir-escudo__nota' });
  const entrada = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/*', class: 'subir-escudo__archivo', onchange: () => {
    const f = entrada.files?.[0];
    entrada.value = '';
    if (f) { archivo = f; quitar = true; procesar(); }
  } });
  const casilla = h('input', { type: 'checkbox', checked: true, onchange: () => { quitar = casilla.checked; procesar(); } });
  const opcionFondo = h('label', { class: 'subir-escudo__fondo', hidden: true }, casilla, 'Quitar el fondo');
  const quitarBtn = h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => {
    archivo = null; valor = null; opcionFondo.hidden = true; aviso.textContent = ''; nota.textContent = ''; pintar(); onCambio?.(null);
  } }, icon('x', { size: 16 }), 'Quitar imagen');

  function pintar() {
    vista.replaceChildren(valor
      ? h('img', { src: valor, alt: 'Escudo subido', class: 'subir-escudo__img' })
      : h('span', { class: 'subir-escudo__vacio' }, icon('image', { size: 28 }), 'Sin imagen'));
    quitarBtn.hidden = !valor;
  }

  async function procesar() {
    if (!archivo) return;
    aviso.textContent = ''; nota.textContent = 'Preparando la imagen…';
    vista.classList.add('is-cargando');
    try {
      const r = await prepararEscudo(archivo, { quitar });
      valor = r.dataUrl;
      casilla.checked = quitar;
      opcionFondo.hidden = false;
      nota.textContent = `${quitar ? (r.fondoQuitado ? 'Fondo quitado. ' : 'No se ha encontrado un fondo liso que quitar. ') : ''}Cuadrada y ligera: ${Math.max(1, Math.round(r.bytes / 1024))} KB.`;
      pintar();
      onCambio?.(valor);
    } catch (e) {
      nota.textContent = '';
      aviso.textContent = e?.message || 'No se ha podido preparar la imagen.';
    } finally { vista.classList.remove('is-cargando'); }
  }

  pintar();
  return h('div', { class: 'subir-escudo' },
    vista,
    h('div', { class: 'subir-escudo__acciones' },
      h('label', { class: 'btn btn--secundario btn--compacto subir-escudo__elegir' }, icon('upload', { size: 16 }), 'Subir imagen', entrada),
      quitarBtn),
    opcionFondo,
    nota,
    aviso,
    h('p', { class: 'subir-escudo__ayuda' }, `PNG, JPG o WebP de hasta ${MAX_ARCHIVO / 1024 / 1024} MB. Le quitamos el fondo liso, la dejamos cuadrada y la guardamos ligera. Mejor un escudo o un dibujo sobre fondo de un solo color.`));
}
