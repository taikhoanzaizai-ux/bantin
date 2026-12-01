(() => {
 let revision=0,chain=Promise.resolve();
 function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('qbt-music-preference',1);req.onupgradeneeded=()=>req.result.createObjectStore('settings');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 window.qbtMusicPreference={
  save(value){revision++;chain=chain.catch(()=>{}).then(async()=>{const database=await db();try{await new Promise((resolve,reject)=>{const tx=database.transaction('settings','readwrite');tx.objectStore('settings').put(value,'last');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{database.close();}});return chain;},
  async restore(apply){const initial=revision;const database=await db();let value;try{value=await new Promise((resolve,reject)=>{const req=database.transaction('settings','readonly').objectStore('settings').get('last');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}finally{database.close();}if(initial===revision&&value)await apply(value);}
 };
})();
