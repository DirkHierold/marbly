import * as THREE from 'three';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { Marble } from './entities/Marble';
import { Level } from './levels/Level';
import { GyroControls } from './controls/GyroControls';
import { CameraController } from './camera/CameraController';
import { RollingSound } from './audio/RollingSound';

export type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

/** Horizontal gravity at full tilt (m/s²). */
const TILT_FORCE = 15;
/** Frame time cap so a backgrounded tab does not catch up in one jump. */
const MAX_FRAME_TIME = 0.1;

export class Game {
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private physicsWorld = new PhysicsWorld();
  private level: Level;
  private marble: Marble;
  private controls = new GyroControls();
  private cameraController: CameraController;
  private sound = new RollingSound();
  private timer = new THREE.Timer();
  private status: GameStatus = 'ready';
  private frameId = 0;
  private onStatusChange: (status: GameStatus) => void;

  constructor(container: HTMLElement, onStatusChange: (status: GameStatus) => void) {
    this.onStatusChange = onStatusChange;

    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 40, 120);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8d9db6, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(10, 25, 10);
    sun.castShadow = true;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(sun);

    this.level = new Level(this.scene, this.physicsWorld);
    this.marble = new Marble(this.scene, this.physicsWorld, this.level.spawnPosition);
    this.cameraController = new CameraController(this.camera, this.level.spawnPosition);

    window.addEventListener('resize', this.onResize);
    this.timer.connect(document);
    this.frameId = requestAnimationFrame(this.animate);
  }

  /**
   * Starts (or restarts) a run from the spawn point.
   * Call from a tap handler: it asks for gyroscope permission and unlocks audio on iOS.
   */
  async start(): Promise<void> {
    await Promise.all([this.controls.requestPermission(), this.sound.unlock()]);
    this.marble.reset(this.level.spawnPosition);
    this.cameraController.snapTo(this.level.spawnPosition);
    this.setStatus('playing');
  }

  isUsingGyroscope(): boolean {
    return this.controls.isUsingGyroscope();
  }

  private setStatus(status: GameStatus): void {
    if (this.status === status) return;
    this.status = status;
    if (status !== 'playing') this.sound.mute();
    this.onStatusChange(status);
  }

  private animate = (timestamp: number): void => {
    this.frameId = requestAnimationFrame(this.animate);
    this.timer.update(timestamp);
    const deltaTime = Math.min(this.timer.getDelta(), MAX_FRAME_TIME);

    if (this.status === 'playing') {
      const tilt = this.controls.getTilt();
      this.physicsWorld.setGravity(tilt.x * TILT_FORCE, -9.81, tilt.z * TILT_FORCE);
      this.physicsWorld.step(deltaTime);
      this.marble.update();

      const position = this.marble.getPosition();
      this.sound.update(this.marble.getSpeed(), this.marble.isGrounded());

      if (this.level.checkGoal(position)) this.setStatus('won');
      else if (this.level.hasFallen(position)) this.setStatus('lost');
    }

    this.level.update(this.timer.getElapsed());
    this.cameraController.update(this.marble.getPosition(), deltaTime);
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  dispose(): void {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.onResize);
    this.timer.dispose();
    this.controls.dispose();
    this.sound.dispose();
    this.marble.dispose();
    this.level.dispose();
    this.physicsWorld.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
