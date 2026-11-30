// Inicio (diseño 1): ajustes, logo, rachas, reto del día, los cuatro niveles, cuenta atrás y accesos.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Logo } from '../components/Logo.js';
import { RachaCards } from '../components/RachaCards.js';
import { NivelCard } from '../components/NivelCard.js';
import { Countdown } from '../components/Countdown.js';
import { Ajustes } from '../components/Ajustes.js';
import { NIVELES } from '../api/index.js';

export function HomeScreen({ stats, estados, album, onNivel, onRuta, onReiniciarDemo }) {
  return h('div', { class: 'pantalla pantalla--inicio' },
    h('div', { class: 'inicio__barra' }, Ajustes({ onReiniciarDemo })),
    h('h1', { class: 'inicio__logo' }, Logo()),
    RachaCards(stats || {}),
    h('section', { class: 'reto-diario' },
      h('p', { class: 'reto-diario__titulo' }, icon('calendar-check', { size: 18 }), 'Reto diario'),
      h('p', { class: 'reto-diario__texto' }, 'El fútbol está en tu memoria.', h('br'), 'Demuéstralo.'),
      h('p', { class: 'reto-diario__pie' }, '4 niveles · 6 intentos por reto')),
    h('div', { class: 'niveles' }, NIVELES.map((n) => NivelCard(n, estados?.[n], onNivel))),
    Countdown(),
    h('div', { class: 'inicio__modos' },
      h('button', { class: 'modo-btn', type: 'button', onclick: () => onRuta('equipo') }, icon('shirt', { size: 26 }),
        h('span', {}, h('strong', {}, 'Mi equipo'), h('small', {}, 'Equipo de la semana'))),
      h('button', { class: 'modo-btn', type: 'button', onclick: () => onRuta('album') }, icon('layers-cromos', { size: 26 }),
        h('span', {}, h('strong', {}, 'Álbum de cromos'), h('small', {}, album ? `Mi colección (${album.conseguidos}/${album.total})` : 'Mi colección')))),
    h('div', { class: 'inicio__accesos' },
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('estadisticas') }, icon('chart-column', { size: 18 }), 'Estadísticas'),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('medallas') }, icon('trophy', { size: 18, className: 'icono-oro' }), 'Medallas')));
}
