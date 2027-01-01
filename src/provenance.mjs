// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
export const VALUE_ORIGINS = [
  'reported','estimated_by_source','imputed_by_source','carried_forward_source','modeled_by_source',
  'provisional','revised','atlas_derived','atlas_converted','unknown_origin'
];
export const SOURCE_ROLES = ['canonical','validator','national_detail','candidate','context'];
export const COMPATIBILITY_STATUSES = ['equivalent','non_equivalent','pending','not_applicable'];
export function layerKey(resourceId, layerId) { return `${resourceId}/${layerId}`; }
export function originLabel(origin) {
  return ({reported:'valor reportado',estimated_by_source:'estimativa da fonte',imputed_by_source:'imputado pela fonte',carried_forward_source:'valor histórico repetido pela fonte',modeled_by_source:'modelado pela fonte',provisional:'dado provisório',revised:'dado revisado',atlas_derived:'derivado pelo atlas',atlas_converted:'unidade convertida pelo atlas',unknown_origin:'origem estatística não recuperada'})[origin] || origin || 'origem não informada';
}
export function originFromSourceFlag(flag) {
  const normalized=String(flag||'').trim().toLowerCase();
  if(!normalized)return 'unknown_origin';
  // "unofficial", "not revised" e semelhantes não podem herdar a classificação que negam
  const has=term=>new RegExp(`(?<!\\b(?:not|non)[\\s-]+)\\b${term}`).test(normalized);
  if(has('official value'))return 'reported';
  if(has('estimated value'))return 'estimated_by_source';
  if(has('imputed'))return 'imputed_by_source';
  if(has('carried')||has('repeated'))return 'carried_forward_source';
  if(has('provisional'))return 'provisional';
  if(has('revised'))return 'revised';
  return 'unknown_origin';
}
export function assertBgsApiValueIsSafe(entry) {
  if(entry?.value===0&&!entry?.source_flag_original)throw new Error('BGS API: zero sem flag original não pode ser aceito como zero observado.');
  return true;
}
function assertEquivalentOverride(override,compatibility,where){
  if(override&&!validateCompatibility({...override,compatibility:override.compatibility||compatibility}))throw new Error(`Substituição de fonte sem equivalência completa em ${where}.`);
}
function clone(value){return value==null?value:JSON.parse(JSON.stringify(value));}
export function applyProvenance(resources, provenance={}) {
  const result=clone(resources||[]),layerRules=provenance.layers||{};
  for(const resource of result)for(const layer of resource.stages||[]){
    const key=layerKey(resource.id,layer.id),rule=layerRules[key]||{};
    layer.audit_sources=clone(rule.audit_sources||layer.audit_sources||[]);
    layer.data_quality=clone(rule.data_quality||layer.data_quality||{source_level:null,coverage:layer.coverage?.complete?'global':'partial',provenance_complete:false,flags_preserved:false,independent_audit:false,notes:'Camada legado ainda não auditada pela v3.'});
    layer.canonical_source_status=rule.canonical_source_status||'active';
    // na camada, a troca de fonte pode só corrigir a referência; quando a equivalência é declarada, precisa ser completa
    if(rule.source_override?.compatibility)assertEquivalentOverride(rule.source_override,null,key);
    if(rule.source_override)layer.source=clone(rule.source_override);
    if(rule.methodology_append){layer.methodology=layer.methodology||{};layer.methodology.notes=`${layer.methodology.notes||''} ${rule.methodology_append}`.trim();}
    if(rule.withdraw_values){const oldCount=Object.values(layer.values||{}).filter(v=>['reported','reported_zero'].includes(v?.status)).length;layer.withdrawn_values_count=oldCount;layer.values={};layer.coverage={...(layer.coverage||{}),scope:'source_identified_values_pending_ingestion',complete:false,reported_country_count:0,has_other_aggregate:false};delete layer.coverage.world_total;delete layer.coverage.other_value;}
    let defaultOrigin=rule.default_value_origin||'unknown_origin';
    if(defaultOrigin==='atlas_converted'&&!layer.methodology?.conversion)defaultOrigin=rule.upstream_value_origin||'unknown_origin';
    if(defaultOrigin==='atlas_derived'&&!layer.methodology?.derivation)defaultOrigin='modeled_by_source';
    for(const [iso,entry] of Object.entries(layer.values||{})){
      const valueRule=rule.values?.[iso]||{};
      entry.value_origin=valueRule.value_origin||entry.value_origin||defaultOrigin;
      if(valueRule.upstream_value_origin||rule.upstream_value_origin)entry.upstream_value_origin=valueRule.upstream_value_origin||rule.upstream_value_origin;
      if(valueRule.source_flag_original!=null)entry.source_flag_original=valueRule.source_flag_original;else if(entry.source_flag_original==null)entry.source_flag_original=null;
      if(valueRule.source_flag_meaning!=null)entry.source_flag_meaning=valueRule.source_flag_meaning;
      if(valueRule.source_override)entry.source_override=clone(valueRule.source_override);else if(entry.source_override==null)entry.source_override=null;
      if(valueRule.compatibility)entry.compatibility=clone(valueRule.compatibility);
      assertEquivalentOverride(entry.source_override,entry.compatibility,`${key}/${iso}`);
      if(valueRule.audit)entry.audit=clone(valueRule.audit);
    }
  }
  return result;
}
export function validateCompatibility(override){if(!override)return true;const c=override.compatibility;return !!c&&c.status==='equivalent'&&c.definition_match===true&&c.unit_match===true&&c.period_match===true&&c.scope_match===true;}
