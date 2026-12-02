import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/bungee/latin-400.css';
import '@fontsource/dm-serif-display/latin-400.css';
import '@fontsource/caveat/latin-500.css';
import '@fontsource/caveat/latin-700.css';
import './index.css';
import App from './App';
import { installZoomBlock } from './utils/blockZoom';

installZoomBlock();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Offline support: precache the whole arcade after the first visit (production only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[Strawberry Electric] offline cache unavailable', err));
  });
}
