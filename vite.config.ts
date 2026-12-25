import path from 'node:path';
import react from '@vitejs/plugin-react-swc';
import { defineConfig, type Plugin } from 'vite';

/** Lets `npm run dev` serve the same pages that scripts/build-pages.mjs writes for production. */
function devPages(): Plugin {
  return {
    name: 'dev-pages',
    apply: 'serve',
    configureServer(server) {
      return () => {
        server.middlewares.use(async (req, res, next) => {
          try {
            const { readFile } = await import('node:fs/promises');
            const url = (req.originalUrl ?? '/').split('?')[0];
            const { renderPage } = await server.ssrLoadModule('/src/render.tsx');
            const page = renderPage(url);
            const template = await readFile(path.resolve(__dirname, 'index.html'), 'utf8');
            const html = await server.transformIndexHtml(url, template);
            res.statusCode = page.status;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(html.replace('<!--head-->', () => page.head).replace('<!--body-->', () => page.body));
          } catch (error) {
            server.ssrFixStacktrace(error as Error);
            next(error);
          }
        });
      };
    },
  };
}

export default defineConfig({
  appType: 'custom',
  plugins: [react(), devPages()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  worker: { format: 'es' },
  build: { manifest: true },
});
