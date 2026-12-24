(async function(){
  const names={netflix:'넷플릭스',tving:'티빙',wavve:'웨이브'};
  const today=Date.parse(new Date(Date.now()+32400000).toISOString().slice(0,10));
  const url='https://gudok.enjoy-onepage.com/ott-monthly.json';
  const mount=document.getElementById('ott-monthly');
  try {
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok) throw Error();
    const rows=(await response.json()).filter(r=>{
      const age=(today-Date.parse(r.date))/86400000;
      return Object.hasOwn(names,r.service) && typeof r.plan==='string' &&
        Number.isSafeInteger(r.won) && r.won>0 && age>=0 && age<=42;
    });
    if(!rows.length) return;
    const money=n=>n.toLocaleString('ko-KR')+'원';
    const title=r=>names[r.service]+' '+r.plan;
    const select=document.getElementById('ott-rate');
    if(select){
      const fee=document.getElementById('subscription_fee');
      const manual=document.querySelector('[name=ott_platform][value=custom]');
      const label=manual.parentElement.querySelector('span');
      const reset=()=>{select.value='';label.textContent='직접 입력'};
      for(const r of rows){
        select.add(new Option(title(r)+' · '+money(r.won)+' ('+r.date+')',title(r)));
        if(r.plan==='프리미엄' && ['netflix','tving'].includes(r.service)){
          const button=document.querySelector('[name=ott_platform][value='+r.service+']');
          platformPrices[r.service]=r.won;
          const badge=document.querySelector('[data-v="'+r.service+'"]');
          if(badge) badge.textContent=money(r.won);
          if(button.checked) fee.value=r.won;
        }
      }
      document.querySelectorAll('[name=ott_platform]').forEach(el=>el.addEventListener('change',reset));
      fee.addEventListener('input',reset);
      select.onchange=()=>{
        const r=rows.find(v=>title(v)===select.value);
        manual.checked=true;
        handlePlatformChange(manual);
        if(!r){reset();return}
        label.textContent=title(r);
        fee.value=r.won;
        select.focus();
      };
    }else{
      for(const [id,name] of Object.entries(names)){
        const r=rows.filter(x=>x.service===id).sort((a,b)=>a.won-b.won)[0];
        if(!r)continue;
        const link=document.createElement('a');
        link.href='https://gudok.enjoy-onepage.com/ott/'+id+'/';
        link.style='flex:1 1 180px;border-radius:14px;padding:14px 16px;background:#fff;color:#12483e;text-decoration:none;text-align:left';
        link.textContent=title(r);
        const amount=document.createElement('strong');
        amount.style='display:block;font-size:1.2rem;margin:6px 0';
        amount.textContent='월 '+money(r.won)+' →';
        const stamp=document.createElement('small');
        stamp.textContent=r.date+' 확인';
        link.append(amount,stamp);
        mount.querySelector('div').append(link);
      }
    }
    mount.hidden=false;
  }catch{ /* The original calculator and links remain available offline. */ }
})();
