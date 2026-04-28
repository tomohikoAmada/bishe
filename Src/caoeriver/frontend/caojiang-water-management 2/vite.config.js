import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import cesium from 'vite-plugin-cesium'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        vueDevTools(),
        cesium() // Cesium插件，自动处理Cesium的静态资源
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        },
    },
    server: {
        port: 3000,
        open: true
    },
    build: {
        // Cesium需要大量静态资源，增加chunk大小警告阈值
        chunkSizeWarningLimit: 2000,
        rollupOptions: {
            output: {
                // 移除cesium的manualChunks配置，让vite-plugin-cesium自动处理
                manualChunks: (id) => {
                    // 只处理其他第三方库
                    if (id.includes('node_modules')) {
                        if (id.includes('vue')) {
                            return 'vue'
                        }
                        if (id.includes('pinia')) {
                            return 'pinia'
                        }
                        // 不处理cesium，让插件自动处理
                        if (id.includes('cesium')) {
                            return undefined
                        }
                        return 'vendor'
                    }
                }
            }
        }
    },
    optimizeDeps: {
        // 移除cesium的优化配置，让插件处理
        exclude: ['cesium']
    }
})