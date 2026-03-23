import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { crx } from "@crxjs/vite-plugin";
import { generateManifest } from "./scripts/generate-manifest";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // 根据构建模式生成对应的 manifest
  const envMode = mode === 'production' ? 'prod' : 'dev';
  const manifest = generateManifest(envMode);

  return {
    // 设置base路径为相对路径，适用于Chrome扩展
    base: mode === 'production' ? './' : '/',
    // 在构建时替换环境变量为字面量值
    define: {
      '__CREATOP_API_BASE_URL__': JSON.stringify(process.env.VITE_CREATOP_API_BASE_URL),
      '__REQUEST_TIMEOUT_MS__': JSON.stringify(process.env.VITE_REQUEST_TIMEOUT_MS),
    },
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [
      react(),
      mode === 'development' && componentTagger(),
      crx({
        manifest,
        // 配置Chrome扩展的资源路径
        contentScripts: {
          injectCss: true,
        }
      }),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      modulePreload: {
        polyfill: false,
      },
      // 优化构建配置
      target: 'es2020',
      // 生产环境禁用 source map，防止源代码暴露
      sourcemap: mode === 'production' ? false : true,
      rollupOptions: {
        output: {
          manualChunks: {
            // 将大型依赖分离到单独的chunk
            'vendor-react': ['react', 'react-dom'],
            'vendor-i18n': ['react-intl'],
            'vendor-ui': ['@radix-ui/react-slot', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
            'vendor-utils': ['clsx', 'tailwind-merge', 'class-variance-authority'],
          },
        },
      },
      // 压缩配置 - 生产环境启用压缩
      minify: mode === 'production' ? 'terser' : false,
      terserOptions: mode === 'production' ? {
        compress: {
          drop_console: true,    // 生产环境移除所有 console.* 输出
          drop_debugger: true,  // 移除所有 debugger
          passes: 2,            // 多次压缩优化
        },
        // 注意：不使用 mangle 配置，避免破坏 React 内部属性
      } : undefined,
      // 减少包大小
      chunkSizeWarningLimit: 1000,
    },
    // 优化依赖预构建
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-intl',
        'lucide-react',
        '@radix-ui/react-slot',
      ],
    },
  };
});
