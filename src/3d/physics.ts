/**
 * Critically-damped spring integrator & real-time Canvas 2D water-repellent droplet physics.
 */

export function createSpring(
  initial: number,
  stiffness: number = 140,
  damping: number = 22
): SpringValue {
  return { value: initial, velocity: 0, stiffness, damping };
}

export function stepSpring(spring: SpringValue, target: number, dt: number): number {
  const clampedDt = Math.min(dt, 0.033);
  const displacement = target - spring.value;
  const accel = displacement * spring.stiffness - spring.velocity * spring.damping;
  spring.velocity += accel * clampedDt;
  spring.value += spring.velocity * clampedDt;
  if (Math.abs(displacement) < 0.0005 && Math.abs(spring.velocity) < 0.0005) {
    spring.value = target;
    spring.velocity = 0;
  }
  return spring.value;
}

export interface UpperDomeCollider {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
}

export class DropletEngine {
  private droplets: WaterDroplet[] = [];
  private splashes: SplashParticle[] = [];
  private spawnAccum: number = 0;

  public reset(): void {
    this.droplets = [];
    this.splashes = [];
    this.spawnAccum = 0;
  }

  public update(
    dt: number,
    enabled: boolean,
    canvasH: number,
    collider: UpperDomeCollider
  ): void {
    const clampedDt = Math.min(dt, 0.033);

    if (enabled) {
      this.spawnAccum += clampedDt;
      const interval = 0.048;
      while (this.spawnAccum >= interval && this.droplets.length < 48) {
        this.spawnAccum -= interval;
        const spread = (Math.random() - 0.52) * collider.radiusX * 1.48;
        this.droplets.push({
          x: collider.centerX + spread,
          y: Math.max(8, collider.centerY - collider.radiusY - 120 - Math.random() * 60),
          vx: (Math.random() - 0.5) * 18,
          vy: 150 + Math.random() * 90,
          radius: 2.8 + Math.random() * 2.8,
          bounced: false,
          alpha: 0.9,
          life: 0,
        });
      }
    }

    const gravity = 580;

    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.life += clampedDt;
      d.vy += gravity * clampedDt;
      d.x += d.vx * clampedDt;
      d.y += d.vy * clampedDt;

      // Elliptical curved dome collision against Layer 1 fly-knit upper
      const dx = (d.x - collider.centerX) / Math.max(10, collider.radiusX);
      const dy = (d.y - collider.centerY) / Math.max(10, collider.radiusY);
      const distSq = dx * dx + dy * dy;

      if (distSq <= 1.0 && dy <= 0.15 && d.vy > 0) {
        const dist = Math.max(0.001, Math.sqrt(distSq));
        // Outward ellipse normal
        let nx = dx / Math.max(10, collider.radiusX);
        let ny = dy / Math.max(10, collider.radiusY);
        const nLen = Math.max(0.001, Math.hypot(nx, ny));
        nx /= nLen;
        ny /= nLen;

        // Push droplet cleanly to the surface
        d.x = collider.centerX + (dx / dist) * collider.radiusX * 1.03;
        d.y = collider.centerY + (dy / dist) * collider.radiusY * 1.03;

        // Elastic hydrophobic bead bounce
        const dot = d.vx * nx + d.vy * ny;
        const restitution = d.bounced ? 0.28 : 0.48;
        d.vx = d.vx - (1 + restitution) * dot * nx + (nx < 0 ? -45 : 35);
        d.vy = d.vy - (1 + restitution) * dot * ny;

        if (!d.bounced) {
          d.bounced = true;
          this.spawnSplashBurst(d.x, d.y, nx, ny);
        }
      }

      if (d.bounced) {
        d.alpha -= clampedDt * 0.55;
      }

      if (d.y > canvasH + 30 || d.alpha <= 0.03 || d.life > 3.2) {
        this.droplets.splice(i, 1);
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const p = this.splashes[i];
      p.life += clampedDt;
      p.vy += 420 * clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.life >= p.maxLife) {
        this.splashes.splice(i, 1);
      }
    }
  }

  private spawnSplashBurst(x: number, y: number, nx: number, ny: number): void {
    const count = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < count; k++) {
      const angle = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.5;
      const speed = 55 + Math.random() * 95;
      this.splashes.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        radius: 1.2 + Math.random() * 1.6,
        alpha: 0.9,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.2,
      });
    }
  }

  public render(ctx: CanvasRenderingContext2D, isDark: boolean): void {
    // Draw falling & bouncing crystal droplets
    for (let i = 0; i < this.droplets.length; i++) {
      const d = this.droplets[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, d.alpha));

      // Subtle motion tail before first bounce
      if (!d.bounced && d.vy > 120) {
        const grad = ctx.createLinearGradient(d.x, d.y - d.radius * 5.2, d.x, d.y);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
        grad.addColorStop(1, isDark ? 'rgba(186, 230, 253, 0.52)' : 'rgba(56, 189, 248, 0.45)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = d.radius * 0.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(d.x - d.vx * 0.02, d.y - d.radius * 5.2);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // Glassy spherical bead
      const rg = ctx.createRadialGradient(
        d.x - d.radius * 0.35,
        d.y - d.radius * 0.35,
        d.radius * 0.1,
        d.x,
        d.y,
        d.radius
      );
      if (isDark) {
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        rg.addColorStop(0.55, 'rgba(125, 211, 252, 0.78)');
        rg.addColorStop(1, 'rgba(14, 116, 144, 0.55)');
      } else {
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        rg.addColorStop(0.5, 'rgba(56, 189, 248, 0.72)');
        rg.addColorStop(1, 'rgba(2, 132, 199, 0.62)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw micro mist splash sparks
    for (let i = 0; i < this.splashes.length; i++) {
      const p = this.splashes[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = isDark ? 'rgba(224, 242, 254, 0.95)' : 'rgba(14, 165, 233, 0.85)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
