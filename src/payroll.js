import Engine from 'publicodes';
import rules from 'modele-social';
export const payrollVersion='modele-social 11.1.0 / publicodes 1.10.4 / paie décembre 2026 annualisée';
const engine=new Engine(rules,{logger:{log(){},warn(){},error(){}}});
const cache=new Map();
export function payroll(o={}){
 const mode=o.salaryInputMode||'gross';
 const amount=Number(mode==='gross'?o.grossSalary:(o.salaryAmount??o.grossSalary))||0;
 if(amount<0||!Number.isFinite(amount))throw Error('Rémunération invalide');
 const key=JSON.stringify([mode,amount,o.atmpRate??.7,o.healthMonthly??0]);if(cache.has(key))return cache.get(key);
 const situation={
 'date':'01/12/2026','entreprise . catégorie juridique':"'SAS'",'dirigeant . exonérations . ACRE':'non',
 'entreprise . salariés . effectif . seuil':"'moins de 5'",'entreprise . date de création':'01/01/2021',
 'entreprise . TVA':'oui','établissement . commune . département':"'75'",
 'salarié . régimes spécifiques . alsace moselle':'non',"situation personnelle . domiciliation fiscale à l'étranger":'non',
 'salarié . rémunération . avantages en nature':'non','salarié . régimes spécifiques . taux réduits':'non',
 'salarié . cotisations . exonérations . JEI':'non','salarié . coût total employeur . aides . emploi franc . éligible':'non',
 'salarié . cotisations . prévoyances . santé . montant':`${Number(o.healthMonthly)||0} €/mois`,
 'salarié . cotisations . prévoyances . santé . taux employeur':'100%',
 'établissement . taux ATMP':`${o.atmpRate??.7}%`
 };
 const input={gross:'salarié . contrat . salaire brut',net:'salarié . rémunération . net . à payer avant impôt',cost:'salarié . coût total employeur'}[mode];
 if(!input)throw Error('Type de rémunération invalide');
 situation[input]=`${amount} €/an`;engine.setSituation(situation);
 const read=k=>{const x=engine.evaluate({valeur:k,unité:'€/an'});if(!Number.isFinite(x.nodeValue))throw Error(`Paie non calculable : ${k}`);return x.nodeValue;};
 const gross=read('salarié . contrat . salaire brut'),net=read('salarié . rémunération . net . à payer avant impôt'),taxable=read('salarié . rémunération . net . imposable'),cost=read('salarié . coût total employeur');
 const rgdu=engine.evaluate('salarié . cotisations . exonérations . RGDU').nodeValue;
 if(rgdu)throw Error('La RGDU ne doit pas être appliquée au président');
 const result={gross,net,taxable,cost,rgdu:0,version:payrollVersion,assumptions:'Président SASU sans ACRE, moins de 5 salariés, métropole hors Alsace-Moselle, sans avantages en nature, entreprise assujettie TVA. AT/MP et mutuelle paramétrables. Paie annuelle à taux de décembre 2026.'};
 if(cache.size>2000)cache.clear();cache.set(key,result);return result;
}
