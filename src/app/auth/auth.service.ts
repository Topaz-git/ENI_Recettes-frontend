import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { OAuthService } from 'angular-oauth2-oidc';
import { firstValueFrom, map, Observable, tap } from 'rxjs';
import { authConfig } from '../../auth-config';
import { API_BASE_URL } from '../api';

export interface AuthUser {
  id: number;
  username: string;
}

interface AuthResponse {
  user: AuthUser;
}

interface CurrentUserResponse {
  user: AuthUser | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly oauthService = inject(OAuthService);

  readonly user = signal<AuthUser | null>(null);
  readonly initialized = signal(false);
  readonly error = signal('');

  async initialize(): Promise<void> {
    this.oauthService.configure(authConfig);

    try {
      await this.oauthService.tryLoginCodeFlow();
    } catch (error) {
      console.error('Erreur lors de la finalisation de la connexion OAuth2 :', error);
      this.error.set('Échec de la finalisation de la connexion OAuth2.');
      this.oauthService.logOut(true);
    }

    try {
      const response = await firstValueFrom(
        this.http.get<CurrentUserResponse>(`${API_BASE_URL}auth/me/`),
      );
      this.user.set(response.user);
    } catch (error) {
      console.error('Erreur lors de la récupération de la session :', error);
      this.user.set(null);
      if (!this.error()) {
        this.error.set('Impossible de vérifier la session auprès du serveur.');
      }
    } finally {
      this.initialized.set(true);
    }
  }

  register(username: string, password: string): Observable<AuthUser> {
    return this.http
      .post<AuthResponse>(`${API_BASE_URL}auth/register/`, { username, password })
      .pipe(map(({ user }) => user), tap((user) => this.setUser(user)));
  }

  login(username: string, password: string): Observable<AuthUser> {
    return this.http
      .post<AuthResponse>(`${API_BASE_URL}auth/login/`, { username, password })
      .pipe(map(({ user }) => user), tap((user) => this.setUser(user)));
  }

  startOAuthFlow(): void {
    this.oauthService.initCodeFlow();
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API_BASE_URL}auth/logout/`, {}).pipe(
      tap(() => {
        this.oauthService.logOut(true);
        this.user.set(null);
        this.error.set('');
      }),
    );
  }

  private setUser(user: AuthUser): void {
    this.user.set(user);
    this.error.set('');
  }
}
