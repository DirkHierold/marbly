import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { createCheckerTexture, type ScenePalette } from '../scene/palette';

type SurfaceRole = 'platform' | 'wall';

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
  private goalDisc: THREE.Mesh | null = null;
  /** Shared side material per role; tops are per box because the checker repeat depends on the box size. */
  private sideMaterials: Record<SurfaceRole, THREE.MeshStandardMaterial> = {
    platform: new THREE.MeshStandardMaterial({ roughness: 1 }),
    wall: new THREE.MeshStandardMaterial({ roughness: 1 }),
  };
  private topMaterials: Record<SurfaceRole, THREE.MeshStandardMaterial[]> = { platform: [], wall: [] };

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.build();
  }

  private build(): void {
    // Start platform: 10×10, top surface at y = 0.
    const startSize = 10;
    const startTop = 0;
    this.createBox(new THREE.Vector3(0, startTop - SLAB / 2, 0), startSize, SLAB, startSize, 'platform');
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
    this.createBox(rampCenter, rampWidth, SLAB, rampLength, 'platform', rampRotation);

    // Goal platform: flush with the top of the ramp.
    const goalSize = 8;
    const goalTop = rampEnd.y;
    const goalCenterZ = rampEnd.z - goalSize / 2;
    this.createBox(new THREE.Vector3(0, goalTop - SLAB / 2, goalCenterZ), goalSize, SLAB, goalSize, 'platform');
    this.createWall(0, goalTop, goalCenterZ - goalSize / 2 - WALL_THICKNESS / 2, goalSize + 2 * WALL_THICKNESS, WALL_THICKNESS);
    this.createWall(-(goalSize / 2 + WALL_THICKNESS / 2), goalTop, goalCenterZ, WALL_THICKNESS, goalSize);
    this.createWall(goalSize / 2 + WALL_THICKNESS / 2, goalTop, goalCenterZ, WALL_THICKNESS, goalSize);

    this.goalPosition.set(0, goalTop, goalCenterZ - 1);
    this.createGoalIndicator();
  }

  /** A wall standing on a surface at height `baseY`. */
  private createWall(x: number, baseY: number, z: number, width: number, depth: number): void {
    this.createBox(new THREE.Vector3(x, baseY + WALL_HEIGHT / 2 - SLAB / 2, z), width, WALL_HEIGHT + SLAB, depth, 'wall');
  }

  private createBox(
    position: THREE.Vector3,
    width: number,
    height: number,
    depth: number,
    role: SurfaceRole,
    rotation = new THREE.Quaternion()
  ): void {
    const top = new THREE.MeshStandardMaterial({ roughness: 1, map: createCheckerTexture(width, depth) });
    this.topMaterials[role].push(top);
    const side = this.sideMaterials[role];
    // BoxGeometry face order: +x, -x, +y (top), -y, +z, -z.
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), [side, side, top, side, side, side]);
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

  /** Black/white checkered finish disc, independent of the theme. */
  private createGoalIndicator(): void {
    const side = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 1 });
    const top = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      map: createCheckerTexture(2 * this.goalRadius, 2 * this.goalRadius, 1),
    });
    // CylinderGeometry groups: side, top, bottom.
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(this.goalRadius, this.goalRadius, 0.1, 48), [side, top, side]);
    disc.position.copy(this.goalPosition);
    disc.position.y += 0.05;
    disc.receiveShadow = true;
    this.goalDisc = disc;
    this.add(disc);
  }

  applyPalette(palette: ScenePalette): void {
    this.sideMaterials.platform.color.set(palette.platformSide);
    this.sideMaterials.wall.color.set(palette.wallSide);
    for (const material of this.topMaterials.platform) material.color.set(palette.platformTop);
    for (const material of this.topMaterials.wall) material.color.set(palette.wallTop);
  }

  private add(object: THREE.Object3D): void {
    this.scene.add(object);
    this.objects.push(object);
  }

  /** Slow spin on the goal so it is easy to spot. */
  update(elapsed: number): void {
    if (this.goalDisc) this.goalDisc.rotation.y = elapsed * 0.6;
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
        const materials: THREE.Material[] = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of new Set(materials)) {
          if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
          material.dispose();
        }
      }
    }
    this.objects = [];
  }
}
