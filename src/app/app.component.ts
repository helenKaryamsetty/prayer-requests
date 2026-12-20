import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbybfEAKZ9XWpQFxi0ZUtCemrQBuY8sC50qa-KxoOQe-i9dSDez-_NQdbhSjl6BgywtQ/exec';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private readonly formBuilder = inject(FormBuilder);
  readonly categories = ['Career', 'Relationship', 'Marriage', 'Healing', 'Finances', 'Other'];
  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    gender: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    category: ['', Validators.required],
    request: ['', [Validators.required, Validators.maxLength(5000), Validators.pattern(/\S/)]]
  });
  submitting = false;
  submitted = false;
  error = '';

  async submit(): Promise<void> {
    if (this.submitting) return;
    this.error = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    try {
      // text/plain avoids a CORS preflight, which Apps Script does not support.
      const response = await fetch(SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(this.form.getRawValue())
      });
      const result: unknown = await response.json();
      if (!response.ok || !result || (result as { success?: unknown }).success !== true) {
        throw new Error('Submission failed');
      }
      this.submitted = true;
      this.form.reset();
    } catch {
      this.error = 'We could not confirm your request was received. Please try again in a moment.';
    } finally {
      this.submitting = false;
    }
  }

  startAgain(): void {
    this.submitted = false;
    this.error = '';
  }
}
