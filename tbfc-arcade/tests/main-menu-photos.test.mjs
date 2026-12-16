import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMenuPhotos} from '../../scripts/mainMenuPhotosDev.mjs';
test('menu photos allow defaults and one assignment per known tile',()=>{
 assert.deepEqual(validateMenuPhotos({version:1,images:[]}),{version:1,images:[]});
 const photo={id:'career',file:'capture-123.jpg'};
 assert.deepEqual(validateMenuPhotos({version:1,images:[photo]}).images,[photo]);
 assert.throws(()=>validateMenuPhotos({version:1,images:[photo,photo]}));
 assert.throws(()=>validateMenuPhotos({version:1,images:[{...photo,id:'debug'}]}));
 assert.throws(()=>validateMenuPhotos({version:1,images:[{...photo,file:'../outside.jpg'}]}));
});
