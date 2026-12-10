const {chromium}=require('C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs');const assert=(v,m)=>{if(!v)throw Error(m)};
const base='http://127.0.0.1:3001/';const url=base;
(async()=>{
const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']});
const checks=[];const errors=[];const external=[];
const c=await b.newContext();const p=await c.newPage();
/* 本机安全软件会向所有浏览器页面注入脚本（环境行为，非页面发起）：验收时阻断 */
const injected=/kaspersky-labs\.com/;
await c.route(injected,r=>r.abort());
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push('console: '+m.text());});
/* 被阻断的本机安全软件注入不计入；页面若真发起外部请求仍会被记录 */
p.on('request',r=>{if(!injected.test(r.url())&&!r.url().startsWith(base)&&!r.url().startsWith('data:'))external.push(r.url());});
await p.setViewportSize({width:1440,height:1000});
await p.goto(url);await p.waitForFunction(()=>window.mLineStudy&&window.mLineStudy.inspect().cards.length===3);
await p.waitForTimeout(600);
let ins=await p.evaluate(()=>window.mLineStudy.inspect());
assert(ins.samplingReads===3,'exactly three sampling reads, got '+ins.samplingReads);
assert(ins.cards.every(cd=>cd.luminanceLength===3600),'60x60 tables');
assert(ins.path.includes('M3 20V4h4.4'),'exact M path retained');
assert(ins.widthLevels.join(',')==='0.38,1.12,2.28,3.8','four widths');
assert(await p.locator('.brand-card').count()===3,'three cards');
assert(await p.locator('img,svg').count()===0,'no img/svg elements');
const html=fs.readFileSync('public/index.html','utf8');
assert(!/blur\(|backdrop-filter/i.test(html),'no blur/backdrop-filter');
assert(!/box-shadow/i.test(html),'no box-shadow');
checks.push('3 cards, exact M path, 3 sampling reads, 60x60 tables, 4 widths, no img/svg/blur/box-shadow');
/* 悬浮视差：占位高度不变，卡片 -4，底板 +12/1 */
const slot=p.locator('.card-slot').first();const card=p.locator('.brand-card').first();
const h0=await slot.evaluate(e=>e.getBoundingClientRect().height);
const t0=await card.evaluate(e=>getComputedStyle(e).transform);
const p0=await slot.evaluate(e=>{const s=getComputedStyle(e,'::before');return [s.transform,s.opacity];});
await card.hover();await p.waitForTimeout(450);
const h1=await slot.evaluate(e=>e.getBoundingClientRect().height);
const t1=await card.evaluate(e=>getComputedStyle(e).transform);
const p1=await slot.evaluate(e=>{const s=getComputedStyle(e,'::before');return [s.transform,s.opacity];});
assert(Math.abs(h0-h1)<0.5,'slot height unchanged');
assert(t0==='none'||t0.includes('0, 0'),'rest card translate 0');
assert(t1.includes('-4'),'card lifts -4');
assert(p0[0].includes('6')&&p0[1]==='0.7','plate rest 6px/.7');
assert(p1[0].includes('12')&&p1[1]==='1','plate hover 12px/1');
checks.push('plate parallax: card -4px, plate 6->12px & .7->1, slot height constant');
/* 指针弹簧：散开后复位；检测框 <=3 且吸附整数格 */
const cb=await card.boundingBox();
await p.mouse.move(cb.x+cb.width/2,cb.y+cb.height*0.45);await p.waitForTimeout(120);
ins=await p.evaluate(()=>window.mLineStudy.inspect());
assert(ins.cards[0].springOffset>0.5,'spring scatter');
assert(ins.cards[0].regions.length>=1&&ins.cards[0].regions.length<=3,'detection regions 1..3');
assert(ins.cards[0].regions.every(r=>Number.isInteger(r.targetX)&&Number.isInteger(r.targetY)),'targets snapped to integer grid');
await p.mouse.move(10,10);await p.waitForTimeout(1400);
ins=await p.evaluate(()=>window.mLineStudy.inspect());
assert(ins.cards[0].springOffset<0.05,'spring settles');
assert(ins.samplingReads===3,'no resample after interaction');
checks.push('pointer spring scatter+settle; <=3 integer-snapped detection regions; reads stay 3');
/* 键盘聚焦显示检测框（静止模式也可） */
await p.locator('.motion-button').click();await p.waitForTimeout(200);
assert(await p.locator('.motion-button').getAttribute('aria-pressed')==='false','motion toggle aria');
await p.locator('.brand-card').nth(1).focus();await p.waitForTimeout(300);
ins=await p.evaluate(()=>window.mLineStudy.inspect());
assert(ins.playing===false,'paused');
assert(ins.cards[1].hover===1&&ins.cards[1].regions.length>=1,'focus shows detections while paused');
const f0=ins.frames;await p.waitForTimeout(500);
ins=await p.evaluate(()=>window.mLineStudy.inspect());
assert(ins.frames===f0,'paused: no continuous frames');
checks.push('motion toggle aria-pressed; keyboard focus detections; paused stops rAF');
/* DPR 1 -> 2：缓冲翻倍，采样仍 3 */
const c2=await b.newContext({deviceScaleFactor:2,viewport:{width:1440,height:1000}});await c2.route(/kaspersky-labs\.com/,r=>r.abort());const p2=await c2.newPage();
p2.on('pageerror',e=>errors.push(e.message));
await p2.goto(url);await p2.waitForFunction(()=>window.mLineStudy&&window.mLineStudy.inspect().cards.length===3);await p2.waitForTimeout(400);
const ins2=await p2.evaluate(()=>window.mLineStudy.inspect());
assert(ins2.samplingReads===3,'dpr2 reads 3');
assert(ins2.cards.every((cd,i)=>cd.backingWidth===Math.round(ins.cards[i].cssWidth*2)&&cd.backingHeight===Math.round(ins.cards[i].cssHeight*2)),'backing doubles at dpr2');
checks.push('DPR 2 doubles backing store; sampling reads remain 3');
/* 同页内单独改 DPR（CSS 尺寸不变）也要更新缓冲 */
const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:2,mobile:false});
await p.waitForTimeout(800);
const live=await p.evaluate(()=>{const cd=window.mLineStudy.inspect().cards[0];return {backing:cd.backingWidth,expect:Math.round(cd.cssWidth*devicePixelRatio),dpr:devicePixelRatio};});
assert(live.dpr===2&&live.backing===live.expect,'live DPR change updates buffer: '+JSON.stringify(live));
assert((await p.evaluate(()=>window.mLineStudy.inspect())).samplingReads===3,'live DPR change no resample');
await cdp.send('Emulation.clearDeviceMetricsOverride');await p.waitForTimeout(300);
checks.push('live DPR switch updates buffer without resampling');
/* 弹窗：打开暂停、展示精确路径、关闭恢复 */
await p.locator('[data-source="deep"]').click();await p.waitForTimeout(200);
assert(await p.locator('#source-dialog').evaluate(e=>e.open),'dialog opens');
assert((await p.locator('#source-code').innerText()).includes('M3 20V4h4.4'),'dialog shows exact path');
const fd=await p.evaluate(()=>window.mLineStudy.inspect().frames);await p.waitForTimeout(400);
assert((await p.evaluate(()=>window.mLineStudy.inspect().frames))===fd,'dialog pauses frames');
await p.locator('.close-button').click();await p.waitForTimeout(300);
assert(await p.locator('#source-dialog').evaluate(e=>!e.open),'dialog closes');
checks.push('source dialog: exact path, pause while open, close resumes');
/* 减少动态效果：默认静止 */
const c3=await b.newContext({reducedMotion:'reduce',viewport:{width:1440,height:1000}});await c3.route(/kaspersky-labs\.com/,r=>r.abort());const p3=await c3.newPage();
await p3.goto(url);await p3.waitForFunction(()=>window.mLineStudy);await p3.waitForTimeout(300);
assert(await p3.locator('.motion-button').getAttribute('aria-pressed')==='false','reduced motion default paused');
const fr=await p3.evaluate(()=>window.mLineStudy.inspect().frames);await p3.waitForTimeout(500);
assert((await p3.evaluate(()=>window.mLineStudy.inspect().frames))===fr,'reduced motion static');
checks.push('prefers-reduced-motion: default static');
/* 移动端单列 + 触控弹簧 */
const c4=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c4.route(/kaspersky-labs\.com/,r=>r.abort());const p4=await c4.newPage();
p4.on('pageerror',e=>errors.push(e.message));
await p4.goto(url);await p4.waitForFunction(()=>window.mLineStudy);await p4.waitForTimeout(400);
const cols=await p4.locator('.cards').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
assert(cols===1,'single column on mobile');
const tb=await p4.locator('.brand-card').first().boundingBox();
const cdp4=await c4.newCDPSession(p4);
await cdp4.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tb.x+tb.width/2,y:tb.y+tb.height*0.45}]});
await p4.waitForTimeout(150);
const ins4=await p4.evaluate(()=>window.mLineStudy.inspect());
assert(ins4.cards[0].springOffset>0.2,'touch spring feedback');
await cdp4.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
await p4.waitForURL(u=>u.pathname.endsWith('profile.html'),{timeout:5000});
checks.push('mobile single column; touch spring feedback; tap navigates');
await p4.goto(url);await p4.waitForFunction(()=>window.mLineStudy);await p4.waitForTimeout(500);
await p4.screenshot({path:'qa/mline-mobile.png',fullPage:true});
/* 桌面截图（含聚焦检测框） */
await p.locator('.brand-card').first().focus();await p.waitForTimeout(400);
await p.screenshot({path:'qa/mline-desktop.png',fullPage:true});
/* 整卡跳转：三卡分别进入简介/作品/生活；回车可跳；来源按钮不跳 */
const targets=['profile.html','works.html','life.html'];
for(let i=0;i<3;i++){
  await p.goto(url);await p.waitForFunction(()=>window.mLineStudy);await p.waitForTimeout(300);
  await p.locator('.brand-card').nth(i).click({position:{x:60,y:120}});
  await p.waitForURL(u=>u.pathname.endsWith(targets[i]),{timeout:5000});
  const back=await p.locator('.back, .wordmark, .top .back, .sketch-btn').first().getAttribute('href');
  assert(back&&back.includes('index.html'),'subpage back link '+targets[i]);
}
await p.goto(url);await p.waitForFunction(()=>window.mLineStudy);await p.waitForTimeout(300);
await p.locator('.brand-card').first().focus();await p.keyboard.press('Enter');
await p.waitForURL(u=>u.pathname.endsWith('profile.html'),{timeout:5000});
await p.goto(url);await p.waitForFunction(()=>window.mLineStudy);await p.waitForTimeout(300);
await p.locator('[data-source="paper"]').click();await p.waitForTimeout(250);
assert(await p.locator('#source-dialog').evaluate(e=>e.open),'source button still opens dialog');
assert(new URL(p.url()).pathname==='/'||new URL(p.url()).pathname.endsWith('/index.html'),'source click does not navigate');
await p.locator('.close-button').click();
checks.push('card click navigates to profile/works/life; Enter navigates; source button stays');
/* 子页内容照搬主页 */
await p.goto(base+'profile.html');
for(const t of ['朱荣鹏','毛婆婆','控制工程','山东科技大学','倒立摆','12','前 10%','随机森林'])assert((await p.locator('body').innerText()).includes(t),'profile copy: '+t);
assert(!(await p.locator('body').innerText()).includes('18863138649'),'no phone on public page');
assert(!(await p.locator('body').innerText()).includes('zhudacongming'),'no email on public page');
await p.goto(base+'works.html');
for(const t of ['小小作品。','大大的好奇。','动态视觉实验室','今日灵感盲盒'])assert((await p.locator('body').innerText()).includes(t),'works copy: '+t);
assert(await p.locator('a.cmd[href="./visual-lab.html"]').count()===1,'works lab link');
assert(await p.locator('a.cmd[href="./projects/daily-spark/index.html"]').count()===1,'works spark link');
for(const w of ['gargantua','rainy-convenience']){
  assert(await p.locator('a.cmd[href="./works/'+w+'.html"]').count()===1,'works 3d link '+w);
  await p.goto(base+'works/'+w+'.html');await p.waitForTimeout(2500);
  assert((await p.title()).length>0,'3d page loads '+w);
  await p.goto(base+'works.html');await p.waitForTimeout(300);
}
await p.goto(base+'life.html');
for(const t of ['保持向前，','也在屏幕之外。','跑步','骑车','健身','名场面','梗贴纸','想玩清单','耶巴蒂','强风吹拂'])assert((await p.locator('body').innerText()).includes(t),'life copy: '+t);
checks.push('subpages carry original homepage copy and working links');
assert(!/src\s*=\s*["']https?:|href\s*=\s*["']https?:|@import|url\(https?:/i.test(html),'file contains no external references');
assert(external.length===0,'no page-initiated external requests: '+external.join(','));
assert(errors.length===0,'no console/page errors: '+errors.join('|'));
checks.push('no external requests; no console errors');
fs.writeFileSync('qa/mline-results.json',JSON.stringify({checks,errors,external},null,2));
console.log({checks,errors,external});
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
