import * as T from 'three';

export type AimIndicatorTarget = {
  position: T.Vector3;
  aim: readonly number[];
  facing: readonly number[];
};

/** Ground-plane markers follow analog aim, independently of sprite pose snapping. */
export function createAimIndicators(scene: T.Scene) {
  const shape = new T.Shape();
  shape.moveTo(1.12, 0);
  shape.lineTo(.68, .19);
  shape.lineTo(.68, -.19);
  shape.closePath();
  const geometry = new T.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  const fill = new T.MeshBasicMaterial({color:0xffed9b,side:T.DoubleSide,depthWrite:false,toneMapped:false});
  const outline = new T.MeshBasicMaterial({color:0x16110b,side:T.DoubleSide,depthWrite:false,toneMapped:false});
  const markers:T.Group[] = [];
  return {
    update(targets: readonly AimIndicatorTarget[]) {
      while(markers.length < targets.length) {
        const marker = new T.Group();
        const border = new T.Mesh(geometry,outline);
        // Scale around the triangle's center, keeping a dark outline on every edge.
        border.scale.set(1.16,1,1.24);border.position.x=-.13;
        const triangle = new T.Mesh(geometry,fill);triangle.position.y=.012;
        marker.add(border,triangle);scene.add(marker);markers.push(marker);
      }
      markers.forEach((marker,index)=>{
        const target=targets[index];marker.visible=!!target;
        if(!target)return;
        const [x,z]=Math.hypot(target.aim[0],target.aim[1])>.22?target.aim:target.facing;
        marker.position.set(target.position.x,.065,target.position.z);
        marker.rotation.y=-Math.atan2(z,x);
      });
    },
    dispose(){markers.forEach(marker=>scene.remove(marker));geometry.dispose();fill.dispose();outline.dispose();},
  };
}
