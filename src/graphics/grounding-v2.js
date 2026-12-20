import { assets } from "../resources.js?v=0.7.0";
const textures = new Map();
// Texture origin is the map, never the chunk; this avoids visible cache seams.
export function texture(g, key) {
  const id = "terrain.material." + key;
  if (!assets.ready(id)) { assets.request(id); return null; }
  const stamp = assets.manifest.revision;
  let entry = textures.get(id);
  if (!entry || entry.stamp !== stamp) {
    const canvas = document.createElement("canvas");
    canvas.width = 128; canvas.height = 96;
    assets.draw(canvas.getContext("2d"), id, 0, 0, 128, 96);
    entry = { canvas, stamp };
    textures.set(id, entry);
  }
  return g.createPattern(entry.canvas, "repeat");
}
export function terrainBlend(g,t) {
  const name={plain:"fertile-grassland",forest:"forest-floor",mountain:"rocky-ground",farmland:"agricultural-soil",river:"wetland",coast:"dry-grassland"}[t.terrain];
  if (!name) return false;
  const id="terrain.blend."+name;
  if (!assets.ready(id)) { assets.request(id); return false; }
  g.save(); g.globalAlpha=t.terrain==="forest"?.70:.78;
  assets.draw(g,id,t.x-64,t.y-64,128,128);
  g.restore(); return true;
}
export function groundContact(g, x,y,size,kind) {
  const key=kind==="ridge"?"foothill-scree-large":kind==="tree"?"root-floor-small":kind==="settlement"?"hall-worn-soil":"cottage-worn-soil";
  if (kind==="field" || kind==="scrub") return;
  const radius=size*(kind==="ridge"?.62:.34);
  assets.draw(g,"terrain.grounding."+key,x-radius,y-radius,radius*2,radius*2);
  // One consistent upper-left light. Contacts are short, casts lean southeast.
  for (const [dx,dy,rx,ry,alpha] of [[radius*.4,radius*.14,radius*.8,radius*.25,.19],[0,0,radius*.72,radius*.18,.24]]) {
    g.fillStyle="rgba(28,32,28,"+alpha+")";g.beginPath();g.ellipse(x+dx,y+dy,rx,ry,0,0,Math.PI*2);g.fill();
  }
}
export function bridge(g,t,neighbors) {
  if (!t.road || t.terrain!=="river") return;
  const roads=neighbors.filter(n=>n.road);
  if (!roads.length) return;
  const n=roads[0], dx=n.x-t.x,dy=n.y-t.y;
  const key=Math.abs(dx)<20?"n-s":dx*dy>0?"nw-se":"ne-sw";
  assets.draw(g,"terrain.bridge.wood."+key,t.x-36,t.y-36,72,72);
}
