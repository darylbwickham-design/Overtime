// Produce the local review beside its videos. No web server or network needed.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {buildings}=require('./catalog.cjs');
const folder=path.resolve(__dirname,'../../../output/Highwater-1.2.0-InGame');
const read=(file)=>JSON.parse(fs.readFileSync(path.join(folder,file),'utf8'));
const comparisons=read('comparisons.json'),access=read('access.json'),walk=read('traversal.json');
const notes=[
 'Watch the two drums behind the front covers. The little orange marks turn, but the casing stays still. On the right the Constructor’s head travels most of the height of the open bay. Exposing a strip of moving teeth would make the crusher easier to read across a factory.',
 'The hot slots around the drum are distinct up close. At this distance the Smelter’s exhaust is a much clearer sign of production. The furnace needs a visible puff at the end of the heat cycle.',
 'The shaft ends and the narrow gap between the stands are the best clues that the rolls are running. From the side, the near guards conceal the feed. A briefly visible length of strip would show direction and speed.',
 'The small flash below the spindle is easy to miss. The Constructor’s changes of height are visible even when looking at the other machine. A larger clearance stroke and a clearer view into the vice would help.',
 'Watch the hands and the round fixture between them. The exchange is convincing, but the deep base and near arm obscure the contact point. The instrument plate on the left also shows a mirrored 05.',
 'The offset weight turns on the front face. Its bright section is easier to follow than the motion of the tray. Showing a little daylight between the tray and its supports would separate the two.',
 'The paired drums have a clear rhythm. Their small heating slots resemble painted stripes in direct light. Short, offset bursts at the vents could make the two vessels feel independent.',
 'The segmented barrel gives the kiln a clear direction of motion. The Refinery’s stack draws the eye far above the deck. The kiln has two smaller outlets and their function is harder to see.',
 'The best long-distance motion in this set. The carriage crosses the open span, pauses, lowers the head and returns. The empty bed makes the downstroke look weightless. A workpiece under the head would make contact legible.',
 'The black and yellow lift travels almost the full height of the frame. The front structure hides much of the hot end. A visible pour or a change in light at the outlet would connect the tall vessel to the work below.',
 'The moulds stand out against the dark rim, but they all look alike once the wheel steps forward. A single hot casting that cools on the trip around the wheel would make progress much easier to track.',
 'The three vessels are distinct, but the main column sits low beside the Refinery. The exterior gives very little indication of flow. A moving level indicator would give the cycle a focal point.',
 'The yellow paddles sweep across a dark teal surface, giving a clear rotation cue. The Blender has a much wider, brighter bowl. A visible wake trailing the paddles would help the liquid feel less solid.',
 'The opening in the casing gives a view of the tools. The dark work surface and small travel lose contrast at this distance. A lighter fixture under the head would help more than extra exterior panels.',
 'The gap below the beam gives the press a readable working stroke. It is easy to see the open and closed positions. The bed looks empty at contact, which weakens the sense of force.',
 'The washer spreads across three foundations. Its horizontal layout takes up much more of the shot than its moving parts. Showing water leaving the working surface would explain the process from farther away.',
 'The white sheet clearly separates the rollers from the frame. Its uniform surface makes it hard to see how fast it travels. An occasional seam or change in tension could carry the motion across the sheet.',
 'The light and orange faces alternate clearly as the rotor turns. The tower is small beside the coal plant and the darker vanes blend into the cliff behind it. The generator on the right gives a scale reference for a power building with a different function.',
 'The two curved stages stay readable over a full turn. The tall support carries the rotor well above the deck. The fuel generator gives a height reference, with exhaust showing its operating state.'
];
assert.equal(notes.length,19);
for(const [film,n] of [[comparisons,19],[access,37]]){
 assert.equal(film.segments.length,n);assert(fs.statSync(path.join(folder,film.video)).size>1000000);
 let cursor=0;
 for(const s of film.segments){
  assert.equal(s.start,cursor);cursor+=s.frames;assert.equal(s.name,buildings[s.id].title);
  if(!s.type)assert(fs.statSync(path.join(folder,'Frames',s.key+'.jpg')).size>20000);
 }
 assert.equal(film.frames,cursor);
}
const details=buildings.map((b,id)=>{
 const route=walk.results.find(x=>x.id===b.id);
 const pair=comparisons.segments[id];
 let note=notes[id],summary='';
 if(pair.stock!==pair.frames)note+=' The '+pair.reference+' reported production on '+pair.stock+' of '+pair.frames+' recorded ticks.';
 if(route){
  const lower=route.ladders[0].attempts,seconds=route.ladders.length>1;
  const control=lower.find(t=>t.grabbedUpper);
  assert.equal(access.segments.filter(x=>x.id===id).length,route.ladders.length+1+Number(!!control));
  assert(route.spans.every(x=>x.crossed&&x.stayedGrounded));
  summary=control?'Holding forward grabs the upper ladder. With a brake the Pioneer lands, but the upper rungs can clip the camera. Offset the second approach and leave a clear stopping area.':
  !lower[0].groundedInsideDeck?'Holding forward left the Pioneer on the machine about '+lower[0].pastBackEdgeCm.toFixed(1)+' cm past the back of the marked landing. Braking kept the Pioneer inside the target area.':
  'The ladder worked with both input patterns.';
  if(seconds)summary+=' The upper climb passed from the deck.';
  summary+=' Both straight walkway crossings stayed grounded.';
 }else summary='This model has no elevated access route.';
 return {size:[b.l,b.w,b.h].map(x=>x/100).join(' × '),note,access:summary};
});
const data=JSON.stringify({comparisons,access,details}).replaceAll('<','\\u003c');
const html=fs.readFileSync(path.join(__dirname,'ingame-review.html'),'utf8').replace('/*DATA*/null',()=>data);
new Function(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync(path.join(folder,'In-game comparison.html'),html);
console.log('Checked 19 comparisons and 37 routes.');
