/* Set up a new property: find the house, line it up with the aerial photo,
   give it its real roof, trace what is in the yard, and build the plan.
   Nothing here guesses what the photo shows; it finds facts, snaps edges,
   and asks. The draft is kept in this browser until the yard is built. */
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./setup.css";
import { SEARCH, shortName } from "../lotmap.js";
import { IMAGERY, IMAGERY_CREDIT, buildingsNear, frame, liftPower, paintAerial, parcelAt, pickHouse, sharpest } from "./data.js";
import { LEVELS, PITCHES, area, bounds, boxCorners, centroid, clamp, distTo, edgeMap, inside, nearestOn, orientedBox, roofOf, snapOutline, splitOutline, squareUp, toBox, turn, wallAngle, widen } from "./shapes.js";
import { KINDS, TREES, buildPlan, frontBearing } from "./plan.js";

const KEY = "yard-shade-studio:setup";
const STEPS = ["Find", "Line up", "House", "Yard", "Finish"];
const GOLD = "#F2C94C", BLUE = "#8FD3F0", RED = "#FF9F7A", GREEN = "#B6E38A";
const esc = s=>String(s).replace(/[&<>"']/g, c=>({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const dirName = deg=>["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][Math.round(deg/45)%8];
const copy = v=>JSON.parse(JSON.stringify(v));
const shift = (pts, dx, dy)=>pts.map(p=>({x:p.x + dx, y:p.y + dy}));
const blank = ()=>({v:1, step:0, label:"", o:null, pin:null, house:null, lot:null, lotFrom:"", sections:[], front:null, items:[], none:{}, bright:.35, n:1});
/* little roofs, seen from above with the ridge drawn in */
const ROOFS = {
  hip:  {label:"Hip", tip:"Slopes on all four sides", d:"M4 6h32v20H4zM4 6l10 10M4 26l10-10M36 6L26 16M36 26L26 16M14 16h12"},
  gable:{label:"Gable", tip:"Two slopes, ridge the long way", d:"M4 6h32v20H4zM4 16h32"},
  turn: {label:"Gable, turned", tip:"Two slopes, ridge the short way", d:"M4 6h32v20H4zM20 6v20"},
  flat: {label:"Flat", tip:"No slope to speak of", d:"M4 6h32v20H4zM8 10h24v12H8z"}
};

export class PropertySetup {
  /* onBuild(plan, {photos}) gets the finished yard. len(ft) and sq(ft²) write
     sizes in the person's units; fences is {key:{label}} for the style list. */
  constructor({onBuild, len, sq, fences, metric}){
    Object.assign(this, {onBuild, len, sq, fences, metric});
    this.d = blank(); this.past = []; this.near = []; this.sel = null; this.secSel = 0; this.edit = "house"; this.trace = null; this.token = 0;
    this.#dom();
  }
  #dom(){
    const el = this.el = document.createElement("div");
    el.id = "setup"; el.hidden = true;
    el.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="su-lift" color-interpolation-filters="sRGB"><feComponentTransfer>
        <feFuncR type="gamma" exponent="1"/><feFuncG type="gamma" exponent="1"/><feFuncB type="gamma" exponent="1"/></feComponentTransfer></filter></svg>
      <section role="dialog" aria-modal="true" aria-labelledby="sutitle">
      <div class="suside">
        <header><ol class="sudots">${STEPS.map((s, i)=>`<li><button type="button" data-step="${i}"><i>${i + 1}</i><span>${s}</span></button></li>`).join("")}</ol>
          <button class="ibtn" type="button" data-do="close" aria-label="Close setup"><svg class="ic"><use href="#i-close"/></svg></button></header>
        <div class="subody"></div>
        <footer><button class="btn" type="button" data-do="back">Back</button><button class="ibtn" type="button" data-do="undo" title="Undo (Ctrl+Z)" aria-label="Undo"><svg class="ic"><use href="#i-undo"/></svg></button><button class="btn solid" type="button" data-do="next">Next</button></footer>
      </div>
      <div class="sumapbox"><div class="sumap"></div>
        <label class="subright"><span>Brighten shadows</span><input type="range" min="0" max="1" step="0.05" aria-label="Brighten shadows in the photo"></label>
        <div class="sutip" hidden></div></div>
    </section>`;
    document.body.appendChild(el);
    this.body = el.querySelector(".subody"); this.tip = el.querySelector(".sutip"); this.slider = el.querySelector(".subright input");
    this.slider.addEventListener("input", ()=>{ this.d.bright = +this.slider.value; this.#lift(); this.#keep(); });
    el.addEventListener("click", e=>this.#click(e));
    el.addEventListener("input", e=>this.#input(e));
    el.addEventListener("change", e=>{ if(e.target.dataset.f) this.#commit(); });
    el.addEventListener("submit", e=>{ e.preventDefault(); this.search(e.target.q.value); });
    el.addEventListener("keydown", e=>this.#key(e));
  }
  get F(){ return this._f?.o === this.d.o ? this._f : this._f = frame(this.d.o); }
  ll(p){ const g = this.F.geo(p); return L.latLng(g.lat, g.lng); }

  /* ---------- opening, drafts, undo ---------- */
  open(at){
    this.el.hidden = false;
    this.at = at;
    if(!this.map) this.#makeMap();
    let kept = null;
    try{ kept = JSON.parse(localStorage.getItem(KEY)); }catch{ /* storage off */ }
    if(!this.d.o && kept?.v === 1 && kept.o) this.d = {...blank(), ...kept};
    this.slider.value = this.d.bright; this.#lift();
    setTimeout(()=>{ this.map.invalidateSize(); this.#frame(); if(!this.d.house) this.body.querySelector("input")?.focus(); }, 40);
    this.render();
    if(this.d.o && !this.near.length) this.#loadNear({x:0, y:0});
  }
  close(){ this.el.hidden = true; this.trace = null; }
  /* forget the draft, once its yard exists or on request */
  reset(){
    this.token++;
    clearTimeout(this.wait);
    this.d = blank(); this.past = []; this.near = []; this.nearAt = null; this.sel = null; this.secSel = 0; this.trace = null; this.msg = null;
    try{ localStorage.removeItem(KEY); }catch{ /* storage off */ }
  }
  #keep(){ try{ localStorage.setItem(KEY, JSON.stringify(this.d)); }catch{ /* storage off or full */ } }
  /* call before changing the draft */
  #mark(){ const s = JSON.stringify(this.d); if(this.past.at(-1) !== s) this.past.push(s); if(this.past.length > 80) this.past.shift(); }
  #commit(){ this.#keep(); this.render(); }
  undo(){
    if(this.trace?.pts.length){ this.trace.pts.pop(); this.#draw(); return; }
    this.trace = null;
    const now = JSON.stringify(this.d);
    let was;
    while((was = this.past.pop()) === now);
    if(!was) return;
    const step = this.d.step, bright = this.d.bright;
    this.d = {...JSON.parse(was), step, bright};
    if(step > 1 && !this.d.sections.length) this.d.step = this.d.house ? 1 : 0;
    this.sel = null; this.secSel = 0; this.msg = null;
    this.#commit();
  }

  /* ---------- the map ---------- */
  #makeMap(){
    this.map = L.map(this.el.querySelector(".sumap"), {maxZoom:22, zoomSnap:.25, doubleClickZoom:false, zoomControl:false});
    L.control.zoom({position:"topright"}).addTo(this.map);
    this.map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    this.map.createPane("photo").style.zIndex = 200;
    this.#tiles(19);
    this.map.setView([this.at?.lat ?? 46.877, this.at?.lon ?? -96.79], 16);
    this.layer = L.layerGroup().addTo(this.map);
    this.map.on("click", e=>this.#tap(e));
    this.map.on("mousemove", e=>{ if(this.trace?.pts.length){ this.trace.hover = this.#pull(this.F.ft(e.latlng)); this.paint(); } });
    this.map.on("zoomend", ()=>this.#draw());
    this.map.on("moveend", ()=>this.#wander());
  }
  #tiles(z){
    if(this.tileZ === z) return;
    this.tileZ = z;
    this.tiles?.remove();
    this.tiles = L.tileLayer(`${IMAGERY}/{z}/{y}/{x}`, {maxNativeZoom:z, maxZoom:22, pane:"photo", attribution:IMAGERY_CREDIT}).addTo(this.map);
    let ok = 0, bad = 0;
    this.tiles.on("tileload", ()=>{ ok++; }).on("tileerror", ()=>{ if(++bad === 6 && !ok) this.#say("The aerial photo can't be reached from here. Check your connection, or open the app on its own site.", true); });
  }
  #lift(){
    const g = liftPower(this.d.bright);
    this.el.querySelectorAll("#su-lift feComponentTransfer > *").forEach(n=>n.setAttribute("exponent", g));
    if(this.map) this.map.getPane("photo").style.filter = this.d.bright ? "url(#su-lift)" : "";
  }
  #frame(){
    const d = this.d, pts = d.step >= 2 && d.step < 3 && d.house ? d.house : d.lot || d.house;
    if(pts && d.o) this.map.fitBounds(L.latLngBounds(pts.map(p=>this.ll(p))).pad(d.step === 2 ? .35 : .12), {maxZoom:22, animate:false});
  }
  /* shapes and handles follow their source, so dragging one thing moves all it touches */
  #shape(get, style, {open, click} = {}){
    const lay = (open ? L.polyline : L.polygon)([], {interactive:!!click, bubblingMouseEvents:false, ...style}).addTo(this.layer);
    if(click) lay.on("click", e=>{ if(this.trace) this.#tap(e); else click(e); });
    this.live.push(()=>lay.setLatLngs(get().map(p=>this.ll(p))));
  }
  #handle(get, cls, {drag, tap, twice, html = "", size = 18, title = ""}){
    const m = L.marker([0, 0], {draggable:!!drag, keyboard:false, title, icon:L.divIcon({className:"su-h " + cls, html, iconSize:[size, size]}), zIndexOffset:cls === "corner" ? 500 : 0}).addTo(this.layer);
    let held = false, from = null;
    if(drag) m.on("dragstart", ()=>{ held = true; this.#mark(); from = {p:get(), d:copy(this.d)}; })
      .on("drag", e=>{ drag(this.F.ft(e.target.getLatLng()), from); this.paint(); })
      .on("dragend", ()=>{ held = false; this.#commit(); });
    if(tap) m.on("click", ()=>{ if(!this.trace){ this.#mark(); tap(); this.#commit(); } });
    if(twice) for(const k of ["dblclick", "contextmenu"]) m.on(k, ()=>{ this.#mark(); twice(); this.#commit(); });
    this.live.push(()=>{ if(!held) m.setLatLng(this.ll(get())); });
  }
  paint(){ for(const f of this.live) f(); this.el.querySelectorAll("[data-live]").forEach(n=>{ n.textContent = this.#live(n.dataset.live); }); }
  #live(k){
    const d = this.d;
    return k === "lot" ? d.lot ? this.sq(area(d.lot)) : "" : k === "house" ? d.house ? this.sq(area(d.house)) : "" : "";
  }
  #label(get, html, cls){
    const m = L.marker([0, 0], {interactive:false, keyboard:false, icon:L.divIcon({className:"su-label " + (cls || ""), html, iconSize:null})}).addTo(this.layer);
    this.live.push(()=>m.setLatLng(this.ll(get())));
  }
  #corners(pts, {min = 3, open = false, onMove} = {}){
    pts.forEach((p, i)=>{
      this.#handle(()=>pts[i], "corner", {title:"Drag this corner. Double-tap to remove it.",
        drag:q=>{ pts[i] = onMove ? onMove(q, i) : q; }, twice:()=>{ if(pts.length > min) pts.splice(i, 1); }});
      if(open && i === pts.length - 1) return;
      const next = ()=>pts[(i + 1)%pts.length];
      this.#handle(()=>({x:(pts[i].x + next().x)/2, y:(pts[i].y + next().y)/2}), "mid", {html:"+", size:16, title:"Add a corner", tap:()=>pts.splice(i + 1, 0, {x:(pts[i].x + next().x)/2, y:(pts[i].y + next().y)/2})});
    });
  }
  #draw(){
    if(!this.map) return;
    this.layer.clearLayers(); this.live = [];
    const d = this.d;
    if(!d.o) return;
    const step = d.step, line = (color, more)=>({color, weight:2.5, fillColor:color, fillOpacity:.1, ...more});
    if(step === 0){
      for(const b of this.near){
        if(d.house && distTo(b.pts, centroid(d.house)) < 3 && b === this.nearPick) continue;
        if(b === this.nearPick && d.house) continue;
        this.#shape(()=>b.pts, line(BLUE, {weight:2, fillOpacity:.14, dashArray:"5 4"}), {click:()=>this.choose(b)});
      }
      if(d.pin) this.#handle(()=>d.pin, "pin", {size:14, title:"Where the address search landed"});
    }
    if(d.lot) this.#shape(()=>d.lot, line(GOLD, {fillOpacity:step === 1 && this.edit === "lot" ? .1 : 0, weight:step === 1 ? 2.5 : 2}));
    if(d.house && step < 2) this.#shape(()=>d.house, line(step ? GREEN : GOLD, {weight:3, fillOpacity:step ? .05 : .25}));
    if(step === 1 && d.house){
      if(this.edit === "lot") this.#corners(d.lot);
      else {
        const c = ()=>centroid(d.house), far = ()=>{ const k = c(), r = Math.max(...d.house.map(p=>Math.hypot(p.x - k.x, p.y - k.y))) + 6, a = wallAngle(d.house); const q = turn({x:0, y:-r}, a); return {x:k.x + q.x, y:k.y + q.y}; };
        this.#handle(c, "move", {html:'<svg viewBox="0 0 16 16"><use href="#i-pan"/></svg>', size:36, title:"Drag the house",
          drag:(q, from)=>{ d.house = shift(from.d.house, q.x - from.p.x, q.y - from.p.y); }});
        this.#handle(far, "spin", {html:"⟳", size:28, title:"Turn the house",
          drag:(q, from)=>{ const k = centroid(from.d.house), a = Math.atan2(q.y - k.y, q.x - k.x) - Math.atan2(from.p.y - k.y, from.p.x - k.x); d.house = from.d.house.map(p=>turn(p, a*180/Math.PI, k)); }});
        this.#corners(d.house);
      }
    }
    if(step === 2) this.#drawHouse();
    if(step >= 3) this.#drawYard();
    this.paint();
  }
  #drawRoof(s, on){
    this.#shape(()=>boxCorners(s), {color:on ? GREEN : "#fff", weight:on ? 3 : 2, fillColor:GREEN, fillOpacity:on ? .1 : .02}, {click:()=>{ this.secSel = s.id; this.render(); }});
    if(s.roof === "flat") return;
    const W = p=>{ const q = turn(p, s.rot); return {x:s.x + q.x, y:s.y + q.y}; }, style = {color:on ? RED : "#fff", weight:on ? 2.5 : 1.5, opacity:.9};
    this.#shape(()=>roofOf(s).line.map(W), style, {open:true});
    if(s.roof === "hip"){
      const ends = k=>()=>{ const R = roofOf(s), a = R.line[k], m = k ? 1 : -1; return [-1, 1].map(n=>R.alongX ? {x:m*s.w/2, y:n*s.h/2} : {x:n*s.w/2, y:m*s.h/2}).flatMap((c, i)=>i ? [W(a), W(c)] : [W(c), W(a)]); };
      this.#shape(ends(0), {...style, weight:1.5}, {open:true}); this.#shape(ends(1), {...style, weight:1.5}, {open:true});
    }
  }
  #drawHouse(){
    const d = this.d, s = d.sections.find(q=>q.id === this.secSel);
    for(const q of d.sections) if(q !== s) this.#drawRoof(q, false);
    if(!s) return;
    this.#drawRoof(s, true);
    for(const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){
      const at = ()=>{ const q = turn({x:a*s.w/2, y:b*s.h/2}, s.rot); return {x:s.x + q.x, y:s.y + q.y}; };
      this.#handle(at, "corner", {title:"Drag to fit the roof", drag:(q, from)=>{
        const was = from.d.sections.find(z=>z.id === s.id), p = toBox(was, q), ox = -a*was.w/2, oy = -b*was.h/2;
        const x = a*Math.max(a*(p.x - ox), 4) + ox, y = b*Math.max(b*(p.y - oy), 4) + oy, c = turn({x:(x + ox)/2, y:(y + oy)/2}, s.rot);
        s.w = Math.abs(x - ox); s.h = Math.abs(y - oy); s.x = was.x + c.x; s.y = was.y + c.y;
      }});
    }
    this.#handle(()=>({x:s.x, y:s.y}), "move", {html:'<svg viewBox="0 0 16 16"><use href="#i-pan"/></svg>', size:30, title:"Drag this part of the house",
      drag:(q, from)=>{ const was = from.d.sections.find(z=>z.id === s.id); s.x = was.x + q.x - from.p.x; s.y = was.y + q.y - from.p.y; }});
    if(s.roof === "gable" || s.roof === "turn") this.#handle(()=>{ const R = roofOf(s), q = turn({x:R.line[0].x*.55 + R.line[1].x*0, y:R.line[0].y}, s.rot), v = turn({x:R.line[0].x, y:R.line[0].y*.55}, s.rot), u = R.alongX ? q : v; return {x:s.x + u.x, y:s.y + u.y}; },
      "ridge", {size:22, html:"⇕", title:"Drag the ridge onto the line in the photo", drag:q=>{ const R = roofOf(s), p = toBox(s, q), v = R.alongX ? p.y : p.x; s.ridge = Math.abs(v) < .7 ? 0 : clamp(v, -R.half*.8, R.half*.8); }});
    /* which side faces the street */
    const m = d.sections[0];
    for(const k of [0, 90, 180, 270]){
      const v = turn({x:0, y:1}, m.rot + k), on = v.x*d.front.x + v.y*d.front.y > .9;
      this.#handle(()=>{ const b = boxCorners(m), r = (k%180 ? m.w : m.h)/2 + 7; let p = {x:m.x + v.x*r, y:m.y + v.y*r}; for(let i = 0; i < 8 && d.sections.some(q=>Math.max(Math.abs(toBox(q, p).x) - q.w/2, Math.abs(toBox(q, p).y) - q.h/2) < 4); i++) p = {x:p.x + v.x*4, y:p.y + v.y*4}; return b && p; },
        "front" + (on ? " on" : ""), {size:48, html:on ? "Front" : "", title:"Make this the front", tap:()=>{ d.front = v; }});
    }
  }
  #outline(i){ return i.kind === "walk" ? widen(i.pts, i.width) : i.pts; }
  #ring(i){ const c = i.pts[0]; return Array.from({length:28}, (_, k)=>({x:c.x + i.d/2*Math.cos(k*Math.PI/14), y:c.y + i.d/2*Math.sin(k*Math.PI/14)})); }
  #drawYard(){
    const d = this.d, tr = this.trace;
    for(const s of d.sections) this.#shape(()=>boxCorners(s), {color:"#fff", weight:1.5, fillColor:"#fff", fillOpacity:.08});
    for(const i of d.items){
      const on = d.step === 3 && i.id === this.sel, K = KINDS[i.kind], style = {color:on ? GREEN : BLUE, weight:on ? 3 : 2.5, fillColor:on ? GREEN : BLUE, fillOpacity:.16};
      const click = d.step === 3 ? ()=>{ this.sel = i.id; this.render(); } : null;
      if(K.shape === "spot") this.#shape(()=>this.#ring(i), style, {click});
      else this.#shape(()=>this.#outline(i), i.kind === "fence" ? {...style, weight:on ? 5 : 4, fill:false} : style, {open:i.kind === "fence", click});
      if(!on || tr) continue;
      if(K.shape === "spot"){
        this.#handle(()=>i.pts[0], "move", {size:26, html:'<svg viewBox="0 0 16 16"><use href="#i-pan"/></svg>', title:"Drag to move", drag:q=>{ i.pts[0] = q; }});
        this.#handle(()=>({x:i.pts[0].x + i.d/2, y:i.pts[0].y}), "corner", {title:"Drag to size", drag:q=>{ i.d = clamp(2*Math.hypot(q.x - i.pts[0].x, q.y - i.pts[0].y), 2, 90); i.height = null; }});
      } else this.#corners(i.pts, {min:K.shape === "path" ? 2 : 3, open:K.shape === "path"});
    }
    if(!tr) return;
    const pts = ()=>tr.hover ? [...tr.pts, tr.hover] : tr.pts;
    this.#shape(pts, {color:GOLD, weight:3, fill:KINDS[tr.kind]?.shape !== "path", fillColor:GOLD, fillOpacity:.15, dashArray:"6 5"}, {open:pts().length < 3 || KINDS[tr.kind]?.shape === "path"});
    tr.pts.forEach((p, k)=>this.#handle(()=>p, "dot" + (k ? "" : " first"), {size:k ? 10 : 18, title:k ? "" : "Tap to close the shape", tap:null}));
    if(tr.pts.length === 2) this.#label(()=>({x:(tr.pts[0].x + tr.pts[1].x)/2, y:(tr.pts[0].y + tr.pts[1].y)/2}), this.len(Math.hypot(tr.pts[0].x - tr.pts[1].x, tr.pts[0].y - tr.pts[1].y)));
  }

  /* ---------- finding the house ---------- */
  async search(q){
    q = q.trim();
    if(!q || this.busy) return;
    /* one search a second is the address service's rule */
    const wait = (this.lastSearch || 0) + 1100 - Date.now();
    this.busy = true; this.found = null; this.#say("Looking up the address…");
    if(wait > 0) await new Promise(r=>setTimeout(r, wait));
    this.lastSearch = Date.now();
    try{
      const r = await fetch(SEARCH + "?" + new URLSearchParams({q, format:"jsonv2", limit:"6", addressdetails:"1", "accept-language":navigator.language || "en"}), {headers:{Accept:"application/json"}});
      if(!r.ok) throw new Error("HTTP " + r.status);
      const list = await r.json();
      this.busy = false;
      if(!list.length){ this.#say(`No match for “${q}”. Try the street address with the city and state, or just the street and city, then tap your house on the photo.`, true); return; }
      if(list.length === 1) await this.goTo(list[0], q); else { this.found = list; this.query = q; this.#say("Which one?"); }
    }catch(err){
      this.busy = false; console.warn("address search", err);
      this.#say(location.protocol === "file:" ? "The address search doesn't answer a page opened from a file. Use the app on its own site, or move the photo to your house and tap it." : "The address search can't be reached right now. You can also move the photo to your house and tap it.", true);
    }
  }
  async goTo(r, query){
    const exact = !!r.address?.house_number, number = (query.match(/^\s*(\d+[a-z]?)\b/i) || [])[1] || r.address?.house_number;
    this.found = null;
    this.reset();
    this.d.label = exact || !number ? shortName(r) : query.split(",")[0].trim() + ", " + shortName(r).split(", ").slice(1).join(", ");
    this.d.o = {lat:+r.lat, lon:+r.lon}; this.d.pin = {x:0, y:0}; this.nearAt = {x:0, y:0};
    this.map.setView([+r.lat, +r.lon], exact ? 20 : 18, {animate:false});
    this.render();
    await this.#loadNear({x:0, y:0}, {number, exact});
  }
  /* fetch outlines round a spot, and when `want` is given, pick the house there */
  async #loadNear(c, want){
    clearTimeout(this.wait);
    const mine = ++this.token;
    if(want) this.#say("Finding the house and the property line…");
    sharpest(this.F.geo(c)).then(z=>{ if(mine === this.token) this.#tiles(z); });
    try{
      const list = await buildingsNear(this.F, c, want?.exact === false ? 420 : 260);
      if(mine !== this.token) return;
      this.near = list; this.nearAt = c;
      if(!want){ this.#draw(); return; }
      const {house, how} = want.exact || want.number ? pickHouse(list, c, want.number) : {house:null};
      if(house && (want.exact || how === "address")) await this.choose(house, how);
      else this.#say(list.length ? "Tap your house on the photo. Buildings we know about are outlined in blue." : "No building outlines here. Draw your house yourself: it only takes a few taps.", true);
    }catch(err){
      if(mine !== this.token) return;
      console.warn("building outlines", err);
      if(want) this.#say("The building outlines can't be reached right now. You can draw your house yourself.", true);
    }
  }
  /* panning somewhere new in step one brings up the houses there */
  #wander(){
    if(this.el.hidden || this.d.step !== 0 || this.d.house || this.busy || this.map.getZoom() < 17.5) return;
    const g = this.map.getCenter();
    if(!this.d.o) this.d.o = {lat:g.lat, lon:g.lng};
    const c = this.F.ft(g);
    if(this.nearAt && Math.hypot(c.x - this.nearAt.x, c.y - this.nearAt.y) < 120) return;
    this.nearAt = c;
    clearTimeout(this.wait);
    this.wait = setTimeout(()=>{ if(!this.d.house) this.#loadNear(c); }, 500);
  }
  async choose(b, how = "tap"){
    const d = this.d, mine = ++this.token;
    this.#mark();
    this.nearPick = b;
    d.house = copy(b.pts); d.sections = []; d.items = d.items.filter(i=>!i.auto); d.snapped = false;
    d.size = {height:b.height, floors:b.floors};
    const c = centroid(d.house);
    d.lot = null; d.lotFrom = "";
    this.#say("Found the house. Looking for the property line…");
    try{ const p = await parcelAt(this.F, c); if(mine !== this.token) return; if(p && area(p.pts) < 400000 && bounds(p.pts).w < 880 && bounds(p.pts).h < 880){ d.lot = p.pts; d.lotFrom = p.label; } }
    catch(err){ if(mine !== this.token) return; console.warn("property line", err); }
    if(!d.lot){
      /* a plain lot round the house, to drag into place */
      const q = orientedBox(d.house), deep = q.w < q.h;
      d.lot = boxCorners({...q, w:Math.max(70, q.w + (deep ? 24 : 60)), h:Math.max(70, q.h + (deep ? 60 : 24))}); d.lotFrom = "";
    }
    /* the address pin sits toward the street */
    const a = wallAngle(d.house), to = {x:(d.pin?.x ?? 0) - c.x, y:(d.pin?.y ?? 0) - c.y};
    d.front = [0, 90, 180, 270].map(k=>turn({x:0, y:1}, a + k)).sort((p, q)=>(q.x*to.x + q.y*to.y) - (p.x*to.x + p.y*to.y))[0];
    /* other buildings on the lot are probably sheds: offer them, don't ask twice */
    for(const s of this.near){
      const k = centroid(s.pts);
      if(s !== b && s.area > 40 && s.area < 2500 && d.lotFrom && inside(d.lot, k.x, k.y)) d.items.push({id:d.n++, kind:"shed", pts:copy(s.pts), height:s.area > 320 ? 14 : 10, auto:true});
    }
    this.msg = null;
    this.#say((how === "nearest" ? "This is the closest house to the address. " : "") + "Is this your house? If not, tap the right one.");
    this.#commit(); this.#frame();
  }
  /* slide the outline onto the roof in the photo */
  async snap(quiet){
    const d = this.d, mine = ++this.token;
    this.#say("Lining the outline up with the roof…");
    const b = bounds(d.house), pad = 20, k = Math.min(3.2, 620/Math.max(b.w + pad*2, b.h + pad*2)), cv = document.createElement("canvas");
    cv.width = Math.round((b.w + pad*2)*k); cv.height = Math.round((b.h + pad*2)*k);
    const g = cv.getContext("2d", {willReadFrequently:true}), px = p=>[(p.x - b.x0 + pad)*k, (p.y - b.y0 + pad)*k];
    const c = [[b.x0 - pad, b.y0 - pad], [b.x1 + pad, b.y0 - pad], [b.x1 + pad, b.y1 + pad], [b.x0 - pad, b.y1 + pad]].map(([x, y])=>this.F.geo({x, y}));
    let r = null;
    try{
      const z = Math.min(20, await sharpest(this.F.geo(centroid(d.house))));
      if(await paintAerial(g, c, q=>px(this.F.ft(q)), z)) r = snapOutline(edgeMap(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height), d.house, px, 1/k);
    }catch(err){ console.warn("line up", err); }
    if(mine !== this.token) return;
    this.#mark();
    d.snapped = true;
    const far = r ? Math.hypot(r.dx, r.dy) : 0;
    if(!r) this.#say("The photo couldn't be read here. Drag the house onto the roof yourself.", true);
    else if(!r.sure){ this.#say("The roof's edges are hard to make out here, so the house hasn't moved. Drag it onto the roof yourself.", true); }
    else {
      const mid = centroid(d.house);
      d.house = d.house.map(p=>{ const q = turn(p, r.rot, mid); return {x:q.x + r.dx, y:q.y + r.dy}; });
      this.#say(far < .6 ? "The outline already sits on the roof. Drag it if it looks off." : `Moved the outline ${this.len(far)} to sit on the roof. Drag it if it looks off.`);
    }
    this.#commit();
    return r;
  }

  /* ---------- tracing ---------- */
  #pull(p){
    const d = this.d, tr = this.trace, K = KINDS[tr.kind], near = 9*this.#ftPx();
    for(const q of tr.pts) if(Math.hypot(p.x - q.x, p.y - q.y) < near) return {...q};
    /* corners first, then lines: the lot for fences, walls for anything against the house */
    const houses = d.sections.map(boxCorners), sets = tr.kind === "fence" ? [d.lot, ...houses] : tr.kind === "house" ? [] : ["deck", "patio", "planting", "walk"].includes(tr.kind) ? houses : [];
    for(const s of sets) for(const q of s) if(Math.hypot(p.x - q.x, p.y - q.y) < near) return {...q};
    for(const s of sets){ let b = null; s.forEach((a, i)=>{ const q = nearestOn(a, s[(i + 1)%s.length], p); if(!b || q.d < b.d) b = q; }); if(b.d < near*.8) return {x:b.x, y:b.y}; }
    const last = tr.pts.at(-1);
    if(last && (K?.square || tr.kind === "house")){
      const prev = tr.pts.at(-2), side = prev ? Math.atan2(last.y - prev.y, last.x - prev.x)*180/Math.PI : null;
      return squareUp(last, p, side == null ? d.sections[0] ? [d.sections[0].rot] : [] : [side]);
    }
    return p;
  }
  #ftPx(){ const a = this.map.containerPointToLatLng([0, 0]), b = this.map.containerPointToLatLng([10, 0]), p = this.F.ft(a), q = this.F.ft(b); return Math.hypot(p.x - q.x, p.y - q.y)/10; }
  #tap(e){
    const tr = this.trace, d = this.d;
    if(!tr){
      if(d.step === 3 && this.sel != null){ this.sel = null; this.render(); }
      return;
    }
    const p = this.#pull(this.F.ft(e.latlng));
    if(KINDS[tr.kind]?.shape === "spot"){
      const last = d.items.findLast(i=>i.kind === tr.kind);
      this.#mark(); d.none[tr.kind] = false;
      d.items.push({id:d.n++, kind:tr.kind, pts:[p], tree:last?.tree || KINDS.tree.tree, d:last?.d || KINDS.tree.d});
      tr.count = (tr.count || 0) + 1; this.sel = d.n - 1;
      this.#commit(); return;
    }
    const first = tr.pts[0];
    if(first && tr.pts.length > 2 && p.x === first.x && p.y === first.y){ this.finishTrace(); return; }
    if(tr.pts.some(q=>q.x === p.x && q.y === p.y)){ if(KINDS[tr.kind]?.shape === "path" && tr.pts.length > 1) this.finishTrace(); return; }
    tr.pts.push(p); tr.hover = null;
    this.render();
  }
  startTrace(kind){
    if(kind === "house" && !this.d.o){ const g = this.map.getCenter(); this.d.o = {lat:g.lat, lon:g.lng}; }
    this.trace = {kind, pts:[], hover:null}; this.sel = null; this.msg = null;
    this.render();
  }
  finishTrace(){
    const tr = this.trace, K = KINDS[tr?.kind], d = this.d;
    if(!tr) return;
    const least = K?.shape === "path" ? 2 : 3;
    if(K?.shape !== "spot"){
      if(tr.pts.length < least){ this.trace = null; this.render(); return; }
      if(tr.kind === "house"){ this.trace = null; this.nearPick = null; this.choose({pts:tr.pts, height:null, floors:null}, "drawn"); return; }
      this.#mark();
      const {label, ask, how, shape, square, tree, d:dia, ...own} = K, last = d.items.findLast(i=>i.kind === tr.kind);
      d.items.push({id:d.n++, kind:tr.kind, pts:tr.pts, ...own, ...(last?.style ? {style:last.style, height:last.height} : {})});
      d.none[tr.kind] = false;
      this.sel = d.n - 1;
    }
    this.trace = null;
    this.#commit();
  }

  /* ---------- steps ---------- */
  go(step){
    const d = this.d;
    step = clamp(step, 0, STEPS.length - 1);
    if(step > 0 && !d.house) return;
    if(this.trace) this.finishTrace();
    const was = d.step;
    d.step = step; this.msg = null; this.sel = null;
    if(step === 1){ this.edit = "house"; if(!d.snapped){ this.render(); this.#frame(); this.snap(); return; } }
    if(step > 1){
      const sig = d.house.map(p=>p.x.toFixed(1) + p.y.toFixed(1)).join();
      if(!d.sections.length || d.cut !== sig){ this.#mark(); this.#cut(); d.cut = sig; }
      if(!d.sections.some(s=>s.id === this.secSel)) this.secSel = d.sections[0].id;
    }
    this.#keep(); this.render();
    if(was !== step) this.#frame();
  }
  #cut(){
    const d = this.d, h = d.size?.height, f = d.size?.floors;
    /* the recorded height is the top of the roof; take the roof off it */
    const level = f ? f >= 3 ? "three" : f === 2 ? "two" : "one" : h ? h > 33 ? "three" : h > 21 ? "two" : h > 17 ? "split" : "one" : "one";
    d.knownLevel = !!(f || h);
    d.sections = splitOutline(d.house).map(s=>({id:d.n++, ...s, roof:"hip", ridge:0, level, pitch:"medium", garage:false}));
    const a = d.sections[0];
    d.front = [0, 90, 180, 270].map(k=>turn({x:0, y:1}, a.rot + k)).sort((p, q)=>(q.x*d.front.x + q.y*d.front.y) - (p.x*d.front.x + p.y*d.front.y))[0];
    this.secSel = a.id;
  }
  #say(text, warn){ this.msg = {text, warn}; this.render(); }
  render(){
    const d = this.d, el = this.el;
    el.dataset.step = d.step;
    el.classList.toggle("tracing", !!this.trace);
    el.querySelectorAll(".sudots li").forEach((li, i)=>{ li.className = i === d.step ? "on" : i < d.step ? "past" : ""; li.firstChild.disabled = i > 0 && !d.house; li.firstChild.setAttribute("aria-current", i === d.step ? "step" : "false"); });
    const keep = this.body.scrollTop, typed = this.body.querySelector('input[name="q"]')?.value, focus = document.activeElement?.dataset?.f || (document.activeElement?.name === "q" ? "q" : null);
    this.body.innerHTML = [this.#find, this.#lineUp, this.#house, this.#yard, this.#finish][d.step].call(this);
    this.body.scrollTop = this.drawn === d.step ? keep : 0; this.drawn = d.step;
    const q = this.body.querySelector('input[name="q"]');
    if(q) q.value = typed ?? d.label;
    if(focus) (focus === "q" ? q : this.body.querySelector(`[data-f="${focus}"]`))?.focus({preventScroll:true});
    const back = el.querySelector('[data-do="back"]'), next = el.querySelector('[data-do="next"]');
    back.hidden = d.step === 0; next.disabled = !d.house || !d.lot;
    next.textContent = ["Yes, line it up", "Looks right", "On to the yard", "Done tracing", "Build my yard"][d.step];
    el.querySelector('[data-do="undo"]').disabled = !this.past.length && !this.trace?.pts.length;
    this.tip.hidden = !this.trace;
    if(this.trace){
      const K = KINDS[this.trace.kind], n = this.trace.pts.length, spot = K?.shape === "spot", ready = n >= (K?.shape === "path" ? 2 : 3);
      this.tip.innerHTML = `<p><b>${K ? K.label : "Your house"}</b>${K ? K.how : "Tap each corner of the roof."}</p><div>${spot ? "" : `<button class="btn" type="button" data-do="untap" ${n ? "" : "disabled"}>Remove last</button><button class="btn" type="button" data-do="notrace">Cancel</button>`}<button class="btn solid" type="button" data-do="endtrace" ${ready || spot ? "" : "disabled"}>${spot ? "Done" : "Finish shape"}</button></div>`;
    }
    this.#draw();
  }
  #note(){ return this.msg ? `<p class="sumsg${this.msg.warn ? " warn" : ""}" role="status">${esc(this.msg.text)}</p>` : ""; }
  #find(){
    const d = this.d;
    return `<h2 id="sutitle">Find your house</h2>
      <form class="susearch" role="search"><input type="search" name="q" placeholder="Street address, city, state" autocomplete="street-address" aria-label="Address" required><button class="btn solid" type="submit" ${this.busy ? "disabled" : ""}>${this.busy ? "Searching…" : "Search"}</button></form>
      ${this.#note()}
      ${this.found ? `<div class="sufound">${this.found.map((r, i)=>`<button type="button" data-found="${i}"><b>${esc(shortName(r))}</b><span>${esc(r.display_name)}</span></button>`).join("")}</div>` : ""}
      ${d.house ? `<dl class="sufacts"><div><dt>House</dt><dd>${this.sq(area(d.house))} footprint</dd></div>
        <div><dt>Property line</dt><dd>${d.lotFrom ? `${this.sq(area(d.lot))}, from the ${esc(d.lotFrom)}` : "No free map covers this area, so this is a stand-in. Drag its corners in the next step."}</dd></div></dl>` : ""}
      <p class="hint">${d.house ? "" : "Or move the photo to your house and tap it. "}House outline missing or wrong? <button class="sulink" type="button" data-trace="house">Draw it yourself</button></p>
      ${d.house || d.items.length ? `<p class="hint"><button class="sulink" type="button" data-do="restart">Start over</button></p>` : ""}
      <p class="hint sufine">Your address goes only to OpenStreetMap's search. The map services are asked about the spot on the map, never who you are.</p>`;
  }
  #lineUp(){
    const d = this.d, house = this.edit === "house";
    return `<h2 id="sutitle">Line it up with the photo</h2>
      <div class="seg tiny sufull" role="group" aria-label="What to adjust"><button type="button" data-edit="house" aria-pressed="${house}">House</button><button type="button" data-edit="lot" aria-pressed="${!house}">Property line</button></div>
      ${this.#note()}
      ${house ? `<p>Drag the middle to move the house and ⟳ to turn it. Drag a corner if only one is off.</p>
        <div class="btnrow"><button class="btn accent" type="button" data-do="snap">Snap to the roof</button></div>
        <dl class="sufacts"><div><dt>House</dt><dd data-live="house"></dd></div></dl>`
      : `<p>${d.lotFrom ? `This line comes from the ${esc(d.lotFrom)}. Parcel maps can be a foot or two off; a survey is the last word.` : "We have no property line for this area. Drag the corners to your fences, walks or survey stakes."}</p>
        <p>Drag a corner to move it, tap + to add one, double-tap one to remove it.</p>
        <dl class="sufacts"><div><dt>Lot</dt><dd data-live="lot"></dd></div></dl>`}
      <p class="hint">Dark side of the house hard to see? Use <b>Brighten shadows</b> on the photo.</p>`;
  }
  #house(){
    const d = this.d, s = d.sections.find(q=>q.id === this.secSel) || d.sections[0], seg = (f, cur, opts)=>`<div class="seg tiny sufull" role="group">${Object.entries(opts).map(([k, v])=>`<button type="button" data-set="${f}" data-v="${k}" aria-pressed="${k === String(cur)}">${v.label}</button>`).join("")}</div>`;
    return `<h2 id="sutitle">Shape the house</h2>
      <p class="sumsg">Is the <b>front</b> marker on the right side? It faces ${dirName(frontBearing(d))} now. If not, tap the dashed circle on the side with the street and garage.</p>
      <p>Each part of the house has its own roof. Pick a part, match its roof to the photo, and add a part where the roof steps out or turns.</p>
      <div class="suparts">${d.sections.map((q, i)=>`<button type="button" data-sec="${q.id}" aria-pressed="${q === s}">${q.garage ? "Garage" : i ? `Part ${i + 1}` : "Main house"}<i>${this.len(q.w)} × ${this.len(q.h)}</i></button>`).join("")}<button type="button" data-do="addsec">+ Add a part</button></div>
      <h4>Roof</h4>
      <div class="suroofs">${Object.entries(ROOFS).map(([k, r])=>`<button type="button" data-set="roof" data-v="${k}" aria-pressed="${k === s.roof}" title="${r.tip}"><svg viewBox="0 0 40 32" aria-hidden="true"><path d="${r.d}"/></svg>${r.label}</button>`).join("")}</div>
      ${s.roof === "gable" || s.roof === "turn" ? `<p class="hint">Drag ⇕ on the photo if the ridge sits off centre.</p>` : ""}
      ${s.roof === "flat" ? "" : `<h4>How steep</h4>${seg("pitch", s.pitch, PITCHES)}`}
      <h4>How tall</h4>${seg("level", s.level, LEVELS)}
      <p class="hint">${d.knownLevel ? "Suggested from the height on record. " : ""}Walls about ${this.len(roofOf(s).eave)} tall, ${this.len(roofOf(s).top)} to the peak. Matching a photo later pins this down.</p>
      <label class="sucheck"><input type="checkbox" class="sw" data-f="garage" ${s.garage ? "checked" : ""}>This part is the garage</label>
      ${s === d.sections[0] ? "" : `<div class="btnrow"><button class="btn danger" type="button" data-do="delsec">Remove this part</button></div>`}`;
  }
  #yard(){
    const d = this.d, left = Object.keys(KINDS).filter(k=>!d.none[k] && !d.items.some(i=>i.kind === k)).length;
    return `<h2 id="sutitle">What's in the yard?</h2>
      <p>${left ? "Go down the list so nothing gets missed. Anything you skip can be added later." : "Every question is answered. Tap anything on the photo to adjust it."}</p>
      <div class="sulist">${Object.entries(KINDS).map(([k, K])=>{
        const mine = d.items.filter(i=>i.kind === k);
        return `<section class="${mine.length ? "has" : d.none[k] ? "no" : ""}"><div class="q"><b>${mine.length ? K.label + (mine.length > 1 ? ` × ${mine.length}` : "") : K.ask}</b>
          ${mine.length ? `<button class="btn" type="button" data-trace="${k}">Add another</button>`
            : `<span class="seg tiny"><button type="button" data-trace="${k}">Yes, trace it</button><button type="button" data-none="${k}" aria-pressed="${!!d.none[k]}">No</button></span>`}</div>
          ${mine.map((i, n)=>this.#item(i, n, mine.length)).join("")}</section>`; }).join("")}</div>`;
  }
  #item(i, n, many){
    const K = KINDS[i.kind], on = i.id === this.sel, opt = (f, opts, num)=>`<select data-f="${f}" data-id="${i.id}" ${num ? "data-num" : ""} aria-label="${f}">${opts.map(([v, t])=>`<option value="${v}" ${String(v) === String(i[f]) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    const size = K.shape === "spot" ? `${this.len(i.d)} across` : K.shape === "path" ? `${this.len(i.pts.reduce((a, p, k)=>k ? a + Math.hypot(p.x - i.pts[k-1].x, p.y - i.pts[k-1].y) : 0, 0))} long` : this.sq(area(i.pts));
    let more = "";
    if(on){
      const box = (f, v, label)=>`<label class="field"><span class="lab">${label}</span><span class="inp"><input type="number" data-f="${f}" data-id="${i.id}" data-len min="0" step="0.5" value="${+(v*(this.metric() ? .3048 : 1)).toFixed(1)}"><span class="u">${this.metric() ? "m" : "ft"}</span></span></label>`;
      if(i.kind === "deck") more = `<div class="seg tiny sufull">${[[.5, "Ground level"], [2.5, "A few steps up"], [5, "Raised"], [9, "Upper floor"]].map(([v, t])=>`<button type="button" data-h="${v}" aria-pressed="${v === i.height}">${t}</button>`).join("")}</div>` + box("height", i.height, "Height off the ground");
      if(i.kind === "patio") more = opt("surface", [["concrete", "Concrete"], ["pavers", "Pavers"]]);
      if(i.kind === "walk") more = box("width", i.width, "Width");
      if(i.kind === "shed") more = (i.auto ? `<p class="hint">This one came from the building map.</p>` : "") + box("height", i.height, "Height to the peak");
      if(i.kind === "fence") more = opt("style", Object.entries(this.fences).map(([k, v])=>[k, v.label])) + box("height", i.height, "Height");
      if(i.kind === "planting") more = opt("mulch", [["bark", "Bark mulch"], ["river", "River rock"], ["gravel", "Gravel"]]);
      if(i.kind === "tree") more = opt("tree", Object.entries(TREES).map(([k, v])=>[k, v.label])) + box("height", i.height || i.d*TREES[i.tree].ratio, "Height") + `<p class="hint">Pick the exact species later, in the yard.</p>`;
      more = `<div class="sumore">${more}<div class="btnrow"><button class="btn danger" type="button" data-del="${i.id}">Remove</button></div></div>`;
    }
    return `<button class="suitem" type="button" data-item="${i.id}" aria-expanded="${on}"><span>${i.kind === "tree" ? TREES[i.tree].label : K.label}${many > 1 ? " " + (n + 1) : ""}</span><i>${size}</i></button>${more}`;
  }
  #finish(){
    const d = this.d, open = Object.entries(KINDS).filter(([k])=>!d.none[k] && !d.items.some(i=>i.kind === k)), n = k=>d.items.filter(i=>i.kind === k).length;
    const list = Object.entries(KINDS).filter(([k])=>n(k)).map(([k, K])=>`${K.label.toLowerCase()}${n(k) > 1 ? ` × ${n(k)}` : ""}`);
    return `<h2 id="sutitle">Ready to build</h2>
      <dl class="sufacts"><div><dt>Lot</dt><dd>${this.sq(area(d.lot))}${d.lotFrom ? "" : ", line drawn by you"}</dd></div>
        <div><dt>House</dt><dd>${d.sections.length} part${d.sections.length > 1 ? "s" : ""}, front faces ${dirName(frontBearing(d))}</dd></div>
        <div><dt>In the yard</dt><dd>${list.length ? esc(list.join(", ")) : "Nothing traced yet"}</dd></div></dl>
      ${open.length ? `<p class="sumsg">Not answered yet: ${esc(open.map(([, K])=>K.label.toLowerCase()).join(", "))}. <button class="sulink" type="button" data-step="3">Go back to the list</button></p>` : ""}
      <p>Your yard opens as a new plan, with the sun set for this spot. Next, hold your own photos up to each wall to place the windows and doors and pick up the real colours.</p>
      <label class="sucheck"><input type="checkbox" class="sw" data-f="photos" ${this.noPhotos ? "" : "checked"}>Match my photos next</label>
      <p class="hint">The aerial photo stays available under the plan: turn it on with <b>Aerial photo</b> at the bottom of the yard view.</p>`;
  }

  /* ---------- controls ---------- */
  #click(e){
    const b = e.target.closest("button");
    if(!b) return;
    const v = b.dataset, d = this.d;
    if(v.step != null) return this.go(+v.step);
    if(v.found != null){ const r = this.found[+v.found]; this.goTo(r, this.query); return; }
    if(v.edit){ this.edit = v.edit; this.msg = null; this.render(); return; }
    if(v.trace){ this.startTrace(v.trace); return; }
    if(v.none){ this.#mark(); d.none[v.none] = !d.none[v.none]; this.#commit(); return; }
    if(v.item){ this.sel = this.sel === +v.item ? null : +v.item; this.render(); return; }
    if(v.del){ this.#mark(); d.items = d.items.filter(i=>i.id !== +v.del); this.sel = null; this.#commit(); return; }
    if(v.h){ const i = d.items.find(q=>q.id === this.sel); this.#mark(); i.height = +v.h; this.#commit(); return; }
    if(v.sec){ this.secSel = +v.sec; this.render(); return; }
    if(v.set){
      const s = d.sections.find(q=>q.id === this.secSel);
      this.#mark();
      s[v.set] = v.v;
      if(v.set === "roof") s.ridge = 0;
      /* wings usually match the main house; changing it carries the ones that still agree */
      if(s === d.sections[0] && v.set === "pitch") for(const q of d.sections) q.pitch = v.v;
      this.#commit(); return;
    }
    switch(v.do){
      case "close": this.close(); break;
      case "back": this.go(d.step - 1); break;
      case "next": d.step === 4 ? this.build() : this.go(d.step + 1); break;
      case "undo": this.undo(); break;
      case "snap": this.snap(); break;
      case "restart": this.reset(); this.render(); this.body.querySelector("input")?.focus(); break;
      case "untap": this.trace.pts.pop(); this.render(); break;
      case "notrace": this.trace = null; this.render(); break;
      case "endtrace": this.finishTrace(); break;
      case "addsec": {
        this.#mark();
        const m = d.sections[0], r = (Math.abs(turn({x:1, y:0}, m.rot).x*d.front.x + turn({x:1, y:0}, m.rot).y*d.front.y) > .7 ? m.w : m.h)/2;
        const s = {id:d.n++, x:m.x + d.front.x*r, y:m.y + d.front.y*r, w:20, h:20, rot:m.rot, roof:"gable", ridge:0, level:m.level, pitch:m.pitch, garage:false};
        /* square parts face their gable to the street */
        if(r === m.h/2) s.roof = "turn";
        d.sections.push(s); this.secSel = s.id; this.#commit(); break;
      }
      case "delsec": this.#mark(); d.sections = d.sections.filter(q=>q.id !== this.secSel); this.secSel = d.sections[0].id; this.#commit(); break;
    }
  }
  #input(e){
    const t = e.target, f = t.dataset.f, d = this.d;
    if(!f) return;
    if(f === "photos"){ this.noPhotos = !t.checked; return; }
    if(f === "garage"){ this.#mark(); d.sections.find(q=>q.id === this.secSel).garage = t.checked; return; }
    const i = d.items.find(q=>q.id === +t.dataset.id);
    if(!i) return;
    let v = t.value;
    if(t.dataset.len != null){ v = parseFloat(v)/(this.metric() ? .3048 : 1); if(!(v > 0)) return; v = Math.min(v, 100); }
    this.#mark();
    i[f] = v; if(f === "tree") i.height = null;
    this.#keep(); this.paint();
  }
  #key(e){
    e.stopPropagation();      // the yard's own shortcuts stay out of it
    const typing = /^(INPUT|SELECT)$/.test(e.target.tagName) && e.target.type !== "range" && e.target.type !== "checkbox";
    if(e.key === "Escape"){ if(this.trace){ this.trace = null; this.render(); } else if(this.sel != null){ this.sel = null; this.render(); } else this.close(); return; }
    if(typing) return;
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z"){ e.preventDefault(); this.undo(); return; }
    if(this.trace && e.key === "Enter" && e.target.tagName !== "BUTTON"){ this.finishTrace(); return; }
    if(this.trace && e.key === "Backspace"){ this.trace.pts.pop(); this.render(); return; }
    if(e.key === "Delete" && this.sel != null){ this.#mark(); this.d.items = this.d.items.filter(i=>i.id !== this.sel); this.sel = null; this.#commit(); }
  }
  build(){ this.onBuild(buildPlan(this.d, this.F), {photos:!this.noPhotos}); }
}
