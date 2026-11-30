# Futrack

Juego web diario de fútbol: adivina el futbolista por su trayectoria de clubes. Cuatro niveles (Fácil, Normal, Difícil y Leyenda), seis intentos y un reto nuevo cada día.

```bash
npm install
npm run dev
```

Sin configurar nada arranca en modo demostración (partidas guardadas en el navegador). Contexto completo del proyecto en `CLAUDE.md`.

- **Frontend:** Vite, JavaScript con módulos ES y CSS propio, sin dependencias. Despliegue en Vercel desde `main`.
- **Servidor:** Vercel Functions en `/api` + Neon (esquema `futrack`, migraciones en `db/`).
