import sharp from 'sharp';
import {mkdir,stat} from 'node:fs/promises';
await mkdir('public/worlds',{recursive:true});
for(let i=1;i<=10;i++){
 const n=String(i).padStart(2,'0');
 for(const [w,h,suffix,budget] of [[1600,900,'',120000],[800,450,'@800',50000]]){
  const out='public/worlds/world-'+n+suffix+'.webp';
  for(const quality of [86,76,65,55]){
   await sharp('design/assets/worlds/world-'+n+'.svg',{density:144}).resize(w,h).webp({quality,effort:6}).toFile(out);
   if((await stat(out)).size<=budget)break;
  }
  const meta=await sharp(out).metadata();if(meta.width!==w||meta.height!==h||(await stat(out)).size>budget)throw new Error('Invalid asset '+out);
  console.log(out,(await stat(out)).size);
 }
}
