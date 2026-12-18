'use strict';
(()=>{
  if(typeof SVGSVGElement==='undefined')return;
  const {start,el,write,set,clamp,path,makePlot}=window.OpticsExplore;
  const cases={
    pipeline:{
      title:'哪里正在施工？',hint:'拖动挖掘机，观察光纤和瀑布图上的亮带。',label:'施工振动',level:78,position:600,
      question:'从亮带找到施工位置',answer:'每一行代表同一时刻的整条光缆，最上面是现在。挖掘机停在原处反复作业，亮点就会排成一列。试着把它拖到左边。',
      model:'土壤把振动传到埋地光缆。这里用一串逐渐衰减的振动模拟铲斗反复触地，显示局部相位变化。真实信号还受土质和埋设方式影响，单凭一条亮带无法认定有人施工。',
      source:['AP Sensing · 管道施工监测','https://www.apsensing.com/en/news/case-study-intelligent-tpi-detection-with-distributed-acoustic-sensing-das']
    },
    bridge:{
      title:'车开到哪里，梁底拉得最厉害？',hint:'把车从桥头拖到跨中，比较各处光栅的伸长。',label:'相对车重',level:72,position:450,
      question:'同一辆车，位置也很重要',answer:'桥下的光栅随梁底伸长而改变反射波长。把车移到桥中央，再移近支座，比较曲线的最高点。颜色越暖，表示拉伸越明显。',
      model:'把一跨桥简化为两端简支、截面一致的梁，把车辆看成一个集中载荷。梁底拉应变随弯矩变化。沿线 11 个光栅按等距示意，点之间采用直线插值。忽略温度变化、惯性和多轴荷载。',
      source:['简支梁与车辆荷载下的应变响应','https://www.mdpi.com/2075-5309/14/1/70']
    },
    cable:{
      title:'电缆哪一段在发热？',hint:'移动温控夹，调节温度，看热点的高度和位置。',label:'热点温度',level:82,position:620,
      question:'为什么有两种颜色的回波？',answer:'同一处光纤会返回两路拉曼散射光。温度升高时，紫色与橙色回波的强度比在这个模型中增大。把温度调回 20 °C，热点就和背景一样了。',
      model:'背景温度为 20 °C，设定的局部温升按高斯分布向两侧减小。颜色显示相对背景的温升。为方便观察，模拟忽略了热扩散延迟，实际读到的是传感光纤所在处的温度。',
      source:['Silixa · 拉曼测温原理','https://silixa.com/wp-content/uploads/DTS-Primer-2022.pdf']
    },
    rail:{
      title:'列车往哪边开？',hint:'点“列车通过”或左右拖动列车，观察亮带的斜率。',label:'行车振动',level:85,position:370,
      question:'顺着时间读出方向',answer:'从下往上看，越靠上，记录越新。亮带朝右上方延伸，表示列车正驶向更大的里程。用手把列车往回拖，轨迹会转向。',
      model:'用多种频率叠加的振动模拟轮轨作用，振动在列车附近较强。为便于读图，将整列车简化为一个移动的振源，画面速度仅用于演示。',
      source:['AP Sensing · 铁路与沿线振动监测','https://www.apsensing.com/en/technology-and-products/distributed-acoustic-sensing']
    },
    fence:{
      title:'围栏哪里被敲响了？',hint:'移动敲击点，比较每次撞击后振动怎样减弱。',label:'敲击力度',level:90,position:530,
      question:'短促的亮斑从哪里来？',answer:'敲击先让围栏局部振动，随后振幅逐渐变小。敲击间隔较长，瀑布图上就会出现分开的亮斑。移动敲击点可以改变亮斑所在的列。',
      model:'用间歇出现的衰减振动表示敲击，用相对幅度比较影响范围。风雨、松动和相邻物体也能产生振动，仅凭这幅图不能判断入侵。',
      source:['AP Sensing · 分布式振动感知','https://www.apsensing.com/en/technology-and-products/distributed-acoustic-sensing']
    }
  };

  // 沿线坐标均为 0–1000 m。记录带有当时的激励和位置，移走振源不会改写历史。
  function response(mode,power,position,time){
    const a=power/100;
    if(mode==='cable')return x=>(LabMath.temperatureAt(x,position,power)-20)/80;
    if(mode==='bridge'){
      const at=t=>4*a*Math.min(t,position/1000)*(1-Math.max(t,position/1000));
      const gauges=Array.from({length:11},(_,i)=>at(i/10));
      return x=>{const i=Math.min(9,Math.floor(x/100));return gauges[i]+(gauges[i+1]-gauges[i])*(x/100-i);};
    }
    const fence=mode==='fence',rail=mode==='rail';
    const t=((time+.12)%(fence?1.94:.91)+4*(fence?1.94:.91))%(fence?1.94:.91);
    const pulse=rail?.71*Math.sin(15*time+.8)+.29*Math.sin(26*time):
      Math.exp(-(fence?3.45:1.4)*t)*Math.sin(t*(fence?23:15));
    const spread=rail?74:fence?37:54;
    return x=>a*pulse*Math.exp(-(((x-position)/spread)**2));
  }

  // 瀑布图单独保存低分辨率采样栅格，坐标与文字按显示器像素比绘制。
  const columns=251,rows=161;
  function waterfall(){
    const canvas=el('field-map'),ctx=canvas.getContext('2d');
    const raster=document.createElement('canvas');raster.width=columns;raster.height=rows;
    const rc=raster.getContext('2d'),pixels=rc.createImageData(columns,1);
    const stops=[[16,36,72],[22,101,165],[67,199,208],[255,225,130],[255,121,45]];
    const palette=Array.from({length:256},(_,i)=>{
      const k=i*4/255,j=Math.min(3,Math.floor(k));
      return [...stops[j].map((v,c)=>Math.round(v+(stops[j+1][c]-v)*(k-j))),255];
    });
    function row(sample,y){
      for(let i=0;i<columns;i++){
        const val=sample?Math.abs(sample(i*4)):0;
        pixels.data.set(palette[Math.round(Math.min(1,Math.sqrt(val))*255)],i*4);
      }
      rc.putImageData(pixels,0,y);
    }
    let w,h,l,r,bottom;
    function resize(left,right){
      const dpr=Math.min(2,window.devicePixelRatio||1);
      w=canvas.clientWidth;h=canvas.clientHeight;l=left;r=right;bottom=h-24;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    function frame(position){
      ctx.clearRect(0,0,w,h);
      const x=l+(r-l)*position/1000;
      ctx.drawImage(raster,l,9,r-l,bottom-9);
      ctx.fillStyle='#b9d5ef';ctx.font='11px "Segoe UI","Microsoft YaHei UI",sans-serif';
      ctx.textAlign='center';
      ctx.setLineDash([2,4]);ctx.strokeStyle='#aac9e642';ctx.lineWidth=1;
      const n=w<400?4:10;
      ctx.beginPath();
      for(let i=0;i<=n;i++){
        const xt=l+i*(r-l)/n;
        ctx.moveTo(xt,9);ctx.lineTo(xt,bottom);
        if(w>550||n===4||i%2===0)ctx.fillText(1000*i/n+(i===n?' m':''),xt,h-7);
      }
      ctx.textAlign='right';
      for(const i of [0,1,2]){
        const yt=9+(bottom-9)*i/2;
        ctx.moveTo(l,yt);ctx.lineTo(r,yt);ctx.fillText(i?'−'+i*4+' s':'现在',l-7,yt+3);
      }
      ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#fff6d7';
      ctx.beginPath();ctx.moveTo(x-5,1);ctx.lineTo(x+5,1);ctx.lineTo(x,8);ctx.fill();
    }
    return {resize,row,frame,shift(){rc.drawImage(raster,0,0,columns,rows-1,0,1,columns,rows-1);}};
  }

  function magnifier(mode,w,left,right){
    const svg=el('field-fiber'),h=svg.clientHeight,y=h*.64,r=h*.258;
    const cable=mode==='cable',bridge=mode==='bridge';
    const words=cable?'拉曼回波':bridge?'光栅阵列':'瑞利散射';
    const font=w<500?11:13;
    set(svg,{viewBox:`0 0 ${w} ${h}`});
    const stroke=(d,c,sw=1,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" ${extra}/>`;
    const group=Array.from({length:bridge?11:44},(_,i)=>{
      const x=left+(right-left)*i/(bridge?10:43);
      if(bridge)return `<g class="fg-bands" transform="translate(${x} ${y})">${Array.from({length:5},(_,j)=>stroke(`M${(j-2)*3} -10v20`,'#b4f5ff',1.7)).join('')}</g>`;
      return `<circle cx="${x}" cy="${y+Math.sin(i*83)*r*.51}" r="${1.2+.55*Math.sin(i)}" fill="#c8faff" opacity=".62"/>`;
    }).join('');
    svg.innerHTML=`<defs>
      <linearGradient id="fg-glass" x2="0" y2="1"><stop stop-color="#95d1ff"/><stop offset=".09" stop-color="#376992"/><stop offset=".16" stop-color="#88d5f2"/><stop offset=".26" stop-color="#184c74"/><stop offset=".58" stop-color="#0a2646"/><stop offset=".82" stop-color="#20517c"/><stop offset=".94" stop-color="#78b7e7"/><stop offset="1" stop-color="#143f65"/></linearGradient>
      <radialGradient id="fg-flare"><stop stop-color="#fff6b9"/><stop offset=".29" stop-color="#ffc75a" stop-opacity=".85"/><stop offset="1" stop-color="#fc6a36" stop-opacity="0"/></radialGradient>
    </defs>
    <text x="14" y="${font+5}" fill="#bdeaff" font-size="${font}" font-weight="600">纤芯放大 · ${words}</text>
    <text x="${w-14}" y="${font+5}" text-anchor="end" fill="#ffcb86" font-size="${font}" id="fiber-detail"></text>
    <rect x="-1" y="${y-r}" width="${w+2}" height="${2*r}" fill="url(#fg-glass)"/>
    ${group}
    <ellipse id="fg-zone" cy="${y}" rx="${w*.09}" ry="${r+5}" fill="url(#fg-flare)"/>
    ${stroke(`M0 ${y-5}H${w}`,'#63eeff',2)}
    ${stroke(`M0 ${y-5}H${w}`,'white',2.6,'id="fg-in" stroke-dasharray="12 74"')}
    ${stroke('','#ffbf74',2,'id="fg-back"')}
    ${stroke('','#fff4bf',2.7,'id="fg-spark" stroke-dasharray="11 75"')}
    ${cable?stroke('','#d9a3ff',2.5,'id="fg-anti"'):''}
    <path id="fg-pointer" fill="#fff5b4" d="M-4 0H4L0 6Z"/>`;
    const bands=[...svg.querySelectorAll('.fg-bands')];
    return (s,sample)=>{
      const p=bridge?Math.round(s.position/100)*100:s.position;
      const x=left+(right-left)*p/1000,v=sample(p),t=s.time;
      set(el('fg-in'),{'stroke-dashoffset':-(t*82)%86});
      set(el('fg-pointer'),{transform:`translate(${x} ${y-r-5})`});
      set(el('fg-zone'),{cx:x,opacity:Math.sqrt(Math.abs(v))});
      const d=(cable||bridge)?`M${x} ${y-5}q5 8 -6 8H0`:
        path(165,a=>[x*(1-a),y+5+Math.sin(a*x*.23-t*7+v*3)*3]);
      set(el('fg-back'),{d});set(el('fg-spark'),{d,'stroke-dashoffset':-(t*85)%86});
      if(cable)set(el('fg-anti'),{d:`M${x} ${y-5}q4 14 -7 14H0`,opacity:LabMath.ramanRatio(s.strength)/LabMath.ramanRatio(100)});
      bands.forEach((g,i)=>set(g,{transform:`translate(${left+(right-left)*i/10} ${y}) scale(${1+sample(100*i)*.5} 1)`}));
      write('fiber-detail',cable?'紫 / 橙   '+LabMath.ramanRatio(s.strength).toFixed(2)+' ×':bridge?'邻近光栅   '+p+' m':'相位变化   '+(v>0?'+':'')+v.toFixed(2)+' rad');
    };
  }

  start('scene',(mode,{draw,play,on})=>{
    const c=cases[mode],cable=mode==='cable',bridge=mode==='bridge';
    const device=cable?'dts':bridge?'fbg':'das';
    const range=el('field-position'),power=el('field-strength'),scene=el('field-scene'),travel=el('field-travel');
    const s={position:c.position,strength:c.level,time:0},map=waterfall();
    let render,zoom,plot,left,right,grip,drag,auto=false,tick=0;
    write('demo-title',c.title);write('demo-hint',c.hint);write('field-label',c.label);
    write('field-question',c.question);write('field-answer',c.answer);
    write('map-title',cable?'沿线温升 · 最近 8 秒':bridge?'梁底拉伸 · 最近 8 秒':'振动瀑布图 · 最近 8 秒');
    write('field-model',c.model+' ');
    const source=document.createElement('a');
    source.textContent=c.source[0]+' ↗';source.href=c.source[1];source.target='_blank';source.rel='noopener noreferrer';
    el('field-model').appendChild(source);
    el('field-instrument').href='instruments.html?device='+device;
    write('field-instrument','拆开 '+device.toUpperCase()+' 看看 →');
    el('field-lab').href='lab.html?mode='+device;
    write('field-lab',cable?'拉曼测温实验 →':bridge?'光栅实验 →':'相位实验 →');
    power.min=cable?20:0;
    function update(){
      range.value=s.position;power.value=s.strength;
      write('field-distance',s.position+' m');write('field-level',s.strength+(cable?' °C':'%'));
      set(range,{'aria-valuetext':el('field-distance').textContent});
      set(power,{'aria-valuetext':el('field-level').textContent});
      write('field-chart-title',cable?'沿线温度':bridge?'相对拉伸':s.position+' m 处的相位差');
      travel.setAttribute('aria-pressed',String(auto));
      write('field-travel',auto?'停止移动':mode==='rail'?'列车通过':bridge?'车辆过桥':'沿线移动');
    }
    function adjust(value){
      auto=false;
      s.position=clamp(Math.round(value/10)*10,100,900);
      update();draw();
    }
    const at=t=>response(mode,s.strength,s.position,t);
    const history=Array.from({length:rows},(_,i)=>at(-i/20));
    history.forEach((f,i)=>map.row(f,i));
    on(el('field-clear'),'click',()=>{
      history.fill(null);
      history.forEach((f,i)=>map.row(f,i));draw();
    });
    on(travel,'click',()=>{
      auto=!auto;
      if(auto)s.position=100;
      update();
      if(auto)play(true);else draw();
    });
    let offset=0;
    on(range,'input',()=>adjust(range.valueAsNumber));
    on(power,'input',()=>{s.strength=power.valueAsNumber;update();draw();});
    const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(scene.getScreenCTM().inverse()).x;
    on(scene,'pointerdown',e=>{
      if(e.button!==0||drag||!grip.contains(e.target))return;
      auto=false;update();
      grip.focus({preventScroll:true});
      drag={id:e.pointerId,x:local(e),p:s.position};
      scene.setPointerCapture(e.pointerId);
    });
    on(scene,'pointermove',e=>{
      if(drag?.id===e.pointerId)adjust(drag.p+(local(e)-drag.x)*1000/(right-left));
    });
    on(scene,'lostpointercapture',()=>{drag=null;});
    on(scene,'keydown',e=>{
      if(e.target!==grip)return;
      const p=s.position,keys={Home:100,End:900,ArrowUp:p+10,ArrowDown:p-10,ArrowLeft:p-10,ArrowRight:p+10,PageUp:p+100,PageDown:p-100};
      if(Object.hasOwn(keys,e.key)){e.preventDefault();adjust(keys[e.key]);}
    });
    update();
    return {
      resize(){
        const focused=grip===document.activeElement,w=scene.clientWidth,h=scene.clientHeight;
        left=w<550?36:58;right=w-left;
        render=window.FieldArt.mount(scene,mode,w,h,left,right);
        grip=el('field-grip');if(focused)grip.focus({preventScroll:true});
        zoom=magnifier(mode,w,left,right);map.resize(left,right);
        plot=makePlot('field',bridge||cable?['0','500','1000 m']:['−8 s','−4 s','现在'],
          cable?['0','50','100']:bridge?['0','0.5','1']:['−1','0','+1']);
      },
      advance(time,dt){
        if(auto){
          offset+=dt*100;
          const next=Math.min(900,s.position+Math.floor(offset/10)*10);
          offset%=10;
          if(next===900)auto=false;
          if(next!==s.position){s.position=next;update();}
        }
        while(tick<Math.floor(time*20)){
          map.shift();history.pop();history.unshift(at(++tick/20));map.row(history[0],0);
        }
      },
      draw(time,paused){
        s.time=time;s.paused=paused;
        const sample=at(time);
        history[0]=sample;map.row(sample,0);
        render(s);zoom(s,sample);map.frame(s.position);
        const v=sample(s.position);
        if(cable){
          plot(t=>.2+.8*sample(1000*t),s.position/1000);
          write('field-reading',s.strength+' °C');
        }else if(bridge){
          const near=Math.round(s.position/100)/10;
          plot(t=>sample(1000*t),near,10);
          write('field-reading',sample(near*1000).toFixed(2));
        }else{
          plot(t=>.5+.5*(history[Math.round((1-t)*(rows-1))]?.(s.position)||0),1,rows-1);
          write('field-reading',(v>0?'+':'')+v.toFixed(2)+' rad');
        }
        set(el('field-map'),{'aria-label':'最近 8 秒，横轴为沿线距离，最新一行在上方。当前设定位置 '+s.position+' 米。'});
      }
    };
  });
})();
