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
 const rows=[],get=k=>data[k],down=d=>!d||d.status!=='success';
 const add=(label,status,text)=>rows.push({label,status,text});
 const p=get('parcel');
 if(!down(p)&&p.items.length)add('Parcelle','ok',p.items.length>1?`${p.items.length} parcelles au point : ${sample(distinct(p.items,'parcel'),2)}`:labelOf(p.items[0],'parcel'));
 const u=get('urban');
 if(!down(u))add('Zonage PLU',u.items.length?'ok':'warn',u.items.length?sample(distinct(u.items,'urban'),3):'Aucune zone retournée : vérifier en mairie (RNU possible)');
 const sups=['supSurface','supLine','supPoint'].map(k=>get(k)).filter(Boolean),okSups=sups.filter(d=>!down(d));
 if(okSups.length){const items=okSups.flatMap(d=>d.items.map(i=>({d,i})));const labels=[...new Set(items.map(({d,i})=>clean(labelOf(i,d.key))))];
  add('Servitudes',items.length?'warn':'ok',items.length?`${items.length} au point : ${sample(labels,3)}`:`Aucune au point${okSups.length<sups.length?` (${okSups.length}/${sups.length} sources)`:''}`);}
 const r=get('risks'),ppr=get('ppr');
 if(!down(r)){const pn=ppr?.status==='success'?ppr.items.length:0;add('Risques commune',r.items.length?'warn':'ok',r.items.length?`${sample(r.items.map(clean),5)}${pn?` ; ${pn} PPR`:''}`:'Aucun risque recensé');}
 const envs=ENV.map(k=>get(k)).filter(Boolean),okEnv=envs.filter(d=>!down(d)),found=okEnv.filter(d=>d.items.length);
 if(okEnv.length)add('Environnement',found.length?'warn':'ok',found.length?sample(found.map(d=>`${ENV_NAME[d.key]} : ${sample(distinct(d.items,d.key),2)}`),3):`Aucun périmètre protégé au point${okEnv.length<envs.length?` (${okEnv.length}/${envs.length} sources)`:''}`);
 const b=get('buildings');
 if(!down(b)&&b.items.length){const q=b.items[0].properties||{};add('Bâtiments','ok',`${b.items.length} groupe(s)${q.annee_construction?` · construit en ${q.annee_construction}`:''}${q.classe_bilan_dpe?` · DPE ${q.classe_bilan_dpe}`:''}`);}
 const o=get('proprietaire');
 if(!down(o)&&o.items.length)add('Propriétaires','ok',sample(distinct(o.items,'proprietaire'),2));
 const e=get('entreprises');
 if(!down(e))add('Activité 500 m','ok',`${e.items.length}${e.truncated||e.items.length>=25?'+':''} établissement(s) actif(s)`);
 const sv=get('services');
 if(!down(sv)&&sv.items.length)add('Services publics','ok',`${sv.items.length} dans la commune`);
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
 text(`${point.label||'Point sélectionné'} | ${city.departement?.nom||''} | ${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`,{size:9,color:muted,gap:3});
 if(mapImage){const h=174*520/1000;pdf.addImage(mapImage,'PNG',18,y,174,h,undefined,'FAST');pdf.setDrawColor(line);pdf.rect(18,y,174,h,'S');y+=h+3;}
 heading('L\'essentiel',16);
 const colors={ok,warn};
 for(const row of essentials(data)){
  pdf.setFont('helvetica','normal');pdf.setFontSize(9.5);const lines=pdf.splitTextToSize(clean(row.text),132);const h=Math.max(7,lines.length*4.3+3);room(h);
  pdf.setDrawColor('#e3dfd3');pdf.line(18,y+h-.5,192,y+h-.5);
  pdf.setFillColor(colors[row.status]);pdf.circle(20,y+3.2,1.6,'F');
  pdf.setFont('helvetica','bold');pdf.setFontSize(9.5);pdf.setTextColor(navy);pdf.text(clean(row.label),25,y+4);
  pdf.setFont('helvetica','normal');pdf.setTextColor(navy);pdf.text(lines,60,y+4);y+=h;
 }
 y+=2;text('Lecture au point sélectionné, pas sur toute la parcelle. Une absence de résultat ne prouve pas une absence de risque ou de règle ; le zonage seul ne vaut pas constructibilité.',{size:8,color:muted,gap:1});
 text(`Édité le ${now.toLocaleDateString('fr-FR')} · Vert : renseigné / rien à signaler · Orange : à vérifier`,{size:8,color:muted,gap:0});
 const detail=Object.values(data).filter(d=>d.status==='success'&&d.items.length&&distinct(d.items,d.key).some(l=>!/^Périmètre identifié/.test(l)));
 if(detail.length){
  pdf.addPage();page();heading('Détail',16);
  for(const d of detail){
   const list=sample(distinct(d.items,d.key),d.key==='entreprises'||d.key==='services'?8:10);
   pdf.setFont('helvetica','normal');pdf.setFontSize(8.5);const lines=pdf.splitTextToSize(clean(list),174).slice(0,4);room(8+lines.length*3.8);
   pdf.setFont('helvetica','bold');pdf.setFontSize(9.5);pdf.setTextColor(navy);pdf.text(clean(d.title),18,y+3);
   if(d.url){pdf.setFont('helvetica','normal');pdf.setFontSize(7.5);pdf.setTextColor('#2353f4');pdf.textWithLink('source',192-pdf.getTextWidth('source'),y+3,{url:d.url});}
   y+=6.5;pdf.setFont('helvetica','normal');pdf.setFontSize(8.5);pdf.setTextColor(navy);pdf.text(lines,18,y);y+=lines.length*3.8+3;
  }
 }
 const count=pdf.getNumberOfPages();for(let i=1;i<=count;i++){pdf.setPage(i);pdf.setDrawColor(line);pdf.line(18,282,192,282);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(muted);pdf.text('CartoKob | Aide à la décision',18,288);pdf.text(`${i} / ${count}`,192,288,{align:'right'});}
 return pdf;
}
