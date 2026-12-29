// TapTap H5 激励视频广告适配器（仅 TapTap 开发者平台 H5 / Instant 容器内生效）
// 官方文档：
//   https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/ad/rewarded-video-ad/
//   https://developer.taptap.cn/minigameapidoc/dev/api/ad/tap.createRewardedVideoAd/
// 配置来源：taptap-cli game-service ad-config get（app 1230622，status=active，selected_space_id=1065042，orientation=1 竖屏）
// 约束：
//   - 只在玩家主动点击免费奖励入口时调用，不自动弹广告；
//   - 只在 onClose 的 isEnded === true 时发奖；
//   - 加载/展示失败或中途关闭都只提示，不阻塞正常游玩；
//   - H5 可省略 adUnitId，这里仍传入当前版本选中的竖屏广告位 ID 与 orientation 以匹配线上配置。
export const TAPTAP_AD_CONFIG = Object.freeze({
  appId: '1230622',
  spaceId: '1065042',
  orientation: 'portrait',
});

let rewardedAd = null;
let handlersInstalled = false;
let pending = null;

function normalizeError(err) {
  const raw = err && err.errCode !== undefined ? err.errCode : (err && err.errno);
  const code = Number(raw);
  return {
    code: Number.isFinite(code) ? code : 0,
    errMsg: (err && (err.errMsg || err.message)) || '激励视频暂不可用',
  };
}

function settle(ok, value) {
  const cur = pending;
  pending = null;
  if (!cur) return;
  if (ok) cur.resolve(value);
  else cur.reject(value);
}

function installHandlers(ad) {
  if (handlersInstalled) return;
  handlersInstalled = true;
  if (typeof ad.onClose === 'function') {
    ad.onClose((res) => settle(true, { isEnded: !!(res && res.isEnded === true) }));
  }
  if (typeof ad.onError === 'function') {
    ad.onError((err) => settle(false, normalizeError(err)));
  }
}

export const TapRewardAd = {
  config: TAPTAP_AD_CONFIG,
  available() {
    try {
      if (typeof window === 'undefined') return false;
      if (window.__TAP_PLAY__) return false; // TapTap Play 社区版要求免费无广告
      const tap = window.tap;
      return !!(tap && typeof tap.createRewardedVideoAd === 'function');
    } catch (e) {
      return false;
    }
  },
  show() {
    return new Promise((resolve, reject) => {
      try {
        if (!TapRewardAd.available()) { reject({ code: 0, errMsg: '当前环境不支持激励视频' }); return; }
        if (pending) { reject({ code: 2005, errMsg: '广告正在展示，请稍后再试' }); return; }
        if (!rewardedAd) {
          rewardedAd = window.tap.createRewardedVideoAd({
            adUnitId: TAPTAP_AD_CONFIG.spaceId,
            orientation: TAPTAP_AD_CONFIG.orientation,
          });
        }
        if (!rewardedAd) { reject({ code: 1003, errMsg: '广告组件创建失败' }); return; }
        pending = { resolve, reject };
        installHandlers(rewardedAd);
        // 官方示例：先 show；若素材未就绪则 load 后再 show 一次
        Promise.resolve()
          .then(() => rewardedAd.show())
          .catch(() => {
            if (typeof rewardedAd.load !== 'function') throw new Error('ad load unavailable');
            return rewardedAd.load().then(() => rewardedAd.show());
          })
          .catch((err) => settle(false, normalizeError(err)));
      } catch (err) {
        settle(false, normalizeError(err));
      }
    });
  },
};
