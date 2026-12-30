const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1280,height:900}})
page.on('pageerror',e=>console.log(e.message.slice(0,200)));page.on('console',m=>console.log(m.text().slice(0,100)))
await page.setContent(require('fs').readFileSync('index.html','utf8'))
await page.waitForTimeout(700)
console.log(await page.locator('#stats').innerText())
await page.screenshot({path:'/tmp/app.png'})
page.setDefaultTimeout(2500);await page.click("#views button:nth-child(2)");await page.click("#export");await page.click("#dest button:nth-child(2)");console.log(await page.locator("#stats").innerText());await page.click("#views button:nth-child(3)");await page.click("#compare button:first-child");await page.fill("#m","500");console.log(await page.innerText("#error"))
}finally{await browser.close()}
})()
