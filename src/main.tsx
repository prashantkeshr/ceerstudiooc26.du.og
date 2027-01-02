import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { StoreProvider } from './state/store';
import { App } from './App';
import { connectDiya } from './connect/diya';
import './styles/fonts.css';
import './styles/global.css';
import './styles/resume-templates.css';
import './styles/dashboard.css';

connectDiya();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <StoreProvider>
        <App />
      </StoreProvider>
    </HashRouter>
  </StrictMode>,
);
