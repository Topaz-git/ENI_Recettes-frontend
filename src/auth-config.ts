import { AuthConfig } from 'angular-oauth2-oidc';

export const authConfig: AuthConfig = {
  loginUrl: 'http://localhost:8001/api/o/authorize/',
  tokenEndpoint: 'http://localhost:8001/api/o/token/',
  redirectUri: 'http://localhost:4200/',
  clientId: 'MvAzyqzbAp3wuEwB0UnTK6dRmHBa4DFla7ZFoxXT',
  responseType: 'code',
  scope: 'read write',
  requireHttps: false,
  oidc: false,
  disablePKCE: false,
};
