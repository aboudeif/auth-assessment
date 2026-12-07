import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const DEV_SERVER_PORT = 5173;

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), '');
  const proxyTarget = mode === 'development' ? environment.DEV_API_PROXY_TARGET?.trim() : undefined;

  if (mode === 'development' && !proxyTarget) {
    throw new Error('DEV_API_PROXY_TARGET is required in frontend/.env for local development.');
  }

  if (proxyTarget) {
    const proxyUrl = new URL(proxyTarget);
    const isSupportedProtocol = proxyUrl.protocol === 'http:' || proxyUrl.protocol === 'https:';
    const isOriginOnly =
      proxyUrl.pathname === '/' && proxyUrl.search.length === 0 && proxyUrl.hash.length === 0;

    if (
      !isSupportedProtocol ||
      !isOriginOnly ||
      proxyUrl.username.length > 0 ||
      proxyUrl.password.length > 0
    ) {
      throw new Error(
        'DEV_API_PROXY_TARGET must be a bare HTTP(S) origin without credentials or a path.',
      );
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: DEV_SERVER_PORT,
      strictPort: true,
      ...(proxyTarget
        ? {
            proxy: {
              '/api': {
                target: proxyTarget,
                changeOrigin: true,
              },
            },
          }
        : {}),
    },
    test: {
      environment: 'happy-dom',
      include: ['src/**/*.test.{ts,tsx}'],
      clearMocks: true,
      restoreMocks: true,
    },
  };
});
