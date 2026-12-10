import {smartSceneTiming} from './smart-scenes.mjs';
export type Scene = {id: string; text: string; imageId: string; duration: number; mediaLocked?:boolean;mediaMatchReason?:string;timingSource?:string;effect?: import('./video-options').Motion};
export type Picture = {id: string; name: string; description?:string; url: string; image: HTMLImageElement; kind?:'image'|'video'; videoDuration?:number; trimStart?:number; trimEnd?:number; volume?:number; muted?:boolean; playback?:'hold'|'loop'; fit?:'contain'|'cover'|'manual'; backgroundMode?:'blur'|'solid'|'template';blurBackground?:boolean; blurAmount?:number; scale?:number; offsetX?:number; offsetY?:number; cropLeft?:number; cropRight?:number; cropTop?:number; cropBottom?:number;blurRegion?:{x:number;y:number;width:number;height:number;start:number;end:number;amount:number};rotation?:number};
export type Style = 'news' | 'minimal' | 'bulletin';
export function splitScript(text:string,pictures:string[]=[]):Scene[]{const sentences=text.trim().match(/[^.!?\n]+(?:[.!?]+|$)/g)||[text.trim()],chunks:string[]=[];for(const sentence of sentences){const words=sentence.trim().split(/\s+/);for(let i=0;i<words.length;i+=40)chunks.push(words.slice(i,i+40).join(' '));}const raw=chunks.filter(Boolean).map((text,i)=>({id:'scene-'+i,text,imageId:pictures.length?pictures[i%pictures.length]:'',duration:8}));const result=minimumSceneTiming(raw,Math.max(8,text.trim().split(/\s+/).filter(Boolean).length/3.2));return pictures.length?result.map((scene,i)=>({...scene,imageId:pictures[i%pictures.length]})):result;}
function boundedSceneTiming(scenes:Scene[],duration:number):Scene[]{if(!scenes.length)return [];if(!Number.isFinite(duration)||duration<=0)throw Error('Thời lượng lời đọc không hợp lệ.');const minimumCount=Math.max(1,Math.ceil(duration/8)),maximumCount=Math.max(1,Math.floor((duration-8)/5)+1),count=minimumCount>maximumCount?minimumCount:Math.max(minimumCount,Math.min(maximumCount,1+Math.round(Math.max(0,duration-8)/6.5))),budget=Math.max(duration,8+5*(count-1)),durations=[8];let seed=2166136261;for(const char of scenes.map(s=>String(s.text||'').trim()).join(' ')+'|'+duration.toFixed(6))seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;const random=()=>{seed=(seed+0x6d2b79f5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};let remaining=budget-8;for(let i=1;i<count;i++){const left=count-i-1,low=Math.max(5,remaining-8*left),high=Math.min(8,remaining-5*left),seconds=left?low+(high-low)*random():remaining;durations.push(seconds);remaining-=seconds;}for(let i=durations.length-1;i>1;i--){const j=1+Math.floor(random()*i);[durations[i],durations[j]]=[durations[j],durations[i]];}const tokens:string[]=[],owners:number[]=[];scenes.forEach((s,index)=>{for(const word of String(s.text||'').trim().split(/\s+/).filter(Boolean)){tokens.push(word);owners.push(index);}});let cursor=0,elapsed=0;return durations.map((seconds,index)=>{elapsed+=seconds;const end=index===count-1?tokens.length:Math.max(cursor,Math.round(tokens.length*elapsed/budget)),owner=owners[cursor]??Math.min(scenes.length-1,Math.floor(index*scenes.length/count)),source=scenes[owner],result={...source,id:source.id+'-bounded-'+index,text:tokens.slice(cursor,end).join(' '),duration:seconds};cursor=end;return result;});}
export function minimumSceneTiming(scenes:Scene[],duration:number,cues:import('./captions').CaptionCue[]=[]):Scene[]{return smartSceneTiming(scenes,boundedSceneTiming(scenes,duration),cues);}
export function fitTiming(scenes:Scene[],duration:number,cues:import('./captions').CaptionCue[]=[]):Scene[]{return minimumSceneTiming(scenes,duration,cues);}
export function positionAt(scenes: Scene[], time: number) {
  let start=0;
  for(let i=0;i<scenes.length;i++) {
    if(time < start+scenes[i].duration || i===scenes.length-1) return {scene:scenes[i], index:i, progress: Math.max(0,Math.min(1,(time-start)/scenes[i].duration))};
    start+=scenes[i].duration;
  }
  return null;
}
export const clock = (n: number) => `${Math.floor(n/60).toString().padStart(2,'0')}:${Math.floor(n%60).toString().padStart(2,'0')}`;
export function srt(scenes:Scene[]) {
 let t=0, i=0;
 const stamp=(v:number)=>{const ms=Math.max(0,Math.round(v*1000)),h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`;};
 return scenes.flatMap(s=>{
   const words=s.text.split(/\s+/);const count=Math.ceil(words.length/9);const start=t;t+=s.duration;
   return Array.from({length:count},(_,j)=>`${++i}\n${stamp(start+s.duration*j/count)} --> ${stamp(start+s.duration*(j+1)/count)}\n${words.slice(j*9,j*9+9).join(' ')}\n`);
 }).join('\n');
}
