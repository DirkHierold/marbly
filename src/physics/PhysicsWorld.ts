import RAPIER from '@dimforge/rapier3d';

/** Fixed physics step, independent of the display refresh rate (60 Hz, 120 Hz ProMotion, …). */
const FIXED_STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;

export class PhysicsWorld {
  readonly world: RAPIER.World;
  private accumulator = 0;

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = FIXED_STEP;
  }

  setGravity(x: number, y: number, z: number): void {
    this.world.gravity = { x, y, z };
  }

  /** Advance the simulation by the elapsed frame time in fixed steps. */
  step(deltaTime: number): void {
    this.accumulator = Math.min(this.accumulator + deltaTime, FIXED_STEP * MAX_STEPS_PER_FRAME);
    while (this.accumulator >= FIXED_STEP) {
      this.world.step();
      this.accumulator -= FIXED_STEP;
    }
  }

  createRigidBody(desc: RAPIER.RigidBodyDesc): RAPIER.RigidBody {
    return this.world.createRigidBody(desc);
  }

  createCollider(desc: RAPIER.ColliderDesc, rigidBody?: RAPIER.RigidBody): RAPIER.Collider {
    return this.world.createCollider(desc, rigidBody);
  }

  dispose(): void {
    this.world.free();
  }
}
