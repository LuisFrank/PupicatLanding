import { Routes } from '@angular/router';
import { PrivacyPoliciesComponent } from './privacy-policies/privacy-policies.component';
import { HomeComponent } from './home/home.component';
import { FaqsComponent } from './faqs/faqs.component'; // Importa el componente de FAQs
import { FooterComponent } from './footer/footer.component'; // Importa el componente de Footer
import { ComplaintsBookComponent } from './complaints-book/complaints-book.component';
import { TermsConditionsComponent } from './terms-conditions/terms-conditions.component';
export const routes: Routes = [
  {
    path: 'Privacy-Policies',
    component: PrivacyPoliciesComponent,
    title: 'Política de privacidad | Pupicat',
    data: { description: 'Protegemos tu privacidad y datos personales con los más altos estándares de seguridad.' }
  },
  {
    path: 'Faqs', // Ruta para FAQs
    component: FaqsComponent,
    title: 'Preguntas frecuentes | Pupicat',
    data: { description: 'Encuentra respuestas a las preguntas más comunes sobre nuestra plataforma.' }
  },
  { path: 'Footer', component: FooterComponent }, // Agrega la ruta para Footer
  { path: 'Complaints-Book', component: ComplaintsBookComponent, title: 'Libro de reclamaciones | Pupicat' },
  {
    path: 'terms-conditions',
    component: TermsConditionsComponent,
    title: 'Términos y condiciones | Pupicat',
    data: { description: 'Términos y condiciones de uso de la app Pupicat.' }
  },
  {
    path: '',
    component: HomeComponent,
    title: 'Pupicat | Encuentra a tu mascota perdida',
    data: { description: 'Encuentra a tu mascota perdida. ¡En pupicat cada minuto cuenta! Descarga nuestra app y comienza a buscarla.' }
  },
];
