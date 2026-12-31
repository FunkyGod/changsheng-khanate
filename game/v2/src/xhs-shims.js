// XHS 专用动态 import 桩：消除 ES module 分片/网络依赖（打包进主 IIFE；容器无 WebGL 与动态模块）
// 替换 terrain08-shim / jelme-draw-shim / trebuchet09-shim 三个动态 import 目标
export function terrain08() { return null; }
export function jelmeDraw() { return function () {}; }
export function trebuchet09() { return function () { return null; }; }
