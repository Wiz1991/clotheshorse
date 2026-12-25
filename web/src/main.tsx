import './theme.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { turnPage } from './app/turn-page.ts';
import { watchInstall } from './lib/install.tsx';
import { watchBrowserSwipes } from './lib/motion/browser-swipe.ts';
import { watchWidth } from './lib/motion/page-change.ts';
import { watchPictures } from './lib/motion/shared-picture.ts';
import { startPwa } from './lib/pwa.tsx';
import { turnPagesWith } from './lib/route.ts';

watchInstall();
watchPictures();
watchWidth();
watchBrowserSwipes();
turnPagesWith(turnPage);
createRoot(document.getElementById('root')!).render(<App />);
startPwa();
