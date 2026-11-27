import * as THREE from 'three';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { Marble } from './entities/Marble';
import { Level } from './levels/Level';
import { GyroControls } from './controls/GyroControls';
import { CameraController } from './camera/CameraController';

export class Game {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private physicsWorld: PhysicsWorld | null = null;
  private marble: Marble | null = null;
  private level: Level | null = null;
  private gyroControls: GyroControls;
  private cameraController: CameraController;
  private clock: THREE.Clock;
  private isRunning = false;

  constructor(container: HTMLElement) {
    // Create scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 200);

    // Create camera
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 10, 15);
    this.camera.lookAt(0, 0, 0);

    // Create renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Add lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -50;
    directionalLight.shadow.camera.right = 50;
    directionalLight.shadow.camera.top = 50;
    directionalLight.shadow.camera.bottom = -50;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);

    // Initialize controls and camera controller
    this.gyroControls = new GyroControls();
    this.cameraController = new CameraController(this.camera);
    this.clock = new THREE.Clock();

    // Handle window resize
    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  async init(): Promise<void> {
    // Initialize Rapier physics (auto-initialized with dynamic import)
    this.physicsWorld = new PhysicsWorld();

    // Create level
    this.level = new Level(this.scene, this.physicsWorld);

    // Create marble
    this.marble = new Marble(this.scene, this.physicsWorld);

    // Setup controls
    await this.gyroControls.init();
  }

  start(): void {
    if (!this.physicsWorld || !this.marble) {
      console.error('Game not initialized');
      return;
    }
    this.isRunning = true;
    this.animate();
  }

  stop(): void {
    this.isRunning = false;
  }

  private animate(): void {
    if (!this.isRunning) return;

    requestAnimationFrame(this.animate.bind(this));

    const deltaTime = this.clock.getDelta();

    // Update physics
    if (this.physicsWorld) {
      // Apply gyroscope tilt to gravity
      const tilt = this.gyroControls.getTilt();
      this.physicsWorld.setGravity(tilt.x * 15, -9.81, tilt.z * 15);
      this.physicsWorld.step();
    }

    // Update marble
    if (this.marble) {
      this.marble.update();
    }

    // Update camera
    if (this.marble && this.cameraController) {
      const marblePos = this.marble.getPosition();
      this.cameraController.update(marblePos, deltaTime);
    }

    // Render scene
    this.renderer.render(this.scene, this.camera);
  }

  private onWindowResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  checkWinCondition(): boolean {
    if (!this.marble || !this.level) return false;
    const marblePos = this.marble.getPosition();
    return this.level.checkGoal(marblePos);
  }

  dispose(): void {
    this.stop();
    window.removeEventListener('resize', this.onWindowResize.bind(this));
    this.renderer.dispose();
    if (this.marble) this.marble.dispose();
    if (this.level) this.level.dispose();
  }
}
