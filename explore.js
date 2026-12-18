'use strict';
// 新页面的切换、播放时钟和读出图。动画时间只在画面可见且处于播放状态时累计。
window.OpticsExplore=(()=>{
  const el=id=>document.getElementById(id);
  const write=(id,value)=>{const n=el(id);if(n.textContent!==String(value))n.textContent=value;};
  const set=(node,attrs)=>{for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const path=(count,point)=>{
    let d='';
    for(let i=0;i<=count;i++){
      const [x,y]=point(i/count);
      d+=(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
    }
    return d;
  };
  function makePlot(id,xLabels,yLabels,guide){
    const svg=el(id+'-chart'),w=svg.clientWidth,h=svg.clientHeight;
    const left=32,right=w-25,top=10,bottom=h-24;
    const x=t=>left+(right-left)*t, y=t=>bottom-(bottom-top)*t;
    const label=(px,py,text,anchor='middle')=>`<text x="${px}" y="${py}" fill="currentColor" font-size="11" text-anchor="${anchor}">${text}</text>`;
    const grid=yLabels.map((s,i)=>{
      const yy=y(i/(yLabels.length-1));
      return `<path d="M${left} ${yy}H${right}" stroke="var(--guide)"/>`+label(left-6,yy+4,s,'end');
    }).join('')+xLabels.map((s,i)=>{
      const xx=x(i/(xLabels.length-1));
      return `<path d="M${xx} ${top}V${bottom}" stroke="var(--guide)" stroke-dasharray="3 4"/>`+label(xx,bottom+18,s);
    }).join('');
    set(svg,{viewBox:`0 0 ${w} ${h}`});
    const line=(d,color,rest='')=>`<path d="${d}" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" ${rest}/>`;
    svg.innerHTML=grid+(guide?line(path(220,t=>[x(t),y(guide(t))]),'var(--pale)','stroke-dasharray="4 4"'):'')+
      line('','var(--trace)',`id="${id}-trace"`)+line('','var(--tone)','id="chart-line" stroke-dasharray="2 5"')+
      '<circle id="chart-tip" r="4.5" fill="var(--tone)" stroke="var(--surface)" stroke-width="1.5"/>';
    return (sample,where,n=220)=>{
      set(el(id+'-trace'),{d:path(n,t=>[x(t),y(sample(t))])});
      set(el('chart-line'),{d:`M${x(where)} ${top}V${bottom}`});
      set(el('chart-tip'),{cx:x(where),cy:y(sample(where))});
    };
  }

  function start(param,create){
    const tabs=[...document.querySelectorAll('[data-'+param+']')];
    const motion=matchMedia('(prefers-reduced-motion:reduce)');
    let paused=motion.matches,now=0,raf=0,previous=0,visible=true,view,mode,size='';
    const draw=()=>{if(size)view.draw(now,paused);};
    function tick(t){
      raf=0;
      if(paused||document.hidden||!visible)return;
      if(size&&(!previous||t-previous>=32)){
        const dt=previous?Math.min(.12,(t-previous)/1000):0;
        now+=dt;previous=t;
        view.advance?.(now,dt);
        draw();
      }
      raf=requestAnimationFrame(tick);
    }
    function play(run){
      paused=!run;
      write('demo-play',paused?'播放':'暂停');
      el('demo-play').setAttribute('aria-pressed',String(run));
      schedule();draw();
    }
    function schedule(){
      previous=0;
      if(raf)cancelAnimationFrame(raf);
      raf=(!paused&&!document.hidden&&visible)?requestAnimationFrame(tick):0;
    }
    function resize(){
      // 转场或进入浏览器缓存时容器可短暂为零宽。等待下一次有效尺寸再构造光路。
      const nodes=document.querySelectorAll('.xp-visual>svg,.xp-graph svg,#field-map');
      if([...nodes].some(n=>n.clientWidth<200||!n.clientHeight))return;
      const signature=[...nodes].map(n=>[n.clientWidth,n.clientHeight]).join();
      if(signature!==size){
        size=signature;
        view.resize();draw();
      }
    }
    function select(next,updateUrl){
      mode=next;
      for(const a of tabs){
        if(a.dataset[param]===mode)a.setAttribute('aria-current','true');
        else a.removeAttribute('aria-current');
      }
      if(updateUrl){
        const url=new URL(location.href);
        url.searchParams.set(param,mode);
        history.replaceState(history.state,'',url);
      }
      view?.destroy();
      now=0;size='';
      const events=new AbortController();
      const on=(node,type,cb)=>node.addEventListener(type,cb,{signal:events.signal});
      view=create(mode,{draw,play,on});
      view.destroy=()=>events.abort();
      resize();play(!paused);
    }
    const initial=()=>new URLSearchParams(location.search).get(param);
    tabs.forEach(a=>a.addEventListener('click',event=>{
      if(event.button||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey)return;
      event.preventDefault();
      if(mode!==a.dataset[param])select(a.dataset[param],true);
    }));
    el('demo-play').addEventListener('click',()=>play(paused));
    el('demo-reset').addEventListener('click',()=>select(mode,false));
    select(tabs.some(a=>a.dataset[param]===initial())?initial():tabs[0].dataset[param],false);
    const observer=new ResizeObserver(resize);
    for(const node of document.querySelectorAll('.xp-visual>svg,.xp-graph svg,#field-map'))observer.observe(node);
    new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;schedule();},{rootMargin:'80px'}).observe(document.querySelector('.xp-layout'));
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('pageshow',schedule);
    motion.addEventListener('change',e=>{if(e.matches)play(false);});
  }
  return {el,write,set,clamp,path,makePlot,start};
})();
