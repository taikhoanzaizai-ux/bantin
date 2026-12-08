import {imageEffects,type ImageEffectId} from './video-options';
import type {Picture,Scene} from './news';
export type IntroPreset='alert'|'world'|'update';
export type IntroEffect='impact'|'rush'|'sweep'|'none'|'zoom-in'|'zoom-out'|'shake'|'noir'|ImageEffectId;
export type IntroClip={id:string;title:string;duration:number;preset:IntroPreset;effect:IntroEffect;sourcePictureId?:string;picture?:Picture};
export type IntroConfig={footerId?:string;useNewsMedia?:boolean;showTitles?:boolean;enabled:boolean;sound:boolean;volume:number;clips:IntroClip[]};
export const introPresets=[{id:'alert',name:'Tin nóng · Đỏ tốc độ'},{id:'world',name:'Diễn biến · Vòng tin'},{id:'update',name:'Cập nhật · Tiêu điểm'}] as const;
export const introEffects=[{id:'impact',name:'Dồn nhịp · Zoom mạnh'},{id:'rush',name:'Lướt nhanh'},{id:'sweep',name:'Quét chéo'},{id:'zoom-in',name:'Zoom tiến chậm'},{id:'zoom-out',name:'Zoom lùi chậm'},{id:'shake',name:'Rung nhẹ khi vào đoạn'},{id:'noir',name:'Đen trắng · Tương phản'},{id:'none',name:'Không hiệu ứng'},...imageEffects.map(e=>({id:e.id,name:e.label}))] as const;
export function defaultIntro():IntroConfig{return {footerId:'off',useNewsMedia:false,showTitles:false,enabled:false,sound:false,volume:0,clips:[]};}
export function introSeconds(_config?:IntroConfig){return 0;}
export function introAt(_config:IntroConfig|undefined,_time:number):{clip:IntroClip;index:number;start:number;elapsed:number;progress:number}|null{return null;}
export function resolvedIntro(_config:IntroConfig,_pictures:Picture[]=[]):IntroConfig{return defaultIntro();}
export function introMedia(_config?:IntroConfig,_sourcePictures:Picture[]=[]):{pictures:Picture[];scenes:Scene[]}{return {pictures:[],scenes:[]};}
export function validateIntro(_raw:unknown):IntroConfig{return defaultIntro();}
export function moveIntro(_config:IntroConfig,_from:number,_to:number){return defaultIntro();}
export function frameRequest(data:{intro?:IntroConfig;pictures:Picture[];scenes:Scene[]},time:number){return {pictures:data.pictures,scenes:data.scenes,time:Math.max(0,Math.min(time,Math.max(0,data.scenes.reduce((sum,scene)=>sum+scene.duration,0)-.001)))};}
export function shiftCues<T extends {start:number;end:number;words?:{start:number;end:number}[]}>(cues:T[],offset:number):T[]{return cues.map(cue=>({...cue,start:cue.start+offset,end:cue.end+offset,words:cue.words?.map(word=>({...word,start:word.start+offset,end:word.end+offset}))}));}
