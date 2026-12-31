// XHS 目标 GLTFLoader 桩：小红书小工具容器无 WebGL/GLB 运行时，此桩令 scene.js 可构建；
// 单位渲染由降级档（?lowfx=1 Canvas 精灵图集）承接——构建期自动注入 lowfx 默认开启。
import { Object3D } from 'three';

export class GLTFLoader {
  load(url, onLoad, onProgress, onError) {
    const err = new Error('GLB runtime unavailable in this container (xhs stub)');
    if (onError) onError(err);
  }
  loadAsync(url) { return Promise.reject(new Error('GLB runtime unavailable in this container (xhs stub)')); }
  parse() { return null; }
}
export { Object3D };
