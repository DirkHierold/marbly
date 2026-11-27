import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d';
import { PhysicsWorld } from '../physics/PhysicsWorld';

export class Level {
  private scene: THREE.Scene;
  private physicsWorld: PhysicsWorld;
  private meshes: THREE.Mesh[] = [];
  private goalPosition = new THREE.Vector3(0, 0.5, -15);
  private goalRadius = 1.5;

  constructor(scene: THREE.Scene, physicsWorld: PhysicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.build();
  }

  private build(): void {
    // Starting platform
    this.createPlatform(0, 0, 0, 10, 0.5, 10, 0x44aa44);

    // Walls around starting platform
    this.createWall(-5.5, 1, 0, 1, 2, 10, 0x666666);
    this.createWall(5.5, 1, 0, 1, 2, 10, 0x666666);
    this.createWall(0, 1, -5.5, 10, 2, 1, 0x666666);

    // Sloped ramp (connecting platform)
    const rampLength = 12;
    const rampAngle = Math.PI / 12; // 15 degrees
    const rampX = 0;
    const rampY = Math.sin(rampAngle) * rampLength / 2;
    const rampZ = -5 - Math.cos(rampAngle) * rampLength / 2;

    this.createRamp(rampX, rampY, rampZ, 8, 0.5, rampLength, rampAngle, 0x9999aa);

    // Goal platform
    const goalPlatformZ = -15;
    this.createPlatform(0, 0, goalPlatformZ, 8, 0.5, 8, 0x4444aa);

    // Walls around goal platform
    this.createWall(-4.5, 1, goalPlatformZ, 1, 2, 8, 0x666666);
    this.createWall(4.5, 1, goalPlatformZ, 1, 2, 8, 0x666666);
    this.createWall(0, 1, goalPlatformZ - 4.5, 8, 2, 1, 0x666666);
    this.createWall(0, 1, goalPlatformZ + 4.5, 8, 2, 1, 0x666666);

    // Create visual goal indicator
    this.createGoalIndicator();
  }

  private createPlatform(x: number, y: number, z: number, width: number, height: number, depth: number, color: number): void {
    // Visual mesh
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.meshes.push(mesh);

    // Physics collider (static)
    const colliderDesc = RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2)
      .setTranslation(x, y, z)
      .setFriction(0.9);
    this.physicsWorld.createCollider(colliderDesc);
  }

  private createWall(x: number, y: number, z: number, width: number, height: number, depth: number, color: number): void {
    this.createPlatform(x, y, z, width, height, depth, color);
  }

  private createRamp(x: number, y: number, z: number, width: number, height: number, length: number, angle: number, color: number): void {
    // Visual mesh
    const geometry = new THREE.BoxGeometry(width, height, length);
    const material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.meshes.push(mesh);

    // Physics collider (static, rotated)
    const colliderDesc = RAPIER.ColliderDesc.cuboid(width / 2, height / 2, length / 2)
      .setTranslation(x, y, z)
      .setRotation({ x: angle, y: 0, z: 0, w: 1 })
      .setFriction(0.7);
    this.physicsWorld.createCollider(colliderDesc);
  }

  private createGoalIndicator(): void {
    // Visual goal (glowing cylinder)
    const geometry = new THREE.CylinderGeometry(this.goalRadius, this.goalRadius, 0.2, 32);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffdd00,
      emissive: 0xffaa00,
      emissiveIntensity: 0.5,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(this.goalPosition);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.meshes.push(mesh);

    // Add point light at goal
    const light = new THREE.PointLight(0xffdd00, 1, 10);
    light.position.copy(this.goalPosition);
    light.position.y += 2;
    this.scene.add(light);
  }

  checkGoal(marblePosition: THREE.Vector3): boolean {
    const distance = marblePosition.distanceTo(this.goalPosition);
    return distance < this.goalRadius;
  }

  dispose(): void {
    this.meshes.forEach(mesh => {
      mesh.geometry.dispose();
      if (mesh.material instanceof THREE.Material) {
        mesh.material.dispose();
      }
      this.scene.remove(mesh);
    });
  }
}
