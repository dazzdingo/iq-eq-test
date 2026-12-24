// Checks the IQ test in ../iq.html. Run: node tests/iq-check.js
// 1. Re-solves generated questions from what the test taker sees, without using the generator's answer.
// 2. Checks that the right answer can't be found from the options alone.
// 3. Simulates test takers to check the average, the spread and the stated ranges.
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','iq.html'),'utf8');
const code=id=>{const t=`<script id="${id}">`,i=html.indexOf(t)+t.length;return html.slice(i,html.indexOf('</script>',i))};
const {E,B}=new Function('module',code('engine')+code('battery')+';return{E:Engine,B:Battery}')(undefined);
let bad=0;const check=(name,ok,note='')=>{if(!ok)bad++;console.log(`${ok?'ok  ':'FAIL'} ${name}${note?'  '+note:''}`)};
const range=n=>[...Array(n).keys()],mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))},cor=(x,y)=>{const a=mean(x),b=mean(y);return mean(x.map((v,i)=>(v-a)*(y[i]-b)))/sd(x)/sd(y)};
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const text=s=>s.replace(/<[^>]*>/g,'|').split('|').filter(x=>x.trim());

// ---- 1. independent solvers. Each returns the answer text, or null when the question isn't settled.
const digitSum=n=>[...String(n)].reduce((a,c)=>a+ +c,0),only=a=>a.length===1?a[0]:null;
function series(s){const n=s.length,g=s.slice(1).map((x,i)=>x-s[i]),last=s[n-1],out=new Set();
if(g.every(x=>x===g[0]))out.add(last+g[0]);
const h=g.slice(1).map((x,i)=>x-g[i]);if(h.every(x=>x===h[0]))out.add(last+g.at(-1)+h[0]);
const k=s[1]-2*s[0];if(s.slice(1).every((x,i)=>x===2*s[i]+k))out.add(2*last+k);
if(s.slice(1).every((x,i)=>x===s[i]+digitSum(s[i])))out.add(last+digitSum(last));
if(g.join()==='2,3,5,7,11')out.add(last+13);
if(n===7){const o=[s[1],s[3],s[5]],e=[s[0],s[2],s[4],s[6]],d=o[1]-o[0],f=e[1]-e[0];if(o[2]-o[1]===d&&e.every((x,i)=>x===e[0]+f*i))out.add(o[2]+d)}
return only([...out])}
const nums=q=>text(q.fig).filter(x=>x!=='?').map(Number);
const solve={
N0:q=>series(nums(q)),N1:q=>series(nums(q)),N2:q=>series(nums(q)),N3:q=>series(nums(q)),N5:q=>series(nums(q)),
N4:q=>{const v=nums(q),k=v[2]-v[0]*v[1];return v[5]===v[3]*v[4]+k?v[6]*v[7]+k:null},
L0:q=>{const c=text(q.fig).map(s=>s.match(/(\w+) is (older|younger) than (\w+)/)).map(m=>m[2]==='older'?[m[1],m[3]]:[m[3],m[1]]),n=[...new Set(c.flat())];return only([...new Set(perms(n).filter(p=>c.every(([a,b])=>p.indexOf(a)<p.indexOf(b))).map(p=>/youngest/.test(q.q)?p.at(-1):p[0]))])},
L4:q=>{const n=q.q.match(/: (.*?)\. Who/)[1].split(', '),k=/second from the left/.test(q.q)?1:/middle/.test(q.q)?2:3;
const t=text(q.fig).map(s=>{const w=n.filter(x=>new RegExp(`\\b${x}\\b`).test(s)).sort((a,b)=>s.indexOf(a)-s.indexOf(b)),I=(p,i)=>p.indexOf(w[i]);return/directly/.test(s)?p=>I(p,0)+1===I(p,1):/somewhere/.test(s)?p=>I(p,0)<I(p,1):/not next/.test(s)?p=>Math.abs(I(p,0)-I(p,1))>1:/one end/.test(s)?p=>I(p,0)%4===0:/Exactly one/.test(s)?p=>Math.abs(I(p,0)-I(p,1))===2:()=>false});
const w=perms(n).filter(p=>t.every(f=>f(p)));return w.length===1?w[0][k]:null},
L5:q=>{const s=text(q.fig).map(x=>x.match(/^(\w+): “(\w+) (.*)”$/)),n=s.map(m=>m[1]);return only(n.filter(g=>s.filter(m=>m[2]==='I'?g!==m[1]:/didn/.test(m[3])?g!==m[2]:g===m[2]).length===1))},
L6:q=>{const s=text(q.fig).map(x=>x.match(/^(\w+): “(.*)”$/)),n=s.map(m=>m[1]);const w=range(8).map(m=>n.map((_,i)=>!!(m>>i&1))).filter(a=>s.every((m,i)=>{const x=m[2],at=y=>a[n.indexOf(y)];let r,v;
if(r=x.match(/^(\w+) is a liar/))v=!at(r[1]);else if(r=x.match(/^(\w+) and I are different/))v=at(r[1])!==a[i];else if(r=x.match(/^(\w+) and (\w+) are the same/))v=at(r[1])===at(r[2]);else if(r=x.match(/^Exactly (one|two)/))v=a.filter(Boolean).length===(r[1]==='one'?1:2);else return false;return v===a[i]}));
if(w.length!==1)return null;const t=n.filter((_,i)=>w[0][i]);return t.length===3?'All three':!t.length?'None of them':t.length===1?'Only '+t[0]:t.join(' and ')},
// fold the net in 3D: carry a normal and two axes across each shared edge
X4:q=>{const r=[...q.fig.matchAll(/<rect x="(\d+)" y="(\d+)"[^>]*fill="([^"]+)"/g)].map(m=>({x:(m[1]-2)/60,y:(m[2]-2)/60,t:/gold/.test(m[3])})),neg=v=>v.map(a=>-a),pos={};const go=(c,n,u,v)=>{const k=c.x+','+c.y;if(pos[k])return;pos[k]=n;for(const[dx,dy,N,U,V]of[[1,0,u,neg(n),v],[-1,0,neg(u),n,v],[0,1,v,u,neg(n)],[0,-1,neg(v),u,n]]){const d=r.find(e=>e.x===c.x+dx&&e.y===c.y+dy);d&&go(d,N,U,V)}};go(r[0],[0,0,1],[1,0,0],[0,1,0]);
const t=r.find(c=>c.t),o=r.findIndex(c=>pos[c.x+','+c.y].every((a,i)=>a===-pos[t.x+','+t.y][i]));const g=q.fig.split('<g ').slice(1)[o].split('</g>')[0],kind=s=>/<circle/.test(s)?'circle':/<rect/.test(s)?'square':'p'+s.match(/points="([^"]*)"/)[1].split(' ').length;
// triangle, diamond, star and cross differ in their number of corners
return{same:a=>kind(a)===kind(g)}}};
for(const[k,f]of Object.entries(solve)){let wrong=0;for(let s=0;s<500;s++){const q=E.one(k,0,s*13+7),a=f(q);if(a===null||(a.same?!a.same(q.o[q.a])||q.o.filter(a.same).length!==1:String(a)!==q.o[q.a]))wrong++}check(`${k} answers match an independent solver`,!wrong,`${500-wrong} of 500`)}
{let wrong=0,n=0;for(let s=0;s<40;s++)for(const q of B.build(s*31+5).fw.slice(1)){// weights from the explanation must balance every drawn scale and single out one option
const w=[...q.why.matchAll(/(?:circle|square|triangle|diamond) ([\d.]+)/g)].map(m=>+m[1]),shapes=h=>[...h.matchAll(/<(circle|rect|polygon)([^>]*)>/g)].filter(m=>!/rx=|width="48"/.test(m[2])).map(m=>m[1]==='circle'?0:m[1]==='rect'?1:m[2].match(/points="([^"]*)"/)[1].split(' ').length===3?2:3),W=h=>shapes(h).reduce((a,i)=>a+w[i],0);
const sc=q.fig.split('<svg').slice(1).map(x=>{const p=x.split('<g transform="translate(142')[1].split('</g>')[0],l=x.split('<g transform="translate(142')[0];return[W(l),W(p)]});n++;const last=sc.pop()[0];if(sc.some(([a,b])=>Math.abs(a-b)>1e-6||!a)||q.o.filter(o=>Math.abs(W(o)-last)<1e-6).length!==1||Math.abs(W(q.o[q.a])-last)>1e-6)wrong++}check('balance puzzles balance and have one answer',!wrong,`${n-wrong} of ${n}`)}

// ---- 2. guessing from the options alone
const toks=s=>s.replace(/<svg[^>]*>/,'').split(/(?=<)|"/).filter(Boolean),like=(a,b)=>{const m=new Map;for(const x of toks(a))m.set(x,(m.get(x)||0)+1);let n=0;for(const x of toks(b))if(m.get(x)>0){n++;m.set(x,m.get(x)-1)}return n};
const typical=q=>{const v=q.o.map((x,i)=>q.o.reduce((s,y,j)=>i===j?s:s+like(x,y),0)),m=Math.max(...v),w=range(v.length).filter(i=>v[i]===m);return(w.includes(q.a)?1/w.length:0)};
const middle=q=>{const v=q.o.map(Number).sort((a,b)=>a-b);return v.indexOf(+q.o[q.a])===2||v.indexOf(+q.o[q.a])===3?1:0};
for(const k of['P0','P1','P2','P3','P4','P5','P6','P7','P8','P9','X0','X1','X2','X5']){const h=mean(range(500).map(s=>typical(E.one(k,0,s*7+1))));check(`${k} picking the most typical option`,h<.35,`${(h*100).toFixed(0)}% right, blind guess 17%`)}
{const h=mean(range(60).flatMap(s=>B.build(s*31+5).fw.slice(1).map(typical)));check('balance puzzles, most typical option',h<.3,`${(h*100).toFixed(0)}% right, blind guess 20%`)}
for(const k of['N0','N1','N2','N3','N4','N5','X3']){const h=mean(range(1500).map(s=>middle(E.one(k,0,s*7+1))));check(`${k} answer is one of the two middle numbers`,h<.42,`${(h*100).toFixed(0)}% of the time, chance 33%`)}
for(const[n,L,at]of[['Word meanings',B.VOC,1],['Shared ideas',B.SIM,2]]){const it=L.flatMap(([,...w])=>w),h=mean(it.map(w=>{const l=w.slice(at).map(x=>x.length);return l[0]===Math.max(...l)?1/l.filter(x=>x===l[0]).length:0}));check(`${n}, longest answer is right`,h<.36,`${(h*100).toFixed(0)}% of the time`)}
{let same=0;for(let s=0;s<20;s++){const a=B.build(s,0),b=B.build(s+99,1);same+=a.voc.slice(1).filter((q,i)=>q.fig===b.voc[i+1].fig).length+a.sim.slice(1).filter((q,i)=>q.fig===b.sim[i+1].fig).length}check('a second full attempt repeats no words',!same)}

// ---- 3. simulated adults aged 25 to 29. Area and part strengths are assumptions modelled on published adult batteries.
let seed=1;const U=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rn=()=>Math.sqrt(-2*Math.log(1-U()))*Math.cos(2*Math.PI*U());
const FULL=range(12).map(i=>B.build(i*77+3,i%2)),QUICK=range(30).map(i=>E.build(i*17+3)),AREA={vc:.8,vs:.8,fr:.88,wm:.8,ps:.6},PART={sim:['vc',.9],voc:['vc',.9],bd:['vs',.88],vp:['vs',.88],mr:['fr',.86],fw:['fr',.86],fwd:['wm',.85],bwd:['wm',.85],dsm:['ps',.92],ss:['ps',.88]},REL={fwd:.73,bwd:.68,dsm:.91,ss:.8,bd:.85},WT={vc:2,vs:1,fr:2,wm:1,ps:1};
const wrongV=q=>q.kind==='vp'?'x':(q.a+1)%q.o.length;
// style: guess when unsure, or leave it blank
const reply=(q,s,t,style)=>U()<1/(1+Math.exp(-s*(t-q.b)))?q.a:style==='blank'?-1:U()<(q.c||1/q.o.length)?q.a:wrongV(q);
const raw=(k,t)=>{const o=Math.sqrt(REL[k])*t+Math.sqrt(1-REL[k])*rn(),[m,s]=B.NORM[k];return m+s*o};
function full(t,items,style){const done={};for(const k of B.ORDER){if(k==='fwd'||k==='bwd')done[k]={span:Math.max(1,Math.round(raw(k,t[k])))};else if(k==='dsm'||k==='ss')done[k]={ok:raw(k,t[k]),bad:0};else if(k==='bd'){const o=Math.sqrt(REL.bd)*t.bd+Math.sqrt(1-REL.bd)*rn();done.bd={r:items.bd.slice(1).map(q=>({v:q.goal.join(''),ms:1000*q.t*Math.exp(-.322*o)}))}}
else{const r=[],L=B.INFO[k].lim,it=items[k].slice(1);for(const q of it){r.push({v:reply(q,B.SL[k],t[k],style),ms:1});if(r.length>=L&&r.slice(-L).every((x,i)=>!B.right(it[r.length-L+i],x)))break}done[k]={r}}}return B.score(items,done,3,true)}
const person=(g=rn())=>{const a={},t={};for(const k in AREA)a[k]=AREA[k]*g+Math.sqrt(1-AREA[k]**2)*rn();for(const k in PART)t[k]=PART[k][1]*a[PART[k][0]]+Math.sqrt(1-PART[k][1]**2)*rn();t.q=.95*a.fr+Math.sqrt(1-.95**2)*rn();return t};
const quick=(t,qs,style)=>B.quick(qs,qs.map(q=>reply(q,E.SLOPE[q.k],t.q,style)),Math.max(1,Math.round(raw('bwd',t.bwd))),raw('dsm',t.dsm),3);
const N=6000,P=range(N).map(()=>person()),truth=t=>{const z={};for(const k in B.IX){const[,p,w]=B.IX[k];z[k]=[w[0]*t[p[0]]+w[1]*t[p[1]]]}return z};
const Z=P.map(truth),s2={};for(const k in WT)s2[k]=sd(Z.map(z=>z[k][0]));let T=Z.map(z=>Object.keys(WT).reduce((a,k)=>a+WT[k]*z[k][0]/s2[k],0));const st=sd(T);T=T.map(x=>100+15*x/st);
for(const[n,f]of[['Full',(t,i)=>full(t,FULL[i%12])],['Quick',(t,i)=>quick(t,QUICK[i%30])]]){const r=P.map(f),q=r.map(x=>x.iq),again=P.map((t,i)=>f(t,i+5).iq),inside=mean(r.map((x,i)=>+(T[i]>=x.lo&&T[i]<=x.hi)));
check(`${n}: average near 100`,Math.abs(mean(q)-100)<1.5,mean(q).toFixed(1));check(`${n}: spread near 15`,Math.abs(sd(q)-15)<1,sd(q).toFixed(1));check(`${n}: range holds the true score at least 9 in 10 times`,inside>=.9,(inside*100).toFixed(0)+'%');
console.log(`     ${n}: agreement with true score ${cor(q,T).toFixed(2)}, with a second attempt ${cor(q,again).toFixed(2)}, typical change between attempts ${mean(q.map((x,i)=>Math.abs(x-again[i]))).toFixed(1)} points`)}
{const z={q:0};for(const k in PART)z[k]=0;for(const[n,f]of[['Full',s=>full(z,FULL[Math.floor(U()*12)],s)],['Quick',s=>quick(z,QUICK[Math.floor(U()*30)],s)]]){const a=mean(range(3000).map(()=>f('guess').iq)),b=mean(range(3000).map(()=>f('blank').iq));check(`${n}: guessing and leaving blank score alike`,Math.abs(a-b)<2,`${a.toFixed(1)} and ${b.toFixed(1)}`)}}
{const q=QUICK[0],all=q.map(x=>x.a),r=(a,s,d)=>B.quick(q,a,s,d,3);console.log(`     Quick, all puzzles right with average memory and speed: ${r(all,5,52).iq}. With top memory and speed: ${r(all,9,88).iq}. Nothing right: ${r(all.map(x=>x+1),2,20).iq}`)}
console.log(bad?`\n${bad} checks failed`:'\nAll checks passed');process.exitCode=bad?1:0;
