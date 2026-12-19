import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyPreferences, loadHighContrast, loadTextSize } from './lib/preferences';
import './styles/global.css';

// Okuma ayarları ilk çizimden önce uygulanır ki sayfa önce küçük sonra büyük görünmesin.
applyPreferences(loadTextSize(), loadHighContrast());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
