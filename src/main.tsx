
import React from 'react';
import { createRoot } from 'react-dom/client';

import App from './App.tsx';

import './index.css';
import './App.css';
import './auth.css';
import './auth-enhance.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Elemen root tidak ditemukan.');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);