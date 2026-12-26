(()=>{
'use strict';
const tool=document.body.dataset.tool,form=document.querySelector('form'),result=document.querySelector('#result'),source=document.querySelector('#source'),retry=document.querySelector('#retry');
const names={netflix:'넷플릭스',tving:'티빙',wavve:'웨이브'},ott=tool==='ott',manual=tool==='protein';
const url=ott?'https://gudok.enjoy-onepage.com/ott-monthly.json':'https://aiapi.enjoy-onepage.com/deepseek.json';
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원',usd=n=>n>0&&n<.0001?'$0.0001 미만':'$'+n.toFixed(4);
const item=(title,total,desc)=>'<div class="item">'+title+'<b>'+total+'</b>'+desc+'</div>';
const models=['deepseek-flash','deepseek-v4-pro'];
let data;
function plans(budget){
 const checked=[...form.querySelectorAll(':checked')].map(x=>x.value);
 let combos=[{list:[],sum:0}];
 for(const [id,name] of Object.entries(names)){
  const options=data.filter(x=>x.service===id&&(!checked.includes('ads')||!x.plan.includes('광고형')));
  if(!checked.includes(id))options.push(null);
  combos=combos.flatMap(c=>options.map(x=>x?{list:[...c.list,name+' '+x.plan+' '+won(x.won)],sum:c.sum+x.won}:c));
 }
 const all=combos.filter(c=>c.list.length);
 if(!all.length)return '조건에 맞는 요금제가 없습니다.';
 const choices=all.filter(c=>c.sum<=budget).sort((a,b)=>b.list.length-a.list.length||a.sum-b.sum);
 if(!choices.length){
  const c=all.sort((a,b)=>a.sum-b.sum)[0];
  return item('가장 저렴한 조합도 '+won(c.sum-budget)+' 초과','월 '+won(c.sum),c.list.join('<br>'));
 }
 const rows=choices.map(c=>item(c.list.join('<br>'),'월 '+won(c.sum),'연 '+won(c.sum*12)+' · 예산 잔액 '+won(budget-c.sum)));
 return '<h3>가능한 조합 '+rows.length+'개</h3>'+rows.slice(0,3).join('')+(rows.length>3?'<details><summary>나머지 '+(rows.length-3)+'개 보기</summary>'+rows.slice(3).join('')+'</details>':'');
}
function ai(i,o,r){
 return models.map(m=>{
  const [p,q]=['PEAK','OFF-PEAK'].map(t=>data.find(x=>x.name===m+' '+t));
  const cost=x=>(i*x.input+o*x.output)/1e6;
  const change=(cost(p)-cost(q))*r/100;
  return item(m,'월 '+usd(cost(p)-change),'전량 피크 대비 '+usd(Math.abs(change))+(change<0?' 증가':' 절감')+'<br>전량 피크 '+usd(cost(p))+' · 전량 비피크 '+usd(cost(q))+'<p>100만 토큰당 입력 / 출력 (USD)<br>피크 '+p.input+' / '+p.output+' · 비피크 '+q.input+' / '+q.output+'</p>');
 }).join('');
}
function packs(goal,p,g,s,q,h,t){
 const calc=(a,b)=>({a,b,total:a*p+b*q+(a?s:0)+(b?t:0),left:a*g+b*h-goal});
 const A=calc(Math.ceil(goal/g),0),B=calc(0,Math.ceil(goal/h));
 let best=A;
 for(let a=0;a<=A.a;a++){
  const c=calc(a,Math.max(0,Math.ceil((goal-a*g)/h)));
  if(c.total<best.total||c.total===best.total&&c.left<best.left)best=c;
 }
 const show=(label,c)=>item(label,won(c.total),'A '+c.a+'팩 · B '+c.b+'팩 · 남는 양 '+c.left+'g');
 return show('최저 결제 조합',best)+show('A만 구매 · 배송 전 20g당 '+won(p*20/g),A)+show('B만 구매 · 배송 전 20g당 '+won(q*20/h),B);
}
function render(){
 const values=[...form.querySelectorAll('input:not([type=checkbox])')].map(x=>x.valueAsNumber);
 if(tool==='ai-cost')document.querySelector('#ratio').textContent=values[2]+'%';
 if(!manual&&!data)return;
 const bad=form.querySelector(':invalid');
 if(bad){result.textContent='입력 범위를 확인하세요. '+bad.validationMessage;return;}
 result.innerHTML=(manual?packs:ott?plans:ai)(...values);
}
async function load(){
 if(manual)return render();
 retry.hidden=true;source.textContent='';result.textContent='요금표 확인 중…';
 try{
  const res=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error();
  const rows=await res.json(),keys=new Set(),today=Date.parse(new Date(Date.now()+32400000).toISOString().slice(0,10));
  for(const x of rows){
   const age=(today-Date.parse(x.date))/86400000;
   if(!/^\d{4}-\d\d-\d\d$/.test(x.date)||!(age>=0&&age<=(ott?42:30))||new Date(x.date).toISOString().slice(0,10)!==x.date)throw Error();
   const key=ott?x.service+' '+x.plan:x.name;
   const valid=ott?Object.keys(names).includes(x.service)&&typeof x.plan==='string'&&/^[가-힣A-Za-z0-9 +()_-]{1,40}$/.test(x.plan)&&x.plan.trim()&&Number.isInteger(x.won)&&x.won>0&&x.won<=1000000:
    models.some(m=>[m+' PEAK',m+' OFF-PEAK'].includes(key))&&[x.input,x.output].every(n=>Number.isFinite(n)&&n>0&&n<100000);
   if(!valid||keys.has(key))throw Error();
   keys.add(key);
  }
  if(ott?Object.keys(names).some(id=>!rows.some(x=>x.service===id)):rows.length!==4)throw Error();
  const dates=rows.map(x=>x.date).sort();
  source.innerHTML='<a href="'+url+'">요금 데이터 '+rows.length+'건</a> · 확인일 '+dates[0]+(dates[0]===dates.at(-1)?'':' ~ '+dates.at(-1));
  data=rows;render();
 }catch{data=null;result.textContent='최신 요금을 확인할 수 없어 계산을 멈췄습니다. 잠시 후 다시 시도해 주세요.';retry.hidden=false;}
}
form.oninput=render;form.onreset=()=>setTimeout(render);form.onsubmit=e=>e.preventDefault();retry.onclick=load;load();
})();
