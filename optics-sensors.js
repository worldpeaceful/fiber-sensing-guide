'use strict';
(function initOpticalSensors() {
  const blue = '#83ecff', amber = '#ffbd70', violet = '#ddb5ff', white = '#edf8ff';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const times = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const point = (x, y) => x.toFixed(2) + ' ' + y.toFixed(2);
  const trace = (n, fn) => times(n + 1, i => (i ? 'L' : 'M') + point(...fn(i/n)));
  const valueText = v => (v > 0 ? '+' : '') + v + '%';
  const paint = id => `url(#sensor-${id})`;
  const line = (d, color, width=1, extra='') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  const box = (x, y, w, h, r, fill, extra='') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const disk = (x, y, r, fill, extra='') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const label = (x, y, text, color, size, extra='') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="550" fill="${color}" ${extra}>${text}</text>`;
  const gradient = (id, stops, horizontal = false) =>
    `<linearGradient id="sensor-${id}" x2="${+horizontal}" y2="${+!horizontal}">${stops.map(([p,c,o=1]) =>
      `<stop offset="${p}%" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</linearGradient>`;
  function materials() {
    const steel = [[0,'#465e79'],[3,'#beccdf'],[8,'#faffff'],[13,'#92acc5'],[27,'#486280'],
      [33,'#809cb8'],[53,'#d4e6f5'],[61,'#adcae0'],[77,'#4a6480'],[91,'#203750'],[97,'#6d8aaa'],[100,'#233e59']];
    const glass = [[0,'#b6ebff',.81],[4,'#479cd0',.72],[12,'#adf0ff',.62],[17,'#69b9f4',.38],
      [26,'#1d90cf',.18],[49,'#1075b1',.05],[68,'#03599a',.16],[80,'#0b346e',.46],
      [92,'#5eb8e7',.53],[97,'#98deff',.64],[100,'#3678ad',.73]];
    return `<defs>
      ${gradient('steel', steel)}${gradient('vertical', steel, true)}
      ${gradient('glass', glass, true)}
      ${gradient('black', [[0,'#213855'],[6,'#7a96ae'],[12,'#203b57'],[40,'#0a1c32'],[62,'#294666'],[93,'#051426'],[100,'#6384a8']])}
      ${gradient('shell', [[0,'#3d668c'],[4,'#143454'],[60,'#102b4b'],[98,'#071a32'],[100,'#325374']])}
      ${gradient('dial', [[0,'#245283'],[36,'#163962'],[90,'#081b36'],[100,'#091a31']])}
      ${gradient('blue', [[0,'#9ed9ff'],[5,'#4cafff'],[24,'#1051be'],[52,'#2077fc'],[82,'#0a3d9c'],[96,'#3a8dff'],[100,'#062863']])}
      ${gradient('copper', [[0,'#511e15'],[6,'#b55728'],[13,'#fbad72'],[22,'#ffddab'],[29,'#df874d'],[49,'#9b4121'],
        [65,'#da7543'],[79,'#f3924e'],[92,'#8a311a'],[98,'#561e16'],[100,'#ffe0a6']], true)}
      <radialGradient id="sensor-aura"><stop stop-color="#ddfbff"/><stop stop-color="#70dfff" offset=".25" stop-opacity=".65"/>
        <stop stop-color="#58baff" offset="1" stop-opacity="0"/></radialGradient>
    </defs>`;
  }
  function screw(x, y, r=3.5) {
    return disk(x,y,r+1,'#152b43') + disk(x,y,r,paint('steel')) +
      line(`M${x-r*.65} ${y+r*.42}l${r*1.3} ${-r*.84}`,'#172d49',1.45);
  }
  function beam(d, color, flow = true) {
    return line(d,color,12,'opacity=".13"') + line(d,color,5,'opacity=".4"') + line(d,color,2) +
      (flow ? line(d,'white',2.6,'stroke-dasharray="13 81" class="flow"') : '');
  }
  function grip(labelText, axis, min, body, width=50, height=48) {
    const vertical = axis === 'y';
    return `<g id="grip" tabindex="0" role="slider" aria-label="${labelText}" aria-valuemin="${min}" aria-valuemax="100"
        aria-orientation="${vertical?'vertical':'horizontal'}" style="cursor:${vertical?'ns':'ew'}-resize">
      ${body}
      ${disk(0,0,19.5,'#082248','opacity=".66"')}
      ${disk(0,0,17.4,'#2168e9','class="grip-edge grip-face" stroke="#c5edff" stroke-width="1.7"')}
      ${line('M-10 0H10m-5 -5 5 5-5 5M-5 -5l-5 5 5 5',white,2.2,vertical?'transform="rotate(90)"':'')}
      ${box(-width/2,-height/2,width,height,8,'transparent','class="focus-ring" pointer-events="all"')}
    </g>`;
  }
  function mount(svg, mode, w, h) {
    const small = w < 545, sz = small ? 12 : 15, cx = w/2, cy = h/2;
    const nodes = new Map();
    const node = id => {
      if (!nodes.has(id)) nodes.set(id, svg.querySelector('#' + id));
      return nodes.get(id);
    };
    function attr(id, values) {
      const el = node(id);
      for (const [k,v] of Object.entries(values)) el.setAttribute(k,v);
    }
    function text(id, value) {node(id).textContent = value;}
    function move(x,y,v,labelText) {
      attr('grip',{transform:`translate(${x} ${y})`,'aria-valuenow':v,'aria-valuetext':labelText});
    }
    function setBeam(id,d) {
      for (const el of node(id).children) el.setAttribute('d',d);
    }
    function scene(markup) {
      svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
      svg.innerHTML = materials()+`<g stroke-linejoin="round" stroke-linecap="round">${markup}</g>`;
    }
    // 轴向剖切，膜片两端夹紧，腔长由可动膜片与固定端面的间距给出。
    function pressure() {
      const y0 = Math.round(.30*h), span = Math.round(.22*h), tip = Math.round(.67*h);
      const R = Math.min(w*.318, 342), caseW = clamp(.09*w,24,54), fiberR = clamp(.099*w,28,64);
      const left = cx-R, right = cx+R, arrowX = cx+fiberR+12;
      function wall(side) {
        const length = tip-y0+26;
        return `<g transform="translate(${cx+side*R} ${y0}) scale(${side} 1)">
          ${box(-4,-11,caseW+6,length,3,paint('vertical'),'stroke="#87a3be"')}
          ${box(-4,8,caseW+6,length-25,1,'#172d46','opacity=".43"')}
          ${times(6,i=>line(`M-3 ${13+i*(length-37)/5}h${caseW+4}`,'#081d34',2,'opacity=".71"') +
            line(`M0 ${15+i*(length-37)/5}h${caseW-2}`,'#d4e9ff',.8,'opacity=".65"'))}
          ${box(-9,-13,caseW+15,21,3,paint('steel'))}
          ${screw(caseW*.48,-3,4)}
          ${box(-8,length-18,caseW+12,10,2,paint('steel'))}
        </g>`;
      }
      const offset = fiberR*.29;
      scene(`
        ${box(left,y0,2*R,tip-y0+8,4,'#04192b','opacity=".44"')}
        ${box(left,tip+5,2*R,16,3,paint('steel'))}
        ${box(left,tip+10,2*R,4,0,'#304a66')}
        ${box(cx-fiberR-9,tip+2,2*fiberR+18,23,3,paint('vertical'))}
        ${box(cx-fiberR-4,tip+1,2*fiberR+8,24,3,paint('black'))}
        <g data-part="1">
          ${box(cx-fiberR,tip,2*fiberR,h-tip,0,paint('glass'),'stroke="#9bdaff" stroke-width="1"')}
          ${box(cx-.5*fiberR,tip,fiberR,h-tip,0,'#245887','opacity=".42" stroke="#9adfff"')}
          ${line(`M${cx-fiberR} ${tip}h${fiberR*2}`,white,2.8)}
          ${box(cx-fiberR,y0+1,fiberR*2+20,tip-y0-1,1,'transparent')}
          <g id="sensor-in">${beam('',blue)}</g><g id="sensor-out">${beam('',amber)}</g>
          ${disk(cx,0,18,paint('aura'),'id="sensor-shine"')}
          ${line('',white,1.2,'id="sensor-gap"')}
          ${label(cx+(R+fiberR)/2,h-14,'光学腔',white,sz)}
          ${line(`M${arrowX} ${tip+2}V${h-32}H${cx+(R+fiberR)/2}`,white,1,'opacity=".82"')}
        </g>
        ${line(`M${left} ${y0}H${right}`,'#cbdbed',1,'stroke-dasharray="4 5" opacity=".66"')}
        ${line('','#f7e2bf',1.5,'id="sensor-record" stroke-dasharray="6 5"')}
        <g data-part="0">
          ${line('','#021425',10,'id="sensor-underside"')}
          ${line('','#a7cbec',7,'id="sensor-foil"')}
          ${line('','#f1fdff',2.1,'id="sensor-rim" transform="translate(0 -2)"')}
          ${line('','transparent',25,'id="sensor-foil-hit"')}
          ${label(cx-R*.71,23,'受压膜片',white,sz)}
          ${line('',white,1,'id="sensor-lead"')}
        </g>
        ${wall(-1)}${wall(1)}
        ${line('',amber,2.3,'id="sensor-load" pointer-events="none"')}
        ${label(cx+R*.72,23,'',amber,sz,'id="sensor-pressure"')}
        ${label(cx-(R+fiberR)/2,h-14,'固定端面',blue,sz)}
        ${line(`M${cx-fiberR+2} ${tip}h-11L${cx-(R+fiberR)/2} ${h-31}`,blue,1.2)}
        ${grip('上下拖动压头，改变相对压力','y',0,box(-16,-7,32,29,3,paint('vertical')) +
          box(-23,15,46,7,2,paint('steel')))}
      `);
      const curve = sag => `M${left} ${y0}Q${cx} ${y0+2*sag} ${right} ${y0}`;
      return {drag:{axis:'y',span}, draw({strength:v,reference:ref}) {
        const sag = LabMath.normalized(v)*span, y = y0+sag, bottom = y+4;
        const d = curve(sag);
        for (const id of ['sensor-underside','sensor-foil','sensor-rim','sensor-foil-hit']) attr(id,{d});
        attr('sensor-record',{d:ref ? curve(span*LabMath.normalized(ref.strength)) : ''});
        attr('sensor-lead',{d:`M${cx-R*.71} 30V${y0+sag*(1-.71**2)-9}`});
        attr('sensor-load',{d: v===0 ? '' : [-1,1].map(side=>{
          const x=cx+side*R*.41, end=y0+sag*(1-.41**2)-10;
          return `M${x} ${end-14-v*.13}V${end}m-4-5 4 5 4-5`;
        }).join('')});
        attr('sensor-gap',{d:`M${arrowX} ${bottom+2}V${tip}m-4-4 4 4 4-4M${arrowX-4} ${bottom+6}l4-4 4 4`});
        attr('sensor-shine',{cy:bottom});
        setBeam('sensor-in',`M${cx-offset} ${h}V${tip}L${cx} ${bottom}`);
        setBeam('sensor-out',`M${cx} ${bottom}L${cx+offset} ${tip}V${h}`);
        text('sensor-pressure','压力 '+v+'%');
        move(cx,y-24,v,'相对压力 '+v+'%');
      }};
    }
    // 各芯沿中心线的法向偏移，外弧上的刻线变疏，内弧变密。
    function shape() {
      const margin = clamp(w*.108,34,108), length = w-2*margin;
      const r = clamp(h*.118,23,37), gap=r*.45, swing = Math.min(h*.236,cy-r-31);
      const bracketWidth = small ? 26 : 37;
      const collar = (i, width) => `<g id="sensor-bracket-${i}">
        ${box(-width/2,-r-4,width,2*r+8,3,paint('black'))}
        ${box(-width/2+2,-r-6,width-4,2*r+12,3,paint('steel'))}
        ${[-1,1].map(j=>line(`M${j*(width/2-5)} ${-r-4}v${2*r+8}`,'#0a233a',1.6,'opacity=".47"')+
          screw(0,j*(r-3))).join('')}
      </g>`;
      const ribbon = [[-1,1,'#1973a5',.25],[-1,-.79,'#c3efff',.32],[-.8,-.7,'#e6fbff',.6],
        [-.67,-.59,'#479ada',.3],[-.14,.14,'#05294b',.21],[.59,.83,'#031939',.43],[.84,1,'#73d4ff',.34]];
      const n = small ? 17 : 33;
      const part = (i, color) => `<g data-part="${i}">
        <g id="sensor-core-${i}">${beam('',color)}</g>
        ${line('','transparent',gap*1.7,`id="sensor-core-hit-${i}"`)}
        ${label(small?13:31,i===0?23:h-14,'',color,sz,`id="sensor-core-name-${i}" style="text-anchor:start"`)}
      </g>`;
      scene(`
        ${line('','#dae8ff',1.3,'id="sensor-record" stroke-dasharray="6 6" opacity=".75"')}
        ${times(ribbon.length,i=>`<path fill="${ribbon[i][2]}" opacity="${ribbon[i][3]}" id="sensor-ribbon-${i}"/>`)}
        ${times(2,i=>line('','#d0eeff',1.1,`id="sensor-edge-${i}" opacity=".84"`))}
        ${part(0,blue)}${part(1,violet)}
        ${line('',white,1.25,'id="sensor-mark" opacity=".78" pointer-events="none"')}
        ${collar(0,bracketWidth)}${collar(1,bracketWidth)}
        ${label(w-(small?13:31),23,'',white,sz,'id="sensor-bend" style="text-anchor:end"')}
        ${grip('上下拖动中央夹具，改变弯曲方向和幅度','y',-100,
          box(-21,-r-2,42,2*r+4,4,paint('steel'))+box(-18,-r-6,36,2*r+12,3,paint('blue'))+
          screw(0,r-2)+screw(0,2-r),50,2*r+16)}
      `);
      const pointAt = (swingY, t, offset=0) => {
        const angle=Math.PI*t, slope=-swingY*Math.PI/length*Math.cos(angle);
        const dy=offset/Math.hypot(slope,1);
        return [margin+length*t-dy*slope,cy-swingY*Math.sin(angle)+dy];
      };
      return {drag:{axis:'y',span:-swing*2},draw({strength:v,reference:ref}) {
        const amp = LabMath.normalized(v)*swing;
        const curve = (distance,reverse=false) => trace(54,t=>pointAt(amp,reverse?1-t:t,distance));
        attr('sensor-record',{d:trace(54,t=>pointAt(ref?LabMath.normalized(ref.strength)*swing:0,t))});
        ribbon.forEach(([a,b],i)=>attr(`sensor-ribbon-${i}`,{d:curve(a*r)+curve(b*r,true).replace('M','L')+'Z'}));
        for (const i of [0,1]) {
          const sign=i===0?-1:1, d=curve(sign*gap);
          setBeam('sensor-core-'+i,d);
          attr('sensor-core-hit-'+i,{d});
          attr('sensor-edge-'+i,{d:curve(sign*r)});
          const angle=180/Math.PI*Math.atan(sign*amp*Math.PI/length);
          attr('sensor-bracket-'+i,{transform:`translate(${margin+length*i} ${cy}) rotate(${angle})`});
          text('sensor-core-name-'+i,'纤芯 '+(i===0?'A':'B')+' · '+(v===0?'原长':sign*v<0?'伸长':'压短'));
        }
        attr('sensor-mark',{d:times(n,i=>{
          const t=(i+1)/(n+1);
          return [-1,1].map(sign=>`M${point(...pointAt(amp,t,sign*(gap-3.6)))}L${point(...pointAt(amp,t,sign*(gap+3.6)))}`).join('');
        })});
        text('sensor-bend','弯曲 '+valueText(v));
        move(cx,cy-amp,v,'相对弯曲 '+valueText(v));
      }};
    }
    // 顺、逆向光点在同一环上运动。光点只表示传播方向，读出的相位差另由模型计算。
    function fog() {
      const x = w*.25, r = Math.min(w*.212, h*.333), y = cy;
      const panelX = w*.734, panelW = Math.min(w*.457,500), left = panelX-panelW/2;
      const waveY = h*.332, waveH = h*.337, travel = panelW-44, railY = h*.75;
      const lead = (sign,color) => {
        const X = x + r*.78, Y = cy+sign*r*.32, Y1 = waveY+sign*9;
        const d = `M${X} ${Y}C${X+(left-X)*.45} ${Y} ${X+(left-X)*.55} ${Y1} ${left} ${Y1}`;
        return line(d,'#496f99',7) + line(d,color,2.4) + box(left-5,Y1-5,10,10,2,paint('steel'));
      };
      const pulse = (color,i) => `<g id="sensor-pulse-${i}">
        <path d="M0 ${-r*.823}A${.823*r} ${.823*r} 0 0 0 ${-r*.64} ${-r*.517}" stroke="${color}" stroke-width="5" fill="none" opacity=".62"/>
        ${disk(0,-r*.823,13,color,'opacity=".18"')}${disk(0,-r*.823,7,color)}${disk(0,-r*.823,3.3,'white')}
        ${line(`M8 ${-r*.823-3.5}l5 5.5-7 3`,color,2)}
      </g>`;
      scene(`
        ${lead(-1,blue)}${lead(1,amber)}
        <g data-part="0">
          ${label(x,22,'光纤环',white,sz)}
          <g transform="translate(${x} ${y})">
            ${disk(0,0,r+3,paint('steel'))}${disk(0,0,r,paint('black'))}
            ${disk(0,0,r*.93,paint('dial'),'stroke="#8fc3e6"')}
            ${times(7,i=>disk(0,0,r*(.708+i*.034),'none',`stroke="${i%2?'#3686c0':'#90d9fe'}" stroke-width="${i%2?2.2:1}" opacity=".78"`))}
            ${disk(0,0,r*.61,paint('vertical'))}${disk(0,0,r*.565,paint('black'))}
            ${disk(0,0,r*.53,paint('dial'))}
            <g id="sensor-rotor">
              ${times(3,i=>`<g transform="rotate(${i*120})">${screw(0,r*.425,small?2.5:3.4)}</g>`)}
              ${line(`M0 ${-r*.51}v${r*.17}`,amber,4)}
            </g>
            ${pulse(blue,0)}${pulse(amber,1)}
            ${label(0,sz*.34,'',white,sz,'id="sensor-speed"')}
          </g>
          ${label(x,h-13,'',amber,sz,'id="sensor-motion"')}
        </g>
        <g data-part="1">
          ${label(panelX,22,'',white,sz,'id="sensor-phase"')}
          ${box(left,waveY-waveH/2,panelW,waveH,10,paint('shell'),'stroke="#6994ba"')}
          ${box(left+6,waveY-waveH/2+6,panelW-12,waveH-12,6,'#081a31')}
          ${times(9,i=>line(`M${left+12+(panelW-24)*i/8} ${waveY-waveH/2+7}v${waveH-14}`,'#aecfe9',.6,'opacity=".26"'))}
          ${times(3,i=>line(`M${left+7} ${waveY+(i-1)*waveH*.23}h${panelW-14}`,'#aecfe9',.8,'opacity=".36"'))}
          <g id="sensor-cw">${beam('',blue,false)}</g>
          <g id="sensor-ccw">${beam('',amber,false)}</g>
        </g>
        ${box(left+4,railY-8,panelW-8,16,8,paint('steel'))}
        ${box(left+7,railY-5,panelW-14,10,5,paint('black'))}
        ${times(17,i=>line(`M${panelX+travel*(i/16-.5)} ${railY-13}v${i%4===0?-8:-4}`,'#c3e8ff',i%4===0?1.4:.8))}
        ${line('','#f8e0b5',2,'id="sensor-record" stroke-dasharray="3 3"')}
        ${['反向','停','正向'].map((s,i)=>label(panelX+(i-1)*travel/2,h-13,s,white,sz)).join('')}
        ${grip('左右拖动调速杆，改变相对角速度','x',-100,box(-11,-16,22,32,4,paint('vertical')))}
      `);
      let lastV, lastR, priorTime=0, rotor=0;
      return {drag:{axis:'x',span:travel},draw({strength:v,reference:ref,time=0}) {
        const n=LabMath.normalized(v), phi=LabMath.phaseLimit(v);
        const theta=(time*103+39)%360;
        attr('sensor-pulse-0',{transform:`rotate(${theta})`});
        attr('sensor-pulse-1',{transform:`rotate(${-theta}) scale(-1 1)`});
        // 调速只改变随后的角速度。暂停、归零和换向均不让转台跳到新的角度。
        if (time<priorTime) {rotor=0; priorTime=0;}
        rotor=(rotor+(time-priorTime)*n*72)%360;
        priorTime=time;
        attr('sensor-rotor',{transform:`rotate(${rotor})`});
        if (v===lastV && ref?.strength===lastR) return;
        lastV=v; lastR=ref?.strength;
        const wave = sign => trace(140,t=>[left+10+(panelW-20)*t,waveY-.254*waveH*Math.sin(4*Math.PI*t+sign*phi/2)]);
        // 约定顺时针为正，正转时顺时针传播的蓝光相对滞后。
        setBeam('sensor-cw',wave(-1)); setBeam('sensor-ccw',wave(1));
        attr('sensor-record',{d:ref ? `M${panelX+travel*LabMath.normalized(ref.strength)/2} ${railY-20}v40` : ''});
        text('sensor-phase',`相位差 ${v>0?'+':''}${phi.toFixed(2)} rad`);
        text('sensor-speed',valueText(v));
        text('sensor-motion',v===0?'转台静止':v>0?'正向转动':'反向转动');
        move(panelX+travel*n/2,railY,v,'相对角速度 '+valueText(v));
      }};
    }
    // 铜导体穿过磁光光路。圆盘保留零电流基线，双端光标表示线偏振方向。
    function current() {
      const slider = clamp(.119*w,32,122), range = .51*h, wire = w*.36;
      const conductor = clamp(w*.052,14,41), loopR = Math.min(.14*w,h*.49);
      const dial = w*.763, r = Math.min(w*.187,h*.332);
      const lead = (input) => {
        const a=wire+loopR, b=dial-r+8, bend=(b-a)*.57;
        const from=cy+(input?-32.5:19.5), to=cy+(input?-11:11);
        const d=input ? `M${b} ${to}C${b-bend} ${to} ${a} ${from-11} ${a} ${from}` :
          `M${a} ${from}C${a} ${from+11} ${b-bend} ${to} ${b} ${to}`;
        return line(d,'#467eaa',7)+beam(d,blue)+box(b-14,to-6,14,12,2,paint('steel'));
      };
      const helix = (front,k) => {
        const d=trace(49,t=>[wire+(front?1:-1)*loopR*Math.cos(Math.PI*t),cy+(k-.5)*13+13*t+(front?1:-1)*.115*h*Math.sin(Math.PI*t)]);
        return line(d,'#163f68',10)+line(d,'#9be7ff',7,'opacity=".45"')+line(d,blue,2.2)+
          line(d,'white',2.8,'class="flow" stroke-dasharray="9 85"');
      };
      const anglePath = (deg,length) => {
        const a=deg*Math.PI/180, dx=length*Math.cos(a),dy=-length*Math.sin(a);
        return `M${point(-dx,-dy)}L${point(dx,dy)}`;
      };
      scene(`
        ${box(slider-9,cy-range/2-13,18,range+26,6,paint('vertical'))}
        ${box(slider-5,cy-range/2-10,10,range+20,5,'#0b2340')}
        ${times(17,i=>line(`M${slider-13} ${cy+range*(i/16-.5)}h${i%4===0?-9:-4}`,'#c0dcf2',1.15))}
        ${label(slider,21,'电流',white,sz)}
        ${label(slider,h-12,'',amber,sz,'id="sensor-amps"')}
        ${line(`M${slider+7} ${cy-range/2}H${wire}M${slider+7} ${cy+range/2}H${wire}`,'#7e92aa',2)}
        <g data-part="0">
          ${label(wire,21,'载流导体',white,sz)}
          ${helix(false,-1)}${helix(false,1)}
          ${box(wire-conductor,32,conductor*2,h-64,3,paint('copper'),'stroke="#da9970"')}
          ${[39,h-39].map(y=>box(wire-conductor-4,y-7,conductor*2+8,14,3,paint('steel'))+
            box(wire-conductor-5,y-4,conductor*2+10,8,2,paint('black'))).join('')}
          ${line('','#591a0a',8,'id="sensor-I-shadow" opacity=".67"')}
          ${line('',white,3,'id="sensor-I"')}
          ${helix(true,0)}${helix(true,-2)}
          ${lead(true)}${lead(false)}
          ${label(wire,h-12,'磁光光路',blue,sz)}
        </g>
        <g data-part="1">
          ${label(dial,21,'偏振方向',white,sz)}
          <g transform="translate(${dial} ${cy})">
            ${disk(0,0,r+3,paint('steel'))}${disk(0,0,r,paint('black'))}
            ${disk(0,0,r*.93,paint('dial'),'stroke="#86b8d9" stroke-width="1.2"')}
            ${times(72,i=>line(`M0 ${-.89*r}v${i%6===0?7:3}`,'#c1e5ff',i%6===0?1.8:.7,`transform="rotate(${5*i})"`))}
            ${line(anglePath(0,r*.81),'#d4edff',1.45,'stroke-dasharray="4 4"')}
            ${line('','#ffd8ac',1.8,'id="sensor-record" stroke-dasharray="4 4"')}
            <path id="sensor-sector" fill="#ff9c461f" stroke="#ffc47f" stroke-width="1.2"/>
            <g id="sensor-polarization">${beam('',blue,false)}</g>
            ${disk(0,0,5,white)}
          </g>
          ${label(dial,h-12,'',blue,sz,'id="sensor-rotation"')}
        </g>
        ${grip('上下拖动电流推杆，改变电流方向与大小','y',-100,
          box(-17,-15,34,30,4,paint('steel'))+box(-18,-10,36,20,4,paint('blue')))}
      `);
      return {drag:{axis:'y',span:-range},draw({strength:v,reference:ref}) {
        const angle=LabMath.rotation(v), side=Math.sign(v), half=(.14+.068*Math.abs(v)/100)*h;
        const d=v===0?'':`M${wire} ${cy+side*half}V${cy-side*half}m-6 ${side*8}l6 ${-side*8} 6 ${side*8}`;
        attr('sensor-I-shadow',{d}); attr('sensor-I',{d});
        attr('sensor-record',{d:ref?anglePath(LabMath.rotation(ref.strength),r*.78):''});
        setBeam('sensor-polarization',anglePath(angle,r*.795));
        const rad=angle*Math.PI/180, radius=r*.57;
        attr('sensor-sector',{d:v?`M0 0H${radius}A${radius} ${radius} 0 0 ${angle<0?1:0} ${point(radius*Math.cos(rad),-radius*Math.sin(rad))}Z`:''});
        text('sensor-rotation',(v>0?'+':'')+angle.toFixed(1)+'°');
        text('sensor-amps',valueText(v));
        move(slider,cy-LabMath.normalized(v)*range/2,v,'相对电流 '+valueText(v));
      }};
    }
    // 固定伸缩与观察位置，单独改变加热棒的温度。颜色只表示夹具温度，不编码散射光强。
    function brillouin() {
      const y=Math.round(h*.39), r=Math.round(h*.134), half=clamp(w*.148,46,118);
      const side=(cx-half)*.5, rail=h-46, first=small?34:54, span=w-2*first;
      const bar=sign=>`<g transform="translate(${cx} ${y+sign*(r-3)}) scale(1 ${sign})">
        ${box(-half+5,2,2*half-10,23,4,paint('black'))}
        ${box(-half,5,2*half,16,4,paint('steel'))}
        ${box(-half+14,8,2*half-28,11,3,paint('black'))}
        ${box(-half+8,0,2*half-16,8,4,paint('steel'))}
        ${box(-half+9,1,2*half-18,6,3,'currentColor')}
        ${box(-half+12,2,2*half-24,1.5,.75,'white','opacity=".65"')}
        ${times(11,i=>line(`M${(i-5)*(2*half-38)/10} 10v6`,'currentColor',2.6))}
        ${screw(-half+7,13)}${screw(half-7,13)}
      </g>`;
      const tick=i=>first+span*i/12;
      const arrow=(x,Y,sign,color)=>line(`M${x-6*sign} ${Y-4}l${6*sign} 4 ${-6*sign} 4`,color,2.3);
      scene(`
        <defs>
          <radialGradient id="sensor-heat">
            <stop stop-color="#ffc668" stop-opacity=".86"/>
            <stop offset=".52" stop-color="#ff712c" stop-opacity=".54"/>
            <stop offset="1" stop-color="#ff6032" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${label(cx,22,'',white,sz+1,'id="sensor-temp"')}
        <g data-part="1">
          ${box(-r,-w,r*2,w,0,paint('glass'),`transform="translate(0 ${y}) rotate(90)"`)}
          ${box(0,y-r*.57,w,r*1.14,0,'#092040','opacity=".55" stroke="#90d6ff"')}
          ${[-1,1].map(sign=>line(`M0 ${y+r*sign}H${w}`,'#b7eeff',1)+
            line(`M0 ${y+r*sign*.56}H${w}`,'#86d9ff',.8,'opacity=".65"')).join('')}
          ${times(18,i=>line(`M0 ${y-r+2+i*(r-2)*2/17}H${w}`,'white',.6,'opacity=".075"'))}
          <ellipse id="sensor-hot-zone" cx="${cx}" cy="${y}" rx="${half*1.6}" ry="${r*1.65}" fill="url(#sensor-heat)"/>
          ${beam(`M0 ${y-8}H${w}`,blue)}
          ${beam(`M${cx} ${y-8}Q${cx+8} ${y+8} ${cx-8} ${y+8}H0`,amber)}
          ${disk(cx,y-8,14,paint('aura'))}${disk(cx,y-8,3,white)}
          ${arrow(side+12,y-8,1,white)}${arrow(side-12,y+8,-1,'#fff4c4')}
          ${label(side,y-r-10,'入射光',blue,sz)}
          ${label(side,y+r+20,small?'散射光':'布里渊散射光',amber,sz)}
          ${label(w-side,y-r-10,'应变固定',white,sz)}
        </g>
        <g data-part="0">
          <g id="sensor-heater">${bar(-1)}${bar(1)}</g>
          ${label(w-side,y+r+20,'加热棒',white,sz)}
          ${line(`M${cx+half-8} ${y+r+1}h${side*.32}l7 7`,'#bddeff',1.1)}
        </g>
        ${box(first-11,rail-6,span+22,12,6,paint('steel'))}
        ${box(first-9,rail-4,span+18,8,4,paint('black'))}
        ${line(`M${first} ${rail}H${first+span}`,'#6a869f',3)}
        ${line('',amber,4,'id="sensor-heat-level"')}
        ${times(13,i=>line(`M${tick(i)} ${rail+9}v${i%3===0?7:4}`,'#cde5f9',i%3===0?1.4:.8))}
        ${times(5,i=>label(tick(i*3),h-11,(20+i*15)+(i===4?' °C':''),white,sz))}
        ${box(first-10,rail-16,span+20,35,4,'transparent','class="rail-target"')}
        ${grip('左右拖动调节温控夹温度','x',20,box(-11,-15,22,30,4,paint('vertical')))}
      `);
      attr('grip',{'aria-valuemax':80});
      return {drag:{axis:'x',first,span},draw({strength:v}){
        const fraction=(v-20)/60, x=first+span*fraction;
        const color=[152,202,237].map((b,i)=>Math.round(b+([255,119,52][i]-b)*fraction));
        attr('sensor-heater',{color:`rgb(${color.join(',')})`});
        attr('sensor-hot-zone',{opacity:fraction});
        attr('sensor-heat-level',{d:v===20?'':`M${first} ${rail}H${x}`});
        text('sensor-temp',`温控夹 · ${v} °C`);
        move(x,rail,v,`局部温度 ${v} °C`);
      }};
    }
    return {pressure,shape,fog,current,brillouin}[mode]();
  }
  window.OpticsSensors = Object.freeze({mount});
})();
