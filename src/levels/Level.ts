import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';
import { PhysicsWorld } from '../physics/PhysicsWorld';

const SLAB = 0.5;
const WALL_HEIGHT = 1.5;
const WALL_THICKNESS = 1;

/**
 * Demo level: start platform → ramp up (away from the camera, -z) → raised goal platform.
 * Walls only on the far/outer sides, so the open edges can be rolled off (game over).
 */
export class Level {
  readonly spawnPosition = new THREE.Vector3(0, 2, 2);
  /** Below this height the marble has fallen off the level. */
  readonly fallHeight = -8;

  private scene: THREE.Scene;
  private physicsWorld: PhysicsWorld;
  private objects: THREE.Object3D[] = [];
  private goalPosition = new THREE.Vector3();
  private goalRadius = 1.5;
  private goalRing: THREE.Mesh | null = null;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.build();
  }

  private build(): void {
    // Start platform: 10×10, top surface at y = 0.
    const startSize = 10;
    const startTop = 0;
    this.createBox(new THREE.Vector3(0, startTop - SLAB / 2, 0), startSize, SLAB, startSize, 0x4caf50);
    // Back wall only (behind the spawn); the front edge leads onto the ramp.
    this.createWall(0, startTop, startSize / 2 + WALL_THICKNESS / 2, startSize + 2 * WALL_THICKNESS, WALL_THICKNESS);
    this.createWall(-(startSize / 2 + WALL_THICKNESS / 2), startTop, 0, WALL_THICKNESS, startSize);
    this.createWall(startSize / 2 + WALL_THICKNESS / 2, startTop, 0, WALL_THICKNESS, startSize);

    // Ramp rising towards -z. Its top surface starts slightly inside the start platform so there is no seam.
    const rampWidth = 6;
    const rampLength = 12;
    const rampAngle = THREE.MathUtils.degToRad(15);
    const rampStart = new THREE.Vector3(0, startTop, -startSize / 2 + 0.3);
    const rampEnd = new THREE.Vector3(
      0,
      startTop + Math.sin(rampAngle) * rampLength,
      rampStart.z - Math.cos(rampAngle) * rampLength
    );
    const rampRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rampAngle);
    const rampNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(rampRotation);
    const rampCenter = rampStart.clone().add(rampEnd).multiplyScalar(0.5).addScaledVector(rampNormal, -SLAB / 2);
    this.createBox(rampCenter, rampWidth, SLAB, rampLength, 0x9e9eb8, rampRotation);

    // Goal platform: flush with the top of the ramp.
    const goalSize = 8;
    const goalTop = rampEnd.y;
    const goalCenterZ = rampEnd.z - goalSize / 2;
    this.createBox(new THREE.Vector3(0, goalTop - SLAB / 2, goalCenterZ), goalSize, SLAB, goalSize, 0x5c6bc0);
    this.createWall(0, goalTop, goalCenterZ - goalSize / 2 - WALL_THICKNESS / 2, goalSize + 2 * WALL_THICKNESS, WALL_THICKNESS);
    this.createWall(-(goalSize / 2 + WALL_THICKNESS / 2), goalTop, goalCenterZ, WALL_THICKNESS, goalSize);
    this.createWall(goalSize / 2 + WALL_THICKNESS / 2, goalTop, goalCenterZ, WALL_THICKNESS, goalSize);

    this.goalPosition.set(0, goalTop, goalCenterZ - 1);
    this.createGoalIndicator();
  }

  /** A wall standing on a surface at height `baseY`. */
  private createWall(x: number, baseY: number, z: number, width: number, depth: number): void {
    this.createBox(new THREE.Vector3(x, baseY + WALL_HEIGHT / 2 - SLAB / 2, z), width, WALL_HEIGHT + SLAB, depth, 0x757575);
  }

  private createBox(
    position: THREE.Vector3,
    width: number,
    height: number,
    depth: number,
    color: number,
    rotation = new THREE.Quaternion()
  ): void {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color })
    );
    mesh.position.copy(position);
    mesh.quaternion.copy(rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.add(mesh);

    const colliderDesc = RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2)
      .setTranslation(position.x, position.y, position.z)
      .setRotation({ x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w })
      .setFriction(0.9);
    this.physicsWorld.createCollider(colliderDesc);
  }

  private createGoalIndicator(): void {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(this.goalRadius, this.goalRadius, 0.1, 48),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffa000, emissiveIntensity: 0.6 })
    );
    ring.position.copy(this.goalPosition);
    ring.position.y += 0.05;
    ring.receiveShadow = true;
    this.goalRing = ring;
    this.add(ring);

    const light = new THREE.PointLight(0xffd54f, 2, 10);
    light.position.copy(this.goalPosition);
    light.position.y += 2;
    this.add(light);
  }

  private add(object: THREE.Object3D): void {
    this.scene.add(object);
    this.objects.push(object);
  }

  /** Gentle pulse on the goal so it is easy to spot. */
  update(elapsed: number): void {
    if (this.goalRing?.material instanceof THREE.MeshStandardMaterial) {
      this.goalRing.material.emissiveIntensity = 0.5 + Math.sin(elapsed * 3) * 0.3;
    }
  }

  checkGoal(marblePosition: THREE.Vector3): boolean {
    const dx = marblePosition.x - this.goalPosition.x;
    const dz = marblePosition.z - this.goalPosition.z;
    const onTop = Math.abs(marblePosition.y - this.goalPosition.y) < 1.5;
    return onTop && Math.hypot(dx, dz) < this.goalRadius;
  }

  hasFallen(marblePosition: THREE.Vector3): boolean {
    return marblePosition.y < this.fallHeight;
  }

  dispose(): void {
    for (const object of this.objects) {
      this.scene.remove(object);
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (object.material instanceof THREE.Material) object.material.dispose();
      }
    }
    this.objects = [];
  }
}
