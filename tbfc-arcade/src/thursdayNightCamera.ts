export const defaultThursdayTuning = { distance: 6.5, height: 2.7, lookAhead: 3, targetHeight: 1, yawOffset: 0, fov: 60 };
export type ThursdayTuning = typeof defaultThursdayTuning;
/** Fixed world orientation: possession and changes of ends never rotate the camera. */
export function thursdayNightYaw(offsetDegrees = 0) {
  const yaw = -Math.PI / 2 + offsetDegrees * Math.PI / 180;
  return Math.atan2(Math.sin(yaw), Math.cos(yaw));
}
export function cameraRelativeInput(x: number, z: number, yaw: number): [number, number] {
  return [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
}
export function thursdayNightPose(x: number, z: number, yaw: number, aspect: number, tuning: ThursdayTuning = defaultThursdayTuning) {
  const distance = tuning.distance * Math.max(1, .85 / Math.max(.1, aspect));
  return {
    eye: [x + Math.sin(yaw) * distance, tuning.height, z + Math.cos(yaw) * distance] as const,
    aim: [x - Math.sin(yaw) * tuning.lookAhead, tuning.targetHeight, z - Math.cos(yaw) * tuning.lookAhead] as const,
    fov: tuning.fov,
  };
}
