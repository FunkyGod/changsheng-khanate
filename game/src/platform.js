// 平台适配层：Web / 抖音小站 / 小红书小工具 / TapTap 开发者平台 H5 / TapTap Play
import { TapRewardAd } from './taptap-ads.js';

export const Platform = {
  name: 'web',
  dy: null,
  isTapPlay: false,
  ready: false,
  rewardReady: false,
  xhsRewardChecked: false,
  detect() {
    this.isTapPlay = false;
    try {
      if (typeof window !== 'undefined') {
        if (window.__TAP_PLAY__) { this.name = 'web'; this.isTapPlay = true; }
        else if (window.dy && (window.dy.canIUse || window.dy.safeArea || window.dy.share)) { this.name = 'douyin'; this.dy = window.dy; }
        else if ((window.xhs && window.xhs.miniTool) || window.__XHS_MINIAPP__ || (/mini/i.test(navigator.userAgent || '') && window.__isMiniTool)) { this.name = 'xiaohongshu'; }
        else if (__TAPTAP_ADS__ && window.tap && (TapRewardAd.available() || typeof window.tap.login === 'function' || typeof window.tap.showToast === 'function')) { this.name = 'taptap'; }
        else if (window.__TAPTAP_MINI_GAME__ || (window.tt && window.tt.miniGame)) { this.name = 'taptap'; }
        else if (window.tt) { this.name = 'douyin'; }
      }
    } catch (e) {}
    try {
      const q = new URLSearchParams((typeof location !== 'undefined' && location.search) || '');
      if (q.get('platform')) this.name = q.get('platform');
    } catch (e) {}
    this.ready = true;
    return this.name;
  },
  safeArea() {
    if (this.dy && typeof this.dy.getSafeArea === 'function') {
      try { return this.dy.getSafeArea(); } catch (e) {}
    }
    return null;
  },
  init() {
    this.detect();
    if (this.name === 'xiaohongshu') this.refreshXhsReward();
    if (this.name === 'douyin' && this.dy) {
      try {
        if (typeof this.dy.onShow === 'function') this.dy.onShow(() => { window.dispatchEvent(new CustomEvent('app-resume')); });
        if (typeof this.dy.onHide === 'function') this.dy.onHide(() => { window.dispatchEvent(new CustomEvent('app-pause')); });
      } catch (e) {}
    }
  },
  // 小红书自愿赞赏：仅在发布配置已开启赞赏（submit rewardAbility.rewardEnabled=true）且客户端 9.53.3+ 时展示入口
  // 发布配置开关与客户端版本双重校验；低于 9.53.3 或环境不注入 xhs.miniTool 时入口保持隐藏
  async refreshXhsReward() {
    try {
      const xhs = (typeof window !== 'undefined') && window.xhs;
      const mt = xhs && xhs.miniTool;
      if (!mt || typeof mt.rewardAuthor !== 'function') { this.rewardReady = false; this.xhsRewardChecked = true; return; }
      let buildVersion = Number(xhs.launchOptions && xhs.launchOptions.miniToolEnv && xhs.launchOptions.miniToolEnv.buildVersion) || 0;
      if (!buildVersion && typeof mt.getLaunchOptions === 'function') {
        try {
          const lo = await mt.getLaunchOptions();
          buildVersion = Number(lo && lo.miniToolEnv && lo.miniToolEnv.buildVersion) || 0;
        } catch (e2) {}
      }
      const clientVer = Math.floor(buildVersion / 1000);
      this.rewardReady = clientVer >= 9533;
    } catch (e) {
      this.rewardReady = false;
    }
    this.xhsRewardChecked = true;
    try { window.dispatchEvent(new CustomEvent('xhs-reward-ready')); } catch (e3) {}
  },
  async requestXhsReward() {
    try {
      const xhs = (typeof window !== 'undefined') && window.xhs;
      const mt = xhs && xhs.miniTool;
      if (!this.rewardReady || !mt || typeof mt.rewardAuthor !== 'function') return { ok: false, errMsg: '当前版本暂不支持赞赏' };
      await mt.rewardAuthor();
      return { ok: true };
    } catch (err) {
      return { ok: false, errMsg: (err && err.errMsg) || '当前暂不支持赞赏' };
    }
  },
  // 激励视频：仅玩家主动点击免费奖励入口时调用；平台不支持时由 UI 以本地模拟计时替代，确保无强制广告与离线可玩
  requestRewardAd(slot, onDone, onCancel) {
    let handled = false;
    try {
      // TapTap 开发者平台 H5/Instant：官方 tap.createRewardedVideoAd，onClose.isEnded===true 才发奖
      if (__TAPTAP_ADS__ && this.name === 'taptap' && !this.isTapPlay && TapRewardAd.available()) {
        TapRewardAd.show().then((res) => {
          if (handled) return; handled = true;
          if (res && res.isEnded) onDone && onDone();
          else onCancel && onCancel({ reason: 'cancel' });
        }).catch((err) => {
          if (handled) return; handled = true;
          onCancel && onCancel({ reason: 'error', code: err && err.code, errMsg: err && err.errMsg });
        });
        return true;
      }
      if (!__NO_AD_SDK__ && this.dy && typeof this.dy.createRewardedVideoAd === 'function') {
        const ad = this.dy.createRewardedVideoAd({ adUnitId: slot });
        const close = (res) => {
          if (handled) return; handled = true;
          if (res && res.isEnded) onDone && onDone(); else onCancel && onCancel();
        };
        ad.onClose && ad.onClose(close);
        ad.onError && ad.onError(() => { if (!handled) { handled = true; onCancel && onCancel(); } });
        ad.load && ad.load().then(() => ad.show()).catch(() => { handled = true; onCancel && onCancel(); });
        return true;
      }
    } catch (e) {}
    return false;
  },
  share(title, text, query) {
    try {
      if (this.dy && typeof this.dy.shareAppMessage === 'function') {
        this.dy.shareAppMessage({ title, desc: text, query: query || '' });
        return true;
      }
    } catch (e) {}
    return false;
  },
  vibrate(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  },
};
