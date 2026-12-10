import { DOCUMENT } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { OAuthService } from 'angular-oauth2-oidc';
import { API_BASE_URL } from './api';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

export const apiSessionInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_BASE_URL)) {
    return next(request);
  }

  const document = inject(DOCUMENT);
  const oauthService = inject(OAuthService);
  let headers = request.headers;

  if (oauthService.hasValidAccessToken()) {
    headers = headers.set(
      'Authorization',
      `Bearer ${oauthService.getAccessToken()}`,
    );
  }

  if (!safeMethods.has(request.method)) {
    const csrfCookie = document.cookie
      .split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith('csrftoken='));

    if (csrfCookie) {
      const token = decodeURIComponent(csrfCookie.slice('csrftoken='.length));
      headers = headers.set('X-CSRFToken', token);
    }
  }

  return next(request.clone({ headers, withCredentials: true }));
};
