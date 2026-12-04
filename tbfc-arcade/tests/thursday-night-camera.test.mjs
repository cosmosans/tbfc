import test from 'node:test';
import assert from 'node:assert/strict';
import {thursdayNightYaw, cameraRelativeInput, thursdayNightPose} from '../src/thursdayNightCamera.ts';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('default view has one fixed orientation and only manual tuning changes it',()=>{
 close(thursdayNightYaw(),-Math.PI/2);
 close(thursdayNightYaw(90),0);
 close(thursdayNightYaw(-90),-Math.PI);
 const pose=thursdayNightPose(4,2,thursdayNightYaw(),16/9);
 assert.ok(pose.eye[0]<4);
 assert.ok(pose.aim[0]>4);
});
test('camera-relative movement remains orthogonal at every manually selected camera angle',()=>{
 for(const yaw of [-Math.PI/2,-.5,0,.5,Math.PI/2]){
  const right=cameraRelativeInput(1,0,yaw),forward=cameraRelativeInput(0,-1,yaw);
  close(Math.hypot(...right),1);close(Math.hypot(...forward),1);
  close(right[0]*forward[0]+right[1]*forward[1],0);
 }
 close(cameraRelativeInput(0,-1,-Math.PI/2)[0],1);
 close(cameraRelativeInput(0,-1,Math.PI/2)[0],-1);
});
test('camera follows player position rather than ball position',()=>{
 const a=thursdayNightPose(1,2,-Math.PI/2,16/9),b=thursdayNightPose(7,5,-Math.PI/2,16/9);
 close(b.eye[0]-a.eye[0],6);close(b.eye[2]-a.eye[2],3);
 close(b.aim[0]-a.aim[0],6);close(b.aim[2]-a.aim[2],3);
 assert.ok(a.eye[1]<3);
});
test('custom geometry and field of view are applied relative to the player',()=>{
 const tuning={distance:10,height:4,lookAhead:5,targetHeight:2,yawOffset:0,fov:75};
 const pose=thursdayNightPose(7,3,-Math.PI/2,16/9,tuning);
 close(pose.eye[0],-3);close(pose.eye[1],4);close(pose.eye[2],3);
 close(pose.aim[0],12);close(pose.aim[1],2);close(pose.fov,75);
});

test('a change of ends places the low camera behind the opposite attacking direction',()=>{
 const first=thursdayNightYaw(),second=thursdayNightYaw(180);
 const a=thursdayNightPose(7,3,first,16/9),b=thursdayNightPose(7,3,second,16/9);
 close(a.eye[0]-7,-(b.eye[0]-7));
 close(a.aim[0]-7,-(b.aim[0]-7));
 close(a.eye[1],b.eye[1]);
 close(cameraRelativeInput(0,-1,first)[0],1);
 close(cameraRelativeInput(0,-1,second)[0],-1);
});
