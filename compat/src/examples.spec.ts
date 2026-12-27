import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EXAMPLES } from './examples';

describe('examples', () => {
  for (const { path, component } of EXAMPLES) {
    it(`renders ${path}`, async () => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const fixture = TestBed.createComponent(component);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('[class*="govuk-"]')).not.toBe(
        null,
      );
    });
  }
});
