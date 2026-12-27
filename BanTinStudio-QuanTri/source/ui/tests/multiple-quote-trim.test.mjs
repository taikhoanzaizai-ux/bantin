import assert from 'node:assert/strict';import {prepareQuoteInsert,QuoteInsertPanel} from '../lib/quote-insert.mjs';
globalThis.AudioBuffer=class{constructor({length,numberOfChannels,sampleRate}){Object.assign(this,{length,numberOfChannels,sampleRate,duration:length/sampleRate});this.c=Array.from({length:numberOfChannels},()=>new Float32Array(length))}getChannelData(i){return this.c[i]}};
const data={pictures:[{id:'v',name:'video',kind:'video',url:'local',videoDuration:30}],scenes:[{id:'s',imageId:'v',text:'C�u m?t. C�u hai.',duration:16}],cues:[],quoteInsert:[{id:'a',enabled:true,pictureId:'v',start:2,end:5,at:4,manual:true},{id:'b',enabled:true,pictureId:'v',start:10,end:12,at:10,manual:true}]};
const voice=new AudioBuffer({length:180,numberOfChannels:1,sampleRate:10});voice.getChannelData(0).fill(.1);
const result=await prepareQuoteInsert(data,voice,async(pics,scenes)=>{const b=new AudioBuffer({length:scenes[0].duration*10,numberOfChannels:1,sampleRate:10});b.getChannelData(0).fill(pics[0].trimStart===2?.6:.8);return b;});
assert.equal(result.audio.duration,23);assert.equal(result.plan.count,2);assert.equal(result.plan.length,5);
const ch=result.audio.getChannelData(0);for(const [i,v]of [[39,.1],[40,.6],[69,.6],[70,.1],[129,.1],[130,.8],[149,.8],[150,.1]])assert.ok(Math.abs(ch[i]-v)<1e-6);
assert.equal(new Set(result.data.scenes.map(s=>s.id)).size,result.data.scenes.length);assert.equal(new Set(result.data.pictures.map(p=>p.id)).size,result.data.pictures.length);
let changed;const h=(type,props,...children)=>({type,props:props||{},children:children.flat()});function trim(){}
const props={runtime:{createElement:h},pictures:data.pictures,script:'C�u m?t. C�u hai.',cues:[],duration:16,value:data.quoteInsert,onChange:v=>changed=v,onPreview(){},trimEditor:trim,disabled:false};
const tree=QuoteInsertPanel(props),items=tree.children.filter(n=>n.type==='div');assert.equal(items.length,2);
const item=items[0].children[1];const body=item.type(item.props);const walk=(n,out=[])=>{if(n&&typeof n==='object'){out.push(n);for(const c of n.children||[])walk(c,out)}return out};
const nodes=walk(body),editor=nodes.find(n=>n.type===trim);assert.ok(editor);editor.props.onChange({...editor.props.p,trimStart:3,trimEnd:6});assert.equal(changed[0].start,3);assert.equal(changed[0].end,6);assert.equal(changed[1].start,10);
assert.ok(!nodes.some(n=>n.type==='input'&&n.props.type==='number'&&(n.props.value===2||n.props.value===5)));
const plus=tree.children.find(n=>n.type==='button');plus.props.onClick();assert.equal(changed.length,3);
console.log('PASS: two clips on one source, shifted PCM insertion, unique IDs, independent visual trim, plus button, no numeric source-cut fields');


