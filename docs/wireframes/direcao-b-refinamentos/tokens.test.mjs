// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { MAPA, CINZA, DIRECOES, elementosNovos, contraste } from './tokens.mjs';

for(const [id,{tokens:t,tempo,distancia}] of Object.entries(DIRECOES)){
  for(const [a,b] of [
    ['g1','fundo'],['g2','fundo'],['tx2','fundo'],['g1','g6'],['g2','g6'],
    ['inverso','acao'],['cab-texto','cab-fundo'],['cab-ativo','cab-fundo'],
    ['acao','selecao'],['avisoTxt','aviso']
  ]){
    const r=contraste(t[a],t[b]);
    assert.ok(r>=4.5,id+': '+a+'/'+b+' '+r.toFixed(2)+' abaixo de 4,5');
    console.log(id,a+'/'+b,r.toFixed(2));
  }
  for(const [a,b] of [['linha-ui','fundo'],['linha-ui','g6'],['foco','fundo'],['foco-cab','cab-fundo']]){
    const r=contraste(t[a],t[b]);
    assert.ok(r>=3,id+': '+a+'/'+b+' '+r.toFixed(2)+' abaixo de 3');
  }
  assert.ok(tempo<=250&&distancia<=8,'movimento breve');
}
assert.deepEqual(elementosNovos(['painel|A|0'],['painel|A|0','cartao|B|1']),['cartao|B|1']);
assert.deepEqual(elementosNovos(['painel|A|0'],['painel|A|0']),[]);
for(const mapa of [MAPA,CINZA]){
  assert.equal(new Set(mapa.tons).size,4);
  assert.ok(!mapa.tons.includes(mapa.vazio));
  assert.notEqual(mapa.linha,mapa.halo);
}
console.log('Tokens e seleção de novas superfícies: OK.');
