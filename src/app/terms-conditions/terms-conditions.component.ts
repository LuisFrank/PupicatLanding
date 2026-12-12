import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-terms-conditions',
  standalone: true,
  imports: [],
  templateUrl: './terms-conditions.component.html',
  styleUrl: '../legal.css'
})
export class TermsConditionsComponent {
  /** Muestra la píldora flotante cuando la cabecera ya salió de la vista. */
  scrolled = false;

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 140;
  }
}
