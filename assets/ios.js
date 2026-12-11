/* 共用的 Cisco IOS 指令解析器
   用法：const P=IOSParser({C,ARG,DESC,ARGD,doModes})
   C：[{m:['config'],p:'ip address A.B.C.D A.B.C.D',f(args,ctx)}]
   參數符號：A.B.C.D、WORD、LINE（吃掉剩下整行）、<a-b> 數字範圍，或自訂 ARG */
window.IOSParser=function(def){
 const ip2n=s=>{const p=String(s).trim().split('.');if(p.length!==4)return null;let n=0;for(const x of p){if(!/^\d{1,3}$/.test(x)||+x>255)return null;n=n*256+(+x)}return n};
 const BASE={'A.B.C.D':{ok:w=>ip2n(w)!==null,d:'IP 位址'},'WORD':{ok:()=>true,d:'名稱'},'LINE':{ok:()=>true,d:'文字'}};
 const A=Object.assign({},BASE,def.ARG||{});
 const C=def.C,DESC=def.DESC||{},ARGD=def.ARGD||{},doModes=def.doModes||[];
 const ifTypes=def.ifTypes||['fastethernet','gigabitethernet'];
 function argOf(tk){
  if(A[tk])return A[tk];
  const m=tk.match(/^<(\d+)-(\d+)>$/);
  if(m)return{ok:w=>/^\d+$/.test(w)&&+w>=+m[1]&&+w<=+m[2],d:'數字 '+tk};
  return null;
 }
 const isIfType=w=>/^[a-z]+$/i.test(w)&&ifTypes.some(t=>t.startsWith(w.toLowerCase()));
 function tokenize(line){
  const t=[...line.matchAll(/\S+/g)].map(m=>({w:m[0],i:m.index}));
  for(let k=0;k<t.length-1;k++)if(isIfType(t[k].w)&&/^\d+\/\d+$/.test(t[k+1].w)){t[k].w+=t[k+1].w;t.splice(k+1,1)}
  return t;
 }
 function match(md,toks,line){
  let alive=C.filter(c=>c.m.includes(md)).map(c=>({c,t:c.p.split(' '),pos:0,args:[]}));
  for(let i=0;i<toks.length;i++){
   const w=toks[i].w,lw=w.toLowerCase();
   const open=alive.filter(a=>a.pos<a.t.length);
   const kws=[...new Set(open.map(a=>a.t[a.pos]).filter(x=>!argOf(x)))];
   let kw=kws.find(k=>k.toLowerCase()===lw);
   if(!kw){const pf=kws.filter(k=>k.toLowerCase().startsWith(lw));if(pf.length>1)return{amb:true,i};if(pf.length===1)kw=pf[0]}
   let next=[];
   if(kw)next=open.filter(a=>a.t[a.pos]===kw).map(a=>({...a,pos:a.pos+1}));
   else for(const a of open){
    const tk=a.t[a.pos],ar=argOf(tk);if(!ar)continue;
    if(tk==='LINE')return{cmd:a.c,args:[...a.args,line.slice(toks[i].i).replace(/\s+$/,'')],alive:[]};
    if(ar.ok(w))next.push({...a,pos:a.pos+1,args:[...a.args,w]});
   }
   if(!next.length)return{bad:i};
   alive=next;
  }
  const done=alive.find(a=>a.pos===a.t.length);
  return done?{cmd:done.c,args:done.args,alive}:{alive};
 }
 const desc=(md,path)=>DESC[md+':'+path]||DESC[path]||DESC[path.split(' ').pop()]||'';
 function splitDo(md,toks,sp){
  if(doModes.includes(md)&&toks.length&&toks[0].w.toLowerCase()==='do'&&(toks.length>1||sp))return{md:'priv',toks:toks.slice(1),isDo:true};
  return{md,toks,isDo:false};
 }
 function opts(md,toks,line,top){
  const r=match(md,toks,line);
  if(r.amb||r.bad!==undefined)return null;
  const L=[],seen=new Set();
  for(const a of r.alive){
   if(a.pos>=a.t.length){if(!seen.has('<cr>')){seen.add('<cr>');L.push(['<cr>',''])}continue}
   const tk=a.t[a.pos],path=a.t.slice(0,a.pos+1).join(' ');
   if(seen.has(tk))continue;seen.add(tk);
   const ar=argOf(tk);
   L.push([tk,ar?(ARGD[path]||ar.d):desc(md,path)]);
  }
  if(r.cmd&&!r.alive.length)L.push(['<cr>','']);
  if(top&&!toks.length&&doModes.includes(top))L.push(['do',DESC.do||'在設定模式執行特權指令']);
  return L.sort((a,b)=>(a[0]==='<cr>')-(b[0]==='<cr>')||a[0].localeCompare(b[0]));
 }
 /* 執行一行：回傳 {ok} 或印出錯誤 */
 function exec(md,line,promptLen,out,ctx){
  const x=splitDo(md,tokenize(line),true);
  if(!x.toks.length){out('% Incomplete command.');out('');return{err:'inc'}}
  const r=match(x.md,x.toks,line);
  if(r.amb){out(`% Ambiguous command:  "${line.trim()}"`);out('');return{err:'amb'}}
  if(r.bad!==undefined)return{bad:r.bad,tok:x.toks[r.bad],md:x.md,toks:x.toks,caret:()=>{out(' '.repeat(promptLen+x.toks[r.bad].i)+'^');out("% Invalid input detected at '^' marker.");out('')}};
  if(!r.cmd){out('% Incomplete command.');out('');return{err:'inc'}}
  r.cmd.f(r.args,ctx,x.md);
  return{ok:true};
 }
 function help(md,line,out){
  const body=line.replace(/\?\s*$/,''),sp=body===''||/\s$/.test(body);
  const toks=tokenize(body);const part=sp?'':(toks.pop()||{w:''}).w;
  const x=splitDo(md,toks,true);
  const L=opts(x.md,x.toks,body,x.isDo?null:md);
  if(!L){out('% Unrecognized command');out('');return body}
  const m=part?L.filter(([k])=>!argOf(k)&&k!=='<cr>'&&k.toLowerCase().startsWith(part.toLowerCase())):L;
  if(!m.length)out('% Unrecognized command');
  else for(const [k,d] of m)out('  '+k.padEnd(22)+d);
  out('');return body;
 }
 function tab(md,v){
  if(/\s$/.test(v)||!v.trim())return null;
  const toks=tokenize(v),last=toks.pop();
  const x=splitDo(md,toks,true);
  const L=opts(x.md,x.toks,v,x.isDo?null:md);if(!L)return null;
  const m=L.map(y=>y[0]).filter(k=>!argOf(k)&&k!=='<cr>'&&k.toLowerCase().startsWith(last.w.toLowerCase()));
  return m.length===1?v.slice(0,last.i)+m[0]+' ':null;
 }
 return{tokenize,match,opts,exec,help,tab,ip2n};
};
