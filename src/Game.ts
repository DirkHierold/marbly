import * as THREE from 'three';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { Marble } from './entities/Marble';
import { Level } from './levels/Level';
import { GyroControls } from './controls/GyroControls';
import { CameraController } from './camera/CameraController';
import { RollingSound } from './audio/RollingSound';
import { PALETTES, type SceneTheme } from './scene/palette';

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
  private container: HTMLElement;
  private resizeObserver: ResizeObserver;
  private background = new THREE.Color();
  private fog = new THREE.Fog(0xffffff, 25, 70);
  private hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x808080);
  private sun = new THREE.DirectionalLight(0xffffff);

  constructor(container: HTMLElement, theme: SceneTheme, onStatusChange: (status: GameStatus) => void) {
    this.container = container;
    this.onStatusChange = onStatusChange;

    // Distant geometry fades into the background colour.
    this.scene.background = this.background;
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene.add(this.hemisphereLight);
    this.sun.position.set(8, 25, 12);
    this.sun.castShadow = true;
    this.sun.shadow.camera.left = -30;
    this.sun.shadow.camera.right = 30;
    this.sun.shadow.camera.top = 30;
    this.sun.shadow.camera.bottom = -30;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.sun);

    this.level = new Level(this.scene, this.physicsWorld);
    this.marble = new Marble(this.scene, this.physicsWorld, this.level.spawnPosition);
    this.cameraController = new CameraController(this.camera, this.level.spawnPosition);
    this.setTheme(theme);

    // The canvas fills the game area below the header, not the whole window.
    this.resizeObserver = new ResizeObserver(this.onResize);
    this.resizeObserver.observe(container);
    this.onResize();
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

  /** Switch the monochrome scene palette; safe to call mid-game. */
  setTheme(theme: SceneTheme): void {
    const palette = PALETTES[theme];
    this.background.set(palette.background);
    this.fog.color.set(palette.background);
    this.hemisphereLight.intensity = palette.hemisphere;
    this.sun.intensity = palette.sun;
    this.level.applyPalette(palette);
    this.marble.setColor(palette.marble);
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
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  dispose(): void {
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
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
