/* ============================================================ tree pictures
   Studio renders of single trees, drawn from the same models as the yard.
   scripts/tree-pictures.mjs shrinks them into treePictures.json, which is what
   the species library shows. Only a quick look and a comparison of real
   pictures are drawn in the app, a tree at a time. */
import * as THREE from "three";
import { TreeLibrary } from "./library.js";
import { barkLoading } from "./barkMaps.js";
import { dropShoots, shootKeys } from "./needles.js";

let R = null;
function studio(){
  if(R) return R;
  const renderer = new THREE.WebGLRenderer({canvas:document.createElement("canvas"), antialias:true, alpha:true, preserveDrawingBuffer:true});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xcfe0f2, 0x5a5a48, 2));
  const sun = new THREE.DirectionalLight(0xfff2dc, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = .06;
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({color:0x3c4a2c, roughness:1}));
  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);
  const camera = new THREE.PerspectiveCamera(20, 4/3, .1, 2000);
  return R = {renderer, scene, camera, sun, ground, library:new TreeLibrary()};
}
/* what a grown tree put on the graphics card; leaf and bark textures stay for the next one */
function discard(tree){
  tree.traverse(o=>{
    o.geometry?.dispose();
    if(o.isInstancedMesh) o.dispose();
  });
}
/* someone 5 ft 8 in tall, to tell sizes by */
function person(){
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color:0xD8D2C2, roughness:1});
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.55, 3.5, 4, 12), m), head = new THREE.Mesh(new THREE.SphereGeometry(.42, 14, 10), m);
  body.scale.z = .6; body.position.y = 2.3; head.position.y = 5.25;
  g.add(body, head);
  return g;
}
const cache = new Map();
const KEPT = 60;      // large pictures; the oldest makes way
/* A data URL of tree `t`, as build() in library.js takes it; `opts` are its
   options. With `frame`, the size in feet {h, w} to leave room for, trees
   drawn apart share one scale, with a person beside each. */
export function treeThumb(name, t, opts, {width = 480, height = 360, frame} = {}){
  const key = [name, width, height, frame ? [frame.h, frame.w] : ""].join("|");
  const had = cache.get(key);
  if(had) return had;
  const {renderer, scene, camera, sun, ground, library} = studio();
  const shoots = shootKeys();
  const tree = library.build(t, opts);
  scene.add(tree);
  const figure = frame ? person() : null, H = Math.max(.35, frame?.h ?? t.height), W = Math.max(.5, frame ? frame.w + 4 : t.spread);
  if(figure){ figure.position.set(W*.5 - 1, 0, t.spread*.2); scene.add(figure); }
  ground.scale.setScalar(W*.62);
  const reach = Math.max(H, W)*.85;
  sun.target.position.set(0, H*.45, 0);
  sun.position.set(-reach*1.5, H*.45 + reach*2, reach*1.9);
  const s = sun.shadow.camera;
  s.left = s.bottom = -reach; s.right = s.top = reach; s.near = .1; s.far = reach*6;
  s.updateProjectionMatrix();
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  camera.aspect = width/height;
  const el = .14, tall = H*Math.cos(el) + W*Math.sin(el);
  const fit = Math.max(tall*1.2, W*1.14/camera.aspect);
  const dist = fit/(2*Math.tan(camera.fov*Math.PI/360)) + W*.3;
  camera.near = dist*.05; camera.far = dist*4;
  camera.position.set(0, H*.5 + Math.sin(el)*dist, Math.cos(el)*dist);
  camera.lookAt(0, H*.49, 0);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/webp", .86);
  if(figure){ scene.remove(figure); discard(figure); }
  scene.remove(tree);
  discard(tree);
  library.forget();
  dropShoots(shoots);
  if(barkLoading()) return url;      // its trunk is still black: draw it again once barkReady()
  cache.set(key, url);
  if(cache.size > KEPT) cache.delete(cache.keys().next().value);
  return url;
}
