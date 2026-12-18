'use strict';
// 这里只连接站点的统一控制器，时间、记录、开关和参数仍由 lab-controller 管理。
window.OpticsLab = (() => {
  const cues={
    echo:['光走得越远，回波要等多久？','拖动蓝色观察窗。计时线到达峰顶时，回波返回。','往返时间'],
    fbg:['拉长光纤，反射峰会往哪移？','左右拖动蓝色夹具，观察条纹间距和反射峰。','相对峰移'],
    dts:['热源移到哪里，光纤能知道吗？','左右移动温控夹，上下调温，看峰的位置和高度。','回波比值'],
    dvs:['哪一段光纤在振动？','左右移动激振头，上下调强度，看两条回波在哪里分开。','扰动位置'],
    das:['振动怎样变成一段波形？','左右选观察段，上下调幅度。对照指针与曲线最右端。','相位摆幅'],
    pressure:['膜片受压后，光学腔怎么变？','上下拖动蓝色压头，看膜片与光纤端面之间的间隙。','相对形变'],
    shape:['光纤弯曲时，哪一侧被拉长？','上下拖动中央夹具，看两侧纤芯的应变怎样交换。','弯曲方向'],
    fog:['光纤环转动时，哪束光先到？','左右拖动调速杆，比较正转、静止和反转时的相位差。','相位差'],
    chemical:['溶液的酸碱度怎样改变荧光？','拖动下方的 pH 标尺，看看哪个区间的亮度变化最明显。','相对强度'],
    current:['电流反向，偏振会怎样转动？','上下拖动电流推杆，对照偏振方向和曲线上的读数。','旋转角']
  };
  let active;
  function describe(s){
    const [title,instruction,label]=cues[s.mode];
    $('lab-title').textContent=title;
    $('stage-hint').textContent=instruction;
    $('result-label').textContent=label;
    $('plot-title').textContent=OpticalBench.chartNames[s.mode];
    $('plot-legend').textContent=OpticalBench.legend(s.mode,!!s.reference);
    if(s.mode==='dvs')$('plot-legend').textContent=s.reference?'虚线为记录':'虚线为参考';
    $('animation-tools').hidden=false;
    $('step-button').hidden=!['echo','dvs','das','fog','chemical'].includes(s.mode);
    $('static-note').hidden=true;
    $('compare-button').textContent=s.reference?'更新对照':'记录对照';
    if(s.mode==='fbg'){
      $('strength-value').textContent=(s.strength>0?'+':'')+s.strength;
      $('strength').setAttribute('aria-valuetext','伸缩示意 '+s.strength);
      $('model-copy').textContent='伸缩示意值除以 100 得到相对峰移。它表示变化的方向和大小，不等于实际伸长百分比。温度保持不变。';
    }
    if(s.mode==='dts'){
      $('observation-copy').textContent=s.strength===20?'温控夹与周围同为 20 °C。移动夹子，温度曲线仍保持水平。':
        `${s.position} m 处为 ${s.strength} °C。紫色和橙色两路回波的强度比是 20 °C 时的 ${LabMath.ramanRatio(s.strength).toFixed(2)} 倍。移动夹子只改变位置。`;
    }
    if(s.mode==='echo') $('observation-copy').textContent=`光到达 ${s.position} m 处再返回，共走 ${s.position*2} m，往返耗时 ${LabMath.roundTrip(s.position).toFixed(2)} μs。淡色峰表示预计到达时间，收到回波时峰会亮起。`;
    if(s.mode==='das') $('observation-copy').textContent=`当前观察 ${s.position} m 附近。上下拖动手柄可以改变波形高度。这个示例中，各段的伸缩幅度相同。`;
    if(s.mode==='dvs'&&s.strength) $('observation-copy').textContent=`扰动设在 ${s.position} m 附近。下方曲线显示当前光强与参考光强之差的绝对值，位置读数是设定值。`;
  }
  function draw(s){
    if($('lab-stage').dataset.experiment!==s.mode)$('lab-stage').dataset.experiment=s.mode;
    const signature=[s.mode,...['apparatus','chart'].flatMap(id=>[$(id).clientWidth,$(id).clientHeight])].join('/');
    const refresh=active?.signature!==signature;
    if(refresh){
      const focused=document.activeElement===$('grip');
      const view=OpticalBench.mount(document,s.mode,setLabParameter);
      active={view,signature};
      if(focused)$('grip').focus({preventScroll:true});
    }
    active.view.draw(s);
    if(refresh||dirty){
      describe(s);
      window.LabLearning.syncScene(s.mode,$('lab-apparatus'),$('chart'));
    }
  }
  return {draw};
})();
