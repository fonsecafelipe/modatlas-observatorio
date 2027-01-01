// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { validatePackages } from '../src/package-validation.mjs';
import { fileURLToPath } from 'node:url';
const repository=fileURLToPath(new URL('../',import.meta.url));
import { maintenanceErrors, readMaintenance } from './check-maintenance.mjs';
import { licensing, packageFolder } from './package-folders.mjs';
import { checkImmutability } from '../src/package-immutability.mjs';
import { existsSync } from 'node:fs';
import { offerErrors } from '../src/package-selection.mjs';
import { checkNoncommercialPackages, NONCOMMERCIAL_ROOT, SCIENTIFIC_ROOT } from '../src/scientific-packages.mjs';

const result=validatePackages(fileURLToPath(new URL('../fixtures/packages/',import.meta.url)));
// Edição ativa e agenda de manutenção ficam fora das pastas de pacotes.
const maintenance=await readMaintenance(repository),real=await readMaintenance(repository,{scientific:true});
result.errors.push(...await maintenanceErrors(repository));
// Dados reais, quando houver: só direitos abertos no inventário oficial.
const folder=packageFolder(repository,{scientific:true}),scientific=folder.check(folder.root);
result.errors.push(...scientific.errors.map(e=>({...e,file:SCIENTIFIC_ROOT+'/'+e.file})));
// #8: pasta de uso não comercial, que só existe quando uma fonte cumprir a regra.
const restrictedRoot=fileURLToPath(new URL('../'+NONCOMMERCIAL_ROOT+'/',import.meta.url));
// Com erro em packages/, a comparação não teria base confiável.
const restricted=existsSync(restrictedRoot)&&!scientific.errors.length?checkNoncommercialPackages(restrictedRoot,{original:folder.root,rights:licensing(repository,'component-rights'),editions:licensing(repository,'source-editions')}):{errors:[],checked:0};
result.errors.push(...restricted.errors.map(e=>({...e,file:NONCOMMERCIAL_ROOT+'/'+e.file})));
// A seleção de cada edição 0.3.0 precisa passar pelo conversor. Só faz sentido em pastas já conformes.
if(!result.errors.length)for(const folder of ['fixtures/packages',SCIENTIFIC_ROOT,NONCOMMERCIAL_ROOT]){
  const root=fileURLToPath(new URL('../'+folder+'/',import.meta.url));
  if(existsSync(root))result.errors.push(...offerErrors(root).map(e=>({...e,file:folder+'/'+e.file})));
}
const base=process.env.PACKAGES_BASE_SHA;
if(base)result.errors.push(...checkImmutability(repository,base));
for(const e of result.errors)console.error(`[${e.rule}] ${JSON.stringify(e.file)}${e.row?' · registro '+e.row:''}`);
if(result.errors.length){if(result.errors.some(e=>e.rule==='SCHEMA_ENGINE'))console.error('A checagem de esquemas requer PowerShell 7.4 ou superior (pwsh no PATH).');console.error('Pacotes recusados. Consulte docs/DATA-VALIDATION.md.');process.exitCode=1;}
else console.log((maintenance.active?`Edição ativa: ${maintenance.active.release_id}. `:'')+(real.active?`Edição ativa com dados reais: ${real.active.release_id}. `:'')+`${result.checked} documentos conformes ao contrato piloto. ${scientific.checked?scientific.checked+' documentos com dados reais, todos com direitos abertos.':'Nenhum pacote com dados reais.'} ${restricted.checked?restricted.checked+' documentos de uso não comercial. ':''}Sem geração ou publicação.`);
for(const b of result.blocked)console.log(`[USE_BLOCKED] ${b.release}/${b.package}: ${b.components} componentes sem permissão atual.`);
