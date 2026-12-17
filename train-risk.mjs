import assert from 'node:assert/strict';
import {baseline as expectedBaseline,weights as expectedWeights,report as expectedReport,field,sigmoid,features,predictRisk} from './risk.mjs';
const trainSeeds=[101,113,127,139,151,163,179,191,203,211,227,239],testSeeds=[307,331,353,379,401,431];
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function simulate(seeds,count=160){return seeds.flatMap(seed=>{
 const next=rng(seed),storm=.15+.7*next(),hidden=.7*(next()-.5);
 return Array.from({length:count},()=>{
  const rain=field(storm*.39+next()*.73),water=field(.34*rain+.77*next()-.15);
  const trend=field(.28*rain+.94*next()-.15),upstream=Number(next()<.12+.65*storm);
  const health=.18+.80*next(),d=1-health,v={water,trend,upstream,rain,health};
  const latent=-6.65+4.3*water+1.55*trend+.70*upstream+1.05*rain+.60*d+2.2*water*trend+1.8*upstream*rain+2.35*rain*d+hidden+.8*(next()-.5);
  return {v,y:Number(next()<sigmoid(latent))};
 });
});}
function fit(rows,solo){
 const X=rows.map(({v})=>features(v,solo)),w=X[0].map(()=>0);
 for(let iter=0;iter<2100;iter++){
  const grad=w.map(()=>0);
  for(let n=0;n<rows.length;n++){
   const x=X[n],e=sigmoid(w.reduce((s,b,i)=>s+b*x[i],0))-rows[n].y;
   for(let i=0;i<w.length;i++)grad[i]+=e*x[i];
  }
  for(let i=0;i<w.length;i++)w[i]-=.52*(grad[i]/rows.length+(i?.0015*w[i]:0));
 }
 return w.map(x=>Number(x.toFixed(7)));
}
function metrics(rows,w,solo){
 const ranked=rows.map(({v,y})=>({y,p:sigmoid(features(v,solo).reduce((s,x,i)=>s+x*w[i],0))})).sort((a,b)=>a.p-b.p);
 const n=ranked.length,positive=ranked.reduce((s,r)=>s+r.y,0);
 let rankSum=0,brier=0,correct=0;
 for(let i=0;i<n;){let j=i+1;while(j<n&&ranked[j].p===ranked[i].p)j++;
  for(let k=i;k<j;k++){const {y,p}=ranked[k];rankSum+=y*(i+1+j)/2;brier+=(p-y)**2;correct+=Number(Number(p>=.5)===y);}i=j;
 }
 const round=x=>Number(x.toFixed(4));
 return {accuracy:round(correct/n),brier:round(brier/n),auc:round((rankSum-positive*(positive+1)/2)/(positive*(n-positive)))};
}
assert.equal(trainSeeds.some(x=>testSeeds.includes(x)),false);
const train=simulate(trainSeeds),test=simulate(testSeeds);
const weights=fit(train,false),baseline=fit(train,true);
const report={trainingRows:train.length,holdoutRows:test.length,trainSeeds,testSeeds,closures:test.reduce((s,r)=>s+r.y,0),learned:metrics(test,weights,false),waterOnly:metrics(test,baseline,true)};
assert.deepEqual(weights,expectedWeights);assert.deepEqual(baseline,expectedBaseline);assert.deepEqual(report,expectedReport);
assert.ok(predictRisk({water:.3,trend:.8,upstream:true,rain:.8,health:.25})>predictRisk({water:.3,trend:.1,upstream:false,rain:.2,health:.9}));
console.log(JSON.stringify(report,null,2));
