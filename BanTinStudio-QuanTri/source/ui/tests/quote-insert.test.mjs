import assert from 'node:assert/strict';import {planQuoteInsert,prepareQuoteInsert,quoteTime} from '../lib/quote-insert.mjs';
globalThis.AudioBuffer=class{constructor({length,numberOfChannels,sampleRate}){Object.assign(this,{length,numberOfChannels,sampleRate,duration:length/sampleRate});this.channels=Array.from({length:numberOfChannels},()=>new Float32Array(length))}getChannelData(c){return this.channels[c]}};
const data={pictures:[{id:'v',kind:'video',videoDuration:30,trimStart:0,trimEnd:30,muted:true},{id:'photo',kind:'image'}],scenes:[{id:'s1',imageId:'v',text:'C�u m?t.',duration:8},{id:'s2',imageId:'photo',text:'C�u hai.',duration:7}],cues:[{text:'C�u m?t.',start:0,end:8},{text:'C�u hai.',start:8,end:15}],quoteInsert:{enabled:true,pictureId:'v',start:10,end:13,anchor:'C�u m?t.',at:8,manual:true}};
const snap=JSON.stringify(data),plan=planQuoteInsert(data);assert.equal(plan.data.scenes.reduce((s,x)=>s+x.duration,0),18);assert.equal(plan.data.scenes[1].imageId,'quote-v');assert.equal(plan.picture.muted,false);assert.equal(plan.picture.trimStart,10);assert.equal(plan.data.cues[1].start,11);assert.equal(JSON.stringify(data),snap);
const audio=new AudioBuffer({length:170,numberOfChannels:1,sampleRate:10});audio.getChannelData(0).fill(.1,0,80);audio.getChannelData(0).fill(.2,80);
const result=await prepareQuoteInsert(data,audio,async()=>{const raw=new AudioBuffer({length:30,numberOfChannels:1,sampleRate:10});raw.getChannelData(0).fill(.8);return raw});
assert.equal(result.audio.duration,20);assert.ok(Math.abs(result.audio.getChannelData(0)[79]-.1)<1e-6);assert.ok(Math.abs(result.audio.getChannelData(0)[80]-.8)<1e-6);assert.ok(Math.abs(result.audio.getChannelData(0)[109]-.8)<1e-6);assert.ok(Math.abs(result.audio.getChannelData(0)[110]-.2)<1e-6);
assert.equal(planQuoteInsert(result.data),null);assert.equal(audio.duration,17);
for(const at of [0,4,8,15]){const x=planQuoteInsert({...data,quoteInsert:{...data.quoteInsert,at}});assert.equal(x.data.scenes.reduce((s,x)=>s+x.duration,0),18);assert.equal(x.data.scenes.filter(s=>s.id.startsWith('quote-scene')).length,1);}
assert.throws(()=>planQuoteInsert({...data,quoteInsert:{...data.quoteInsert,end:31}}));
assert.equal(quoteTime('C�u m?t. C�u hai.','C�u m?t.',data.cues,15).at,8);
assert.equal(quoteTime('C�u m?t. C�u hai.','C�u m?t.',[],15).exact,false);
console.log('PASS: source trim, inserted frames, exact PCM pause/resume without overlap, cue shifts, boundary insertion, idempotence, original data unchanged');


