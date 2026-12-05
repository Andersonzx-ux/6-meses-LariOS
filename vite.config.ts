import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Base de publicação.
 *
 * - Padrão './' (caminhos relativos): funciona em qualquer subdiretório,
 *   inclusive https://usuario.github.io/<repositorio>/.
 * - Para fixar o nome do repositório, defina VITE_BASE, por exemplo:
 *     VITE_BASE=/LariOS/ npm run build
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: env.VITE_BASE || './',
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 300,
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.ts'],
    },
  };
});
