import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
  });

  it('shows validation errors and does not submit an empty form', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const fetchSpy = spyOn(window, 'fetch');

    await fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Please enter your name.');
    expect(fixture.nativeElement.textContent).toContain('Please choose a category.');
  });

  it('confirms a request only after the server accepts it', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    const fetchSpy = spyOn(window, 'fetch').and.    resolveTo(new Response('{"success":true}', { status: 201 }));
    app.form.setValue({ name: 'Alex', gender: 'Prefer not to say', phone: '9876543210', category: 'Healing', request: 'Please pray for healing.' });

    await app.submit();

    expect(fetchSpy).toHaveBeenCalledWith('/api/prayer-requests', jasmine.objectContaining({ method: 'POST' }));
    expect(app.submitted).toBeTrue();
    expect(app.form.controls.name.value).toBe('');
  });

      it('does not confirm a 200 response that is not a success confirmation', async () => {
        const app = TestBed.createComponent(AppComponent).componentInstance;
        spyOn(window, 'fetch').and.resolveTo(new Response('<html></html>', { status: 200 }));
        app.form.setValue({ name: 'Alex', gender: 'Other', phone: '9876543210', category: 'Other', request: 'Please pray.' });

        await app.submit();

        expect(app.submitted).toBeFalse();
        expect(app.error).toContain('could not confirm');
      });

  it('accepts only exactly 10 phone digits', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;
    const phone = app.form.controls.phone;

    for (const value of ['123456789', '12345678901', '+919876543210', '12345 7890', '123456789a']) {
      phone.setValue(value);
      expect(phone.invalid).withContext(value).toBeTrue();
    }
    phone.setValue('0123456789');
    expect(phone.valid).toBeTrue();
  });

  it('keeps entered details and shows an error when submission fails', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    spyOn(window, 'fetch').and.resolveTo(new Response(null, { status: 503 }));
    app.form.setValue({ name: 'Alex', gender: 'Other', phone: '9876543210', category: 'Other', request: 'Please pray.' });

    await app.submit();

    expect(app.submitted).toBeFalse();
    expect(app.error).toContain('could not confirm');
    expect(app.form.controls.request.value).toBe('Please pray.');
  });
});
