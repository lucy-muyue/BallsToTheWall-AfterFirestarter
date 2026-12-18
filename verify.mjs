import assert from 'node:assert/strict'
import {load} from './graph.mjs'
import {readFacts} from './inspect.mjs'

const resource='ep1/quest/minor_quests/mq301/mq301.questphase'
const original=load(`work/raw/${resource}.json`).file.Data
const patched=load(`work/check/${resource}.json`).file.Data
const expected=JSON.stringify(original).replace(/q304_(songbirds_path|kurt_dead|kurt_spared)/g,'aft_mq301_deadline_disabled')
assert.equal(expected.split('aft_mq301_deadline_disabled').length,4)
assert.deepEqual(patched,JSON.parse(expected))

const {nodes,get,edges}=load('work/check/afterfirestarter/restore.questphase.json')
// Traverse the actual re-imported sockets, not the builder's guard list.
function simulate(facts){
  let id=0, journal=false
  for(let i=0;i<nodes.length;i++){
    const n=nodes.find(n=>n.id===id)
    let port='Out'
    switch(n.$type){
      case 'questInputNodeDefinition': break
      case 'questConditionNodeDefinition': {
        const c=get(get(n.condition).type)
        assert.equal(c.comparisonType,'GreaterOrEqual')
        port=(facts[c.factName]??0)>=c.value?'True':'False'
        break
      }
      case 'questFactsDBManagerNodeDefinition': {
        const op=get(n.type)
        assert.match(op.factName,/^(mq301_|aft_mq301_)/)
        assert.equal(op.setExactValue,1)
        facts[op.factName]=op.value
        break
      }
      case 'questWorldDataManagerNodeDefinition': break
      case 'questJournalNodeDefinition': journal=true; break
      case 'questPhaseNodeDefinition':
        assert.equal(n.phaseResource.DepotPath.$value,resource.replaceAll('/','\\'))
        return journal?'reopen':'spawn'
      default: throw Error(n.$type)
    }
    const next=edges(n).filter(e=>e.startsWith(port+'>'))
    if(!next.length) return 'skip'
    assert.equal(next.length,1)
    id=Number(next[0].split('>')[1].split(':')[0])
  }
  throw Error('Cycle')
}
const missed={mq301_failed_q304_done:1,mq301_failed:1}
for(const f of [{},{mq301_failed:1},...['mq301_active','mq301_finished','mq301_done','mq301_combat_fail_scenario','mq301_03_run_paco','mq301_03_frame_jurij','mq301_combat_security_off','aft_mq301_restored'].map(k=>({...missed,[k]:1}))]){
  const before={...f}
  assert.equal(simulate(f),'skip')
  assert.deepEqual(f,before)
}
for(const start of [0,1]){
  const f={...missed,mq301_start:start}
  assert.equal(simulate(f),start?'reopen':'spawn')
  assert.equal(f.mq301_failed,0)
  assert.equal(simulate(f),'skip')
}
console.log('Archive round trip and recovery routes OK')
for(const p of process.argv.slice(2)) console.log(p.split(/[\\/]/).at(-2),simulate(readFacts(p)))
