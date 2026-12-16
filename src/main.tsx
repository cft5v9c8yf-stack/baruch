import '@fontsource/literata/latin-400.css';
import '@fontsource/literata/latin-400-italic.css';
import '@fontsource/literata/latin-600.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import './preview';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import './styles/prediger.css';
import './styles/tablet.css';

if (__MUSTER__) void import('./muster').then((m) => m.ladeMuster());

createRoot(document.getElementById('root')!).render(<App />);
