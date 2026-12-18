'use strict';
// 图鉴、方法、详情及无脚本版本共用同一组本地插图和中文替代文字。
const FUNCTION_ILLUSTRATIONS = {
  temperature: ['hotspot', '沿线温度曲线在 600 米处出现热点，从背景的 20 °C 升到 80 °C。'],
  strain: ['grating', '温度不变时，光栅压短后条纹变密，反射波长变短。拉长后条纹变疏，反射波长变长。'],
  vibration: ['vibration', '同一段光纤静止时相位差保持稳定，受到振动时，相位差随时间起伏。'],
  pressure: ['pressure', '膜片受压后向光纤端面弯曲，光学腔的间隙变小。'],
  geometry: ['geometry', '多芯光纤弯曲时，外侧纤芯受拉，内侧纤芯受压。两侧伸缩的差别反映弯曲方向。'],
  rotation: ['rotation', '同一光纤环中的两束光反向传播。光纤环转动时，两束光返回后出现相位差。'],
  chemical: ['chemical', '同一示例探针放入不同酸碱度的溶液，pH 5 时荧光弱，pH 9 时荧光强。'],
  electromagnetic: ['electromagnetic', '导体穿过磁光敏感环。电流反向时，相对于零电流的偏振旋转也反向。']
};
const METHOD_ILLUSTRATIONS = {
  grating: ['reflection', '多种波长的光进入光栅。一小段波长被选择性反射，其余波长主要透射。'],
  rayleigh: ['rayleigh', '光纤沿线的微小折射率起伏产生瑞利回波。比较两次相干回波，可找到局部扰动。'],
  raman: ['temperature', '用 20 °C 的反斯托克斯与斯托克斯回波强度比作基准，图中 80 °C 时的比值约为基准的 1.44 倍。'],
  brillouin: ['brillouin', '保持应变不变，在这个升温示例中，布里渊谱峰向更大的频移移动。'],
  interference: ['interference', '两束等振幅、同偏振的相干光叠加，同相时增强，反相时相消。'],
  'chemical-optics': ['chemical-optics', '激发光沿纤芯到达接触样品的敏感涂层，部分荧光沿光纤返回，供仪器测量。'],
  polarization: ['polarization', '磁光效应示意。线偏振光经过沿光路加有磁场的材料，偏振方向相对入射方向发生旋转。']
};

function cardIllustration(entry) {
  if (!entry) return '';
  const [file, description] = entry;
  return '<span class="card-illustration"><img src="optics/' + file + '.svg" width="360" height="196" alt="' +
    description + '" decoding="async"></span>';
}
function functionIllustration(id) {
  return cardIllustration(Object.hasOwn(FUNCTION_ILLUSTRATIONS, id) ? FUNCTION_ILLUSTRATIONS[id] : null);
}
function methodIllustration(id) {
  return cardIllustration(Object.hasOwn(METHOD_ILLUSTRATIONS, id) ? METHOD_ILLUSTRATIONS[id] : null);
}
