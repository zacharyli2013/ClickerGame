import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameProvider } from './state/GameContext';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element not found.');
}

// Deliberately no StrictMode: the boot initializer settles away income once and
// saves it before the first modal can appear, so it must not run twice in dev.
createRoot(container).render(
  <ErrorBoundary>
    <GameProvider>
      <App />
    </GameProvider>
  </ErrorBoundary>,
);
