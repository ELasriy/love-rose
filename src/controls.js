import { MOUSE, TOUCH, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Soft envelopes leave room to inspect the glyphs without dollying through the bloom.
const volumes = [
  { center: new Vector3(0, 1.42, 0), radii: new Vector3(2.32, 0.87, 2.32) },
  { center: new Vector3(-0.06, -1.25, 0), radii: new Vector3(0.32, 2.35, 0.30) },
];

export function createControls(camera, canvas, config, onInteraction) {
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.rotateSpeed = 0.58;
  controls.zoomSpeed = 0.82;
  controls.panSpeed = 0.60;
  controls.maxDistance = 32;
  controls.maxTargetRadius = 2.76;
  controls.minPolarAngle = 0.025;
  controls.maxPolarAngle = Math.PI - 0.025;
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
  controls.autoRotateSpeed = Math.max(0, config.rotationSpeed) * 30 / Math.PI;

  let holding = false;
  let resumeAt = 0;
  controls.addEventListener('start', () => {
    holding = true;
    onInteraction();
  });
  controls.addEventListener('end', () => {
    holding = false;
    resumeAt = performance.now() + 3400;
  });

  const ray = new Vector3();
  const origin = new Vector3();
  const scaled = new Vector3();
  function keepOutside() {
    ray.copy(camera.position).sub(controls.target).normalize();
    let minimum = 0.21;
    for (const { center, radii } of volumes) {
      origin.copy(controls.target).sub(center).divide(radii);
      scaled.copy(ray).divide(radii);
      const a = scaled.lengthSq();
      const b = origin.dot(scaled);
      const c = origin.lengthSq() - 1;
      const discriminant = b * b - a * c;
      if (discriminant >= 0) {
        const first = (-b - Math.sqrt(discriminant)) / a;
        const last = (-b + Math.sqrt(discriminant)) / a;
        if (last > 0 && (first < camera.position.distanceTo(controls.target) + 0.45)) {
          minimum = Math.max(minimum, last + 0.12);
        }
      }
    }
    if (camera.position.distanceToSquared(controls.target) < minimum * minimum) {
      camera.position.copy(controls.target).addScaledVector(ray, minimum);
    }
  }

  return {
    controls,
    frame(delta, autoRotate) {
      controls.autoRotate = autoRotate && !holding && performance.now() > resumeAt;
      controls.update(delta);
      keepOutside();
    },
    reset(target, pauseRotation = false) {
      controls.autoRotate = false;
      holding = false;
      resumeAt = pauseRotation ? performance.now() + 2000 : 0;
      // Discard any residual damping before accepting the new pose.
      const position = camera.position.clone();
      controls.enableDamping = false;
      controls.update(0);
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update(0);
      controls.enableDamping = true;
    },
  };
}
