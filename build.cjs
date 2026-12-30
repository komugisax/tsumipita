const fs=require('fs'),icons=require('lucide'),read=f=>fs.readFileSync(f,'utf8')
const code=require('esbuild').buildSync({entryPoints:['app.js'],bundle:true,minify:true,write:false,target:'safari15'}).outputFiles[0].text
function decorate(source){return source.replace(/@([a-z][a-z0-9-]*)/g,(s,k)=>{
const icon=icons[k.replace(/(^|-)(.)/g,(_,a,b)=>b.toUpperCase())]
if(!icon)return s
return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icon.map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([a,b])=>a+'="'+b+'"').join(' ')+'/>').join('')+'</svg>'
})
}
let html=decorate(read('page.html')).replace('CODE',()=>code.replace(/(["'])@(play|pause|boxes|weight|ruler|chart-pie)\1/g,(_,q,k)=>JSON.stringify(decorate('@'+k))))
html+='<!--'+['three','lucide'].map(n=>read('node_modules/'+n+'/LICENSE')).join('\n')+'-->'
fs.writeFileSync('index.html',html)
const web=html.replace("connect-src 'none'","connect-src 'none'; worker-src 'self'; manifest-src 'self'").replace('img-src data:',"img-src 'self' data:").replace('<title>','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="small.png"><title>')
fs.writeFileSync('docs/index.html',web)
fs.writeFileSync('docs/sw.js',read('worker.js').replace('VERSION',require('crypto').createHash('sha256').update(web+read('worker.js')+read('docs/manifest.webmanifest')).digest('hex').slice(0,12)))
