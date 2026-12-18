'use strict';
// 以屏幕像素布置标注，玻璃管、夹具和图表共享同一横向坐标。
function createFiberArt(scope) {
  const byId = id => scope.getElementById(id);
  const attrs = (id, values) => {
    const el = byId(id);
    for (const [key, value] of Object.entries(values)) el.setAttribute(key, value);
  };
  const times = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
  const label = (x, y, text, fill = '#e7f4ff', size = 14, extra = '') =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="middle" ${extra}>${text}</text>`;
  const stroke = (d, color, width = 1, extra = '') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  const rect = (x, y, w, h, rx, fill, extra = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
  const linear = (id, stops, horizontal = false) => `<linearGradient id="${id}" x2="${+horizontal}" y2="${+!horizontal}">${stops.map(([p,c,o=1]) =>
    `<stop offset="${p}%" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</linearGradient>`;
  const paint = id => 'url(#' + id + ')';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const path = (n, sample) => times(n+1, i => (i?'L':'M') + sample(i/n).map(v=>v.toFixed(2)).join(' '));
  const sky = '#86edff', gold = '#ffc477', lilac = '#dfbbff';

  function materials() {
    return `<defs>
    ${linear('glass', [[0,'#b6edff',.88],[2,'#4fa5d8',.74],[8,'#83d7ff',.53],[12,'#e1f8ff',.69],[16,'#87cfff',.37],[24,'#3a90da',.23],[36,'#2567b4',.08],[64,'#2877a2',.05],[78,'#0b244c',.55],[87,'#488fd3',.34],[94,'#63c6ff',.62],[98,'#3d78a7',.3],[100,'#b9efff',.84]])}
    ${linear('glassCore', [[0,'#8dcbea',.65],[6,'#2f87ba',.48],[22,'#225373',.2],[55,'#031e38',.3],[81,'#225994',.28],[97,'#87c9ef',.45],[100,'#c7eeff',.6]])}
    ${linear('steel', [[0,'#536882'],[3,'#cbdceb'],[8,'#f4fbff'],[13,'#94b1c9'],[22,'#4a6584'],[35,'#91abc5'],[53,'#d9edfb'],[64,'#a9c0d4'],[81,'#47627d'],[92,'#233952'],[98,'#7392ab'],[100,'#3b4e63']])}
    ${linear('carbon', [[0,'#283955'],[8,'#627b92'],[16,'#1c344f'],[45,'#132844'],[68,'#29425f'],[91,'#06172c'],[98,'#516681'],[100,'#182b44']])}
    ${linear('cobalt', [[0,'#185cc7'],[4,'#80d6ff'],[11,'#338cff'],[20,'#155ac9'],[43,'#328cff'],[66,'#176cea'],[88,'#0c388e'],[96,'#2b7bed'],[100,'#083f92']])}
    ${linear('band', [[0,'#7fe9ff',.34],[17,'#82e5ff',.81],[40,'#ddfcff',.99],[66,'#65e7ff',.8],[100,'#64aeff',.32]], true)}
    ${linear('edge', [[0,'#11223e',.5],[55,'#0b2343',0],[100,'#0a1534',.7]],true)}
    ${linear('pulse', [[0,'#bbf6ff',0],[85,'#b4faff',.85],[100,'#fff']],true)}
    <radialGradient id="thermal"><stop id="heat-core" stop-color="#ffae58" stop-opacity=".95"/><stop id="heat-edge" offset="1" stop-color="#ff7b37" stop-opacity="0"/></radialGradient>
    <filter id="shade" x="-60%" y="-25%" width="220%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#010b1e" flood-opacity=".55"/></filter>
    </defs>`;
  }

  function glass({w, y, r}) {
    const layer = (frac, fill) => rect(-1,y-r*frac,w+2,r*frac*2,0,fill);
    return `<g>
      ${layer(1,paint('glass'))}
      ${layer(.56, paint('glassCore'))}
      ${times(42, i=>stroke(`M0 ${y-r + (2*i+1)*r/42}h${w}`, '#c7f1ff', .4, 'opacity="'+(.04+.065*Math.sin(i*42)**2)+'"'))}
      ${times(8,i=>stroke(`M0 ${y+[-1,-.96,-.78,-.57,.57,.88,.98,1][i]*r}h${w}`, '#c4eeff',i===2?1.3:.7,`opacity="${[.85,.5,.82,.64,.33,.53,.24,.87][i]}"`))}
      ${layer(1,paint('edge'))}
    </g>`;
  }

  // 夹环用圆柱高光与交替的凹槽绘制。拖动区域包括夹具和下方标尺。
  function collar(r, cw, moving) {
    const cx = cw/2;
    const caseColor = paint(moving ? 'cobalt':'steel');
    const rib = (x, thickness, dh, fill, attr='') => rect(x,-r-dh,thickness,2*(r+dh),Math.min(5,thickness/3),fill,attr);
    return `<g filter="url(#shade)">
      ${rib(-cx,cw,4,paint('carbon'))}
      ${rib(-cx+2,cw-4,8,paint('steel'))}
      ${rib(-cx+5,cw-10,10,paint('carbon'))}
      ${rib(-cx+7,cw-14,12,caseColor,'class="grip-face grip-edge" stroke="'+(moving?'#74cdff':'#b8ccdc')+'" stroke-width=".9"')}
      ${[-1,1].map(sign=>times(3,i=>{
        const x=sign*(cx-7.5-i*2);
        return stroke(`M${x} ${-r-7}V${r+7}`,i%2?'#e4f6ff':'#0d1b34',.85,'opacity=".41"');
      })).join('')}
      ${[-1,1].map(s=>`<g transform="translate(0 ${s*(r-4)})">
        <circle r="4.4" fill="#253d59" stroke="#c5dfed" stroke-width=".8"/><circle r="3.2" fill="url(#steel)"/>
        <path d="M-2 1.3 2-1.3" stroke="#163455" stroke-width="1.5"/></g>`).join('')}
      ${moving ? handle(0, Math.min(21,cx+2)) :
        `<g fill="#162f4a"><rect x="-7" y="-3" width="14" height="12" rx="2"/>${stroke('M-4-3v-3a4 4 0 0 1 8 0v3','#162f4a',2.5)}<circle r="1.7" cy="2.5" fill="#ccdfee"/></g>`}
    </g>`;
  }

  function handle(y, radius) {
    return `<g transform="translate(0 ${y})">
      <circle r="${radius+2}" fill="#102e5a" fill-opacity=".38"/>
      <circle class="grip-edge grip-face" r="${radius}" fill="#2168ee" stroke="#bfeaff" stroke-width="1.6"/>
      ${stroke('M-11 0h22m-6-6 6 6-6 6M-5-6l-6 6 6 6','#fff',2.2,'class="grip-symbol" stroke-linecap="round" stroke-linejoin="round"')}
    </g>`;
  }

  function beam(id, y, color, reverse=false) {
    return `<g transform="translate(0 ${y})" id="${id}" stroke-linecap="round">
      <path stroke="${color}" opacity=".13" stroke-width="12"/>
      <path stroke="${color}" opacity=".36" stroke-width="5"/>
      <path stroke="${color}" stroke-width="1.8"/>
      <path class="flow${reverse?' reverse':''}" stroke-dasharray="15 79" stroke="#fff" stroke-width="2.7"/>
    </g>`;
  }
  function setBeam(id, start, end) {
    for(const p of byId(id).children) p.setAttribute('d', `M${start} 0H${end}`);
  }
  function direction(x,y,text,color,reverse,size) {
    const half = text.length*size/2+4;
    return `<g transform="translate(${x} ${y})">${label(0,0,text,color,size)}
      ${stroke(`M${reverse?half:-half} 8h${(reverse?-1:1)*half*2}m${reverse?5:-5} -4l${reverse?-5:5} 4 ${reverse?5:-5} 4`,color,1.6,'stroke-linecap="round" stroke-linejoin="round"')}</g>`;
  }
  function rail(g, min, max) {
    const {w,h,small} = g;
    const n = small ? 20:50, cy=h-40;
    return `<g>
      ${stroke(`M${min} ${cy}H${max}`,'#86b5df',1,'opacity=".7"')}
      ${times(n+1,i=>stroke(`M${min+(max-min)*i/n} ${cy}v${i%5===0?9:4}`,'#a3c9ef',i%5===0?1.3:.7))}
      ${rect(min-8,cy-12,max-min+16,35,0,'transparent','class="rail-target"')}
    </g>`;
  }

  function buildRig(mode, g) {
    const {w,h,y,r,small,sz,L,R,fixed,cw,minX,maxX} = g;
    const fbg = mode==='fbg', dts = mode==='dts';
    const flowY = r*.23;
    const scaleY = h-40;
    const bandCount = small ? 9:13;
    const lead = small?11:16;
    let content = materials() + glass(g);
    if (fbg) {
      const left = (fixed-cw/2)/2;
      content += `
        ${beam('through',y-flowY,sky)}
        <g id="back" fill="none" stroke-linecap="round">
          <path stroke="#ff9537" stroke-width="10" opacity=".13"/>
          <path stroke="#ffad4d" stroke-width="5" opacity=".32"/>
          <path stroke="#ffcb7e" stroke-width="2"/>
          <path class="flow reverse" stroke="#fffbdb" stroke-width="2.6" stroke-dasharray="15 79"/>
        </g>
        <g id="gratings">${times(bandCount,()=>`<ellipse cy="${y}" ry="${r*.55}" fill="url(#band)" stroke="#94faff" stroke-width=".8"/>`)}</g>
        ${stroke('',sky,1.2,'id="bracket"')}
        ${label(0,28,'',sky,sz,'id="spacing" font-weight="600"')}
        ${direction(left,y-r-20,'入射光',sky,false,sz-1)}
        ${direction(left,y+r+20,'反射光',gold,true,sz-1)}
        <g transform="translate(${fixed} ${y})">${collar(r,cw,false)}</g>
        ${label(fixed,h-16,'固定端','#aec8df',sz-1)}
        ${rail(g,minX,maxX)}
        ${label((minX+maxX)/2,h-16,'左右拖动夹具','#ddedff',sz-1)}
        ${stroke(`M${(minX+maxX)/2} ${scaleY-6}v16`,'#f5fdff',1.6)}
        <g id="grip" transform="translate(0 ${y})">
          ${collar(r,cw,true)}
          <path fill="#8bdeff" d="M-6 ${scaleY-y-8}h12l-6 9z"/>
        </g>
        ${label(0,28,'','#f8fcff',sz,'id="setpoint" font-weight="650"')}`;
    } else {
      content += `
        ${rail(g,L,R)}
        ${[0,500,1000].map((v,i)=>label(L+(R-L)*i/2,h-16,v+' m','#c5def3',sz-1)).join('')}
        ${times(small?12:24, i=>`<circle cx="${L+(R-L)*(i+.5)/(small?12:24)}" cy="${y+Math.sin(i*17)*r*.37}" r="1.8" fill="#b3e7ff" opacity=".5"/>`)}
        ${stroke('',sky,1.3,'id="location" stroke-dasharray="3 4"')}
        ${label(0,27,'','#f5fbff',sz+1,'id="setpoint" font-weight="650"')}`;
      if(dts) {
        content+=`<ellipse id="thermal-zone" cy="${y}" rx="${.16*(R-L)}" ry="${r*1.46}" fill="url(#thermal)"/>
          ${beam('through',y-flowY*1.25,sky)}
          ${beam('stokes',y+1,gold,true)}
          ${beam('anti',y+flowY*1.28,lilac,true)}
          <g id="grip" transform="translate(0 ${y})">
            ${[-1,1].map(sign => `<g transform="scale(1 ${sign})" filter="url(#shade)">
              ${rect(-cw*.82,r-6,cw*1.64,18,5,paint('steel'))}
              ${rect(-cw*.73,r-4,cw*1.46,8,3,'currentColor')}
              ${times(7,i=>stroke(`M${(i-3)*cw*.18} ${r+5}v5`,'#17283f',1.1))}</g>`).join('')}
            ${handle(r+7,18)}
          </g>`;
      } else {
        content+=`
          ${beam('outbound',y-flowY,sky)}
          ${beam('returning',y+flowY,gold,true)}
          <g id="photon" pointer-events="none">
            <circle r="21" fill="currentColor" opacity=".12"/><circle r="12" fill="currentColor" opacity=".32"/>
            <circle r="6.5" fill="currentColor"/><circle r="3.7" fill="white"/>
          </g>
          <g id="grip" transform="translate(0 ${y})">
            ${rect(-lead,-r-5,lead*2,r*2+10,6,'#b9f2ff22','stroke="#abebff" stroke-width="2"')}
            ${handle(r+5,18)}
          </g>`;
      }
      content += dts ? `<g id="key" pointer-events="none">${label(0,22,small?'紫路':'anti-Stokes',lilac,sz-1,'style="text-anchor:start"')}
        ${label(0,42,small?'橙路':'Stokes',gold,sz-1,'style="text-anchor:start"')}
        ${rect(small?31:92,14,1,6,3,lilac,'id="anti-bar"')}
        ${rect(small?31:92,34,small?37:80,6,3,gold)}
      </g>` : label(0,27,'',sky,sz,'id="phase"');
    }
    const svg = byId('apparatus');
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    svg.innerHTML = content;
    const half = Math.max(24, (dts ? .82:.5)*cw);
    byId('grip').insertAdjacentHTML('beforeend',rect(-half-3,-r-14,half*2+6,r*2+40,9,'transparent','class="focus-ring"'));
    attrs('grip', {tabindex:0, role:'slider','aria-valuemin':fbg?-100:50,'aria-valuemax':fbg?100:950,
      'aria-label':fbg?'拖动右夹具改变相对伸缩':dts?'移动温控夹':'移动回波观察窗'});
  }

  function updateRig(mode, g, s) {
    const {w,h,y,r,small,sz,L,R,fixed,cw,minX,maxX} = g;
    const {value, heat} = s, fbg=mode==='fbg', dts=mode==='dts';
    const unit = fbg ? LabMath.normalized(value):value/1000;
    const x = fbg ? minX+(unit+1)/2*(maxX-minX):L+unit*(R-L);
    const setpoint = fbg ? '伸缩示意 '+(value>0?'+':'')+value:value+' m';
    attrs('grip',{transform:`translate(${x} ${y})`, 'aria-valuenow':value, 'aria-valuetext':setpoint});
    if (fbg) {
      const first=fixed+cw/2+(x-fixed-cw)*.14, last=x+fixed-first;
      const bands = byId('gratings').children, gap=(last-first)/(bands.length-1);
      const mid=(first+last)/2;
      for (let i=0;i<bands.length;i++) {
        bands[i].setAttribute('cx',first+i*gap);
        bands[i].setAttribute('rx', Math.min(small?3.5:7,gap*.19));
      }
      setBeam('through',-1,w+1);
      const wave=path(Math.ceil(mid),z=>[mid*z,y+r*.23+Math.sin(mid*z*2*Math.PI/((small?18:34)*(1+unit*.35)))*r*.145]);
      for (const p of byId('back').children) p.setAttribute('d',wave);
      const base= y-r-10;
      attrs('bracket',{d:`M${first} ${base+7}v-7H${last}v7M${mid} ${base}V36`});
      const text=value===0?'间距不变':value>0?'间距变大':'间距变小';
      attrs('spacing',{x:mid});
      byId('spacing').textContent=(small?'':'纤芯光栅 · ')+text;
      byId('setpoint').textContent=setpoint;
      attrs('setpoint',{x:w<850 ? w-14 : x,style:'text-anchor:'+(w<850?'end':'middle')});
    } else {
      const inset=small ? 14:L;
      const keyLeft=x>w/2;
      attrs('location',{d:`M${x} 35V${y-r-10} M${x} ${y+r+24}V${h-37}`});
      attrs('setpoint',{x:clamp(x,58,w-58)});
      byId('setpoint').textContent=dts ? `${value} m · ${heat} °C` : setpoint;
      if(dts) {
        const color=heat>20?'#ff9446':heat<20?'#50d6ff':'#c0d4ed';
        const ratio=LabMath.ramanRatio(heat);
        const pad=w<720?12:inset;
        attrs('key',{transform:`translate(${keyLeft?pad:w-pad-(small?96:230)} 0)`});
        attrs('anti-bar',{width:ratio*(small?37:80)});
        attrs('heat-core',{'stop-color':color});
        attrs('heat-edge',{'stop-color':color});
        attrs('thermal-zone',{cx:x,opacity:Math.min(1,Math.abs(heat-20)/80)});
        attrs('grip',{color});
        setBeam('through',L,R);
        setBeam('stokes',L,x);
        setBeam('anti',L,x);
        attrs('anti',{opacity:ratio/LabMath.ramanRatio(120)});
      } else {
        attrs('phase',{x:keyLeft?inset:w-inset,style:'text-anchor:'+(keyLeft?'start':'end')});
        setBeam('outbound',L,x);
        setBeam('returning',L,x);
        for(const id of ['outbound','returning']) byId(id).lastElementChild.style.display='none';
      }
    }
  }

  // 横轴分别是波长、沿线距离和往返时间。测温及回波的选点与图中光纤对齐。
  function makeChart(mode,g) {
    const {w,ch,L,R,small} = g;
    const fbg = mode==='fbg', dts=mode==='dts', size=small?11.5:13;
    const top=small?21:23, base=ch-30;
    const n = (small||fbg)?4:8;
    const ink='currentColor', line='var(--grid)', color='var(--plot)';
    const x = t => L+(R-L)*t, y = amp => base-(base-top)*amp;
    const svg=byId('chart');
    svg.setAttribute('viewBox',`0 0 ${w} ${ch}`);
    const axisLabel = t => fbg ? (t===.5?'参考波长':t===0?'短波长':t===1?'长波长':'')
      : dts ? t*1000+(t===1?' m':'') : (t?LabMath.roundTrip(t*1000).toFixed(2):'0')+(t===1?' μs':'');
    svg.innerHTML=`<defs>${linear('underPlot',[[0,color,.32],[100,color,.015]])}</defs>
      ${times(n+1,i=>stroke(`M${x(i/n)} ${top-5}V${base}`,line,1,'stroke-dasharray="3 4"'))}
      ${times(5,i=>stroke(`M${L} ${y(i/4)}H${R}`,line,i%2?.6:1))}
      ${times(5,i=>label(x(i/4),base+20,axisLabel(i/4),ink,size,
        fbg && (i===0 || i===4) ? 'style="text-anchor:'+(i===0?'start':'end')+'"' : ''))}
      ${times(3,i=> {
        const amp = i/2;
        const tick = dts ? [0,60,120][i]:[0,0.5,1][i];
        return label(L-9,y(amp)+4,tick,ink,size,'style="text-anchor:end"');
      })}
      ${stroke(`M${L} ${top-4}V${base}H${R}`,'var(--line)',1.2)}
      <path id="area" fill="url(#underPlot)"/>
      ${stroke('', 'var(--ghost)',2,'id="reference" stroke-dasharray="5 5"')}
      ${stroke('', color,1.5,'id="cursor" stroke-dasharray="3 3" opacity=".75"')}
      ${stroke('',color,2.8,'id="trace" stroke-linejoin="round" stroke-linecap="round"')}
      <circle id="spot" r="5" fill="${color}" stroke="var(--sheet)" stroke-width="2"/>
      ${mode==='echo'?stroke('', 'var(--blue)', 1.8, 'id="clock"'):''}
    `;
    function curve(v, heat) {
      const center= fbg ? .5+LabMath.normalized(v)*.22:v/1000;
      const sample = dts ? t=>LabMath.temperatureAt(t*1000,v,heat)/120 :
        t=>.025+.975*Math.exp(-(((t-center)/(fbg ? .048:.019))**2));
      return {d:path(500,t=>[x(t),y(sample(t))]),cx:x(center),cy:y(sample(center))};
    }
    return s=>{
      const {value,heat,ref} = s;
      const {d,cx,cy} = curve(value,heat);
      attrs('trace',{d});
      attrs('area',{d:d+`L${R} ${base}H${L}Z`});
      attrs('cursor',{d:`M${cx} ${top-6}V${base}`});
      attrs('spot',{cx,cy});
      attrs('reference',{d:ref ? curve(ref.value,ref.heat).d:fbg?curve(0,20).d:''});
    };
  }

  // 走完一次往返后短暂停靠。比例 p 对应本次往返时间的进度。
  function pulse(g,value,p) {
    const {L,R,y,r} = g;
    const x = L+(R-L)*value/1000;
    const forward=p<.5, done=p>=1;
    const t=forward?p*2:2-p*2;
    attrs('photon',{transform:`translate(${L+(x-L)*t} ${y+(forward?-1:1)*r*.23})`,color:forward?sky:gold});
    attrs('clock',{d:`M${L+(x-L)*p} 11V${g.ch-28}`,opacity:done?0:.85});
    for (const id of ['outbound','returning']) attrs(id,{opacity:done||forward===(id==='outbound')?1 : .26});
    const phase=byId('phase');
    phase.textContent=(done?'回波到达':forward?'去程 →':'← 回程')+'  '+(LabMath.roundTrip(value)*p).toFixed(2)+' μs';
    phase.setAttribute('fill',forward?sky:gold);
    for(const id of ['trace','area','spot']) attrs(id,{opacity:done?1:.32});
  }

  function mount(mode) {
    const svg=byId('apparatus'), w=Math.max(300,svg.clientWidth), h=svg.clientHeight;
    const small=w<590, ch=byId('chart').clientHeight;
    const cw = clamp(.070*w,38,66);
    const padding = small ? 38:Math.max(58, w*.06);
    const g={w,h,ch,small,cw,L:padding,R:w-padding,sz:small?12.5:15,
      y:Math.round(h*.483),r:Math.round(h*(small ? .149:.177)),
      fixed:small?Math.max(72,w*.2):w*.18,
      minX:small?Math.max(173,w*.5):w*.49, maxX:w-(small?35:Math.max(82,.119*w))};
    buildRig(mode,g);
    const chart = makeChart(mode,g);
    const targets={echo:['outbound','grip'],dts:['grip','through'],fbg:['gratings','grip']};
    targets[mode].forEach((id,i)=>byId(id).dataset.part=String(i));
    byId('chart').dataset.part='2';
    return {g, draw(s) {updateRig(mode,g,s);chart(s);}, frame(value, progress){pulse(g,value,progress);}};
  }
  return {mount};
}
const FiberArt = createFiberArt(document);
