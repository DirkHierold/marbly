import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';
import { PhysicsWorld } from '../physics/PhysicsWorld';

export class Marble {
  private mesh: THREE.Mesh;
  private rigidBody: RAPIER.RigidBody;
  private radius = 0.5;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld) {
    // Create visual representation
    const geometry = new THREE.SphereGeometry(this.radius, 32, 32);
    const material = new THREE.MeshStandardMaterial({
      color: 0xff3366,
      metalness: 0.5,
      roughness: 0.3,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);

    // Create physics body
    const rigidBodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, 5, 0);
    this.rigidBody = physicsWorld.createRigidBody(rigidBodyDesc);

    // Create collider
    const colliderDesc = RAPIER.ColliderDesc.ball(this.radius)
      .setRestitution(0.3)
      .setFriction(0.7)
      .setDensity(1.0);
    physicsWorld.createCollider(colliderDesc, this.rigidBody);

    // Enable continuous collision detection to prevent tunneling
    this.rigidBody.enableCcd(true);
  }

  update(): void {
    // Sync visual mesh with physics body
    const position = this.rigidBody.translation();
    this.mesh.position.set(position.x, position.y, position.z);

    const rotation = this.rigidBody.rotation();
    this.mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  getPosition(): THREE.Vector3 {
    const pos = this.rigidBody.translation();
    return new THREE.Vector3(pos.x, pos.y, pos.z);
  }

  getVelocity(): THREE.Vector3 {
    const vel = this.rigidBody.linvel();
    return new THREE.Vector3(vel.x, vel.y, vel.z);
  }

  reset(position: THREE.Vector3): void {
    this.rigidBody.setTranslation({ x: position.x, y: position.y, z: position.z }, true);
    this.rigidBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.rigidBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    if (this.mesh.material instanceof THREE.Material) {
      this.mesh.material.dispose();
    }
  }
}
