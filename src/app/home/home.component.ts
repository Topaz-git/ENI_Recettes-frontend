import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Recipe } from '../models/recipe';
import { Router, RouterLink } from '@angular/router';
import { API_BASE_URL } from '../api';
import { AuthService } from '../auth/auth.service';

const EMOJI: Record<string, string> = {
  Entrée: '🥗',
  Plat: '🍲',
  Dessert: '🍰',
  Boisson: '🍹',
};

interface ApiRecipe {
  id: number;
  title: string;
  author: string;
  category: string;
  rating: number;
  prep_time: number | null;
  vote_count: number;
  owner_id: number | null;
}

interface PaginatedRecipes {
  count: number;
  next: string | null;
  previous: string | null;
  results: ApiRecipe[];
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  imports: [RouterLink],
})
export class HomeComponent {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  private readonly recipes = signal<Recipe[]>([]);
  readonly query = signal('');
  readonly error = signal('');
  readonly accountError = signal('');
  readonly isLoading = signal(true);
  readonly currentPage = signal(1);
  readonly totalRecipes = signal(0);
  readonly nextPageUrl = signal<string | null>(null);
  readonly previousPageUrl = signal<string | null>(null);

  private readonly sorted = computed(() =>
    [...this.recipes()].sort((a, b) => b.rating - a.rating),
  );

  readonly isSearching = computed(() => this.query().trim().length > 0);
  readonly featured = computed(() => this.sorted().slice(0, 3));
  readonly ownRecipes = computed(() => {
    const userId = this.auth.user()?.id;
    return userId === undefined
      ? []
      : this.recipes().filter((recipe) => recipe.owner_id === userId);
  });

  readonly others = computed(() => {
    const term = this.normalize(this.query());

    if (!term) {
      return this.sorted().slice(3);
    }

    return this.sorted().filter((recipe) =>
      this.normalize(
        [
          recipe.recipe_title,
          recipe.category,
          recipe.author,
          recipe.tags,
          recipe.cuisine,
        ].join(' '),
      ).includes(term),
    );
  });

  constructor() {
    this.loadPage(`${API_BASE_URL}recipes/`);
  }

  private loadPage(url: string): void {
    this.isLoading.set(true);
    this.http.get<PaginatedRecipes>(url).subscribe({
      next: (data) => {
        this.recipes.set(data.results.map((item) => this.toRecipe(item)));
        this.totalRecipes.set(data.count);
        this.nextPageUrl.set(data.next);
        this.previousPageUrl.set(data.previous);
        this.currentPage.set(Number(new URL(url).searchParams.get('page')) || 1);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Erreur lors du chargement des recettes :', err);
        this.error.set('Impossible de charger les recettes.');
        this.isLoading.set(false);
      },
    });
  }

  goToNextPage(): void {
    const url = this.nextPageUrl();
    if (url !== null) {
      this.loadPage(url);
    }
  }

  goToPreviousPage(): void {
    const url = this.previousPageUrl();
    if (url !== null) {
      this.loadPage(url);
    }
  }

  private toRecipe(item: ApiRecipe): Recipe {
    return {
      id: item.id,
      recipe_title: item.title,
      url: '',
      record_health: '',
      vote_count: item.vote_count,
      rating: Number(item.rating) || 0,
      description: '',
      cuisine: '',
      course: '',
      diet: '',
      prep_time: item.prep_time ?? 0,
      cook_time: null,
      ingredients: '',
      instructions: '',
      author: item.author,
      tags: '',
      category: item.category,
      owner_id: item.owner_id,
    };
  }

  logout(): void {
    this.accountError.set('');
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: () => this.accountError.set('Impossible de fermer la session. Réessayez.'),
    });
  }

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  clear(): void {
    this.query.set('');
  }

  emoji(recipe: Recipe): string {
    return EMOJI[recipe.category] ?? '🍽️';
  }

  totalTime(recipe: Recipe): number {
    return (recipe.prep_time ?? 0) + (recipe.cook_time ?? 0);
  }

  stars(recipe: Recipe): string {
    const full = Math.round(recipe.rating);
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }

  private normalize(text: string): string {
    return text
      .normalize('NFD')
      .replace(/œ/gi, 'oe')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
