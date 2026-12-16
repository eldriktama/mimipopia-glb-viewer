import * as THREE from "three";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

const $=s=>document.querySelector(s);
const canvas=$("#canvas"),input=$("#file"),status=$("#status"),message=$("#animation-info");
const filename=$("#filename"),empty=$("#empty"),buttons=[...document.querySelectorAll("[data-view]")];
let renderer,scene,camera,controls,model,mixer,activeAction,skeletonHelpers=[],spin=false,radius=1;
let clips=[];

function setStatus(s){status.textContent=s;}
function init(){
 if(renderer)return true;
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;scene=new THREE.Scene();scene.background=new THREE.Color(0x111722);
  camera=new THREE.PerspectiveCamera(38,1,.01,1000);controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.075;
  scene.add(new THREE.HemisphereLight(0xdceaff,0x263044,2));
  const key=new THREE.DirectionalLight(0xffffff,2.7);key.position.set(4,7,5);scene.add(key);
  const fill=new THREE.DirectionalLight(0x8ab8ff,1);fill.position.set(-5,2,-4);scene.add(fill);
  const grid=new THREE.GridHelper(10,20,0x42516a,0x293448);grid.position.y=-1;scene.add(grid);
  const resize=()=>{const r=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);camera.updateProjectionMatrix();};
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else addEventListener("resize",resize);
  resize();const render=()=>{requestAnimationFrame(render);controls.autoRotate=spin;controls.update();if(mixer)mixer.update(Math.min(clock.getDelta(),.05));renderer.render(scene,camera);};render();
  return true;
 }catch(e){setStatus("WEBGL UNAVAILABLE");console.error(e);return false;}
}
const clock=new THREE.Clock();
function dispose(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
 textures.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());geometries.forEach(x=>x.dispose());
}
function frame(root){
 const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
 const max=Math.max(size.x,size.y,size.z);if(!Number.isFinite(max)||max<=0)throw Error("Model tidak memiliki geometri yang dapat ditampilkan.");
 root.position.sub(center);radius=max*.5;const d=Math.max(1.5,max*2.5);
 camera.near=Math.max(.001,max/1000);camera.far=max*100;camera.updateProjectionMatrix();
 camera.position.set(d*.8,d*.55,d);controls.target.set(0,0,0);controls.minDistance=max*.2;controls.maxDistance=max*15;controls.update();
}
function setView(view){
 if(!model)return;const d=radius*3.2;
 const p={front:[0,0,d],back:[0,0,-d],left:[-d,0,0],right:[d,0,0],top:[0,d,.001],three:[d*.8,d*.55,d]}[view]||[d*.8,d*.55,d];
 camera.up.set(0,1,0);if(view==="top")camera.up.set(0,0,-1);
 camera.position.set(...p);controls.target.set(0,0,0);controls.update();
 buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.view===view)));
}
function list(id,items,emptyText){
 const el=$(id);el.replaceChildren();
 if(!items.length){const li=document.createElement("li");li.textContent=emptyText;el.append(li);return;}
 for(const value of items){const li=document.createElement("li");li.textContent=value;el.append(li);}
}
function stopAnimation(){if(activeAction){activeAction.stop();activeAction=null;}$("#play").textContent="PUTAR";}
function showDiagnostics(root,gltf){
 let meshes=0,skins=0,joints=0;const jointNames=[],materials=new Set(),textures=new Set();
 root.traverse(o=>{
  if(o.isMesh)meshes++;
  if(o.isSkinnedMesh&&o.skeleton){skins++;for(const bone of o.skeleton.bones){joints++;jointNames.push(bone.name||"(unnamed joint)");}}
  for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}
 });
 const uniqueJoints=[...new Set(jointNames)];
 $("#mesh-count").textContent=meshes;$("#skin-count").textContent=skins;
 $("#joint-count").textContent=uniqueJoints.length;$("#material-count").textContent=materials.size;
 $("#diagnostic-status").textContent="STRUCTURE READ";
 list("#joint-list",uniqueJoints,"Tidak ada joint pada skin yang ditemukan.");
 clips=gltf.animations||[];$("#animation-count").textContent=clips.length+" CLIPS";
 list("#clip-list",clips.map((c,i)=>(i+1)+". "+c.name+" · "+c.duration.toFixed(2)+"s · "+c.tracks.length+" tracks"),"Tidak ada animation clip tertanam.");
 list("#material-list",[...materials].map(m=>m.name||m.type||"Material")+" | "+textures.size+" texture(s) detected", "Tidak ada material yang terdeteksi.");
 const select=$("#animation");select.replaceChildren();
 if(clips.length){clips.forEach((c,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=c.name||"Animation "+(i+1);select.append(o);});select.disabled=false;$("#play").disabled=false;message.textContent="Pilih klip untuk menguji gerakan atau ekspresi. Animasi tidak otomatis membuktikan deformasi sudah benar.";}
 else{const o=document.createElement("option");o.textContent="Tidak ada animasi";select.append(o);select.disabled=true;$("#play").disabled=true;message.textContent="GLB ini tidak menyertakan animation clip.";}
}
function toggleSkeleton(show){
 skeletonHelpers.forEach(h=>{scene.remove(h);dispose(h);});skeletonHelpers=[];
 if(show&&model){model.traverse(o=>{if(o.isSkinnedMesh){const h=new THREE.SkeletonHelper(o);h.material.depthTest=false;h.material.transparent=true;h.material.opacity=.9;h.renderOrder=10;scene.add(h);skeletonHelpers.push(h);}});}
}
async function load(file){
 if(!file)return;
 if(!file.name.toLowerCase().endsWith(".glb"))return setStatus("INVALID FILE");
 if(file.size>200*1024*1024)return setStatus("FILE TOO LARGE");
 if(!init())return;
 filename.textContent=file.name;setStatus("LOADING");$("#diagnostic-status").textContent="READING";
 try{
  const data=await file.arrayBuffer(),gltf=await new GLTFLoader().parseAsync(data,"");
  const next=gltf.scene||gltf.scenes?.[0];if(!next)throw Error("GLB tidak memiliki scene.");
  frame(next);const old=model;stopAnimation();toggleSkeleton(false);model=next;scene.add(model);setView("three");
  if(old){scene.remove(old);dispose(old);}
  mixer=gltf.animations?.length?new THREE.AnimationMixer(model):null;
  showDiagnostics(model,gltf);empty.hidden=true;setStatus("MODEL LOADED");
 }catch(e){console.error(e);setStatus("LOAD FAILED");$("#diagnostic-status").textContent="READ FAILED";message.textContent=e.message||"GLB tidak dapat dibaca.";}
}
input.addEventListener("change",e=>{const f=e.target.files?.[0];e.target.value="";load(f);});
buttons.forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("#reset").addEventListener("click",()=>setView("three"));
$("#spin").addEventListener("click",e=>{spin=!spin;e.currentTarget.setAttribute("aria-pressed",String(spin));e.currentTarget.textContent=spin?"HENTIKAN PUTAR":"PUTAR OTOMATIS";});
$("#skeleton").addEventListener("click",e=>{const show=e.currentTarget.getAttribute("aria-pressed")!=="true";e.currentTarget.setAttribute("aria-pressed",String(show));toggleSkeleton(show);});
$("#animation").addEventListener("change",()=>stopAnimation());
$("#play").addEventListener("click",()=>{
 if(!mixer||!clips.length)return;
 if(activeAction?.isRunning()){activeAction.paused=true;$("#play").textContent="LANJUTKAN";return;}
 if(activeAction?.paused){activeAction.paused=false;$("#play").textContent="JEDA";return;}
 stopAnimation();activeAction=mixer.clipAction(clips[Number($("#animation").value)]);activeAction.reset().play();$("#play").textContent="JEDA";
});
