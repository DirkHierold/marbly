import * as THREE from 'three';

export class GyroControls {
  private tilt = new THREE.Vector2(0, 0);
  private hasPermission = false;
  private useKeyboard = true;
  private keyboardTilt = new THREE.Vector2(0, 0);
  private keys: Set<string> = new Set();

  async init(): Promise<void> {
    // Setup keyboard controls
    window.addEventListener('keydown', this.onKeyDown.bind(this));
    window.addEventListener('keyup', this.onKeyUp.bind(this));

    // Check if DeviceOrientation API is available
    if (typeof DeviceOrientationEvent !== 'undefined') {
      // For iOS 13+ we need to request permission
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        // Will be called when user clicks start button
        return;
      } else {
        // Android or older iOS, no permission needed
        this.enableGyroscope();
      }
    }
  }

  async requestPermission(): Promise<boolean> {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        if (permission === 'granted') {
          this.enableGyroscope();
          return true;
        }
      } catch (error) {
        console.error('Permission denied:', error);
      }
    } else {
      this.enableGyroscope();
      return true;
    }
    return false;
  }

  private enableGyroscope(): void {
    this.hasPermission = true;
    this.useKeyboard = false;
    window.addEventListener('deviceorientation', this.onDeviceOrientation.bind(this));
  }

  private onDeviceOrientation(event: DeviceOrientationEvent): void {
    if (event.beta !== null && event.gamma !== null) {
      // Beta is front-to-back tilt (-180 to 180)
      // Gamma is left-to-right tilt (-90 to 90)

      // Normalize to -1 to 1 range
      const beta = THREE.MathUtils.clamp(event.beta / 45, -1, 1);
      const gamma = THREE.MathUtils.clamp(event.gamma / 45, -1, 1);

      // Map to tilt (invert for natural feel)
      this.tilt.x = -gamma; // Negative because tilting right should roll right
      this.tilt.y = beta;   // Forward tilt
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.keys.add(event.key.toLowerCase());
    this.updateKeyboardTilt();
  }

  private onKeyUp(event: KeyboardEvent): void {
    this.keys.delete(event.key.toLowerCase());
    this.updateKeyboardTilt();
  }

  private updateKeyboardTilt(): void {
    this.keyboardTilt.set(0, 0);

    if (this.keys.has('arrowleft') || this.keys.has('a')) {
      this.keyboardTilt.x = -1;
    }
    if (this.keys.has('arrowright') || this.keys.has('d')) {
      this.keyboardTilt.x = 1;
    }
    if (this.keys.has('arrowup') || this.keys.has('w')) {
      this.keyboardTilt.y = 1;
    }
    if (this.keys.has('arrowdown') || this.keys.has('s')) {
      this.keyboardTilt.y = -1;
    }

    // Normalize diagonal movement
    if (this.keyboardTilt.length() > 1) {
      this.keyboardTilt.normalize();
    }
  }

  getTilt(): { x: number; z: number } {
    if (this.useKeyboard) {
      return { x: this.keyboardTilt.x, z: this.keyboardTilt.y };
    }
    return { x: this.tilt.x, z: this.tilt.y };
  }

  isUsingGyroscope(): boolean {
    return !this.useKeyboard && this.hasPermission;
  }
}
