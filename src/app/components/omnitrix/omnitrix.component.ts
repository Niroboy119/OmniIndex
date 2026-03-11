import {
  Component,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  PLATFORM_ID,
  Inject,
  NgZone,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import * as THREE from 'three';
import { Alien } from '../../../types/alien';
import { AlienService } from '../../services/alien.service';
import { CategoriesComponent } from '../categories/categories.component';
import { InfoItemComponent } from '../info-item/info-item.component';

@Component({
  selector: 'app-omnitrix',
  standalone: true,
  imports: [RouterLink, CategoriesComponent, InfoItemComponent],
  templateUrl: './omnitrix.component.html',
  styleUrl: './omnitrix.component.scss',
})
export class OmnitrixComponent implements AfterViewInit, OnDestroy {
  @ViewChild('omnitrixCanvas', { static: false })
  canvasRef!: ElementRef<HTMLCanvasElement>;

  selectedAlien: Alien | null = null;
  selectedAlienColor = '#64748b';
  activeCategory: string | null = 'OS';

  private destroy$ = new Subject<void>();
  private isBrowser: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private animationFrameId = 0;

  // Watch parts
  private watchGroup!: THREE.Group;
  private dialGroup!: THREE.Group;
  private hologramGroup!: THREE.Group;
  private hologramSprite: THREE.Mesh | null = null;

  // Interaction state
  private isDragging = false;
  private previousPointerX = 0;
  private dialRotationVelocity = 0;
  private targetDialAngle = 0;
  private currentDialAngle = 0;
  private isSnapping = false;

  // Alien data
  private aliens: Alien[] = [];
  private alienSlots: THREE.Mesh[] = [];
  private textureLoader = new THREE.TextureLoader();
  private loadedTextures: THREE.Texture[] = [];

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private alienService: AlienService,
    private ngZone: NgZone
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;

    this.initScene();
    this.loadAliens();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.disposeScene();
  }

  onCategoryChange(series: string | null): void {
    this.activeCategory = series || 'OS';
    this.loadAliens();
  }

  // ── Scene setup ───────────────────────────────────────────

  private initScene(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    this.camera.position.set(0, 2.5, 6);
    this.camera.lookAt(0, 0.5, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(3, 5, 4);
    this.scene.add(directional);

    const omnitrixGlow = new THREE.PointLight(0x00ff00, 1.5, 10);
    omnitrixGlow.position.set(0, 1.2, 0);
    this.scene.add(omnitrixGlow);

    // Build watch
    this.buildWatch();

    // Pointer events
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);

    // Render loop (outside Angular zone for performance)
    this.ngZone.runOutsideAngular(() => this.animate());
  }

  private buildWatch(): void {
    this.watchGroup = new THREE.Group();

    // Watch body — short cylinder
    const bodyGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.35, 64);
    const bodyMat = new THREE.MeshToonMaterial({ color: 0x1a1a2e });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    this.watchGroup.add(body);

    // Bezel ring
    const bezelGeo = new THREE.TorusGeometry(1.25, 0.08, 16, 64);
    const bezelMat = new THREE.MeshToonMaterial({ color: 0x10b981 });
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.18;
    this.watchGroup.add(bezel);

    // Watch face — green circle with hourglass
    const faceGeo = new THREE.CircleGeometry(1.15, 64);
    const faceMat = new THREE.MeshToonMaterial({
      color: 0x0a0a0a,
      side: THREE.DoubleSide,
    });
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.18;
    this.watchGroup.add(face);

    // Hourglass symbol on the face
    const hourglassShape = new THREE.Shape();
    hourglassShape.moveTo(-0.3, 0.4);
    hourglassShape.lineTo(0.3, 0.4);
    hourglassShape.lineTo(0.05, 0);
    hourglassShape.lineTo(0.3, -0.4);
    hourglassShape.lineTo(-0.3, -0.4);
    hourglassShape.lineTo(-0.05, 0);
    hourglassShape.closePath();

    const hourglassGeo = new THREE.ShapeGeometry(hourglassShape);
    const hourglassMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const hourglass = new THREE.Mesh(hourglassGeo, hourglassMat);
    hourglass.rotation.x = -Math.PI / 2;
    hourglass.position.y = 0.19;
    this.watchGroup.add(hourglass);

    // Watch band — two strips
    const bandGeo = new THREE.BoxGeometry(0.6, 0.15, 2.5);
    const bandMat = new THREE.MeshToonMaterial({ color: 0x374151 });

    const bandTop = new THREE.Mesh(bandGeo, bandMat);
    bandTop.position.set(0, 0, -1.9);
    this.watchGroup.add(bandTop);

    const bandBottom = new THREE.Mesh(bandGeo, bandMat);
    bandBottom.position.set(0, 0, 1.9);
    this.watchGroup.add(bandBottom);

    // Side buttons
    const buttonGeo = new THREE.BoxGeometry(0.15, 0.2, 0.3);
    const buttonMat = new THREE.MeshToonMaterial({ color: 0x6b7280 });

    const buttonLeft = new THREE.Mesh(buttonGeo, buttonMat);
    buttonLeft.position.set(-1.3, 0.1, 0);
    this.watchGroup.add(buttonLeft);

    const buttonRight = new THREE.Mesh(buttonGeo, buttonMat);
    buttonRight.position.set(1.3, 0.1, 0);
    this.watchGroup.add(buttonRight);

    // Dial group (will hold alien slots)
    this.dialGroup = new THREE.Group();
    this.dialGroup.position.y = 0.25;
    this.watchGroup.add(this.dialGroup);

    // Hologram group
    this.hologramGroup = new THREE.Group();
    this.hologramGroup.position.y = 1.8;
    this.watchGroup.add(this.hologramGroup);

    // Tilt watch slightly for a better viewing angle
    this.watchGroup.rotation.x = -0.3;

    this.scene.add(this.watchGroup);
  }

  // ── Alien dial ────────────────────────────────────────────

  private loadAliens(): void {
    this.alienService
      .getFilteredAliens(this.activeCategory, '')
      .pipe(takeUntil(this.destroy$))
      .subscribe((aliens) => {
        this.aliens = aliens;
        this.rebuildDial();
        if (aliens.length > 0) {
          this.currentDialAngle = 0;
          this.targetDialAngle = 0;
          this.selectAlienAtIndex(0);
        } else {
          this.ngZone.run(() => {
            this.selectedAlien = null;
          });
        }
      });
  }

  private rebuildDial(): void {
    // Dispose old slots
    this.alienSlots.forEach((slot) => {
      slot.geometry.dispose();
      (slot.material as THREE.Material).dispose();
      this.dialGroup.remove(slot);
    });
    this.alienSlots = [];
    this.loadedTextures.forEach((t) => t.dispose());
    this.loadedTextures = [];

    if (this.aliens.length === 0) return;

    const count = this.aliens.length;
    const radius = 0.85;

    this.aliens.forEach((alien, i) => {
      const angle = (i / count) * Math.PI * 2;
      const slotGeo = new THREE.PlaneGeometry(0.4, 0.4);
      const slotMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      });

      // Load texture for alien card sprite
      if (alien.images[1]) {
        const texture = this.textureLoader.load('assets/' + alien.images[1]);
        texture.colorSpace = THREE.SRGBColorSpace;
        slotMat.map = texture;
        this.loadedTextures.push(texture);
      }

      const slot = new THREE.Mesh(slotGeo, slotMat);
      slot.position.x = Math.sin(angle) * radius;
      slot.position.z = Math.cos(angle) * radius;
      slot.position.y = 0;
      // Face outward
      slot.lookAt(
        slot.position.x * 2,
        slot.position.y,
        slot.position.z * 2
      );
      slot.userData['alienIndex'] = i;

      this.dialGroup.add(slot);
      this.alienSlots.push(slot);
    });
  }

  private selectAlienAtIndex(index: number): void {
    if (index < 0 || index >= this.aliens.length) return;
    const alien = this.aliens[index];

    this.ngZone.run(() => {
      this.selectedAlien = alien;
      this.selectedAlienColor = this.alienService.getColor(alien.color);
    });

    // Update slot visuals
    this.alienSlots.forEach((slot, i) => {
      const mat = slot.material as THREE.MeshBasicMaterial;
      if (i === index) {
        mat.opacity = 1;
        slot.scale.setScalar(1.3);
      } else {
        mat.opacity = 0.4;
        slot.scale.setScalar(0.9);
      }
    });

    this.updateHologram(alien);
  }

  private updateHologram(alien: Alien): void {
    // Remove old hologram sprite
    if (this.hologramSprite) {
      this.hologramSprite.geometry.dispose();
      (this.hologramSprite.material as THREE.Material).dispose();
      this.hologramGroup.remove(this.hologramSprite);
      this.hologramSprite = null;
    }

    if (!alien.images[0]) return;

    const texture = this.textureLoader.load('assets/' + alien.images[0]);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.loadedTextures.push(texture);

    const holoMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      color: 0x88ffcc,
    });

    const holoGeo = new THREE.PlaneGeometry(1.4, 1.4);
    this.hologramSprite = new THREE.Mesh(holoGeo, holoMat);
    this.hologramSprite.position.y = 0.5;
    this.hologramGroup.add(this.hologramSprite);
  }

  // ── Interaction ───────────────────────────────────────────

  private onPointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.isSnapping = false;
    this.previousPointerX = e.clientX;
    this.dialRotationVelocity = 0;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const delta = e.clientX - this.previousPointerX;
    this.previousPointerX = e.clientX;

    const rotationDelta = delta * 0.008;
    this.currentDialAngle += rotationDelta;
    this.dialGroup.rotation.y = this.currentDialAngle;
    this.dialRotationVelocity = rotationDelta;
  };

  private onPointerUp = (): void => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.snapToNearest();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const count = this.aliens.length;
      if (count === 0) return;

      const anglePerSlot = (Math.PI * 2) / count;
      if (e.key === 'ArrowRight') {
        this.targetDialAngle -= anglePerSlot;
      } else {
        this.targetDialAngle += anglePerSlot;
      }
      this.isSnapping = true;
    }
  };

  private snapToNearest(): void {
    const count = this.aliens.length;
    if (count === 0) return;

    const anglePerSlot = (Math.PI * 2) / count;
    const snappedAngle =
      Math.round(this.currentDialAngle / anglePerSlot) * anglePerSlot;
    this.targetDialAngle = snappedAngle;
    this.isSnapping = true;
  }

  private getSelectedIndex(): number {
    const count = this.aliens.length;
    if (count === 0) return -1;
    const anglePerSlot = (Math.PI * 2) / count;
    // The front-facing slot is the one at angle 0 (towards positive Z / camera)
    let normalizedAngle = -this.currentDialAngle % (Math.PI * 2);
    if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;
    let index = Math.round(normalizedAngle / anglePerSlot) % count;
    if (index < 0) index += count;
    return index;
  }

  // ── Resize ────────────────────────────────────────────────

  private onResize = (): void => {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  // ── Animation loop ────────────────────────────────────────

  private animate = (): void => {
    this.animationFrameId = requestAnimationFrame(this.animate);

    // Snap easing
    if (this.isSnapping) {
      const diff = this.targetDialAngle - this.currentDialAngle;
      if (Math.abs(diff) < 0.001) {
        this.currentDialAngle = this.targetDialAngle;
        this.isSnapping = false;
        this.selectAlienAtIndex(this.getSelectedIndex());
      } else {
        this.currentDialAngle += diff * 0.12;
      }
      this.dialGroup.rotation.y = this.currentDialAngle;
    }

    // Hologram float animation
    if (this.hologramSprite) {
      this.hologramSprite.position.y =
        0.5 + Math.sin(Date.now() * 0.002) * 0.08;
    }

    // Hologram always faces camera
    if (this.hologramSprite) {
      this.hologramSprite.lookAt(this.camera.position);
    }

    this.renderer.render(this.scene, this.camera);
  };

  // ── Cleanup ───────────────────────────────────────────────

  private disposeScene(): void {
    if (!this.isBrowser) return;

    const canvas = this.canvasRef?.nativeElement;
    if (canvas) {
      canvas.removeEventListener('pointerdown', this.onPointerDown);
      canvas.removeEventListener('pointermove', this.onPointerMove);
      canvas.removeEventListener('pointerup', this.onPointerUp);
      canvas.removeEventListener('pointerleave', this.onPointerUp);
    }
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);

    this.loadedTextures.forEach((t) => t.dispose());

    this.scene?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer?.dispose();
  }
}
