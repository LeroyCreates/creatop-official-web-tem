// 位置：src/webapp/main.tsx
// Web 应用入口，复用插件的 App 组件（sidepanel/App.tsx）

import { createRoot } from 'react-dom/client';
import App from '../sidepanel/App';
import '../index.css';
import { IntlContextProvider } from '../contexts/IntlContext';
import { AuthProvider } from '@/contexts/AuthContext';

// Web 版入口：直接使用已验证可用的侧边栏 App
// 注意：BillingProvider 已在 sidepanel/App.tsx 内部嵌套，无需在此重复包裹
createRoot(document.getElementById('root')!).render(
  <IntlContextProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
  </IntlContextProvider>
);
