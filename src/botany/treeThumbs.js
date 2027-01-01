/* ============================================================ tree pictures
   Small studio renders of single trees for the species library, drawn from the
   same models as the yard. Nothing is stored in the app: a picture is drawn
   when its card scrolls into view and kept in memory until the page closes.
   One hidden WebGL canvas is reused for every picture, and the grown tree is
   thrown away as soon as it is drawn. */
import * as THREE from "three";
import { TreeLibrary } from "./library.js";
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
const cache = new Map();
/* a data URL of tree `t`, as build() in library.js takes it; `opts` are its options */
export function treeThumb(key, t, opts, {width = 480, height = 360} = {}){
  const had = cache.get(key);
  if(had) return had;
  const {renderer, scene, camera, sun, ground, library} = studio();
  const shoots = shootKeys();
  const tree = library.build(t, opts);
  scene.add(tree);
  const H = Math.max(.35, t.height), W = Math.max(.5, t.spread);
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
  scene.remove(tree);
  discard(tree);
  library.forget();
  dropShoots(shoots);
  cache.set(key, url);
  return url;
}
