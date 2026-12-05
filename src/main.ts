import '@fontsource/pixelify-sans/latin-500.css';
import '@fontsource/pixelify-sans/latin-700.css';
import './styles/index.css';
import { System } from './core/System';

const root = document.getElementById('app');
if (!root) throw new Error('Elemento #app não encontrado.');

const system = new System(root);
void system.start();

if (import.meta.env.DEV) {
  (window as unknown as { larios: System }).larios = system;
}
