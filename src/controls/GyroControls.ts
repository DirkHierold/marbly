import * as THREE from 'three';

/** iOS 13+ exposes a static permission request on DeviceOrientationEvent. */
type OrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionState>;
};

/** Device tilt (degrees) that maps to full force. */
const MAX_TILT_DEGREES = 45;

/**
 * Tilt input from the device gyroscope, with WASD / arrow keys as fallback.
 * Tilt x: +1 = roll right, -1 = roll left. Tilt z: +1 = roll towards the camera, -1 = roll away.
 */
export class GyroControls {
  private tilt = new THREE.Vector2(0, 0);
  private keyboardTilt = new THREE.Vector2(0, 0);
  private keys = new Set<string>();
  private gyroActive = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  /** Must be called from a user gesture (tap) so iOS shows its permission prompt. */
  async requestPermission(): Promise<boolean> {
    if (this.gyroActive) return true;
    if (typeof DeviceOrientationEvent === 'undefined') return false;

    const { requestPermission } = DeviceOrientationEvent as OrientationEventWithPermission;
    if (requestPermission) {
      try {
        if ((await requestPermission()) !== 'granted') return false;
      } catch (error) {
        console.error('Gyroscope permission denied:', error);
        return false;
      }
    }

    window.addEventListener('deviceorientation', this.onDeviceOrientation);
    return true;
  }

  private onDeviceOrientation = (event: DeviceOrientationEvent): void => {
    if (event.beta === null || event.gamma === null) return;
    this.gyroActive = true;
    // gamma: left/right tilt, positive when the right edge goes down → roll right.
    this.tilt.x = THREE.MathUtils.clamp(event.gamma / MAX_TILT_DEGREES, -1, 1);
    // beta: front/back tilt, negative when the top edge goes down → roll away from the camera.
    this.tilt.y = THREE.MathUtils.clamp(event.beta / MAX_TILT_DEGREES, -1, 1);
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    this.keys.add(event.key.toLowerCase());
    this.updateKeyboardTilt();
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase());
    this.updateKeyboardTilt();
  };

  private updateKeyboardTilt(): void {
    const pressed = (...names: string[]) => names.some((name) => this.keys.has(name));
    this.keyboardTilt.set(
      (pressed('arrowright', 'd') ? 1 : 0) - (pressed('arrowleft', 'a') ? 1 : 0),
      (pressed('arrowdown', 's') ? 1 : 0) - (pressed('arrowup', 'w') ? 1 : 0)
    );
    if (this.keyboardTilt.length() > 1) this.keyboardTilt.normalize();
  }

  getTilt(): { x: number; z: number } {
    const source = this.gyroActive ? this.tilt : this.keyboardTilt;
    return { x: source.x, z: source.y };
  }

  isUsingGyroscope(): boolean {
    return this.gyroActive;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('deviceorientation', this.onDeviceOrientation);
  }
}
