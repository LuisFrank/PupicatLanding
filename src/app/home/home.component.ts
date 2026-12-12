import { AfterViewInit, Component, ElementRef, HostListener, Inject, OnDestroy, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css', './home.v2.css', './home.carteles.css']
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  private revealObserver?: IntersectionObserver;
  private sectionObserver?: IntersectionObserver;
  private routeObserver?: ResizeObserver;
  private routeSegments: { from: number; to: number }[] = [];
  private readonly isBrowser: boolean;

  constructor(private host: ElementRef<HTMLElement>, @Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser || typeof IntersectionObserver === 'undefined') {
      return;
    }
    this.setupReveal();
    this.respectReducedMotion();
    this.setupActiveSection();
    this.lockHeroHeight();
    this.setupRoute();
    this.onScroll();
  }

  /** Mantiene el carrusel inicial siempre a la altura de su primera diapositiva. */
  @HostListener('window:resize')
  lockHeroHeight(): void {
    if (!this.isBrowser) {
      return;
    }
    const carousel = this.host.nativeElement.querySelector<HTMLElement>('#myCarousel');
    const first = carousel?.querySelector<HTMLElement>('.carousel-item:first-child');
    if (!carousel || !first || !first.classList.contains('active')) {
      return;
    }
    carousel.style.setProperty('--hero-h', '0px');
    const height = first.offsetHeight;
    if (height > 0) {
      carousel.style.setProperty('--hero-h', height + 'px');
    }
  }

  ngOnDestroy(): void {
    this.revealObserver?.disconnect();
    this.sectionObserver?.disconnect();
    this.routeObserver?.disconnect();
  }

  private get header(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('.site-header');
  }

  /**
   * Arriba: cabecera normal. Al bajar: el menú pasa a ser una píldora flotante.
   * Se congela la altura de la cabecera para que el contenido no salte al cambiar.
   */
  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.isBrowser) {
      return;
    }
    const header = this.header;
    if (!header) {
      return;
    }
    this.drawRoute();
    const y = window.scrollY;
    const floating = header.classList.contains('is-scrolled');
    if (!floating && y > 140) {
      header.style.height = header.offsetHeight + 'px';
      header.classList.add('is-scrolled');
    } else if (floating && y < 90) {
      this.closeMenu();
      header.classList.remove('is-scrolled');
      header.style.height = '';
    }
    if (y < 200) {
      this.host.nativeElement.querySelectorAll('[data-section].active')
        .forEach(l => l.classList.remove('active'));
    }
  }

  /** Si cambia el tamaño de la ventana, vuelve a medir la altura reservada de la cabecera. */
  @HostListener('window:resize')
  onResizeHeader(): void {
    const header = this.header;
    if (!this.isBrowser || !header || !header.classList.contains('is-scrolled')) {
      return;
    }
    header.classList.remove('is-scrolled');
    header.style.height = '';
    const height = header.offsetHeight;
    header.style.height = height + 'px';
    header.classList.add('is-scrolled');
  }

  /** Con movimiento reducido el carrusel no avanza solo; se navega con flechas y puntos. */
  private respectReducedMotion(): void {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const carousel = this.host.nativeElement.querySelector('#myCarousel');
    carousel?.removeAttribute('data-bs-ride');
    carousel?.setAttribute('data-bs-interval', 'false');
    this.paintPause(true);
  }

  /** Botón de pausa del carrusel: detiene o reanuda el avance automático. */
  toggleCarousel(event: Event): void {
    const element = this.host.nativeElement.querySelector<HTMLElement>('#myCarousel');
    const Carousel = (window as any).bootstrap?.Carousel;
    if (!element || !Carousel) {
      return;
    }
    const paused = (event.currentTarget as HTMLElement).dataset['paused'] === 'true';
    const current = Carousel.getInstance(element);
    current?.pause();
    current?.dispose();
    new Carousel(element, paused ? { interval: 5000, ride: 'carousel' } : { interval: false, ride: false });
    this.paintPause(!paused);
  }

  private paintPause(paused: boolean): void {
    const button = this.host.nativeElement.querySelector<HTMLElement>('.hero-pause');
    if (!button) {
      return;
    }
    button.dataset['paused'] = String(paused);
    button.setAttribute('aria-label', paused ? 'Reanudar carrusel' : 'Pausar carrusel');
    button.querySelector('i')?.classList.toggle('fa-pause', !paused);
    button.querySelector('i')?.classList.toggle('fa-play', paused);
  }

  /** Escape cierra el menú y devuelve el foco al botón. */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.header?.classList.contains('menu-open')) {
      this.closeMenu();
      this.header.querySelector<HTMLButtonElement>('.nav-toggle-btn')?.focus();
    }
  }

  /** Menú desplegable de la píldora en móvil. */
  toggleMenu(): void {
    const header = this.header;
    if (!header) {
      return;
    }
    const open = header.classList.toggle('menu-open');
    header.querySelector('.nav-toggle-btn')?.setAttribute('aria-expanded', String(open));
  }

  private closeMenu(): void {
    const header = this.header;
    header?.classList.remove('menu-open');
    header?.querySelector('.nav-toggle-btn')?.setAttribute('aria-expanded', 'false');
  }

  /** Al elegir un enlace del menú, se cierra el desplegable. */
  @HostListener('click', ['$event'])
  onHostClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('.site-header a')) {
      this.closeMenu();
    }
  }

  /** Aparición suave: el contenido solo se oculta cuando hay JS en el navegador. */
  private setupReveal(): void {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      return;
    }
    const items = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-reveal]'));
    this.revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          this.revealObserver?.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    for (const el of items) {
      const rect = el.getBoundingClientRect();
      // Lo que ya está a la vista al cargar no se anima ni se oculta.
      if (rect.top < window.innerHeight * 0.9) {
        continue;
      }
      el.classList.add('reveal-init');
      this.revealObserver.observe(el);
    }
  }

  /** Vuelve a trazar el camino cuando cambia el tamaño de sus secciones. */
  private setupRoute(): void {
    const route = this.host.nativeElement.querySelector<HTMLElement>('.route');
    if (!route || typeof ResizeObserver === 'undefined') {
      return;
    }
    this.routeObserver = new ResizeObserver(() => this.layoutRoute(route));
    this.routeObserver.observe(route);
  }

  /**
   * Primer tramo: de la punta del pin de Misión a la foto de Opinión.
   * Segundo tramo: de "¡Te escuchamos!" a la puerta de la casa, por el hueco entre columnas.
   */
  private layoutRoute(route: HTMLElement): void {
    const mission = route.querySelector<HTMLElement>('.route-home');
    const photo = route.querySelector<HTMLElement>('#opinion .coupon-photo');
    const start = route.querySelector<HTMLElement>('.route-start');
    const copy = route.querySelector<HTMLElement>('.join-copy');
    const house = route.querySelector<HTMLElement>('.house');
    if (!mission || !photo || !start || !copy || !house) {
      return;
    }
    // offsetTop/Left ignoran las transformaciones de las animaciones de entrada
    const box = (el: HTMLElement) => {
      let x = 0;
      let y = 0;
      for (let node: HTMLElement | null = el; node && node !== route; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    };
    const m = box(mission);
    const p = box(photo);
    const a = box(start);
    const text = box(copy);
    const home = box(house);
    const sx = a.x + a.w / 2;
    const sy = a.y + a.h;
    const gap = (text.x + text.w + home.x) / 2;
    const turn = home.y + home.h * 0.3;
    const dx = home.x + home.w / 2;
    const dy = home.y + home.h;
    const mx = m.x + m.w / 2;
    const my = m.y + m.h;
    const px = p.x + p.w / 2;
    const py = p.y;
    const paths = [
      `M ${mx} ${my} C ${mx} ${my + 120}, ${px} ${py - 140}, ${px} ${py}`,
      `M ${sx} ${sy} C ${sx} ${sy + 150}, ${gap} ${turn - 180}, ${gap} ${turn} ` +
        `L ${gap} ${dy - 40} C ${gap} ${dy + 90}, ${dx} ${dy + 100}, ${dx} ${dy}`
    ];
    for (const selector of ['.route-line', '.route-reveal']) {
      route.querySelectorAll(selector).forEach((el, i) => el.setAttribute('d', paths[i]));
    }
    this.routeSegments = [{ from: my, to: py }, { from: sy, to: dy }];
    this.placePaws(route);
    this.drawRoute();
  }

  /** Reparte las huellas: dos en el primer tramo y el resto en el segundo. */
  private placePaws(route: HTMLElement): void {
    const lines = Array.from(route.querySelectorAll<SVGPathElement>('.route-line'));
    const paws = Array.from(route.querySelectorAll<HTMLElement>('.route-paws i'));
    if (lines.length < 2 || !lines[0].getTotalLength) {
      return;
    }
    const first = 2;
    paws.forEach((paw, i) => {
      const segment = i < first ? 0 : 1;
      const index = segment === 0 ? i : i - first;
      const count = segment === 0 ? first : paws.length - first;
      const at = (index + 1) / (count + 1);
      const line = lines[segment];
      const length = line.getTotalLength();
      const point = line.getPointAtLength(length * at);
      const next = line.getPointAtLength(length * at + 4);
      const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI + 90;
      const side = i % 2 ? 18 : -18;
      paw.dataset['segment'] = String(segment);
      paw.dataset['at'] = String(at);
      paw.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%) ` +
        `rotate(${angle}deg) translateX(${side}px)`;
    });
  }
  /** Dibuja el camino según cuánto se ha bajado; con movimiento reducido aparece completo. */
  private drawRoute(): void {
    const route = this.host.nativeElement.querySelector<HTMLElement>('.route');
    if (!route || !this.routeSegments.length) {
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reached = window.innerHeight * 0.8 - route.getBoundingClientRect().top;
    const progress = this.routeSegments.map(({ from, to }) =>
      reduce ? 1 : Math.min(1, Math.max(0, (reached - from) / (to - from))));
    route.querySelectorAll<SVGPathElement>('.route-reveal').forEach((path, i) => {
      path.style.strokeDashoffset = String(1 - progress[i]);
    });
    route.querySelectorAll<HTMLElement>('.route-paws i').forEach(paw => {
      paw.classList.toggle('is-on', progress[Number(paw.dataset['segment'])] >= Number(paw.dataset['at']));
    });
  }
  /** Marca en el menú la sección que se está leyendo. */  private setupActiveSection(): void {
    const links = Array.from(this.host.nativeElement.querySelectorAll<HTMLAnchorElement>('[data-section]'));
    const byId = new Map(links.map(l => [l.dataset['section']!, l]));
    const sections = Array.from(byId.keys())
      .map(id => this.host.nativeElement.querySelector<HTMLElement>('#' + id))
      .filter((el): el is HTMLElement => !!el);

    this.sectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          byId.get(entry.target.id)?.classList.add('active');
        } else {
          byId.get(entry.target.id)?.classList.remove('active');
        }
      }
    }, { rootMargin: '-35% 0px -55% 0px' });

    sections.forEach(s => this.sectionObserver!.observe(s));
  }
}
