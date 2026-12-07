
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../batbut_bingu_frozen_lake_adventure';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
