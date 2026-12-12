import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { FooterComponent } from "./footer/footer.component";

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, FooterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'PupicatLanding';

  constructor() {
    const router = inject(Router);
    const route = inject(ActivatedRoute);
    const meta = inject(Meta);

    // Toques navideños: se decide en el navegador para que no dependa de la fecha de compilación
    if (isPlatformBrowser(inject(PLATFORM_ID)) && this.isChristmasSeason(new Date())) {
      inject(DOCUMENT).documentElement.classList.add('is-navidad');
    }

    // Cada ruta declara su propia descripción para buscadores
    router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
      const description = route.snapshot.firstChild?.data['description'];
      if (description) {
        meta.updateTag({ name: 'description', content: description });
      }
    });
  }

  /** Temporada navideña: del 1 de diciembre al 6 de enero. */
  private isChristmasSeason(today: Date): boolean {
    const month = today.getMonth();
    return month === 11 || (month === 0 && today.getDate() <= 6);
  }
}
