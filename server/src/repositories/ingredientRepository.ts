import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Ingredient } from '@nutrilens/shared';
import type { IIngredientRepository } from './interfaces.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class JsonIngredientRepository implements IIngredientRepository {
  private readonly ingredients: Ingredient[];
  private readonly map: Map<string, Ingredient>;

  constructor(jsonPath?: string) {
    const candidate1 = path.resolve(__dirname, '../nutrition/ingredients.json');
    const candidate2 = path.resolve(__dirname, '../../src/nutrition/ingredients.json');
    const resolvedPath =
      jsonPath ?? (fs.existsSync(candidate1) ? candidate1 : candidate2);
    const raw = fs.readFileSync(resolvedPath, 'utf-8');
    this.ingredients = JSON.parse(raw) as Ingredient[];
    this.map = new Map(this.ingredients.map((ing) => [ing.id, ing]));
  }

  public getAll(): Ingredient[] {
    return this.ingredients;
  }

  public getById(id: string): Ingredient | undefined {
    return this.map.get(id);
  }

  public search(query: string): Ingredient[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.ingredients;
    return this.ingredients.filter((ing) => {
      if (ing.name.toLowerCase().includes(q)) return true;
      if (ing.foodState.toLowerCase().includes(q)) return true;
      return ing.alternateNames.some((alt) => alt.toLowerCase().includes(q));
    });
  }

  public getMap(): Map<string, Ingredient> {
    return this.map;
  }
}
