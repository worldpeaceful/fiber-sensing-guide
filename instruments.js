'use strict';
(()=>{
  if(typeof SVGSVGElement==='undefined')return;
  const {start,el,write,makePlot}=window.OpticsExplore;
  const devices={
    das:{
      title:'DAS 怎样听见振动？',label:'伸缩幅度',unit:'%',min:0,max:100,initial:60,
      presets:[['静止',0],['轻微',25],['强烈',90]],chart:'相位差',axis:['−6.3 s','−3.1 s','现在'],ticks:['−1.2','0','1.2'],
      scene:'pipeline',lab:'das',question:'伸缩幅度决定了相位摆幅。暂停时，最右侧的圆点就是这一刻的读数。试试把幅度调到零。',
      steps:[
        ['把同一束激光分成两路','窄线宽激光器发出稳定的光。一路经过声光调制器，成为移频的探测脉冲。另一路留在仪器里，作为比较用的本振光。'],
        ['振动改变沿线的回波','脉冲沿光缆前进。纤芯各处的微小不均匀会产生瑞利回波。振动使一小段光纤伸缩，经过这段光纤的光就会改变相位。'],
        ['让微弱回波与本振光相遇','环行器把返回的光送到耦合器，与本振光混合。平衡探测器把两路输出转换成电信号，再取差，得到带有相位信息的拍频信号。'],
        ['把相位差画成波形','按往返时间找到沿线位置，从信号中提取相位。比较相隔一段标距的两点，再跟踪它们的相位差随时间怎样变化。']
      ],
      model:'示例采用外差相干接收。波形沿用动态波形实验的正弦模型，满幅相位差为 ±1.2 rad。频率固定，振幅和时间均为教学设定。',
      source:['Electronics · 相干分布式声学传感','https://www.mdpi.com/2079-9292/8/6/617']
    },
    dts:{
      title:'DTS 怎样读出温度？',label:'局部温度',unit:' °C',min:0,max:100,initial:75,
      presets:[['冷点',5],['背景',20],['热点',90]],chart:'沿线温度',axis:['0','500','1000 m'],ticks:['0','50','100'],
      scene:'cable',lab:'dts',question:'局部温度变高，反斯托克斯光和斯托克斯光的强度比随之上升。改变温度，峰的位置仍在 600 m。',
      steps:[
        ['给光脉冲记下出发时间','激光器把短脉冲送入传感光纤，并给接收电路一个计时起点。光走得越远，对应的回波就越晚到。'],
        ['温度影响两路拉曼回波','光与玻璃中的振动发生能量交换，产生两种不同波长的拉曼散射光。反斯托克斯分量对温度变化尤其敏感。'],
        ['按波长分开接收','波分滤光器把斯托克斯光和反斯托克斯光分开。两路光电探测器分别将它们转成电信号，按同一沿线位置对齐。'],
        ['从两路比值到温度曲线','校正沿线损耗并用已知温度标定后，可以把两路回波的强度比换成温度。把不同位置的温度排起来，就得到整条曲线。']
      ],
      model:'测温段位于 600 m 处，背景取 20 °C。虚线标记背景温度。热点采用与测温实验一致的高斯温度分布。',
      source:['Silixa · 分布式测温入门','https://silixa.com/wp-content/uploads/DTS-Primer-2022.pdf']
    },
    fbg:{
      title:'光栅解调仪在找什么？',label:'伸缩示意值',unit:'',min:-100,max:100,initial:55,
      presets:[['压短',-80],['原长',0],['拉长',80]],chart:'反射光谱',axis:['短波','原波长','长波'],ticks:['0','0.5','1'],
      scene:'bridge',lab:'fbg',question:'虚线是原长时的反射谱。温度保持不变，拉长时反射峰向右移动，压短时向左移动。',
      steps:[
        ['同时照入一段波长范围','宽带光源发出含多种波长的光。环行器把光送入传感光纤，再把返回的光引到光谱仪。'],
        ['光栅挑出一小段波长','纤芯中有周期性的折射率变化。各处微弱反射在某一段波长附近相互增强，拉伸会改变条纹间距和反射峰位置。'],
        ['把波长摊开到一排像素上','光谱仪把不同波长的反射光分到线阵探测器上的不同位置。每个像素接收的光强不同，合起来就是一条光谱。'],
        ['找峰，再比较峰的位置','先标定像素位置和波长的关系，再找反射峰。峰位相对参考值的移动量，经温度补偿和标定后可用于估算应变。']
      ],
      model:'图中使用宽带光源和光谱仪解调。保持峰高不变，只表达反射峰的相对位移。伸缩示意值除以 100 表示相对峰移，不对应纳米或微应变。',
      source:['Advanced Energy · WaveCapture 光栅解调仪','https://www.control-metrix.com/wp-content/uploads/2022/07/en-fot-fbg-interrogator-data-sheet.pdf']
    },
    otdr:{
      title:'OTDR 怎样找到接头？',label:'反射点位置',unit:' m',min:100,max:900,step:10,initial:600,
      presets:[['近端',200],['中段',500],['远端',850]],chart:'相对回波',axis:['0','500','1000 m'],ticks:['弱','','强'],
      scene:'pipeline',lab:'echo',question:'曲线向下的趋势表示沿线衰减。接头处的尖峰表示反射，峰后的台阶表示附加损耗。移动接头，看往返时间怎样改变。',
      steps:[
        ['发出一个短光脉冲','脉冲驱动电路控制激光器。光从耦合器进入被测光纤，计时电路同步启动。'],
        ['沿途有散射，接头有反射','光纤沿线会持续返回微弱的瑞利散射光。遇到折射率突然变化的接头，可能出现较强的局部反射。'],
        ['按返回先后记录光强','返回光经耦合器到达雪崩光电二极管。电路放大并采样微弱电信号，多次重复测量可以减小随机噪声。'],
        ['把时间换成单程距离','光走过了去程和回程。用真空光速乘以往返时间，再除以两倍的群折射率，就能估计反射点到仪器的距离。']
      ],
      model:'往返时间按群折射率 1.468 计算。图中只设一个有反射、有损耗的接头。峰宽和台阶高度仅作示意，实际接头也可能没有明显反射。',
      source:['横河 · AQ7260 系列 OTDR 光路','https://cdn.tmi.yokogawa.com/AQ7260.pdf']
    }
  };
  start('device',(mode,{draw,on})=>{
    const c=devices[mode],board=el('device-board'),input=el('device-value');
    const steps=[...document.querySelectorAll('button[data-step]')];
    const fbg=mode==='fbg',dts=mode==='dts',das=mode==='das';
    let step=0,value=c.initial,render,plot;
    write('demo-title',c.title);write('device-label',c.label);write('device-chart-title',c.chart);
    write('device-model',c.model);write('device-source',c.source[0]+' ↗');el('device-source').href=c.source[1];
    el('device-lab').href='lab.html?mode='+c.lab;
    write('device-lab',({das:'动态波形',dts:'拉曼测温',fbg:'光栅伸缩',otdr:'回波定位'})[mode]+'实验 →');
    el('device-application').href='applications.html?scene='+c.scene;
    write('device-application',({das:'管道施工现场',dts:'电缆测温现场',fbg:'桥梁荷载现场',otdr:'看看埋地光缆'})[mode]+' →');
    Object.assign(input,{min:c.min,max:c.max,step:c.step||1,value});
    const buttons=c.presets.map(([name,n])=>{
      const b=document.createElement('button');b.type='button';b.dataset.preset=n;b.textContent=name;
      on(b,'click',()=>{input.value=n;update();draw();});return b;
    });
    el('device-presets').replaceChildren(...buttons);
    function update(){
      value=input.valueAsNumber;
      const label=(fbg&&value>0?'+':'')+value+c.unit;
      write('device-level',label);input.setAttribute('aria-valuetext',label);
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.preset===value)));
      const data=dts?'当前比值是 20 °C 时的 '+LabMath.ramanRatio(value).toFixed(2)+' 倍。':mode==='otdr'?value+' m 处往返耗时 '+LabMath.roundTrip(value).toFixed(2)+' μs。':'';
      write('device-answer',data+c.question);
      write('step-title',c.steps[step][0]);write('step-copy',c.steps[step][1]);
      write('step-next',step===3?'回到起点':'下一步 →');
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===step)));
    }
    function choose(i){step=i;update();draw();}
    steps.forEach((b,i)=>on(b,'click',()=>choose(i)));
    on(input,'input',()=>{update();draw();});
    on(el('step-next'),'click',()=>choose((step+1)%4));
    function pick(e){
      const g=e.target.closest('[data-stage]');
      if(!g)return;
      e.preventDefault();choose(Number(g.dataset.stage));
    }
    on(board,'click',pick);
    on(board,'keydown',e=>{if(['Enter',' '].includes(e.key))pick(e);});
    update();
    const peak=(t,offset)=>Math.exp(-(((t-.5-.003*offset)/.075)**2));
    return {
      resize(){
        const focused=document.activeElement?.dataset.stage;
        render=window.InstrumentArt.mount(board,mode,board.clientWidth,board.clientHeight);
        if(focused)board.querySelector('[data-stage="'+focused+'"]').focus({preventScroll:true});
        plot=makePlot('device',c.axis,c.ticks,fbg?t=>peak(t,0):dts?()=>.2:null);
      },
      draw(time,paused){
        render({step,value,time,paused});
        if(das){
          plot(t=>.5+LabMath.phase(value,time+(t-1)*2*Math.PI)/2.4,1);
          write('device-reading',LabMath.phase(value,time).toFixed(2)+' rad');
        }else if(dts){
          plot(t=>LabMath.temperatureAt(t*1000,600,value)/100,.6);
          write('device-reading',value+' °C');
        }else if(fbg){
          plot(t=>peak(t,value),.5+.003*value);
          write('device-reading','峰移 '+(value>0?'+':'')+(value/100).toFixed(2));
        }else{
          const pos=value/1000;
          plot(t=>.59-.31*t-(t>pos ? .15 : 0)+.38*Math.exp(-(((t-pos)/.021)**2)),pos,400);
          write('device-reading',LabMath.roundTrip(value).toFixed(2)+' μs');
        }
      }
    };
  });
})();
