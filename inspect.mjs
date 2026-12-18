// Read-only local check. Decode only save blocks containing FactsTable data.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const names = `mq301_failed_q304_done mq301_failed mq301_active mq301_start mq301_done mq301_finished mq301_combat_fail_scenario mq301_bebe_black_market mq301_disable_security mq301_combat_security_off q304_kurt_dead q304_kurt_spared q304_songbirds_path q304_done sts_ep1_tier_1 mq301_03_frame_jurij mq301_03_run_paco mq301_car_chase_done aft_mq301_restored`.split(' ')
names.push('aft_mq301_camp_check','aft_mq301_paco_seen','aft_mq301_babs_seen')
const hashes = new Map(names.map(name=>[Array.from(name).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261),name]))

function decode(b,offset,size,length) {
  const end=offset+size
  if(b.toString('ascii',offset,offset+4)!=='4ZLX'){
    assert.equal(size,length)
    return b.subarray(offset,end)
  }
  offset+=8
  const out=Buffer.alloc(length)
  let pos=0
  function run(n) {
    if(n===15) {
      let x
      do {assert(offset<end); x=b[offset++]; n+=x} while(x===255)
    }
    return n
  }
  while(offset<end){
    const tag=b[offset++], literals=run(tag>>4)
    assert(offset+literals<=end && pos+literals<=length)
    b.copy(out,pos,offset,offset+literals)
    pos+=literals
    offset+=literals
    if(offset===end) break
    const distance=b.readUInt16LE(offset)
    offset+=2
    const count=run(tag&15)+4
    assert(distance && distance<=pos && pos+count<=length)
    for(let i=0;i<count;i++,pos++) out[pos]=out[pos-distance]
  }
  assert.equal(pos,length)
  return out
}

export function readFacts(path){
  const b=readFileSync(path), u=i=>b.readUInt32LE(i)
  const header=b.indexOf('FZLC')
  assert(header>=0 && u(header+4)<4096)
  const blocks=header+8, base=u(blocks), facts={}
  for(let i=b.indexOf('FactsTable',u(b.length-8)); i>=0; i=b.indexOf('FactsTable',i+10)){
    const start=u(i+18), end=start+u(i+22)
    const parts=[]
    let at=base
    for(let j=0;j<u(header+4);j++){
      const row=blocks+j*12, len=u(row+8)
      assert(len<=0x100000)
      if(at<end && at+len>start) parts.push(decode(b,u(row),u(row+4),len).subarray(Math.max(0,start-at),end-at))
      at+=len
    }
    const table=Buffer.concat(parts)
    assert.equal(table.length,end-start)
    // Fixed-width arrays follow the node id and variable-length count.
    const n=Math.floor((table.length-5)/8), first=table.length-n*8
    for(let j=first;j<first+4*n;j+=4){
      const name=hashes.get(table.readUInt32LE(j))
      if(name) facts[name]=table.readUInt32LE(j+4*n)
    }
  }
  assert(Object.keys(facts).length,'No matching facts; unsupported save or early game')
  return facts
}
if(import.meta.main) for(const path of process.argv.slice(2)) console.log(path.split(/[\\/]/).at(-2),readFacts(path))
