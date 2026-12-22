import './theme.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { startPwa } from './lib/pwa.tsx';
import { watchInstall } from './lib/install.tsx';
watchInstall();
createRoot(document.getElementById('root')!).render(<App />);
startPwa();
