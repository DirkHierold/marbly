import RAPIER from '@dimforge/rapier3d';

export class PhysicsWorld {
  public world: RAPIER.World;
  private eventQueue: RAPIER.EventQueue;

  constructor() {
    const gravity = { x: 0.0, y: -9.81, z: 0.0 };
    this.world = new RAPIER.World(gravity);
    this.eventQueue = new RAPIER.EventQueue(true);
  }

  setGravity(x: number, y: number, z: number): void {
    this.world.gravity = { x, y, z };
  }

  step(): void {
    this.world.step(this.eventQueue);
  }

  createRigidBody(desc: RAPIER.RigidBodyDesc): RAPIER.RigidBody {
    return this.world.createRigidBody(desc);
  }

  createCollider(desc: RAPIER.ColliderDesc, rigidBody?: RAPIER.RigidBody): RAPIER.Collider {
    if (rigidBody) {
      return this.world.createCollider(desc, rigidBody);
    }
    return this.world.createCollider(desc);
  }
}
