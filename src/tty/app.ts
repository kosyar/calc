import { SoundEngine } from '../audio/sound';
import { formatDevBases, formatResult, renderAsciiBig } from '../core/format';
import { CalcError, evaluateExpression, type AngleMode } from '../core/math';
import { evaluateErrorCringe, evaluateResultCringe, TOTAL_ACHIEVEMENTS } from '../cringe/engine';
import { pickRandomTheme, THEMES, type MascotMood, type ThemeChoice, type ThemeId } from '../cringe/themes';

type CalcMode = 'std' | 'sci' | 'dev';

interface HistoryEntry {
  expr: string;
  result: string;
  receiptLines?: string[];
  isError?: boolean;
}

const STD_KEYS: Array<{ label: string; insert?: string; action?: string; cls?: string }> = [
  { label: 'MC', action: 'mc', cls: 'op' },
  { label: 'MR', action: 'mr', cls: 'op' },
  { label: 'M+', action: 'm+', cls: 'op' },
  { label: 'M-', action: 'm-', cls: 'op' },
  { label: 'AC', action: 'clear', cls: 'danger' },

  { label: '7', insert: '7' },
  { label: '8', insert: '8' },
  { label: '9', insert: '9' },
  { label: '÷', insert: ' / ', cls: 'op' },
  { label: '⌫', action: 'backspace', cls: 'danger' },

  { label: '4', insert: '4' },
  { label: '5', insert: '5' },
  { label: '6', insert: '6' },
  { label: '×', insert: ' * ', cls: 'op' },
  { label: '%', insert: '%', cls: 'op' },

  { label: '1', insert: '1' },
  { label: '2', insert: '2' },
  { label: '3', insert: '3' },
  { label: '−', insert: ' - ', cls: 'op' },
  { label: '(', insert: '(', cls: 'op' },

  { label: '0', insert: '0' },
  { label: '.', insert: '.' },
  { label: 'ANS', insert: 'ans', cls: 'op' },
  { label: '+', insert: ' + ', cls: 'op' },
  { label: ')', insert: ')', cls: 'op' },

  { label: '^', insert: '^', cls: 'op' },
  { label: '!', insert: '!', cls: 'op' },
  { label: 'pi', insert: 'pi', cls: 'op' },
  { label: '=', action: 'eval', cls: 'eq' }
];

const SCI_KEYS: Array<{ label: string; insert: string }> = [
  { label: 'sin', insert: 'sin(' },
  { label: 'cos', insert: 'cos(' },
  { label: 'tan', insert: 'tan(' },
  { label: 'sqrt', insert: 'sqrt(' },
  { label: 'ln', insert: 'ln(' },
  { label: 'log', insert: 'log(' },
  { label: 'asin', insert: 'asin(' },
  { label: 'acos', insert: 'acos(' },
  { label: 'atan', insert: 'atan(' },
  { label: 'abs', insert: 'abs(' },
  { label: 'e', insert: 'e' },
  { label: 'cbrt', insert: 'cbrt(' }
];

const DEV_KEYS: Array<{ label: string; insert: string }> = [
  { label: '0x', insert: '0x' },
  { label: '0b', insert: '0b' },
  { label: '0o', insert: '0o' },
  { label: '&', insert: ' & ' },
  { label: '|', insert: ' | ' },
  { label: 'xor', insert: ' xor ' },
  { label: '<<', insert: ' << ' },
  { label: '>>', insert: ' >> ' },
  { label: '~', insert: '~' },
  { label: 'mod', insert: ' mod ' },
  { label: 'A..F', insert: 'F' },
  { label: 'FF', insert: 'FF' }
];

const CHAIN_OPS = new Set(['+', '-', '*', '/', '^', '%', '!', '&', '|', '<<', '>>', 'mod', 'xor']);

export function formatChainedInsert(currentInput: string, rawInsert: string, canChainAns: boolean): string {
  if (!canChainAns || currentInput.trim() !== '') {
    return rawInsert;
  }
  const op = rawInsert.trim();
  if (!CHAIN_OPS.has(op)) {
    return rawInsert;
  }
  if (op === '!' || op === '%' || op === '^') {
    return `ans${op}`;
  }
  return `ans ${op} `;
}

export class PozorCalcApp {
  private readonly root: HTMLElement;
  private readonly sound = new SoundEngine();

  private themeChoice: ThemeChoice = '1c';
  private activeTheme: ThemeId = '1c';
  private mode: CalcMode = 'std';
  private angleMode: AngleMode = 'deg';
  private turboMode = false;
  private crtEnabled = true;
  private bgmEnabled = false;
  private speakKeys = true;

  private ans = 0;
  private mem = 0;
  private cringeMeter = 12;
  private mood: MascotMood = 'idle';
  private lastHeadline = 'ГОТОВ К ПУБЛИЧНОМУ ПОЗОРУ. ВВОДИ ВЫРАЖЕНИЕ И ЖМИ ENTER.';
  private lastResultStr = '0';
  private isErrorHeadline = false;
  private isComputing = false;
  private canChainAns = false;

  private history: HistoryEntry[] = [];
  private historyCursor = -1;
  private logs: string[] = [];
  private achievements = new Set<string>();

  private inputEl!: HTMLInputElement;
  private muteModalEl!: HTMLElement;
  private muteInputEl!: HTMLInputElement;
  private muteHintEl!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.logs = [...THEMES[this.activeTheme].bootLogs];
    this.renderShell();
    this.applyTheme('1c', false);
    this.bindGlobalKeys();
    this.updateView();
  }

  private getRamString(): string {
    const perf = performance as Performance & { memory?: { usedJSHeapSize: number } };
    if (perf.memory?.usedJSHeapSize) {
      const mb = Math.max(142, Math.round(perf.memory.usedJSHeapSize / (1024 * 1024)) + 160);
      return `${mb} MB`;
    }
    return navigator.userAgent.includes('Electron') ? '186 MB (Electron)' : '154 MB (Web-TTY)';
  }

  private renderShell(): void {
    this.root.innerHTML = `
      <div class="tty-shell">
        <header class="tty-topbar">
          <div class="tty-title-group">
            <span id="tty-app-title">[tty1] 1С:ПОЗОР-КАЛЬКУЛЯТОР 7.7</span>
            <span class="tty-pill" id="tty-ram-pill">RAM: 184 MB</span>
            <span class="tty-pill" id="tty-theme-badge">ПРОВОДКА ОК</span>
          </div>
          <div class="tty-controls">
            <button class="tty-mini-btn" data-action="toggle-mode" title="F3">[F3] РЕЖИМ: STD</button>
            <button class="tty-mini-btn" data-action="toggle-angle">УГЛЫ: DEG</button>
            <button class="tty-mini-btn" data-action="toggle-turbo" title="F4">[F4] ТОРМОЗ-ШОУ</button>
            <button class="tty-mini-btn active" data-action="toggle-crt" title="F6">[F6] CRT</button>
            <button class="tty-mini-btn" data-action="toggle-bgm" title="F7">[F7] 8-BIT BGM</button>
            <button class="tty-mini-btn active" data-action="toggle-voice">ГОЛОС: ВКЛ</button>
            <button class="tty-mini-btn danger" data-action="mute-btn" title="F8">[F8] ЗВУК: ОРУ</button>
          </div>
        </header>

        <div class="tty-theme-bar">
          <div class="tty-theme-buttons">
            <span>[F2] ТЕМА:</span>
            <button class="tty-mini-btn active" data-theme-pick="1c">1. 1С-Бухгалтер</button>
            <button class="tty-mini-btn" data-theme-pick="keygen">2. Keygen 2007</button>
            <button class="tty-mini-btn" data-theme-pick="casino">3. Казино x777</button>
            <button class="tty-mini-btn" data-theme-pick="kawaii">4. Токсик-Kawaii</button>
            <button class="tty-mini-btn" data-theme-pick="chaos">5. ХАОС</button>
          </div>
          <div class="tty-volume-wrap">
            <span>ГРОМКОСТЬ:</span>
            <input type="range" id="tty-vol-slider" min="0" max="150" value="85" />
            <span id="tty-vol-val">85%</span>
          </div>
          <div class="tty-cringe-meter">
            <span id="tty-cringe-bar">ПОЗОР: [█░░░░░░░░░] 12%</span>
          </div>
        </div>

        <div class="tty-log-strip" id="tty-log-strip"></div>

        <main class="tty-main">
          <section class="tty-box">
            <div class="tty-box-header">
              <span>ЛЕНТА ВЫЧИСЛЕНИЙ / ФИСКАЛЬНАЯ ПАМЯТЬ</span>
              <span id="tty-mem-badge">M = 0 | ANS = 0</span>
            </div>

            <div class="tty-history" id="tty-history"></div>

            <div class="tty-display">
              <div class="tty-headline" id="tty-headline"></div>
              <pre class="tty-ascii-result" id="tty-ascii-result"></pre>
              <div class="tty-exact-line">
                <span id="tty-exact-val">ТОЧНО: 0</span>
                <span>КЛИК ПО ЛЕНТЕ ИЛИ ↑/↓ — ПОВТОР</span>
              </div>
            </div>

            <div class="tty-prompt-row">
              <span class="tty-prompt-label" id="tty-prompt-label">БУХ&gt;</span>
              <input
                id="tty-input"
                class="tty-input"
                type="text"
                autocomplete="off"
                spellcheck="false"
                placeholder="Введи пример (например 2+2, sin(30), 0xFF) или help..."
              />
            </div>

            <div class="tty-keypad-section">
              <div class="tty-ext-grid hidden" id="tty-ext-grid"></div>
              <div class="tty-std-grid" id="tty-std-grid"></div>
            </div>
          </section>

          <aside class="tty-side">
            <div class="tty-box">
              <div class="tty-box-header">
                <span id="tty-mascot-title">НАБЛЮДАТЕЛЬ</span>
                <span id="tty-mood-tag">MOOD: IDLE</span>
              </div>
              <pre class="tty-mascot" id="tty-mascot"></pre>
            </div>

            <div class="tty-box">
              <div class="tty-box-header">
                <span>СИСТЕМЫ СЧИСЛЕНИЯ (DEV)</span>
                <span>32-BIT</span>
              </div>
              <div class="tty-dev-panel" id="tty-dev-panel"></div>
            </div>

            <div class="tty-box">
              <div class="tty-box-header">
                <span>ДОСТИЖЕНИЯ ПОЗОРА</span>
                <span id="tty-ach-count">0 / ${TOTAL_ACHIEVEMENTS}</span>
              </div>
              <div class="tty-badges" id="tty-badges">
                <span style="opacity:0.7;font-size:12px;">Пока чисто. Посчитай 2+2 или 5/0...</span>
              </div>
            </div>
          </aside>
        </main>

        <footer class="tty-footer">
          <span>Команды TTY: help | clear | theme 1c/keygen/casino/kawaii/chaos | mode std/sci/dev | deg | rad | mute | unmute</span>
          <span>Никаких вирусов: 0 доступа к файлам и сети</span>
        </footer>
      </div>

      <div class="tty-modal-backdrop hidden" id="tty-mute-modal">
        <div class="tty-modal">
          <div class="tty-modal-title">[CONFIRM] ТЫ ЧТО, СТЕСНЯЕШЬСЯ НА ЛЮДЯХ?!</div>
          <div>
            Чтобы выключить звук и включить режим тихони, подтверди свою слабость.<br />
            Введи точную фразу: <b>я стесняюсь</b>
          </div>
          <input id="tty-mute-input" class="tty-modal-input" type="text" placeholder="я стесняюсь" autocomplete="off" />
          <div id="tty-mute-hint" style="font-size:12px;color:var(--fg-muted);min-height:16px;"></div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button class="tty-mini-btn" id="tty-mute-cancel">ОТМЕНА (Я СМЕЛЫЙ)</button>
            <button class="tty-mini-btn danger" id="tty-mute-confirm">ПОДТВЕРДИТЬ ПОЗОР</button>
          </div>
        </div>
      </div>
    `;

    this.inputEl = this.root.querySelector('#tty-input')!;
    this.muteModalEl = this.root.querySelector('#tty-mute-modal')!;
    this.muteInputEl = this.root.querySelector('#tty-mute-input')!;
    this.muteHintEl = this.root.querySelector('#tty-mute-hint')!;

    this.renderKeypads();
    this.bindUiEvents();
    this.inputEl.focus();
  }

  private renderKeypads(): void {
    const extGrid = this.root.querySelector('#tty-ext-grid')!;
    const stdGrid = this.root.querySelector('#tty-std-grid')!;

    if (this.mode === 'std') {
      extGrid.classList.add('hidden');
      extGrid.innerHTML = '';
    } else {
      extGrid.classList.remove('hidden');
      const items = this.mode === 'sci' ? SCI_KEYS : DEV_KEYS;
      extGrid.innerHTML = items
        .map((k) => `<button class="tty-key op" data-insert="${k.insert}">${k.label}</button>`)
        .join('');
    }

    stdGrid.innerHTML = STD_KEYS.map((k) => {
      const attrs = k.insert !== undefined ? `data-insert="${k.insert}"` : `data-key-action="${k.action}"`;
      return `<button class="tty-key ${k.cls ?? ''}" ${attrs}>${k.label}</button>`;
    }).join('');
  }

  private bindUiEvents(): void {
    this.root.addEventListener('click', (e) => {
      this.sound.unlock();
      const target = e.target as HTMLElement;

      const themeBtn = target.closest<HTMLElement>('[data-theme-pick]');
      if (themeBtn) {
        const choice = themeBtn.dataset.themePick as ThemeChoice;
        this.setThemeChoice(choice);
        this.sound.playKey('T', this.activeTheme, false);
        this.inputEl.focus();
        return;
      }

      const actionBtn = target.closest<HTMLElement>('[data-action]');
      if (actionBtn) {
        this.handleTopAction(actionBtn.dataset.action!);
        this.inputEl.focus();
        return;
      }

      const insertBtn = target.closest<HTMLElement>('[data-insert]');
      if (insertBtn) {
        const val = insertBtn.dataset.insert!;
        this.insertAtCursor(val);
        const lastChar = val.trim().slice(-1) || val;
        this.sound.playKey(lastChar, this.activeTheme, this.speakKeys);
        this.inputEl.focus();
        return;
      }

      const keyActionBtn = target.closest<HTMLElement>('[data-key-action]');
      if (keyActionBtn) {
        this.handleKeyAction(keyActionBtn.dataset.keyAction!);
        this.inputEl.focus();
        return;
      }

      const histItem = target.closest<HTMLElement>('[data-hist-expr]');
      if (histItem) {
        this.inputEl.value = histItem.dataset.histExpr ?? '';
        this.sound.playKey('H', this.activeTheme, false);
        this.inputEl.focus();
      }
    });

    const volSlider = this.root.querySelector<HTMLInputElement>('#tty-vol-slider')!;
    volSlider.addEventListener('input', () => {
      this.sound.unlock();
      const pct = Number(volSlider.value);
      this.sound.setVolume(pct / 100);
      this.root.querySelector('#tty-vol-val')!.textContent = `${pct}%`;
    });

    this.inputEl.addEventListener('keydown', (e) => {
      this.sound.unlock();
      if (e.key === 'Enter') {
        e.preventDefault();
        void this.executeInput();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.stepHistory(1);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.stepHistory(-1);
        return;
      }
      if (e.key === 'Backspace') {
        this.sound.playBackspace(this.activeTheme);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        this.handleKeyAction('clear');
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.canChainAns && this.inputEl.value.trim() === '' && CHAIN_OPS.has(e.key)) {
          e.preventDefault();
          this.insertAtCursor(e.key);
        }
        this.sound.playKey(e.key, this.activeTheme, this.speakKeys);
      }
    });

    this.root.querySelector('#tty-mute-cancel')!.addEventListener('click', () => {
      this.closeMuteModal();
      this.sound.speak('Правильно! Нечего стесняться!', this.activeTheme);
    });

    this.root.querySelector('#tty-mute-confirm')!.addEventListener('click', () => {
      this.confirmMute();
    });

    this.muteInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.confirmMute();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closeMuteModal();
      }
    });
  }

  private bindGlobalKeys(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        this.cycleTheme();
        return;
      }
      if (e.key === 'F3') {
        e.preventDefault();
        this.handleTopAction('toggle-mode');
        return;
      }
      if (e.key === 'F4') {
        e.preventDefault();
        this.handleTopAction('toggle-turbo');
        return;
      }
      if (e.key === 'F6') {
        e.preventDefault();
        this.handleTopAction('toggle-crt');
        return;
      }
      if (e.key === 'F7') {
        e.preventDefault();
        this.handleTopAction('toggle-bgm');
        return;
      }
      if (e.key === 'F8') {
        e.preventDefault();
        this.handleTopAction('mute-btn');
        return;
      }

      if (!this.muteModalEl.classList.contains('hidden')) return;
      if (document.activeElement === this.inputEl || document.activeElement === this.muteInputEl) return;

      this.sound.unlock();
      const isFocusedButton = document.activeElement?.tagName === 'BUTTON';

      if (e.key === 'Enter' && !isFocusedButton) {
        e.preventDefault();
        this.inputEl.focus();
        void this.executeInput();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        this.handleKeyAction('clear');
        this.inputEl.focus();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.handleKeyAction('backspace');
        this.inputEl.focus();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.stepHistory(1);
        this.inputEl.focus();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.stepHistory(-1);
        this.inputEl.focus();
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === ' ' && isFocusedButton) return;
        e.preventDefault();
        this.inputEl.focus();
        this.insertAtCursor(e.key);
        this.sound.playKey(e.key, this.activeTheme, this.speakKeys);
      }
    });
  }

  private handleTopAction(action: string): void {
    switch (action) {
      case 'toggle-mode': {
        const order: CalcMode[] = ['std', 'sci', 'dev'];
        this.mode = order[(order.indexOf(this.mode) + 1) % order.length];
        this.renderKeypads();
        this.pushLog(`[MODE] Переключено в режим ${this.mode.toUpperCase()}.`);
        this.updateView();
        break;
      }
      case 'toggle-angle':
        this.angleMode = this.angleMode === 'deg' ? 'rad' : 'deg';
        this.pushLog(`[ANGLE] Единицы углов: ${this.angleMode.toUpperCase()}.`);
        this.updateView();
        break;
      case 'toggle-turbo':
        this.turboMode = !this.turboMode;
        this.pushLog(
          this.turboMode
            ? '[TURBO] Задержки позора отключены. Считаем мгновенно, но всё ещё громко!'
            : '[SHOW] Включены драматические задержки при вычислении.'
        );
        this.updateView();
        break;
      case 'toggle-crt':
        this.crtEnabled = !this.crtEnabled;
        document.body.classList.toggle('crt-on', this.crtEnabled);
        this.updateView();
        break;
      case 'toggle-bgm':
        this.bgmEnabled = !this.bgmEnabled;
        if (this.bgmEnabled && !this.sound.isMuted()) {
          this.sound.startKeygenBgm();
          this.pushLog('[BGM] 8-битный кейген-музон запущен!');
        } else {
          this.sound.stopBgm();
          this.pushLog('[BGM] Чиптюн-фон остановлен.');
        }
        this.updateView();
        break;
      case 'toggle-voice':
        this.sound.setVoiceEnabled(!this.sound.isVoiceEnabled());
        this.speakKeys = this.sound.isVoiceEnabled();
        this.pushLog(`[TTS] Озвучка голосом: ${this.sound.isVoiceEnabled() ? 'ВКЛ' : 'ВЫКЛ'}.`);
        this.updateView();
        break;
      case 'mute-btn':
        if (this.sound.isMuted()) {
          this.sound.setMuted(false);
          if (this.bgmEnabled) this.sound.startKeygenBgm();
          this.pushLog('[AUDIO] ЗВУК СНОВА НА МАКСИМУМЕ! Наслаждайтесь!');
          this.sound.speak('Я вернулся! Поехали позориться дальше!', this.activeTheme);
          this.updateView();
        } else {
          this.openMuteModal();
        }
        break;
    }
  }

  private handleKeyAction(action: string): void {
    switch (action) {
      case 'clear':
        this.inputEl.value = '';
        this.canChainAns = false;
        this.lastResultStr = '0';
        this.lastHeadline = 'ЛЕНТА ОЧИЩЕНА. УЛИКИ УНИЧТОЖЕНЫ.';
        this.isErrorHeadline = false;
        this.mood = 'idle';
        this.sound.playClear();
        this.updateView();
        break;
      case 'backspace':
        this.inputEl.value = this.inputEl.value.slice(0, -1);
        this.sound.playBackspace(this.activeTheme);
        break;
      case 'mc':
        this.mem = 0;
        this.pushLog('[MEM] Память обнулена (MC).');
        this.updateView();
        break;
      case 'mr':
        this.insertAtCursor(String(this.mem));
        this.sound.playKey('M', this.activeTheme, false);
        break;
      case 'm+':
        this.mem += this.ans;
        this.pushLog(`[MEM] M+ => в памяти ${formatResult(this.mem)}.`);
        this.updateView();
        break;
      case 'm-':
        this.mem -= this.ans;
        this.pushLog(`[MEM] M- => в памяти ${formatResult(this.mem)}.`);
        this.updateView();
        break;
      case 'eval':
        void this.executeInput();
        break;
    }
  }

  private openMuteModal(): void {
    this.muteModalEl.classList.remove('hidden');
    this.muteInputEl.value = '';
    this.muteHintEl.textContent = '';
    this.muteInputEl.focus();
    this.sound.speak('Ага! Стесняешься?! Напиши что ты стесняешься!', this.activeTheme);
  }

  private closeMuteModal(): void {
    this.muteModalEl.classList.add('hidden');
    this.inputEl.focus();
  }

  private confirmMute(): void {
    const val = this.muteInputEl.value.trim().toLowerCase();
    if (val === 'я стесняюсь') {
      this.sound.setMuted(true);
      this.cringeMeter = Math.min(100, this.cringeMeter + 15);
      this.pushLog('[MUTE] Звук выключен. Засчитано +15% к позору за трусость.');
      this.closeMuteModal();
      this.updateView();
    } else {
      this.muteHintEl.textContent = 'Неверно! Введи ровно: я стесняюсь';
      this.sound.playAlarm();
    }
  }

  private insertAtCursor(text: string): void {
    const start = this.inputEl.selectionStart ?? this.inputEl.value.length;
    const end = this.inputEl.selectionEnd ?? this.inputEl.value.length;
    const val = this.inputEl.value;
    const effective = formatChainedInsert(val, text, this.canChainAns);
    this.inputEl.value = val.slice(0, start) + effective + val.slice(end);
    const pos = start + effective.length;
    this.inputEl.setSelectionRange(pos, pos);
  }

  private stepHistory(dir: number): void {
    if (this.history.length === 0) return;
    if (dir > 0) {
      this.historyCursor = Math.min(this.history.length - 1, this.historyCursor + 1);
    } else {
      this.historyCursor = Math.max(-1, this.historyCursor - 1);
    }
    if (this.historyCursor === -1) {
      this.inputEl.value = '';
    } else {
      const item = this.history[this.history.length - 1 - this.historyCursor];
      this.inputEl.value = item.expr;
    }
  }

  private cycleTheme(): void {
    const order: ThemeChoice[] = ['1c', 'keygen', 'casino', 'kawaii', 'chaos'];
    const next = order[(order.indexOf(this.themeChoice) + 1) % order.length];
    this.setThemeChoice(next);
  }

  private setThemeChoice(choice: ThemeChoice): void {
    this.themeChoice = choice;
    if (choice === 'chaos') {
      const next = pickRandomTheme(this.activeTheme);
      this.applyTheme(next, true);
      this.pushLog('[CHAOS] Включён режим ХАОС: тема меняется после каждого "="!');
    } else {
      this.applyTheme(choice, true);
    }
    this.updateView();
  }

  private applyTheme(id: ThemeId, logBoot: boolean): void {
    this.activeTheme = id;
    document.body.setAttribute('data-theme', id);
    const metaColors: Record<ThemeId, string> = {
      '1c': '#081542',
      keygen: '#030904',
      casino: '#150312',
      kawaii: '#130e1a'
    };
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', metaColors[id]);
    if (logBoot) {
      const cfg = THEMES[id];
      this.pushLog(`[THEME] Активирована тема: ${cfg.name}`);
      this.sound.speak(`Тема ${cfg.name}`, id);
    }
  }

  private tryHandleCommand(raw: string): boolean {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return true;

    if (cmd === 'help') {
      this.pushLog('[HELP] Вводи математику (2+2*2, sin(30), 0xFF) или команды: theme 1c|keygen|casino|kawaii|chaos, mode std|sci|dev, deg, rad, clear, mute, unmute, whoami');
      this.lastHeadline = 'СПРАВКА ВЫВЕДЕНА В ЛОГ СВЕРХУ.';
      this.isErrorHeadline = false;
      this.updateView();
      return true;
    }
    if (cmd === 'clear') {
      this.history = [];
      this.logs = [...THEMES[this.activeTheme].bootLogs];
      this.sound.playClear();
      this.updateView();
      return true;
    }
    if (cmd === 'whoami') {
      this.pushLog('[WHOAMI] Ты — пользователь 150-мегабайтного калькулятора. Держись там.');
      this.sound.speak('Ты пользователь стопятидесятимегабайтного калькулятора!', this.activeTheme);
      this.updateView();
      return true;
    }
    if (cmd === 'sudo' || cmd.startsWith('sudo ')) {
      this.pushLog('[SUDO] Пользователю без счётов в правах root отказано. Бухгалтерия следит!');
      this.sound.playSadTrombone();
      this.updateView();
      return true;
    }
    if (cmd === 'deg' || cmd === 'rad') {
      this.angleMode = cmd;
      this.pushLog(`[ANGLE] Переключено на ${cmd.toUpperCase()}.`);
      this.updateView();
      return true;
    }
    if (cmd === 'mute') {
      this.openMuteModal();
      return true;
    }
    if (cmd === 'unmute') {
      this.sound.setMuted(false);
      this.pushLog('[AUDIO] Звук включён!');
      this.updateView();
      return true;
    }
    if (cmd.startsWith('theme ')) {
      const arg = cmd.slice(6).trim() as ThemeChoice;
      if (['1c', 'keygen', 'casino', 'kawaii', 'chaos'].includes(arg)) {
        this.setThemeChoice(arg);
      } else {
        this.pushLog('[ERR] Доступные темы: 1c, keygen, casino, kawaii, chaos.');
        this.updateView();
      }
      return true;
    }
    if (cmd.startsWith('mode ')) {
      const arg = cmd.slice(5).trim() as CalcMode;
      if (['std', 'sci', 'dev'].includes(arg)) {
        this.mode = arg;
        this.renderKeypads();
        this.updateView();
      } else {
        this.pushLog('[ERR] Режимы: std, sci, dev.');
        this.updateView();
      }
      return true;
    }
    return false;
  }

  private async runDramaticWait(expr: string): Promise<void> {
    if (this.turboMode) return;
    this.isComputing = true;
    this.mood = 'thinking';
    this.sound.playComputeStart(this.activeTheme);

    const stepsByTheme: Record<ThemeId, string[]> = {
      '1c': [
        `[1С] Проведение документа "${expr}"...`,
        `[1С] Сверка с налоговой базой и печать на матричном принтере...`
      ],
      keygen: [
        `[CRACK] Подбор RSA-ключа для "${expr}"... [▓▓▓░░░░░░░]`,
        `[CRACK] Взлом таблицы умножения... [▓▓▓▓▓▓▓▓▓░]`
      ],
      casino: [
        `[SLOTS] Крутим барабан для "${expr}"...`,
        `[SLOTS] Ставка принята! Почти выпало...`
      ],
      kawaii: [
        `[UWU] Думаю... подожди секундочку, ня~`,
        `[UWU] Загружаю все 180 MB мозга ради твоего примера...`
      ]
    };

    const msgs = stepsByTheme[this.activeTheme];
    this.lastHeadline = msgs[0];
    this.updateView();
    await new Promise((r) => setTimeout(r, 230));
    this.lastHeadline = msgs[1];
    if (this.activeTheme === 'casino') {
      this.lastResultStr = `${Math.floor(Math.random() * 900 + 100)}`;
    }
    this.updateView();
    await new Promise((r) => setTimeout(r, 240));
    this.isComputing = false;
  }

  private async executeInput(): Promise<void> {
    if (this.isComputing) return;
    const raw = this.inputEl.value.trim();
    if (!raw) return;

    if (this.tryHandleCommand(raw)) {
      this.inputEl.value = '';
      return;
    }

    this.historyCursor = -1;
    await this.runDramaticWait(raw);

    if (this.themeChoice === 'chaos') {
      this.applyTheme(pickRandomTheme(this.activeTheme), false);
    }

    try {
      const value = evaluateExpression(raw, {
        ans: this.ans,
        mem: this.mem,
        angleMode: this.angleMode
      });
      this.ans = value;
      this.canChainAns = true;
      const formatted = formatResult(value);
      const reaction = evaluateResultCringe(raw, value, formatted, this.activeTheme);

      this.lastResultStr = formatted;
      this.lastHeadline = reaction.headline;
      this.isErrorHeadline = false;
      this.mood = reaction.mood;
      this.cringeMeter = Math.min(100, this.cringeMeter + reaction.cringeDelta);
      if (reaction.achievement) {
        this.achievements.add(reaction.achievement);
      }

      reaction.logLines.forEach((line) => this.pushLog(line));
      this.history.push({
        expr: raw,
        result: formatted,
        receiptLines: reaction.receiptLines
      });

      this.sound.playResult(this.activeTheme, reaction.specialEffect, reaction.mood === 'shame');
      this.sound.speak(reaction.voiceText, this.activeTheme);
    } catch (e) {
      this.canChainAns = false;
      const err = e instanceof CalcError ? e : new CalcError('SYNTAX', String(e));
      const reaction = evaluateErrorCringe(raw, err, this.activeTheme);

      this.lastResultStr = err.code.startsWith('DIV_ZERO') ? 'ERR/0' : 'ERR';
      this.lastHeadline = reaction.headline;
      this.isErrorHeadline = true;
      this.mood = reaction.mood;
      this.cringeMeter = Math.min(100, this.cringeMeter + reaction.cringeDelta);
      if (reaction.achievement) {
        this.achievements.add(reaction.achievement);
      }

      reaction.logLines.forEach((line) => this.pushLog(line));
      this.history.push({
        expr: raw,
        result: this.lastResultStr,
        receiptLines: reaction.receiptLines,
        isError: true
      });

      if (reaction.specialEffect === 'alarm') {
        document.body.classList.remove('alarm-flash');
        void document.body.offsetWidth;
        document.body.classList.add('alarm-flash');
      }

      this.sound.playResult(this.activeTheme, reaction.specialEffect, reaction.mood === 'shame');
      this.sound.speak(reaction.voiceText, this.activeTheme);
    }

    this.inputEl.value = '';
    this.updateView();
  }

  private pushLog(line: string): void {
    this.logs.push(line);
    if (this.logs.length > 40) {
      this.logs.shift();
    }
  }

  private updateView(): void {
    const cfg = THEMES[this.activeTheme];

    this.root.querySelector('#tty-app-title')!.textContent = `[tty1] ${cfg.name.toUpperCase()} — POZOR-CALC`;
    this.root.querySelector('#tty-ram-pill')!.textContent = `RAM: ${this.getRamString()}`;
    this.root.querySelector('#tty-theme-badge')!.textContent = cfg.badge;
    this.root.querySelector('#tty-prompt-label')!.textContent = cfg.prompt;

    this.root.querySelectorAll<HTMLElement>('[data-theme-pick]').forEach((el) => {
      el.classList.toggle('active', el.dataset.themePick === this.themeChoice);
    });

    const modeBtn = this.root.querySelector('[data-action="toggle-mode"]')!;
    modeBtn.textContent = `[F3] РЕЖИМ: ${this.mode.toUpperCase()}`;

    const angleBtn = this.root.querySelector('[data-action="toggle-angle"]')!;
    angleBtn.textContent = `УГЛЫ: ${this.angleMode.toUpperCase()}`;

    const turboBtn = this.root.querySelector('[data-action="toggle-turbo"]')!;
    turboBtn.textContent = this.turboMode ? '[F4] ТУРБО: ВКЛ' : '[F4] ШОУ: ВКЛ';
    turboBtn.classList.toggle('active', this.turboMode);

    this.root.querySelector('[data-action="toggle-crt"]')!.classList.toggle('active', this.crtEnabled);

    const bgmBtn = this.root.querySelector('[data-action="toggle-bgm"]')!;
    bgmBtn.classList.toggle('active', this.bgmEnabled && !this.sound.isMuted());

    const voiceBtn = this.root.querySelector('[data-action="toggle-voice"]')!;
    voiceBtn.textContent = `ГОЛОС: ${this.sound.isVoiceEnabled() ? 'ВКЛ' : 'ВЫКЛ'}`;
    voiceBtn.classList.toggle('active', this.sound.isVoiceEnabled());

    const muteBtn = this.root.querySelector('[data-action="mute-btn"]')!;
    muteBtn.textContent = this.sound.isMuted() ? '[F8] ЗВУК: ТИХОНЯ' : '[F8] ЗВУК: ОРУ';
    muteBtn.classList.toggle('danger', !this.sound.isMuted());

    // Cringe meter
    const filled = Math.round(this.cringeMeter / 10);
    const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);
    this.root.querySelector('#tty-cringe-bar')!.textContent = `ПОЗОР: [${bar}] ${this.cringeMeter}%`;

    // Logs
    const logStrip = this.root.querySelector('#tty-log-strip')!;
    logStrip.innerHTML = this.logs
      .slice(-4)
      .map((l, idx, arr) => `<div class="tty-log-line ${idx === arr.length - 1 ? 'latest' : ''}">${this.escapeHtml(l)}</div>`)
      .join('');
    logStrip.scrollTop = logStrip.scrollHeight;

    // Memory / ANS
    this.root.querySelector('#tty-mem-badge')!.textContent = `M = ${formatResult(this.mem)} | ANS = ${formatResult(this.ans)}`;

    // History
    const histEl = this.root.querySelector('#tty-history')!;
    if (this.history.length === 0) {
      histEl.innerHTML = `<div style="opacity:0.65;">Лента пуста. Начни считать, чтобы опозориться...</div>`;
    } else {
      histEl.innerHTML = this.history
        .map((h) => {
          const receipt = h.receiptLines
            ? `<pre class="tty-hist-receipt">${this.escapeHtml(h.receiptLines.join('\n'))}</pre>`
            : '';
          return `
            <div class="tty-hist-item" data-hist-expr="${this.escapeHtml(h.expr)}">
              <div><b>${this.escapeHtml(h.expr)}</b> = <span style="color:${h.isError ? 'var(--danger)' : 'var(--accent)'}">${this.escapeHtml(h.result)}</span></div>
              ${receipt}
            </div>
          `;
        })
        .join('');
      histEl.scrollTop = histEl.scrollHeight;
    }

    // Display
    const headlineEl = this.root.querySelector('#tty-headline')!;
    headlineEl.textContent = this.lastHeadline;
    headlineEl.classList.toggle('is-error', this.isErrorHeadline);

    this.root.querySelector('#tty-ascii-result')!.textContent = renderAsciiBig(this.lastResultStr);
    this.root.querySelector('#tty-exact-val')!.textContent = `ТОЧНО: ${this.lastResultStr}`;

    // Mascot
    this.root.querySelector('#tty-mascot-title')!.textContent = cfg.name.toUpperCase();
    this.root.querySelector('#tty-mood-tag')!.textContent = `MOOD: ${this.mood.toUpperCase()}`;
    this.root.querySelector('#tty-mascot')!.textContent = cfg.mascots[this.mood];

    // Dev bases
    const dev = formatDevBases(this.ans);
    this.root.querySelector('#tty-dev-panel')!.innerHTML = `
      <div class="tty-dev-row"><span>DEC:</span><span>${dev.dec}</span></div>
      <div class="tty-dev-row"><span>HEX:</span><span>${dev.hex}</span></div>
      <div class="tty-dev-row"><span>BIN:</span><span>${dev.bin}</span></div>
      <div class="tty-dev-row"><span>OCT:</span><span>${dev.oct}</span></div>
      ${dev.note ? `<div style="opacity:0.7;font-size:11px;">${dev.note}</div>` : ''}
    `;

    // Achievements
    this.root.querySelector('#tty-ach-count')!.textContent = `${this.achievements.size} / ${TOTAL_ACHIEVEMENTS}`;
    const badgesEl = this.root.querySelector('#tty-badges')!;
    if (this.achievements.size > 0) {
      badgesEl.innerHTML = Array.from(this.achievements)
        .map((a) => `<span class="tty-badge">★ ${this.escapeHtml(a)}</span>`)
        .join('');
    }
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
