/** Activate only complete linked story groups, with exactly four fictional for each historical root. */
export function selectWave4(previous,historyPacks,fictionPacks,{target=350}={}){
 const byId=new Map(),notes=[];
 const ids=new Set(previous.map(e=>e.id)),titles=new Set(previous.map(e=>e.title.trim())),scenes=new Set(previous.map(e=>e.scene.trim().replace(/\s+/g," ")));
 function admit(card){
  const scene=card.scene?.trim().replace(/\s+/g," "), title=card.title?.trim();
  if(!card.id||!title||!scene||ids.has(card.id)||titles.has(title)||scenes.has(scene)||(card.choices?.length??0)<2){
   notes.push(card.id);return false;
  }
  ids.add(card.id);titles.add(title);scenes.add(scene);return true;
 }
 const fictionBins=fictionPacks.map(pack=>pack.filter(admit));
 for(const card of fictionBins.flat())byId.set(card.id,card);
 const nextFor=card=>card.choices.map(ch=>ch.next??ch.then?.id).filter(Boolean);
 const isChild=new Set(fictionBins.flat().flatMap(nextFor));
 const units=fictionBins.map(pack=>pack.filter(x=>!isChild.has(x.id)).map(starter=>{
   const linked=new Map();
   function walk(c){
    if(linked.has(c.id))return true;
    linked.set(c.id,c);
    return nextFor(c).every(id=>byId.has(id)?walk(byId.get(id)):previous.some(e=>e.id===id));
   }
   return walk(starter)?[...linked.values()]:[];
 }));
 // Include all valid stories up to a balanced release. Standalone stories fill the final exact count.
 const order=[];
 for(let i=0;i<Math.max(0,...units.map(u=>u.length));i++)for(const pack of units)if(pack[i]?.length)order.push(pack[i]);
 const historyOrder=[];
 for(let i=0;i<Math.max(0,...historyPacks.map(pack=>pack.length));i++)for(const pack of historyPacks)if(pack[i])historyOrder.push(pack[i]);
 const candidates=historyOrder.filter(c=>c.requires?.actorHistorical&&c.requires?.fact&&c.source?.url?.startsWith("https://")&&admit(c));
 const totalReachable=order.reduce((n,u)=>n+u.length,0);
 const maxEach=Math.min(candidates.length,Math.floor(target/5),Math.floor(totalReachable/4));
 // Dynamic-program exact group fit, avoiding duplicate follow-up cards across groups.
 const candidatesWithShared=new Set(),frequency=new Map();
 for(const group of order)for(const e of group)frequency.set(e.id,(frequency.get(e.id)??0)+1);
 for(const group of order)if(group.some(e=>frequency.get(e.id)>1))for(const e of group)candidatesWithShared.add(e.id);
 const chosen=new Set(),groups=[];
 for(const group of order){
  const shared=group.some(e=>candidatesWithShared.has(e.id));
  if(!shared){groups.push(group);continue;}
  if(!group.some(e=>chosen.has(e.id))){group.forEach(e=>chosen.add(e.id));groups.push(group);}
 }
 const sums=new Map([[0,[]]]);
 for(const group of groups)for(const [n,p] of [...sums].reverse()){
  const m=n+group.length;
  if(m<=maxEach*4&&!sums.has(m))sums.set(m,[...p,...group]);
 }
 let h=maxEach;
 while(h>0&&!sums.has(h*4))h--;
 const fiction=sums.get(h*4)??[],history=candidates.slice(0,h),active=new Set([...fiction,...history].map(e=>e.id));
 return {history,fiction,staged:[...fictionBins.flat(),...candidates].filter(e=>!active.has(e.id)),skipped:notes};
}
