import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

type AuthMode = 'login' | 'register';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css',
})
export class AuthPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  readonly mode: AuthMode;
  readonly isSubmitting = signal(false);
  readonly error = signal('');

  constructor() {
    this.mode = this.route.snapshot.data['mode'] === 'register' ? 'register' : 'login';
  }

  onSubmit(event: Event): void {
    const form = event.target as HTMLFormElement;
    const values = new FormData(form);
    const username = String(values.get('username') ?? '').trim();
    const password = String(values.get('password') ?? '');
    const passwordConfirmation = String(values.get('password_confirmation') ?? '');

    if (this.mode === 'register' && password !== passwordConfirmation) {
      this.error.set('Les mots de passe ne correspondent pas.');
      return;
    }

    this.error.set('');
    this.isSubmitting.set(true);
    const request =
      this.mode === 'register'
        ? this.auth.register(username, password)
        : this.auth.login(username, password);

    request.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.auth.startOAuthFlow();
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting.set(false);
        this.error.set(this.errorMessage(error));
      },
    });
  }

  private errorMessage(error: HttpErrorResponse): string {
    const message = error.error?.error;
    if (typeof message === 'string') {
      return message;
    }

    const errors = error.error?.errors;
    if (errors && typeof errors === 'object') {
      const firstError = Object.values(errors as Record<string, Array<{ message: string }>>)
        .flat()
        .at(0);
      if (firstError) {
        return firstError.message;
      }
    }

    return 'Impossible de traiter la demande. Vérifiez la connexion au serveur.';
  }
}
