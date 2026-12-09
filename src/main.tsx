import React from 'react';
import ReactDOM from 'react-dom/client';
import Alpine from 'alpinejs';
import './styles/tokens.css';
import './styles/landing.css';
import './styles/admin.css';
import { App } from './App';

declare global {
  interface Window {
    Alpine: typeof Alpine;
  }
}

window.Alpine = Alpine;
Alpine.start();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
