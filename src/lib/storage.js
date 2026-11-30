// localStorage con try/catch: en modo privado, con datos bloqueados o en
// previsualizaciones puede no existir o lanzar. Nunca rompe el juego.

const PREFIJO = 'futrack.';

export function leer(clave, porDefecto = null) {
  try {
    const v = window.localStorage.getItem(PREFIJO + clave);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}

export function guardar(clave, valor) {
  try {
    window.localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function borrar(clave) {
  try {
    window.localStorage.removeItem(PREFIJO + clave);
  } catch {
    /* sin almacenamiento: nada que borrar */
  }
}
