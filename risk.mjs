export const weights=Object.freeze([-5.426057,2.7456634,0.7684934,1.1652459,1.3316532,0.6520672,2.4749188,1.092076,1.3363726]);
export const baseline=Object.freeze([-2.933117,3.8735416]);
export const report={trainingRows:1920,holdoutRows:960,trainSeeds:[101,113,127,139,151,163,179,191,203,211,227,239],testSeeds:[307,331,353,379,401,431],closures:233,learned:{accuracy:.849,brier:.1087,auc:.8888},waterOnly:{accuracy:.776,brier:.1485,auc:.7923}};
export const sigmoid=x=>1/(1+Math.exp(-x));
export const field=x=>Number.isFinite(Number(x))?Math.max(0,Math.min(1,Number(x))):0;
export function features({water,trend,upstream,rain,health},solo=false){
 const w=field(water),t=field(trend),u=field(upstream),r=field(rain),d=1-field(health);
 return solo?[1,w]:[1,w,t,u,r,d,w*t,u*r,r*d];
}
export function predictRisk(state){return sigmoid(features(state).reduce((s,x,i)=>s+x*weights[i],0));}
