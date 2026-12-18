import {readFileSync} from 'node:fs'
export function load(path) {
  const file = JSON.parse(readFileSync(path,'utf8'))
  const ids = new Map(), owners = new Map()
  JSON.stringify(file, (_,v)=>{
    if (v?.HandleId !== undefined) ids.set(v.HandleId,v.Data)
    return v
  })
  const get = h=>ids.get(h.HandleId ?? h.HandleRefId)
  const nodes = get(file.Data.RootChunk.graph).nodes.map(get)
  for(const n of ids.values()) if(n?.sockets) for(const s of n.sockets) owners.set(get(s),n.id)
  function edges(n) {
    return n.sockets.map(get).filter(s=>s.type==='Output').flatMap(s=>s.connections.map(get).map(c=>{
      const dest = get(c.destination)
      return `${s.name.$value}>${owners.get(dest)}:${dest.name.$value}`
    }))
  }
  return {file,nodes,edges,get}
}
if(import.meta.main) for(const p of process.argv.slice(2)) {
  const {nodes,edges,get}=load(p)
  if(process.env.SUB) nodes.splice(0,nodes.length,...get(nodes.find(n=>n.id===+process.env.SUB).phaseGraph).nodes.map(get))
  for(const n of nodes) {
    const {id,$type,sockets, ...rest}=n
    const text=JSON.stringify(rest,(k,v)=>k==='graph'?undefined:v?.$value??v)
    console.log(id,$type.slice(5,-10),edges(n).join(','),text.replace(/"(\$type|HandleId|Data)":/g,'').slice(0,220))
  }
}
