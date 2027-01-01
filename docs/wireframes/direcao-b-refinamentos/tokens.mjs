// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Tokens experimentais da direção B. A cartografia não muda ao comparar a identidade.
export const MAPA = {
  mar:'#e9edf3', vazio:'#fdfdfd', tons:['#c2d2ec','#86a6d6','#426eb0','#193e78'],
  linha:'#63341b', halo:'#ffffff', realce:'#162033', pt:'#193e78', ponto:'#193e78'
};
export const CINZA = {
  mar:'#e3e3e3', vazio:'#ffffff', tons:['#d0d0d0','#a1a1a1','#686868','#303030'],
  linha:'#131313', halo:'#ffffff', realce:'#000000', pt:'#000000', ponto:'#000000'
};
export const DIRECOES = {
  institucional: {
    nome:'B1 · Acervo', tempo:140, distancia:3,
    tokens:{'cab-fundo':'#182333','cab-texto':'#ffffff','cab-borda':'#8b9aaf','cab-ativo':'#b7d0f9',
      'g1':'#182333','g2':'#4a596e','g3':'#7c8ba0','g4':'#c5cfdb','g5':'#e4e9ef','g6':'#f1f4f8',
      fundo:'#ffffff',tx2:'#435168',apagado:'#687489',inverso:'#ffffff',acao:'#234877',selecao:'#e2eaf4',fronteira:'#a6b1bc',
      aviso:'#fff0ce',avisoTxt:'#523714',foco:'#2359b3','foco-cab':'#d9e8ff', 'linha-ui':'#7c8ba0'}
  },
  expressivo: {
    nome:'B2 · Conexões', tempo:210, distancia:7,
    tokens:{'cab-fundo':'#173cbb','cab-texto':'#ffffff','cab-borda':'#b7caff','cab-ativo':'#edf3ff',
      'g1':'#15213b','g2':'#485976','g3':'#7a8aaf','g4':'#becbe1','g5':'#e2e9f6','g6':'#f0f4fd',
      fundo:'#ffffff',tx2:'#394b69',apagado:'#687489',inverso:'#ffffff',acao:'#173cbb',selecao:'#e4ebff',fronteira:'#a6b1bc',
      aviso:'#fff0ce',avisoTxt:'#523714',foco:'#173cbb','foco-cab':'#ffffff','linha-ui':'#7a8aaf'}
  },
  analitico: {
    nome:'B3 · Instrumento', tempo:110, distancia:0,
    tokens:{'cab-fundo':'#101f32','cab-texto':'#ffffff','cab-borda':'#9fadc0','cab-ativo':'#a8d5d7',
      'g1':'#172635','g2':'#43566a','g3':'#718398','g4':'#bcc9d6','g5':'#e1e7ee','g6':'#eef2f5',
      fundo:'#ffffff',tx2:'#3e5065',apagado:'#617387',inverso:'#ffffff',acao:'#185762',selecao:'#deeff0',fronteira:'#a6b1bc',
      aviso:'#fff0ce',avisoTxt:'#523714',foco:'#185762','foco-cab':'#d1f3f2','linha-ui':'#718398'}
  }
};
export function elementosNovos(anterior, atual) {
  const velhos = new Set(anterior);
  return atual.filter(id => !velhos.has(id));
}
export function contraste(a, b) {
  const lum = hex => {
    const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(c => c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
    return 0.2126*r+0.7152*g+0.0722*b;
  };
  const [x,y] = [lum(a),lum(b)].sort((a,b)=>b-a);
  return (x+0.05)/(y+0.05);
}