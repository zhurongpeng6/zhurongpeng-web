const {chromium}=require('C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');const fs=require('fs');const assert=(v,m)=>{if(!v)throw Error(m)};const base='http://127.0.0.1:3001/';
(async()=>{const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']});const c=await b.newContext();const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));const checks=[];
await p.setViewportSize({width:1440,height:1000});await p.goto(base);await p.waitForFunction(()=>document.querySelector('canvas').dataset.ready==='true');await p.waitForTimeout(400);
assert(await p.evaluate(()=>document.documentElement.classList.contains('glass-refract')),'refraction on by default in Chromium');
assert(await p.locator('#glassDock').evaluate(e=>getComputedStyle(e).backdropFilter.includes('url(')),'dock svg displacement');
assert(await p.locator('#glassDock').evaluate(e=>e.classList.contains('on-light')),'dock tinted on paper at top');
await p.evaluate(()=>scrollTo({top:450,behavior:'instant'}));await p.waitForTimeout(300);
assert(await p.locator('#glassDock').evaluate(e=>!e.classList.contains('on-light')),'dock clear over hero scene');
await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(300);
checks.push('default SVG edge refraction; scene-aware dock tint');
/* 按压压缩与释放回弹 */
const dock=p.locator('#glassDock');const box=await dock.boundingBox();
await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.waitForTimeout(150);
assert(await dock.evaluate(e=>e.classList.contains('is-pressed')),'press class');
const pressed=await dock.evaluate(e=>getComputedStyle(e).scale);assert(pressed.startsWith('0.96'),'press compression '+pressed);
await p.mouse.up();await p.waitForTimeout(500);
assert(await dock.evaluate(e=>!e.classList.contains('is-pressed')&&['1','none'].includes(getComputedStyle(e).scale)),'settle back');
checks.push('110ms press compression and ~420ms settle');
/* 拖动选中片跟手，释放后进入所选章节 */
await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+150,box.y+box.height/2,{steps:8});await p.waitForTimeout(80);
assert(await dock.evaluate(e=>e.classList.contains('is-dragging')),'drag stretch class');
const activeDuringDrag=await dock.evaluate(e=>[...e.querySelectorAll('nav a')].findIndex(a=>a.classList.contains('is-active')));assert(activeDuringDrag>0,'indicator follows drag');
await p.mouse.up();await p.waitForTimeout(900);
assert(await p.evaluate(()=>['#about','#learning','#projects','#life'].includes(location.hash)),'drag release navigates');
assert(await dock.evaluate(e=>!e.classList.contains('is-dragging')),'drag settled');
checks.push('drag moves selected segment and release springs into section');
/* 亮纸面着色切换 + 清透按钮折射 */
await p.evaluate(()=>{const r=document.getElementById('projects').getBoundingClientRect();scrollTo({top:scrollY+r.bottom-880,behavior:'instant'});});await p.waitForTimeout(400);
assert(await dock.evaluate(e=>e.classList.contains('on-light')),'dock tinted on paper');
await p.locator('#projects').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
assert(await dock.evaluate(e=>!e.classList.contains('on-light')),'dock clear over dark scene');
assert(await p.locator('.glass-cta').first().evaluate(e=>getComputedStyle(e).backdropFilter.includes('url(')),'cta svg displacement');
await p.screenshot({path:'qa/glass-dark.png'});
checks.push('light/dark scene adaptation and clear CTA refraction');
/* 着色玻璃菜单：键盘打开、方向键、Esc */
await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(400);
await p.locator('#menuTrigger').click();await p.waitForTimeout(250);
assert(await p.locator('#siteMenu').evaluate(e=>!e.hidden&&getComputedStyle(e).backdropFilter.includes('url(')),'menu refraction when open');
assert(await p.evaluate(()=>document.activeElement.getAttribute('href')==='#about'),'menu focus first row');
await p.keyboard.press('ArrowDown');assert(await p.evaluate(()=>document.activeElement.getAttribute('href')==='#learning'),'arrow key nav');
await p.keyboard.press('Escape');assert(await p.locator('#siteMenu').evaluate(e=>e.hidden),'esc closes');
assert(await p.evaluate(()=>document.activeElement.id==='menuTrigger'),'focus returns to trigger');
checks.push('tinted menu keyboard open/arrow/esc and focus return');
/* 清透/磨砂同位置对比截图 */
await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(400);
await p.screenshot({path:'qa/glass-refract.png'});
await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(300);
assert(await p.evaluate(()=>!document.documentElement.classList.contains('glass-refract')),'reduce disables refraction');
assert(await p.locator('#glassDock').evaluate(e=>getComputedStyle(e).backdropFilter.includes('blur')),'frosted fallback keeps blur');
await p.screenshot({path:'qa/glass-frosted.png'});
await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForTimeout(300);
assert(await p.evaluate(()=>document.documentElement.classList.contains('glass-refract')),'refraction restored');
checks.push('clear/frosted same-position comparison; reduced-motion fallback and restore');
/* 移动端底栏可触与点按 */
const mobile=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const mp=await mobile.newPage();await mp.goto(base);await mp.waitForTimeout(700);
const db=await mp.locator('#glassDock').boundingBox();assert(db.height>=56&&db.y+db.height<=844,'dock reachable on mobile');
await mp.locator('.glass-dock nav a[href="#life"]').tap();await mp.waitForTimeout(900);
assert(await mp.evaluate(()=>location.hash==='#life'),'mobile dock tap navigates');
checks.push('mobile capsule dock tap navigation');
assert(!errors.length,errors.join('\n'));fs.writeFileSync('qa/glass-results.json',JSON.stringify({checks,errors},null,2));console.log({checks,errors});await b.close();})().catch(e=>{console.error(e);process.exit(1)});
