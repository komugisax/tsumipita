// Internal units: mm and grams. Keep all weight comparisons integral.
export function plans({W,D,H,w,d,h,g,m,t,b,p,base,load}){
 const X=W+g,Y=D+g,a=w+g,c=d+g,F=Math.floor
 const levels=F((H-(p&&base?t:0))/h), tare=p&&load?b:0
 const cap=F((499999-tare)/m)
 if(levels<1||cap<1)throw Error(levels<1?'高さ制限を超えています':'重量制限を超えています')
 function grid(x,y,A,B,r){
  const u=r?c:a,v=r?a:c
  return {x,y,u,v,r,n:F(A/u),k:F(B/v)}
 }
 const count=rows=>rows.reduce((s,z)=>s+z.n*z.k,0)
 let list=[]
 function add(name,rows){
  const size=count(rows)
  if(!size)return
  const total=Math.min(size*levels,cap)
  if(total>10000||size>10000)throw Error('表示上限は10,000個です。寸法と単位をご確認ください')
  list.push({name,rows,size,total,tare,layers:Math.ceil(total/size)})
 }
 add('基本向き',[grid(0,0,X,Y,false)])
 add('90°回転',[grid(0,0,X,Y,true)])
 let mixed=[]
 for(const vertical of [true,false]){
  const L=vertical?X:Y
  for(let j=vertical?a:c;j<L;j+=vertical?a:c){
   const pair=vertical?[grid(0,0,j,Y,false),grid(j,0,X-j,Y,true)]:[grid(0,0,X,j,false),grid(0,j,X,Y-j,true)]
   if(pair.every(z=>z.n*z.k)&&count(pair)>count(mixed))mixed=pair
  }
 }
 add('縦横混合',mixed)
 const s=a+c
 if(X>=s&&Y>=s&&a!==c){
  const rows=[]
  for(let x=0;x+s<=X;x+=s)for(let y=0;y+s<=Y;y+=s)
   rows.push(grid(x,y,a,c,false),grid(x+a,y,c,a,true),grid(x+c,y+a,a,c,false),grid(x,y+c,c,a,true))
  add('風車型',rows)
 }
 if(!list.length)throw Error('箱が収まりません。幅と奥行をご確認ください')
 return list.sort((x,y)=>y.total-x.total||y.size-x.size)
}
export function layout(plan,{W,D,g,align}){
 let cells=[],right=0,end=0
 for(let {x,y,u,v,r,n,k} of plan.rows)for(let i=0;i<n;i++)for(let j=0;j<k;j++){
  const left=x+i*u,top=y+j*v
  cells.push({x:left,z:top,w:u-g,d:v-g,r})
  right=Math.max(right,left+u-g);end=Math.max(end,top+v-g)
 }
 if(!align)for(let q of cells){q.x+=(W-right)/2;q.z+=(D-end)/2}
 const dist=q=>(2*q.x+q.w-W)**2+(2*q.z+q.d-D)**2
 return cells.sort((a,b)=>dist(a)-dist(b))
}
