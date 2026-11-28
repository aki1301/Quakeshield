(function(){
"use strict";
const host=document.getElementById("structural3d-view");
if(!host)return;
const status=document.getElementById("structural3d-status");
const partName=document.getElementById("structural3d-part");
const partDescription=document.getElementById("structural3d-description");
if(!window.THREE){status.textContent="3D LIBRARY NOT LOADED · CHECK INTERNET CONNECTION";return;}
const THREE=window.THREE;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0d1929);
scene.fog=new THREE.Fog(0x0d1929,22,42);
const camera=new THREE.PerspectiveCamera(42,1,.1,100);
camera.position.set(11,9,14);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
host.appendChild(renderer.domElement);
const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.target.set(0,3.5,0);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=7;controls.maxDistance=27;controls.maxPolarAngle=Math.PI*.49;
scene.add(new THREE.HemisphereLight(0xb9dcff,0x253044,1.15));
const key=new THREE.DirectionalLight(0xffffff,1.25);key.position.set(8,14,9);key.castShadow=true;scene.add(key);
const fill=new THREE.DirectionalLight(0x55cfe7,.55);fill.position.set(-8,6,-8);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshStandardMaterial({color:0x14263a,roughness:.95}));ground.rotation.x=-Math.PI/2;ground.position.y=-.42;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(30,30,0x31506b,0x20364d);grid.position.y=-.4;scene.add(grid);
const building=new THREE.Group();scene.add(building);
const foundationGroup=new THREE.Group();building.add(foundationGroup);
const frameGroup=new THREE.Group();building.add(frameGroup);
const isolatorGroup=new THREE.Group();building.add(isolatorGroup);
const mat={
 column:new THREE.MeshStandardMaterial({color:0x48d9ee,metalness:.38,roughness:.38}),
 beam:new THREE.MeshStandardMaterial({color:0x8ab5d8,metalness:.32,roughness:.4}),
 brace:new THREE.MeshStandardMaterial({color:0xffca75,metalness:.3,roughness:.4}),
 slab:new THREE.MeshStandardMaterial({color:0x536e8c,metalness:.12,roughness:.75,transparent:true,opacity:.78}),
 foundation:new THREE.MeshStandardMaterial({color:0x7f91a6,metalness:.12,roughness:.8}),
 iso:new THREE.MeshStandardMaterial({color:0x3ddc97,metalness:.25,roughness:.38}),
 glass:new THREE.MeshStandardMaterial({color:0x5bb7d3,metalness:.2,roughness:.22,transparent:true,opacity:.12,side:THREE.DoubleSide}),
 ground:new THREE.MeshStandardMaterial({color:0x28415a,roughness:.8})
};
const pickables=[];
function box(parent,w,h,d,x,y,z,material,name,description){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData={name:name||"Structural member",description:description||"Part of the conceptual structural frame."};parent.add(mesh);pickables.push(mesh);return mesh;
}
function cylinder(parent,r1,r2,h,x,y,z,material,name,description){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,16),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData={name:name||"Structural component",description:description||"Part of the conceptual structural frame."};parent.add(mesh);pickables.push(mesh);return mesh;
}
function member(parent,a,b,r,material,name,description){
 const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,dir.length(),8),material);
 mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
 mesh.castShadow=true;mesh.userData={name,description};parent.add(mesh);pickables.push(mesh);return mesh;
}
const floors=5, floorH=1.35, width=4.4, depth=3.6, xs=[-width/2,0,width/2], zs=[-depth/2,0,depth/2];
box(foundationGroup,5.4,.48,4.6,0,-.08,0,mat.foundation,"Foundation","The foundation transfers structural loads to the supporting ground. Real foundation design depends on soil conditions and engineering analysis.");
box(foundationGroup,5.0,.12,4.2,0,.23,0,mat.ground,"Foundation plinth","A conceptual plinth above the foundation.");
// Floor slabs
for(let f=1;f<=floors;f++){
 const y=f*floorH;
 box(frameGroup,4.85,.12,4.05,0,y,0,mat.slab,"Floor slab","Floor slabs support occupancy loads and connect the frame. The translucent finish keeps the beams and columns visible.");
}
// Columns and beams
for(let ix=0;ix<xs.length;ix++)for(let iz=0;iz<zs.length;iz++){
 const x=xs[ix],z=zs[iz];
 box(frameGroup,.18,floors*floorH,.18,x,floors*floorH/2,z,mat.column,"Column","Columns are vertical structural members that carry loads from floors toward the foundation.");
}
for(let f=1;f<=floors;f++){
 const y=f*floorH;
 for(let iz=0;iz<zs.length;iz++)for(let ix=0;ix<xs.length-1;ix++){
  box(frameGroup,width/2,.15,.16,(xs[ix]+xs[ix+1])/2,y,zs[iz],mat.beam,"Beam","Beams connect columns and support floor systems, helping transfer loads through the frame.");
 }
 for(let ix=0;ix<xs.length;ix++)for(let iz=0;iz<zs.length-1;iz++){
  box(frameGroup,.16,.15,depth/2,xs[ix],y,(zs[iz]+zs[iz+1])/2,mat.beam,"Beam","Beams connect columns and support floor systems, helping transfer loads through the frame.");
 }
}
// Cross braces on two visible exterior elevations
for(let f=0;f<floors;f++){
 const y0=f*floorH+.12,y1=(f+1)*floorH-.08;
 for(let side of [-1,1]){
  const z=side*(depth/2+.015);
  member(frameGroup,[-width/2+.1,y0,z],[width/2-.1,y1,z],.055,mat.brace,"Diagonal cross bracing","Diagonal braces help a frame resist lateral loads by carrying forces through axial tension and compression.");
  member(frameGroup,[width/2-.1,y0,z],[-width/2+.1,y1,z],.055,mat.brace,"Diagonal cross bracing","Diagonal braces help a frame resist lateral loads by carrying forces through axial tension and compression.");
 }
}
// Simple translucent architectural envelope on back/sides
const glassBack=new THREE.Mesh(new THREE.BoxGeometry(4.55,6.55,.025),mat.glass);glassBack.position.set(0,3.42,-1.83);frameGroup.add(glassBack);
const glassSide=new THREE.Mesh(new THREE.BoxGeometry(.025,6.55,3.65),mat.glass);glassSide.position.set(-2.25,3.42,0);frameGroup.add(glassSide);

// Architectural envelope: translucent curtain wall, window bays, entrance and roof edge.
const facadeGroup=new THREE.Group();building.add(facadeGroup);
const facadeGlass=new THREE.MeshStandardMaterial({color:0x78c9e8,metalness:.38,roughness:.22,transparent:true,opacity:.42,side:THREE.DoubleSide});
const mullionMat=new THREE.MeshStandardMaterial({color:0x9fb8c9,metalness:.62,roughness:.3});
const spandrelMat=new THREE.MeshStandardMaterial({color:0x263f58,metalness:.25,roughness:.55});
const doorMat=new THREE.MeshStandardMaterial({color:0x17344b,metalness:.35,roughness:.28,transparent:true,opacity:.82});
// Front elevation windows, floor bands and mullions
for(let f=0;f<floors;f++){
 const y=f*floorH+floorH/2;
 for(let ix=0;ix<2;ix++){
  const x=(ix-.5)*2.15;
  const pane=new THREE.Mesh(new THREE.BoxGeometry(2.02,1.02,.035),facadeGlass);
  pane.position.set(x,y,depth/2+.105);facadeGroup.add(pane);
 }
 box(facadeGroup,4.5,.09,.10,0,f*floorH+.04,depth/2+.13,spandrelMat,"Floor-edge façade band","The horizontal façade band visually marks each floor level.");
 for(let x of [-2.2,-1.1,0,1.1,2.2])
  box(facadeGroup,.045,1.08,.075,x,y,depth/2+.13,mullionMat,"Facade mullion","Slim façade members divide the glazed exterior into window bays.");
 // Right elevation windows
 for(let iz=0;iz<2;iz++){
  const z=(iz-.5)*1.75;
  const pane=new THREE.Mesh(new THREE.BoxGeometry(.035,1.02,1.62),facadeGlass);
  pane.position.set(width/2+.12,y,z);facadeGroup.add(pane);
 }
}
// Entrance glazing and canopy
const entrance=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.05,.045),doorMat);
entrance.position.set(0,.62,depth/2+.15);facadeGroup.add(entrance);
box(facadeGroup,1.35,.12,.55,0,1.25,depth/2+.30,mat.beam,"Entrance canopy","A small canopy marks the conceptual main entrance.");
// Roof parapet
for(const [w,h,d,x,y,z] of [
 [4.9,.18,.14,0,floors*floorH+.10,depth/2+.02],
 [4.9,.18,.14,0,floors*floorH+.10,-depth/2-.02],
 [.14,.18,3.7,-width/2-.02,floors*floorH+.10,0],
 [.14,.18,3.7,width/2+.02,floors*floorH+.10,0]
]) box(facadeGroup,w,h,d,x,y,z,mullionMat,"Roof parapet","The roof edge gives the building a finished architectural silhouette.");
const sideReturn=new THREE.Mesh(new THREE.BoxGeometry(.035,6.45,3.55),facadeGlass);
sideReturn.position.set(width/2+.11,3.42,0);facadeGroup.add(sideReturn);

// Isolators beneath the superstructure, visible when selected
for(let x of [-1.8,0,1.8])for(let z of [-1.45,1.45]){
 cylinder(isolatorGroup,.23,.23,.18,x,.43,z,mat.iso,"Base isolator","Base isolators are flexible devices placed between the foundation and superstructure. They can lengthen the structural period and reduce some earthquake demands when properly designed.");
}
const superstructure=new THREE.Group();building.add(superstructure);
// Move above isolator plane for base-isolated view
const isoParts=[];
frameGroup.children.forEach(o=>{});
let isolated=false,shaking=false,phase=0;
let architecturalView=true;
function setViewMode(architectural){
 architecturalView=architectural;
 facadeGroup.visible=architectural;
 document.getElementById("view-architectural").classList.toggle("active",architectural);
 document.getElementById("view-structural").classList.toggle("active",!architectural);
 status.textContent=architectural?"ARCHITECTURAL ENVELOPE · CONCEPTUAL MODEL":"EXPOSED STRUCTURAL FRAME · CONCEPTUAL MODEL";
}
document.getElementById("view-architectural").addEventListener("click",()=>setViewMode(true));
document.getElementById("view-structural").addEventListener("click",()=>setViewMode(false));
function setMode(iso){
 isolated=iso;
 isolatorGroup.visible=iso;
 // Visual separation only: raise the superstructure slightly to show isolator bearings.
 frameGroup.position.y=iso?.22:0;
 document.getElementById("model-conventional").classList.toggle("active",!iso);
 document.getElementById("model-isolated").classList.toggle("active",iso);
 status.textContent=iso?"BASE-ISOLATED CONFIGURATION · CONCEPTUAL":"CONVENTIONAL FIXED-BASE CONFIGURATION · CONCEPTUAL";
}
function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(host);resize();
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
renderer.domElement.addEventListener("pointerdown",e=>{
 const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;
 raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(pickables,false);
 if(hits.length){const d=hits[0].object.userData;partName.textContent=d.name;partDescription.textContent=d.description;}
});
document.getElementById("model-conventional").addEventListener("click",()=>setMode(false));
document.getElementById("model-isolated").addEventListener("click",()=>setMode(true));
document.getElementById("earthquake-toggle").addEventListener("click",e=>{
 shaking=!shaking;e.currentTarget.textContent=shaking?"■ Stop earthquake":"▶ Start earthquake";
 status.textContent=shaking?"ILLUSTRATIVE GROUND-SHAKING ANIMATION ACTIVE":(isolated?"BASE-ISOLATED CONFIGURATION · CONCEPTUAL":"CONVENTIONAL FIXED-BASE CONFIGURATION · CONCEPTUAL");
});
document.getElementById("model-reset").addEventListener("click",()=>{
 shaking=false;building.position.set(0,0,0);building.rotation.set(0,0,0);camera.position.set(11,9,14);controls.target.set(0,3.5,0);controls.update();
 document.getElementById("earthquake-toggle").textContent="▶ Start earthquake";status.textContent="MODEL VIEW RESET";
});
function animate(){
 requestAnimationFrame(animate);
 const dt=.016;
 if(shaking){phase+=dt*13;const groundX=Math.sin(phase)*.16+Math.sin(phase*2.1)*.045;
  building.position.x=groundX*(isolated?.42:1);
  building.rotation.z=Math.sin(phase*.72)*(isolated?.012:.032);
  building.rotation.x=Math.cos(phase*.61)*(isolated?.008:.018);
 }else{building.position.x+=(0-building.position.x)*.12;building.rotation.z*=.88;building.rotation.x*=.88;}
 controls.update();renderer.render(scene,camera);
}
setViewMode(true);setMode(false);animate();
})();
