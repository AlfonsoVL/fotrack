import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Medalla } from '../components/Medalla.js';
import { LoadingState, ErrorState } from '../components/Estados.js';

export function MedallasScreen({ contenedor, onInicio }) {
  async function cargar() {
    render(contenedor, LoadingState());
    try {
      const logros = await api.misLogros();
      const n = logros.filter((l) => l.conseguido_at).length;
      render(contenedor, h('div', { class: 'pantalla pantalla--medallas' },
        TopBar({ titulo: 'Medallas', onVolver: onInicio }),
        h('p', { class: 'medallas__resumen' }, 'Tu colección de logros', h('span', { class: 'visually-hidden' }, `: ${n} de ${logros.length}`)),
        h('ul', { class: 'medallas' }, logros.map(Medalla)),
        h('div', { class: 'medallas__pie' }, icon('trophy', { size: 20 }), h('span', {}, 'Sigue jugando', h('br'), 'para desbloquear más medallas'))));
    } catch (e) {
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }
  cargar();
}
