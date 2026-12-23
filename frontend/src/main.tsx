import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Lock browser zoom on mobile and desktop for a native mobile-app feel.
function installZoomLock() {
  const preventDefault = (e: Event) => e.preventDefault();

  // Desktop Ctrl/Cmd + scroll wheel or trackpad pinch zoom
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  // Desktop Ctrl/Cmd + (+, -, =, 0) keyboard zoom
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '_', '0'].includes(e.key)) {
      e.preventDefault();
    }
  });

  // Mobile Safari pinch/gesture zoom
  window.addEventListener('gesturestart', preventDefault, { passive: false });
  window.addEventListener('gesturechange', preventDefault, { passive: false });
  window.addEventListener('gestureend', preventDefault, { passive: false });

  // Multi-touch pinch zoom on touchscreens
  window.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    },
    { passive: false }
  );
}

installZoomLock();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
