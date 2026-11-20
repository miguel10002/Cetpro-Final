import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-floatingbuttons',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './floatingbuttons.html',
  styleUrl: './floatingbuttons.css',
})
export class FloatingbuttonsComponent {
  readonly facebookUrl = 'https://www.facebook.com/cetprolalibertad';
  readonly whatsappUrl =
    'https://wa.me/51908911594?text=Hola%20CETPRO%20La%20Libertad,%20deseo%20solicitar%20informaci%C3%B3n%20sobre%20la%20matr%C3%ADcula%20y%20carreras.';
}
