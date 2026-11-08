import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
const res = await page.goto('http://127.0.0.1:5178/', { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1200));
const info = await page.evaluate(() => ({
  title: document.title,
  h1: document.querySelector('.hero h1')?.innerText.replace(/\n/g, ' '),
  projects: document.querySelectorAll('.project-card').length,
  themes: document.querySelectorAll('.theme-card').length,
}));
console.log(JSON.stringify({ status: res?.status(), ...info, errors }, null, 2));
await page.screenshot({ path: '/tmp/slidecraft-health.png' });
await browser.close();
