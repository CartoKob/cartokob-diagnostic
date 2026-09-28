import React,{useEffect,useState,useRef} from 'react';
import {ArrowUpRight,ArrowClockwise,DownloadSimple,PersonSimpleWalk,Buildings} from '@phosphor-icons/react';
import {loadDiagnostic,getJson,featureList} from './diagnostic.js';
import {SourceNotes} from './SourceNotes.jsx';
import {fmt} from './territory.js';
import {MarketSection} from './MarketSection.jsx';
import {featureLabel} from './feature-label.js';
export {featureLabel} from './feature-label.js';

function SourceItems({items,sourceKey}){const labels=[...new Set(items.map(x=>typeof x==='string'?x:featureLabel(x,sourceKey)))];return <p className="concise-result">{labels.join(' · ')}</p>;}
function Fact({label,value,accent}){return <div className={accent?`fact-${accent}`:''}><dt>{label}</dt><dd>{value}</dd></div>;}

function CountCard({label,src,accentHit}){
if(!src)return <div><dt>{label}</dt><dd>—</dd></div>;
if(src.status==='loading')return <div><dt>{label}</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error')return <div><dt>{label}</dt><dd className="fact-error">Indispo.</dd></div>;
const n=src.items.length;
const names=n?[...new Set(src.items.map(x=>typeof x==='string'?x:featureLabel(x,src.key)).filter(Boolean))].slice(0,3):[];
return <div className={n>0&&accentHit?'fact-hit':''}><dt>{label}</dt><dd className={n===0?'count-zero':'count-nonzero'}>{n===0?'Aucun':`${n}`}</dd>{names.length>0&&<p className="card-names">{names.join(' · ')}</p>}</div>;
}

function ProprietaireBlock({src}){
if(!src)return null;
if(src.status==='loading')return <div className="prop-block prop-loading"><span className="prop-icon">🔍</span><span>Recherche des propriétaires…</span></div>;
if(src.status==='error')return <div className="prop-block prop-unavail"><span className="prop-icon">🏠</span><span>Propriétaire · non disponible</span></div>;
const {items}=src;
const morales=items.filter(p=>p.isMoral);
const hasPrivate=items.length===0||(items.length>0&&items.some(p=>!p.isMoral));
if(!morales.length&&!hasPrivate)return null;
return <div className="prop-block">
<p className="prop-label">PROPRIÉTÉ</p>
<ul className="prop-list">
{morales.map((p,i)=><li key={i} className={p.isPublic?'prop-public':'prop-morale'}>
<span className="prop-tag">{p.isPublic?'PUBLIC':'SOCIÉTÉ'}</span>
<span className="prop-nom">{p.nom}</span>
</li>)}
{(hasPrivate||items.length===0)&&<li className="prop-prive">
<span className="prop-tag">PRIVÉ</span>
<span className="prop-nom">Propriétaire(s) personne(s) physique(s) · non diffusé en open data</span>
</li>}
</ul>
</div>;
}

function sourceValue(source,value){return !source||source.status==='loading'?'…':source.status==='error'?'Indisponible':value;}

/* ---- Bloc Promoteur ---- */
function ScotLine({src}){
if(!src||src.status==='loading')return <div><dt>SCoT</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error')return <div><dt>SCoT</dt><dd className="fact-error">Indisponible</dd></div>;
if(!src.items.length)return <div><dt>SCoT</dt><dd className="count-zero">Non couvert</dd></div>;
const nom=src.items.map(f=>f.properties?.nom||f.properties?.lib_doc||'SCoT').join(' · ');
return <div className="fact-hit"><dt>SCoT</dt><dd>{nom}</dd></div>;
}

function GpuDocLine({src}){
if(!src||src.status==='loading')return <div><dt>Doc. urbanisme</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error')return <div><dt>Doc. urbanisme</dt><dd className="fact-error">Indisponible</dd></div>;
if(!src.items.length)return <div><dt>Doc. urbanisme</dt><dd className="count-zero">Non retourné</dd></div>;
const f=src.items[0];const p=f.properties||{};
const type=p.typedoc||'Document';const nom=p.nom||'';
const url=p.urlfic;
return <div className="fact-hit"><dt>Doc. urbanisme</dt><dd>{url?<a href={url} target="_blank" rel="noreferrer">{type}{nom?' · '+nom:''} <ArrowUpRight size={12}/></a>:<>{type}{nom?' · '+nom:''}</>}</dd></div>;
}

function PprBlock({src}){
if(!src||src.status==='loading')return <div><dt>PPR</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error')return <div><dt>PPR</dt><dd className="fact-error">Indisponible</dd></div>;
if(!src.items.length)return <div><dt>PPR</dt><dd className="count-zero">Aucun PPR communal</dd></div>;
const approuves=src.items.filter(p=>p.etat_ppr==='APPROUVE');
const prescrits=src.items.filter(p=>p.etat_ppr==='PRESCRIT');
const risques=[...new Set(src.items.map(p=>p.lib_risque_jo).filter(Boolean))];
return <div className={approuves.length?'fact-hit':''}>
<dt>PPR {approuves.length?<span className="ppr-tag ppr-approuve">APPROUVÉ</span>:prescrits.length?<span className="ppr-tag ppr-prescrit">PRESCRIT</span>:null}</dt>
<dd>{risques.join(' · ')||src.items.length+' plan(s)'}</dd>
</div>;
}

function ZonePluLine({src}){
if(!src||src.status==='loading')return <div><dt>Zone PLU</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error')return <div><dt>Zone PLU</dt><dd className="fact-error">Indisponible</dd></div>;
if(!src.items.length)return <div><dt>Zone PLU</dt><dd className="count-zero">Non retournée</dd></div>;
const zones=[...new Set(src.items.map(x=>x.properties?.libelle||x.properties?.typezone||'?'))].join(' · ');
const desc=[...new Set(src.items.map(x=>x.properties?.liblong).filter(Boolean))].join(' · ');
return <div className="fact-hit"><dt>Zone PLU</dt><dd>{zones}{desc&&<span className="kpi-sub"> {desc}</span>}</dd></div>;
}

function RisquesLine({src}){
if(!src||src.status==='loading')return <div><dt>Risques naturels / techno.</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error')return <div><dt>Risques naturels / techno.</dt><dd className="fact-error">Indisponible</dd></div>;
if(!src.items.length)return <div><dt>Risques naturels / techno.</dt><dd className="count-zero">Aucun risque recensé</dd></div>;
const label=src.items.slice(0,3).join(' · ')+(src.items.length>3?' +'+( src.items.length-3):'');
return <div className="fact-hit"><dt>Risques ({src.items.length})</dt><dd>{label}</dd></div>;
}

function ServitudesLine({src}){
if(!src||src.status==='loading')return <div><dt>Servitudes SUP surfaciques</dt><dd className="fact-loading">…</dd></div>;
if(src.status==='error'||!src.items?.length)return <div><dt>Servitudes SUP surfaciques</dt><dd className="count-zero">{src?.status==='error'?'Indisponible':'Aucune au point'}</dd></div>;
const names=[...new Set(src.items.map(x=>featureLabel(x,'supSurface')).filter(Boolean))].slice(0,3);
return <div className="fact-hit"><dt>Servitudes SUP ({src.items.length})</dt><dd>{names.join(' · ')}</dd></div>;
}

/* ---- Bloc Tissu économique ---- */
const NAF_SEC={A:'Agriculture',B:'Industries extractives',C:'Industrie manufacturière',D:'Énergie',E:'Eau & environnement',F:'Construction',G:'Commerce',H:'Transport & logistique',I:'Hôtellerie & restauration',J:'Information & communication',K:'Finance & assurance',L:'Immobilier',M:'Services spécialisés',N:'Services administratifs',O:'Administration publique',P:'Enseignement',Q:'Santé & action sociale',R:'Arts, sports & loisirs',S:'Autres services',T:'Ménages employeurs',U:'Org. extraterritoriales'};
function EntreprisesBlock({src}){
if(!src||src.status==='loading')return <section className="diagnostic-section"><h3>Tissu économique · 500 m</h3><p>Chargement…</p></section>;
if(src.status==='error')return <section className="diagnostic-section"><h3>Tissu économique · 500 m</h3><p className="data-warning">Données indisponibles</p></section>;
if(!src.items?.length)return <section className="diagnostic-section"><h3>Tissu économique · 500 m</h3><p className="empty-result">Aucun établissement actif dans ce périmètre</p></section>;
const bySec={};for(const e of src.items){const s=e.section||'?';bySec[s]=(bySec[s]||0)+1;}
const topSec=Object.entries(bySec).sort((a,b)=>b[1]-a[1]).slice(0,5);
const total=src.items.length;
return <section className="diagnostic-section">
<h3>Tissu économique · 500 m</h3>
<p className="eco-summary"><strong>{total}</strong> établissement{total>1?'s':''} actif{total>1?'s':''} recensé{total>1?'s':''} dans un rayon de 500 m</p>
<dl className="readable-facts eco-facts">
{topSec.map(([s,n])=><div key={s}><dt>{NAF_SEC[s]||s}</dt><dd>{n}</dd></div>)}
</dl>
<p className="eco-note">Source : API Recherche d&apos;entreprises · data.gouv.fr</p>
</section>;
}

/* ---- Bloc Services Publics ---- */
function ServicesBlock({src}){
if(!src||src.status==='loading')return <section className="diagnostic-section"><h3>Services publics de proximité</h3><p>Chargement…</p></section>;
if(src.status==='error')return <section className="diagnostic-section"><h3>Services publics de proximité</h3><p className="data-warning">Données indisponibles</p></section>;
if(!src.items?.length)return <section className="diagnostic-section"><h3>Services publics de proximité</h3><p className="empty-result">Aucun service public référencé pour cette commune</p></section>;
const visible=src.items.slice(0,12);
const rest=src.items.length-12;
return <section className="diagnostic-section">
<h3>Services publics de proximité · {src.items.length} référencé{src.items.length>1?'s':''}</h3>
<ul className="services-list">
{visible.map((s,i)=><li key={i} className="service-item">
<span className="service-nom">{s.nom}</span>
{s.type&&<span className="service-type">{s.type}</span>}
<span className="service-actions">
{s.telephone&&<a href={`tel:${s.telephone.replace(/\s/g,'')}`} className="service-tel">{s.telephone}</a>}
{s.url&&<a href={s.url} target="_blank" rel="noreferrer" className="service-link">Fiche <ArrowUpRight size={11}/></a>}
</span>
</li>)}
{rest>0&&<li className="service-more">+{rest} autre{rest>1?'s':''} sur <a href="https://lannuaire.service-public.fr/" target="_blank" rel="noreferrer">service-public.fr <ArrowUpRight size={11}/></a></li>}
</ul>
</section>;
}

export function Diagnostic({city,point,onGeometry,onIsochrone}){
const walkController=useRef(null);
useEffect(()=>()=>walkController.current?.abort(),[]);
const [data,setData]=useState({}),[retry,setRetry]=useState(0),[walk,setWalk]=useState('idle');
const [audience,setAudience]=useState('agent');
useEffect(()=>{const controller=new AbortController();setData({});setWalk('idle');setWalkError('');onGeometry([]);onIsochrone(null);walkController.current?.abort();loadDiagnostic(point,city.code,{signal:controller.signal,onUpdate:(key,result)=>{if(!controller.signal.aborted){setData(d=>({...d,[key]:result}));if(key==='parcel'&&result.status==='success')onGeometry(result.items);}}});return()=>controller.abort();},[point,city.code,retry]);
const [walkError,setWalkError]=useState('');
async function isochrone(){walkController.current?.abort();const controller=new AbortController();walkController.current=controller;setWalk('loading');setWalkError('');try{const d=await getJson('https://valhalla1.openstreetmap.de/isochrone',{signal:controller.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({locations:[{lat:point.lat,lon:point.lon}],costing:'pedestrian',contours:[{time:15,color:'265de1'}],polygons:true,generalize:25})});if(controller.signal.aborted)return;if(!featureList(d).length)throw Error();onIsochrone(d);setWalk('success');}catch{if(controller.signal.aborted)return;setWalk('error');setWalkError('Le calcul piéton est indisponible. Réessayez dans quelques instants.');}}
const [pdfError,setPdfError]=useState(''),[pdfBusy,setPdfBusy]=useState(false);
async function exportReport(){
setPdfError('');
const tab=window.open('about:blank','_blank');
if(!tab){setPdfError('Autorisez les fenêtres surgissantes pour ouvrir la synthèse PDF, puis réessayez.');return;}
tab.opener=null;tab.document.title='CartoKob - Préparation du PDF';tab.document.body.textContent='Préparation de votre synthèse CartoKob…';setPdfBusy(true);
try{const {createDiagnosticPdf}=await import('./report-pdf.js');const pdf=createDiagnosticPdf({city,point,data});const url=URL.createObjectURL(pdf.output('blob'));if(tab.closed){URL.revokeObjectURL(url);return;}tab.location.replace(url);setTimeout(()=>URL.revokeObjectURL(url),600000);}
catch{if(!tab.closed)tab.close();setPdfError("La synthèse PDF n'a pas pu être créée. Réessayez.");}
finally{setPdfBusy(false);}
}

const parcel=data.parcel,urban=data.urban;
const parcelId=parcel?.items?.length===1?parcel.items[0].properties?.idu:null;

/* Valeur parcelle+urba */
const parcelRef=parcel?.items?.length?parcel.items.map(x=>`${x.properties.section||''} ${x.properties.numero||''}`.trim()).join(' · '):'Non identifiée';
const parcelSurf=parcel?.items?.length===1&&parcel.items[0].properties.contenance!=null?fmt(parcel.items[0].properties.contenance)+' m²':'Non disponible';
const zonePlu=urban?.items?.length?[...new Set(urban.items.map(x=>x.properties.libelle||x.properties.typezone||'?'))].join(' · '):'Non retournée';
const zoneDesc=urban?.items?.length?[...new Set(urban.items.map(x=>x.properties.liblong||'Non renseignée'))].join(' · '):'Non retournée';

return <>
<p className="eyebrow">DIAGNOSTIC DU LIEU</p>
<h2 id="detail-title">{parcel?.items?.length===1?"Votre parcelle":"Votre sélection"} à {city.nom}.</h2>
<p className="dialog-intro">{point.label||'Point sélectionné sur la carte'}<br/><span>{point.lat.toFixed(5)}° N · {point.lon.toFixed(5)}° E</span></p>
<div className="report-actions">
<button onClick={()=>setRetry(x=>x+1)}><ArrowClockwise/> Actualiser</button>
<button onClick={exportReport} disabled={pdfBusy||Object.keys(data).length===0||Object.values(data).some(d=>d.status==='loading')}><DownloadSimple/> {pdfBusy?'Préparation…':'Ouvrir la synthèse PDF'}</button>
</div>
{pdfError&&<p role="alert" className="data-warning">{pdfError}</p>}

{/* Audience tabs */}
<div className="audience-nav">
<button className={'audience-btn'+(audience==='agent'?' active':'')} onClick={()=>setAudience('agent')}>Agent</button>
<button className={'audience-btn'+(audience==='promoteur'?' active':'')} onClick={()=>setAudience('promoteur')}><Buildings size={14}/> Promoteur</button>
</div>

{/* BLOC 1 : Parcelle, PLU & Propriété */}
<section className="diagnostic-section diag-block-primary">
<h3>Parcelle et urbanisme</h3>
<dl className="readable-facts colored-facts">
<Fact label="Parcelle" value={sourceValue(parcel,parcelRef)} accent="sage"/>
<Fact label="Surface cadastrale" value={sourceValue(parcel,parcelSurf)} accent="sand"/>
<Fact label="Zone PLU" value={sourceValue(urban,zonePlu)} accent="lavender"/>
<Fact label="Description de la zone" value={sourceValue(urban,zoneDesc)} accent="blue"/>
</dl>
<ProprietaireBlock src={data.proprietaire}/>
</section>

{/* BLOC PROMOTEUR : Foncier & Constructibilité */}
{audience==='promoteur'&&<section className="diagnostic-section promoteur-section">
<h3>Foncier &amp; Constructibilité</h3>
<dl className="readable-facts colored-facts promoteur-facts">
<GpuDocLine src={data.gpuDoc}/>
<ZonePluLine src={data.urban}/>
<ScotLine src={data.scot}/>
<PprBlock src={data.ppr}/>
<RisquesLine src={data.risks}/>
<ServitudesLine src={data.supSurface}/>
</dl>
<div className="promoteur-links">
<a href={`https://www.geoportail-urbanisme.gouv.fr/map/#tile=1&lon=${point.lon}&lat=${point.lat}&zoom=17`} target="_blank" rel="noreferrer">Géoportail de l&apos;urbanisme <ArrowUpRight size={12}/></a>
<a href="https://artificialisation.developpement-durable.gouv.fr/cartographie" target="_blank" rel="noreferrer">Cartographie ZAN / Artificialisation <ArrowUpRight size={12}/></a>
<a href="https://www.georisques.gouv.fr/" target="_blank" rel="noreferrer">Géorisques <ArrowUpRight size={12}/></a>
</div>
<p className="promoteur-disclaimer">Doc. d&apos;urbanisme, zone PLU, SCoT, PPR et servitudes SUP vérifiés au point exact. Risques à l&apos;échelle communale (GASPAR). Pour le taux d&apos;artificialisation voir le portail ZAN. La constructibilité effective reste à vérifier dans les documents opposables.</p>
</section>}

{/* BLOC Tissu économique (promoteur uniquement) */}
{audience==='promoteur'&&<EntreprisesBlock src={data.entreprises}/>}

{/* BLOC 2 : Bâtiments (si identifié) */}
{data.buildings&&<section className="diagnostic-section">
<h3>Bâtiments · BDNB</h3>
{data.buildings.status==='loading'?<p>Chargement…</p>:data.buildings.status==='error'?<p className="data-warning">Données indisponibles</p>:data.buildings.items.length?<SourceItems items={data.buildings.items} sourceKey="buildings"/>:<p className="empty-result">Aucun groupe de bâtiments identifié</p>}
</section>}

{/* BLOC 3 : Servitudes (grille compacte) */}
<section className="diagnostic-section">
<h3>Servitudes d&apos;utilité publique</h3>
<dl className="readable-facts sup-facts">
<CountCard label="Surfaciques" src={data.supSurface} accentHit/>
<CountCard label="Linéaires" src={data.supLine} accentHit/>
<CountCard label="Ponctuelles" src={data.supPoint} accentHit/>
{(data.supSurface?.items?.length>0||data.supLine?.items?.length>0||data.supPoint?.items?.length>0)&&
<div className="sup-detail-col">
{['supSurface','supLine','supPoint'].flatMap(k=>(data[k]?.items||[]).map(x=>typeof x==='string'?x:featureLabel(x,k)).filter(Boolean)).slice(0,6).map((s,i)=><span key={i} className="sup-tag">{s}</span>)}
</div>}
</dl>
</section>

{/* BLOC 4 : Risques */}
{data.risks&&<section className="diagnostic-section">
<h3>Risques recensés · GASPAR</h3>
{data.risks.status==='loading'?<p>Chargement…</p>:data.risks.status==='error'?<p className="data-warning">Données indisponibles</p>:data.risks.items.length?<SourceItems items={data.risks.items} sourceKey="risks"/>:<p className="empty-result">Aucun risque retourné pour cette commune</p>}
</section>}

{/* BLOC 5 : Environnement (grille compacte) */}
<section className="diagnostic-section">
<h3>Zonages environnementaux</h3>
<dl className="readable-facts env-facts">
<CountCard label="Natura 2000 Habitats" src={data.nature} accentHit/>
<CountCard label="Natura 2000 Oiseaux" src={data.birds} accentHit/>
<CountCard label="ZNIEFF Type I" src={data.znieff} accentHit/>
<CountCard label="ZNIEFF Type II" src={data.znieff2} accentHit/>
<CountCard label="Réserves naturelles" src={data.reserve} accentHit/>
<CountCard label="Parcs naturels rég." src={data.regionalPark} accentHit/>
</dl>
</section>

{/* BLOC Services publics (tous les onglets) */}
<ServicesBlock src={data.services}/>

{/* BLOC 6 : Accessibilité à pied */}
<section className="diagnostic-section">
<h3>Accessibilité à pied · 15 min</h3>
<button className="walk-button" onClick={isochrone} disabled={walk==='loading'}>
<PersonSimpleWalk/>{walk==='loading'?'Calcul en cours…':walk==='success'?"Recalculer l'isochrone":'Calculer les 15 min à pied'}
</button>
{walk==='success'&&<p className="empty-result">Zone affichée sur la carte.</p>}
{walkError&&<p role="status" className="data-warning">{walkError}</p>}
</section>

{/* Marché immobilier */}
{parcelId&&<MarketSection city={city} parcelId={parcelId}/>}

<SourceNotes>
<h4>Diagnostic parcellaire</h4>
{Object.values(data).filter(d=>d.key&&d.url).map(d=><p key={d.key}><a href={d.url} target="_blank" rel="noreferrer">{d.title} · {d.source}</a>{d.queriedAt?' · '+new Date(d.queriedAt).toLocaleDateString('fr-FR'):''}</p>)}
<p>Zonages vérifiés au point, pas sur toute la parcelle. Un résultat vide ne prouve pas une absence de contrainte. La constructibilité reste à vérifier dans les documents opposables. DPE associé au groupe de bâtiments, à vérifier pour le logement. Les risques et PPR sont communaux. Taux d&apos;artificialisation à l&apos;échelle de la commune. Marche : estimation Valhalla / OpenStreetMap, accessibilité PMR non vérifiée. Tissu économique : établissements actifs dans un rayon de 500 m, source API Recherche d&apos;entreprises. Services publics : annuaire de l&apos;administration à l&apos;échelle communale.</p>
<div className="source-links">
<a href={`https://www.geoportail-urbanisme.gouv.fr/map/#tile=1&lon=${point.lon}&lat=${point.lat}&zoom=17`} target="_blank" rel="noreferrer">Documents d&apos;urbanisme <ArrowUpRight/></a>
<a href={`https://www.georisques.gouv.fr/api/v1/rapport_pdf?latlon=${point.lon},${point.lat}`} target="_blank" rel="noreferrer">Rapport Géorisques <ArrowUpRight/></a>
</div>
</SourceNotes>
</>;
}
