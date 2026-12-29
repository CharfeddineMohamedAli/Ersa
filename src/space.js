/* The 3D view that solids and models share. x goes right, y goes up and z comes toward the viewer. */

export const DISTANCE = 7;
export const LIGHT = [-0.45, 0.65, 0.61];
/** The usual view: a little to the side and from above. */
export const CORNER = { yaw: 0.6, tilt: 0.42 };
/** The named views, as angles in radians. */
export const VIEWS = {
  front: { yaw: 0, tilt: 0 },
  back: { yaw: Math.PI, tilt: 0 },
  side: { yaw: -Math.PI / 2, tilt: 0 },
  top: { yaw: 0, tilt: Math.PI / 2 },
  bottom: { yaw: 0, tilt: -Math.PI / 2 },
  corner: CORNER,
};

/** Returns a function that turns a point the way the camera sees it. */
export function turner(yaw, tilt) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    ct = Math.cos(tilt),
    st = Math.sin(tilt);
  return ([x, y, z]) => {
    const Z = z * cy - x * sy;
    return [x * cy + z * sy, y * ct - Z * st, y * st + Z * ct];
  };
}
