import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

// Con servidor (VITE_API=1) se cambia el adaptador de demostración por un módulo vacío,
// para que los datos de ejemplo (con las soluciones) no lleguen al navegador.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const conServidor = (env.VITE_API || process.env.VITE_API) === '1';
  const sinDemo = fileURLToPath(new URL('./src/api/sin-demo.js', import.meta.url));
  return {
    plugins: [{
      name: 'futrack-sin-demo',
      enforce: 'pre',
      resolveId(fuente, importador) {
        if (conServidor && fuente === './mock.js' && importador && importador.endsWith('/src/api/index.js')) return sinDemo;
        return null;
      },
    }],
  };
});
