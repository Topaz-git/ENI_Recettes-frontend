export interface Recipe {
  id: number;
  recipe_title: string;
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
