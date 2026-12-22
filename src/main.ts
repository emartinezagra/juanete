import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource/comic-neue/latin-700.css';
import './style.css';
import { GameEngine } from './GameEngine.ts';

const game = new GameEngine();
// Gancho para las pruebas automáticas; no se activa en un enlace normal.
if (new URLSearchParams(location.search).has('debug')) (window as unknown as { juanete: GameEngine }).juanete = game;
