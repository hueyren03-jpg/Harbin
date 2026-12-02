export const formats='image/jpeg,image/png,image/webp';
const storeName='photos';
type NewPhoto={visit:string; image:Blob; addedAt:number};
export type Photo=NewPhoto&{id:number};
let connection:Promise<IDBDatabase>|undefined;

function database(){
 if(!connection)connection=new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open('white-atlas-journal',1);
  request.onupgradeneeded=()=>{
   request.result.createObjectStore(storeName,{keyPath:'id',autoIncrement:true}).createIndex('visit','visit');
  };
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error('Storage unavailable'));
  request.onsuccess=()=>{
   const db=request.result;
   db.onversionchange=()=>{db.close();connection=undefined;};
   resolve(db);
  };
 }).catch((error:unknown)=>{connection=undefined;throw error;});
 return connection;
}

async function perform<T>(mode:IDBTransactionMode, requestFor:(store:IDBObjectStore)=>IDBRequest<T>){
 const db=await database();
 return new Promise<T>((resolve,reject)=>{
  const tx=db.transaction(storeName,mode);
  const request=requestFor(tx.objectStore(storeName));
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error??new Error('Storage transaction aborted'));
 });
}
export const loadPhotos=(visit:string):Promise<Photo[]>=>perform('readonly',store=>store.index('visit').getAll(visit));
export const savePhoto=(visit:string,image:Blob)=>perform('readwrite',store=>store.add({visit,image,addedAt:Date.now()} satisfies NewPhoto));
export const removePhoto=(id:number)=>perform('readwrite',store=>store.delete(id));

export async function preparePhoto(file:File):Promise<Blob>{
 if(file.size<12||file.size>20*1024*1024)throw new Error('Unexpected image size');
 const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const jpg=b[0]===0xff&&b[1]===0xd8&&b[2]===0xff;
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v);
 const webp=[82,73,70,70].every((v,i)=>b[i]===v)&&[87,69,66,80].every((v,i)=>b[i+8]===v);
 if(!jpg&&!png&&!webp)throw new Error('Unsupported image');
 const image=await createImageBitmap(new Blob([file],{type:jpg?'image/jpeg':png?'image/png':'image/webp'}),{imageOrientation:'from-image'});
 try {
  if(image.width*image.height>50_000_000)throw new Error('Image resolution is too large');
  const scale=Math.min(1,1800/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext('2d',{alpha:false});
  if(!context)throw new Error('Image processing unavailable');
  context.fillStyle='#eeeae3';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image conversion failed')),'image/jpeg',0.88));
 } finally {image.close();}
}
