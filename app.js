import {plans,layout} from './pack.mjs'
import {setup} from './scene.js'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas')
let scene
try{scene=setup(canvas)}catch(e){console.warn(e);$('views').firstChild.disabled=true}
let unit=1,p=true,view=scene?0:1,q,list,plan,cells,timer,current=0
const labels={W:'幅',D:'奥行',H:'内寸高さ',t:'厚み',b:'本体重量',w:'幅',d:'奥行',h:'高さ',m:'重量',g:'箱の間隔',order:'出荷数'}
const defaults={W:1100,D:1100,t:140,b:20,w:350,d:260,h:300,m:8,g:0,order:100,H:600}
let sizes=[{W:700,D:530,H:600},defaults]
const dim=id=>!['m','b','order'].includes(id)
function fields(target,ids,data){
 $(target).innerHTML=ids.map(id=>'<label>'+(!p&&['W','D'].includes(id)?'内寸':'')+labels[id]+'<span class="field"><input type="number" step="any" inputmode="decimal" id="'+id+'" value="'+(data[id]/(dim(id)?unit:1))+'"><span class="suffix">'+(dim(id)?unit===1?'mm':'cm':id==='order'?'個':'kg')+'</span></span></label>').join('')
}
function active(id,n){Array.from($(id).children).forEach((b,i)=>b.classList.toggle('on',i===n))}
function form(data){
 fields('container',p?['W','D','t','b']:['W','D','H'],data)
 fields('boxes',['w','d','h','m'],data);fields('more',['g','order'],data)
 $('checks').hidden=!p
 $('limits').textContent='500 kg 未満'+(p?'　 /　160 cm 以下':'　 /　内寸高さまで')
 active('units',unit===1?0:1);active('dest',p?0:1)
}
function read(){
 const data={}
 for(const id in labels)if($(id)){
  let v=$(id).valueAsNumber*(dim(id)?unit:1)
  data[id]=Number.isFinite(v)?+v.toFixed(8):NaN
 }
 for(const k of ['load','base','align'])data[k]=$(k).checked
 return {...data,p}
}
function validate(data){
 const out={...data}
 for(const id of [...(data.p?'WDtb':'WDH'),'w','d','h','m','g','order']){
  const factor=['m','b'].includes(id)?1000:1,v=data[id]*factor
  if(typeof data[id]!=='number'||!Number.isFinite(v)||Math.abs(v-Math.round(v))>1e-7||v<('tbg'.includes(id)?0:1)||v>(id==='order'?1e9:factor===1?100000:1e7))throw Error(labels[id]+'を確認してください（寸法は1mm、重量は1g単位）')
  out[id]=Math.round(v)
 }
 if(data.p)out.H=1600
 return out
}
function tabs(id,fn){Array.from($(id).children).forEach((b,i)=>b.onclick=()=>fn(i))}
tabs('units',i=>{let data=read();unit=i?10:1;form(data);calculate()})
tabs('dest',i=>{const data=read();sizes[+p]={W:data.W,D:data.D,H:data.H,t:data.t,b:data.b};p=!i;form({...data,...sizes[+p]});calculate()})
tabs('views',i=>{view=i;display()})
function calculate(){
 stop()
 try{
  q=validate(read());list=plans(q)
  $('method').innerHTML=list.map((a,i)=>'<option>'+a.name+(i?'':'（推奨）')+'</option>').join('')
  $('viewer').hidden=$('stats').hidden=false
  $('error').hidden=true;$('print').disabled=false
  choose(0)
 }catch(e){
  $('viewer').hidden=$('stats').hidden=$('print').disabled=true
  $('paper').innerHTML='';$('error').hidden=false;$('error').textContent=e.message
 }
}
function choose(i){
 plan=list[i];cells=layout(plan,q);$('method').selectedIndex=i
 $('layer').innerHTML='<option>全段（'+plan.layers+'段）</option>'+Array.from({length:plan.layers},(_,j)=>'<option>'+(j+1)+'段目</option>').join('')
 scene?.build(q,plan,cells)
 const {total,size,layers,tare}=plan,{W,D,w,d,h,m,b,t,H,base,load,order}=q
 const weight=(total*m+tare)/1000,height=layers*h+(p&&base?t:0),area=w*d*size/W/D*100,volume=total*w*d*h/W/D/(H-(p&&base?t:0))*100
 const count=Math.ceil(order/total)
 $('stats').innerHTML=[
 ['@boxes','積載数',total,'個',size+'個 / 段 × '+layers+'段'+(total%size?'（最上段 '+total%size+'個）':'')],
 ['@weight','総重量',weight,'kg',p&&load?'パレット込み':'商品箱のみ'],
 ['@ruler','積載高さ',height/10,'cm','残り '+(H-height)/10+' cm'],
 ['@chart-pie','面積利用率',area.toFixed(1),'%','空間利用率 '+volume.toFixed(1)+'%']
 ].map(([icon,title,num,u,sub],i)=>'<div><div class="row">'+icon+title+'</div><div class="'+(i?'':'accent')+'"><b>'+num+'</b>'+u+'</div><small>'+sub+'</small></div>').join('')
 const note=order+'個の出荷に必要な'+(p?'パレットは '+count+'枚':'段ボールは '+count+'箱')+'　｜　'+(total<size*Math.floor((H-(p&&base?t:0))/h)?'重量':'高さ')+'で制限'
 $('report').textContent=note
 $('paper').innerHTML=[1,...(layers>1&&total%size?[layers]:[])].map(l=>'<div><h1>積みピタ！　'+plan.name+'　'+(l===1?'基本配置':'最上段')+'</h1><p>'+(p?'パレット':'段ボール内寸')+'　'+W+' × '+D+' × '+(p?t:H)+' mm　商品箱 '+w+' × '+d+' × '+h+' mm ／ '+m/1000+' kg</p><p>'+total+'個　'+layers+'段　'+weight+' kg　'+height+' mm　'+note+'</p>'+svg(plan,l)+'</div>').join('')
 display()
}
function svg(a,l,mini=false){
 const {W,D,w,d}=q,S=Math.max(W,D),f=S/34,pad=mini?5:5*f
 const n=Math.min(a.size,a.total-(l-1)*a.size)
 let body='<rect width="'+W+'" height="'+D+'" fill="#fff" stroke="#253744" stroke-width="'+f/9+'"/>'
 const label=(x,y,s,rot=0,font=f)=>'<text transform="translate('+x+' '+y+') rotate('+rot+')" text-anchor="middle" font-size="'+font+'" font-family="sans-serif" fill="#264050">'+s+'</text>'
 const arr=layout(a,q).slice(0,n)
 for(const [i,c] of arr.entries()){
  body+='<rect x="'+c.x+'" y="'+c.z+'" width="'+c.w+'" height="'+c.d+'" fill="'+(c.r?'#f6d6a4':'#c3e8e0')+'" stroke="#37505a" stroke-width="'+Math.min(f/13,c.w/20,c.d/20)+'"/>'
  if(!mini)body+=label(c.x+c.w/2,c.z+c.d/2,i+1,0,Math.min(f,c.w/4,c.d/4))
 }
 if(!mini){
 const U=unit===1?' mm':' cm'
 body+='<path fill="none" stroke="#476271" stroke-width="'+f/18+'" d="M0 '+(-f)+'h'+W+'M0 0v-'+2*f+'M'+W+' 0v-'+2*f+'M-'+f+' 0v'+D+'M0 0h-'+2*f+'M0 '+D+'h-'+2*f+'"/>'
 body+=label(W/2,-2*f,W/unit+U)+label(-2*f,D/2,D/unit+U,-90)+label(W/2,D+1.8*f,'箱 '+w/unit+' × '+d/unit+U+'　'+n+'個')+label(W/2,D+3.5*f,'余白 左・右・上・下　'+[Math.min(...arr.map(c=>c.x)),W-Math.max(...arr.map(c=>c.x+c.w)),Math.min(...arr.map(c=>c.z)),D-Math.max(...arr.map(c=>c.z+c.d))].map(x=>x/unit).join(' / ')+U,0,f*.77)
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(W+2*pad)+'mm" height="'+(D+2*pad)+'mm" viewBox="'+[-pad,-pad,W+2*pad,D+2*pad].join(' ')+'">'+body+'</svg>'
}
function stop(){clearInterval(timer);timer=null;$('play').innerHTML='@play'}
function display(){
 stop();active('views',view)
 canvas.hidden=view!==0;$('drawing').hidden=view!==1;$('compare').hidden=view!==2
 document.querySelector('.tools').hidden=$('play').hidden=document.querySelector('.hint').hidden=view!==0
 $('export').hidden=view!==1;$('layer').hidden=view===2
 const l=$('layer').selectedIndex
 if(!view)scene.show(l?Math.min(plan.total,l*plan.size):plan.total)
 if(view===1)$('drawing').innerHTML=svg(plan,l||1)
 if(view===2){
 $('compare').innerHTML=list.map(a=>'<button class="'+(a===plan?'selected':'')+'">'+svg(a,1,true)+a.name+'　'+a.size+'個 / 段　計 '+a.total+'個</button>').join('')+'<small>探索した候補のうち積載数が最も多い案を推奨します。最大数を保証するものではありません。</small>'
 tabs('compare',i=>{view=scene?0:1;choose(i)})
 }
}
$('method').onchange=()=>choose($('method').selectedIndex)
$('layer').onchange=display
$('play').onclick=()=>{
 if(timer){stop();return}
 $('layer').selectedIndex=0;current=0;scene.show(0);$('play').innerHTML='@pause'
 timer=setInterval(()=>{current=Math.min(plan.total,current+Math.ceil(plan.total/120));scene.show(current);if(current===plan.total)stop()},100)
}
$('plus').onclick=()=>scene.zoom(1.2);$('minus').onclick=()=>scene.zoom(.83);$('reset').onclick=()=>scene.reset()
function download(name,body,type){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([body],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('export').onclick=()=>download('tsumipita.svg',svg(plan,$('layer').selectedIndex||1),'image/svg+xml')
$('save').onclick=()=>download('tsumipita.json',JSON.stringify(read()),'application/json')
$('open').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 try{
 const data=JSON.parse(await $('file').files[0].text());validate(data)
 for(const k of ['p','load','base','align'])if(typeof data[k]!=='boolean')throw Error()
 p=data.p;form(data);for(const k of ['load','base','align'])$(k).checked=data[k];calculate()
 }catch{alert('設定ファイルを確認してください')}
 $('file').value=''
}
$('print').onclick=()=>window.print()
$('calc').onclick=()=>{calculate();if(innerWidth<=860)document.querySelector('section').scrollIntoView()}
document.querySelector('aside').oninput=calculate
form(defaults);calculate()
if(window.isSecureContext&&location.protocol!=='file:'&&document.querySelector('link[rel=manifest]')&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
