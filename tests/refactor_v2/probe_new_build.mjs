// Discovery only. A missing new build never falls back to the legacy artifact.
import fs from 'node:fs';import path from 'node:path';import {ROOT,treeManifest} from './lib/session.mjs';
const build=path.resolve('dist/refactor-v2'),expectedAt=process.argv.indexOf('--expected-sha'),expected=expectedAt>=0?process.argv[expectedAt+1]:null;
const result={timestamp:new Date().toISOString(),requestedRoot:build,generation:'refactor-v2',status:'WAITING_NEW_BUILD',acceptance:'NOT_RUN',dependencies:['Lead提供首关构建入口及hash','Lead同步最终地图/事件/存档契约','首关视觉与玩法由Lead审查后才扩展20关']};
if(fs.existsSync(path.join(build,'index.html'))){
  result.manifest=treeManifest(build);result.status=expected?'HASH_MISMATCH':'BUILD_FOUND_AWAITING_LEAD_HANDOFF';
  if(expected&&result.manifest.sha256===expected){result.status='BUILD_IDENTIFIED_READY_FOR_TEST';result.dependencies.shift();}
}
fs.writeFileSync(path.join(ROOT,'new_build_status.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
process.exitCode=result.status==='BUILD_IDENTIFIED_READY_FOR_TEST'?0:2;
