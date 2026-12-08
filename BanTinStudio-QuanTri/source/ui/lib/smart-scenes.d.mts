import type {Scene,Picture} from './news';
import type {CaptionCue} from './captions';
export function smartSceneTiming(original:Scene[],baseline:Scene[],cues?:CaptionCue[]):Scene[];
export function matchSceneMedia(scenes:Scene[],pictures:Picture[]):Scene[];
