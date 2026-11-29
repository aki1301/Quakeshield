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
camera.position.set(12.5,9.5,15.5);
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

// Architectural envelope: a contemporary five-storey glass office tower.
// The exterior is deliberately detailed as a curtain-wall system rather than a single glass box.
const facadeGroup=new THREE.Group();building.add(facadeGroup);
const curtainGlass=new THREE.MeshPhysicalMaterial({color:0x397fa5,metalness:.48,roughness:.16,transparent:true,opacity:.88,side:THREE.DoubleSide,clearcoat:.8,clearcoatRoughness:.12});
const glassAlt=new THREE.MeshPhysicalMaterial({color:0x183d5b,metalness:.42,roughness:.2,transparent:true,opacity:.94,side:THREE.DoubleSide,clearcoat:.65});
const mullionMat=new THREE.MeshStandardMaterial({color:0x9eb9c9,metalness:.78,roughness:.24});
const darkMetal=new THREE.MeshStandardMaterial({color:0x172b3e,metalness:.62,roughness:.32});
const concreteMat=new THREE.MeshStandardMaterial({color:0x9baab5,metalness:.08,roughness:.84});
const warmMat=new THREE.MeshStandardMaterial({color:0xc6a77a,metalness:.25,roughness:.45});
const greenMat=new THREE.MeshStandardMaterial({color:0x347b61,roughness:.82});
const floorY=(f)=>f*floorH;
// Ground-level podium and continuous horizontal floor-edge spandrels.
box(facadeGroup,5.05,.28,4.25,0,.12,0,concreteMat,"Podium plinth","A robust podium visually anchors the office tower at ground level.");
for(let f=0;f<floors;f++){
 const y=f*floorH;
 // Front and rear curtain-wall bays, separated into individual glazed panels.
 for(let side of [-1,1]){
  const z=side*(depth/2+.105);
  for(let bay=0;bay<4;bay++){
   const x=-1.65+bay*1.1;
   const pane=new THREE.Mesh(new THREE.BoxGeometry(1.02,1.02,.045),((f+bay)%3===0)?glassAlt:curtainGlass);
   pane.position.set(x,y+.72,z);pane.castShadow=true;facadeGroup.add(pane);
  }
  box(facadeGroup,4.55,.20,.16,0,y+.12,z,mullionMat,"Horizontal façade band","Horizontal spandrel bands conceal floor edges and visually separate each office level.");
  for(let x of [-2.2,-1.65,-1.1,-.55,0,.55,1.1,1.65,2.2])
   box(facadeGroup,.055,1.28,.095,x,y+.72,z,mullionMat,"Curtain-wall mullion","Vertical aluminium mullions hold the glazed curtain-wall panels in this conceptual façade.");
 }
 // Left and right elevations.
 for(let side of [-1,1]){
  const x=side*(width/2+.105);
  for(let bay=0;bay<3;bay++){
   const z=-1.2+bay*1.2;
   const pane=new THREE.Mesh(new THREE.BoxGeometry(.045,1.02,1.12),((f+bay)%2===0)?curtainGlass:glassAlt);
   pane.position.set(x,y+.72,z);pane.castShadow=true;facadeGroup.add(pane);
  }
  box(facadeGroup,.16,.20,3.75,x,y+.12,0,mullionMat,"Side façade spandrel","A metal spandrel band marks the floor edge on the side elevation.");
  for(let z of [-1.8,-1.2,-.6,0,.6,1.2,1.8])
   box(facadeGroup,.095,1.28,.055,x,y+.72,z,mullionMat,"Side curtain-wall mullion","Vertical mullions divide the side curtain wall into glazed bays.");
 }
}
// Distinctive double-height glazed lobby and framed entrance.
const lobbyGlass=new THREE.MeshPhysicalMaterial({color:0x78b9ce,metalness:.25,roughness:.12,transparent:true,opacity:.72,side:THREE.DoubleSide});
const lobby=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.15,.055),lobbyGlass);lobby.position.set(0,.78,depth/2+.19);facadeGroup.add(lobby);
box(facadeGroup,2.3,.10,.72,0,1.42,depth/2+.36,darkMetal,"Entrance canopy","A projecting metal canopy marks the main entrance to the office building.");
for(let x of [-1.18,1.18])box(facadeGroup,.10,1.45,.12,x,.78,depth/2+.22,mullionMat,"Entrance portal frame","The entrance portal frames the glazed lobby doors.");
// Roof slab, parapet, rooftop mechanical penthouse and screened HVAC units.
box(facadeGroup,5.05,.20,4.25,0,floors*floorH+.10,0,concreteMat,"Roof slab","The roof slab caps the building and supports rooftop service equipment.");
for(const [w,h,d,x,y,z] of [
 [5.05,.30,.14,0,floors*floorH+.30,depth/2+.02],[5.05,.30,.14,0,floors*floorH+.30,-depth/2-.02],
 [.14,.30,4.25,-width/2-.02,floors*floorH+.30,0],[.14,.30,4.25,width/2+.02,floors*floorH+.30,0]
])box(facadeGroup,w,h,d,x,y,z,darkMetal,"Roof parapet","The parapet forms a clean finished edge around the roof.");
box(facadeGroup,1.45,.68,1.15,.85,floors*floorH+.58,-.35,darkMetal,"Rooftop service penthouse","A small rooftop service enclosure represents lift and building-services equipment.");
for(let i=0;i<3;i++){
 const unit=box(facadeGroup,.42,.34,.52,-1.25+i*.48,floors*floorH+.40,-.65,mullionMat,"Rooftop HVAC unit","Rooftop mechanical equipment is commonly screened from the main façade.");
 box(facadeGroup,.30,.035,.38,-1.25+i*.48,floors*floorH+.59,-.65,darkMetal,"HVAC grille","A simple grille detail represents rooftop ventilation equipment.");
}
// Low planting beds and stylized trees at the entrance for architectural scale.
for(let side of [-1,1]){
 box(facadeGroup,.55,.22,.62,side*2.95,.02,1.25,greenMat,"Landscape planter","Landscape planters add scale and context to the office entrance.");
 const trunk=cylinder(facadeGroup,.055,.075,.72,side*2.95,.48,1.25,warmMat,"Tree trunk","A stylized landscape tree beside the entrance.");
 const crown=new THREE.Mesh(new THREE.SphereGeometry(.42,14,12),new THREE.MeshStandardMaterial({color:0x397d68,roughness:.9}));crown.position.set(side*2.95,.98,1.25);facadeGroup.add(crown);
}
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
 frameGroup.visible=!architectural;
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
 shaking=false;building.position.set(0,0,0);building.rotation.set(0,0,0);camera.position.set(12.5,9.5,15.5);controls.target.set(0,3.5,0);controls.update();
 document.getElementById("earthquake-toggle").textContent="▶ Start earthquake";status.textContent="MODEL VIEW RESET";
});
function animate(){
 requestAnimationFrame(animate);
 const dt=.016;
 if(shaking){
  const st=window.quakeDashboardState||{pga:0.35,intensity:6.5};
  const scale=Math.min(2.6,Math.max(0.25,st.pga/0.35));
  const speed=10+(st.intensity-3)*1.1;
  phase+=dt*speed;
  const groundX=(Math.sin(phase)*.14+Math.sin(phase*2.1)*.04)*scale;
  building.position.x=groundX*(isolated?.38:1);
  building.rotation.z=Math.sin(phase*.72)*(isolated?.010:.028)*scale;
  building.rotation.x=Math.cos(phase*.61)*(isolated?.006:.015)*scale;
  status.textContent=`SHAKING · SYNCED TO ${st.pga.toFixed(2)} g PGA (M ${st.intensity.toFixed(1)})`;
 }else{
  building.position.x+=(0-building.position.x)*.12;
  building.rotation.z*=.88;building.rotation.x*=.88;
 }
 controls.update();renderer.render(scene,camera);
}
setViewMode(true);setMode(false);animate();
})();
