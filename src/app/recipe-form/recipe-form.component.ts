import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Recipe } from '../models/recipe';
import { API_BASE_URL } from '../api';
import { AuthService } from '../auth/auth.service';

interface ApiRecipe {
  id: number;
  title: string;
  url: string;
  record_health: string;
  vote_count: number;
  rating: number;
  description: string;
  cuisine: string;
  course: string;
  diet: string;
  prep_time: number | null;
  cook_time: number | null;
  ingredients: string;
  instructions: string;
  author: string;
  tags: string;
  category: string;
  owner_id: number | null;
}

interface RecipePayload {
  title: string;
  url: string;
  record_health: string;
  description: string;
  cuisine: string;
  course: string;
  diet: string;
  prep_time: number | null;
  cook_time: number | null;
  ingredients: string;
  instructions: string;
  tags: string;
  category: string;
}

@Component({
  selector: 'app-recipe-form',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './recipe-form.component.html',
  styleUrl: './recipe-form.component.css',
})
export class RecipeFormComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly isEdit = this.route.snapshot.paramMap.has('name');

  readonly recipe = signal<Recipe | null>(null);
  readonly error = signal('');
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isDeleting = signal(false);

  constructor() {
    const name = this.route.snapshot.paramMap.get('name');
    if (name === null) {
      return;
    }

    this.isLoading.set(true);
    this.http.get<ApiRecipe>(`${API_BASE_URL}recipe/${encodeURIComponent(name)}/`).subscribe({
      next: (item) => {
        this.isLoading.set(false);
        if (item.owner_id !== this.auth.user()?.id) {
          this.error.set('Vous ne pouvez modifier que vos propres recettes.');
          return;
        }
        this.recipe.set(this.toRecipe(item));
      },
      error: () => {
        this.isLoading.set(false);
        this.error.set('Impossible de charger cette recette.');
      },
    });
  }

  onSubmit(event: Event): void {
    if (this.isEdit && this.recipe() === null) {
      return;
    }

    const form = event.target as HTMLFormElement;
    const values = new FormData(form);
    const value = (name: string) => String(values.get(name) ?? '').trim();
    const optionalNumber = (name: string): number | null => {
      const input = value(name);
      return input === '' ? null : Number(input);
    };

    const payload: RecipePayload = {
      title: value('recipe_title'),
      url: value('url'),
      record_health: this.recipe()?.record_health ?? '',
      description: value('description'),
      cuisine: value('cuisine'),
      course: value('course'),
      diet: value('diet'),
      prep_time: optionalNumber('prep_time'),
      cook_time: optionalNumber('cook_time'),
      ingredients: value('ingredients'),
      instructions: value('instructions'),
      tags: value('tags'),
      category: value('category'),
    };

    this.error.set('');
    this.isSaving.set(true);
    const recipe = this.recipe();
    const request = recipe
      ? this.http.put<ApiRecipe>(`${API_BASE_URL}recipes/${recipe.id}/`, payload)
      : this.http.post<ApiRecipe>(`${API_BASE_URL}recipes/`, payload);

    request.subscribe({
      next: (savedRecipe) => {
        this.isSaving.set(false);
        void this.router.navigate(['/recipe', savedRecipe.title]);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.error.set(this.errorMessage(error));
      },
    });
  }

  onCancel(): void {
    void this.router.navigateByUrl('/');
  }

  onDelete(): void {
    const recipe = this.recipe();
    if (recipe === null || this.isDeleting()) {
      return;
    }

    if (!window.confirm(`Supprimer « ${recipe.recipe_title} » ?`)) {
      return;
    }

    this.isDeleting.set(true);
    this.error.set('');
    this.http.delete(`${API_BASE_URL}recipes/${recipe.id}/`).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: () => {
        this.isDeleting.set(false);
        this.error.set('Impossible de supprimer cette recette.');
      },
    });
  }

  private toRecipe(item: ApiRecipe): Recipe {
    return {
      id: item.id,
      recipe_title: item.title,
      url: item.url,
      record_health: item.record_health,
      vote_count: item.vote_count,
      rating: Number(item.rating) || 0,
      description: item.description,
      cuisine: item.cuisine,
      course: item.course,
      diet: item.diet,
      prep_time: item.prep_time,
      cook_time: item.cook_time,
      ingredients: item.ingredients,
      instructions: item.instructions,
      author: item.author,
      tags: item.tags,
      category: item.category,
      owner_id: item.owner_id,
    };
  }

  private errorMessage(error: HttpErrorResponse): string {
    const message = error.error?.error;
    if (typeof message === 'string') {
      return message;
    }
    if (error.status === 401) {
      return 'Votre session a expiré. Reconnectez-vous.';
    }
    if (error.status === 404) {
      return 'Recette introuvable ou vous ne la possédez pas.';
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
    return 'Impossible d’enregistrer la recette. Vérifiez les champs et réessayez.';
  }
}
