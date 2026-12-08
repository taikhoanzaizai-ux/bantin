import {defaultIntro,type IntroConfig} from './intro';
export async function serializeIntro(_config:IntroConfig,_encode:(blob:Blob)=>Promise<string>){return {value:defaultIntro(),bytes:0};}
export async function restoreIntro(_raw:unknown,_onURL:(url:string)=>void):Promise<IntroConfig>{return defaultIntro();}
