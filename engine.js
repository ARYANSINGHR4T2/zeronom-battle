// Zeronom Battle. The rules run without the DOM and are shared with the Node tests.
const ZB = (() => {
  'use strict'
  const elements = ['Ember','Grove','Tide']
  const species = [
    ['Pyrelynx','Solraze','Striker',94,23,4,'Solar fang','A searing blow that ignores armour.','pierce'],
    ['Thornhart','Verdantor','Healer',111,19,6,'Wild bloom','Restore 22% of your health on impact.','heal'],
    ['Rilldrake','Abyssion','Warden',104,21,5,'Tidal veil','Block 70% of the return hit.','shield'],
    ['Flarewing','Aurestrix','Hunter',88,24,3,'Skyfire','Deal extra damage below half target health.','finish'],
    ['Cragpaw','Monolith','Sentinel',121,18,8,'Fault line','Break 4 armour for the rest of the fight.','break'],
    ['Frostveil','Glacifang','Duelist',99,22,5,'Frost bite','Refund one focus on impact.','refund']
  ].map(([name,ascended,role,hp,attack,defense,skill,description,effect],id)=>({
    id,name,ascended,role,hp,attack,defense,skill,description,effect,element:id%3
  }))
  const guardians=[3,5,4]
  const maxLevel=15, evolveLevel=3, maxFocus=3
  const spec=p=>species[p.id]
  const element=p=>p.id%3
  const title=p=>p.evolved?spec(p).ascended:spec(p).name
  const name=p=>p.alias||title(p)
  const player=s=>s.team[s.active]
  const maxHP=p=>spec(p).hp+(p.level-1)*6+(p.evolved?19:0)+(p.boss?26:0)
  const attack=p=>spec(p).attack+(p.level-1)*2+(p.evolved?5:0)+(p.boss?2:0)
  const defense=p=>Math.max(0,spec(p).defense+Math.floor((p.level-1)/3)+(p.evolved?2:0)-p.fracture)
  const edge=(a,b)=>[1,1.25,.8][(element(b)-element(a)+3)%3]
  function restore(p){
    Object.assign(p,{hp:maxHP(p),focus:0,guarded:false,fracture:0})
    return p
  }
  const creature=(id,level=1,alias='',boss=false)=>restore({
    id,level,alias,boss,evolved:boss,xp:0,wins:0,losses:0
  })
  const clean=value=>String(value||'').trim().replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,18).trim()
  const eligible=p=>p.level>=evolveLevel&&!p.evolved
  function capture(s){
    const e=s.enemy,r=e.hp/maxHP(e)
    if(e.boss)return {chance:0,hint:'Guardian'}
    if(s.team.some(p=>p.id===e.id))return {chance:0,hint:'Already allied'}
    if(s.team.length>=6)return {chance:0,hint:'Team full'}
    if(r>.4)return {chance:0,hint:'At ≤ '+Math.floor(maxHP(e)*.4)+' HP'}
    const chance=s.missed||r<=.15?100:Math.min(99,Math.round(65+(.4-r)*140))
    return {chance,hint:chance+'% chance'}
  }
  function enemyIntent(s){
    const e=s.enemy
    const heavy=s.turn%3===2
    const bonus=e.boss && e.hp<=maxHP(e)*.45
    return {heavy,bonus,label:heavy?['Firestorm','Rockfall','Riptide'][element(e)]:bonus?'Frenzy':'Strike',
      power:(heavy?1.75:.94)*(bonus?1.15:1)}
  }
  function hit(a,b,multiplier=1,pierce=false){
    return Math.max(1,Math.round(attack(a)*multiplier*edge(a,b)-(pierce?0:defense(b))))
  }
  function moveStats(s,move){
    const a=player(s),b=s.enemy, effect=move==='skill'?spec(a).effect:''
    const power=move==='skill'?(effect==='finish'&&b.hp*2<=maxHP(b)?2.4:1.7):1
    const damage=['strike','skill'].includes(move)?hit(a,b,power,effect==='pierce'):0
    const guard=move==='guard' ? .18 : effect==='shield' ? .3 : 1
    const intent=enemyIntent(s)
    const incoming=damage>=b.hp?0:Math.max(1,Math.round(hit(b,a,intent.power)*guard))
    const heal=effect==='heal'?Math.min(maxHP(a)-a.hp,Math.round(.22*maxHP(a))):0
    return {damage,incoming,heal,effect}
  }
  // Version-one saves from before the wallet update start at zero. Never
  // manufacture historical timestamps or rewards for earlier victories.
  const prices={Victory:45,Guardian:120,Capture:30,'Focus tonic':-30}
  function wallet(s){
    return s.economy??={balance:0,tonic:false,rows:[]}
  }
  function post(s,reason){
    const w=wallet(s),gold=prices[reason]
    w.rows.push({at:Date.now(),reason,gold})
    w.balance+=gold
  }
  function buyTonic(s){
    const w=wallet(s)
    if(s.phase!=='result'||w.tonic||w.balance<30)return false
    post(s,'Focus tonic')
    w.tonic=true
    return true
  }
  function walletValid(w){
    if(w===undefined)return true
    if(!w||!Array.isArray(w.rows)||typeof w.tonic!=='boolean')return false
    let balance=0
    for(const r of w.rows){
      if(!r||!Number.isSafeInteger(r.at)||r.at<0||r.at>253402300799999||
        !Object.hasOwn(prices,r.reason)||prices[r.reason]!==r.gold)return false
      balance+=r.gold
      if(balance<0)return false
    }
    return balance===w.balance&&(!w.tonic||w.rows.at(-1)?.reason==='Focus tonic')
  }
  function exportCSV(s){
    return ['timestamp,player,type,amount,counterparty,item,quantity,label',
      ...wallet(s).rows.map(r=>[new Date(r.at).toISOString(),'Arena-01',r.gold>0?'earn':'spend',Math.abs(r.gold),'',r.reason,'',''].join(','))
    ].join('\r\n')
  }
  function create(id,alias='',rng=Math.random){
    if(![0,1,2].includes(id))throw Error('Choose a starter')
    const s={version:1,team:[creature(id,1,clean(alias))],active:0,wins:0,losses:0,badges:0,number:0,phase:'result',enemy:null}
    encounter(s,false,rng)
    return s
  }
  function encounter(s,boss=false,rng=Math.random){
    if(s.phase!=='result'||(boss&&(s.wins<3||s.badges>=3)))return false
    const a=player(s),old=s.enemy?.id
    s.team.forEach(restore)
    const tonic=wallet(s).tonic
    if(tonic){a.focus=1;s.economy.tonic=false}
    let id
    if(boss)id=guardians[s.badges]
    else if(!s.number)id=(a.id+1)%3
    else {
      const pool=species.filter(x=>x.id!==a.id&&x.id!==old)
      const fresh=pool.filter(x=>!s.team.some(p=>p.id===x.id))
      const choices=fresh.length&&rng()<.72?fresh:pool
      id=choices[Math.floor(rng()*choices.length)].id
    }
    const level=boss?[3,5,7][s.badges]:Math.min(maxLevel,Math.max(1,a.level+(s.number&&rng()<.25?1:0)))
    const e=creature(id,level,'',boss)
    if(!boss&&level>=5){e.evolved=true;restore(e)}
    Object.assign(s,{enemy:e,phase:'fight',number:s.number+1,turn:1,result:null,missed:false,
      log:[boss?title(e)+' guards the '+elements[element(e)]+' seal.':'A wild '+name(e)+' steps into the ring.']})
    if(tonic)s.log[0]+=' Focus tonic added one focus.'
    return true
  }
  function earn(p,amount){
    const start=p.level
    if(start===maxLevel)return ''
    p.xp+=amount
    while(p.xp>=100&&p.level<maxLevel){p.level++;p.xp-=100}
    if(p.level===maxLevel)p.xp=0
    p.hp+=6*(p.level-start)
    return ' +'+amount+' XP.'+(start!==p.level?' Level '+p.level+'!':'')
  }
  function finish(s,result){
    const a=player(s),e=s.enemy
    s.result=result
    s.phase='result'
    if(result==='win'){
      a.wins++
      s.wins++
      if(e.boss)s.badges++
      s.log.unshift(name(a)+' defeated '+name(e)+'.'+earn(a,e.boss?150:100))
    }else if(result==='capture'){
      const ally=creature(e.id,e.level)
      ally.evolved=e.evolved
      s.team.push(restore(ally))
      s.log.unshift(title(ally)+' joined your team.'+earn(a,50))
    }else if(result==='loss'){
      s.losses++
      s.log.unshift('Your team fell. Everyone will recover before the next fight.')
    }else s.log.unshift('You left the arena. No XP gained.')
    if(result==='win'||result==='capture'){
      const reason=result==='capture'?'Capture':e.boss?'Guardian':'Victory'
      post(s,reason)
      s.log[0]+=' +'+prices[reason]+' gold.'
    }
    s.log=s.log.slice(0,12)
  }
  function evolve(s,index){
    const p=s.team[index]
    if(s.phase!=='result'||!p||!eligible(p))return false
    p.evolved=true
    restore(p)
    s.log.unshift(spec(p).name+' evolved into '+title(p)+'!')
    return true
  }
  function act(s,move,index=-1,rng=Math.random){
    if(s.phase!=='fight'||!['strike','skill','guard','catch','switch','flee'].includes(move))return false
    let a=player(s)
    const b=s.enemy,cap=capture(s)
    if(move==='guard'&&a.guarded||move==='skill'&&a.focus<2||move==='catch'&&!cap.chance)return false
    if(move==='flee'){finish(s,'flee');return {move}}
    if(move==='switch'){
      if(!Number.isInteger(index)||index===s.active||!s.team[index]?.hp)return false
      s.active=index
      a=player(s)
      if(s.turn===1){
        s.log.unshift(name(a)+' takes the lead.')
        s.log=s.log.slice(0,12)
        return {move}
      }
    }
    const counter=enemyIntent(s)
    const stats=moveStats(s,move)
    const event={move,damage:Math.min(b.hp,stats.damage),heal:stats.heal,incoming:0}
    a.guarded=move==='guard'
    let message
    if(move==='catch'){
      if(rng()*100<cap.chance){
        finish(s,'capture')
        return event
      }
      s.missed=true
      message='Capture missed. Your next attempt is guaranteed.'
    }else if(move==='guard'){
      a.focus=Math.min(maxFocus,a.focus+2)
      message=name(a)+' guarded.'
    }else if(move==='switch'){
      message=name(a)+' took the field.'
    }else{
      a.focus=move==='skill'?a.focus-2+(stats.effect==='refund'?1:0):Math.min(maxFocus,a.focus+1)
      if(stats.effect==='break')b.fracture=4
      a.hp+=stats.heal
      b.hp-=event.damage
      message=(move==='skill'?spec(a).skill:'Strike')+' dealt '+event.damage+'.'+(event.heal?' Restored '+event.heal+' HP.':'')
    }
    if(!b.hp){
      s.log.unshift(message)
      finish(s,'win')
      return event
    }
    event.incoming=Math.min(a.hp,stats.incoming)
    a.hp-=event.incoming
    s.log.unshift(message+' '+name(b)+' used '+counter.label+' for '+event.incoming+'.')
    if(!a.hp){
      a.losses++
      const next=s.team.findIndex(x=>x.hp>0)
      if(next===-1){finish(s,'loss');return event}
      s.active=next
      event.replacement=true
      s.log.unshift(name(a)+' fell. '+name(player(s))+' enters.')
    }
    s.log=s.log.slice(0,12)
    s.turn++
    return event
  }
  function valid(s){
    const int=(n,l,h=1e7)=>Number.isInteger(n)&&n>=l&&n<=h
    const unit=p=>p&&int(p.id,0,5)&&int(p.level,1,maxLevel)&&typeof p.evolved==='boolean'&&typeof p.boss==='boolean'&&
      typeof p.alias==='string'&&clean(p.alias)===p.alias&&int(p.wins,0)&&int(p.losses,0)&&int(p.hp,0,maxHP(p))&&
      int(p.xp,0,99)&&int(p.focus,0,maxFocus)&&[0,4].includes(p.fracture)&&typeof p.guarded==='boolean'
    return !!(s&&s.version===1&&walletValid(s.economy)&&Array.isArray(s.team)&&int(s.team.length,1,6)&&s.team.every(p=>unit(p)&&!p.boss)
      &&new Set(s.team.map(p=>p.id)).size===s.team.length&&int(s.active,0,s.team.length-1)&&unit(s.enemy)
      &&int(s.turn,1)&&int(s.number,1)&&int(s.wins,0)&&int(s.losses,0)&&int(s.badges,0,3)
      &&Array.isArray(s.log)&&s.log.every(t=>typeof t==='string')&&typeof s.missed==='boolean'
      &&(s.phase==='fight'&&player(s).hp>0&&s.enemy.hp>0&&s.result===null||s.phase==='result'&&['win','loss','capture','flee'].includes(s.result)))
  }
  return {wallet,buyTonic,exportCSV,elements,species,spec,title,name,player,maxHP,attack,defense,edge,creature,eligible,capture,
    enemyIntent,moveStats,create,encounter,evolve,act,valid,guardians,maxLevel,maxFocus,element,clean}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=ZB
