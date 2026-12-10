import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { OAuthService } from 'angular-oauth2-oidc';
import { RecipeDetail } from './recipe-detail';

const RECIPE_URL = 'http://localhost:8001/api/recipe/Tarte%20aux%20pommes/';
const VOTE_URL = 'http://localhost:8001/api/recipe/1/rate/';
const recipeResponse = {
  id: 1,
  title: 'Tarte aux pommes',
  url: '',
  record_health: '',
  vote_count: 2,
  rating: 3.5,
  description: '',
  cuisine: '',
  course: '',
  diet: '',
  prep_time: 20,
  cook_time: 30,
  ingredients: '',
  instructions: '',
  author: '',
  tags: '',
  category: '',
  owner_id: null,
};

describe('RecipeDetail', () => {
  let fixture: ComponentFixture<RecipeDetail>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeDetail],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: OAuthService,
          useValue: {
            hasValidAccessToken: () => false,
            getAccessToken: () => '',
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ title: 'Tarte aux pommes' }) },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipeDetail);
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('enregistre la note puis actualise la moyenne affichée', () => {
    httpMock.expectOne(RECIPE_URL).flush(recipeResponse);
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#rating');
    select.value = '4';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const form: HTMLFormElement = fixture.nativeElement.querySelector('.rating-form');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const post = httpMock.expectOne(VOTE_URL);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ rating: 4 });
    post.flush({});

    httpMock.expectOne(RECIPE_URL).flush({ ...recipeResponse, vote_count: 3, rating: 3.67 });
    fixture.detectChanges();

    expect(fixture.componentInstance.recipe()?.vote_count).toBe(3);
    expect(fixture.componentInstance.recipe()?.rating).toBe(3.67);
    expect(fixture.nativeElement.textContent).toContain('Votre note a bien été enregistrée.');
  });

  it('affiche une erreur lorsque l’enregistrement échoue', () => {
    httpMock.expectOne(RECIPE_URL).flush(recipeResponse);
    fixture.componentInstance.selectedRating.set(2);
    fixture.componentInstance.submitVote();

    httpMock.expectOne(VOTE_URL).flush(
      { detail: 'Erreur' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(fixture.componentInstance.voteError()).toBe('Impossible d’enregistrer votre note.');
  });
});
