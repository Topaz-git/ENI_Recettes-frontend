import { Routes } from '@angular/router';
import { authenticatedGuard } from './auth/auth.guard';

export const routes: Routes = [
    { path: '', loadComponent: () => import('./home/home.component').then(m => m.HomeComponent) },
    { path: 'login', loadComponent: () => import('./auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'login' } },
    { path: 'register', loadComponent: () => import('./auth/auth-page.component').then(m => m.AuthPageComponent), data: { mode: 'register' } },
    { path: 'ajout', canActivate: [authenticatedGuard], loadComponent: () => import('./recipe-form/recipe-form.component').then(m => m.RecipeFormComponent) },
    { path: 'edit/:name', canActivate: [authenticatedGuard], loadComponent: () => import('./recipe-form/recipe-form.component').then(m => m.RecipeFormComponent) },
    { path: 'recipe/:title', loadComponent: () =>import('./recipe-detail/recipe-detail').then((m) => m.RecipeDetail)},
];
