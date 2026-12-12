import { Component, inject } from '@angular/core';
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

    // Cada ruta declara su propia descripción para buscadores
    router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(() => {
      const description = route.snapshot.firstChild?.data['description'];
      if (description) {
        meta.updateTag({ name: 'description', content: description });
      }
    });
  }
}
