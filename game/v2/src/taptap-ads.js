// TapTap H5 激励视频适配器（仅 TapTap 开发者平台 H5/Instant 容器内生效；移植自 v1 game/src/taptap-ads.js）
// 约束：
//   - 只在玩家主动点击免费奖励入口时调用，不自动弹广告；
//   - 只在 onClose 的 isEnded === true 时发奖；取消/失败不发奖、不关原弹窗、不阻塞游玩；
//   - 仅在宿主注入 window.tap.createRewardedVideoAd 时启用；__TAP_PLAY__ 社区版保持免费无广告；
//   - 无 SDK（本地/Web）时由 UI 用本地模拟计时替代，保持免费可玩。
export const TAPTAP_AD_CONFIG = Object.freeze({
  appId: '1230622',
  spaceId: '1065042',
  orientation: 'portrait',
});

var rewardedAd = null;
var handlersInstalled = false;
var pending = null;

function normalizeError(err) {
  var raw = err && err.errCode !== undefined ? err.errCode : (err && err.errno);
  var code = Number(raw);
  return {
    code: isFinite(code) ? code : 0,
    errMsg: (err && (err.errMsg || err.message)) || '激励视频暂不可用',
  };
}

function settle(ok, value) {
  var cur = pending;
  pending = null;
  if (!cur) return;
  if (ok) cur.resolve(value);
  else cur.reject(value);
}

function installHandlers(ad) {
  if (handlersInstalled) return;
  handlersInstalled = true;
  if (typeof ad.onClose === 'function') {
    ad.onClose(function (res) { settle(true, { isEnded: !!(res && res.isEnded === true) }); });
  }
  if (typeof ad.onError === 'function') {
    ad.onError(function (err) { settle(false, normalizeError(err)); });
  }
}

export const TapRewardAd = {
  config: TAPTAP_AD_CONFIG,
  available: function () {
    try {
      if (typeof window === 'undefined') return false;
      if (window.__TAP_PLAY__) return false; // TapTap Play 社区版要求免费无广告
      var tap = window.tap;
      return !!(tap && typeof tap.createRewardedVideoAd === 'function');
    } catch (e) {
      return false;
    }
  },
  show: function () {
    var self = this;
    return new Promise(function (resolve, reject) {
      try {
        if (!self.available()) { reject({ code: 0, errMsg: '当前环境不支持激励视频' }); return; }
        if (pending) { reject({ code: 2005, errMsg: '广告正在展示，请稍后再试' }); return; }
        if (!rewardedAd) {
          rewardedAd = window.tap.createRewardedVideoAd({
            adUnitId: TAPTAP_AD_CONFIG.spaceId,
            orientation: TAPTAP_AD_CONFIG.orientation,
          });
        }
        if (!rewardedAd) { reject({ code: 1003, errMsg: '广告组件创建失败' }); return; }
        pending = { resolve: resolve, reject: reject };
        installHandlers(rewardedAd);
        // 官方示例：先 show；若素材未就绪则 load 后再 show 一次
        Promise.resolve()
          .then(function () { return rewardedAd.show(); })
          .catch(function () {
            if (typeof rewardedAd.load !== 'function') throw new Error('ad load unavailable');
            return rewardedAd.load().then(function () { return rewardedAd.show(); });
          })
          .catch(function (err) { settle(false, normalizeError(err)); });
      } catch (err) {
        settle(false, normalizeError(err));
      }
    });
  },
};
