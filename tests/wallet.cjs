const {test}=require('node:test')
const assert=require('node:assert/strict')
const z=require('../engine.js')
test('old saves and one-time rewards survive a reload',()=>{
  const s=z.create(0,'Secret nickname')
  delete s.economy
  assert(z.valid(s))
  assert.equal(z.wallet(s).balance,0)
  assert.equal(z.buyTonic(s),false)
  s.enemy.hp=1
  z.act(s,'strike')
  assert.equal(s.economy.balance,45)
  assert(!z.act(s,'strike'))
  assert(z.buyTonic(s))
  assert(!z.buyTonic(s))
  assert.equal(s.economy.balance,15)
  const reloaded=JSON.parse(JSON.stringify(s))
  assert(z.valid(reloaded))
  assert(z.encounter(reloaded))
  assert.equal(z.player(reloaded).focus,1)
  assert.equal(reloaded.economy.tonic,false)
  z.act(reloaded,'flee')
  assert.equal(reloaded.economy.balance,15)
  z.encounter(reloaded)
  assert.equal(z.player(reloaded).focus,0)
  const csv=z.exportCSV(s)
  assert(!csv.includes('Secret nickname'))
  assert.equal(csv.split('\r\n').length,3)
  assert.match(csv,/Arena-01,spend,30,,Focus tonic/)
  reloaded.economy.balance++
  assert(!z.valid(reloaded))
})
test('capture, guardian and defeat have distinct payouts',()=>{
  const s=z.create(0)
  s.enemy.hp=1
  z.act(s,'catch')
  assert.equal(s.economy.balance,30)
  s.wins=3
  z.encounter(s,true)
  s.enemy.hp=1
  z.act(s,'strike')
  assert.equal(s.economy.balance,150)
  const loser=z.create(0)
  z.player(loser).hp=1
  z.act(loser,'strike')
  assert.equal(loser.result,'loss')
  assert.equal(loser.economy.rows.length,0)
})
