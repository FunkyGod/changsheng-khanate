import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {Recorder} from '../scripts/lib/report.mjs';
import {launchBrowser} from '../e2e/lib/harness.mjs';
import {runSmoke,runLayout,runModels} from '../e2e/suites/core.mjs';
import {startStaticServer,findArtifactRoot} from '../scripts/lib/static-server.mjs';
const root=findArtifactRoot(process.env.QA_ARTIFACT_ROOT),hash=()=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/game.js'))).digest('hex');
const before=hash(),browser=await launchBrowser(),server=await startStaticServer(root),rec=new Recorder('round3_current_smoke',{log:true});
try{const ctx={browser,origin:server.url,root,rec,shotsDir:'tests/screenshots/round3_current_smoke'};await runSmoke(ctx);await runLayout(ctx);await runModels(ctx)}
catch(err){rec.fail('current build smoke error',String(err.stack||err))}
finally{await browser.close();await server.close()}
const report={...rec.toJSON(),artifactRoot:root,hashBefore:before,hashAfter:hash()};report.stable=report.hashBefore===report.hashAfter;
fs.writeFileSync('tests/reports/round3_current_smoke.json',JSON.stringify(report,null,2));console.log(report.summary,report.hashBefore,report.stable);
process.exitCode=report.summary.FAIL||!report.stable?1:0;
