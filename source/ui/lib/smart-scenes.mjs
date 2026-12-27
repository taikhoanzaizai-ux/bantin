// Pure helpers: no network, model calls, or changes to source media.
export function smartSceneTiming(original, baseline, cues = []) {
  if (!baseline.length) return [];
  const budget = baseline.reduce((n, s) => n + s.duration, 0), count = baseline.length;
  const tokens = original.flatMap(s => String(s.text || '').trim().split(/\s+/).filter(Boolean));
  const events = [], words = cues.flatMap(c => c.words?.length ? c.words : String(c.text || '').trim().split(/\s+/).filter(Boolean).map((text, i, all) => ({text, start:c.start+(c.end-c.start)*i/all.length, end:c.start+(c.end-c.start)*(i+1)/all.length}))).filter(w => Number.isFinite(w.start) && Number.isFinite(w.end) && w.end > w.start && w.start >= 0 && w.end <= budget + .01).sort((a,b) => a.start-b.start);
  const voice = words.length > 1 && words[words.length-1].end >= budget * .65;
  if (voice) words.forEach((w, i) => {
    const gap = i + 1 < words.length ? Math.max(0, words[i+1].start-w.end) : 0;
    const reward = /[.!?。！？][”"')]*$/.test(w.text) ? 9 : /[,;:，；：][”"')]*$/.test(w.text) ? 4 : 1;
    events.push({time:w.end + Math.min(gap/2,.3), reward:reward + Math.min(gap*8,6)});
  });
  else tokens.forEach((word, i) => { if (/[.!?。！？,;:，；：][”"')]*$/.test(word)) events.push({time:(i+1)/Math.max(1,tokens.length)*budget, reward:/[.!?。！？]/.test(word)?7:3}); });
  let states = [{time:8, score:0, cuts:[8]}], ideal = 8;
  // Each layer is a scene boundary. The baseline path is always feasible.
  for (let layer=1; layer<count; layer++) {
    if (layer === count-1) break;
    ideal += baseline[layer].duration;
    const left = count-layer-1, low = Math.max(8+5*layer,budget-8*left), high = Math.min(8+8*layer,budget-5*left);
    const candidates = [{time:ideal,reward:0}, ...events.filter(e=>e.time>=low-1e-8&&e.time<=high+1e-8)].sort((a,b)=>a.time-b.time);
    const next=[];
    for(const point of candidates) { let best=null; for(const state of states) {const segment=point.time-state.time;if(segment<5-1e-8||segment>8+1e-8)continue;const score=state.score+point.reward-Math.abs(point.time-ideal)*.35;if(!best||score>best.score)best={time:point.time,score,cuts:[...state.cuts,point.time]};}if(best)next.push(best); }
    // Keep the feasible baseline path even if a high-score natural cut dead-ends.
    if(!next.length){states=[{time:ideal,score:0,cuts:baseline.slice(0,layer+1).map((_,i)=>baseline.slice(0,i+1).reduce((n,s)=>n+s.duration,0))}];}else states=next;
  }
  const feasible=states.filter(s=>count===1||budget-s.time>=5-1e-8&&budget-s.time<=8+1e-8).sort((a,b)=>b.score-a.score);
  const cuts=count===1?[budget]:[...(feasible[0]?.cuts||baseline.slice(0,-1).map((_,i)=>baseline.slice(0,i+1).reduce((n,s)=>n+s.duration,0))),budget];
  let start=0,cursor=0;
  return baseline.map((scene,i)=>{const end=cuts[i],observed=voice?words.filter(w=>w.end<=end+.001).length/words.length:end/budget;const stop=i===count-1?tokens.length:Math.max(cursor,Math.min(tokens.length,Math.round(tokens.length*observed)));const result={...scene,text:tokens.slice(cursor,stop).join(' '),duration:end-start,timingSource:voice?'voice':'sentence'};cursor=stop;start=end;return result;});
}

const smartMediaIgnored = new Set('va la cua cho mot nhung cac thi ma voi trong tren duoc dang nay khi da den tu ve se co khong nguoi hinh anh video clip jpg jpeg png webp mp4 mov base64'.split(' '));
function smartMediaTerms(text) { return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/https?:\/\/\S+/g,' ').split(/[^a-z0-9]+/).filter(w=>w.length>1&&!smartMediaIgnored.has(w)&&!/^\d+$/.test(w)&&!/[a-z].*\d.*\d.*\d/.test(w)); }
export function matchSceneMedia(scenes,pictures) {
  if(!pictures.length)return scenes;
  const docs=pictures.map(p=>({p,terms:new Set(smartMediaTerms(p.name+' '+(p.description||'')))})),uses=new Map();
  return scenes.map(scene=>{
    if(scene.mediaLocked&&pictures.some(p=>p.id===scene.imageId))return {...scene,mediaLockSceneId:scene.id,mediaMatchReason:'Bạn đã chọn · giữ nguyên'};
    const query=[...new Set(smartMediaTerms(scene.text))];let best=null;
    for(const doc of docs){const shared=query.filter(t=>doc.terms.has(t));const score=shared.reduce((n,t)=>n+Math.log(1+docs.length/(1+docs.filter(d=>d.terms.has(t)).length)),0);if(score>0){const rank=score/(1+(uses.get(doc.p.id)||0)*.15);if(!best||rank>best.rank)best={id:doc.p.id,rank,shared};}}
    if(!best)return {...scene,mediaMatchReason:'Chưa đủ từ khóa · cần kiểm tra tư liệu'};
    uses.set(best.id,(uses.get(best.id)||0)+1);return {...scene,imageId:best.id,mediaLocked:true,mediaLockSceneId:scene.id,mediaMatchReason:'Khớp từ khóa: '+best.shared.slice(0,5).join(', ')};
  });
}
