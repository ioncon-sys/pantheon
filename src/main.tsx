import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/grenze-gotisch';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import './styles/tokens.css';
import './styles/base.css';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ui/App';
import { initPressFeedback } from './ui/press';
import { initUpdates, protectStorage } from './ui/platform';

// The hosted demo has no service worker; it loads sample history instead.
if (import.meta.env.VITE_DEMO) void import('./demo').then((m) => m.loadDemoHistory());
else {
  initUpdates(registerSW);
  void protectStorage();
}

initPressFeedback();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
