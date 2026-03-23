import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { IntlContextProvider } from './contexts/IntlContext'
import { AuthProvider } from '@/contexts/AuthContext'

// 注意：BillingProvider 只在扩展侧边栏（sidepanel/App.tsx）中使用
// 此处的 main.tsx 是网页版入口，不需要余额查询功能
createRoot(document.getElementById("root")!).render(
  <IntlContextProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
  </IntlContextProvider>
);
