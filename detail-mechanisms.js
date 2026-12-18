'use strict';
// 详情实例独立维护图中参数，不写入实验页的会话或动画时间。
(function(root){
 let generation=0,observer=null;
 const SPECS={
  fbg:{before:0,after:70,labels:['未伸缩','拉长后'],values:['示意值 0','示意值 +70'],notes:['夹具之间的纤芯含有规则的折射率周期。','移动夹具向外，光纤变长，纤芯周期变大。'],plot:'参考与拉长后的反射光谱',legend:'虚线：未伸缩参考；实线：拉长后的反射峰。',conclusion:'光栅被拉长，反射峰向较长波长移动。这里显示归一化峰偏移，不指定nm或微应变。'},
  pressure:{before:0,after:70,labels:['未受压','受压后'],values:['相对压力 0%','相对压力 70%'],notes:['膜片与固定光纤端面之间留有光学腔。','膜片向端面下凹，腔长缩短；端面保持不动。'],plot:'相对压力与膜片形变',legend:'空心点：未受压参考；实心点：受压后的形变。',conclusion:'相对压力从0%变为70%，归一化形变从0变为0.70。腔体剖切与膜片形变均放大，不代表真实压力或长度。'},
  dts:{before:20,after:80,labels:['与背景同温','局部升温后'],values:['20 °C','80 °C'],notes:['光纤与温控夹均为20°C，温度曲线平直。','温控夹仍在同一位置，局部热点与回波比例一起改变。'],plot:'同一位置的回波与温度对照',legend:'橙色：Stokes；紫色：anti-Stokes。虚线：20°C参考。',conclusion:'两路回波的比例提供温度线索，还要结合定位、损耗校正与校准，才能得到沿线温度。'},
  das:{before:0,after:70,labels:['零扰动参考','存在周期扰动'],values:['扰动 0%','扰动 70%'],notes:['读出仪指针位于零位，相位波形为零线。','在同一观察时刻，指针与曲线末端指向同一个瞬时相位。'],plot:'同一时刻的相位波形',legend:'虚线：零扰动；蓝线：扰动后。实心点对应仪表指针。',conclusion:'扰动让相位随时间变化。相位读数不直接等于声压、速度或加速度，需要机械耦合与系统标定。'},
  shape:{before:-70,after:70,labels:['向下弯曲','向上弯曲'],values:['弯曲 −70%','弯曲 +70%'],notes:['柔性试件向下弯，两侧纤芯相对伸缩方向相反。','弯曲方向反过来，两侧纤芯的拉伸与压缩也互换。'],plot:'两侧纤芯的伸缩对照',legend:'蓝色：纤芯A；紫色：纤芯B。虚线：向下弯曲参考。',conclusion:'两侧纤芯的应变差提供曲率线索。这里放大平面弯曲和芯间距；完整三维形状还需要方向、参考姿态与重建算法。'},
  fog:{before:-70,after:70,labels:['反向转动','正向转动'],values:['转动 −70%','转动 +70%'],notes:['光纤环与转台同轴，两束光沿同一个环反向传播。','转动方向反过来，两路光的相对相位差改变符号。'],plot:'两路光的相位与转动方向',legend:'蓝色与橙色表示反向传播的两路光。空心点和实心点分别标记参考与当前的相位差。',conclusion:'转速改变两束光的相位差。转动参数的正负表示方向，曲线上的读数表示相位差。'},
  chemical:{before:5,after:9,labels:['酸性样品','碱性样品'],values:['pH 5','pH 9'],notes:['探头尖端的敏感材料浸入样品，理想荧光响应较弱。','样品改变材料状态，敏感尖端的理想荧光响应增强。'],plot:'同一敏感材料的酸碱响应',legend:'曲线：理想探针的相对荧光；空心点：pH 5；实心点：pH 9。',conclusion:'这里取 pKa=7，只演示一种理想荧光探针。不同材料可能反向响应，也可能读取吸收、寿命或共振，实际测量需要选择性与校准。'},
  current:{before:-70,after:70,labels:['反向电流','正向电流'],values:['电流 −70%','电流 +70%'],notes:['导体穿过环形敏感光路，磁光作用让偏振方向偏转。','电流反向，偏振读出转到零位的另一侧。'],plot:'电流方向与偏振响应',legend:'虚线：零电流方向；空心点：反向电流；实心点：正向电流。',conclusion:'采用示意比例展示电流与偏振旋转的对应，不代表真实器件的灵敏度。电场或电压测量可使用专用电光晶体，不能直接套用此电流装置。'},
  dvs:{before:0,after:70,labels:['无局部扰动','同处施加扰动'],values:['扰动 0%','扰动 70%'],notes:['回波本来就有沿线纹理；记录同一时刻的参考。','激振头在600 m处，局部回波与参考产生差异。'],plot:'瑞利强度读出的局部变化示例',legend:'上图虚线：无扰动参考；实线：当前回波。下图：逐点差异的绝对值。',conclusion:'这里用强度比较展示一种瑞利读出方式。差异峰提供扰动位置线索；相位读出与散射指纹比较使用不同架构，差异幅值不直接等于振动量。'},
  brillouin:{mode:'dts',before:20,after:80,labels:['参考温度','同一位置升温'],values:['20 °C','80 °C'],notes:['固定伸缩条件，温控夹与背景同为20°C。','温控夹位置不变，升温改变局部布里渊频移。'],plot:'布里渊频率谱 · 定性对照',legend:'虚线：参考谱；橙线：升温后的谱。横轴是相对频率，不是波长。',conclusion:'以常见石英光纤的升温响应作例子。谱峰位置同时受温度与应变影响，单个频移不能将两者分开；此谱只示意方向，不给MHz或温度灵敏度。'},
  interference:{mode:'pressure',before:0,after:70,labels:['参考腔长','膜片下凹后'],values:['相对压力 0%','相对压力 70%'],notes:['固定端面与膜片构成两处反射面，两束反射光会重新叠加。','膜片下凹使腔长缩短，两束反射光的相位关系随之改变。'],plot:'两束反射光的相位关系 · 示意',legend:'蓝色实线是端面反射光，橙色虚线是膜片反射光。',conclusion:'两束反射光叠加形成干涉，响应随相位周期变化，不能简单理解为越受压就越亮。波形仅示意相位关系，未将压力标定为相位；腔长、形变均放大。'}
 };
 function readings(topic){
  const spec=SPECS[topic];
  const mode=spec.mode||topic;
  return [spec.before,spec.after].map(v=>({fbg:()=>LabMath.normalized(v),pressure:()=>LabMath.normalized(v),dts:()=>LabMath.ramanRatio(v),das:()=>LabMath.phase(v,1.2),shape:()=>LabMath.normalized(v),fog:()=>LabMath.phaseLimit(v),chemical:()=>LabMath.fluorescence(v),current:()=>LabMath.rotation(v),dvs:()=>v===0?0:600}[mode]()));
 }
  function clear(){
    generation++;
    observer?.disconnect();
    observer=null;
  }

  async function dependencies(topic) {
    if(typeof LabMath==='undefined') await loadDetailAsset('lab-models.js?v=13');
    if(!root.OpticalBench) await loadDetailAsset('optics-bench.js?v=1');
    const group=OpticalBench.groupFor(topic);
    if((group==='art'&&typeof createFiberArt==='undefined') ||
      (group==='sensors'&&!root.OpticsSensors) || (group==='probes'&&!root.OpticsProbes)){
      await loadDetailAsset('optics-'+group+'.js?v=1');
    }
  }
  function modelReading(topic,s) {
    const v=s.strength,p=s.position;
    return {
      brillouin:()=>v===20?'20 °C，当前谱与参考谱重合':v+' °C，谱峰向高频移一侧移动',
      interference:()=> '相对压力 '+v+'%，示意相位差 '+(v/100).toFixed(2)+'π',
      fbg:()=> '反射峰相对偏移 '+LabMath.normalized(v).toFixed(2),
      pressure:()=> '归一化形变 '+LabMath.normalized(v).toFixed(2),
      dts:()=>p+' m 处的回波比值为 20 °C 时的 '+LabMath.ramanRatio(v).toFixed(2)+' 倍',
      das:()=>p+' m 处的瞬时相位差 '+LabMath.phase(v,s.time).toFixed(3)+' rad',
      shape:()=> '中点纤芯 A 的相对应变 '+LabMath.shapeStrain(.5,v).toFixed(2)+'，B 与它反号',
      fog:()=> '两束光的相位差 '+LabMath.phaseLimit(v).toFixed(2)+' rad',
      chemical:()=> '相对荧光强度 '+LabMath.fluorescence(v).toFixed(3),
      current:()=> '偏振旋转角 '+LabMath.rotation(v).toFixed(1)+'°',
      dvs:()=> v?'扰动位置 '+p+' m，实线与参考取自同一时刻':'无扰动，参考与当前重合'
    }[topic]();
  }
  async function mount(slot){
    clear();
    const ticket=generation,topic=slot.dataset.mechanismDetail,spec=SPECS[topic];
    const live=()=>ticket===generation&&slot.isConnected&&slot.closest('dialog')?.open;
    const content=slot.querySelector('[data-mechanism-content]');
    const retry=slot.querySelector('[data-mechanism-retry]'),restoreFocus=document.activeElement===retry;
    await dependencies(topic);
    if(!live())return;
    content.innerHTML=`
      <div class="mechanism-state-switch" role="group" aria-label="切换示意状态">
      ${spec.labels.map((label,i)=>`<button type="button" data-compare-state="${i}" aria-pressed="false"><strong>${label}</strong><span>${spec.values[i]}</span></button>`).join('')}
      </div>
      <div class="optic-example"></div>
      <p class="mechanism-reading" data-mechanism-reading aria-live="polite"></p>
      <p class="mechanism-note" data-state-note></p>
      <p class="mechanism-conclusion">${spec.conclusion}</p>`;
    const place=content.querySelector('.optic-example');
    const reading=content.querySelector('[data-mechanism-reading]'),note=content.querySelector('[data-state-note]');
    const buttons=[...content.querySelectorAll('[data-compare-state]')];
    const state={mode:topic,strength:spec.after,position:600,paused:true,time:1.2,reference:{position:600,strength:spec.before}};
    let view;
    function choose(i){
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      if(i!==-1){
        state.position=600;
        state.strength=i?spec.after:spec.before;
      }
      view.draw(state);
      reading.textContent=modelReading(topic,state);
      note.textContent=i===-1?'拖动只改变这幅图。点上方按钮可回到任一对照状态。':spec.notes[i];
    }
    {
      const scope=place.attachShadow({mode:'open'});
      const css=document.createElement('link');
      css.rel='stylesheet';
      css.href='optics-scene.css?v=1';
      scope.innerHTML=`<style>:host{display:block;overflow:hidden;border-radius:12px;background:var(--sheet)}
        h4{display:flex;justify-content:space-between;align-items:baseline;gap:5px;flex-wrap:wrap;padding:10px 15px 0;margin:0;font-size:14px;color:var(--ink)}
        small{font-size:12px;color:var(--muted);font-weight:400}
        .op-glass svg#apparatus{height:225px}svg#chart{height:${topic==='dvs'?188:134}px}</style>
        <div class="op-glass"><svg id="apparatus" role="group" aria-label="${spec.plot}，可拖动蓝色手柄"></svg></div>
        <h4>${OpticalBench.chartNames[topic]}<small>${OpticalBench.legend(topic,true).replace('记录值','初始状态')}</small></h4>
        <svg id="chart" role="img" aria-label="${spec.plot}"></svg>`;
      await new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=reject;scope.prepend(css);});
      if(!live())return;
      // 从有尺寸的对话框读取宽度。此时加载占位仍在，保证切换不会跳回页首。
      content.hidden=false;
      let lastWidth=-1;
      const layout=()=>{
        if(!live()||!place.clientWidth||lastWidth===place.clientWidth)return;
        lastWidth=place.clientWidth;
        const focused=scope.activeElement===scope.getElementById('grip');
        view=OpticalBench.mount(scope,topic,(key,value)=>{
          state[key]=value;
          choose(-1);
        });
        view.draw(state);
        if(focused)scope.getElementById('grip').focus({preventScroll:true});
      };
      layout();
      observer=new ResizeObserver(layout);
      observer.observe(place);
    }
    buttons.forEach((button,i)=>button.addEventListener('click',()=>choose(i)));
    choose(1);
    setDetailIllustrationState(slot,'ready');
    slot.querySelector('[data-mechanism-status]').textContent='对照图已就绪。';
    if(restoreFocus)slot.querySelector('.mechanism-title').focus({preventScroll:true});
  }
  root.DetailMechanisms=Object.freeze({mount,clear,readings,specs:SPECS});
})(window);
