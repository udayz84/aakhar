import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import jsconfigPaths from 'vite-jsconfig-paths';
import { helpChatApiPlugin } from './server/helpChatApi.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // IMPORTANT:
  // - On Vercel (root deploy), `VITE_APP_BASE_NAME` should be `/`
  // - If you *do* use a subpath, it MUST end with `/` (otherwise `%BASE_URL%foo` becomes `/freefoo`)
  const normalizeBase = (value) => {
    if (!value) return '/';
    let b = String(value).trim();
    if (!b.startsWith('/')) b = `/${b}`;
    if (!b.endsWith('/')) b = `${b}/`;
    if (b === '//') return '/';
    return b;
  };
  const base = normalizeBase(env.VITE_APP_BASE_NAME);

  return {
    base,
    plugins: [react(), jsconfigPaths(), helpChatApiPlugin({ apiKey: env.OPENAI_API_KEY })],
    define: {
      global: 'window'
    },
    resolve: {
      alias: {
        '@tabler/icons-react': '@tabler/icons-react/dist/esm/icons/index.mjs'
      }
    },
    server: {
      open: true,
      port: 3000,
      host: true
    },
    preview: {
      open: true,
      host: true
    },
    build: {
      chunkSizeWarningLimit: 1600
    }
  };
});
