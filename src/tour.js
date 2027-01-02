/*
 * A hands-on guide: a small card that asks for one thing at a time, and a ring
 * around the control (or the patch of ground) it is about. The page stays fully
 * usable underneath. Doing the thing turns the card into a short "what you're
 * looking at", and the person moves on when they're ready.
 *
 * step: {
 *   title, body          what to do (body is html, or () => html)
 *   target               selector or () => Element | {left, top, width, height}
 *   done                 () => bool: they did it. Steps without one are just read.
 *   after                {title, body, enter} shown once done; without it the guide moves straight on
 *   auto                 () => void: does it for them ("Do it for me")
 *   skip                 label for moving on without doing it (optional steps)
 *   actions              [{label, solid, run}] instead of the Next button
 *   enter                () => void: gets the screen ready
 *   avoid                selectors the card shouldn't cover
 *   over                 selector of a full-screen window this step happens inside
 * }
 */
const PHONE = 1020;   // the width where the app switches to its phone layout

export class Tour {
  /* blocked(step) says when a window is open that the guide should wait behind;
     watch() runs on every tick and may end the guide */
  constructor({ blocked, watch }) {
    this.blocked = blocked || (() => false);
    this.watch = watch || (() => {});
    this.i = -1;
    this.timer = 0;
    this.#build();
  }
  get active() { return this.i >= 0; }

  start(steps, { label = '', onEnd } = {}) {
    if (this.active) this.end(false);
    this.steps = steps;
    this.label = label;
    this.onEnd = onEnd || (() => {});
    document.body.classList.add('touring');
    this.#go(0);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.#poll(), 200);
    window.addEventListener('resize', this.onResize = () => this.#place());
  }
  end(finished = false) {
    if (!this.active) return;
    this.i = -1;
    clearInterval(this.timer);
    window.removeEventListener('resize', this.onResize);
    this.card.hidden = true;
    document.body.classList.remove('touring');
    this.ring.hidden = true;
    this.onEnd(finished);
  }
  next() { this.i + 1 < this.steps.length ? this.#go(this.i + 1) : this.end(true); }
  back() { if (this.i > 0) this.#go(this.i - 1); }

  // ---- internals
  #build() {
    const card = document.createElement('section');
    card.id = 'coach';
    card.className = 'panel';
    card.hidden = true;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Tutorial');
    card.innerHTML = `<div class="hd"><span class="eyebrow part"></span><span class="count num"></span>
        <button class="x" aria-label="End the tutorial" title="End the tutorial">×</button></div>
      <div class="dots" aria-hidden="true"></div>
      <div class="say" aria-live="polite"><h3></h3><div class="bd"></div></div>
      <div class="ft"></div>`;
    document.body.appendChild(card);
    card.querySelector('.x').onclick = () => this.end(false);
    card.querySelector('.ft').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'back') this.back();
      else if (act === 'next') this.next();
      else if (act === 'auto') { this.did = true; this.steps[this.i].auto(); this.#poll(); }
      else if (act) this.steps[this.i].actions[+act].run();
    });
    this.card = card;
    const ring = document.createElement('div');
    ring.id = 'coachring';
    ring.hidden = true;
    document.body.appendChild(ring);
    this.ring = ring;
  }
  #go(i) {
    this.i = i;
    this.phase = 'do';
    this.did = false;
    this.steps[i].enter?.();
    this.#draw();
  }
  #draw() {
    const s = this.steps[this.i], c = this.card, after = this.phase === 'after', say = after ? s.after : s;
    const text = typeof say.body === 'function' ? say.body() : say.body;
    c.classList.toggle('did', after);
    c.querySelector('.part').textContent = this.label;
    c.querySelector('.count').textContent = `${this.i + 1} of ${this.steps.length}`;
    c.querySelector('.dots').innerHTML = this.steps.map((_, k) => `<i class="${k < this.i || (after && k === this.i) ? 'past' : k === this.i ? 'on' : ''}"></i>`).join('');
    c.querySelector('h3').innerHTML = (after ? '<i class="tick" aria-hidden="true">✓</i>' : '') + say.title;
    this.text = text;
    c.querySelector('.bd').innerHTML = text;
    const last = this.i === this.steps.length - 1;
    const btn = (act, label, cls) => `<button class="btn ${cls}" data-act="${act}">${label}</button>`;
    let b = this.i > 0 && !s.actions ? btn('back', 'Back', 'ghost') : '';
    b += '<span class="grow"></span>';
    if (s.actions) b = s.actions.map((a, k) => btn(k, a.label, a.solid ? 'solid' : '')).join('');
    else if (after || !s.done) b += btn('next', last ? 'Finish' : 'Next', 'solid');
    else if (s.skip) b += btn('next', s.skip, '');
    else if (s.auto) b += btn('auto', 'Do it for me', '');
    c.querySelector('.ft').innerHTML = b;
    c.classList.toggle('ends', !!s.actions);
    this.#place();
  }
  /* what the step points at, on screen */
  #target() {
    const s = this.steps[this.i];
    if (this.phase === 'after' || !s.target) return null;
    const el = typeof s.target === 'function' ? s.target() : document.querySelector(s.target);
    if (!el) return null;
    if (!(el instanceof Element)) return { spot: true, r: el };
    const r = visibleRect(el);
    return r && { r };
  }
  #place() {
    if (!this.active) return;
    const s = this.steps[this.i], c = this.card, off = this.blocked(s);
    c.hidden = off;
    if (off) { this.ring.hidden = true; return; }
    const t = this.#target(), pad = t?.spot ? 0 : 5;
    this.ring.hidden = !t;
    this.ring.classList.toggle('spot', !!t?.spot);
    if (t) Object.assign(this.ring.style, { left: t.r.left - pad + 'px', top: t.r.top - pad + 'px', width: t.r.width + pad * 2 + 'px', height: t.r.height + pad * 2 + 'px' });
    const at = this.#cardSpot(t && !t.spot ? t.r : null, s);
    c.style.left = Math.round(at.x) + 'px';
    c.style.top = Math.round(at.y) + 'px';
  }
  /* beside the control it's about, or out of the way of the yard; never on top of either */
  #cardSpot(r, s) {
    const W = innerWidth, H = innerHeight, phone = W <= PHONE, w = this.card.offsetWidth, h = this.card.offsetHeight, m = 10, g = 16;
    const keep = ['#sheetbtn', ...(s.avoid || [])].map((q) => visibleRect(document.querySelector(q))).filter(Boolean);
    const bar = phone ? visibleRect(document.querySelector('#dockbar')) : null, tools = visibleRect(document.querySelector('#top'));
    if (bar && !s.over) keep.push(bar);
    if (tools && !s.over) keep.push(tools);
    if (r) keep.push({ left: r.left - 8, top: r.top - 8, right: r.right + 8, bottom: r.bottom + 8 });
    const mid = (W - w) / 2, low = (bar && !s.over ? bar.top : H) - h - m, top = (tools ? tools.bottom : 0) + m;
    const spots = [];
    if (r && !phone) {
      const cx = r.left + r.width / 2 - w / 2, cy = r.top + r.height / 2 - h / 2;
      spots.push([r.right + g, cy], [cx, r.bottom + g], [cx, r.top - h - g], [r.left - w - g, cy]);
    }
    if (phone) spots.push([mid, low]);
    if (r && phone) spots.push([mid, r.top - h - g], [mid, r.bottom + g]);
    spots.push([mid, top], [W - w - m, top], [mid, low], [W - w - m, low], [mid, m]);
    let best = null;
    for (const [x0, y0] of spots) {
      const x = Math.max(m, Math.min(W - w - m, x0)), y = Math.max(m, Math.min(H - h - m, y0));
      const hit = keep.reduce((a, k) => a + Math.max(0, Math.min(x + w, k.right) - Math.max(x, k.left)) * Math.max(0, Math.min(y + h, k.bottom) - Math.max(y, k.top)), 0);
      if (!best || hit < best.hit - 1) best = { x, y, hit };
      if (!hit) break;
    }
    return best;
  }
  #poll() {
    if (!this.active) return;
    this.watch();
    if (!this.active) return;
    const s = this.steps[this.i];
    if (this.phase === 'do' && s.done && (s.done() || (this.did && s.after))) {
      if (!s.after) { this.next(); return; }
      this.phase = 'after';
      s.after.enter?.();
      this.#draw();
      return;
    }
    /* some steps have two halves, and say the next one as you go */
    const say = this.phase === 'after' ? s.after : s;
    if (typeof say.body === 'function' && say.body() !== this.text) this.#draw();
    else this.#place();
  }
}

function visibleRect(el) {
  const r = el?.getBoundingClientRect();
  if (!r || r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return null;
  const st = getComputedStyle(el);
  return st.visibility === 'hidden' || st.display === 'none' ? null : r;
}
