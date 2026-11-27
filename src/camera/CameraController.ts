import * as THREE from 'three';

export class CameraController {
  private camera: THREE.PerspectiveCamera;
  private offset = new THREE.Vector3(0, 10, 15);
  private lookAtOffset = new THREE.Vector3(0, 0, -3);
  private currentPosition = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3();
  private smoothness = 5;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.currentPosition.copy(camera.position);
  }

  update(targetPosition: THREE.Vector3, deltaTime: number): void {
    // Calculate desired camera position
    const desiredPosition = new THREE.Vector3()
      .copy(targetPosition)
      .add(this.offset);

    // Calculate desired look-at position (slightly ahead of marble)
    const desiredLookAt = new THREE.Vector3()
      .copy(targetPosition)
      .add(this.lookAtOffset);

    // Smooth interpolation
    const alpha = 1 - Math.exp(-this.smoothness * deltaTime);

    this.currentPosition.lerp(desiredPosition, alpha);
    this.currentLookAt.lerp(desiredLookAt, alpha);

    // Apply to camera
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  setOffset(x: number, y: number, z: number): void {
    this.offset.set(x, y, z);
  }

  setSmoothness(smoothness: number): void {
    this.smoothness = smoothness;
  }
}
