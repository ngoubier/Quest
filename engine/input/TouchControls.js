// Manette virtuelle pour écrans tactiles : croix directionnelle + boutons.
// Elle n'invente rien : elle appelle simplement input.setVirtual(action, bool).

const FONT = '"Iris Nunito",system-ui,sans-serif';
const BTN_CSS =
  'touch-action:none;user-select:none;-webkit-user-select:none;display:flex;flex-direction:column;align-items:center;' +
  `justify-content:center;border-radius:50%;font:bold 18px ${FONT};color:#fff;box-sizing:border-box;position:relative;flex-shrink:0;` +
  'text-shadow:0 1px 2px rgba(0,0,0,.45);border:3px solid rgba(255,255,255,.9);pointer-events:auto;transition:opacity .12s;' +
  'box-shadow:0 5px 0 rgba(20,8,50,.55),inset 0 3px 0 rgba(255,255,255,.3),inset 0 -6px 10px rgba(0,0,0,.18);background-color:#6a4fd0;';
const EDGE = 14; // marge autour des commandes posées sur le jeu (pixels d'écran)

export class TouchControls {
  /**
   * @param {import('./Input.js').Input} input
   * @param {object} opts
   * @param {HTMLElement} opts.parent  conteneur flex qui contient l'écran de jeu
   * @param {HTMLElement} [opts.screen] l'élément de l'écran de jeu (pour la disposition paysage)
   * @param {{action:string,label:string,color?:string,size?:number}[]} [opts.buttons]  du plus à gauche au plus à droite ; size : 1 = normal
   * @param {{action:string,label:string}[]} [opts.menu]  [gauche, droite] ; [] : aucun
   * @param {boolean} [opts.overlay]  portrait : commandes transparentes posées sur le jeu (sinon : dessous)
   * @param {(landscape:boolean)=>void} [opts.onLayout]
   *
   * Portrait : la croix à gauche, les boutons à droite, en bas de l'écran.
   * Paysage  : croix | écran | boutons — l'écran est bien plus grand.
   */
  constructor(input, { parent, screen = null, buttons, menu, overlay = false, onLayout = null } = {}) {
    this.input = input;
    this.parent = parent;
    this.screen = screen;
    this.overlay = overlay;
    this.onLayout = onLayout;
    this.buttons = new Map(); // action → bouton à l'écran
    this.shown = true;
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
      b.style.cssText += 'border-radius:12px;width:70px;height:28px;font-size:12px;border-width:2px;';
      return b;
    };

    this.left = document.createElement('div');
    this.left.style.cssText = col;
    this.left.appendChild(this._dpad());
    if (menu[0]) this.left.appendChild(small(menu[0]));

    this.right = document.createElement('div');
    this.right.style.cssText = col;
    const ab = document.createElement('div');
    ab.style.cssText = 'display:flex;gap:10px;align-items:flex-end;';
    let tallest = this.padSize;
    buttons.forEach((m, i) => {
      const b = this._button(m.action, m.label);
      if (m.color) b.style.backgroundColor = m.color;
      const sz = Math.round(this.btnSize * (m.size ?? 1));
      const lift = m.size ? (i % 2 ? 0 : Math.round(this.btnSize * 0.75)) : i % 2 ? 48 : 0;
      tallest = Math.max(tallest, sz + lift);
      b.style.cssText += `width:${sz}px;height:${sz}px;font-size:${Math.round(sz * (m.size ? 0.17 : 0.32))}px;margin-bottom:${lift}px;`;
      ab.appendChild(b);
    });
    this.right.appendChild(ab);
    if (menu[1]) this.right.appendChild(small(menu[1]));

    this.bottom = document.createElement('div');
    this.bottom.style.cssText =
      'display:flex;align-items:flex-end;justify-content:space-between;box-sizing:border-box;width:100%;flex-shrink:0;' +
      (overlay
        ? `position:absolute;left:0;bottom:0;z-index:5;pointer-events:none;padding:0 ${EDGE}px calc(${EDGE + 4}px + env(safe-area-inset-bottom, 0px));`
        : 'padding:12px 12px 16px;background:linear-gradient(#4c2fa6,#2b1757);border-top:2px solid #ffc53a;');
    this.root = this.bottom;
    /** Hauteur couverte en bas de l'écran (pixels d'écran), quand les commandes sont posées sur le jeu. */
    this.cover = tallest + EDGE + 8;

    this.layout();
    addEventListener('resize', () => this.layout());
  }

  get landscape() {
    return innerWidth > innerHeight;
  }

  /** Les commandes sont-elles posées sur l'écran de jeu en ce moment ? */
  get over() {
    return this.overlay && !this._land;
  }

  /**
   * Montre ou cache les commandes posées sur le jeu (menus, dialogues : tout se touche directement).
   * hold : bouton que le doigt garde appuyé même caché (la liste des armes s'ouvre sous le doigt, qui glisse ensuite).
   */
  show(on, { hold = null } = {}) {
    if (on === this.shown) return;
    this.shown = on;
    this._visible();
    if (on || !this.over) return;
    // Un doigt encore posé ne doit pas laisser un bouton enfoncé.
    for (const a of ['up', 'down', 'left', 'right', ...this.buttons.keys()]) if (a !== hold) this.input.setVirtual(a, false);
    for (const { el } of this.buttons.values()) el.style.filter = el.style.transform = '';
  }

  _visible() {
    const on = this.shown || !this.over;
    for (const el of [this.left, this.right]) {
      el.style.transition = 'opacity .15s';
      el.style.opacity = on ? '1' : '0';
      el.style.visibility = on ? 'visible' : 'hidden';
    }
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
    this._visible();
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

  /** Montre une image (canvas) sur un bouton ; null : le bouton disparaît (rien à utiliser). */
  setIcon(action, image) {
    const { el } = this.buttons.get(action);
    el.textContent = '';
    el.style.visibility = image ? 'inherit' : 'hidden';
    if (!image) return;
    image.style.cssText = 'width:66%;height:66%;pointer-events:none;';
    el.append(image);
  }

  /**
   * Le bouton dit ce qu'il va faire : une image (adresse), un mot dessous et une couleur.
   * signal : un seul petit bond avec un anneau, pour qu'on voie le changement ; ensuite il ne bouge plus.
   */
  setAction(action, word, src = null, { color = null, signal = false } = {}) {
    const b = this.buttons.get(action);
    if (b.word === word) return;
    b.word = word;
    const { el } = b;
    if (color) el.style.backgroundColor = color;
    el.textContent = '';
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.draggable = false;
      img.style.cssText = 'width:52%;height:52%;pointer-events:none;margin-bottom:-2px;';
      el.append(img);
    }
    const t = document.createElement('span');
    t.textContent = word;
    t.style.cssText = `pointer-events:none;line-height:1.1;${word.length > 8 ? 'font-size:.86em;' : ''}`;
    el.append(t);
    if (signal) this._signal(b, word);
  }

  /** Un bond et un anneau. Au bord d'une personne, l'action va et vient : la même n'est pas signalée deux fois de suite. */
  _signal(b, word) {
    const now = performance.now();
    const again = b.signaled === word && now - b.signaledAt < 2000;
    [b.signaled, b.signaledAt] = [word, now];
    if (again || !b.el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    b.el.animate([{ transform: 'scale(.8)' }, { transform: 'scale(1.17)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    const ring = document.createElement('span');
    ring.style.cssText = `position:absolute;inset:-3px;border-radius:50%;border:6px solid ${b.el.style.backgroundColor};outline:3px solid #fff;pointer-events:none;`;
    b.el.append(ring);
    ring.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 550, easing: 'ease-out' }).onfinish = () => ring.remove();
  }

  _dpad() {
    const size = this.padSize;
    const el = document.createElement('div');
    el.style.cssText =
      `${BTN_CSS}width:${size}px;height:${size}px;font-size:14px;color:#ffffff;border-color:rgba(255,255,255,.75);` +
      'box-shadow:0 4px 14px rgba(20,8,50,.35);background:rgba(43,23,87,.42);';
    // le rond du milieu suit le doigt
    const knob = document.createElement('span');
    knob.style.cssText =
      'position:absolute;left:30%;top:30%;width:40%;height:40%;border-radius:50%;pointer-events:none;' +
      'background:radial-gradient(circle at 35% 30%,#ffffff,#d9ccf6);box-shadow:0 3px 0 rgba(20,8,50,.4);transition:transform .06s;';
    el.appendChild(knob);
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
      marks.forEach((m, key) => (m.style.color = key === lit ? '#ffc53a' : ''));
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
      const far = Math.min(1, (r.width * 0.2) / (Math.hypot(dx, dy) || 1));
      knob.style.transform = `translate(${dx * far}px,${dy * far}px)`;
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
      knob.style.transform = '';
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
