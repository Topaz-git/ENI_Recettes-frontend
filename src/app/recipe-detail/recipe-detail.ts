import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Recipe } from '../models/recipe';
import { API_BASE_URL } from '../api';
import { AuthService } from '../auth/auth.service';

const API_URL = `${API_BASE_URL}recipe/`;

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

@Component({
  selector: 'app-recipe-detail',
  standalone: true,
  templateUrl: './recipe-detail.html',
  styleUrl: './recipe-detail.css',
  imports: [RouterLink],
})
export class RecipeDetail {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly title: string | null;
  readonly auth = inject(AuthService);

  readonly recipe = signal<Recipe | null>(null);
  readonly error = signal('');
  readonly deleteError = signal('');
  readonly isDeleting = signal(false);
  readonly canManage = computed(() => {
    const recipe = this.recipe();
    return recipe !== null && recipe.owner_id !== null && recipe.owner_id === this.auth.user()?.id;
  });
  readonly selectedRating = signal<number | null>(null);
  readonly isSubmitting = signal(false);
  readonly voteError = signal('');
  readonly voteSuccess = signal('');

  constructor() {
    this.title = this.route.snapshot.paramMap.get('title');

    if (this.title === null) {
      this.error.set('Titre de recette manquant.');
      return;
    }

    this.loadRecipe();
  }

  onRatingChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedRating.set(value === '' ? null : Number(value));
  }

  submitVote(): void {
    const recipe = this.recipe();
    const rating = this.selectedRating();

    if (recipe === null || rating === null || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    this.voteError.set('');
    this.voteSuccess.set('');

    this.http
      .post<void>(`${API_URL}${recipe.id}/rate/`, {
        rating,
      })
      .subscribe({
        next: () => {
          this.http
            .get<ApiRecipe>(`${API_URL}${encodeURIComponent(recipe.recipe_title)}/`)
            .subscribe({
              next: (item) => {
                this.setRecipe(item);
                this.voteSuccess.set('Votre note a bien été enregistrée.');
                this.isSubmitting.set(false);
              },
              error: () => {
                this.voteError.set(
                  'Votre note a été enregistrée, mais impossible d’actualiser la moyenne.',
                );
                this.isSubmitting.set(false);
              },
            });
        },
        error: () => {
          this.voteError.set('Impossible d’enregistrer votre note.');
          this.isSubmitting.set(false);
        },
      });
  }

  deleteOwnRecipe(): void {
    const recipe = this.recipe();
    if (recipe === null || !this.canManage() || this.isDeleting()) {
      return;
    }

    if (!window.confirm(`Supprimer « ${recipe.recipe_title} » ?`)) {
      return;
    }

    this.isDeleting.set(true);
    this.deleteError.set('');
    this.http.delete(`${API_BASE_URL}recipes/${recipe.id}/`).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: () => {
        this.isDeleting.set(false);
        this.deleteError.set('Impossible de supprimer cette recette.');
      },
    });
  }

  private loadRecipe(): void {
    if (this.title === null) {
      return;
    }

    this.http.get<ApiRecipe>(`${API_URL}${encodeURIComponent(this.title)}/`).subscribe({
      next: (item) => this.setRecipe(item),
      error: () => this.error.set('Impossible de charger la recette.'),
    });
  }

  private setRecipe(item: ApiRecipe): void {
    this.recipe.set({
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
      prep_time: item.prep_time ?? 0,
      cook_time: item.cook_time,
      ingredients: item.ingredients,
      instructions: item.instructions,
      author: item.author,
      tags: item.tags,
      category: item.category,
      owner_id: item.owner_id,
    });
  }
}
