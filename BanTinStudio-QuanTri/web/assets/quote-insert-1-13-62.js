// Original source clips are inserted into the already mixed narration timeline.
export function quoteSentences(script){return (String(script).match(/[^.!?\n]+[.!?]?/g)||[]).map(s=>s.trim()).filter(Boolean);}
const norm=s=>String(s).toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function quoteTime(script,anchor,cues,duration){
 const text=String(script),index=text.indexOf(anchor);if(index<0)throw Error('Câu đặt clip không còn trong kịch bản. Hãy chọn lại câu.');
 const words=(text.slice(0,index+anchor.length).match(/\S+/g)||[]).length;
 const tokens=(cues||[]).flatMap(c=>c.words?.length?c.words:String(c.text||'').split(/\s+/).filter(Boolean).map((text,i,a)=>({text,start:c.start+(c.end-c.start)*i/a.length,end:c.start+(c.end-c.start)*(i+1)/a.length})));
 const target=norm(text.slice(0,index+anchor.length)).split(' '),all=tokens.flatMap(w=>norm(w.text).split(' ').filter(Boolean).map(text=>({...w,text})));
 if(all.length&&target.length&&target.slice(-Math.min(7,target.length)).join(' ')){
  const tail=target.slice(-7);for(let i=tail.length-1;i<all.length;i++)if(all.slice(i-tail.length+1,i+1).map(w=>w.text).join(' ')===tail.join(' '))return {at:all[i].end,exact:true};
 }
 return {at:duration*words/Math.max(1,(text.match(/\S+/g)||[]).length),exact:false};
}
export function planQuoteInsert(data){
 const q=data.quoteInsert;if(!q?.enabled)return null;
 const source=data.pictures.find(p=>p.id===q.pictureId&&p.kind==='video');if(!source)throw Error('Video gốc để chèn không còn trong tư liệu.');
 const start=Number(q.start),end=Number(q.end);if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>(source.videoDuration||Infinity)+.01)throw Error('Điểm đầu/cuối clip gốc không hợp lệ.');
 const total=data.scenes.reduce((n,s)=>n+s.duration,0),text=data.scenes.map(s=>s.text).join(' ');
 const timing=q.manual?{at:Number(q.at),exact:true}:quoteTime(text,q.anchor,data.cues,total);
 const at=timing.at;if(!Number.isFinite(at)||at<0||at>total+.01)throw Error('Mốc chèn phải nằm trong thời lượng bản tin.');
 const length=end-start,id='quote-'+source.id,sceneId='quote-scene-'+source.id;
 const picture={...source,id,trimStart:start,trimEnd:end,muted:false,volume:1,playback:'hold'};
 const quote={id:sceneId,imageId:id,text:q.caption||'',duration:length,effect:'none',mediaLocked:true,mediaLockSceneId:sceneId};
 const scenes=[],pictures=[...data.pictures,picture];let cursor=0,inserted=false;
 for(const scene of data.scenes){
  const finish=cursor+scene.duration;
  if(!inserted&&at<=finish+.00001){
   const before=Math.max(0,Math.min(scene.duration,at-cursor)),after=scene.duration-before;
   if(before>.00001)scenes.push({...scene,duration:before});
   scenes.push(quote);inserted=true;
   if(after>.00001){const next={...scene,id:scene.id+'-after-quote',duration:after};if(before>.00001){const p=pictures.find(p=>p.id===scene.imageId);if(p?.kind==='video'){const range=Math.max(.001,(p.trimEnd??p.videoDuration)-(p.trimStart||0)),offset=p.playback==='hold'?Math.min(before,range-.001):before%range,clone={...p,id:p.id+'-resume-quote',trimStart:(p.trimStart||0)+offset};pictures.push(clone);next.imageId=clone.id;}}scenes.push(next);}
  }else scenes.push({...scene});
  cursor=finish;
 }
 if(!inserted)scenes.push(quote);
 const cues=(data.cues||[]).flatMap(c=>c.end<=at?[{...c}]:c.start>=at?[{...c,start:c.start+length,end:c.end+length,words:c.words?.map(w=>({...w,start:w.start+length,end:w.end+length}))}]:[{...c,end:at,words:c.words?.filter(w=>w.end<=at)},{...c,start:at+length,end:c.end+length,words:c.words?.filter(w=>w.start>=at).map(w=>({...w,start:w.start+length,end:w.end+length}))}]);
 return {at,length,total,picture,quote,exact:timing.exact,data:{...data,quoteInsert:undefined,pictures,scenes,cues,transition:'cut',videoFrames:undefined}};
}
export async function prepareQuoteInsert(data,audio,clipAudio){
 const plan=planQuoteInsert(data);if(!plan)return {data,audio};
 const raw=await clipAudio([plan.picture],[plan.quote]);if(!raw)throw Error('Không đọc được tiếng gốc của clip đã chọn.');
 const rate=audio?.sampleRate||raw.sampleRate,channels=Math.max(audio?.numberOfChannels||1,raw.numberOfChannels),duration=Math.max(plan.total+2,audio?.duration||0)+plan.length;
 const output=new AudioBuffer({length:Math.ceil(duration*rate),numberOfChannels:channels,sampleRate:rate}),cut=Math.round(plan.at*rate),gap=Math.round(plan.length*rate);
 for(let c=0;c<channels;c++){const out=output.getChannelData(c);if(audio){const source=audio.getChannelData(Math.min(c,audio.numberOfChannels-1));out.set(source.subarray(0,Math.min(cut,source.length)),0);const rest=source.subarray(Math.min(cut,source.length));out.set(rest.subarray(0,Math.max(0,out.length-cut-gap)),cut+gap);}const rawCh=raw.getChannelData(Math.min(c,raw.numberOfChannels-1));for(let i=0;i<gap&&cut+i<out.length;i++){const pos=i/rate*raw.sampleRate,j=Math.floor(pos),f=pos-j;out[cut+i]=(rawCh[j]||0)*(1-f)+(rawCh[j+1]||0)*f;}}
 return {data:plan.data,audio:output,plan};
}
export function QuoteInsertPanel({runtime,pictures,script,cues,duration,value,onChange,onPreview,disabled}){
 const h=runtime.createElement,videos=pictures.filter(p=>p.kind==='video'),sentences=quoteSentences(script),q=value||{enabled:false,pictureId:videos[0]?.id||'',anchor:sentences[0]||'',start:0,end:5,at:8,manual:false,caption:''};
 const update=patch=>onChange({...q,...patch}),pic=videos.find(p=>p.id===q.pictureId);
 return h('details',{className:'card',style:{padding:16,margin:'16px 0'},open:!!q.enabled},h('summary',null,'Chèn clip gốc có tiếng · Bản thử'),h('p',{className:'micro'},'Ngắt lời dẫn, phát hình và tiếng thật, rồi tiếp tục lời dẫn. Trong đoạn chèn, nhạc nền được tạm dừng.'),!videos.length?h('p',null,'Thêm video gốc trong Ảnh & video trước.'):h('div',null,
 h('label',null,h('input',{type:'checkbox',checked:q.enabled,disabled,onChange:e=>update({enabled:e.target.checked})}),' Bật đoạn chèn'),
 h('label',{className:'field-label'},'Video gốc',h('select',{value:q.pictureId,disabled,onChange:e=>{const p=videos.find(p=>p.id===e.target.value);update({pictureId:p.id,start:p.trimStart||0,end:Math.min(p.videoDuration,(p.trimStart||0)+5)});}},videos.map(p=>h('option',{key:p.id,value:p.id},p.name)))),
 h('label',{className:'field-label'},'Chèn sau câu',h('select',{value:q.anchor,disabled,onChange:e=>{const anchor=e.target.value,t=quoteTime(script,anchor,cues,duration||8);update({anchor,at:Number(t.at.toFixed(2)),manual:false});}},sentences.map((s,i)=>h('option',{key:i,value:s},s)))),
 h('p',{className:'micro'},'Mốc theo câu là ước tính nếu chưa có phụ đề căn theo voice. Nghe thử rồi chỉnh mốc giây để khớp chính xác.'),
 ...[['start','Điểm đầu video gốc (giây)'],['end','Điểm cuối video gốc (giây)'],['at','Mốc chèn trong lời dẫn (giây)']].map(([key,label])=>h('label',{key,className:'field-label'},label,h('input',{type:'number',min:0,step:.05,value:q[key],disabled,onChange:e=>update({[key]:Number(e.target.value),...(key==='at'?{manual:true}:{})})}))),
 pic&&h('video',{key:pic.id,src:pic.url,'data-source-video':true,controls:true,preload:'metadata',style:{width:'100%',maxHeight:260},onLoadedMetadata:e=>{e.currentTarget.currentTime=q.start||0;},onTimeUpdate:e=>{if(e.currentTarget.currentTime>=q.end){e.currentTarget.pause();e.currentTarget.currentTime=q.start;}}}),
 h('p',{className:'micro'},'Đoạn chèn được giữ đúng độ dài bạn cắt; không bị chia lại theo nhịp 5–8 giây.'),
 h('button',{className:'button primary',disabled:disabled||!q.enabled,onClick:onPreview},'Xem và nghe bản chèn thử')));
}
