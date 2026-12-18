'use strict';
(function initInstrumentArt() {
  const cyan='#7eebff',orange='#ffbf6a',purple='#dab2ff',green='#81edca',white='#ecf7ff';
  const colors=[cyan,cyan,orange,green];
  const specs={
    das:['窄线宽激光','振动光纤','平衡探测','相位解调'],
    dts:['脉冲激光','局部温度','双路探测','比值测温'],
    fbg:['宽带光源','光纤光栅','色散光谱仪','谱峰跟踪'],
    otdr:['脉冲激光','反射事件','光电接收','计时定位']
  };
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const path=(d,color,width=1,more='')=>`<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" ${more}/>`;
  const rect=(x,y,w,h,r,fill,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const dot=(x,y,r,fill,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const at=(x,y,body,transform='')=>`<g transform="translate(${x} ${y}) ${transform}">${body}</g>`;
  const label=(x,y,copy,size,fill=white,more='')=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="600" text-anchor="middle" ${more}>${copy}</text>`;
  let serial=0;

  function mount(svg,mode,w,h) {
    const [sourceName,fiberName,receiverName,readoutName]=specs[mode];
    const short=w<640, das=mode==='das', dts=mode==='dts', fbg=mode==='fbg', otdr=mode==='otdr';
    const x=short?4:12, y=short?88:12;
    const W=short?w-8:Math.round(w*.735)-x, H=h-y-(short?6:12), narrow=W<430;
    const px=t=>x+W*t, py=t=>y+H*t;
    const fs=narrow?12:W<600?13.5:15;
    const top=py(.29),bot=py(.684),left=px(.185),right=px(.78),sensorX=w*.866;
    const captionTop=py(.132),captionBottom=py(.891);
    const prefix='ia'+(++serial)+'-';
    const paint=id=>`url(#${prefix+id})`;
    const grad=(id,stops,horizontal=false)=>`<linearGradient id="${prefix+id}" x2="${+horizontal}" y2="${+!horizontal}">`+
      stops.map(([p,c,a=1])=>`<stop offset="${p}%" stop-color="${c}" stop-opacity="${a}"/>`).join('')+'</linearGradient>';
    const steel=[[0,'#334962'],[4,'#d6f0ff'],[10,'#f5faff'],[16,'#a4bace'],[33,'#48647e'],[54,'#c0dcee'],[69,'#819ab4'],[89,'#283c52'],[97,'#7089a0'],[100,'#203650']];
    const defs=`<defs>
      ${grad('steel',steel)}${grad('shaft',steel,true)}
      ${grad('case',[[0,'#d7efff'],[2,'#51687e'],[19,'#98abbc'],[65,'#64778b'],[96,'#314a64'],[100,'#b7c9da']])}
      ${grad('pcb',[[0,'#142f48'],[46,'#173956'],[90,'#0b263d'],[100,'#102337']])}
      ${grad('board',[[0,'#296074'],[5,'#104659'],[75,'#0e3441'],[99,'#082432']])}
      ${grad('chip',[[0,'#50687e'],[6,'#273d53'],[85,'#0c1d31'],[100,'#3e5364']])}
      ${grad('plate',[[0,'#d3e1eb'],[15,'#94acc0'],[51,'#798fa6'],[92,'#b2c7d8'],[100,'#415972']])}
      ${grad('brass',[[0,'#fff2be'],[26,'#bb894b'],[44,'#ffe19a'],[59,'#e1ac63'],[91,'#815221'],[100,'#d1a969']])}
      ${grad('glass',[[0,'#aeeaff',.9],[7,'#368aba',.8],[18,'#ccefff',.58],[29,'#388dd7',.35],[54,'#0066bd',.14],[74,'#568cdc',.25],[92,'#93cff7',.68],[100,'#3984bb',.8]])}
      ${grad('prism',[[0,'#7c9bff'],[20,'#5adfff'],[48,'#9cf6b4'],[64,'#ffe188'],[90,'#fc8370'],[100,'#db668e']])}
      <radialGradient id="${prefix}shine"><stop stop-color="white"/><stop offset=".22" stop-color="#7febff" stop-opacity=".65"/><stop offset="1" stop-color="#3997ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${prefix}hot"><stop stop-color="#ffc26d" stop-opacity=".87"/><stop offset="1" stop-color="#ff5527" stop-opacity="0"/></radialGradient>
      <style>
        .${prefix}part {cursor:pointer;outline:none}
        .${prefix}part:focus-visible .${prefix}hit {stroke:#fff;stroke-width:2;stroke-dasharray:4 3}
        .${prefix}part:hover .${prefix}hit {stroke:#bceeff;stroke-width:1.3}
      </style>
    </defs>`;
    const screw=(x,y,r=4)=>dot(x,y,r+1.7,'#0b1c2d','opacity=".9"')+dot(x,y,r,paint('steel'),'stroke="#d2e6ee" stroke-width=".5"')+
      path(`M${x-r*.68} ${y+r*.38}l${r*1.36} ${-r*.76}`,'#20334a',1.55);
    const cap=(x,y,r=4)=>rect(x-r,y-r*.55,r*2,r*1.1,.6,paint('plate'))+
      rect(x-r*.5,y-r*.55,r,r*1.1,0,'#ae8852');
    const badge=(x,y,text,width)=>rect(x-width/2,y-12,width,17,4,'#0b2136')+label(x,y,text,11.2);
    const beam=(n,d,c,thick=1.9)=>`<g data-wire="${n}">`+
      path(d,'#011526',thick+5)+path(d,c,thick+3,'opacity=".24"')+
      path(d,c,thick)+path(d,'white',thick+.8,'stroke-dasharray="9 48" data-wave="1"')+'</g>';
    const stage=(n,title,body,X,Y,width,height)=>`<g class="${prefix}part" data-stage="${n}" role="button" tabindex="0" aria-label="${title}" aria-pressed="false">
      ${rect(X,Y,width,height,9,colors[n],'opacity="0" data-lit="1"')}
      ${body}
      ${rect(X,Y,width,height,9,'transparent',`class="${prefix}hit" pointer-events="all"`)}
      ${path(`M${X} ${Y+13}v-6q0-7 7-7h9M${X+width-16} ${Y}h9q7 0 7 7v6M${X} ${Y+height-13}v6q0 7 7 7h9M${X+width-16} ${Y+height}h9q7 0 7-7v-6`,colors[n],2.2,'pointer-events="none" data-corners="1" opacity="0"')}
    </g>`;
    // 机箱内的印制线主要用来表现印刷电路板层次，粗亮线分别标识光路和电信号。
    function chassis() {
      const rim=narrow?7:11;
      const pre=rect(x,y+3,W,H,14,'#031124')+
        rect(x,y,W,H,14,paint('case'),'stroke="#bed5e9" stroke-width=".85"')+
        rect(x+3,y+3,W-6,H-6,12,paint('chip'),'stroke="#31485e" stroke-width="1.5"')+
        rect(x+rim,y+rim,W-rim*2,H-rim*2,8,paint('pcb'),'stroke="#718da2" stroke-width=".8"');
      const slots=seq(Math.floor(W/56),i=>rect(px(.32)+i*10,y+4,6,3,1,'#061729'));
      const screws=[x+rim+4,x+W-rim-4].map(u=>[y+rim+5,y+H-rim-5].map(v=>screw(u,v,narrow?3.7:5)).join('')).join('');
      const traces=seq(7,i=>{
        const s=px(.225)+3*i,sep=py(.428)+i*3.2;
        return path(`M${s} ${top}V${sep-14}l14 14H${px(.522)+i*3}l13 13V${bot}`,i%3===0?'#578597':'#3c6b85',.8)+
          dot(s+14,sep,1.4,'#102131','stroke="#7795a0" stroke-width=".7"')+
          path(`M${px(.94)-i*3} ${py(.27)}V${py(.82)-i*3}l-12 12h${-W*.08}`,'#456b79',.8);
      });
      const parts=seq(narrow?3:7,i=>cap(px(.099)+i*8,py(.472),3.1))+
        (short?'':seq(W<610?2:4,i=>cap(px(.9)-i*10,py(.139),3.4)))+
        seq(narrow?3:6,i=>dot(px(.455)+i*6,py(.062),1.4,'#132e42','stroke="#7192a5" stroke-width=".65"'));
      return pre+slots+`<g opacity=".53">${traces}</g>`+parts+screws;
    }

    const laserW=W*.219, laserH=Math.min(H*.18,56);
    function emitter() {
      const a=laserW/2,b=laserH/2;
      const cartridge=at(left,top,
        seq(narrow?7:12,i=>{
          const u=-a+6+i*(2*a-12)/(narrow?6:11);
          return rect(u-1.4,-b-6,2.8,2*b+12,.6,paint('brass'));
        })+
        rect(-a-2,-b+2,2*a+4,2*b+1,4,'#021225')+
        rect(-a,-b,2*a,2*b,4,paint('plate'),'stroke="#d7e8fc" stroke-width=".85"')+
        rect(-a+4,-b+4,2*a-8,2*b-8,2,paint('chip'))+
        seq(narrow?5:10,i=>rect(-a+7+i*(a-.5)/(narrow?5:10),-b+5,2.4,2*b-10,.7,paint('shaft')))+
        rect(a*.28,-b*.61,.58*a,b*1.22,2,paint('brass'))+
        rect(a*.38,-b*.48,.38*a,b*.96,1,fbg?paint('prism'):'#185688')+
        rect(a-2,-7,12,14,2,paint('steel'))+
        dot(a+9,0,12,paint('shine'))+dot(a+9,0,2.2,'white')+
        (das?path(`M${a*.4} 0h${a*.3}`,white,2):
          fbg?'':path(`M${a*.4} 3h${a*.08}v-6h${a*.12}v6h${a*.1}`,white,1.1)));
      let optics='';
      const nameX=px(.188);
      if(das) {
        const u=px(.506),aomWidth=Math.min(.133*W,104);
        optics=label(u,captionTop,'声光调制',fs)+
          rect(px(.342)-6,top-6,12,13,3,paint('brass'))+
          path(`M${px(.342)-4} ${top}h5l3 4`,white,1.3)+
          at(u,top,rect(-aomWidth/2,-18,aomWidth,36,4,paint('plate'),'stroke="#b9d6f4"')+
            rect(-aomWidth/2+3,-14,aomWidth-6,28,2,paint('chip'))+
            rect(-aomWidth*.34,-7,aomWidth*.68,14,2,'#438ca6')+
            seq(7,i=>path(`M${aomWidth*(i-3)*.082-2} 6l4-12`,'#a7e4ff',1.3))+
            path(`M${-aomWidth/2} 0h${aomWidth}`,cyan,1.9)+rect(-9,-18,18,5,1,paint('brass')));
      } else {
        const len=.23*W;
        const wave=fbg?
          seq(5,i=>path(`M${px(.389)} ${top}q${len/2} ${(i-2)*9} ${len} 0`,['#bfbaff',cyan,green,'#f9e079',orange][i],1.6)):
          path(`M${px(.395)} ${top-12}h${len*.18}v-10h${len*.13}v10h${len*.35}v-10h${len*.13}v10h${len*.16}`,cyan,1.6);
        optics=wave + (narrow?'':label(px(.505),captionTop,fbg?'宽谱照明':'脉冲序列',fs-1,cyan));
      }
      return stage(0,sourceName+(das?'与声光调制器':''),label(nameX,captionTop,sourceName,fs)+cartridge+optics+router(),
        px(.058),py(.064),W*.557,H*.38);
    }

    function router() {
      const r=Math.min(W*.075,H*.103);
      const hardware=otdr?
        rect(-r-3,-r*.66,2*r+6,1.32*r,6,paint('steel'))+
        rect(-r,-r*.43,2*r,.86*r,3,'#1b4260')+
        path(`M${-r} -5L${r} 5M${-r} 5L${r} -5`,white,1.6)+path(`M0 0V${r*.7}`,orange,2):
        dot(0,1,r+2,'#001627')+dot(0,0,r,paint('shaft'))+dot(0,0,r-4,paint('chip'),'stroke="#ccdfee" stroke-width=".75"')+
        path('M-10 0A10 10 0 0 1 10 0m-5-4 5 4 2-6',cyan,1.8)+
        path('M9 4Q6 11 -1 11m3-4-3 4 5 2',orange,1.8);
      const name=otdr?'耦合器':'环行器';
      const caption=short?label(px(.956),captionTop,name,narrow?11.5:fs,white,'style="text-anchor:end"'):label(right,captionTop,name,fs);
      return caption+at(right,top,hardware);
    }

    function routing() {
      const rx=px(.892), mx=px(.692);
      const returnY=bot-(das?9:0);
      const d0=`M${left+laserW/2} ${top}H${right}`;
      const d2=`M${right} ${top}V${py(.463)-11}q0 11 11 11H${rx-11}q11 0 11 11V${returnY-12}q0 12-12 12H${mx}`;
      const lo=das?
        beam(2,`M${px(.342)} ${top}V${py(.478)-10}q0 10 10 10H${px(.744)-9}q9 0 9 9V${bot+3}q0 8-8 8H${mx}`,purple)+
        badge(px(.44),py(.478)+4,'本振',34):'';
      const wires=seq(4,i=>path(`M${px(.512)} ${bot+5*i-7}h${-W*.098}l-6 6H${px(.238)}`,'#72a7a0',1.3,'opacity=".74"'));
      return beam(0,d0,cyan)+beam(2,d2,orange)+lo+wires+
        beam(3,`M${px(.51)} ${bot}H${px(.245)}`,green,1.65)+
        path(`M${px(.651)} ${top-4}l5 4-5 4`,cyan,1.7)+
        path(`M${px(.808)} ${py(.463)-3}l4 3-4 3`,orange,1.6)+
        path(`M${px(.415)} ${bot-4}l-5 4 5 4`,green,1.6);
    }
    function detector(u,v,size) {
      return at(u,v,rect(-size-3,-size*.7,2*size+6,size*1.4,2,paint('steel'))+
        dot(0,0,size+1,'#0d2233')+dot(0,0,size,paint('brass'))+dot(0,0,size*.69,paint('chip'))+
        dot(0,0,size*.46,'#15384f','stroke="#82c9f3" stroke-width=".8"')+dot(-size*.16,-size*.21,1.9,white));
    }
    function receiver() {
      const l=px(.45), r=px(.877), a=px(.529), b=px(.69), wide=H*.24;
      const base=rect(l,bot-wide/2+4,r-l,wide,4,'#021727')+
        rect(l,bot-wide/2,r-l,wide,4,paint('board'),'stroke="#5d949d" stroke-width=".9"')+
        seq(2,i=>screw(r-7,bot+(i-.5)*(wide-15),2.7)+screw(l+7,bot+(i-.5)*(wide-15),2.7))+
        seq(3,i=>cap(r-16-i*9,bot-wide/2+7,3))+
        beam(2,`M${r} ${bot-(das?9:0)}H${b}`,orange)+
        (das?beam(2,`M${px(.744)} ${bot-wide/2}V${bot+3}q0 8-8 8H${b}`,purple):'');
      let body='';
      if(das||dts){
        const v=wide*.217;
        const boxWidth=Math.min(W*.12,57);
        const split=dts?paint('prism'):paint('glass');
        body=seq(2,i=>{
          const z=bot+(i?1:-1)*v;
          return beam(2,`M${b} ${bot}L${a+(b-a)*.52} ${z}H${a}`,das?'#ffe6d8':i?purple:orange,1.45)+
            path(`M${a} ${z}H${l+4}v${(i?-1:1)*v}H${l}`,green,1.4)+detector(a,z,v*.72);
        })+
        rect(b-boxWidth/2,bot-v-5,boxWidth,2*v+10,3,paint('plate'))+
        rect(b-boxWidth/2+2,bot-v-2,boxWidth-4,2*v+4,3,'#183750')+
        rect(b-boxWidth*.28,bot-v,boxWidth*.56,2*v,2,split,'opacity=".78"')+
        (das ? path(`M${b-boxWidth/2} ${bot-v}l${boxWidth} ${2*v}m0 ${-2*v}l${-boxWidth} ${2*v}`,white,1.2)
          : path(`M${b-6} ${bot+v}l12 ${-2*v}`,white,2))+
        (narrow?'':badge(px(.805),bot+wide*.28,das?'混频':'波分',39));
      } else if(fbg) {
        const n=17, arrayHeight=wide*.73;
        body=rect(a-11,bot-arrayHeight/2-3,23,arrayHeight+6,2,paint('chip'))+
          seq(n,i=>rect(a-7,bot-arrayHeight/2+i*arrayHeight/n,15,arrayHeight/n-.65,0,paint('brass')))+
          at(b,bot,rect(-5,-wide*.28,10,wide*.56,2,paint('shaft'))+seq(7,i=>path(`M-4 ${(i-3)*wide*.067}h8`,'#e8f7ff',1)),'rotate(-27)')+
          `<path d="M${b} ${bot}L${a} ${bot-arrayHeight*.49}v${arrayHeight*.98}Z" fill="${paint('prism')}" opacity=".48"/>`+
          path('',orange,2.7,'data-ref="peak"')+rect(a-8,bot,17,3,1,white,'data-ref="pixel"');
      } else {
        const n=5,c=px(.536);
        body=path(`M${b} ${bot}H${c}`,green,2)+detector(b,bot,wide*.305)+
          at(c,bot,
            seq(n,i=>rect(-11+i*5,-19,3,38,.6,paint('shaft')))+
            rect(-16,-13,32,26,2,paint('chip'),'stroke="#668eaa"')+
            path('M-8-7L7 0-8 7Z',white,1.25)+path('M7 0h7',white,1.2));
      }
      const name=das?(narrow?'混频与平衡探测':'光学混频与平衡探测'):
        dts?(narrow?'波分与双路探测':'波分滤光与双路探测'):
        fbg?(narrow?'光谱仪与线阵':'分光光栅与线阵探测'):narrow?'探测与放大':'光电探测与放大';
      return stage(2,receiverName,base+body+label((l+r)/2,captionBottom,name,fs),
        px(.424),py(.527),W*.492,H*.405);
    }

    function processor() {
      const width=W*.272, mid=px(.213), a=Math.min(width*.36,H*.145), dx=a*.84;
      const core=at(mid,bot,
        rect(-width/2,-a,width,a*2,5,paint('board'),'stroke="#58959b" stroke-width=".9"')+
        seq(4,k=>at(0,0,seq(9,i=>rect((i-4)*a*.151-.92,-a*.98,1.85,a*.3,.45,paint('brass'))),`rotate(${k*90})`))+
        rect(-dx,-dx,2*dx,2*dx,4,paint('chip'),'stroke="#8eabbe" stroke-width=".6"')+
        rect(-dx*.82,-dx*.72,dx*1.64,dx*1.44,2,'#041b2f')+
        seq(3,i=>path(`M${-.76*dx} ${(i-1)*dx*.34}h${dx*1.52}`,'#245166',.9))+
        path('',green,1.6,'data-ref="readout"')+dot(-dx+3,-dx+3,1,'#f3d5a5')+
        [-1,1].map(s=>seq(4,i=>cap(s*(width/2-5),(i-1.5)*a*.43,3))).join('')+
        (width>150?seq(4,i=>rect(dx+8,-15+i*9,11,4,1,i<3?green:'#2e8d85')):''));
      return {body:stage(3,readoutName,core+label(mid,captionBottom,readoutName,fs),px(.053),py(.527),W*.33,H*.405),dx};
    }

    // 保持同一根光纤，机内转接头接到机外局部放大段，手机上将传感段旋转到机箱上方。
    function outside() {
      const z=short?48:top+42;
      const len=short?right-40:h-z-43;
      const r=short?13:Math.min(24,w*.03);
      const p=short?right-28:sensorX;
      const outPath=short?
        `M${right-4} ${top}V${z+24}q0-20-24-20`:
        `M${right} ${top-4}H${p-30}q34 0 34 46`;
      const inPath=short?
        `M${p} ${z-4}q32 0 32 28V${top}`:
        `M${p-4} ${z}q0-38-26-38H${right}`;
      const jack=at(short?right:x+W,short?y:top,
        rect(-13,-11,26,22,2,paint('steel'))+
        rect(-5,-15,10,30,2,paint('shaft'),'stroke="#b1cede" stroke-width=".8"')+
        rect(8,-9,14,18,2,paint('chip'))+
        seq(4,i=>path(`M${10+i*3} -7v14`,'#95b3c4',1.2))+
        rect(-13,-4,37,8,2,paint('glass')),short?'rotate(-90)':'');
      const bend=beam(1,outPath,cyan)+beam(2,inPath,orange);
      const core=rect(0,-r,len,2*r,3,paint('glass'),'stroke="#99dbff" stroke-width="1.2"')+
        rect(0,-r*.52,len,r*1.04,2,'#071f4166','stroke="#bee9ff" stroke-width=".65"');
      const fiber=beam(1,`M0 -4H${len}`,cyan)+
        `<g data-ref="return">${beam(2,'',orange)}</g>`;
      const midpoint=len*.52, half=(short?12:Math.min(len*.14,18));
      let local='';
      if (fbg) local=seq(11,i=>rect(0,-r*.64,2.7,r*1.28,1,'#abefff','data-line="'+i+'"'))+
        [-1,1].map(k=>rect(midpoint+k*(half+19)-3,-r-3,6,2*r+6,1,paint('steel'),'data-clamp="'+k+'"')).join('');
      if (dts) local=`<ellipse data-ref="heat" cx="${midpoint}" cy="0" rx="${half*2}" ry="${r*1.3}" fill="${paint('hot')}"/>`+
        [-1,1].map(sign=>at(midpoint,sign*r,
          rect(-half-5,-4,2*half+10,11,2,paint('steel'))+
          rect(-half,-3,2*half,5,1,'#ffaa67','data-heater="1"'),`scale(1 ${sign})`)).join('');
      if (das) local=`<g data-ref="vibration">
        ${at(midpoint,-r-5,rect(-half-2,0,half*2+4,8,2,paint('steel'))+rect(-half,-5,half*2,8,2,paint('chip'))+rect(-half+4,-4,half*2-8,4,1,paint('brass')))}
        </g><g data-ref="rings">${seq(3,i=>path(`M${midpoint-6-3*i} ${r-2+3*i}q${6+i*3} ${6+2*i} ${12+6*i} 0`,orange,1.5))}</g>`;
      if(otdr) local=`<g data-ref="event">
          ${rect(-7,-r-4,14,2*r+8,3,paint('steel'))}
          ${rect(-2,-r-4,4,2*r+8,1,'#0e2b44')}
          ${dot(0,0,13,paint('shine'))}${dot(0,0,3.4,orange)}
        </g>`;
      const section=at(p,z,core+fiber+local,short?'rotate(180)':'rotate(90)');
      const captions=label(short?21:sensorX,short?17:37,fiberName,fs,white,short?'style="text-anchor:start"':'')+
        label(short?w-21:sensorX,short?17:h-21,'',fs,orange,`data-ref="parameter" ${short?'style="text-anchor:end"':''}`);
      return {bend,body:stage(1,'机外'+fiberName,jack+section+captions,
        short?9:x+W+25,short?3:12,short?w-18:w-(x+W)-35,short?75:h-24),midpoint,len};
    }
    const ext=outside(), processorModule=processor();
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
    svg.innerHTML=defs+`<g stroke-linejoin="round" stroke-linecap="round" font-family="Segoe UI, Microsoft YaHei UI, Microsoft YaHei, sans-serif">
      ${chassis()}${routing()}${ext.bend}${emitter()}${ext.body}${receiver()}${processorModule.body}
    </g>`;
    const all=s=>[...svg.querySelectorAll(s)];
    const ref={};
    for (const el of all('[data-ref]')) ref[el.getAttribute('data-ref')]=el;
    const parts=all('[data-stage]'), wires=all('[data-wire]'), waves=all('[data-wave]');
    const stripes=all('[data-line]'), clamps=all('[data-clamp]'), heaters=all('[data-heater]');
    let priorValue=null, priorStep=null, priorTime=null;
    return function draw({step=0,time=0,paused=false,value=0}){
      if(step!==priorStep){
        priorStep=step;
        parts.forEach(part=>{
          const on=Number(part.getAttribute('data-stage'))===step;
          part.setAttribute('aria-pressed',String(on));
          part.querySelector('[data-lit]').setAttribute('opacity',on ? .096 : 0);
          part.querySelector('[data-corners]').setAttribute('opacity',on?1:0);
        });
        wires.forEach(group=>{
          const n=Number(group.getAttribute('data-wire'));
          const active=n===step || (step===0&&n===1);
          group.setAttribute('opacity',active?1:.68);
          group.querySelector('[data-wave]').setAttribute('opacity',active?1:0);
        });
      }
      const changed=priorValue!==value;
      if (changed){
        priorValue=value;
        const mark=otdr?ext.len*value/1000:ext.midpoint;
        for(const el of ref.return.children) el.setAttribute('d',`M${mark} 4H0`);
        if(dts) {
          const warm=Math.max(0,(value-20)/80);
          ref.heat.setAttribute('opacity',warm);
          heaters.forEach(el=>el.setAttribute('fill',value<20?'#79dfff':`rgb(${172+warm*83},${209-warm*99},${239-warm*185})`));
        }
        if(fbg){
          const spacing=Math.min(5.5,ext.len*.031)*(1+value*.003);
          const band=Math.min(2.8,spacing*.54);
          stripes.forEach((el,i)=>{
            el.setAttribute('x',mark+(i-5)*spacing-band/2);
            el.setAttribute('width',band);
          });
          clamps.forEach(el=>el.setAttribute('x',mark+Number(el.getAttribute('data-clamp'))*(spacing*5+7)-3));
          const yy=bot-H*.072*value/100;
          ref.peak.setAttribute('d',`M${px(.69)} ${bot}L${px(.529)} ${yy}`);
          ref.pixel.setAttribute('y',yy-1.5);
        }
        if(otdr)ref.event.setAttribute('transform',`translate(${mark} 0)`);
        ref.parameter.textContent=das?'振幅 '+value+'%':dts?value+' °C':fbg?'伸缩 '+(value>0?'+':'')+value:value+' m';
      }
      if(time!==priorTime || !paused){
        waves.forEach(el=>el.setAttribute('stroke-dashoffset',-(time*78%57)));
        priorTime=time;
      }
      if(das){
        const a=value/100;
        ref.vibration.setAttribute('transform',`translate(0 ${a*2.8*Math.sin(2*time)})`);
        ref.rings.setAttribute('opacity',a*(.72+.27*Math.cos(2*time)));
      }
      if(!changed&&!das)return;
      const dx=processorModule.dx;
      ref.readout.setAttribute('d',seq(43,i=>{
        const t=i/42;
        const amplitude=das?value/100*Math.sin(t*4*Math.PI+2*time):
          dts?((value-20)/80)*Math.exp(-(((t-.6)/.145)**2))*1.27-.53:
          fbg?Math.exp(-(((t-.5-.003*value)/.092)**2))*1.64-.78:
          .38-t*.92+(t>value/1000?-.29:0)+.91*Math.exp(-(((t-value/1000)/.036)**2));
        return (i?'L':'M')+((t-.5)*1.5*dx).toFixed(2)+' '+(-amplitude*dx*.56).toFixed(2);
      }));
    };
  }
  window.InstrumentArt = Object.freeze({mount});
})();
