// Manette virtuelle pour écrans tactiles : croix directionnelle + boutons.
// Elle n'invente rien : elle appelle simplement input.setVirtual(action, bool).

const BTN_CSS =
  'touch-action:none;user-select:none;-webkit-user-select:none;display:flex;align-items:center;' +
  'justify-content:center;border-radius:50%;font:bold 18px "Iris Nunito",system-ui,sans-serif;color:#fff;box-sizing:border-box;' +
  'text-shadow:0 1px 2px rgba(0,0,0,.5);border:2px solid #d8a840;' +
  'box-shadow:0 4px 0 #0c0805,inset 0 3px 0 rgba(255,255,255,.28),inset 0 -5px 8px rgba(0,0,0,.28);background-color:#4a3524;';

export class TouchControls {
  /**
   * @param {import('./Input.js').Input} input
   * @param {object} opts
   * @param {HTMLElement} opts.parent  conteneur flex qui contient l'écran de jeu
   * @param {HTMLElement} [opts.screen] l'élément de l'écran de jeu (pour la disposition paysage)
   * @param {{action:string,label:string,color?:string}[]} [opts.buttons]
   * @param {{action:string,label:string}[]} [opts.menu]  [gauche, droite]
   * @param {(landscape:boolean)=>void} [opts.onLayout]
   *
   * Portrait : écran en haut, [croix + Select]  [B A + Start] en dessous.
   * Paysage  : [croix + Select] | écran | [B A + Start] — l'écran est bien plus grand.
   */
  constructor(input, { parent, screen = null, buttons, menu, onLayout = null } = {}) {
    this.input = input;
    this.parent = parent;
    this.screen = screen;
    this.onLayout = onLayout;
    this.buttons = new Map(); // action → bouton à l'écran
    // Taille des boutons : selon l'écran (plus grands sur les grands téléphones et tablettes).
    const ref = Math.min(innerWidth, innerHeight);
    this.btnSize = Math.round(Math.min(80, Math.max(58, ref * 0.155)));
    this.padSize = Math.round(Math.min(156, Math.max(116, ref * 0.33)));
    buttons ??= [
      { action: 'secondary', label: 'B' },
      { action: 'action', label: 'A' },
    ];
    menu ??= [
      { action: 'select', label: 'Select' },
      { action: 'start', label: 'Start' },
    ];
    const col = 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;flex-shrink:0;touch-action:none;user-select:none;-webkit-user-select:none;';
    const small = (m) => {
      const b = this._button(m.action, m.label);
      b.style.cssText += 'border-radius:12px;width:70px;height:26px;font-size:12px;flex-shrink:0;';
      return b;
    };

    this.left = document.createElement('div');
    this.left.style.cssText = col;
    this.left.appendChild(this._dpad());
    this.left.appendChild(small(menu[0]));

    this.right = document.createElement('div');
    this.right.style.cssText = col;
    const ab = document.createElement('div');
    ab.style.cssText = 'display:flex;gap:8px;align-items:center;';
    buttons.forEach((m, i) => {
      const b = this._button(m.action, m.label);
      if (m.color) b.style.backgroundColor = m.color;
      const sz = this.btnSize;
      b.style.cssText += `width:${sz}px;height:${sz}px;font-size:${Math.round(sz * 0.32)}px;flex-shrink:0;margin-top:${i % 2 ? -24 : 24}px;`;
      ab.appendChild(b);
    });
    this.right.appendChild(ab);
    this.right.appendChild(small(menu[1]));

    this.bottom = document.createElement('div');
    this.bottom.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:12px 12px 16px;box-sizing:border-box;width:100%;flex-shrink:0;background:linear-gradient(#2e2016,#1b1410);border-top:2px solid #d8a840;';
    this.root = this.bottom;

    this.layout();
    addEventListener('resize', () => this.layout());
  }

  get landscape() {
    return innerWidth > innerHeight;
  }

  /** Place les commandes selon l'orientation de l'écran. */
  layout() {
    const land = this.landscape && !!this.screen;
    if (land === this._land) return;
    this._land = land;
    if (land) {
      // Marge des bords arrondis / encoche uniquement du côté extérieur.
      this.parent.style.flexDirection = 'row';
      this.left.style.paddingLeft = 'max(10px, env(safe-area-inset-left, 0px))';
      this.left.style.paddingRight = '8px';
      this.right.style.paddingLeft = '8px';
      this.right.style.paddingRight = 'max(10px, env(safe-area-inset-right, 0px))';
      this.parent.insertBefore(this.left, this.screen);
      this.parent.appendChild(this.right);
      this.bottom.remove();
    } else {
      this.parent.style.flexDirection = 'column';
      for (const el of [this.left, this.right]) el.style.paddingLeft = el.style.paddingRight = '0';
      this.bottom.appendChild(this.left);
      this.bottom.appendChild(this.right);
      this.parent.appendChild(this.bottom);
    }
    this.onLayout?.(land);
  }

  _button(action, label) {
    const el = document.createElement('div');
    this.buttons.set(action, { el, label });
    el.textContent = label;
    el.style.cssText = BTN_CSS;
    const on = (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      el.style.filter = 'brightness(1.35)';
      el.style.transform = 'translateY(3px)';
      this.input.finger = { x: e.clientX, y: e.clientY };
      this.input.setVirtual(action, true);
    };
    const off = (e) => {
      e.preventDefault();
      el.style.filter = el.style.transform = '';
      this.input.setVirtual(action, false);
    };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointermove', (e) => {
      if (this.input.virtual.has(action)) this.input.finger = { x: e.clientX, y: e.clientY };
    });
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    return el;
  }

  /** Montre une image (canvas) sur un bouton, sa lettre en petit dans le coin ; null : la lettre seule. */
  setIcon(action, image) {
    const { el, label } = this.buttons.get(action);
    el.textContent = image ? '' : label;
    if (!image) return;
    image.style.cssText = 'width:62%;height:62%;pointer-events:none;';
    const letter = document.createElement('span');
    letter.textContent = label;
    letter.style.cssText = 'position:absolute;right:-3px;bottom:-3px;width:22px;height:22px;line-height:22px;border-radius:50%;background:#1b1410;font-size:14px;text-align:center;pointer-events:none;';
    el.style.position = 'relative';
    el.append(image, letter);
  }

  _dpad() {
    const size = this.padSize;
    const el = document.createElement('div');
    el.style.cssText =
      `${BTN_CSS}width:${size}px;height:${size}px;flex-shrink:0;position:relative;font-size:14px;` +
      'color:#ffd35a;background:radial-gradient(circle,#2a1d13 0 22%,#4a3524 24%,#3a2a1c 100%);';
    // 8 flèches, dont 4 petites en diagonale ; celle qu'on suit s'allume
    const marks = new Map();
    for (const [x, y] of [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]) {
      const m = document.createElement('span');
      const diagonal = x && y;
      const far = diagonal ? 0.265 : 0.39;
      m.textContent = '▲';
      m.style.cssText =
        `position:absolute;left:${50 + x * far * 100}%;top:${50 + y * far * 100}%;line-height:1;pointer-events:none;` +
        `font-size:${diagonal ? 10 : 14}px;opacity:${diagonal ? 0.65 : 1};` +
        `transform:translate(-50%,-50%) rotate(${Math.round((Math.atan2(x, -y) * 180) / Math.PI)}deg);`;
      el.appendChild(m);
      marks.set(`${x},${y}`, m);
    }
    const dirs = ['up', 'down', 'left', 'right'];
    const set = (active) => {
      dirs.forEach((d) => this.input.setVirtual(d, active.includes(d)));
      const on = (d) => (active.includes(d) ? 1 : 0);
      const lit = `${on('right') - on('left')},${on('down') - on('up')}`;
      marks.forEach((m, key) => (m.style.color = key === lit ? '#ffffff' : ''));
    };
    const handle = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dead = r.width * 0.12;
      const active = [];
      if (Math.hypot(dx, dy) > dead) {
        // 8 directions : un axe est actif s'il représente une part suffisante du vecteur.
        if (Math.abs(dx) > Math.abs(dy) * 0.45) active.push(dx < 0 ? 'left' : 'right');
        if (Math.abs(dy) > Math.abs(dx) * 0.45) active.push(dy < 0 ? 'up' : 'down');
      }
      set(active);
    };
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture?.(e.pointerId);
      handle(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.buttons || e.pointerType === 'touch') handle(e);
    });
    const end = (e) => {
      e.preventDefault();
      set([]);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    return el;
  }

  /** Vrai sur les appareils dont le pointeur principal est un doigt. */
  static isTouchDevice() {
    return typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  }
}
