const assert=require('node:assert/strict')
const {test}=require('node:test')
const z=require('../engine.js')
const {player,create,act,maxHP,moveStats,encounter,valid}=z
const roundtrip=s=>{
  const clone=JSON.parse(JSON.stringify(s))
  assert(valid(clone))
  assert.deepEqual(clone,s)
  return clone
}
function auto(s,catchNew=false){
  let attempts=0
  while(s.phase==='fight'){
    assert(++attempts<55)
    const p=player(s),incoming=z.enemyIntent(s),kill=moveStats(s,'strike').damage>=s.enemy.hp
    const move=catchNew&&z.capture(s).chance?'catch':kill?'strike':
      incoming.heavy&&!p.guarded?'guard':p.focus>=2?'skill':'strike'
    assert(act(s,move,-1,()=>0))
    roundtrip(s)
  }
}
test('element triangle, first encounter, skills, cooldown and recovery',()=>{
  for(let i=0;i<3;i++){
    const s=create(i,'Hunter')
    assert.equal(z.edge(player(s),s.enemy),1.25)
    assert.equal(z.edge(s.enemy,player(s)),.8)
    assert(!act(s,'skill'));assert(!act(s,'catch'));assert(!act(s,'switch',0))
    const hit=moveStats(s,'strike')
    assert.equal(act(s,'strike').damage,hit.damage)
    assert(z.enemyIntent(s).heavy)
    const raw=moveStats(s,'catch').incoming
    assert(act(s,'guard').incoming<raw/3)
    assert(!act(s,'guard'));assert.equal(player(s).focus,3)
    const skill=moveStats(s,'skill')
    assert.equal(act(s,'skill').damage,skill.damage)
    auto(s)
    assert.equal(s.result,'win');assert.equal(player(s).level,2)
    assert(!act(s,'strike'));assert(!act(s,'catch'));assert(!z.evolve(s,0))
    assert(!encounter(s,true))
    assert(encounter(s));assert.equal(player(s).hp,maxHP(player(s)))
  }
})
test('failed capture costs a turn, next capture guaranteed, no duplicates or repeated rewards',()=>{
  const s=create(1)
  s.enemy.hp=Math.floor(.4*maxHP(s.enemy))
  const hp=player(s).hp
  act(s,'catch',-1,()=>.99)
  assert.equal(s.phase,'fight');assert(player(s).hp<hp);assert.equal(z.capture(s).chance,100)
  act(s,'catch',-1,()=>.99)
  assert.equal(s.result,'capture');assert.equal(s.team.length,2);assert.equal(player(s).xp,50)
  assert(!act(s,'catch'));assert(!act(s,'strike'))
  encounter(s)
  s.enemy=z.creature(s.team[1].id);s.enemy.hp=1
  assert(!act(s,'catch'))
  assert(act(s,'switch',1));assert.equal(s.turn,1)
  act(s,'flee');assert.equal(s.losses,0);roundtrip(s)
})
test('a knockout calls the next fighter and a wipe recovers',()=>{
  const s=create(1)
  s.team.push(z.creature(4))
  player(s).hp=1
  assert(act(s,'strike').replacement)
  assert.equal(s.active,1);assert(!act(s,'switch',0))
  player(s).hp=1
  act(s,'strike')
  assert.equal(s.result,'loss');assert.equal(s.losses,1)
  encounter(s)
  assert(s.team.every(p=>p.hp===maxHP(p)))
  roundtrip(s)
})
test('all six signature effects and the damage preview',()=>{
  for(let i=0;i<6;i++){
    const s=create(0)
    s.team[0]=z.creature(i,4);s.enemy=z.creature(4,10)
    const p=player(s)
    p.hp=70;p.focus=2
    const stats=moveStats(s,'skill')
    const ev=act(s,'skill')
    assert.equal(ev.incoming,stats.incoming)
    assert.equal(p.hp,70+ev.heal-ev.incoming)
    assert.equal(p.focus,i===5?1:0)
    if(i===0)assert.equal(ev.damage,Math.round(z.attack(p)*1.7*1.25))
    if(i===1)assert(ev.heal>0)
    if(i===2)assert(ev.incoming<15)
    if(i===3){s.enemy.hp=10;assert(moveStats(s,'skill').damage>stats.damage)}
    if(i===4)assert.equal(s.enemy.fracture,4)
  }
})
test('complete campaigns from each starter under 10 different encounter seeds',()=>{
  for(let i=0;i<3;i++)for(let seed=1;seed<=10;seed++){
    let n=seed
    const rng=()=>((n=n*16807%2147483647)-1)/2147483646
    const s=create(i)
    let rounds=0
    while(s.badges<3){
      assert(++rounds<45,'run '+i+'/'+seed)
      if(s.enemy.boss)assert.equal(z.capture(s).chance,0)
      auto(s,!s.enemy.boss&&s.team.length<3&&s.number!==1)
      s.team.forEach((p,j)=>{if(z.eligible(p)){assert(z.evolve(s,j));assert(!z.evolve(s,j))}})
      if(s.badges===3)break
      const boss=s.wins>=3&&s.team.length>=3&&Math.max(...s.team.map(p=>p.level))>=[3,5,7][s.badges]&&s.result!=='loss'
      const foe=z.guardians[s.badges]
      s.active=s.team.map((p,j)=>[j,(boss?z.edge(p,{id:foe}):1)*z.attack(p)]).sort((a,b)=>b[1]-a[1])[0][0]
      assert(encounter(s,boss,rng))
    }
    assert.equal(s.badges,3);assert(!encounter(s,true))
  }
})
test('save data validation and level cap',()=>{
  const s=create(0)
  s.team[0]=z.creature(0,15);s.enemy.hp=1
  act(s,'strike')
  assert.equal(player(s).level,15)
  roundtrip(s)
  assert(!valid({...s,active:42}));assert(!valid({...s,team:[player(s),player(s)]}))
  assert(!valid(null));assert(!valid({}))
})

test('an evolved rival remains evolved and keeps its level when captured',()=>{
  const s=create(0)
  s.enemy=z.creature(5,7)
  s.enemy.evolved=true
  s.enemy.hp=1
  s.enemy.fracture=4
  assert.equal(z.capture(s).chance,100)
  assert(act(s,'catch',-1,()=>.99999))
  const ally=s.team[1]
  assert.equal(z.title(ally),'Glacifang')
  assert.equal(ally.hp,maxHP(ally))
  assert.equal(ally.level,7)
  assert.equal(ally.fracture,0)
  assert(!z.evolve(s,1))
  roundtrip(s)
})
test('switching after turn one costs a counterattack and never hits the outgoing ally',()=>{
  const s=create(2)
  s.team.push(z.creature(1))
  assert(act(s,'strike'))
  const prior=player(s).hp,other=s.team[1].hp
  const expected=moveStats({...s,active:1},'catch').incoming
  assert.equal(act(s,'switch',1).incoming,expected)
  assert.equal(s.turn,3)
  assert.equal(s.team[0].hp,prior)
  assert.equal(player(s).hp,other-expected)
  roundtrip(s)
})
