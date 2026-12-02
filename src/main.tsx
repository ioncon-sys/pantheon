import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/grenze-gotisch';
import '@fontsource/chakra-petch/400.css';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import './styles/tokens.css';
import './styles/base.css';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ui/App';
import { initUpdates, protectStorage } from './ui/platform';

// The hosted demo has no service worker; it loads sample history instead.
if (import.meta.env.VITE_DEMO) void import('./demo').then((m) => m.loadDemoHistory());
else {
  initUpdates(registerSW);
  void protectStorage();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
