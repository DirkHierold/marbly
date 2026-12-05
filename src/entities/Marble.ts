import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';
import { PhysicsWorld } from '../physics/PhysicsWorld';

export class Marble {
  readonly radius = 0.5;

  private scene: THREE.Scene;
  private physicsWorld: PhysicsWorld;
  private mesh: THREE.Mesh;
  private rigidBody: RAPIER.RigidBody;
  private groundRay: RAPIER.Ray;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld, spawn: THREE.Vector3) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;

    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.radius, 32, 32),
      new THREE.MeshStandardMaterial({ roughness: 0.25 })
    );
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);

    this.rigidBody = physicsWorld.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(spawn.x, spawn.y, spawn.z)
        .setLinearDamping(0.4)
        .setAngularDamping(0.4)
        .setCcdEnabled(true)
        // Tilt only changes world gravity, which does not wake a sleeping body:
        // a marble at rest (corner, after restart) would otherwise ignore all input.
        .setCanSleep(false)
    );
    physicsWorld.createCollider(
      RAPIER.ColliderDesc.ball(this.radius).setRestitution(0.3).setFriction(0.7).setDensity(1.0),
      this.rigidBody
    );
    this.groundRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    this.update();
  }

  /** Sync the visual mesh with the physics body. */
  update(): void {
    const position = this.rigidBody.translation();
    this.mesh.position.set(position.x, position.y, position.z);
    const rotation = this.rigidBody.rotation();
    this.mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  setColor(color: number): void {
    if (this.mesh.material instanceof THREE.MeshStandardMaterial) this.mesh.material.color.set(color);
  }

  getPosition(): THREE.Vector3 {
    const position = this.rigidBody.translation();
    return new THREE.Vector3(position.x, position.y, position.z);
  }

  /** Current speed in m/s. */
  getSpeed(): number {
    const { x, y, z } = this.rigidBody.linvel();
    return Math.hypot(x, y, z);
  }

  /** True while the marble touches (or nearly touches) a surface below it. */
  isGrounded(): boolean {
    this.groundRay.origin = this.rigidBody.translation();
    const hit = this.physicsWorld.world.castRay(
      this.groundRay,
      this.radius + 0.08,
      true,
      undefined,
      undefined,
      undefined,
      this.rigidBody
    );
    return hit !== null;
  }

  reset(position: THREE.Vector3): void {
    this.rigidBody.setTranslation({ x: position.x, y: position.y, z: position.z }, true);
    this.rigidBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.update();
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    if (this.mesh.material instanceof THREE.Material) this.mesh.material.dispose();
  }
}
