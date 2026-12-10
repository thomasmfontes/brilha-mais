import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'prompt',
            includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
            workbox: {
                navigateFallbackDenylist: [/^\/repositorio/, /^\/api/],
            },
            manifest: {
                name: 'Brilha Mais - Portal de Aprendizagem',
                short_name: 'Brilha Mais',
                description: 'Plataforma premium de cursos e materiais educacionais.',
                theme_color: '#d97706', // HSL 38 92% 50% approximated to Amber-600 hex
                background_color: '#ffffff',
                display: 'standalone',
                orientation: 'portrait',
                icons: [
                    {
                        src: 'pwa-192x192.png',
                        sizes: '192x192',
                        type: 'image/png'
                    },
                    {
                        src: 'pwa-512x512.png',
                        sizes: '512x512',
                        type: 'image/png'
                    },
                    {
                        src: 'pwa-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any maskable'
                    }
                ]
            }
        })
    ],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    const lastNm = id.lastIndexOf('node_modules/');
                    if (lastNm === -1) return;
                    const pkgPath = id.slice(lastNm + 'node_modules/'.length);
                    if (pkgPath.startsWith('pdfjs-dist/')) return 'vendor-pdf';
                    if (pkgPath.startsWith('date-fns/')) return 'vendor-date';
                    if (pkgPath.startsWith('livekit-client/') || pkgPath.startsWith('@livekit/')) return 'vendor-livekit';
                },
            },
        },
    },
    resolve: {
        alias: {
            "@": fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        allowedHosts: true,
    },
})
