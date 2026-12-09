// Plan vectoriel autour du point : parcelles (API Carto) + bâtiments (BD TOPO). Aucune image : le rendu ne dépend pas du lecteur PDF.
async function getJson(url,ms=9000){const r=await fetch(url,{signal:AbortSignal.timeout(ms)});if(!r.ok)throw new Error(r.status);return r.json();}
export async function fetchPlan(point,{dx=.0030,dy=.0015}={}){
 const {lat,lon}=point;
 const poly={type:'Polygon',coordinates:[[[lon-dx,lat-dy],[lon+dx,lat-dy],[lon+dx,lat+dy],[lon-dx,lat+dy],[lon-dx,lat-dy]]]};
 const bbox=`${lat-dy},${lon-dx},${lat+dy},${lon+dx},urn:ogc:def:crs:EPSG::4326`;
 const [parcels,buildings]=await Promise.all([
  getJson('https://apicarto.ign.fr/api/cadastre/parcelle?_limit=500&geom='+encodeURIComponent(JSON.stringify(poly))).then(d=>d.features||[]).catch(()=>[]),
  getJson('https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&OUTPUTFORMAT=application/json&COUNT=500&SRSNAME=EPSG:4326&PROPERTYNAME=geometrie&BBOX='+encodeURIComponent(bbox)).then(d=>d.features||[]).catch(()=>[]),
 ]);
 return parcels.length||buildings.length?{parcels,buildings}:null;
}
