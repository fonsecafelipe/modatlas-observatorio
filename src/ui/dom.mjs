// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Referências da página, preenchidas uma vez por initDom.
export const dom = {};
const IDS = ['loadFailure','spaces','accessButton','accessDialog','helpButton','workspace','stage','compose','themes','intro','addLayerButton','compareStagesButton','display','showMap','showTable','analyze','clearView','shareButton','resourceHint','viewStatus','lessonReturn','backCard','resume','compareBar','skipMap','mapCanvas','primaryMapCard','primaryMapCaption','primaryMapWrap','comparisonMapMount','tooltip','tableView','countrySearch','tableSearchStatus','rows','layerAnnouncer','reading','handle','tabs','resourceRail','intent','query','closeTopics','axes','resourceGroups','preview','readBody','legend','phoneActions','analysisPanel','analysisGrid','learn','lessons','lessonsNote','drawerBackdrop','countryPanel','countryDrawerTitle','countryCloseButton','activeCountrySummary','countryContent','helpDialog','helpTitle','pointsHelp','layerInfoDialog','layerInfoTitle','layerInfoSwitch','metaPanel','industrialSiteDialog','industrialSiteTitle','industrialSiteContent','shareDialog','shareContent','shareStatus','about','legal'];

export function initDom() {
  for (const id of IDS) {
    dom[id] = document.getElementById(id);
    if (!dom[id]) throw new Error(`Elemento ausente na página: ${id}`);
  }
  dom.editionLine = document.getElementById('editionLine'); // só na página científica
  dom.svg = document.getElementById('worldmap');
  dom.mapIsoList = [...dom.svg.querySelectorAll('path.country')].map(path => path.id);
}

export function refocus(selector) { document.querySelector(selector)?.focus({ preventScroll: true }); }
