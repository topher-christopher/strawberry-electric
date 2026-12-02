import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/vt323/latin-400.css';
import '@fontsource/bungee/latin-400.css';
import '@fontsource/dm-serif-display/latin-400.css';
import '@fontsource/caveat/latin-500.css';
import '@fontsource/caveat/latin-700.css';
import './index.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// iOS/iPadOS Safari ignores `user-scalable=no`; block its pinch gesture so a stray double-tap
// never leaves the screen zoomed in. (Scrolling and ordinary taps are untouched.)
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}

// Offline support: precache the whole arcade after the first visit (production only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[Strawberry Electric] offline cache unavailable', err));
  });
}
