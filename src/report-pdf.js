import {jsPDF} from 'jspdf';
import {featureLabel} from './feature-label.js';
const navy='#101f52',muted='#637086',paper='#faf7f0',ok='#2f8f5b',warn='#d9822b',off='#9aa3b2',line='#cbd0d4';
const ENV=['nature','birds','znieff','znieff2','reserve','regionalPark'];
const ENV_NAME={nature:'Natura 2000 habitats',birds:'Natura 2000 oiseaux',znieff:'ZNIEFF I',znieff2:'ZNIEFF II',reserve:'Réserve naturelle',regionalPark:'Parc naturel régional'};
const clean=value=>String(value??'Non renseigné').replace(/[  ]/g,' ').replace(/[–—‑]/g,'-').replace(/[’‘]/g,"'").replace(/œ/g,'oe').replace(/Œ/g,'OE');
const labelOf=(item,key)=>typeof item==='string'?item:item?.nom?item.nom:featureLabel(item,key);
// Libellés distincts avec leur nombre d'occurrences : « Zone UD (x3) ».
function distinct(items,key){const map=new Map();for(const it of items||[]){const l=clean(labelOf(it,key)).trim();if(l)map.set(l,(map.get(l)||0)+1);}return [...map].map(([l,n])=>n>1?`${l} (x${n})`:l);}
const sample=(list,max)=>list.length>max?`${list.slice(0,max).join(' ; ')} ; +${list.length-max} autre(s)`:list.join(' ; ');
// Lignes de la synthèse : {label,status:'ok'|'warn'|'off',text}
function essentials(data){
 const rows=[],get=k=>data[k];
 const down=d=>!d||d.status==='error'||d.status==='loading';
 const p=get('parcel');
 if(p){rows.push(down(p)?{label:'Parcelle',status:'off',text:'Source indisponible'}:p.items.length?{label:'Parcelle',status:'ok',text:p.items.length>1?`${p.items.length} parcelles au point : ${sample(distinct(p.items,'parcel'),2)}`:labelOf(p.items[0],'parcel')}:{label:'Parcelle',status:'off',text:'Aucune parcelle retournée à ce point'});}
 const u=get('urban');
 if(u)rows.push(down(u)?{label:'Zonage PLU',status:'off',text:'Source indisponible'}:u.items.length?{label:'Zonage PLU',status:'ok',text:sample(distinct(u.items,'urban'),3)}:{label:'Zonage PLU',status:'warn',text:'Aucune zone d\'urbanisme retournée : vérifier en mairie (RNU possible)'});
 const sups=['supSurface','supLine','supPoint'].map(k=>get(k)).filter(Boolean);
 if(sups.length){const bad=sups.filter(down).length;const items=sups.flatMap(d=>d.status==='success'?d.items.map(i=>({d,i})):[]);
  const labels=[...new Set(items.map(({d,i})=>clean(labelOf(i,d.key))))];
  rows.push(items.length?{label:'Servitudes',status:'warn',text:`${items.length} servitude(s) au point : ${sample(labels,3)}`}:bad===sups.length?{label:'Servitudes',status:'off',text:'Sources indisponibles'}:{label:'Servitudes',status:bad?'off':'ok',text:bad?'Aucune servitude détectée, mais une source est indisponible':'Aucune servitude au point'});}
 const r=get('risks'),ppr=get('ppr');
 if(r){const list=r.status==='success'?r.items:[];const pn=ppr?.status==='success'?ppr.items.length:null;
  rows.push(down(r)?{label:'Risques commune',status:'off',text:'Source indisponible'}:{label:'Risques commune',status:list.length?'warn':'ok',text:list.length?`${list.length} risque(s) recensé(s) : ${sample(list.map(clean),4)}${pn?` ; ${pn} PPR`:''}`:'Aucun risque recensé par GASPAR pour la commune'});}
 const envs=ENV.map(k=>get(k)).filter(Boolean);
 if(envs.length){const found=envs.filter(d=>d.status==='success'&&d.items.length);const bad=envs.filter(down).length;
  rows.push(found.length?{label:'Environnement',status:'warn',text:sample(found.map(d=>`${ENV_NAME[d.key]} : ${sample(distinct(d.items,d.key),2)}`),3)}:{label:'Environnement',status:bad?'off':'ok',text:bad?`Aucun périmètre détecté, ${bad} source(s) indisponible(s)`:'Aucun périmètre protégé au point'});}
 const b=get('buildings');
 if(b)rows.push(down(b)?{label:'Bâtiments',status:'off',text:'Source indisponible'}:b.items.length?{label:'Bâtiments',status:'ok',text:`${b.items.length} groupe(s) de bâtiments${b.items[0]?.properties?.annee_construction?` · construction ${b.items[0].properties.annee_construction}`:''}${b.items[0]?.properties?.classe_bilan_dpe?` · DPE ${b.items[0].properties.classe_bilan_dpe}`:''}`}:{label:'Bâtiments',status:'off',text:'Aucun bâtiment associé à la parcelle'});
 const o=get('proprietaire');
 if(o)rows.push(down(o)?{label:'Propriétaires',status:'off',text:'Source indisponible'}:o.items.length?{label:'Propriétaires',status:'ok',text:sample(distinct(o.items,'proprietaire'),2)}:{label:'Propriétaires',status:'off',text:'Aucune personne morale diffusée (les personnes physiques ne le sont pas)'});
 const e=get('entreprises');
 if(e)rows.push(down(e)?{label:'Activité 500 m',status:'off',text:'Source indisponible'}:{label:'Activité 500 m',status:'ok',text:`${e.items.length}${e.truncated||e.items.length>=25?'+':''} établissement(s) actif(s)`});
 const s=get('services');
 if(s)rows.push(down(s)?{label:'Services publics',status:'off',text:'Source indisponible'}:{label:'Services publics',status:'ok',text:`${s.items.length} service(s) dans la commune`});
 return rows;
}
export function createDiagnosticPdf({city,point,data,mapImage=null,now=new Date()}){
 const pdf=new jsPDF({unit:'mm',format:'a4'});let y=24;
 pdf.setProperties({title:`CartoKob - Synthèse ${city.nom}`,subject:'Diagnostic territorial et parcellaire',author:'CartoKob',creator:'CartoKob'});
 function page(){pdf.setFillColor(paper);pdf.rect(0,0,210,297,'F');pdf.setTextColor(navy);pdf.setFont('times','bold');pdf.setFontSize(25);pdf.text('CartoKob',18,18);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(muted);pdf.text('COMPRENDRE LES TERRITOIRES',192,15,{align:'right'});pdf.text('POUR AGIR DEMAIN',192,19,{align:'right'});pdf.setDrawColor(line);pdf.line(18,24,192,24);y=34;}
 function room(height){if(y+height>275){pdf.addPage();page();}}
 function text(value,{size=10,color=navy,font='helvetica',style='normal',gap=3,width=174}={}){pdf.setFont(font,style);pdf.setFontSize(size);const lines=pdf.splitTextToSize(clean(value),width);const lineHeight=size*.46;for(const l of lines){room(lineHeight);pdf.setFont(font,style);pdf.setFontSize(size);pdf.setTextColor(color);pdf.text(l,18,y);y+=lineHeight;}y+=gap;}
 function heading(label,size=17){room(20);y+=3;text(label,{font:'times',style:'bold',size,gap:3});}
 page();
 text('FICHE PARCELLAIRE',{size:9,color:muted,gap:7});text(city.nom,{font:'times',size:30,style:'bold',gap:2});
 text(`${point.label||'Point sélectionné sur la carte'} | ${city.departement?.nom||''} | Commune ${city.code} | ${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`,{size:9,color:muted,gap:4});
 if(mapImage){const h=174*680/1300;pdf.addImage(mapImage,'JPEG',18,y,174,h);pdf.setDrawColor(line);pdf.rect(18,y,174,h);y+=h+2;text('Repère bleu : point sélectionné. Lignes : parcellaire cadastral.',{size:8,color:muted,gap:3});}
 heading('L\'essentiel');
 const rows=essentials(data),colors={ok,warn,off};
 for(const row of rows){
  pdf.setFont('helvetica','normal');pdf.setFontSize(9.5);const lines=pdf.splitTextToSize(clean(row.text),132);const h=Math.max(7,lines.length*4.3+3);room(h);
  pdf.setDrawColor('#e3dfd3');pdf.line(18,y+h-.5,192,y+h-.5);
  pdf.setFillColor(colors[row.status]);pdf.circle(20,y+3.2,1.6,'F');
  pdf.setFont('helvetica','bold');pdf.setFontSize(9.5);pdf.setTextColor(navy);pdf.text(clean(row.label),25,y+4);
  pdf.setFont('helvetica','normal');pdf.setTextColor(row.status==='off'?muted:navy);pdf.text(lines,60,y+4);y+=h;
 }
 y+=2;room(12);pdf.setFontSize(7.5);pdf.setTextColor(muted);
 [[ok,'Rien à signaler / renseigné'],[warn,'À vérifier'],[off,'Indisponible ou non conclu']].forEach(([c,l],i)=>{pdf.setFillColor(c);pdf.circle(20+i*55,y+1,1.2,'F');pdf.text(l,23.5+i*55,y+2);});y+=8;
 text('Lecture au point sélectionné : les zonages ne sont pas testés sur toute la surface de la parcelle. Une absence de résultat ne démontre pas une absence de risque ou de règle. Le zonage seul ne permet pas de conclure à la constructibilité : consultez les documents d\'urbanisme opposables et les services compétents.',{size:8.5,color:muted,gap:2});
 text(`Édité le ${now.toLocaleString('fr-FR')} | Version de travail`,{size:8,color:muted});
 pdf.addPage();page();
 heading('Détail des sources');
 text('Résultats dédoublonnés ; les listes longues sont tronquées. Les liens ouvrent la source pour vérification.',{size:8.5,color:muted,gap:2});
 for(const d of Object.values(data)){
  room(22);text(d.title,{style:'bold',size:10.5,gap:1});
  const state=d.status==='error'?'SOURCE INDISPONIBLE':d.status==='loading'?'CONSULTATION EN COURS':`${d.items.length} résultat(s)`;
  text(`${d.scope} - ${state}`,{size:8.5,color:d.status==='error'?'#98492e':muted,gap:1});
  if(d.status==='success'&&d.items.length){const list=distinct(d.items,d.key);text(sample(list,12),{size:9,gap:1});}
  else if(d.status==='success')text('Aucun objet retourné à cet emplacement : aucune conclusion favorable ne peut en être déduite.',{size:9,gap:1});
  else text(d.status==='error'?'Le service n\'a pas répondu correctement. Aucun résultat ne peut être conclu.':'Les résultats ne sont pas encore disponibles.',{size:9,gap:1});
  if(d.truncated)text('Résultats partiels : consulter la source pour la liste complète.',{size:8.5,color:'#98492e',gap:1});
  if(d.key==='risks')text('Risques GASPAR à l\'échelle de la commune : ils ne caractérisent pas l\'exposition exacte de la parcelle.',{size:8.5,color:'#98492e',gap:1});
  if(d.key==='buildings')text('Données du groupe de bâtiments : un éventuel DPE doit être vérifié pour le logement concerné.',{size:8.5,color:'#98492e',gap:1});
  {const src=clean(`Source : ${d.source}${d.queriedAt?' | '+new Date(d.queriedAt).toLocaleString('fr-FR'):''}`);room(5);pdf.setFont('helvetica','normal');pdf.setFontSize(7.5);pdf.setTextColor(d.url?'#2353f4':muted);if(d.url)pdf.textWithLink(src+'  (ouvrir)',18,y+1,{url:d.url});else pdf.text(src,18,y+1);y+=4;}
  y+=2.5;
 }
 const count=pdf.getNumberOfPages();for(let i=1;i<=count;i++){pdf.setPage(i);pdf.setDrawColor(line);pdf.line(18,282,192,282);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(muted);pdf.text('CartoKob | Aide à la décision',18,288);pdf.text(`${i} / ${count}`,192,288,{align:'right'});}
 return pdf;
}
