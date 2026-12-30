'use strict'
;(()=>{
const {species,spec,elements,element,title,name,player,edge,maxHP,attack,defense,moveStats,capture,enemyIntent,eligible}=ZB
const $=id=>document.getElementById(id),game=$('game'),sheet=$('sheet')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const key='zeronom-moonfall-v1'
let selected=0, s=null, busy=false, muted=true, audio=null, guideId=0
const paths={
  book:'M12 6C9 4 5 3 2 4v15c3-1 7 0 10 2 3-2 7-3 10-2V4c-3-1-7 0-10 2v15',
  silent:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
  setup:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4v4h4V4zm6 6v4h4v-4zm-8 6v4h4v-4z',
  back:'M3 4h7v7H3ZM14 4h7v7h-7ZM3 15h7v6H3ZM14 15h7v6h-7Z',
  go:'M3 12h18m-7-7 7 7-7 7',
  close:'M5 5l14 14M19 5 5 19',
  Ember:'M13 2c2 6-5 6-2 12 2-1 3-4 4-6 6 5 7 13-3 14C3 21 2 14 6 9l1 4c0-5 4-6 6-11Z',
  Grove:'M20 3C18 5 8 3 5 10s3 12 10 8c5-3 5-10 5-15ZM3 22l12-12M9 16h5',
  Tide:'M12 2 5 12a8 8 0 1 0 14 0ZM6 14q3-3 6 0t6 0',
  hp:'M12 21 3 12C-2 4 8 1 12 7c4-6 14-3 9 5Z',
  strike:'M4 20 9 15M4 13l7 7M7 14l9-10 5-1-1 5-10 9',
  guard:'M12 2 3 6v5c0 5 4 9 9 11 5-2 9-6 9-11V6ZM12 6v12',
  skill:'M12 2c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10ZM4 3v4M2 5h4m13 12v4m-2-2h4',
  catch:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M12 6l6 6-6 6-6-6Z',
  check:'M4 12l5 5L20 6',
  trophy:'M6 3h12v5c0 12-12 12-12 0ZM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 5v4m-5 0h10',
  log:'M5 5h14M5 12h14M5 19h9',
  flee:'M5 22V3m0 1c5-3 10 3 15 0v10c-5 3-10-3-15 0',
  team:'M12 2 2 7l10 5 10-5ZM2 12l10 5 10-5M2 17l10 5 10-5'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`
const art=p=>`./art/${p.id}${p.evolved?'e':''}.webp`
const img=(p,cls='')=>`<img draggable="false" alt="${title(p)}" class="${cls}" src="${art(p)}">`
const tag=p=>`<span class="element e${element(p)}">${icon(elements[element(p)])}${elements[element(p)]}</span>`
const button=(action,label,cls='',disabled=false)=>`<button type="button" data-action="${action}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`
const stats=p=>`<div class="stats">${[['hp','Health',maxHP(p)],['strike','Attack',attack(p)],['guard','Armour',defense(p)]].map(([k,word,v])=>`<span title="${word}" aria-label="${v} ${word}">${icon(k)}${v}</span>`).join('')}</div>`
const saveWarning=()=>{$('saveAlert').hidden=false;$('saveAlert').textContent='Storage unavailable. Progress lasts until you close this page.'}
try{
  const data=JSON.parse(localStorage.getItem(key))
  if(ZB.valid(data)){s=data;ZB.wallet(s)}
  muted=localStorage.getItem(key+'-audio')!=='yes'
}catch{saveWarning()}
function save(){
  try{
    if(s)localStorage.setItem(key,JSON.stringify(s))
    else localStorage.removeItem(key)
  }catch{saveWarning()}
}
function audioLabel(){
  $('audio').innerHTML=icon(muted?'silent':'sound')
  $('audio').setAttribute('aria-pressed',String(!muted))
  $('audio').title=muted?'Turn on sound effects':'Mute sound effects'
}
function fx(type){
  if(muted||!window.AudioContext)return
  try{
    audio ||= new AudioContext()
    if(audio.state==='suspended')audio.resume()
    const [from,to,duration]=({hit:[170,38,.18],guard:[600,110,.12],skill:[320,38,.31],tap:[410,200,.055],catch:[180,760,.21]})[type]||[400,180,.06]
    const oscillator=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
    oscillator.type='triangle'
    oscillator.frequency.setValueAtTime(from,t)
    oscillator.frequency.exponentialRampToValueAtTime(to,t+duration)
    gain.gain.setValueAtTime(.001,t)
    gain.gain.exponentialRampToValueAtTime(.18,t+.009)
    gain.gain.exponentialRampToValueAtTime(.001,t+duration)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(t);oscillator.stop(t+duration)
  }catch{}
}
$('guide').innerHTML=icon('book')+'<span>Field guide</span>'
$('options').innerHTML=icon('setup')
$('options').title='Game settings'
const portfolio=new URLSearchParams(location.search).get('portfolio')==='1'
if(portfolio){
  $('back').href='../#project/zeronom'
  $('back').setAttribute('aria-label','Back to project')
}
$('back').innerHTML=icon('back')+'<span>'+(portfolio?'Project':'GitHub')+'</span>'
audioLabel()
function choose(){
  game.innerHTML=`<section class="selection">
    <div class="kicker"><i></i>Moonfall Arena<i></i></div>
    <h1>Choose your Zeronom</h1>
    <p class="subtitle">Pick a companion. Build your team. Defeat the three guardians.</p>
    <div class="cards" role="group" aria-label="Starters">
    ${species.slice(0,3).map(c=>{
      const p=ZB.creature(c.id)
      return `<button type="button" class="starter e${c.element}" data-action="pick-${c.id}" aria-pressed="${selected===c.id}">
        <span class="topline">${tag(p)}<span class="check">${icon('check')}</span></span>
        <span class="portrait">${img(p)}</span>
        <span class="role">${c.role}</span><span class="cardTitle">${c.name}</span>
        ${stats(p)}
        <span class="ability">${icon('skill')}${c.skill}</span>
        <span class="description">${c.description}</span></button>`
    }).join('')}</div>
    <form id="choose">
      <label for="nickname" class="sr">Nickname (optional)</label><input type="text" maxlength="18" autocomplete="off" placeholder="Nickname (optional)" id="nickname">
      <button class="gold">${icon('strike')} Enter arena</button>
    </form>
    <div class="muted save-info">Progress saves in this browser · No wallet required</div>
  </section>`
  $('choose').onsubmit=e=>{
    e.preventDefault()
    if(s||busy)return
    s=ZB.create(selected,$('nickname').value)
    save();fx('catch');render()
  }
}
const bar=(value,max,label,cls='')=>`<div class="bar ${cls}" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${value}" aria-valuemax="${max}"><i style="width:${100*value/max}%"></i></div>`
function hud(p,enemy){
  const intent=enemyIntent(s)
  const baseHit=moveStats(s,'catch').incoming
  const hint=enemy?`<span class="intent ${intent.heavy?'danger':''}">${icon('strike')} ${intent.label} · ${baseHit} dmg</span>`:
    `<div class="focus" aria-label="${p.focus} focus"><span>Focus</span>${[1,2,3].map(i=>`<i class="${p.focus>=i?'on':''}"></i>`).join('')}</div>`
  return `<div class="hud e${element(p)} ${enemy?'right':''}">
    <div class="meta">${tag(p)}<span>${p.boss?'Guardian':enemy?'Wild':spec(p).role}</span></div>
    <div class="nameline"><h2>${esc(name(p))}</h2><span>Lv. ${p.level}</span></div>
    ${bar(p.hp,maxHP(p),name(p)+' health',p.hp<=maxHP(p)*.25?'low':'')}
    <div class="hp"><b>${p.hp}</b> / ${maxHP(p)} HP</div>
    ${s.phase==='fight'?hint:''}
  </div>`
}
function fighter(p,side){
  return `<div class="fighter ${side} e${element(p)} ${p.hp===0?'down':''} ${p.boss?'boss':''}" id="${side}">
    <div class="sprite">${img(p)}</div><span class="flare"></span><span class="float"></span></div>`
}
function controls(){
  const a=player(s),b=s.enemy,c=spec(a),cap=capture(s)
  const hit=moveStats(s,'strike'),special=moveStats(s,'skill'),shield=moveStats(s,'guard')
  const advantage=edge(a,b)
  const gain=n=>a.focus===ZB.maxFocus?'Full focus':'+'+Math.min(n,ZB.maxFocus-a.focus)+' focus'
  const moves=[
    ['strike','Strike',hit.damage+' dmg · '+gain(1),false,'A basic hit builds focus.'],
    ['guard','Guard',a.guarded?'Ready next turn':'Take '+shield.incoming+' dmg · '+gain(2),a.guarded,'Block 82% of the incoming hit. Cannot guard twice in a row.'],
    ['skill',c.skill,special.damage+' dmg · 2 focus',a.focus<2,c.description],
    ['catch','Capture',cap.hint,!cap.chance,'Weaken a new wild species to 40% HP or less. A miss costs your turn.']
  ]
  return `<div class="callout"><span class="match ${advantage===1?'even':advantage>1?'good':'danger'}">${advantage>1?'Advantage ×1.25':advantage<1?'Disadvantage ×0.8':'Even match'}</span>
    <span>${enemyIntent(s).heavy?'Heavy attack incoming. Guard or finish the fight.':cap.chance===100?'Capture is guaranteed.':cap.chance?'Capture is available. A miss costs a turn.':a.focus>=2?c.skill+' · '+c.description:'Strike builds focus. Guard a heavy hit to charge your skill.'}</span></div>
    <div class="moves">${moves.map(([id,label,detail,locked,tip],i)=>`<button class="move ${id}" data-action="${id}" title="${tip}" ${locked?'disabled':''}>
    ${icon(id)}<span><strong>${label}</strong><small>${detail}</small></span><kbd>${i+1}</kbd></button>`).join('')}</div>`
}
function results(){
  const a=player(s),boss=s.wins>=3&&s.badges<3
  const outcome=s.result==='win'?(s.enemy.boss?s.badges===3?'Arena champion':'Guardian defeated':'Victory'):s.result==='loss'?'Defeat':s.result==='capture'?'New companion':'Retreated'
  return `<div class="result"><div><h2>${outcome}</h2><span>${s.badges===3?'All three seals secured. ':''}${esc(name(a))} · Lv. ${a.level} · ${a.level===ZB.maxLevel?'Max level':a.xp+' / 100 XP'}</span></div>
    <div class="next">${eligible(a)?button('evolve-'+s.active,icon('skill')+'Evolve','ascend'):''}
    ${button('next',icon('catch')+' Find rival',boss?'plain':'gold')}
    ${boss?button('boss',icon('trophy')+'Challenge Lv. '+[3,5,7][s.badges],'gold'):''}</div></div>
    <p class="muted summary">${boss?'Next guardian · '+species[ZB.guardians[s.badges]].ascended+' · '+elements[ZB.guardians[s.badges]%3]+'. ':''}${s.result==='loss'?'Try a '+elements[(element(s.enemy)+2)%3]+' ally, or train against wild rivals. ':''}Your team fully recovers before every encounter.</p>`
}
function roster(){
  return `<div class="roster"><div class="party">${s.team.map((p,i)=>`<button class="unit e${element(p)}" data-action="unit-${i}" title="${esc(name(p))} · Lv. ${p.level}" aria-label="Manage ${esc(name(p))}" aria-pressed="${s.active===i}">${img(p)}${s.phase==='fight'?bar(p.hp,maxHP(p),'Health'):eligible(p)?'<b>✦</b>':''}</button>`).join('')}
    ${button('team',icon('team')+'Team '+s.team.length+'/6','plain')}</div>
    <div class="tools">${button('wallet',ZB.wallet(s).balance+' gold','plain purse')}${button('log',icon('log')+'Log','plain')}${s.phase==='fight'?button('flee',icon('flee')+'Retreat','plain'):''}</div></div>`
}
function render(){
  if(!s){choose();return}
  const a=player(s),e=s.enemy
  game.innerHTML=`<section class="battle">
    <div class="quest"><span>${icon('trophy')} ${s.wins<3?'Win '+(3-s.wins)+' more to face a guardian':s.badges===3?'Arena champion':'Guardian seals · '+s.badges+'/3'}</span><span>${s.wins} wins · ${s.losses} losses</span></div>
    <div class="arena" aria-label="Moonfall Arena">
      <div class="hudRow">${hud(a,false)}
      <div class="turn"><small>Turn</small>${String(s.turn).padStart(2,'0')}</div>${hud(e,true)}</div>
      ${fighter(a,'leftUnit')}${fighter(e,'rightUnit')}
      <div class="ticker" role="status">${esc(s.log[0])}</div>
    </div>
    <div class="console e${element(a)}">${s.phase==='fight'?controls():results()}${roster()}</div>
    </section>`
}


function modal(label,body){
  sheet.innerHTML=`<div class="sheetHead"><h2 id="sheetTitle">${label}</h2><button aria-label="Close" data-action="close">${icon('close')}</button></div><div class="inside">${body}</div>`
  if(!sheet.open)sheet.showModal()
}
function guide(){
  const c=species[guideId],p=ZB.creature(guideId)
  modal('Field guide',`<div class="index">${species.map(x=>button('guide-'+x.id,img(x),'unit e'+x.element+(guideId===x.id?' chosen':''))).join('')}</div>
    <div class="pair e${element(p)}">${img(p)}${icon('go')}${img({...p,evolved:true})}</div>
    <div class="bio e${element(p)}">${tag(p)} <h3>${c.name} → ${c.ascended}</h3>
    <p>${c.role} · ${c.skill}. ${c.description}</p></div>
    <div class="cycle">${elements.map((el,i)=>tag({id:i})+' <span>›</span>').join('')}${tag({id:0})}</div>
    <p>Ember beats Grove, Grove beats Tide, and Tide beats Ember. Advantage multiplies attack by 1.25. Disadvantage multiplies it by 0.8. Armour reduces damage after that.</p>
    <h3>How to play</h3>
    <p>You act first. Strike earns 1 focus. Guard blocks 82% of a hit and earns 2 focus. Guard needs one turn to recharge. Spend 2 focus on a signature move. You can hold 3.</p>
    <p>Every third turn starting on turn 2 brings a heavy attack. A guardian at or below 45% health hits harder. Watch its next move above the arena.</p>
    <p>Capture a new wild species at 40% health or less. At 15% or after a miss, capture is guaranteed. A failed attempt leaves you open to a hit. Each species occupies one team slot. Evolved rivals keep their form when caught. Guardians cannot be caught.</p>
    <p>Choose your lead freely before the first move. Later switches take a turn and the new fighter takes the hit. When one falls, the next healthy ally steps in.</p>
    <p>Only the finishing fighter earns XP. Wins grant 100 XP, guardian wins grant 150, and captures grant 50. Every 100 XP gains a level, up to 15. Evolve after a fight at level 3 for +19 HP, +5 attack and +2 armour.</p>
    <p>Win three battles to unlock the guardians. Collect all three seals to become champion. Retreat ends a fight without rewards or a loss.</p>
    <p>Keyboard · 1 Strike, 2 Guard, 3 Skill, 4 Capture. Press Escape to close a panel.</p>`)
}
function team(){
  modal('Your team',`<p>${s.phase==='result'?'Select your next lead or evolve eligible allies.':s.turn===1?'Switch freely before your first move.':'Switching takes your turn. The new fighter will take the incoming hit.'}</p>
    ${s.team.map((p,i)=>`<button class="teamrow e${element(p)}" data-action="unit-${i}">
    ${img(p)}<span><strong>${esc(name(p))}</strong> · Lv. ${p.level}<small>${title(p)} · ${s.phase==='fight'?p.hp+' / '+maxHP(p)+' HP':eligible(p)?'Ready to evolve':p.level===ZB.maxLevel?'Max level':p.xp+' / 100 XP'}</small></span>
    <span>${i===s.active?'Lead':''}</span></button>`).join('')}`)
}
function unit(i){
  const p=s.team[i],c=spec(p)
  modal(esc(name(p)),`<div class="bio e${element(p)}">${img(p,'profile')}
    ${tag(p)}<h3>${title(p)} · Level ${p.level}</h3>
    ${stats(p)}<p>${c.skill} · ${c.description}</p>
    <p>${p.wins} wins · ${p.losses} knockouts · ${p.level===ZB.maxLevel?'Max level':p.xp+' / 100 XP'}</p>
    ${p.evolved?'':`<p>${eligible(p)?'Can evolve between fights.':'Evolves at level 3.'} Next form · ${c.ascended}</p>`}
    ${s.phase==='fight'&&s.active!==i&&p.hp&&s.turn>1?'<p>Switching costs a turn. Incoming hit · '+moveStats({...s,active:i},'catch').incoming+' damage.</p>':''}
    <div class="next">${s.active!==i?button('switch-'+i,s.phase==='result'?'Make lead':p.hp?'Switch in':'Knocked out','gold',s.phase==='fight'&&!p.hp):''}
    ${s.phase==='result'&&eligible(p)?button('evolve-'+i,'Evolve','gold'):''}
    ${button('team','Team','plain')}</div></div>`)
}
function walletPanel(){
  const w=ZB.wallet(s),available=s.phase==='result'&&!w.tonic&&w.balance>=30
  const notice=w.tonic?'Tonic ready for your next battle.':s.phase==='fight'?'Visit after this battle to buy a tonic.':w.balance<30?'Earn '+(30-w.balance)+' more gold to buy a tonic.':'One tonic per battle.'
  modal('Arena wallet',`<div class="wallet">
    <h3>${w.balance} gold</h3>
    <p>Earn 45 gold for a win, 30 for a capture or 120 for a guardian victory. Retreats and defeats give no gold.</p>
    <h4>Focus tonic</h4><p>Your lead companion starts the next fight with one focus. ${notice}</p>
    ${button('tonic',w.tonic?'Tonic ready':'Buy for 30 gold','gold',!available)}
    <h4>Latest activity</h4>
    ${w.rows.length?'<ul class="record">'+w.rows.slice(-6).reverse().map(r=>'<li>'+esc(r.reason)+'<b>'+(r.gold>0?'+':'')+r.gold+'</b></li>').join('')+'</ul>':'<p>Win or capture to record your first reward.</p>'}
    <p>Only this browser holds your ledger. CSV exports use a generic player ID and exclude your team and nickname.</p>
    <div class="next">${button('download','Export CSV','plain',!w.rows.length)}
    ${portfolio?'<a class="plain" href="../live.html?project=economy&amp;from=zeronom">Analyze gold ↗</a>':'<a class="plain" href="https://github.com/ARYANSINGHR4T2/ai-driven-game-economy-optimizer-bot" target="_blank" rel="noopener noreferrer">Get the monitor ↗</a>'}</div></div>`)
}
function options(){
  modal('Game settings',`<h3>Moonfall Arena</h3><p>${s?'Your team and current turn save automatically in this browser.':'Your journey saves in this browser after you choose a companion.'} Play locally without a wallet. Clearing site data also clears your team.</p>
  <div class="next">${button('audio',icon(muted?'silent':'sound')+(muted?'Sound off':'Sound on'),'plain')}
  ${s?button('reset','New game','plain'):''}</div>
  <a class="source" target="_blank" rel="noopener noreferrer" href="https://github.com/ARYANSINGHR4T2/zeronom-battle">Source on GitHub</a>`)
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
async function impact(from,to,loss,style){
  const actor=$(from),target=$(to)
  actor.classList.add('acting')
  await wait(150)
  fx(style)
  target.classList.add(style==='guard'?'blocking':'hurt')
  target.querySelector('.float').textContent=loss?'−'+loss:''
  const sparks=document.createElement('span')
  sparks.className='sparks'
  for(let i=0;i<14;i++){
    const dot=document.createElement('i')
    dot.style.setProperty('--angle',i*26+'deg')
    dot.style.setProperty('--range',45+i%4*19+'px')
    sparks.append(dot)
  }
  target.append(sparks)
  await wait(345)
  actor.classList.remove('acting')
}
async function play(move,index){
  if(busy||!s||s.phase!=='fight')return
  const event=ZB.act(s,move,index)
  if(!event)return
  sheet.close();save()
  busy=true
  game.inert=true
  try{
    if(!reduce.matches){
      if(move==='switch')$('leftUnit').querySelector('img').src=art(s.team[index])
      if(event.damage)await impact('leftUnit','rightUnit',event.damage,move==='skill'?'skill':'hit')
      if(move==='catch'){
        $('rightUnit').classList.add('bind')
        fx('catch');await wait(430)
      }
      if(event.incoming)await impact('rightUnit','leftUnit',event.incoming,move==='guard'?'guard':'hit')
    }else fx('tap')
  }finally{
    busy=false
    game.inert=false
    render()
  }
}
function handle(action){
  if(busy)return
  const [kind,value]=action.split('-'),i=Number(value)
  if(kind==='audio'){
    muted=!muted
    try{localStorage.setItem(key+'-audio',muted?'no':'yes')}catch{}
    audioLabel();fx('tap')
    if(sheet.open)options()
    return
  }
  if(kind==='close'){sheet.close();return}
  if(kind==='guide'){guideId=value?i:s?player(s).id:selected;guide();return}
  if(kind==='options'){options();return}
  if(kind==='pick'){
    selected=i
    document.querySelectorAll('.starter').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    fx('tap')
    return
  }
  if(!s)return
  switch(kind){
    case 'wallet':walletPanel();return
    case 'tonic':
      if(ZB.buyTonic(s)){save();render();walletPanel();fx('tap')}
      return
    case 'download':{
      if(!ZB.wallet(s).rows.length)return
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([ZB.exportCSV(s)],{type:'text/csv;charset=utf-8'}))
      a.download='zeronom-ledger.csv'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1500)
      return
    }
    case 'team':team();return
    case 'unit':unit(i);return
    case 'log':modal('Battle log',`<ol class="record">${s.log.map(t=>'<li>'+esc(t)+'</li>').join('')}</ol>`);return
    case 'flee':modal('Leave this encounter?',`<p>You keep your team and earned XP. This encounter grants no reward and won’t count as a loss.</p><div class="next">${button('close','Stay','plain')}${button('leave','Retreat','gold')}</div>`);return
    case 'leave':play('flee');return
    case 'reset':modal('Start a new game?',`<p>This clears your team, seals, gold ledger and saved progress in this browser.</p><div class="next">${button('close','Cancel','plain')}${button('confirm','Clear save','gold')}</div>`);return
    case 'confirm':s=null;selected=0;break
    case 'switch':
      if(s.phase==='fight'){play('switch',i);return}
      s.active=i;break
    case 'evolve':
      if(ZB.evolve(s,i)){
        const p=s.team[i]
        save();render();fx('catch')
        modal('Evolution complete',`<div class="bio e${element(p)}">${img(p,'profile reveal')}<h3>${title(p)}</h3><p>+19 health · +5 attack · +2 armour</p>${button('close','Continue','gold')}</div>`)
      }
      return
    case 'boss':case 'next':ZB.encounter(s,kind==='boss');break
    default:play(kind);return
  }
  sheet.close();save();render();fx('tap')
}
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-action]')
  if(el&&!el.disabled)handle(el.dataset.action)
})
document.addEventListener('keydown',e=>{
  if(!s||s.phase!=='fight'||busy||sheet.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  if(['1','2','3','4'].includes(e.key))play(['strike','guard','skill','catch'][+e.key-1])
})
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return
  const r=sheet.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()
})
render()
})()
