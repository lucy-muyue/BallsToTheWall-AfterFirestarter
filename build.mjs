import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {load} from './graph.mjs'

const resource='ep1/quest/minor_quests/mq301/mq301.questphase'
const out='work/AfterFirestarter/'
const {file,nodes,get,edges}=load(`work/raw/${resource}.json`)
const find=(list,id)=>list.find(n=>n.id===id)
const security=get(find(nodes,61).phaseGraph).nodes.map(get)
const timeout=find(security,70)
const checks=get(timeout.condition).conditions.map(h=>get(get(h).type))
assert.deepEqual(checks.map(c=>c.factName),['q304_songbirds_path','q304_kurt_dead','q304_kurt_spared'])
assert.deepEqual(edges(timeout),['Out>25:In'])
assert.equal(get(find(security,41).type).factName,'mq301_failed_q304_done')
assert.deepEqual(edges(find(nodes,33)),['Out1>23:In1','Out1>82:In1'])

// Keep the original node IDs and sockets for saves with an armed listener.
// Only this local reader changes; never write a main-story fact.
for(const c of checks) c.factName='aft_mq301_deadline_disabled'
function emit(name,data){
  mkdirSync(out+name.slice(0,name.lastIndexOf('/')),{recursive:true})
  writeFileSync(out+name+'.json',JSON.stringify(data))
}
emit(resource,file)

// Build a small one-shot phase. Handle definitions must precede references
// even when both ends of a connection point back to the same edge.
const records=new Map()
const handle=data=>({target:data})
function encode(h){
  if(records.has(h.target)) return {HandleRefId:records.get(h.target)}
  const HandleId=String(records.size)
  records.set(h.target,HandleId)
  return {HandleId,Data:h.target}
}
const wrapper=structuredClone(file)
const root=wrapper.Data.RootChunk
root.phasePrefabs=[]
const graph={$type:'questGraphDefinition',nodes:[]}
root.graph=handle(graph)
function cloneNode(template,id){
  const {sockets,...props}=template
  const copy=JSON.parse(JSON.stringify(props,(_,v)=>{
    if(v?.HandleId!==undefined || v?.HandleRefId!==undefined) return handle(get(v))
    return v
  }))
  const n={...copy,id,sockets:sockets.map(get).map(s=>handle({...s,connections:[]}))}
  graph.nodes.push(handle(n))
  return n
}
function connect(a,output,b,input='In'){
  const socket=(node,name)=>node.sockets.find(s=>s.target.name.$value===name)
  const source=socket(a,output),destination=socket(b,input)
  assert.equal(source.target.type,'Output')
  assert.equal(destination.target.type,'Input')
  const edge=handle({$type:'graphGraphConnectionDefinition',source,destination})
  source.target.connections.push(edge)
  destination.target.connections.push(edge)
}
let last=cloneNode(find(nodes,0),0), port='Out'
function append(n,next='Out',input='In'){
  connect(last,port,n,input)
  last=n
  port=next
}
function guard(id,factName,required=false){
  const n=cloneNode(find(security,25),id)
  n.condition.target.type.target.factName=factName
  append(n,required?'True':'False')
}
function set(id,factName,value=0){
  const n=cloneNode(find(security,41),id)
  Object.assign(n.type.target,{factName,value})
  append(n)
}
guard(1,'mq301_failed_q304_done',true)
guard(2,'mq301_failed',true)
guard(3,'mq301_active')
guard(4,'mq301_done')
guard(5,'mq301_finished')
guard(6,'mq301_combat_fail_scenario')
guard(7,'aft_mq301_restored')
// Do not replay a branch with existing choices or a reward pending.
guard(8,'mq301_03_frame_jurij')
guard(9,'mq301_03_run_paco')
guard(10,'mq301_car_chase_done')
guard(11,'mq301_combat_security_off')
guard(12,'mq301_disable_security')
set(20,'aft_mq301_restored',1)
set(21,'mq301_failed')
set(22,'mq301_failed_q304_done')
set(23,'mq301_bebe_black_market')
const loot=cloneNode(find(security,18),24)
const variant=loot.type.target.params[0].variantStates[0]
assert.equal(variant.name.$value,'var_failed')
variant.show=0
append(loot)
const started=cloneNode(find(security,30),25)
assert.equal(started.condition.target.type.target.factName,'mq301_start')
append(started,'True')
const journal=cloneNode(find(security,60),26)
journal.type.target.sendNotification=0
append(journal,'Out','Inactive')
set(27,'mq301_start')
const restart=cloneNode(find(nodes,23),28)
restart.phaseResource.DepotPath.$value=resource.replaceAll('/','\\')
append(restart,'Out1','In1')
connect(started,'False',restart,'In1')
const encoded=JSON.parse(JSON.stringify(wrapper,(_,v)=>v?.target && Object.keys(v).length===1?encode(v):v))
emit('afterfirestarter/restore.questphase',encoded)
