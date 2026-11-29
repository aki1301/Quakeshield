(function(){
"use strict";
const $=id=>document.getElementById(id);
const controls={intensity:$("intensity"),pga:$("pga"),duration:$("duration")};
let session=null, running=false, raf=0, last=0, currentSummary=null;
function params(){return {intensity:Number(controls.intensity.value),pga:Number(controls.pga.value)*9.80665,duration:Number(controls.duration.value)}}
function updateLabels(){
 $("intensity-value").textContent=Number(controls.intensity.value).toFixed(1);
 $("pga-value").textContent=Number(controls.pga.value).toFixed(2)+" g";
 $("duration-value").textContent=controls.duration.value+" s";
 $("total-time").textContent=Number(controls.duration.value).toFixed(1)+" s";
 window.quakeDashboardState={intensity:Number(controls.intensity.value),pga:Number(controls.pga.value),duration:Number(controls.duration.value)};
}
Object.values(controls).forEach(el=>el.addEventListener("input",updateLabels));
function fmt(n,d=2){return Number.isFinite(n)?n.toFixed(d):"—"}
function paintMetrics(s){
 $("conv-disp").textContent=fmt(s.conv.maxDisp*100);
 $("iso-disp").textContent=fmt(s.iso.maxDisp*100);
 $("conv-acc").textContent=fmt(s.conv.peakAcc);
 $("iso-acc").textContent=fmt(s.iso.peakAcc);
   const dispReduction = s.conv.maxDisp > 0
    ? (1 - s.iso.maxDisp / s.conv.maxDisp) * 100 : NaN;

  const accReduction = s.conv.peakAcc > 0
    ? (1 - s.iso.peakAcc / s.conv.peakAcc) * 100 : NaN;

  $("disp-reduction").textContent =
    Number.isFinite(dispReduction) ? fmt(dispReduction, 1) + "%" : "—";

  $("acc-reduction").textContent =
    Number.isFinite(accReduction) ? fmt(accReduction, 1) + "%" : "—";
}
function summary(s){return {convMaxDisp:s.conv.maxDisp,isoMaxDisp:s.iso.maxDisp,convPeakAcc:s.conv.peakAcc,isoPeakAcc:s.iso.peakAcc}}
function animateBuildings(s){
 const a=Math.min(1,Math.abs(s.conv.x)/.25),b=Math.min(1,Math.abs(s.iso.x)/.25);
 $("conv-model").style.transform="translateX("+fmt(s.conv.x*110,1)+"px) rotate("+fmt(s.conv.x*7,2)+"deg)";
 $("iso-model").style.transform="translateX("+fmt(s.iso.x*110,1)+"px) rotate("+fmt(s.iso.x*3,2)+"deg)";
}
function updateProgress(s){
 $("elapsed").textContent=fmt(s.t,1)+" s";
 $("progress").style.width=(100*s.t/s.duration)+"%";
 animateBuildings(s);
}
function finish(){
 if(!session)return;
 running=false;cancelAnimationFrame(raf);QuakePhysics.finalize(session);
 const sum=summary(session);currentSummary=sum;paintMetrics(session);
 QuakeCharts.render(session,sum);
 $("run-status").textContent="COMPLETED";
 try{
  QuakeStore.add({id:String(Date.now()),savedAt:new Date().toISOString(),intensity:session.intensity,pga:session.pga/9.80665,duration:session.duration,...sum,series:session.series});
 }catch(err){console.warn(err);alert(err.message||"Could not save this run.");}
 renderHistory();$("run-btn").disabled=false;$("run-btn").textContent="↻ Run again";
}
function tick(now){
 if(!running)return;
 if(!last)last=now;
 const elapsed=Math.min(.08,(now-last)/1000);last=now;
 const done=QuakePhysics.advance(session,elapsed*2.0);
 updateProgress(session);
 if(done){finish();return}
 raf=requestAnimationFrame(tick);
}
function run(){
 cancelAnimationFrame(raf);running=false;
 session=QuakePhysics.createSession(params());last=0;currentSummary=null;
 $("run-status").textContent="RUNNING";$("run-btn").disabled=true;$("run-btn").textContent="Simulation running…";
 ["conv-disp","iso-disp","conv-acc","iso-acc"].forEach(id=>$(id).textContent="—");
 QuakeCharts.render(session,null);updateProgress(session);running=true;raf=requestAnimationFrame(tick);
}
function reset(){
 cancelAnimationFrame(raf);running=false;session=null;currentSummary=null;
 $("run-status").textContent="READY";$("run-btn").disabled=false;$("run-btn").textContent="▶ Run simulation";
 $("progress").style.width="0%";$("elapsed").textContent="00.0 s";
 $("conv-model").style.transform="";$("iso-model").style.transform="";
 ["conv-disp","iso-disp","conv-acc","iso-acc"].forEach(id=>$(id).textContent="—");
 QuakeCharts.render(null,null);
}
function renderHistory(){
 const list=QuakeStore.load(),host=$("history-list");
 if(!list.length){host.className="empty";host.textContent="No completed simulations yet. Run a simulation to create your first record.";return}
 host.className="";
 host.innerHTML=list.map((r,i)=>`<div class="history-row"><div><b>Run ${list.length-i}</b><small>${new Date(r.savedAt).toLocaleString()}</small></div><div><b>${fmt(r.intensity,1)}</b><small>Intensity</small></div><div><b>${fmt(r.convMaxDisp*100)} / ${fmt(r.isoMaxDisp*100)}</b><small>Displacement cm · conv / isolated</small></div><div><b>${fmt(r.pga,2)} g</b><small>Peak ground acceleration</small></div><button data-run="${r.id}">View run</button></div>`).join("");
 host.querySelectorAll("[data-run]").forEach(btn=>btn.addEventListener("click",()=>{
  const entry=QuakeStore.load().find(x=>x.id===btn.dataset.run);
  if(!entry)return;
  if(entry.series){const fake={series:entry.series};QuakeCharts.render(fake,{convMaxDisp:entry.convMaxDisp,isoMaxDisp:entry.isoMaxDisp,convPeakAcc:entry.convPeakAcc,isoPeakAcc:entry.isoPeakAcc});}
  paintMetrics({conv:{maxDisp:entry.convMaxDisp,peakAcc:entry.convPeakAcc},iso:{maxDisp:entry.isoMaxDisp,peakAcc:entry.isoPeakAcc}});
  document.querySelector("#analytics").scrollIntoView({behavior:"smooth"});
 }));
}
$("run-btn").addEventListener("click",run);
$("reset-btn").addEventListener("click",reset);
$("clear-history").addEventListener("click",()=>{if(confirm("Clear all saved simulation history in this browser?")){QuakeStore.clear();renderHistory();}});
window.addEventListener("resize",()=>QuakeCharts.resize());
updateLabels();QuakeCharts.init();QuakeCharts.render(null,null);renderHistory();
const PRESETS={
 kobe:{intensity:6.9,pga:0.82,duration:20},
 bhuj:{intensity:7.7,pga:0.38,duration:30},
 tohoku:{intensity:9.0,pga:0.95,duration:40}
};
document.querySelectorAll(".preset-btn").forEach(btn=>btn.addEventListener("click",()=>{
 const p=PRESETS[btn.dataset.preset];if(!p)return;
 controls.intensity.value=p.intensity;controls.pga.value=p.pga;controls.duration.value=p.duration;
 document.querySelectorAll(".preset-btn").forEach(b=>b.classList.remove("active"));
 btn.classList.add("active");
 updateLabels();run();
}));

$("export-csv")?.addEventListener("click",()=>{
 const runs=QuakeStore.load();
 if(!runs.length){alert("Run at least one simulation before exporting.");return;}
 const headers=["Saved At","Intensity","PGA (g)","Duration (s)","Conv Max Disp (cm)","Iso Max Disp (cm)","Conv Peak Acc (m/s2)","Iso Peak Acc (m/s2)"];
 const rows=runs.map(r=>[
  r.savedAt,fmt(r.intensity,1),fmt(r.pga,2),r.duration,
  fmt(r.convMaxDisp*100,2),fmt(r.isoMaxDisp*100,2),fmt(r.convPeakAcc,2),fmt(r.isoPeakAcc,2)
 ]);
 const csv=[headers,...rows].map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));
 const a=document.createElement("a");a.href=url;a.download=`quakeshield-runs-${new Date().toISOString().slice(0,10)}.csv`;
 document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);
});
})();
