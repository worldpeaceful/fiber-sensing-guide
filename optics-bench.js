'use strict';
// 实验页与详情共用计算、仪器图和拖动映射。每个详情使用独立的 ShadowRoot。
window.OpticalBench = (() => {
  const channels = ['echo','dts','dvs','das'];
  const chartNames = {
    fbg:'反射光谱', dts:'沿线温度（°C）', echo:'回波强度', dvs:'沿线回波与差异',
    das:'相位差（rad）', pressure:'膜片形变', shape:'双芯应变', fog:'转速与相位差',
    chemical:'荧光响应', current:'偏振旋转角（°）',
    brillouin:'布里渊谱强度', interference:'两束反射光的相对振幅'
  };
  function legend(mode, recorded) {
    if(mode==='brillouin')return '虚线为 20 °C 参考谱';
    if(mode==='interference')return '蓝色为端面，橙色为膜片';
    const ref=recorded?'虚线为记录值':mode==='fbg'?'虚线为原长':mode==='dvs'?'虚线为无扰动参考':'';
    if(mode==='shape')return '蓝色 A，紫色 B'+(ref?' · '+ref:'');
    if(['pressure','current','fog','chemical'].includes(mode)) return recorded?'空心点为记录值':'';
    return ref;
  }
  const groupFor = mode => ['fbg','echo','dts'].includes(mode)?'art':
    ['dvs','das','chemical'].includes(mode)?'probes':'sensors';
  const clamp = (value,min,max) => Math.max(min, Math.min(value,max));
  const makePath = (n, point) => Array.from({length:n+1},(_,i)=>{
    const [x,y]=point(i/n);
    return (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
  }).join('');

  function makeChart(svg,mode,w,h) {
    const small=w<590, pad=small?38:Math.max(58,w*.06), width=w-pad*2;
    const x = t => pad+width*t;
    const top=18,bottom=h-29;
    const tone = 'var(--plot)',blue='var(--curve-a)',purple='var(--curve-b)',base='var(--ghost)';
    const line=(d,c,sw=1,extra='')=>`<path fill="none" stroke="${c}" stroke-width="${sw}" d="${d}" ${extra}/>`;
    const txt=(pos,py,s,align='middle')=>`<text x="${pos}" y="${py}" font-size="${small?11.5:13}" text-anchor="${align}" fill="currentColor">${s}</text>`;
    const stroke=(id,color,dashed=false)=>line('',color,dashed?2:2.55,`id="${id}" stroke-linecap="round" stroke-linejoin="round" ${dashed?'stroke-dasharray="5 5"':''}`);
    const attributes=(id,items)=>{
      const node=svg.querySelector('#'+id);
      for(const [name,value] of Object.entries(items))node.setAttribute(name,value);
    };
    const dot=(id,fill,edge)=>`<circle id="${id}" r="5" fill="${fill}" stroke="${edge}" stroke-width="2"/>`;
    const pos=(id,cx,cy)=>attributes(id,{cx,cy});
    const axes=(upper,lower,ys,xs)=> {
      const y=t=>lower-t*(lower-upper);
      const horizontal=ys.map((label,i)=>{
        const py=y(i/(ys.length-1));
        return line(`M${pad} ${py}h${width}`,label==='0'?'var(--ghost)':'var(--grid)',1,'opacity=".72"')+txt(pad-7,py+4,label,'end');
      }).join('');
      const vertical=xs.map((v,i)=>{
        const px=x(i/(xs.length-1));
        return line(`M${px} ${upper-3}V${lower}`,'var(--grid)',1,'stroke-dasharray="3 4"')+txt(px,lower+20,v);
      }).join('');
      return {y,frame:horizontal+vertical};
    };
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    svg.dataset.part='2';
    // 详情采用独立示意坐标，横轴和映射比例不作为实际仪器标定。
    if(mode==='brillouin'){
      const {frame,y}=axes(top,bottom,['0','0.5','1'],['低频移','','','','高频移']);
      const spectrum=center=>makePath(250,t=>[x(t),y(1/(1+((t-center)/.056)**2))]);
      svg.innerHTML=frame+stroke('comparison',base,true)+stroke('trace',tone)+dot('spot',tone,'var(--sheet)');
      attributes('comparison',{d:spectrum(.32)});
      return s=>{
        const center=.32+.33*(s.strength-20)/60;
        attributes('trace',{d:spectrum(center)});
        pos('spot',x(center),y(1));
      };
    }
    if(mode==='interference'){
      const {frame,y}=axes(top,bottom,['−1','0','1'],['0','½ 周期','1 周期','1½ 周期','2 周期']);
      const wave=phase=>makePath(240,t=>[x(t),y(.5+.5*Math.sin(4*Math.PI*t+phase))]);
      svg.innerHTML=frame+stroke('comparison',blue)+stroke('trace',tone,true);
      attributes('comparison',{d:wave(0)});
      return s=>attributes('trace',{d:wave(Math.PI*s.strength/100)});
    }
    if(mode==='dvs'){
      const mid=Math.round(h*.47);
      const a=axes(top,mid,['0','0.6','1.2'],['','','','','']);
      const b=axes(mid+34,bottom,['0','0.25','0.5'],['0','250','500','750','1000 m']);
      svg.innerHTML=txt(pad,top-4,'回波强度','start')+a.frame+txt(pad,mid+23,'逐点差异','start')+b.frame+
        stroke('comparison',base,true)+stroke('trace',blue)+stroke('difference',tone)+
        line('',tone,1.4,'id="cursor" stroke-dasharray="3 4"');
      return s=>{
        const ref=s.reference || {position:s.position,strength:0};
        const n=400, values=Array.from({length:n+1},(_,i)=>{
          const sample=v=>LabMath.intensity(i*1000/n,v.position,v.strength,s.time);
          const p=sample(s),q=sample(ref);
          return [p,q,Math.abs(p-q)];
        });
        for(const [i,id] of ['trace','comparison','difference'].entries()){
          attributes(id,{d:makePath(n,t=>[x(t),(i===2?b:a).y(values[Math.round(t*n)][i]/(i===2 ? .5 :1.2))])});
        }
        attributes('cursor',{d:s.strength?`M${x(s.position/1000)} ${top}V${bottom}`:''});
      };
    }
    if(mode==='shape'||mode==='das'){
      const strain=mode==='shape';
      const {frame,y}=axes(top,bottom,strain?['−1','0','+1']:['−1.2','0','+1.2'],
        strain?['左端','¼','中点','¾','右端']:['−6 s','−4.5','−3','−1.5','现在']);
      const amp=(t,v)=>y(.5+.5*(strain?LabMath.shapeStrain(t,v.strength):LabMath.phase(v.strength,v.time+(t-1)*6)/1.2));
      svg.innerHTML=frame+stroke('comparison',base,true)+(strain?stroke('companion',base,true)+stroke('other',purple):'')+
        stroke('trace',blue)+dot('spot',blue,'var(--sheet)')+(strain?dot('second',purple,'var(--sheet)'):'');
      return s=>{
        const curve=(v,opposite=false)=>v?makePath(240,t=>[x(t),opposite?top+bottom-amp(t,v):amp(t,v)]):'';
        const ref=s.reference&&{...s.reference,time:s.time};
        attributes('comparison',{d:curve(ref)});
        attributes('trace',{d:curve(s)});
        const t=strain ? .5 :1;
        pos('spot',x(t),amp(t,s));
        if(strain){
          attributes('companion',{d:curve(ref,true)});
          attributes('other',{d:curve(s,true)});
          pos('second',x(t),top+bottom-amp(t,s));
        }
      };
    }
    // 标定形状固定的四种关系由移动读数点表示。亮色段从物理零点延伸到当前输入。
    const chem=mode==='chemical', bipolar=mode==='current'||mode==='fog';
    const {frame,y}=axes(top,bottom,
      mode==='current'?['−60','0','+60']:mode==='fog'?['−1.2','0','+1.2']:['0','0.5','1'],
      chem?['pH 0','3.5','7','10.5','14']:bipolar?['−100%','−50','0','+50','+100%']:['0','25','50','75','100%']);
    const input=t=>chem?t*14:bipolar?t*200-100:t*100;
    const point=t=>{
      const v=input(t);
      const response = chem?LabMath.fluorescence(v):mode==='current' ? .5+LabMath.rotation(v)/120:
        mode==='fog' ? .5+LabMath.phaseLimit(v)/2.4:LabMath.normalized(v);
      return [x(t),y(response)];
    };
    const ratio=v=>chem?v/14:bipolar?(v+100)/200:v/100;
    svg.innerHTML=frame+line(makePath(210,point),base,2,'opacity=".6"')+
      line('',tone,1.4,'id="cursor" stroke-dasharray="3 3"')+stroke('trace',tone)+
      dot('spot',tone,'var(--sheet)')+dot('record','none',base);
    return s=>{
      const now=ratio(s.strength),[cx,cy]=point(now),start=bipolar ? .5 :0;
      attributes('cursor',{d:`M${pad} ${cy}H${cx}V${bottom}`});
      attributes('trace',{d:makePath(160,t=>point(start+(now-start)*t))});
      pos('spot',cx,cy);
      attributes('record',{visibility:s.reference?'visible':'hidden',r:7});
      if(s.reference) pos('record',...point(ratio(s.reference.strength)));
    };
  }

  // 用 SVG 局部坐标计算增量。指针捕获让触点离开手柄也能继续调整。
  function bindGrip(svg,grip,drag,mode,onChange) {
    const name=channels.includes(mode)?'position':'strength';
    const spec=mode==='brillouin'?{min:20,max:80,unit:' °C',label:'温控夹温度'}:
      MODES[mode==='interference'?'pressure':mode];
    const positioned=name==='position';
    const [min,max,step]=positioned?[50,950,10]:[spec.min??0,spec.max,spec.step??1];
    const snap=v=>LabMath.snap(clamp(v,min,max),min,max,step);
    const set=v=>{if(Number.isFinite(v))onChange(name,snap(v));};
    const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const vertical=drag.axis==='y', dual=positioned&&mode!=='echo';
    svg.style.touchAction=dual?'pinch-zoom':vertical?'pan-x pinch-zoom':'pan-y pinch-zoom';
    const setStrength=v=>onChange('strength',LabMath.snap(clamp(v,0,spec.max),0,spec.max,1));
    let strength=0;
    if(dual){
      grip.style.cursor='move';
      grip.querySelector('.grip-symbol').setAttribute('d','M-11 0H11M0-11V11M-7-4l-4 4 4 4M7-4l4 4-4 4M-4-7l4-4 4 4M-4 7l4 4 4-4');
      grip.setAttribute('aria-label','左右调整位置，上下调整'+spec.label);
    }
    const value=()=>Number(grip.getAttribute('aria-valuenow'));
    grip.setAttribute('aria-orientation',vertical?'vertical':'horizontal');
    grip.setAttribute('role','slider');
    grip.setAttribute('tabindex','0');
    grip.setAttribute('aria-valuemin',min);
    grip.setAttribute('aria-valuemax',max);
    if(!grip.hasAttribute('aria-label'))grip.setAttribute('aria-label',positioned?'沿线位置':spec.label);
    let pointer=null;
    grip.addEventListener('pointerdown',e=>{
      if(e.button!==0||pointer)return;
      pointer={id:e.pointerId,coord:local(e),original:value(),strength,axis:dual?null:drag.axis};
      grip.focus({preventScroll:true});
      grip.setPointerCapture(e.pointerId);
      grip.classList.add('moving');
    });
    grip.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer?.id)return;
      const point=local(e),dx=point.x-pointer.coord.x,dy=point.y-pointer.coord.y;
      // 一次手势只改一个参数，避免调温时把热点挪走。
      if(!pointer.axis){
        if(Math.max(Math.abs(dx),Math.abs(dy))<3)return;
        pointer.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
      }
      if(dual&&pointer.axis==='y')setStrength(pointer.strength-dy*spec.max/125);
      else set(pointer.original+(vertical?dy:dx)*(max-min)/drag.span);
    });
    grip.addEventListener('lostpointercapture',e=>{
      if(pointer?.id===e.pointerId){pointer=null;grip.classList.remove('moving');}
    });
    grip.addEventListener('keydown',e=>{
      if(dual&&['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        setStrength(strength+(e.key==='ArrowUp'?1:-1));
        return;
      }
      const v=value(),keys={Home:min,End:max,ArrowRight:v+step,ArrowLeft:v-step,ArrowUp:v+step,ArrowDown:v-step,PageUp:v+10*step,PageDown:v-10*step};
      if(Object.hasOwn(keys,e.key)){e.preventDefault();set(keys[e.key]);}
    });
    svg.querySelector('.rail-target')?.addEventListener('click',e=>set(min+(local(e)[drag.axis]-drag.first)*(max-min)/drag.span));
    return s=>{
      strength=s.strength;
      grip.setAttribute('aria-valuenow',s[name]);
      grip.setAttribute('aria-valuetext',s[name]+(positioned?' 米':mode==='fbg'?' 示意值':spec.unit||' pH')+(dual?'，'+spec.label+strength+spec.unit:''));
    };
  }

  function mount(scope,mode,onChange) {
    const svg=scope.getElementById('apparatus'), chart=scope.getElementById('chart');
    const w=Math.max(300,svg.clientWidth),h=svg.clientHeight,ch=chart.clientHeight;
    const group=groupFor(mode);
    let paint,drag;
    if(group==='art'){
      const art=createFiberArt(scope).mount(mode);
      const {minX,maxX,L,R}=art.g;
      drag=mode==='fbg'?{axis:'x',span:maxX-minX,first:minX}:{axis:'x',span:(R-L)*.9,first:L+(R-L)*.05};
      if(mode==='dts') scope.getElementById('key').dataset.part='2';
      let previous='';
      paint=s=>{
        const signature=[s.position,s.strength,s.reference?.position,s.reference?.strength].join('/');
        if(previous!==signature) {
          const convert=v=>v&&({value:mode==='fbg'?v.strength:v.position,heat:v.strength});
          art.draw({...convert(s),ref:convert(s.reference)});
          previous=signature;
        }
        if(mode==='echo'){
          const travel=1.4+s.position*.0036;
          art.frame(s.position,Math.min(1,s.time%(travel+1.25)/travel));
        }
      };
    } else {
      svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
      const device=(group==='sensors'?window.OpticsSensors:window.OpticsProbes).mount(svg,mode==='interference'?'pressure':mode,w,h);
      drag=device.drag;
      const plot=makeChart(chart,mode,w,ch);
      paint=s=>{device.draw(s);plot(s);};
    }
    const grip=svg.querySelector('#grip');
    const sync=bindGrip(svg,grip,drag,mode,onChange);
    const running=svg.querySelectorAll('.flow');
    let previousSpeed;
    return {draw(s){
      paint(s);
      sync(s);
      if(previousSpeed!==s.speed){
        running.forEach(el=>el.style.animationDuration=(1/(s.speed||1))+'s');
        previousSpeed=s.speed;
      }
      svg.classList.toggle('stopped',s.paused);
    }};
  }
  return {mount,groupFor,chartNames,legend};
})();
