import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// TDesign 各组件的 style/index.js 为空，样式必须在此显式引入一次。
import 'tdesign-react/es/style/index.css';
import './styles/app.css';
import { App } from './App';

const container = document.getElementById('root');
if (!container) {
  throw new Error('index.html 缺少 #root 挂载节点');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
