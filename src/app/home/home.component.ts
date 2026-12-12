import { AfterViewInit, Component, ElementRef, HostListener, Inject, OnDestroy, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  private revealObserver?: IntersectionObserver;
  private sectionObserver?: IntersectionObserver;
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

  /** Marca en el menú la sección que se está leyendo. */
  private setupActiveSection(): void {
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
