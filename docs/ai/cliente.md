# Cliente (navegador)

PWA pensada para móvil. Vite, JavaScript con módulos ES, **sin framework ni dependencias**, CSS propio. Todo el código se empaqueta en un solo JS y un solo CSS (no hay `import()` dinámico).

## Arranque (`src/main.js`)

1. Importa `lib/instalar.js` (guarda el aviso de instalación de Chrome) y `lib/ampliarEscudo.js` (escuchador global: tocar un escudo lo amplía).
2. Aplica el tema guardado y carga el sprite SVG de avatares.
3. Monta en `#app`: enlace «Saltar al contenido», `main#contenido`, pie y `BottomNav`.
4. `await api.conectar()`: elige adaptador. Si el servidor está configurado y la sesión falla, pinta `ErrorState` con «Reintentar» y **nunca cae en la demo**.
5. Escucha `hashchange` y llama a `enrutar()`.
6. Al final del archivo: registro del service worker (solo en producción) y comprobación de versión nueva (compara el `/assets/index-<hash>.js` de la página con el de la portada; recarga sola al volver tras un minuto fuera, o enseña «Hay una versión nueva»).

## Enrutador

`enrutar()` es una cadena de `if` sobre `location.hash`. En cada cambio:

1. Crea un `div.app-main__inner` nuevo y lo pone en `main` (la pantalla anterior desaparece del DOM).
2. Llama a la pantalla: `XScreen({ contenedor, onRuta, onVolver, … })`. El inicio es distinto: `main.js` pide los datos y `HomeScreen(…)` devuelve un nodo.
3. `refrescarAvisos()`: pide `avisos` y actualiza los globos de la barra inferior.

`ir(ruta)` cambia el hash. Las pestañas internas (Mi equipo, liga, partido elegido en el directo) usan `history.replaceState` y **no** remontan la pantalla.

| Ruta | Pantalla | Acciones que pide al entrar |
|---|---|---|
| `#/` | `HomeScreen` | `estadisticas`, `hoy`, `inicio`, `avisos` |
| `#/reto` · `#/reto/<nivel>` | `RetoScreen` | `hoy`, `empezar`; luego `responder` |
| `#/estadisticas` | `EstadisticasScreen` | `estadisticas`, `coleccion` |
| `#/logros` (`#/medallas`) | `LogrosScreen` | `logros` |
| `#/album` · `#/album/<club>` · `#/album/repetidos` | `AlbumScreen`, `ClubScreen`, `RepetidosScreen` | `album`/`coleccion`, `pagina`, `repetidos` |
| `#/album/inocentes` | `InocentesScreen` | `inocentes`, `abrir_inocentes` |
| `#/equipo[/entrenador\|estadio\|liga]` (`#/club`) | `EquipoScreen` (+ piezas de `MiClubScreen.js`, la cabecera `CabeceraSeccion.js` y el selector `ElegirJugador.js`) | `equipo`, `entrenador`, `hoy` |
| `#/ligas` | `LigasScreen` | `ligas`, `entrenador`, `avisos` |
| `#/liga/<id>[/<pestaña>]` · `#/unirse/<CÓDIGO>` | `LigaScreen` (en `LigasScreen.js`) | `liga` (y cada 5 s en directo, solo marcadores) |
| `#/liga/<id>/gaceta/<lunes>` | `GacetaScreen` | `cronica` (ref `j\|liga\|lunes`) |
| `#/directo` (la jornada de todas tus ligas; con una sola, va a su directo) | `JornadaDirectoScreen` | `directos` (cada 5 s) |
| `#/directo/<liga>[/<jornada>\|vivo\|copa-…][/<local>]` | `DirectoScreen` | `directo` (cada 5 s) |
| `#/directo/amistoso/vivo` | `DirectoScreen` (`amistoso`) | `directo` {amistoso: true} |
| `#/resumen` | `ResumenScreen` (capa a pantalla completa sobre `body`) | `resumen_anual` |
| `#/fichajes[/…]` · `#/reciclaje` · `#/premios` · `#/jugador-semana` · `#/novedades` | su pantalla | `fichajes`, `reciclaje`, `premios`, `jugador_semana` |
| `#/carrera[/partido\|entrenar\|trayectoria\|equipo\|liga\|plantilla\|directo\|unirse/<CÓDIGO>]` | `CarreraScreen` | `carrera`; en directo, `carrera_directo` al cambiar cada minuto (3,3 s) |

## Ciclo de vida de una pantalla

No hay «desmontar». Cada pantalla es una función con estado en su cierre:

```js
export function XScreen({ contenedor, onRuta }) {
  let d = null;
  async function cargar() { render(contenedor, LoadingState()); try { d = await api.x(); pintar(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar })); } }
  function pintar() { render(contenedor, /* todo el árbol de nuevo */); }
  cargar();
}
```

- **`pintar()` rehace toda la pantalla** con `render(contenedor, …)`. Lo que deba sobrevivir a un repintado (pestaña elegida, scroll de una lista, foco de un buscador) se guarda en variables del cierre o en módulos (`PESTANAS` en `Partido.js`; `animarCambios` y `fija`, que reutiliza nodos ya creados, en `DirectoScreen`).
- **Limpieza por autocomprobación**: los temporizadores y sondeos miran `contenedor.isConnected` (o el hash) en cada tic y se paran solos. **Una pantalla nueva con `setInterval`, sondeos o escuchadores en `window` debe seguir ese patrón**, y no preguntar al servidor con `document.hidden`.
- Hojas (`components/Hoja.js`, un `<dialog>`), rótulos, toasts y el sorteo se añaden a `document.body` para no desaparecer con el repintado.

## Componentes

Funciones que **devuelven nodos DOM** (nunca cadenas HTML). Ayudantes en `src/lib/dom.js`:

- `h(tag, attrs, ...hijos)`: `class` (cadena o array, ignora falsos), `on<evento>`, `dataset`, `style` (objeto, admite `--variables`), `html`; hijos `null`/`false` se omiten y los arrays se aplanan.
- `render(el, ...hijos)` sustituye el contenido; `append`, `clear`.

Familias: cromos (`Cromo`, `Carta`, `Retrato`, `Sello`, `PlacaEspecial`, `CromoDetalle`, `NuevoCromo`, `AbrirSobre`), reto (`Trayectoria`, `Pistas`, `BuscadorJugador`, `Resultado`, `FalloScreen`), partido (`Partido`, `Previa`, `Rotulo`, `Vestuario`, `SorteoCopa`, `FichaEquipoLiga`), club (`Escudo`, `EscudoEquipo`, `SubirEscudo`, `AvatarEntrenador`), comunes (`Hoja`, `Toast`, `TopBar`, `BottomNav`, `Estados`, `Ajustes`, `ReglasLiga`, `LeyendaIconos`).

Iconos: `icon(nombre)` de `lib/icons.js` (Lucide en línea, para botones y barra) e `Ilustrado`/`IconoPartido` (`components/IconoPartido.js`, webp de `public/iconos/`, para tarjetas y cabeceras).

## API (`src/api/`)

- `index.js` es lo único que importan las pantallas (`import * as api`). `conectar()` elige: `mock.js` con `?mock=1`, `?simular=…` o sin configurar; `servidor.js` con `VITE_API=1`.
- `servidor.js`: `llamar(accion, datos)` → `POST /api/juego/<accion>`; errores como `ErrorJuego` con `tipo` (`red`, `sesion`, `sin_reto`, `limite`, `servidor`…) que `ErrorState` sabe pintar.
- `mock.js`: el reto reimplementado con `src/data/` y, para el resto, **el mismo `servicio.js`** con un almacén sobre localStorage (`demo.*`) y un reloj que `?simular=domingo|directo|previa` adelanta.
- `buscar.js`: autocompletado con caché en memoria, `AbortController` y pausa ante 429.
- **Avisos con memoria** (19 dic): `api.avisos()` reutiliza la respuesta (o la petición en curso) durante 20 s; `api.avisos({ forzar: true })`, el evento `futrack:avisos` y cualquier acción de escritura (`LECTURAS` en `servidor.js` lista las que no lo son) la descartan. Al añadir una acción de solo lectura que se pida a menudo, añadirla a `LECTURAS`.

## Almacenamiento local (`src/lib/storage.js`)

`leer(clave, porDefecto)`, `guardar`, `borrar`: JSON en localStorage con prefijo `futrack.` y `try/catch` (puede no existir). Solo para comodidades del dispositivo; **el progreso del juego vive en el servidor**.

Claves: `tema`, `sonido`, `narrador`, `album.vista`, `calendario.vista`, `marcadoresEnVivo`, `puntos.vistos`, `novedades.vista`, `sorteos.vistos`, `instalada`, `instalar.cerrada`, `retos.limpio`, y `demo.*` (solo la demo). Ojo: las jornadas vistas se guardan como `futrack.futrack.jornadasVistas` (prefijo duplicado); funciona, y «arreglarlo» sin migrar el dato haría que todos volvieran a ver la pregunta de la repetición.

## Eventos globales

| Evento | Quién lo lanza | Quién lo escucha |
|---|---|---|
| `futrack:avisos` | Pantallas, cuando algo cambia (fichaje, sobre abierto, habilidad…) | `main.js`: vuelve a pedir `avisos` |
| `futrack:avisos-listos` | `main.js`, con los avisos en `detail` | `RetoScreen` (tarjeta de puntos tras acertar) |
| `futrack:instalable` | `lib/instalar.js` | Tarjeta «Instala Futrack» y Ajustes |

## Service worker (`public/sw.js`)

- Solo se registra en producción. `VERSION` (v23) nombra las cachés; al subirla se borran las anteriores **enteras** (se vuelven a bajar imágenes y audios).
- Navegaciones: red primero; guarda `/` como copia sin conexión (solo la portada, no `/p/…` ni `/r/…`).
- `/assets/`, `/icons/` y las carpetas de imágenes y audio: **de la caché primero y sin caducidad**. Por eso, **si se rehace un archivo de `public/` con el mismo nombre hay que subir `VERSION`**.
- Tipografías de Google: copia guardada y actualización por detrás.
- `/api/` no se toca nunca (regla anti-spoiler).
- También recibe los avisos (`push`) y abre su `url` al tocarlos (`notificationclick`).

## Estilos

Cinco hojas enlazadas en `index.html`: `tokens.css` (único sitio con valores; tema oscuro por defecto, claro con `data-theme='light'`), `base.css`, `components.css`, `pantallas.css` (fase 1) y `modos.css` (todo lo demás; los rediseños van añadidos al final por bloques comentados). Tipografías Barlow Condensed y Barlow desde Google Fonts. Respetar `prefers-reduced-motion` en cualquier animación nueva.

## Sonido

`lib/sonidos.js` (Web Audio sin archivos: silbato, gol) y `lib/narrador.js` (mp3 de `public/narrador/`, cola de frases que no se pisan). El audio se desbloquea con el primer toque (`prepararAudio`). Interruptores: `futrack.sonido` (altavoz del directo) y `futrack.narrador` (Ajustes).
