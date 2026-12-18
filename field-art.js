'use strict';
// 现场剖面用同一个横坐标投影设备、事件点和光纤。由外部实验时钟提供时间。
window.FieldArt = (() => {
  let serial = 0;
  const seq = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const number = n => +n.toFixed(2);
  const rand = i => {const v=Math.sin(113.71*i+1.5)*401.8;return v-Math.floor(v);};
  const move = (x,y,scale=1) => `translate(${number(x)} ${number(y)}) scale(${number(scale)})`;
  const g = (x,y,body,scale=1) => `<g transform="${move(x,y,scale)}">${body}</g>`;
  const box = (x,y,w,h,color,r=0,a='') => `<rect x="${number(x)}" y="${number(y)}" width="${number(w)}" height="${number(h)}" fill="${color}" rx="${r}" ${a}/>`;
  const dot = (x,y,r,c,a='') => `<circle cx="${number(x)}" cy="${number(y)}" r="${r}" fill="${c}" ${a}/>`;
  const oval = (x,y,rx,ry,c,a='') => `<ellipse cx="${number(x)}" cy="${number(y)}" rx="${rx}" ry="${ry}" fill="${c}" ${a}/>`;
  const fill = (d,c,a='') => `<path d="${d}" fill="${c}" ${a}/>`;
  const line = (d,c,width=1,a='') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" ${a}/>`;
  const txt = (x,y,str,c,size,a='') => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" stroke="#0a2341" stroke-width="3" paint-order="stroke" ${a}>${str}</text>`;
  const path = (n,point) => seq(n+1,i=>(i?'L':'M')+point(i/n).map(number).join(' '));
  const attr = (el,k,v) => { if(el && el.getAttribute(k)!==String(v))el.setAttribute(k,v); };
  const gold='#ffbd54', cold='#91edff', ice='#f3fbff', dark='#0a1729';
  const paint = name=>'url(#fa-'+name+')';
  const steel=paint('steel'),carbon=paint('carbon'),metal=paint('metal'),amber=paint('amber'),glass=paint('glass');
  const glow = (x,y,r,warm=true) => dot(x,y,r,paint(warm?'lamp':'cool')) + dot(x,y,1.2,warm?'#fff3b9':'#d3fbff');
  const pitch = (width,distance,fn) => seq(Math.ceil(width/distance)+1,i=>fn(i*distance,i));

  function materials(){
    const gradient = (id,stops,side=false) => `<linearGradient id="fa-${id}" x2="${+side}" y2="${+!side}">` +
      stops.map(([p,c])=>`<stop offset="${p}%" stop-color="${c}"/>`).join('')+'</linearGradient>';
    const aura = (id,c,b) => `<radialGradient id="fa-${id}"><stop stop-color="${c}"/><stop offset=".26" stop-color="${b}" stop-opacity=".56"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`;
    return `<defs>
      ${gradient('sky',[[0,'#071932'],[42,'#164371'],[81,'#5484ae'],[100,'#94b9cd']])}
      ${gradient('shore',[[0,'#40728a'],[30,'#194567'],[100,'#061526']])}
      ${gradient('earth',[[0,'#684840'],[7,'#503f3c'],[56,'#292d3d'],[100,'#101c2d']])}
      ${gradient('earthDark',[[0,'#3f4654'],[36,'#263748'],[100,'#0e1b2e']])}
      ${gradient('steel',[[0,'#465d78'],[7,'#b7d5ec'],[14,'#faffff'],[23,'#93aec8'],[39,'#647995'],[55,'#96aabe'],[72,'#516985'],[88,'#223956'],[97,'#63849c'],[100,'#1d3049']])}
      ${gradient('metal',[[0,'#253753'],[14,'#a9c4d5'],[23,'#ebf4ff'],[38,'#809eb5'],[72,'#486584'],[96,'#203951'],[100,'#162e48']],true)}
      ${gradient('carbon',[[0,'#42546a'],[8,'#91a7bf'],[12,'#243a50'],[34,'#0e2233'],[76,'#172841'],[92,'#091524'],[100,'#3a5876']])}
      ${gradient('amber',[[0,'#ffe595'],[9,'#ffbf38'],[47,'#ff961e'],[82,'#e56b13'],[95,'#ae460d'],[100,'#742b06']])}
      ${gradient('cargo',[[0,'#bceaf9'],[9,'#7cb2d0'],[55,'#4385ad'],[95,'#316284'],[100,'#1b4560']])}
      ${gradient('glass',[[0,'#add9f4'],[12,'#4d9abf'],[53,'#265975'],[72,'#163b54'],[100,'#0b2438']])}
      ${gradient('porcelain',[[0,'#58738a'],[7,'#b8d5ec'],[19,'#fff'],[55,'#d4e2f3'],[84,'#83a2bf'],[100,'#364e6c']])}
      ${gradient('copper',[[0,'#803518'],[22,'#efa858'],[33,'#ffdda0'],[58,'#c7783e'],[84,'#87472f'],[100,'#451d18']])}
      ${gradient('control',[[0,'#3894ff'],[51,'#1267f7'],[100,'#1548ac']])}
      ${aura('lamp','#fff9c0','#ffad43')+aura('hot','#fff6bd','#ff6b21')+aura('cool','#d6ffff','#43e7ff')}
      <pattern id="fa-mesh" width="11" height="16" patternUnits="userSpaceOnUse">
        ${line('M0 0L11 16M11 0L0 16','#203349',2.2)+line('M0 0L11 16M11 0L0 16','#a5bece',.9)}
      </pattern>
      <pattern id="fa-earth-grains" width="79" height="40" patternUnits="userSpaceOnUse">
        ${seq(29,i=>oval(79*rand(i),40*rand(i+23),number(.4+rand(i+8)*2),number(.4+rand(i+65)*.8),i%3?'#0a122954':'#fae3c42b'))}
      </pattern>
    </defs>`;
  }

  // 前、中、远景分别按屏幕宽度布置，保留同一尺度的地表和设备轮廓。
  function landscape(w,y,mode){
    const urban=['bridge','fence','cable'].includes(mode);
    let layers=box(0,0,w,y+8,paint('sky'))+
      seq(Math.ceil(w/16),i=>dot(w*rand(i+383),rand(i+60)*y*.5,number(rand(i)*.72+.14),'#c6f6ff','opacity=".56"'));
    layers+=seq(3,i=>{
      const d=path(Math.ceil(w/12),t=>[w*t,y*(.56+i*.128)+11*Math.cos(t*w*.017+i*1.32)+7*Math.sin(t*w*.047+i*3)+rand(t*183)*5]);
      return fill(d+`L${w} ${y}H0Z`,['#365f84','#254a6e','#183752'][i]);
    });
    if(urban) {
      layers+=seq(2,j=>pitch(w,21,(x,i)=>{
        const h=(.11+rand(i+j*125)*.38)*y, b=15+rand(89+i)*12;
        return g(x,y-h,box(0,0,b,h,j?'#152e48':'#244762')+
          (i%4?'':box(4,-4,b*.4,4,'#1c3b5a')+line('M7 0V-13','#90b6d0',.8)+dot(7,-13,1,'#ff9b62'))+
          seq(Math.floor(h/7),k=>seq(3,l=>rand(i*111+k*37+l*17)>.58?
            box(2+b*l/3,4+k*7,3,1.7,k%3?'#edc77d':'#9fdbfa',.3,'opacity=".69"'):'')));
      }));
    } else {
      layers+=pitch(w,11,(x,i)=>g(x,y,fill('M-1 0v-4h-9l6-9h-4l5-7h-3l6-12 6 12H3l5 7H4l6 9H1v4Z',i%3?'#122f47':'#18394c'),.23+.87*rand(513+i)));
    }
    return layers;
  }
  function towers(w,y,tall){
    const span=Math.max(153,Math.min(272,w*.57)), scale=tall?1.16:.89;
    let cables='';
    for(let i=0;i<2;i++)cables+=pitch(w+span,span,x=>line(
      `M${x-span*.54} ${y-scale*(70-i*15)}q${span/2} ${32+i*3} ${span} 0`,'#1c314f',1.1));
    return cables+pitch(w,span,x=>g(x+span*.46,y,
      line('M-15 0L-2-77H2L15 0M-9-37l13-18h-27l18-7M9-37l-13-18h27l-18-7M-20-70H20L0-77Z','#10273e',2)+
      line('M-15 0L10-21 -7-39 6-50 -4-65 3-77M15 0L-10-21 7-39 -6-50 4-65 -3-77M-12-14H12M-9-28H9','#29465c',1.3)+
      dot(0,-77,1.7,'#ff8663'),scale));
  }
  function soil(w,h,y,brown=false){
    const strata=path(Math.ceil(w/22),t=>[t*w,y+3+Math.sin(t*w*.04)*2+rand(63*t)*3]);
    return box(0,y,w,h-y,paint(brown?'earth':'earthDark')) +
      line(strata,brown?'#967060':'#546775',5)+
      line(strata,brown?'#bb8c68':'#768b95',1)+
      seq(3,i=>line(path(Math.ceil(w/19),t=>[t*w,y+(h-y)*(.22+i*.28)+Math.cos(t*w*.021+i)*3+rand(9*t)*3]),'#99abb6',1.6,'opacity=".14"'))+
      box(0,y,w,h-y,paint('earth-grains'));
  }
  function river(w,h,y) {
    return box(0,y,w,h-y,paint('shore')) +
      pitch(w,6,(x,i)=>line(`M${number(x)} ${number(y+rand(246+i)*(h-y))}h${number(6+rand(i)*22)}`,
        i%3?'#7aaecd':'#18314f',i%2?1.2:1.9,'opacity=".32"')) +
      pitch(w,117,(x,i)=>g(x+44,y,seq(12,j=>line(`M${number(rand(i+j+371)*7)} ${number(j*(h-y)/13)}h${number(3+6*rand(j+8))}`,
        i%2?gold:'#9adaff',1.2,`opacity="${number(.54-j*.037)}"`))));
  }
  function fiber(w,y) {
    const d=`M0 ${y}H${w}`;
    return line(d,'#031826',7)+line(d,'#24aedd',4.8)+line(d,'#85f8ff',2.3)+
      line(d,'#ffffff',1.9,'data-fiber-flow stroke-dasharray="13 67"');
  }
  const screw = (x,y) => dot(x,y,1.9,dark)+dot(x,y,1.25,'#ccdfec')+line(`M${x-1} ${y}l2-1`,'#374f60',.8);
  const wheel = (x,y,r) => g(x,y,dot(0,0,10,dark,'stroke="#607388" stroke-width="1"')+
    dot(0,0,6,steel)+dot(0,0,4,'#34475b')+dot(0,0,2,'#bccedd')+
    seq(5,i=>dot(Math.cos(i*1.257)*4.8,Math.sin(i*1.257)*4.8,.72,'#1b2e40')),r/10);
  const driverGlass = d => fill(d,glass,'stroke="#0a213a" stroke-width="1.6"');

  function excavator(){
    const treads = box(-170,-22,84,21,dark,10,'stroke="#445264" stroke-width="2"')+
      box(-166,-18,76,14,'#37485b',7)+seq(6,i=>wheel(-158+i*12,-11,6))+
      line('M-161-21H-95a10 10 0 0 1 0 20H-161a10 10 0 0 1 0-20Z','#748497',2,'stroke-dasharray="3 2"')+
      box(-149,-27,49,6,'#273543',2);
    const cab = fill('M-174-25V-43Q-174-48-168-48H-142L-136-65H-112L-101-51V-30L-110-25Z',amber,'stroke="#512e11"')+
      driverGlass('M-133-61H-114L-105-48V-39H-138Z') +
      fill('M-133-59H-126L-136-41H-137Z','#a7ddf95e')+
      line('M-119-62V-39M-139-39V-31H-106',dark,1.6)+
      box(-139,-67,28,3,'#303949',1)+box(-155,-53,6,7,dark,1)+
      seq(4,i=>box(-166+i*5,-42,2,9,'#5f3813',.8))+
      box(-171,-31,64,5,'#182734',1)+box(-168,-30,10,2,'#ff563c')+
      box(-123,-71,5,4,gold,1)+glow(-121,-70,8);
    const boom=fill('M-105-32L-84-70Q-82-75-74-77L-35-89L-33-81L-69-66L-95-30Z',amber,'stroke="#603d1a"')+
      line('M-102-32L-80-72L-35-87','#ffe197',1.7)+
      line('M-111-27L-74-67M-73-77L-29-89','#314355',5)+
      line('M-111-27L-74-67M-73-77L-29-89','#acc1d0',2)+
      line('M-111-27L-92-48M-73-77L-50-83',gold,5)+
      line('M-78-78Q-81-83-71-85L-39-94L-20-78','#1d2d43',1.5)+
      fill('M-38-90L-31-92L-24-83L-2-24L-9-20L-33-73Z',amber,'stroke="#69390a"')+
      line('M-26-81L4-25',dark,4)+line('M-26-81L4-25','#c6d7dc',2.2)+line('M-26-81L-12-55',gold,4.8)+
      fill('M-13-22L-5-29L5-24Q16-15 10-4L-1 2L-19-1L-9-5Z',carbon,'stroke="#adb7bf" stroke-width="1.1"')+
      line('M-13-21L3-21L9-13L5-6L-3-3','#ffbc46',2)+
      [-110,-78,-34,-6].map((x,i)=>g(x,[-31,-72,-85,-23][i],dot(0,0,4,'#70410c')+screw(0,0))).join('');
    return treads+cab+`<g data-part-motion>${boom}</g>`+glow(-106,-51,7);
  }
  function pipeline(w,h){
    const y=Math.round(h*.54), track=Math.round(h*.73);
    const scale=Math.min((y-32)/94,w/341,1.14);
    const radius=Math.min(17,(h-y)*.19);
    const pipe=g(0,track,box(-1,-radius,w+2,2*radius,steel)+
      box(0,-radius+2,w,3,'#ddedff71')+line(`M0 ${radius-4}H${w}`,'#122947',1.7)+
      pitch(w,Math.min(224,w*.56),(x)=>g(x+42,0,
        [-8,3].map(o=>box(o,-radius-5,6,2*radius+10,steel,1,'stroke="#243b58"')).join('')+
        line(`M-11 ${radius+3}h23M-11 ${3-radius}h23`,'#b6cad5',2.8)+screw(-5,-radius+2)+screw(6,-radius+2))))+
      pitch(w,79,x=>box(x+18,track-radius,4,2*radius,carbon,1));
    return {track,y,name:'挖掘机',caption:'沿管光缆',
      bg:landscape(w,y,'pipeline')+towers(w,y,false)+soil(w,h,y,true)+pipe+fiber(w,track),
      device:g(0,0,oval(-128,0,55,3,'#07122988')+excavator(),scale),
      animate(node,phase,power){
        attr(node.motion,'transform',`rotate(${number(-1.9*power*(1+Math.sin(phase))) } -105 -32)`);
      },
      // 铲斗在事件坐标上。设备接近左边界时，车身位于铲斗右侧。
      mirror:x=>x<Math.min(w/2,184*scale),extent:[-178*scale,-95*scale,195*scale,99*scale]};
  }

  function truck() {
    return box(-73,-20,142,10,carbon,1)+box(-73,-55,98,37,paint('cargo'),2,'stroke="#acd4e8"')+
      seq(21,i=>line(`M${-69+4.47*i}-52v30`,'#2c5374',1.45)+line(`M${-68+4.47*i}-52v30`,'#94c1d8',1))+
      box(-74,-18,100,3,steel)+
      fill('M29-16V-53Q29-58 37-57L47-52L59-47L71-25V-10H62L58-19H46L41-10H29Z',amber,'stroke="#512b13"')+
      driverGlass('M39-44H56L63-30H39Z')+line('M54-43V-30M33-47V-21H61',dark,1.5)+
      box(39,-27,6,2,dark,1)+box(68,-22,5,11,steel,1)+box(-21,-16,35,9,steel,2)+
      glow(69,-18,10)+glow(-73,-16,6)+[-59,-40,20,53].map(x=>wheel(x,-9,9)).join('');
  }
  function bridge(w,h,margin){
    const y=Math.round(h*.49), track=y+Math.round(h*.125);
    const scale=Math.min((y-28)/59,margin/78,1.36), span=Math.min(210,w*.22);
    const deck=box(0,y,w,track-y+4,'#071627') + box(0,y,w,4,steel) +
      box(0,y+6,w,track-y-9,'#35516b')+
      pitch(w,28,x=>line(`M${x} ${track-4}l14 ${11+y-track} 14 ${track-y-11}`,'#7391ac',1.6))+
      line(`M0 ${track-4}H${w}`,'#afc3d2',2);
    const towers=[.2,.8].map(side=>g(w*side,y,
      box(-11,0,22,h-y,metal,2)+box(-18,track-y+5,36,9,steel,2)+
      seq(7,i=>[-1,1].map(dir=>line(`M0 ${14-y+i*7}L${dir*span*(1-i*.125)} 0`,'#dcecf9',1.15,'opacity=".81"')).join(''))+
      fill(`M-7 0L-4 ${10-y}H4L7 0Z`,metal,'stroke="#d1e6f6" stroke-width=".7"')+glow(0,10-y,8))).join('');
    return {y,track,name:'卡车',caption:'桥梁底部光缆',extent:[-76*scale,-60*scale,150*scale,61*scale],
      bg:landscape(w,y+28,'bridge')+river(w,h,y+28)+towers+
        pitch(w,98,x=>g(x+34,y,line('M0 0v-25l-5-4h-7','#95abbd',1.9)+glow(-11,-29,10)))+
        deck+fiber(w,track),
      device:g(0,0,truck(),scale),
      front:pitch(w,25,x=>line(`M${x} ${y+2}v-8h25`,'#95bbd0',1.25))};
  }

  function train(){
    // 双端车头，列车接近画面边界时仍能辨别前后流线。
    const car=fill('M2-3V-38Q2-41 7-41H105Q124-41 141-28L179-14Q186-11 183-6L163-2H30Z',paint('porcelain'),'stroke="#7799ac"')+
      box(4,-32,117,15,dark,2)+
      seq(9,i=>box(9+i*12,-30,8.5,9,glass,1.8)+box(10+i*12,-29,5,.9,'#cfedff',.3))+
      fill('M118-37Q131-36 144-26L150-24H132Z','#0a284c')+line('M130-33L138-26H146','#5792b6',1.7)+
      box(112,-34,9,26,'#9db7cc',1,'stroke="#354760"')+box(114,-30,5,11,'#152e4c',1)+
      fill('M2-15H104Q137-16 162-13L183-10Q151-9 116-10H2Z','#155dbc')+
      line('M2-8H115Q141-8 165-10','#dd6530',1.4)+line('M29-40H96','#98acb7',2.5)+
      [14,25,105,116].map(x=>wheel(x,-3,3.4)).join('')+
      glow(169,-12,10);
    return box(-6,-37,12,34,dark,1)+car+`<g transform="scale(-1 1)">${car}</g>`+
      line('M-49-42l-18-12 22-12h-8m-3 0h17','#95aabe',2)+box(-65,-44,22,4,carbon,1);
  }
  function rail(w,h) {
    const y=Math.round(h*.56),track=y+Math.round(h*.123), scale=Math.min((y-30)/68,w*.002,1.39);
    const cy=y-66*scale;
    return {y,track,name:'列车',caption:'轨旁光缆',extent:[-185*scale,-67*scale,370*scale,68*scale],
      bg:landscape(w,y,'rail')+soil(w,h,y)+
        pitch(w,Math.min(208,w*.63),x=>g(x+24,cy,
          box(-4,-16,8,y-cy+16,metal)+line('M-1-10H38L0 12M30-10V0','#809ab5',2)+line('M12-11h9','#d8e4ee',3)))+
        line(`M0 ${cy}H${w}`,'#b2c9d7',1.35)+line(`M0 ${cy-11}H${w}`,'#3e546d',1.4)+
        pitch(w,48,x=>line(`M${x} ${cy-11}v11`,'#8093a6',.9))+
        pitch(w,21,x=>box(x,y+8,15,9,'#83858b',1)+screw(x+7,y+12))+
        box(0,y,w,9,steel)+box(0,track-6,w,12,carbon)+fiber(w,track),device:g(0,0,train(),scale)};
  }

  function cable(w,h) {
    const y=Math.round(h*.54),track=y-9;
    const duct=box(0,y-24,w,61,carbon,0)+box(0,y+2,w,29,paint('amber'))+box(0,y+5,w,22,paint('copper'))+
      pitch(w,11,x=>line(`M${x-14} ${y+25}l17-19`,'#713720',1.35)+line(`M${x-12} ${y+25}l17-19`,'#ffd69a',1.05))+
      box(0,y-23,w,9,steel)+pitch(w,88,x=>box(x+4,y-24,6,61,steel,1))+
      box(0,y+30,w,8,carbon)+fiber(w,track);
    const clamp=`<g data-heat>
        ${oval(0,3,90,60,paint('hot'))+oval(0,10,58,27,paint('hot'))}
      </g>`+
      [-1,1].map(s=>g(43*s,4,box(-7,-40,14,80,metal,3)+box(-4,-38,8,76,carbon,2)+screw(0,-32)+screw(0,32))).join('')+
      [-30,35].map(y=>g(0,y,box(-52,-5,104,10,steel,3)+box(-35,-3,70,6,'currentColor',2))).join('')+
      box(-31,-58,62,27,steel,4)+box(-28,-55,56,21,dark,3)+
      txt(0,-40,'','#ffda93',14,'data-temperature text-anchor="middle" font-weight="700"');
    return {y,track,name:'温控夹',caption:'测温光缆',extent:[-54,-59,108,104],
      bg:landscape(w,y,'cable')+towers(w,y-11,true)+soil(w,h,y)+
        pitch(w,132,x=>g(x+18,y-22,box(-21,-34,42,35,'#2c4863',2)+seq(7,i=>box(-17+5*i,-31,2,28,'#638298'))+
          seq(3,i=>box(-17+13*i,-49,5,17,metal,1)+seq(4,k=>box(-19+i*13,-48+3*k,9,1.5,'#8aa9bc',.7)))))+
        duct,device:clamp,animate(node,phase,power,strength){
          const c=Math.round(225-130*power);
          attr(node.heat,'opacity',number(power));
          attr(node.body,'color',`rgb(255,${c},${Math.round(162-131*power)})`);
          const t=Math.round(strength)+' °C';
          if(node.temperature.textContent!==t)node.temperature.textContent=t;
        }};
  }

  function fence(w,h,margin){
    const foot=Math.round(h*.76),top=Math.round(h*.34),track=foot-17,y=track-27;
    // 锤面中心落在事件点，最右侧也完整保留握柄，无需在拖动中切换方向。
    const scale=Math.min(1.23,margin/71,h/192);
    const hit=`<g data-part-motion>
      ${line('M0 0L72-36','#07182a',14)+line('M0 0L72-36','#f4a03a',10)+line('M40-20L73-37','#152536',12)+line('M43-21L72-36','#536980',6,'stroke-dasharray="1.5 4"')}
      <g transform="rotate(-26)">
        ${box(-14,-26,28,44,steel,4)+box(-17,7,34,15,carbon,3)+box(-16,-26,32,12,carbon,3)+box(-14,-8,28,11,amber,1)+screw(0,-2)}
      </g>
    </g>`;
    const span=Math.min(131,w*.28);
    return {y,track,name:'撞击点',caption:'围栏光缆',extent:[-42*scale,-66*scale,111*scale,76*scale],
      bg:landscape(w,foot,'fence')+soil(w,h,foot)+
        pitch(w,185,x=>g(x+42,top,line(`M0 ${foot-top}V-25h13`,'#45637a',3)+
          fill(`M6-24H17L50 ${foot-top}H-25Z`,'#f2d3961c')+glow(11,-23,18)))+
        box(0,top,w,foot-top,paint('mesh'))+box(0,top-4,w,7,steel)+box(0,foot-6,w,7,steel)+
        [7,14].map(d=>line(`M0 ${top-d}H${w}`,'#94aec1',1.1)).join('')+
        pitch(w,span,x=>g(x+21,top,
          line('M0 0l-9-19','#7591ac',4)+box(-5,-5,10,foot-top+13,metal,1)+box(-7,-7,14,5,steel,1)+
          box(-13,foot-top-2,26,13,steel,2)+screw(0,3)+screw(0,foot-top-10)))+
        box(0,track-5,w,10,carbon)+fiber(w,track),
      device:g(-9.6*scale,-19.8*scale,hit,scale),
      animate(node,phase,power){attr(node.motion,'transform',`rotate(${number(10*power*(1+Math.sin(phase)))} 72 -36)`);}};
  }

  function mount(svg,mode,w,h,left,right) {
    const margin=Math.min(left,w-right)+(right-left)*.1;
    const scene={pipeline,bridge,cable,rail,fence}[mode](w,h,margin);
    const {track,y,name,caption,bg,device,front='',extent}=scene;
    const mobile=w<590, fs=mobile?12:14, r=mobile?16:18, handleY=h-r-6;
    const scope='field'+(++serial)+'-';
    const handle = `<g data-handle transform="translate(0 ${handleY})">
      ${dot(0,0,r+3,'#07153085')}
      ${dot(0,0,r,paint('control'),'class="field-control" stroke="#c4ebff" stroke-width="1.6"')}
      ${line('M-10 0H10M-5-5L-10 0L-5 5M5-5L10 0L5 5',ice,2.1,'pointer-events="none"')}
      ${box(-22,-22,44,44,'transparent',12)}
    </g>`;
    const sceneMarkup=`${materials()}
      <g font-family="Segoe UI,Microsoft YaHei,PingFang SC,sans-serif" stroke-linejoin="round" stroke-linecap="round">
        <g pointer-events="none">${bg}</g>
        <g id="field-grip" role="slider" tabindex="0" aria-label="移动${name}位置" aria-valuemin="100" aria-valuemax="900" style="cursor:ew-resize;touch-action:pan-y pinch-zoom">
          <g data-body>${device}${box(...extent,'transparent',5)}</g>
          <g pointer-events="none">
            ${line(`M0 ${y}V${handleY}`,'#ffde9a',1.6,'stroke-dasharray="3 4"')}
            <g data-activity>
              ${oval(0,track,46,18,paint('hot'))}
              ${seq(3,i=>oval(0,y,1,1,'none','stroke="#ffce68" stroke-width="1.6" data-ring'))}
            </g>
            ${dot(0,track,5,'#062a46','stroke="#dbffff" stroke-width="1"')}
            ${dot(0,track,3,cold,'data-spot')}
          </g>
          ${txt(0,22,'',ice,fs,'data-position text-anchor="middle" font-weight="650"')}
          ${handle}
        </g>
        ${front?`<g pointer-events="none">${front}</g>`:''}
        <g data-caption pointer-events="none">
          ${line(`M0 ${track+4}v${h-track-22}l6 5h7`,cold,1.2)}
          ${txt(18,h-9,caption,cold,fs,'font-weight="550"')}
        </g>
      </g>`;
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    svg.innerHTML=sceneMarkup.replaceAll('fa-',scope);
    const find=selector=>svg.querySelector(selector);
    const parts={};
    for (const id of ['body','heat','temperature','caption','position','activity','spot']) parts[id]=find('[data-'+id+']');
    parts.motion=find('[data-part-motion]');
    const rings=[...svg.querySelectorAll('[data-ring]')],grip=find('#field-grip'),flow=find('[data-fiber-flow]');
    let t;
    return function draw({position,strength,time=0,paused=false}){
      if(!paused || t===undefined)t=time;
      const x=left+(right-left)*position/1000, flip=scene.mirror?.(x);
      const power=mode==='cable'?(strength-20)/80:strength/100;
      attr(grip,'transform',`translate(${x} 0)`);
      const meters=Math.round(position);
      attr(grip,'aria-valuenow',meters);
      attr(grip,'aria-valuetext',meters+' 米');
      attr(parts.body,'transform',`translate(0 ${y}) scale(${flip?-1:1} 1)`);
      attr(parts.caption,'transform',move(x>w*.5?13:w-caption.length*fs-30,0));
      const title=name+' · '+meters+' m';
      if(parts.position.textContent!==title)parts.position.textContent=title;
      const phase=t*5.6;
      attr(parts.activity,'opacity',number(.88*power));
      attr(parts.spot,'fill',power?'#fff6bc':cold);
      attr(flow,'stroke-dashoffset',number(-t*65%80));
      rings.forEach((el,i)=>{
        const p=((t*.74+i/3)%1+1)%1;
        attr(el,'rx',number((10+p*46)*(.68+power*.32)));
        attr(el,'ry',number((6+p*(track-y+9))));
        attr(el,'opacity',mode==='cable'?0:number(1-p*.95));
      });
      scene.animate?.(parts,phase,power,strength);
    };
  }
  return Object.freeze({mount});
})();
