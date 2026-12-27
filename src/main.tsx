import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import { AppProvider } from './app/providers/AppContext';
import { ErrorBoundary } from './core/ui/components/ErrorBoundary';
import '@fontsource-variable/archivo/wdth.css';
import { setupPwa } from './core/pwa/install';
import './index.css';

setupPwa();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary
      fallbackTitle="Plataforma en actualización"
      fallbackDescription="Estamos actualizando el monitor financiero en tiempo real. Por favor, reintenta en unos instantes."
    >
      <AppProvider>
        <App />
      </AppProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
