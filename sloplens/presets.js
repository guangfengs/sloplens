/*
 * SlopLens 阈值与常量（单一来源）
 * ------------------------------------------------------------------
 * 这些数以前抄在三个地方：content.js（真正用的）、test/run.mjs（回归用的）、
 * tools/calibrate.mjs（对比现状用的）。三处各改各的，迟早会漂——
 * 而且是那种「测试还在跑、但跑的不是线上那套阈值」的漂，最难发现。
 *
 * 现在只有这一份：浏览器侧当 content script 加载，Node 侧直接 import。
 *
 * 规矩不变：阈值不因为「看着不顺」而改。
 *   改之前：node tools/calibrate.mjs <samples.json> --background <diag.json>
 *   改之后：node sloplens/test/run.mjs 必须仍然满足「真人折叠 = 0」
 */
(function (global) {
  'use strict';

  // foldSpec = 折叠的第二道闸：具体信息必须 ≤ 这个数，否则只标记不折叠。
  // t0-2 之前写死在 tierOf 里（35）；做成字段是为了让 tools/calibrate.mjs
  // 能用你自己的标注数据把这三个数一起标出来，标完直接贴回来。
  const PRESETS = {
    low: { high: 78, mid: 58, foldSpec: 35 }, // 保守：少标
    mid: { high: 70, mid: 45, foldSpec: 35 }, // 默认
    hi:  { high: 62, mid: 35, foldSpec: 35 }, // 激进：多标
  };

  // 低信息角标：具体信息 ≤ 阈值才灰标。
  // 这是「内容密度」，不是「是不是 AI」——真人写的空话也在这里，所以它永不折叠。
  //
  // 阈值做成三档，因为「多少算没料」因人而异，而且这个数只能靠标注数据标定：
  //   strict 15 只标最空的 / mid 30 默认 / loose 45 想大面积过滤用
  // 20 那个初值在实际 feed 上一条都没触发，所以默认放到 30。
  const LOW_SPEC_LEVELS = { strict: 15, mid: 30, loose: 45 };

  // 太短的不判，避免胡说。中文推文普遍短，25 会漏掉一大片。
  const MIN_LEN = 16;

  const api = { PRESETS, LOW_SPEC_LEVELS, MIN_LEN };
  global.SlopLensPresets = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
