import * as THREE from "three";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

const canvas=document.querySelector("#canvas"), input=document.querySelector("#file");
const status=document.querySelector("#status"), message=document.querySelector("#message");
const filename=document.querySelector("#filename"), empty=document.querySelector("#empty");
const buttons=[...document.querySelectorAll("[data-view]")];
let renderer,scene,camera,controls,model,spin=false,radius=1;

function setStatus(s,m){status.textContent=s;if(m)message.textContent=m;}
function init(){
 if(renderer)return true;
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x111722);
  camera=new THREE.PerspectiveCamera(38,1,.01,1000);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.075;
  scene.add(new THREE.HemisphereLight(0xdceaff,0x263044,2));
  const key=new THREE.DirectionalLight(0xffffff,2.7);key.position.set(4,7,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x8ab8ff,1);fill.position.set(-5,2,-4);scene.add(fill);
  const grid=new THREE.GridHelper(10,20,0x42516a,0x293448);grid.position.y=-1;scene.add(grid);
  const resize=()=>{const r=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);camera.updateProjectionMatrix();};
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else addEventListener("resize",resize);
  resize();
  const render=()=>{requestAnimationFrame(render);controls.autoRotate=spin;controls.update();renderer.render(scene,camera);};render();
  return true;
 }catch(e){setStatus("WEBGL UNAVAILABLE","Browser tidak dapat mengaktifkan WebGL. Coba Chrome terbaru.");console.error(e);return false;}
}
function dispose(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
 textures.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());geometries.forEach(x=>x.dispose());
}
function frame(root){
 const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 const max=Math.max(size.x,size.y,size.z);if(!Number.isFinite(max)||max<=0)throw Error("Model tidak memiliki geometri yang dapat ditampilkan.");
 root.position.sub(center);radius=max*.5;
 const d=Math.max(1.5,max*2.5);camera.near=Math.max(.001,max/1000);camera.far=max*100;camera.updateProjectionMatrix();
 camera.position.set(d*.8,d*.55,d);controls.target.set(0,0,0);controls.minDistance=max*.2;controls.maxDistance=max*15;controls.update();
}
function setView(view){
 if(!model)return;const d=radius*3.2;
 const p={front:[0,0,d],back:[0,0,-d],left:[-d,0,0],right:[d,0,0],top:[0,d,.001],three:[d*.8,d*.55,d]}[view]||[d*.8,d*.55,d];
 camera.up.set(0,1,0);if(view==="top")camera.up.set(0,0,-1);
 camera.position.set(...p);controls.target.set(0,0,0);controls.update();
 buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.view===view)));
}
async function load(file){
 if(!file)return;
 if(!file.name.toLowerCase().endsWith(".glb"))return setStatus("INVALID FILE","Pilih file berekstensi .glb.");
 if(file.size>200*1024*1024)return setStatus("FILE TOO LARGE","Batas ukuran file adalah 200 MB.");
 if(!init())return;
 filename.textContent=file.name;setStatus("LOADING","Membaca GLB secara lokal di perangkat…");
 try{
  const data=await file.arrayBuffer();
  const gltf=await new GLTFLoader().parseAsync(data,"");
  const next=gltf.scene||gltf.scenes?.[0];if(!next)throw Error("GLB tidak memiliki scene.");
  frame(next);
  const old=model;model=next;scene.add(model);setView("three");
  if(old){scene.remove(old);dispose(old);}
  let meshes=0;model.traverse(o=>{if(o.isMesh)meshes++;});
  empty.hidden=true;setStatus("MODEL LOADED",meshes+" mesh terdeteksi. Lanjutkan inspeksi visual.");
 }catch(e){console.error(e);setStatus("LOAD FAILED",e.message||"GLB tidak dapat dibaca.");}
}
input.addEventListener("change",e=>{const f=e.target.files?.[0];e.target.value="";load(f);});
buttons.forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
document.querySelector("#reset").addEventListener("click",()=>setView("three"));
document.querySelector("#spin").addEventListener("click",e=>{spin=!spin;e.currentTarget.setAttribute("aria-pressed",String(spin));e.currentTarget.textContent=spin?"HENTIKAN PUTAR":"PUTAR OTOMATIS";});
