import saved from './mainMenuPhotos.json';
export const menuPhotoTiles = {kick:'Kick Off',career:'Career Mode',practice:'Practice',achievements:'Challenges',settings:'Settings'};
export type MenuPhoto = {id:string;file:string};
export type MenuPhotos = {version:number;images:MenuPhoto[]};
let photos:MenuPhotos=saved;
export const getMenuPhotos=()=>structuredClone(photos);
export const setMenuPhotos=(value:MenuPhotos)=>{photos=structuredClone(value)};
export const menuPhotoUrl=(file:string)=>`${import.meta.env.BASE_URL}arcade-menu/${encodeURIComponent(file)}`;
export function applyMenuPhotos(host:HTMLElement){
 for(const photo of photos.images){
  if(!(photo.id in menuPhotoTiles))continue;
  host.querySelector<HTMLElement>(`.home-tile--${photo.id}`)?.style.setProperty('--tile-art',`url("${menuPhotoUrl(photo.file)}")`);
 }
}
