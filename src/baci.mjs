// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
export function parseCsvLine(line){
  const out=[]; let field='', quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(quoted){
      if(ch==='"' && line[i+1]==='"'){field+='"';i++;}
      else if(ch==='"') quoted=false;
      else field+=ch;
    }else if(ch==='"') quoted=true;
    else if(ch===','){out.push(field);field='';}
    else field+=ch;
  }
  out.push(field);
  return out;
}

export function normalizeHs6(code){
  return String(code??'').replace(/\D/g,'').padStart(6,'0');
}

export function numericOrNull(value){
  if(value==null || value==='') return null;
  const n=Number(value);
  return Number.isFinite(n)?n:null;
}

export function addToCountry(map, code, valueKusd, quantityT){
  if(!map.has(code)) map.set(code,{country_code:Number(code),value_kusd:0,quantity_t:0,value_rows:0,quantity_rows:0});
  const item=map.get(code);
  if(Number.isFinite(valueKusd)){item.value_kusd+=valueKusd;item.value_rows++;}
  if(Number.isFinite(quantityT)){item.quantity_t+=quantityT;item.quantity_rows++;}
}

export function mapToSortedArray(map,countries){
  return [...map.values()].map(item=>{
    const meta=countries.get(item.country_code)||{};
    return {
      country_code:item.country_code,
      iso3:meta.iso3||null,
      country_name:meta.name||null,
      value_kusd:Number(item.value_kusd.toFixed(6)),
      quantity_t:Number(item.quantity_t.toFixed(6)),
      value_rows:item.value_rows,
      quantity_rows:item.quantity_rows
    };
  }).sort((a,b)=>b.value_kusd-a.value_kusd || b.quantity_t-a.quantity_t);
}
