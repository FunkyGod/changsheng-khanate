// 抖音小站门户 SSR 恢复轻量探测（零 token）
// 现象：门户 SSR 布局为 null 时 /doubridge/portal 只剩页脚。
// exit 0 = 放行本轮；exit 2 = 跳过本轮。
const DEADLINE = Date.parse('2027-01-01T08:00:00+08:00');
const URL_ = 'https://creator.douyin.com/doubridge/portal?task_id=7725365241399511851';
const ac = new AbortController();
const timer = setTimeout(() => ac.abort(), 12000);
try {
  const r = await fetch(URL_, {
    signal: ac.signal,
    redirect: 'manual',
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
  });
  clearTimeout(timer);
  const status = r.status;
  let html = '';
  try { html = await r.text(); } catch (e) { html = ''; }
  // 到期后至少放行一轮，让 agent 做 blocked 回报与调度清理
  if (Date.now() >= DEADLINE) {
    console.error('[douyin-v2-portal] past deadline, allow one final round; status ' + status + ', ' + html.length + ' bytes');
    console.log('CINDY_PRECHECK_OK');
    process.exit(0);
  }
  const stillFailing = status === 200 && /"layout":null/.test(html);
  const loginRedirect = status >= 300 && status < 400;
  if (stillFailing) {
    console.error('[douyin-v2-portal] still failing: SSR layout=null, status ' + status + ', ' + html.length + ' bytes');
    console.log('CINDY_PRECHECK_OK');
    process.exit(2);
  }
  if (status !== 200 && !loginRedirect) {
    console.error('[douyin-v2-portal] unexpected status ' + status + ', skip this round');
    process.exit(2);
  }
  console.error('[douyin-v2-portal] looks recovered: status ' + status + ', layout-null? ' + /"layout":null/.test(html));
  console.log('CINDY_PRECHECK_OK');
  process.exit(0);
} catch (e) {
  clearTimeout(timer);
  console.error('[douyin-v2-portal] probe error, skip this round: ' + (e && e.message ? e.message : e));
  process.exit(2);
}
