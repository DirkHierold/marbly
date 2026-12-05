import * as THREE from 'three';

export class CameraController {
  private camera: THREE.PerspectiveCamera;
  private offset = new THREE.Vector3(0, 8, 12);
  private lookAtOffset = new THREE.Vector3(0, 0, -3);
  private currentPosition = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3();
  private smoothness = 5;

  constructor(camera: THREE.PerspectiveCamera, target: THREE.Vector3) {
    this.camera = camera;
    this.snapTo(target);
  }

  /** Jump straight to the target without easing (start / restart). */
  snapTo(target: THREE.Vector3): void {
    this.currentPosition.copy(target).add(this.offset);
    this.currentLookAt.copy(target).add(this.lookAtOffset);
    this.apply();
  }

  update(target: THREE.Vector3, deltaTime: number): void {
    const desiredPosition = target.clone().add(this.offset);
    const desiredLookAt = target.clone().add(this.lookAtOffset);
    const alpha = 1 - Math.exp(-this.smoothness * deltaTime);
    this.currentPosition.lerp(desiredPosition, alpha);
    this.currentLookAt.lerp(desiredLookAt, alpha);
    this.apply();
  }

  private apply(): void {
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }
}
