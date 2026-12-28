/* 织物工坊 — 场景预设 (CLOTH_PRESETS)
 * 与 02_assets/presets/*.json 一一对应（由 tools/gen_presets.mjs 生成并校验）。
 * 纯数据 + 少量纯函数，所有数值确定性可复现。
 */
(function (global) {
  'use strict';

  const PRESETS = {
    flag: {
      id: 'flag',
      name: '旗帜',
      en: 'FLAG',
      subtitle: '风场中的横幅',
      cols: 64,
      rows: 40,
      spacing: 11.2,
      originX: 168,
      originY: 150,
      arch: 0,
      pin: { type: 'leftColumn' },
      gravity: 240,
      wind: 330,
      windFreq: 0.55,
      friction: 0.996,
      iterations: 4,
      tearRatio: 1.8,
      tearing: false,
      description: '左侧整列钉在旗杆上，风场随时间起伏。观察布面波动、角部应力集中与撕裂。'
    },
    curtain: {
      id: 'curtain',
      name: '窗帘',
      en: 'CURTAIN',
      subtitle: '顶部悬挂的垂帘',
      cols: 46,
      rows: 34,
      spacing: 14,
      originX: 200,
      originY: 120,
      arch: 0,
      pin: { type: 'topEvery', every: 6 },
      gravity: 420,
      wind: 40,
      windFreq: 0.3,
      friction: 0.992,
      iterations: 4,
      tearRatio: 2.2,
      tearing: false,
      description: '顶边每隔 6 个质点钉一颗挂点，形成连续的垂褶；轻风拂过时观察褶皱传递。'
    },
    bridge: {
      id: 'bridge',
      name: '绳索桥',
      en: 'ROPE BRIDGE',
      subtitle: '两端固定的长条',
      cols: 76,
      rows: 6,
      spacing: 10.4,
      originX: 116,
      originY: 250,
      arch: 0,
      pin: { type: 'bothEnds' },
      gravity: 640,
      wind: 0,
      windFreq: 0.0,
      friction: 0.995,
      iterations: 6,
      tearRatio: 2.6,
      tearing: false,
      description: '长条两端整列固定，在重力下形成悬链线；拖动中点感受约束传递与波动。'
    },
    parachute: {
      id: 'parachute',
      name: '降落伞',
      en: 'PARACHUTE',
      subtitle: '拱形伞盖',
      cols: 48,
      rows: 30,
      spacing: 12.5,
      originX: 222,
      originY: 168,
      arch: 72,
      pin: { type: 'topRow' },
      gravity: 360,
      wind: 60,
      windFreq: 0.4,
      friction: 0.994,
      iterations: 4,
      tearRatio: 1.7,
      tearing: false,
      description: '顶行 48 个质点全部钉在拱形伞沿上，形成圆顶伞盖；捕捉气流中的呼吸式起伏。'
    }
  };

  const ORDER = ['flag', 'curtain', 'bridge', 'parachute'];

  function isPinned(preset, col, row) {
    const type = preset.pin.type;
    if (type === 'leftColumn') return col === 0;
    if (type === 'topEvery') {
      if (row !== 0) return false;
      return col % preset.pin.every === 0 || col === preset.cols - 1;
    }
    if (type === 'bothEnds') return col === 0 || col === preset.cols - 1;
    if (type === 'topRow') return row === 0;
    return false;
  }

  // 与 UI 初始参数一致：从预设里取参数默认值
  function defaults(preset) {
    return {
      gravity: preset.gravity,
      wind: preset.wind,
      windFreq: preset.windFreq,
      friction: preset.friction,
      iterations: preset.iterations,
      tearRatio: preset.tearRatio,
      tearing: preset.tearing
    };
  }

  global.CLOTH_PRESETS = PRESETS;
  global.CLOTH_PRESET_ORDER = ORDER;
  global.ClothPresetUtil = { isPinned: isPinned, defaults: defaults };
})(window);

