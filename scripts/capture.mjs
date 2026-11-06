import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT='docs/screenshots'; fs.mkdirSync(OUT,{recursive:true});
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--hide-scrollbars']});
const page=await browser.newPage();
await page.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await page.goto('http://127.0.0.1:5178/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,900));
await page.mouse.move(1430,980);
await page.screenshot({path:OUT+'/home.png',fullPage:true});
await page.screenshot({path:OUT+'/home-hero.png'});
// editor
await page.setViewport({width:1600,height:1000,deviceScaleFactor:1});
await page.goto('http://127.0.0.1:5178/app/p_aae20d6affac',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,900));
await page.mouse.move(1580,980);
await page.screenshot({path:OUT+'/editor.png'});
// quote editor
await page.evaluate(()=>document.querySelectorAll('.thumb')[7]?.click());
await page.mouse.move(1580,980);
await new Promise(r=>setTimeout(r,350));
await page.screenshot({path:OUT+'/editor-quote.png'});
// presenter slide 4
await page.evaluate(()=>document.querySelectorAll('.thumb')[3]?.click());
await new Promise(r=>setTimeout(r,250));
await page.evaluate(()=>{const b=[...document.querySelectorAll('.ed-ghost')].find(x=>x.textContent.includes('放映'));b.click()});
await new Promise(r=>setTimeout(r,500));
await page.screenshot({path:OUT+'/presenter.png'});
await page.keyboard.press('Escape');
// settings
await page.goto('http://127.0.0.1:5178/',{waitUntil:'networkidle0'});
await page.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await new Promise(r=>setTimeout(r,400));
await page.click('.settings-btn');
await new Promise(r=>setTimeout(r,400));
await page.screenshot({path:OUT+'/settings.png'});
await page.keyboard.press('Escape');
// mobile, load directly at final viewport (avoids headless fullPage transform artifacts)
await page.setViewport({width:390,height:844,deviceScaleFactor:1});
await page.goto('http://127.0.0.1:5178/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,900));
await page.screenshot({path:OUT+'/mobile-home.png',fullPage:true});
console.log('captured');
await browser.close();
process.exit(0);
