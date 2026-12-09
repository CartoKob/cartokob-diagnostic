const OSM='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const CADASTRE='https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=CADASTRALPARCELS.PARCELLAIRE_EXPRESS&STYLE=PCI%20vecteur&TILEMATRIXSET=PM_0_19&TILEROW={y}&TILECOL={x}&TILEMATRIX={z}&FORMAT=image/png';
const fill=(tpl,z,x,y)=>tpl.replace('{z}',z).replace('{x}',x).replace('{y}',y);
function loadTile(url){
 return new Promise(resolve=>{
  const img=new Image();img.crossOrigin='anonymous';
  const timer=setTimeout(()=>resolve(null),9000);
  img.onload=()=>{clearTimeout(timer);resolve(img);};
  img.onerror=()=>{clearTimeout(timer);resolve(null);};
  img.src=url;
 });
}
// Image JPEG (data URL) d'une carte centrée sur le point : fond OpenStreetMap + parcellaire IGN + repère.
// Retourne null si le fond de carte n'a pas pu être chargé (le PDF se génère alors sans carte).
export async function buildMapImage(point,{zoom=18,width=1300,height=680}={}){
 try{
  const n=2**zoom,rad=point.lat*Math.PI/180;
  const px=(point.lon+180)/360*n*256,py=(1-Math.log(Math.tan(rad)+1/Math.cos(rad))/Math.PI)/2*n*256;
  const x0=px-width/2,y0=py-height/2;
  const tx0=Math.floor(x0/256),tx1=Math.floor((x0+width)/256),ty0=Math.floor(y0/256),ty1=Math.floor((y0+height)/256);
  const jobs=[];
  for(let tx=tx0;tx<=tx1;tx++)for(let ty=ty0;ty<=ty1;ty++)jobs.push(Promise.all([loadTile(fill(OSM,zoom,tx,ty)),loadTile(fill(CADASTRE,zoom,tx,ty))]).then(([base,cad])=>({tx,ty,base,cad})));
  const tiles=await Promise.all(jobs);
  if(!tiles.some(t=>t.base))return null;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#e9e6dc';ctx.fillRect(0,0,width,height);
  for(const t of tiles){const dx=Math.round(t.tx*256-x0),dy=Math.round(t.ty*256-y0);if(t.base)ctx.drawImage(t.base,dx,dy,256,256);}
  ctx.globalAlpha=.9;
  for(const t of tiles){const dx=Math.round(t.tx*256-x0),dy=Math.round(t.ty*256-y0);if(t.cad)ctx.drawImage(t.cad,dx,dy,256,256);}
  ctx.globalAlpha=1;
  const cx=width/2,cy=height/2;
  ctx.beginPath();ctx.arc(cx,cy,34,0,Math.PI*2);ctx.fillStyle='rgba(35,83,244,.15)';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#2353f4';ctx.stroke();
  ctx.beginPath();ctx.arc(cx,cy,13,0,Math.PI*2);ctx.fillStyle='#2353f4';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke();
  ctx.font='20px Arial, sans-serif';ctx.textAlign='right';const label='© OpenStreetMap · Parcellaire Express IGN / DGFiP';
  const w=ctx.measureText(label).width+16;ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(width-w,height-32,w,32);ctx.fillStyle='#333';ctx.fillText(label,width-8,height-9);
  return canvas.toDataURL('image/jpeg',.88);
 }catch{return null;}
}
