{
const MENU=[
 ['開始',[['index.html','課程介紹與學習方式'],['roadmap.html','課程地圖（完整規劃）']]],
 ['網際網路概論',[
  ['intro/a1.html','1. 網際網路是什麼'],
  ['intro/cmd.html','2. 網路指令：Windows 與 Linux'],
  ['intro/a2.html','3. 網路分層模型'],
  ['intro/a3.html','4. 線路、MAC 與交換器'],
  ['intro/a4.html','5. IP 位址'],
  ['intro/subnet.html','5+ 子網切割練習'],
  ['intro/a5.html','6. 路由、閘道與 NAT'],
  ['intro/a6.html','7. TCP、UDP 與連接埠'],
  ['intro/a6s.html','7+ 選修：Socket 聊天程式'],
  ['intro/a7.html','8. DNS、DHCP 與網頁'],
  ['intro/a7b.html','9. HTTP、檔案傳輸與電子郵件'],
  ['intro/a7c.html','10. Client-Server 與三層式架構'],
  ['intro/a8.html','11. 網路安全基礎'],
  ['intro/ipv6.html','12. IPv6 入門']
 ]],
 ['動手實作',[['prototype/index.html','實作 1：封包的旅程'],['labs/soho.html','實作 2：小型辦公室上網'],['labs/switch-setup.html','實作 3：新交換器開箱設定'],['labs/vlan.html','實作 4：VLAN 與 Trunk'],['labs/intervlan.html','實作 5：VLAN 間路由與 DHCP Relay'],['labs/stp.html','實作 6：STP / RSTP'],['labs/etherchannel.html','實作 7：EtherChannel'],['labs/switch-security.html','實作 8：交換器安全'],['labs/static-route.html','實作 9：靜態路由'],['labs/ospf.html','實作 10：OSPF 單區域'],['labs/ipv6.html','實作 11：IPv6 路由'],['labs/acl.html','實作 12：ACL 存取控制清單'],['labs/hsrp.html','實作 13：HSRP 閘道備援'],['labs/mgmt.html','實作 14：網管協定'],['labs/bgp.html','選修：BGP 觀念']]]
];
const body=document.body,root=body.dataset.root||'',page=body.dataset.page||'index.html';
const flat=MENU.flatMap(g=>g[1]);
const idx=flat.findIndex(x=>x[0]===page);
const main=document.querySelector('main.doc');

/* top bar */
const top=document.createElement('header');
top.className='topbar';
top.innerHTML=`<button class="menu-btn" aria-expanded="false" aria-controls="side">☰ 單元</button><a class="brand" href="${root}index.html"><i></i>網路新手入門</a><span class="sub">網際網路概論 · CCNA 入門</span>`;
/* side menu */
const side=document.createElement('nav');
side.className='side';side.id='side';side.setAttribute('aria-label','單元目錄');
side.innerHTML=MENU.map(([h,items])=>`<h4>${h}</h4>`+items.map(([href,t])=>`<a href="${root}${href}"${href===page?' aria-current="page"':''}>${t}</a>`).join('')).join('');
const lay=document.createElement('div');lay.className='layout';
main.before(top);main.before(lay);lay.append(side,main);
const btn=top.querySelector('.menu-btn');
btn.onclick=()=>{const o=body.classList.toggle('open');btn.setAttribute('aria-expanded',o)};
document.addEventListener('click',e=>{if(body.classList.contains('open')&&!side.contains(e.target)&&!btn.contains(e.target)){body.classList.remove('open');btn.setAttribute('aria-expanded',false)}});
const cur=side.querySelector('[aria-current]');if(cur)cur.scrollIntoView({block:'center'});

/* previous / next, top and bottom */
if(idx>=0){
 const pv=flat[idx-1],nx=flat[idx+1];
 const mk=()=>{const d=document.createElement('div');d.className='pager';d.innerHTML=(pv?`<a href="${root}${pv[0]}">❮ 上一單元</a>`:'')+(nx?`<a class="nx" href="${root}${nx[0]}">下一單元 ❯</a>`:'');return d};
 const h1=main.querySelector('h1');
 if(h1&&!main.querySelector('.pager'))(main.querySelector('.crumb')||h1).before(mk());
 main.append(mk());
}

/* steppers */
document.querySelectorAll('.stepper').forEach(sp=>{
 const steps=[...sp.querySelectorAll('.step')],reveal=sp.classList.contains('reveal');
 const say=document.createElement('p');say.className='say';
 const ctl=document.createElement('div');ctl.className='sctl';
 ctl.innerHTML='<button class="pv">上一步</button><button class="nx">下一步</button><button class="rs">從頭</button><span></span>';
 sp.append(say,ctl);
 let i=0;
 const show=()=>{
  steps.forEach((s,j)=>{s.classList.toggle('on',j===i);s.classList.toggle('past',reveal&&j<i)});
  say.innerHTML=steps[i].dataset.say||'';
  ctl.querySelector('.pv').disabled=i===0;ctl.querySelector('.nx').disabled=i===steps.length-1;
  ctl.querySelector('span').textContent=`${i+1} / ${steps.length}`;
 };
 ctl.querySelector('.pv').onclick=()=>{if(i>0){i--;show()}};
 ctl.querySelector('.nx').onclick=()=>{if(i<steps.length-1){i++;show()}};
 ctl.querySelector('.rs').onclick=()=>{i=0;show()};
 show();
});

/* quizzes: <div class="q" data-a="index" data-e="explanation"><p>question</p><button>…</button></div> */
document.querySelectorAll('.quiz').forEach(qz=>{
 const qs=[...qz.querySelectorAll('.q')],got=new Map();
 const score=document.createElement('p');score.className='score';qz.append(score);
 qs.forEach((q,qi)=>{
  const bs=[...q.querySelectorAll(':scope>button')],wrap=document.createElement('div');wrap.className='opts';
  bs.forEach(b=>wrap.append(b));q.append(wrap);
  const fb=document.createElement('p');fb.className='fb';q.append(fb);
  bs.forEach((b,bi)=>b.onclick=()=>{
   const ok=bi===+q.dataset.a;
   bs.forEach(x=>x.className='');b.className=ok?'y':'n';
   fb.textContent=ok?'答對了！'+(q.dataset.e||''):'不太對，再想想看。';
   if(!got.has(qi))got.set(qi,ok);
   if(got.size===qs.length){const n=[...got.values()].filter(Boolean).length;score.textContent=`第一次作答答對 ${n} / ${qs.length} 題${n===qs.length?'，全對！':''}`}
  });
 });
});
}
