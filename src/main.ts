import './styles/tty.css';
import { PozorCalcApp } from './tty/app';

const root = document.getElementById('app');
if (root) {
  new PozorCalcApp(root);
}
