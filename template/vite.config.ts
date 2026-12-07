import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // The repository name, for GitHub Pages.
  base: '/my-game/',
  plugins: [react()],
  // The kit ships source, so its peers must resolve to one copy.
  resolve: { dedupe: ['react', 'react-dom', '@mantine/core'] },
});
