// TapTap Play 社区版（免费无广告）构建使用的广告适配器存根：不包含任何广告 SDK 调用。
export const TAPTAP_AD_CONFIG = Object.freeze({ appId: '', spaceId: '', orientation: 'portrait' });
export const TapRewardAd = {
  config: TAPTAP_AD_CONFIG,
  available() { return false; },
  show() { return Promise.reject({ code: 0, errMsg: '当前环境不支持激励视频' }); },
};
