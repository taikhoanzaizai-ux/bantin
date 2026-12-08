export type Scene = {id: string; text: string; imageId: string; duration: number; effect?: import('./video-options').Motion};
export type Picture = {id: string; name: string; url: string; image: HTMLImageElement; kind?:'image'|'video'; videoDuration?:number; trimStart?:number; trimEnd?:number; volume?:number; muted?:boolean; playback?:'hold'|'loop'; fit?:'contain'|'cover'|'manual'; backgroundMode?:'blur'|'solid'|'template';blurBackground?:boolean; blurAmount?:number; scale?:number; offsetX?:number; offsetY?:number; cropLeft?:number; cropRight?:number; cropTop?:number; cropBottom?:number;blurRegion?:{x:number;y:number;width:number;height:number;start:number;end:number;amount:number};rotation?:number};
export type Style = 'news' | 'minimal' | 'bulletin';
export function splitScript(text: string, pictures: string[] = []): Scene[] {
  const sentences = text.trim().match(/[^.!?\n]+(?:[.!?]+|$)/g) || [text.trim()];
  const chunks: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.trim().split(/\s+/);
    for(let i=0;i<words.length;i+=40) chunks.push(words.slice(i,i+40).join(' '));
  }
  return chunks.filter(Boolean).map((text,i)=>({id: `scene-${i}`, text, imageId: pictures.length ? pictures[i%pictures.length] : '', duration: Math.max(i===0?8:5, text.split(/\s+/).length/3.2)}));
}
export function minimumSceneTiming(scenes:Scene[],duration:number):Scene[]{if(!scenes.length)return [];if(!Number.isFinite(duration)||duration<=0)throw Error('Thời lượng lời đọc không hợp lệ.');const budget=Math.max(8,duration),result=scenes.map(s=>({...s})),weight=(s:Scene)=>Math.max(1,String(s.text||'').trim().split(/\s+/).filter(Boolean).length);while(result.length>1&&8+5*(result.length-1)>budget+1e-9){let index=0,best=Infinity;for(let i=0;i<result.length-1;i++){const size=weight(result[i])+weight(result[i+1]);if(size<best){best=size;index=i;}}result.splice(index,2,{...result[index],text:[result[index].text,result[index+1].text].filter(Boolean).join(' ')});}let pending=result.map((s,i)=>i),remaining=budget;const durations=result.map(()=>0);while(pending.length){const sum=pending.reduce((n,i)=>n+weight(result[i]),0),fixed=pending.filter(i=>remaining*weight(result[i])/sum<(i===0?8:5));if(!fixed.length){for(const i of pending)durations[i]=remaining*weight(result[i])/sum;break;}for(const i of fixed){durations[i]=i===0?8:5;remaining-=durations[i];}pending=pending.filter(i=>!fixed.includes(i));}return result.map((s,i)=>({...s,duration:durations[i]}));}
export function fitTiming(scenes:Scene[],duration:number):Scene[]{return minimumSceneTiming(scenes,duration);}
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
