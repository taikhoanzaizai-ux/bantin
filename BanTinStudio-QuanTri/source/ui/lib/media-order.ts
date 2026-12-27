import type {Picture,Scene} from './news';
export function shuffledMedia<T>(items:T[],random:()=>number=Math.random):T[]{
 const next=[...items];for(let i=next.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[next[i],next[j]]=[next[j],next[i]];}
 if(next.length>1&&next.every((v,i)=>v===items[i]))[next[0],next[1]]=[next[1],next[0]];
 return next;
}
export function scenesForOrder(scenes:Scene[],pictures:Picture[]){return pictures.length?scenes.map((scene,i)=>({...scene,imageId:pictures[i%pictures.length].id,mediaLocked:false,mediaLockSceneId:undefined,mediaMatchReason:undefined})):scenes;}
export function isFileDrag(data:Pick<DataTransfer,'types'|'files'>){return Array.from(data.types||[]).includes('Files')||!!data.files?.length;}

export function playbackSceneOrder(scenes:Scene[],pictures:Picture[]){if(!pictures.length)return scenes;const valid=new Set(pictures.map(p=>p.id)),legacyCollapsed=pictures.length>1&&scenes.length>1&&new Set(scenes.map(s=>s.imageId)).size===1&&scenes.some(s=>s.mediaLocked&&!s.mediaLockSceneId);return scenes.map((scene,index)=>{const scoped=scene.mediaLockSceneId===scene.id,legacyManual=!scene.mediaLockSceneId&&!legacyCollapsed&&!String(scene.mediaMatchReason||'').startsWith('Khớp từ khóa:');if(scene.mediaLocked&&valid.has(scene.imageId)&&(scoped||legacyManual))return scene;return {...scene,imageId:pictures[index%pictures.length].id,mediaLocked:false,mediaLockSceneId:undefined,mediaMatchReason:undefined};});}
