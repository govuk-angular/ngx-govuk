import { NgComponentOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideNgxGovuk } from 'ngx-govuk';
import { EXAMPLES } from './examples';

/** Renders every example, so the build includes the whole library. */
@Component({
  selector: 'app-root',
  imports: [NgComponentOutlet],
  template: `
    @for (example of examples; track example.path) {
      <ng-container [ngComponentOutlet]="example.component" />
    }
  `,
})
class AppComponent {
  protected examples = EXAMPLES;
}

bootstrapApplication(AppComponent, {
  providers: [provideRouter([]), provideNgxGovuk()],
}).catch((error) => console.error(error));
