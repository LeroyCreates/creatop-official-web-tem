import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// Web 应用独立构建配置（不含 Chrome Extension 插件）
// 去掉了 crx() 和 componentTagger()，新增 VITE_IS_WEBAPP=true 标记
export default defineConfig(({ mode }) => ({
  base: '/',
  define: {
    '__CREATOP_API_BASE_URL__': JSON.stringify(process.env.VITE_CREATOP_API_BASE_URL),
    '__REQUEST_TIMEOUT_MS__': JSON.stringify(process.env.VITE_REQUEST_TIMEOUT_MS),
    // 关键开关：让所有组件知道当前运行在 Web 模式
    'import.meta.env.VITE_IS_WEBAPP': JSON.stringify('true'),
  },
  server: {
    host: '::',
    port: 8081,
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist-webapp',
    target: 'es2020',
    sourcemap: mode !== 'production',
    rollupOptions: {
      input: { main: path.resolve(__dirname, 'index.webapp.html') },
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-i18n': ['react-intl'],
          'vendor-ui': ['@radix-ui/react-slot', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
          'vendor-utils': ['clsx', 'tailwind-merge', 'class-variance-authority'],
        },
      },
    },
    minify: mode === 'production' ? 'terser' : false,
    chunkSizeWarningLimit: 1000,
  },
}));
