'use strict';
(function setupProbes(root) {
  // SVG 单位和 CSS 像素一致。位置标尺沿用测温、回波图的 0–1000 m 坐标。
  const cyan = '#86edff', amber = '#ffc374', mint = '#78ffb5', white = '#f2faff', gray = '#b9d4ec';
  const seq = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const clip = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
  const move = (x,y) => `translate(${x} ${y})`;
  const paint = id => `url(#opt-${id})`;
  const box = (x,y,w,h,r,fill,more='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const line = (d,color,width=1,more='') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
  const text = (x,y,str,color=white,size=14,more='') => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" ${more}>${str}</text>`;
  const dot = (x,y,r,fill,more='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const attrs = (element,props) => {
    for(const key in props) if (element.getAttribute(key)!==String(props[key])) element.setAttribute(key,props[key]);
  };
  const write = (element,value) => {
    if(element.textContent!==value) element.textContent=value;
  };
  const gradient = (id,stops,horizontal=false) => `<linearGradient id="opt-${id}" x2="${+horizontal}" y2="${+!horizontal}">
    ${stops.map(([offset,c,opacity=1])=>`<stop offset="${offset}%" stop-color="${c}" stop-opacity="${opacity}"/>`).join('')}
  </linearGradient>`;
  const glow = (name,c) => `<radialGradient id="opt-${name}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

  function materials() {
    return `<defs>
      ${gradient('tube',[[0,'#ddfbff',.85],[3,'#77cfff',.48],[9,'#3277ab',.46],[14,'#caefff',.72],[19,'#67c8ff',.48],[32,'#225893',.38],[66,'#122b51',.58],[83,'#174971',.6],[92,'#70c8ff',.64],[97,'#547a9f',.35],[100,'#d0f3ff',.8]])}
      ${gradient('steel',[[0,'#203c59'],[5,'#8ea6c1'],[12,'#ecf7ff'],[20,'#9cbbd7'],[46,'#3d5a7b'],[55,'#89a7c2'],[69,'#c4ddeb'],[82,'#7291a9'],[96,'#243851'],[100,'#89a6c4']])}
      ${gradient('rod',[[0,'#34445d'],[9,'#95afc9'],[25,'#eefaff'],[35,'#bdcee3'],[58,'#7092b2'],[85,'#283f57'],[100,'#92b0c9']],true)}
      ${gradient('blue',[[0,'#85dbff'],[5,'#3e9fff'],[25,'#1b78f0'],[77,'#1645ae'],[95,'#1d61dc'],[100,'#428feb']])}
      ${gradient('liquid',[[0,'#65deff',.58],[9,'#50c9f4',.28],[60,'#2188c7',.34],[100,'#16bbe3',.48]])}
      ${gradient('vessel',[[0,'#cbfbff',.56],[2,'#84dfff',.32],[6,'#448bc4',.24],[9,'#bbfaff',.25],[14,'#6292c4',.16],[45,'#2a6596',.11],[89,'#31548a',.22],[97,'#8ad8ff',.48],[100,'#bbedff',.64]],true)}
      ${glow('spark','#ffb152')}${glow('fluorescence','#39ffa4')}
    </defs>`;
  }

  function guidedLight(x1,x2,y,color,back=false) {
    const d=`M${x1} ${y}H${x2}`;
    return `${line(d,color,12,'opacity=".12"')}${line(d,color,5,'opacity=".4"')}${line(d,color,1.8)}
      ${line(d,'#fff',2.3,`data-ray="${back?1:-1}" stroke-dasharray="13 81"`)}
      ${line(`M${back?x1+14:x2-14} ${y-4}l${back?-6:6} 4 ${back?6:-6} 4`,'#ebfcff',1.7)}`;
  }

  function fiber(w,y,r) {
    return `${box(-1,y-r,w+2,2*r,0,paint('tube'))}
      ${box(-1,y-r*.55,w+2,1.1*r,0,'#041e3c55','stroke="#9adcff88" stroke-width=".8"')}
      ${seq(18,i=>line(`M0 ${y-r+r*(i+.5)/9}H${w}`,'#c5f1ff',.55,'opacity=".095"'))}
      ${[-1,-.76,.92,1].map(a=>line(`M0 ${y+r*a}H${w}`,'#c7efff',.7,'opacity=".65"')).join('')}`;
  }

  function grip(label,body,width=48,height=48) {
    return `<g id="grip" role="slider" tabindex="0" aria-label="${label}" style="touch-action:none;cursor:ew-resize">
      ${body}
      ${dot(0,0,21,'#07162977')}${dot(0,0,18,paint('blue'),'stroke="#a6e6ff" stroke-width="1.6" class="grip-face grip-edge"')}
      ${line('M-10 0H10m-5-5 5 5-5 5M-5-5l-5 5 5 5','#fff',2.2,'class="grip-symbol"')}
      ${box(-width/2,-height/2,width,height,9,'transparent','class="focus-ring" style="touch-action:none"')}
    </g>`;
  }

  function scale({left,right,rail,small,fs},ph) {
    const n = ph ? 14 : small ? 20:50;
    const tick=i=>left+(right-left)*i/n;
    const labels=ph?['酸性 0','7','14 碱性']:['0 m','500 m','1000 m'];
    return `${line(`M${left} ${rail}H${right}`,'#80acd6',1.2)}
      ${seq(n+1,i=>line(`M${tick(i)} ${rail}v${i%(ph?7:5)?4:9}`,'#a2c9ea'))}
      ${labels.map((s,i)=>text(tick(i*n/2),rail+(ph?37:24),s,gray,fs-1)).join('')}
      ${box(left-8,rail-12,right-left+16,32,0,'transparent','class="rail-target" style="cursor:pointer"')}`;
  }

  function mount(svg,mode,w,h) {
    const small=w<590, left=small?38:Math.max(58,w*.06), right=w-left;
    const chemical=mode==='chemical';
    const g={w,h,left,right,dist:right-left,small,fs:small?13:15,rail:h-(chemical?50:38),y:Math.round(h*.567),r:Math.round(h*.12)};
    const render={dvs:vibration,das:dynamicStrain,chemical:fluorescence}[mode];
    if (!render) throw new RangeError('未知探头类型');
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    const scene=render(g);
    svg.innerHTML=materials()+scale(g,chemical)+scene.markup;
    const nodes={};
    for(const node of svg.querySelectorAll('[data-probe]')) nodes[node.dataset.probe]=node;
    nodes.grip=svg.querySelector('#grip');
    attrs(nodes.grip,{'aria-valuemin':chemical?0:50,'aria-valuemax':chemical?14:950});
    const rays=[...svg.querySelectorAll('[data-ray]')];
    return {
      drag:{axis:'x',span:g.dist*(chemical?1:.9),first:chemical?left:left+.05*g.dist},
      draw(s) {
        const value=chemical?s.strength:s.position, x=left+g.dist*value/(chemical?14:1000);
        const label=chemical?`pH ${value.toFixed(1)}`:`${value} m`;
        attrs(nodes.grip,{'aria-valuenow':value});
        for(const ray of rays) attrs(ray,{'stroke-dashoffset':Number(ray.dataset.ray)*((s.time*75)%94)});
        scene.draw(nodes,s,x,label);
      }
    };
  }

  function vibration(g) {
    const {w,y,r,rail,left,right,dist,small,fs}=g;
    const gy=Math.round((y-r)/2)+7, foot=y-r;
    const head=small?46:66;
    const scatter=Array.from({length:small?23:51},(_,i)=>1000*i/(small?22:50));
    const body=`${box(-head/2,-17,head,34,5,paint('steel'),'stroke="#ddf4ff" stroke-width=".8"')}
      ${box(-head/2+4,-20,head-8,40,5,paint('blue'),'stroke="#80c4ff" stroke-width=".9"')}
      ${small?'':[-1,1].map(sign=>seq(3,i=>line(`M${(21+i*2.5)*sign} -13v26`,'#d6f7ff',.7,'opacity=".58"'))).join('')}`;
    const markup=`
      <g data-part="1">
        ${fiber(w,y,r)}
        ${guidedLight(left,right,y-r*.27,cyan)}
        ${guidedLight(left,right,y+r*.27,amber,true)}
        ${scatter.map((d,i)=>dot(left+dist*d/1000,y+r*.27+Math.sin(i*8.5)*r*.18,2,'#ffe0a7',`data-probe="s${i}"`)).join('')}
      </g>
      <g data-probe="zone" pointer-events="none">
        <ellipse cy="${y}" rx="${dist*.12}" ry="${r*1.37}" fill="${paint('spark')}" data-probe="light"/>
        ${seq(3,i=>line(`M${-10-i*6} ${foot+3+i*5}q${10+i*6} ${9+i*3} ${20+i*12} 0`,amber,1.8,`data-probe="arc${i}"`))}
      </g>
      <g data-probe="piston">
        ${box(-8,gy+8,16,foot-gy-12,2,paint('rod'))}
        ${box(-14,gy+16,28,9,3,paint('steel'))}
        <g data-part="0">
          ${box(-17,foot-10,34,10,3,paint('steel'),'stroke="#c4dbf4" stroke-width=".8"')}
          ${box(-14,foot-3,28,4,1,amber,'data-probe="contact"')}
          ${box(-21,foot-14,42,22,3,'transparent')}
        </g>
      </g>
      ${text(left,23,'',white,fs,'style="text-anchor:start" data-probe="amount" font-weight="600"')}
      ${small?'':text(w/2-58,23,'入射光 →',cyan,fs-1)+text(w/2+48,23,'← 散射回波',amber,fs-1)}
      ${text(right,23,'',cyan,fs,'style="text-anchor:end" data-probe="location" font-weight="600"')}
      ${line('',cyan,1.2,'data-probe="cursor" stroke-dasharray="3 4"')}
      <path d="M-5 -8H5L0 0Z" fill="${cyan}" data-probe="triangle"/>
      ${grip('移动激振头',body,head+8)}`;
    return {markup,draw(el,s,x,label) {
      const a=LabMath.normalized(s.strength);
      const oscillation=Math.cos(s.time*2);
      attrs(el.grip,{transform:move(x,gy)});
      attrs(el.piston,{transform:move(x,-a*(1-oscillation)*3)});
      attrs(el.contact,{fill:a?amber:gray});
      attrs(el.zone,{transform:move(x,0),opacity:a});
      attrs(el.light,{opacity:.54+.33*oscillation});
      for(let i=0;i<3;i++) attrs(el['arc'+i],{opacity:.5+.46*Math.cos(s.time*2-i*1.45)});
      attrs(el.cursor,{d:`M${x} ${y+r}V${rail-6}`});
      attrs(el.triangle,{transform:move(x,rail)});
      write(el.amount,a?'激振强度 '+s.strength+'%':'无扰动');
      write(el.location,(a?'激振点 ':'观察点 ')+label);
      // 每个散射点取当前帧的光强，不把设定的激振位置当作检出结果。
      scatter.forEach((d,i)=>{
        const I=LabMath.intensity(d,s.position,s.strength,s.time);
        attrs(el['s'+i],{r:Math.max(.7,4.5*I-1),opacity:Math.min(1,I)});
      });
    }};
  }

  function dynamicStrain(g) {
    const {w,h,y,r,small,dist,fs}=g;
    const dialX=small?w*.19:w*.22, dialY=h*.278, R=Math.min(w*.145,h*.197);
    const pitch=small?27:41;
    const wave=`M${-pitch} 0`+seq(Math.ceil(w/pitch)+3,()=>`q${pitch/4} ${-r*.31} ${pitch/2} 0t${pitch/2} 0`);
    const face=`M${-R} 3V0a${R} ${R} 0 1 1 ${2*R} 0v3q0 5-5 5H${5-R}q-5 0-5-5Z`;
    const anchor=w*.5, loc=w-(small?w*.19:w*.22);
    const measure=clip(.086*dist,45,88);
    const markup=`
      <g data-part="1">
        <g transform="${move(dialX,dialY)}">
          <path d="${face}" fill="${paint('steel')}" stroke="#bddeef"/>
          <path d="${face}" fill="#102842" transform="scale(.91 .91)" stroke="#143858"/>
          ${seq(13,i=>{
            const t=(i-6)*.2, dx=Math.sin(t)*R, dy=-Math.cos(t)*R;
            const inner=i%3 ? .73 : .64;
            return line(`M${dx*.81} ${dy*.81}L${dx*inner} ${dy*inner}`,i<6?cyan:i===6?white:amber,i%3?1:1.6);
          })}
          ${text(-R*.7,3,'−',cyan,14)}${text(R*.7,3,'+',amber,14)}
          ${line(`M0 0V${-.77*R}`,amber,2.8,'data-probe="needle"')}
          ${dot(0,0,5.5,paint('rod'))}${dot(0,0,2.4,'#0d2945')}
        </g>
        ${text(anchor,dialY-27,'瞬时相位差',gray,fs)}
        ${text(anchor,dialY-3,'',amber,fs+1,'data-probe="reading" font-weight="650"')}
      </g>
      ${text(loc,dialY-27,'观察段中心',gray,fs)}
      ${text(loc,dialY-3,'',cyan,fs+1,'data-probe="location" font-weight="650"')}
      ${fiber(w,y,r)}
      ${[cyan,amber].map((c,i)=>{
        const cy=y+(i ? .235 : -.235)*r;
        return `<clipPath id="opt-wave${i}">${box(0,y-r,w,r*2,0,'white',`data-probe="mask${i}"`)}</clipPath>
        <g clip-path="url(#opt-wave${i})">
          ${line(`M0 ${cy}H${w}`,c,1,'opacity=".23"')}
          <g data-probe="wave${i}">
            ${line(wave,c,8,'opacity=".14"')}${line(wave,c,3,'opacity=".44"')}${line(wave,c,1.6)}
          </g>
        </g>`;
      }).join('')}
      <g data-part="0" data-probe="gauge">
        ${box(-measure/2,y-r,measure,2*r,2,'#7ee7ff33','data-probe="window"')}
        ${[cyan,amber].map((color,i)=>`<g data-probe="end${i}">
          ${text(0,y-r-10,i?'B':'A',color,fs,'font-weight="650"')}
          ${box(-4,y-r-4,8,r*2+8,2,paint('steel'))}
          ${line(`M0 ${y-r+2}V${y+r-2}`,color,2.5)}
          ${dot(0,y+(i ? .235 : -.235)*r,4,color,'stroke="#fff" stroke-width="1.1"')}
        </g>`).join('')}
        ${line('',gray,2,'data-probe="link"')}
        ${box(-measure/2,y-r,measure,2*r,2,'transparent')}
      </g>
      ${grip('移动相位观察段','')}`;
    return {markup,draw(el,s,x,label) {
      const phase=LabMath.phase(s.strength,s.time);
      const a=phase/LabMath.phaseLimit(100);
      // 光路沿标距中心对称变化，端点伸缩量为放大示意。
      const side=measure*(.5+.086*a);
      attrs(el.grip,{transform:move(x,y+r+6)});
      attrs(el.gauge,{transform:move(x,0)});
      attrs(el.window,{x:-side,width:2*side});
      attrs(el.link,{d:`M${-side} ${y+r+3}v3H${side}v-3`});
      attrs(el.needle,{transform:`rotate(${phase*180/Math.PI})`});
      write(el.reading,(phase>=.005?'+':'')+(Math.abs(phase)<.005?0:phase).toFixed(2)+' rad');
      write(el.location,label);
      for(let i=0;i<2;i++) {
        const dx=i?side:-side;
        attrs(el['end'+i],{transform:move(dx,0)});
        attrs(el['mask'+i],{width:x+dx});
        attrs(el['wave'+i],{transform:move(-(s.time*13)%pitch-i*phase*pitch/(2*Math.PI),y+(i ? .235 : -.235)*r)});
      }
    }};
  }

  function fluorescence(g) {
    const {w,h,r,fs,small,left,right,rail}=g;
    const x=w*.39, end=right+(small?12:0);
    const top=h*.083, bottom=rail-31, tube=h*.385;
    const radius=.74*r, tip=x+(end-x)*.30;
    const center=(x+end)/2, surface=top+32, bodyWidth=end-x;
    const finger=clip(w*.1,27,55), radiusGlow=Math.min((bottom-surface)*.6,bodyWidth*.3);
    const groove=clip(bodyWidth*.08,8,26);
    const markup=`
      <g data-part="1">
        ${box(x,top,bodyWidth,bottom-top,14,paint('vessel'),'stroke="#bae3ff" stroke-width="1.3"')}
        ${box(x+5,surface,bodyWidth-10,bottom-surface-5,10,paint('liquid'))}
        <ellipse cx="${center}" cy="${surface}" rx="${bodyWidth/2-5}" ry="5" fill="#70dfff55" stroke="#97edff" stroke-width=".9"/>
        ${box(x-4,top-5,bodyWidth+8,9,4,paint('tube'),'stroke="#d5f8ff" stroke-width=".6"')}
        ${box(x+10,top+5,3,bottom-top-14,1.5,'#d9faff55')}
        ${seq(7,i=>line(`M${end-9} ${surface+12+i*(bottom-surface-25)/6}h-${groove*(i%3 ? .55 : 1)}`,'#c4e9ff',1.4))}
        ${seq(small?12:25,i=>dot(x+bodyWidth*(.1+.76*((i*.3819)%1)),surface+13+(bottom-surface-26)*(.5+.45*Math.sin(i*4.89)),1.35+.85*Math.cos(i*7.29),'#b6faff44','stroke="#c6faff77" stroke-width=".7"'))}
        ${text(center,top+22,'',white,fs+1,'data-probe="sample" font-weight="650"')}
      </g>
      ${box(-1,tube-radius,tip+1,2*radius,4,paint('tube'),'stroke="#c5f4ff88" stroke-width=".9"')}
      ${box(-1,tube-radius*.57,tip+1,radius*1.14,3,'#0b284f77','stroke="#89d7fe" stroke-width=".6"')}
      ${guidedLight(0,tip,tube-radius*.29,cyan)}
      <g data-probe="return">${guidedLight(0,tip,tube+radius*.29,mint,true)}</g>
      <g data-part="0">
        ${box(tip-7,tube-radius,14,radius*2,5,'#225970','stroke="#a6f4dd" stroke-width="1.1"')}
        ${box(tip-2,tube-radius+1,8,radius*2-2,3,mint,'data-probe="tip"')}
        <g data-probe="light" pointer-events="none">
          ${dot(tip+4,tube,radiusGlow,paint('fluorescence'))}
          ${seq(9,i=>{
            const t=(i-4)*.33, r=radiusGlow*(.6+.23*Math.sin(i*5));
            return dot(tip+4+Math.cos(t)*r,tube+Math.sin(t)*r,i%2?1.5:2,mint);
          })}
          ${box(tip-1,tube-radius*.77,5,radius*1.54,2.5,'#e2fff0')}
        </g>
        ${box(tip-20,tube-23,45,46,3,'transparent')}
      </g>
      ${box(x-finger*.55,tube-radius-5,finger*1.1,2*radius+10,4,paint('rod'))}
      ${box(x-finger*.39,tube-radius-10,finger*.78,2*radius+20,5,paint('steel'),'stroke="#c7e0ef" stroke-width="1"')}
      ${seq(5,i=>line(`M${x-finger*.34} ${tube+(i-2)*4}h${finger*.68}`,'#445f7c',1.7))}
      ${text((x-finger*.55)/2,tube-radius-16,'激发光 →',cyan,fs)}
      ${text((x-finger*.55)/2,tube+radius+24,'← 荧光',mint,fs)}
      ${box(left-4,rail-3,right-left+8,6,3,paint('steel'),'pointer-events="none"')}
      ${grip('调节样品 pH','')}`;
    return {markup,draw(el,s,x,label) {
      const F=LabMath.fluorescence(s.strength);
      attrs(el.grip,{transform:move(x,rail)});
      write(el.sample,`样品 · ${label}`);
      for(const key of ['tip','return','light']) attrs(el[key],{opacity:F});
    }};
  }
  root.OpticsProbes={mount};
})(window);
