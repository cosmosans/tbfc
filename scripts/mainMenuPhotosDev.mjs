import {loadingScreenDev} from './loadingScreenDev.mjs';
export function validateMenuPhotos(value){
 if(value?.version!==1||!Array.isArray(value.images)||value.images.length>5)throw Error('Choose up to five menu photos.');
 const ids=new Set();
 for(const image of value.images){
  if(!['kick','career','practice','achievements','settings'].includes(image.id)||ids.has(image.id))throw Error('Choose a unique main menu tile.');
  ids.add(image.id);
  if(typeof image.file!=='string'||!/^capture-[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(image.file))throw Error('Invalid photo filename.');
 }
 return {version:1,images:value.images.map(({id,file})=>({id,file}))};
}
export const mainMenuPhotosDev=()=>loadingScreenDev({name:'main-menu-photos',prefix:'/__menu-photos',manifest:'tbfc-arcade/src/mainMenuPhotos.json',images:'public/arcade-menu',validate:validateMenuPhotos});
