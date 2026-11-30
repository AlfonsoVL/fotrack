// Ayudantes mínimos para construir DOM sin framework.

/**
 * h('button', { class: 'btn', onclick: fn, 'aria-label': 'Cerrar' }, 'Texto', otroNodo)
 * - class / className: cadena o array (se ignoran valores falsy).
 * - on<evento>: manejador.
 * - dataset: objeto.
 * - style: objeto de propiedades CSS (admite variables --x).
 * - true → atributo vacío; false / null / undefined → se omite.
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class' || k === 'className') {
      el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
    } else if (k === 'dataset') {
      Object.assign(el.dataset, v);
    } else if (k === 'style' && typeof v === 'object') {
      for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
    } else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === 'html') {
      el.innerHTML = v;
    } else if (k in el && typeof v !== 'string' && k !== 'list') {
      el[k] = v;
    } else {
      el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of [].concat(children)) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

/** Sustituye el contenido de `el` por `children`. */
export function render(el, ...children) {
  clear(el);
  return append(el, children);
}

let contador = 0;
export function uid(prefijo = 'rc') {
  contador += 1;
  return `${prefijo}-${contador}`;
}

export function prefiereMenosMovimiento() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Reinicia una animación CSS de clase `clase` en `el`. */
export function animar(el, clase) {
  if (!el) return;
  el.classList.remove(clase);
  void el.offsetWidth; // fuerza reflow para poder repetir la animación
  el.classList.add(clase);
  el.addEventListener('animationend', () => el.classList.remove(clase), { once: true });
}
