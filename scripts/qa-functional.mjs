import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const BASE='http://127.0.0.1:5178';
const CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DL='/tmp/sc-qa-dl';
fs.rmSync(DL,{recursive:true,force:true}); fs.mkdirSync(DL,{recursive:true});
const browser=await puppeteer.launch({executablePath:CHROME,headless:'new',args:['--no-sandbox','--disable-gpu','--hide-scrollbars']});
const page=await browser.newPage();
await page.setViewport({width:1600,height:1000,deviceScaleFactor:1});
const errors=[]; page.on('pageerror',e=>errors.push('PAGEERROR '+e.message)); page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text())});
const log=(...a)=>console.log(...a);

await page.goto(BASE+'/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,500));
await page.click('.topic-box textarea');
await page.type('.topic-box textarea','测试：大学课堂里的 AI');
await page.click('.generate-btn');
await page.waitForSelector('.gen-overlay');
await page.waitForSelector('.gen-overlay.done',{timeout:30000});
await page.waitForFunction(()=>location.pathname.startsWith('/app/'),{timeout:15000});
await new Promise(r=>setTimeout(r,1200));
const projectId=page.url().split('/app/')[1];
log('project',projectId);
log('slides',await page.$$eval('.thumb',els=>els.length));

// switch to bullet slide 4
await page.evaluate(()=>document.querySelectorAll('.thumb')[3]?.click());
await new Promise(r=>setTimeout(r,300));
const original=await page.$eval('.canvas .s-title-main',el=>el.textContent);
log('original',original);

// select all within the contenteditable using a DOM range, then type
await page.evaluate(()=>{
  const el=document.querySelector('.canvas .s-title-main');
  el.focus();
  const r=document.createRange(); r.selectNodeContents(el);
  const s=getSelection(); s.removeAllRanges(); s.addRange(r);
});
await page.keyboard.type('课堂正在被重新定义');
await page.mouse.click(900,950);
await new Promise(r=>setTimeout(r,1500));
const edited=await page.$eval('.canvas .s-title-main',el=>el.textContent);
log('edited',edited);

// undo / redo
const undoBtn=await page.$('.ed-history .ed-icon');
await undoBtn.click();
await new Promise(r=>setTimeout(r,400));
log('undo',await page.$eval('.canvas .s-title-main',el=>el.textContent));
const redoBtns=await page.$$('.ed-history .ed-icon');
await redoBtns[1].click();
await new Promise(r=>setTimeout(r,400));
log('redo',await page.$eval('.canvas .s-title-main',el=>el.textContent));

// layout switch to stats through inspector
await page.evaluate(()=>{
  const b=[...document.querySelectorAll('.layout-btn')].find(x=>x.textContent.includes('数据')); b.click();
});
await new Promise(r=>setTimeout(r,500));
log('stats-cards',await page.$$eval('.canvas .s-stat-card',els=>els.length));
log('metric-inputs',await page.$$eval('.metric-editor',els=>els.length));

// note assist
await page.evaluate(()=>{const t=[...document.querySelectorAll('.ins-tabs button')].find(x=>x.textContent.includes('备注'));t.click()});
await new Promise(r=>setTimeout(r,250));
const noteBtn=await page.$('.ai-generate-note');
await noteBtn.click();
await new Promise(r=>setTimeout(r,900));
const note=await page.$eval('.notes-input',el=>el.value);
log('note-length',note.length);

// reload and verify persisted deck(title changed / stats)
await page.reload({waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,900));
await page.evaluate(()=>document.querySelectorAll('.thumb')[3]?.click());
await new Promise(r=>setTimeout(r,350));
log('after-reload',await page.$eval('.canvas .slide',el=>el.className));
const api=await page.evaluate(async id=>{const r=await fetch('/api/projects/'+id);const d=await r.json();return {title:d.project.deck.slides[3].title,layout:d.project.deck.slides[3].layout,note:!!d.project.deck.slides[3].note}},projectId);
log('api',JSON.stringify(api));

// presenter open/close
await page.evaluate(()=>{const b=[...document.querySelectorAll('.ed-ghost')].find(x=>x.textContent.includes('放映'));b.click()});
await new Promise(r=>setTimeout(r,350));
log('presenter',await page.$eval('.presenter',el=>!!el));
await page.keyboard.press('ArrowRight');
await page.keyboard.press('Escape');
await new Promise(r=>setTimeout(r,250));

// export
const client=await page.createCDPSession();
await client.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:DL});
await page.click('.ed-export');
await new Promise(r=>setTimeout(r,3000));
const files=fs.readdirSync(DL).filter(f=>f.endsWith('.pptx'));
log('downloads',files);
log('errors',errors);
// cleanup generated test project
await fetch('http://127.0.0.1:8787/api/projects/'+projectId,{method:'DELETE'});
await browser.close();
