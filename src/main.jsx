import React from 'react';
import ReactDOM from 'react-dom/client';
import App, { ErrorBoundary } from './App';
import { I18nProvider } from './context/I18nContext';
import { AppProvider } from './context/AppContext';
import { PluginProvider } from './context/PluginContext';
import { NavigationProvider } from './context/NavigationContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider>
      <ErrorBoundary>
        <AppProvider>
          <PluginProvider>
            <NavigationProvider>
              <App />
            </NavigationProvider>
          </PluginProvider>
        </AppProvider>
      </ErrorBoundary>
    </I18nProvider>
  </React.StrictMode>
);
