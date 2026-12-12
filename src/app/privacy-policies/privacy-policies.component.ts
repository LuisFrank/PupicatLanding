import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-privacy-policies',
  standalone: true,
  imports: [],
  templateUrl: './privacy-policies.component.html',
  styleUrl: '../legal.css'
})
export class PrivacyPoliciesComponent {
  /** Muestra la píldora flotante cuando la cabecera ya salió de la vista. */
  scrolled = false;

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 140;
  }
}
