// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Deterministic synthetic data. Never read or import the scientific data directory.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const DEMO = { id:'demo-synthetic', publisher:'ModAtlas — dados fictícios', title:'Fixture de interface (sem dados científicos)', role:'canonical', source_level:3, readiness:'demo_only', resources:[] };
const period='DEMO — sem ano real';
const hash = text => createHash('sha256').update('MODATLAS-DEMO-ONLY-v1:'+text).digest().readUInt32BE(0);
// Ordem histórica do sorteio. Alterar a escala ou a ordem dos contornos não troca os dados da demonstração.
const sampleCodes = `
FJI TZA ESH CAN USA KAZ UZB PNG IDN ARG CHL COD SOM KEN SDN TCD HTI DOM RUS BHS
FLK NOR GRL ATF TLS ZAF LSO MEX URY BRA BOL PER COL PAN CRI NIC HND SLV GTM BLZ
VEN GUY SUR FRA ECU PRI JAM CUB ZWE BWA NAM SEN MLI MRT BEN NER NGA CMR TGO GHA
CIV GIN GNB LBR SLE BFA CAF COG GAB GNQ ZMB MWI MOZ SWZ AGO BDI ISR LBN MDG PSE
GMB TUN DZA JOR ARE QAT KWT IRQ OMN VUT KHM THA LAO MMR VNM PRK KOR MNG IND BGD
BTN NPL PAK AFG TJK KGZ TKM IRN SYR ARM SWE BLR UKR POL AUT HUN MDA ROU LTU LVA
EST DEU BGR GRC TUR ALB HRV CHE LUX BEL NLD PRT ESP IRL NCL SLB NZL AUS LKA CHN
TWN ITA DNK GBR ISL AZE GEO PHL MYS BRN SVN FIN SVK CZE ERI JPN PRY YEM SAU ATA
CYN CYP MAR EGY LBY ETH DJI SOL UGA RWA BIH MKD SRB MNE KOS TTO SSD
`.trim().split(/\s+/);
export async function loadDemoData(root) {
  const read = async name => JSON.parse(await readFile(join(root,'fixtures',name),'utf8'));
  const schema=await read('resource-schema.json'), allCountries=await read('countries.json');
  const map=await readFile(join(root,'src','map.svg'),'utf8');
  const codes=[...map.matchAll(/<path\s+id=["']([A-Z]{3})["'][^>]*class=["'][^"']*country/g)].map(m=>m[1]);
  const countries=Object.fromEntries(codes.map(code=>[code,allCountries[code]||code]));
  const source={...DEMO,resources:schema.map(r=>r.id)};
  const resources=schema.map(r=>({
    id:r.id,label:r.label,family:r.family,hue:r.hue,description:'Recurso demonstrativo. Todos os valores desta prévia são fictícios.',
    context:[],stages:r.stages.map(s=>{
      const point=s.stage_type==='industrial_points';
      const sel=sampleCodes.filter(iso=>hash(r.id+'/'+s.id+'/'+iso)%5===0).slice(0,28);
      const values=point?{}:Object.fromEntries(sel.map(iso=>{
        const v=hash('value/'+r.id+'/'+s.id+'/'+iso)%900+100;
        return [iso,{value:v,status:'reported',value_origin:'modeled_by_source',reference_period:period}];
      }));
      const total=Object.values(values).reduce((n,x)=>n+x.value,0);
      return {...s,reference_period:period,unit:point?'planta fictícia':'u. demo',
        source:{source_id:source.id,publisher:source.publisher,title:source.title},
        coverage:{scope:'demo_only',complete:false,reported_country_count:Object.keys(values).length,has_other_aggregate:false,world_total:point?undefined:total},
        methodology:{definition:'Medida fictícia para teste de interface',notes:'Números gerados deterministicamente por hash. Não comparáveis a dados reais.',is_proxy:false},
        scale:{type:'log1p'},data_quality:{source_level:3,coverage:'partial',provenance_complete:true,independent_audit:false,flags_preserved:false,notes:'Somente demonstração'},audit_sources:[],canonical_source_status:'active',values};
    })
  }));
  const pointResource='fibras-celulosicas-manufaturadas';
  const industrialEvidence={version:'demo-only',entries:[{
    id:'demo-site-01',resource_id:pointResource,country:'BRA',site:'Instalação fictícia A',producer:'Empresa fictícia',subnational_location:'Localização de teste',
    metric:'demo',measure_type:'nominal_site_capacity',value:321,unit:'u. demo',reference_period:period,source_id:source.id,cartographic:false,national_total:false,
    notes:'Posição e medida artificiais, não representam nenhuma instalação real.',latitude:-15,longitude:-50,coordinate_basis:'locality_centroid',coordinate_precision:'locality',coordinate_source_id:source.id
  }]};
  const nationalDetails={BRA:[{family:'materiais',resource_id:'algodao',label:'Detalhe fictício de interface',value:123,unit:'u. demo',reference_period:period,source_id:source.id,value_origin:'modeled_by_source',notes:'Número sintético; sem vínculo com país ou fonte real.'}]};
  const globalContext={version:'demo-only',entries:[{id:'demo-context-01',resource_ids:['poliester'],label:'Contexto fictício',value:456,unit:'u. demo',reference_period:period,source_id:source.id,cartographic:false,scope:'global',value_origin:'modeled_by_source',notes:'Apenas demonstração.'}]};
  return {catalog:{version:'redesign-demo',title:'ModAtlas — Redesign (DEMO)',subtitle:'Ambiente de desenvolvimento com dados fictícios.',default_resource:'algodao',families:[
    {id:'materiais',label:'Matérias da moda',description:'Grupo de recursos para demonstração.'},
    {id:'infraestrutura',label:'Infraestrutura digital',description:'Grupo de recursos para demonstração.'},
    {id:'energia',label:'Energia',description:'Grupo de recursos para demonstração.'}],provenance_schema_version:3,demo_only:true},
    countries,resources,sourceRegistry:[source],nationalDetails,auditFindings:[],globalContext,industrialEvidence,comparabilityAudits:[]};
}
