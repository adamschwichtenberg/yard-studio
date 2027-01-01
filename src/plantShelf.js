/* ============================================================ the plant shelf
   What this browser remembers about plants: favorites, the ones used lately and
   the person's own folders, for trees and bed plants apart. Data only; app.js
   draws it. A plant is kept by its key (a tree's name, a bed plant's `k`), and
   a key that no longer exists is left out when the folders are made. */
const LATELY = 24, NAME_MAX = 32;
const KINDS = ["trees", "plants"];
const strings = v=>Array.isArray(v) ? [...new Set(v.filter(x=>typeof x === "string"))] : [];
export function cleanShelf(raw){
  const out = {};
  for(const kind of KINDS){
    const r = raw?.[kind] || {};
    out[kind] = {fav:strings(r.fav), recent:strings(r.recent).slice(0, LATELY),
      folders:(Array.isArray(r.folders) ? r.folders : []).filter(f=>f && typeof f.id === "string" && typeof f.label === "string")
        .map(f=>({id:f.id.replace(/[^a-z0-9]/gi, ""), label:f.label.slice(0, NAME_MAX), items:strings(f.items)}))};
  }
  return out;
}
/* puts a key in the list, or takes it out; true when it went in */
export function flip(list, key){
  const i = list.indexOf(key);
  if(i < 0) list.push(key); else list.splice(i, 1);
  return i < 0;
}
export function usedNow(shelf, key){ shelf.recent = [key, ...shelf.recent.filter(k=>k !== key)].slice(0, LATELY); }
export function addFolder(shelf, label){
  const name = label.trim().slice(0, NAME_MAX);
  if(!name) return null;
  const same = shelf.folders.find(f=>f.label.toLowerCase() === name.toLowerCase());
  if(same) return same;
  const f = {id:Date.now().toString(36) + shelf.folders.length, label:name, items:[]};
  shelf.folders.push(f);
  return f;
}
/* The shelf as library folders: `find` turns a key into its plant, `yard` lists the keys planted now. */
export function shelfFolders(shelf, find, yard){
  const folder = (id, label, keys, icon)=>({id:"mine/"+id, label, items:keys.map(find).filter(Boolean), kids:[], icon});
  return [folder("fav", "Favorites", shelf.fav, "star"), folder("recent", "Recently used", shelf.recent, "clock"), folder("yard", "In my yard", yard, "house"),
    ...shelf.folders.map(f=>({...folder("own-"+f.id, f.label, f.items, "folder"), own:f.id}))];
}
