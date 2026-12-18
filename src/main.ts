import './styles/tty.css';
import { PozorCalcApp } from './tty/app';

const root = document.getElementById('app');
if (root) {
  new PozorCalcApp(root);
}

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore SW registration failure in dev or restricted hosts
    });
  });
}
