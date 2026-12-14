import {payroll} from './payroll.js';
// Annual French resident mainland simulation. Monetary amounts in euros; rates in percent.
export const defaults = {
 payrollMode:'official',salaryInputMode:'gross',salaryAmount:null,atmpRate:.7,healthMonthly:0,spouseIncomeMode:'after',spouseStatus:'salary',csmExemptConfirmed:false,csmAdjustment:0,otherCapitalIncomePresent:false,cfptype:'liberal',
 ca:75000, activity:'bnc', joint:true, spouseIncome:28000, spouseCash:31000,
 otherIncome:0, otherCash:0, microRate:25.6, cfpRate:.2, vatMicro:false, vatSasu:true,
 expenses:[], grossSalary:30000, employerRate:42, employeeRate:22, taxableSalaryRate:81,
 assumeDeductible:false, reducedIS:true, distribution:100, dividendTax:'pfu', pfuRate:31.4, socialDividendRate:18.6,
 km:0, cv:5, electric:false, carCost:0, investment:0, amortization:0,
 capital:1000, legalReserve:0, taxDeduction:0, taxCredits:0,
 irBounds:[11600,29579,84577,181917], irRates:[0,11,30,41,45],
 salaryDeductionMin:509,salaryDeductionMax:14555,decoteSingle:897,decoteJoint:1483,
 priorCa:0,priorPriorCa:0,historyConfirmed:false
};
const n=x=>Math.max(0,Number(x)||0), pct=x=>Math.min(100,n(x))/100;
export function ik(distance,cv=5,electric=false){
 const d=n(distance), p=Math.max(3,Math.min(7,Math.round(n(cv))));
 const table={3:[.529,.316,1065,.370],4:[.606,.340,1330,.407],5:[.636,.357,1395,.427],6:[.665,.374,1457,.447],7:[.697,.394,1515,.470]};
 const [a,b,c,e]=table[p];return (d<=5000?d*a:d<=20000?d*b+c:d*e)*(electric?1.2:1);
}
export function incomeTax(income,joint=false,options={}){
 const o={...defaults,...options},parts=joint?2:1,x=n(income)/parts;
 let prev=0,tax=0; const bounds=[...o.irBounds,Infinity];
 bounds.forEach((b,i)=>{tax+=Math.max(0,Math.min(x,b)-prev)*o.irRates[i]/100;prev=b;});
 tax*=parts; const discount=Math.min(tax,Math.max(0,(joint?o.decoteJoint:o.decoteSingle)-tax*.4525));
 return Math.max(0,tax-discount);
}
export function calculate(input={}){
 const o={...defaults,...input},warnings=[];
 for(const key of ['ca','grossSalary','spouseIncome','spouseCash','otherIncome','otherCash','investment','amortization','km','carCost','healthMonthly','csmAdjustment','employerRate','taxDeduction','taxCredits','priorCa','priorPriorCa','capital','legalReserve','salaryDeductionMin','salaryDeductionMax','decoteSingle','decoteJoint'])if(!Number.isFinite(Number(o[key]))||Number(o[key])<0)throw Error(`Valeur invalide : ${key}`);
 for(const key of ['employeeRate','taxableSalaryRate','microRate','cfpRate','distribution','pfuRate','socialDividendRate','atmpRate'])if(!Number.isFinite(Number(o[key]))||Number(o[key])<0||Number(o[key])>100)throw Error(`Pourcentage invalide : ${key}`);
 if(o.salaryInputMode!=='gross'&&(!Number.isFinite(Number(o.salaryAmount))||Number(o.salaryAmount)<0))throw Error('Montant de rémunération invalide');
 for(const [key,allowed] of Object.entries({payrollMode:['official','rates'],salaryInputMode:['gross','net','cost'],activity:['bnc','bic','sales','cipav'],dividendTax:['pfu','scale'],spouseIncomeMode:['salary','after']}))if(!allowed.includes(o[key]))throw Error(`Choix invalide : ${key}`);
 if(!Array.isArray(o.irBounds)||!Array.isArray(o.irRates)||o.irBounds.length!==4||o.irRates.length!==5||o.irBounds.some((v,i)=>!Number.isFinite(v)||v<0||(i>0&&v<=o.irBounds[i-1]))||o.irRates.some(v=>!Number.isFinite(v)||v<0||v>100))throw Error('Barème IR invalide');
 if(n(o.socialDividendRate)>n(o.pfuRate))throw Error('Les prélèvements sociaux ne peuvent pas dépasser le PFU total');
 if(!Array.isArray(o.expenses))throw Error('Liste de frais invalide');
 for(const e of o.expenses){if(!e||!Number.isFinite(Number(e.amount))||Number(e.amount)<0)throw Error('Montant de frais invalide');for(const k of ['professional','recovery','deductible'])if(e[k]!=null&&(!Number.isFinite(Number(e[k]))||Number(e[k])<0||Number(e[k])>100))throw Error(`Pourcentage de frais invalide : ${k}`);if(e.vat!=null&&(!Number.isFinite(Number(e.vat))||Number(e.vat)<0||Number(e.vat)>100))throw Error('Taux TVA invalide');if(e.scope&&!['both','micro','sasu'].includes(e.scope))throw Error('Portée de frais invalide');}
 const salaryAllowance=income=>Math.min(income,Math.max(n(o.salaryDeductionMin),Math.min(n(o.salaryDeductionMax),income*.1))); 
 const ca=n(o.ca), spouse=Math.max(0,n(o.spouseIncome)-(o.spouseIncomeMode==='salary'?salaryAllowance(n(o.spouseIncome)):0)),other=n(o.otherIncome),joint=!!o.joint;
 const taxes=(activityIncome,dividendIncome=0,dividendCSG=0)=>{
  const own=Math.max(0,other+activityIncome+dividendIncome+(joint?spouse:0)-n(o.taxDeduction)-dividendCSG);
  return incomeTax(own,joint,o)+(joint?0:incomeTax(spouse,false,o))-n(o.taxCredits);
 };
 const baselineTax=taxes(0);
 const costs=regime=>{
  let cash=0,deductible=0,vat=0;
  for(const e of o.expenses||[]){
   if(e.scope && e.scope!=='both' && e.scope!==regime)continue;
   const gross=n(e.amount)*pct(e.professional??100);
   const recovered=o[regime==='micro'?'vatMicro':'vatSasu']?gross*n(e.vat)/(100+n(e.vat))*pct(e.recovery??0):0;
   cash+=gross-recovered;vat+=recovered;deductible+=(gross-recovered)*(regime==='sasu'&&o.assumeDeductible?1:pct(e.deductible??100));
  }
  return {cash,deductible,vat};
 };
 const mc=costs('micro'),sc=costs('sasu'),car=n(o.carCost),investment=n(o.investment);
 const allowance={bnc:.34,cipav:.34,bic:.5,sales:.71}[o.activity]??.34;
 const microBase=Math.max(0,ca-Math.min(ca,Math.max(305,ca*allowance)));
 const social=ca*(n(o.microRate)+n(o.cfpRate))/100;
 const microTax=taxes(microBase),microAvailable=ca-social-mc.cash-car-investment-(microTax-baselineTax);
 const threshold=o.activity==='sales'?203100:83600;
 const micro={revenue:ca,expenses:mc.cash+car,social,taxable:microBase,tax:microTax,deltaTax:microTax-baselineTax,available:microAvailable,householdAvailable:microAvailable+n(o.spouseCash)+n(o.otherCash)-baselineTax,profit:ca-social-mc.cash-car,is:0,dividends:0,retained:0,vatRecovered:mc.vat,threshold,eligible:!(n(o.priorCa)>threshold&&n(o.priorPriorCa)>threshold)};
 const mileage=ik(o.km,o.cv,o.electric);
 let pay;if(o.payrollMode==='official')pay=payroll(o);else {const gross=o.salaryInputMode==='net'?n(o.salaryAmount)/(1-n(o.employeeRate)/100):o.salaryInputMode==='cost'?n(o.salaryAmount)/(1+n(o.employerRate)/100):n(o.grossSalary);if(!Number.isFinite(gross))throw Error('Taux salarial incompatible avec le net cible');pay={gross,net:gross*(1-n(o.employeeRate)/100),taxable:gross*n(o.taxableSalaryRate)/100,cost:gross*(1+n(o.employerRate)/100),version:'Taux forfaitaires manuels non validés',assumptions:'Estimation par taux constants'};}
 const gross=pay.gross,employer=pay.cost-gross,employee=gross-pay.net,netSalary=pay.net,taxableSalary=pay.taxable;
 const deduction=Math.min(taxableSalary,Math.max(n(o.salaryDeductionMin),Math.min(n(o.salaryDeductionMax),taxableSalary*.1)));
 const salaryTaxable=Math.max(0,taxableSalary-deduction);
 const profit=ca-sc.deductible-mileage-gross-employer-n(o.amortization);
 const is=Math.max(0,profit)*(o.reducedIS?.15:.25)+(o.reducedIS?Math.max(0,profit-42500)*.1:0);
 const afterTaxProfit=profit-is;
 // Nondeductible costs also reduce accounting profit and distributable cash.
 const accountingProfit=ca-sc.cash-mileage-gross-employer-n(o.amortization)-is;
 const reserve=Math.min(Math.max(0,accountingProfit)*.05,Math.max(0,n(o.capital)*.1-n(o.legalReserve)));
 const cashBeforeDividend=ca-sc.cash-mileage-gross-employer-investment-is;
 const distributable=Math.max(0,Math.min(accountingProfit-reserve,cashBeforeDividend));
 const dividends=distributable*pct(o.distribution);
 const dividendTax=o.dividendTax==='scale'?dividends*n(o.socialDividendRate)/100:dividends*n(o.pfuRate)/100;
 const deductibleCSG=o.dividendTax==='scale'?dividends*.068:0;
 const personalTax=taxes(salaryTaxable,o.dividendTax==='scale'?dividends*.6:0,deductibleCSG);
 const csm=n(o.csmAdjustment);
 const totalTax=personalTax+dividendTax+csm;
 const dividendSocial=o.dividendTax==='scale'?dividendTax:dividends*Math.min(n(o.socialDividendRate),n(o.pfuRate))/100;
 const dividendIncomeTax=dividendTax-dividendSocial;
 const available=netSalary+dividends-dividendTax-(personalTax-baselineTax)+mileage-car-csm;
 Object.assign(micro,{operatingExpenses:mc.cash,carCost:car,investment,personalIncomeTax:microTax-baselineTax,dividendIncomeTax:0,dividendSocial:0});
 const sasu={payroll:pay,salaryCost:pay.cost,deductibleCSG,csm,deductibleExpenses:sc.deductible,totalDeductions:sc.deductible+mileage+gross+employer+n(o.amortization),amortization:n(o.amortization),operatingExpenses:sc.cash,carCost:car,investment,mileage,personalIncomeTax:personalTax-baselineTax,dividendIncomeTax,dividendSocial,revenue:ca,expenses:sc.cash+mileage,social:employer+employee,grossSalary:gross,netSalary,taxableSalary,salaryTaxable,employer,employee,profit,accountingProfit,is,reserve,dividends,dividendTax,tax:totalTax,deltaTax:totalTax-baselineTax,available,householdAvailable:available+n(o.spouseCash)+n(o.otherCash)-baselineTax,retained:cashBeforeDividend-dividends,distributable,vatRecovered:sc.vat,feasible:cashBeforeDividend>=0};
 if(!micro.eligible)warnings.push('Micro : deux années antérieures dépassent le plafond saisi. Sortie du régime à examiner.');
 if(ca>threshold)warnings.push('Le CA dépasse le plafond micro annuel : vérifier les deux années précédentes et le prorata de création.');
 if(!o.vatMicro&&ca>(o.activity==='sales'?85000:37500))warnings.push('Franchise de TVA micro : seuil de base dépassé. Vérifier année précédente et seuil majoré (41 250 € services / 93 500 € ventes).');
 if(!sasu.feasible)warnings.push('SASU : trésorerie insuffisante pour financer salaire, charges et investissements. Scénario non finançable sans apport.');
 if(mileage>0&&car===0)warnings.push('Renseigner le coût réel annuel de la voiture attribuable à l’activité : les indemnités remboursent une dépense, elles ne sont pas un gain gratuit.');
 if(o.dividendTax==='scale')warnings.push('Option barème globale pour tous les revenus mobiliers du foyer ; CSG déductible de 6,8 % intégrée l’année du versement pour les dividendes concernés. Autres revenus mobiliers non modélisés.');
 const highIncome=other+spouse+Math.max(microBase,salaryTaxable+dividends)>(joint?500000:250000);
 if(highIncome)warnings.push('Hauts revenus : CEHR/CDHR et revenu fiscal de référence nécessitent un calcul complémentaire non inclus.');
 if(gross===0)warnings.push('Sans salaire : aucun droit social acquis par le mandat.');
 if(!o.csmExemptConfirmed&&salaryTaxable<9612&&dividends>0)warnings.push('Faible rémunération et revenus du capital : vérifier la cotisation subsidiaire maladie selon revenus, pensions et couverture du couple ; exonération à confirmer ou montant à saisir depuis un calcul externe (seuil d’activité de référence 20 % du PASS 2026 = 9 612 €).');
 if(o.assumeDeductible)warnings.push('Hypothèse active : toutes les parts professionnelles des dépenses SASU sont déductibles à 100 %, même si une ligne indique un autre pourcentage. Éligibilité fiscale à valider. TVA récupérable exclue ; investissements amortis et véhicule personnel traité par IK.');
 const invalidVat=(!o.vatMicro||!o.vatSasu)&&ca>(o.activity==='sales'?93500:41250);
 const unresolvedCSM=!o.csmExemptConfirmed&&salaryTaxable<9612&&dividends>0&&csm===0;
 const unknownCFP=o.activity==='bic'&&!['commercial','artisan'].includes(o.cfptype);
 if(unknownCFP)warnings.push('Services BIC : choisir la nature commerciale (CFP 0,1 %) ou artisanale (0,3 %) dans Activité. Le taux actuel reste une hypothèse.');
 const provisional=!micro.eligible || !o.historyConfirmed || invalidVat || (mileage>0&&car===0) || !sasu.feasible || unresolvedCSM || o.payrollMode!=='official' || !!o.otherCapitalIncomePresent || unknownCFP || highIncome || !!o.assumeDeductible;
 if(invalidVat)warnings.push('TVA : régime non assujetti incompatible avec une année entière au-delà du seuil majoré. Une transition en cours d’année doit être calculée séparément.');
 if(!o.historyConfirmed)warnings.push('Éligibilité micro non confirmée : renseigner les deux années précédentes et vérifier le prorata.');
 if(o.otherCapitalIncomePresent)warnings.push('Autres revenus mobiliers : option barème globale non calculée intégralement, comparaison provisoire.');
 if(o.payrollMode!=='official')warnings.push('Paie calculée avec des taux forfaitaires : résultat provisoire.');
 if(Math.abs(mc.cash-sc.cash)>1)warnings.push('Les dépenses payées diffèrent entre les régimes. Vérifier la portée de chaque ligne : une dépense commune doit être saisie dans les deux régimes, même si elle ne se déduit pas fiscalement en micro.');
 return {micro,sasu,ik:mileage,baselineTax,warnings,provisional,spouseTaxable:spouse};
}
export function optimize(input={}){
 const o={...defaults,...input},candidates=[];
 const step=Math.max(500,Math.ceil(n(o.ca)/500/500)*500);
 for(let grossSalary=0;grossSalary<=n(o.ca);grossSalary+=step){
  for(const dividendTax of ['pfu','scale']){
   const result=calculate({...o,salaryInputMode:'gross',grossSalary,dividendTax});
   if(result.sasu.feasible)candidates.push({grossSalary,dividendTax,available:result.sasu.available,result});
  }
 }
 candidates.sort((a,b)=>b.available-a.available);
 return {best:candidates[0]??null,candidates,step};
}
