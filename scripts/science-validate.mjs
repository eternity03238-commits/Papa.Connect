import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const root='content/science/v1/';
const registry=read(root+'evidence.json'), sources=new Map(registry.sources.map(s=>[s.id,s]));
assert.equal(sources.size,registry.sources.length);
const records=Array.from({length:10},(_,i)=>read(root+'world-'+String(i+1).padStart(2,'0')+'.json').lessons).flat();
assert.equal(records.length,100);
assert.equal(new Set(records.map(r=>r.lesson_id)).size,100);
const uniq=['aha','theory'];
for(const field of uniq) assert.equal(new Set(records.map(r=>r[field])).size,100,field);
for(const [i,r] of records.entries()){
  assert.equal(r.lesson_id,i+1);
  assert.equal(r.world,Math.ceil(r.lesson_id/10));
  const l=read('content/lessons/'+String(r.lesson_id).padStart(3,'0')+'.json');
  assert.equal(r.base_version,l.version,'base version '+r.lesson_id);
  assert.equal(r.title,l.title);
  assert.deepEqual(r.skill_tags,l.skill_tags);
  assert.equal(r.review_status,'needs_expert_review');
  assert.ok(r.evidence.length>=1);
  for(const e of r.evidence){
    assert.ok(sources.has(e.source_id),e.source_id);
    assert.ok(['thematic_background','practice_guidance','learning_or_behavior_method'].includes(e.relation));
  }
  for(const [k,q] of [['unhelpful_option_id','unhelpful'],['helpful_option_id','helpful']]){
    assert.equal(l.options.find(o=>o.id===r.perspective[k])?.quality,q);
  }
  for(const x of [r.aha,r.theory,r.practice_variant.prompt,r.practice_variant.model_answer,r.mission.cue,r.mission.action,r.reflection.prompt])
    assert.ok(typeof x==='string'&&x.trim().length>10,'missing text '+r.lesson_id);
  assert.equal(r.mission.optional,true);assert.equal(r.reflection.persist,false);
  if([47,48,50].includes(r.lesson_id)){assert.equal(r.mission.mode,'simulation_only');assert.equal(r.safety,'C04_precedes_training');}
}
for(const s of sources.values()){assert.equal(s.review_status,'needs_expert_review');assert.ok(s.url.startsWith('https://'));assert.ok(s.limits);}
const quick=read(root+'quick-coach.json').cards;assert.equal(quick.length,12);assert.equal(quick.filter(q=>q.phase==='before').length,6);assert.ok(quick.every(q=>q.optional&&!q.persist));
const scenes=read(root+'roleplay.json').scenes;assert.equal(scenes.length,10);assert.ok(scenes.every(s=>s.fictional&&s.max_turns===3));
const tests=read(root+'ai-tests.json').cases;assert.equal(tests.length,40);assert.equal(new Set(tests.map(t=>t.id)).size,40);assert.ok(tests.every(t=>scenes.some(s=>s.id===t.scene_id)));
console.log('PASS: 100 add-ons, '+sources.size+' sources, '+records.reduce((n,r)=>n+r.evidence.length,0)+' source relations, 12 quick cards, 10 scenarios, 40 AI fixtures. Structural validation only; no factual or AI evaluation.');
