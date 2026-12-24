import './theme.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { watchInstall } from './lib/install.tsx';
import { startPwa } from './lib/pwa.tsx';

watchInstall();
createRoot(document.getElementById('root')!).render(<App />);
startPwa();
