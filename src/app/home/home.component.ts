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

  /** Compacta la cabecera al bajar. */
  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.isBrowser) {
      return;
    }
    const header = this.host.nativeElement.querySelector('.site-header');
    header?.classList.toggle('is-scrolled', window.scrollY > 40);
    if (window.scrollY < 200) {
      this.host.nativeElement.querySelectorAll('[data-section].active')
        .forEach(l => l.classList.remove('active'));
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
