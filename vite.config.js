import { defineConfig, loadEnv } from 'vite';
import { creerGestionnaireChat } from './api/chat.js';

/**
 * Middleware de développement : expose `api/chat.js` sur `/api/chat` pendant `npm run dev`
 * pour tester le chatbot localement avec ou sans clé LLM dans `.env`.
 */
function middlewareApiChat(mode) {
  return {
    name: 'api-chat-dev',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res) => {
        const morceaux = [];
        req.on('data', (chunk) => morceaux.push(chunk));
        req.on('end', () => {
          req.body = Buffer.concat(morceaux).toString('utf8');
          const env = loadEnv(mode, process.cwd(), '');
          const gestionnaire = creerGestionnaireChat({ env });
          void gestionnaire(req, res);
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [middlewareApiChat(mode)],
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.js'],
      exclude: ['src/**/*.test.js'],
    },
  },
}));
