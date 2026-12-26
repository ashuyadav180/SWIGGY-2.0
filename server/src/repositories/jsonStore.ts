import fs from 'node:fs/promises';
import path from 'node:path';
import type { DatabaseState } from '../data/seeds/seedData.js';
import { buildInitialSeedState } from '../data/seeds/seedData.js';
import type { IDataStore, IIngredientRepository } from './interfaces.js';
import { logger } from '../utils/logger.js';

export class JsonDataStore implements IDataStore {
  private readonly filePath: string;
  private readonly ingredientRepo: IIngredientRepository;
  private writeQueue: Promise<unknown> = Promise.resolve();
  private initialized = false;

  constructor(storeDir: string, ingredientRepo: IIngredientRepository, fileName = 'nutrilens-db.json') {
    this.filePath = path.join(storeDir, fileName);
    this.ingredientRepo = ingredientRepo;
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      if (!parsed || !Array.isArray(parsed.restaurants) || !Array.isArray(parsed.menuItems)) {
        throw new Error('Invalid JSON database structure');
      }
      const svgToJpg: Record<string, string> = {
        '/images/paneer-rice-bowl.svg': '/images/paneer-rice-bowl.jpg',
        '/images/dal-rice-meal.svg': '/images/dal-rice-meal.jpg',
        '/images/egg-bhurji-roti.svg': '/images/egg-bhurji-roti.jpg',
        '/images/sprouts-chaat.svg': '/images/sprouts-chaat.jpg',
        '/images/vegetable-khichdi.svg': '/images/vegetable-khichdi.jpg',
        '/images/curd-rice.svg': '/images/curd-rice.jpg',
      };
      let migrated = false;
      for (const m of parsed.menuItems) {
        if (m.image && svgToJpg[m.image]) {
          m.image = svgToJpg[m.image];
          migrated = true;
        }
      }
      if (parsed.cart?.items) {
        for (const item of parsed.cart.items) {
          if (item.image && svgToJpg[item.image]) {
            item.image = svgToJpg[item.image];
            migrated = true;
          }
        }
      }
      if (migrated) {
        await this.atomicWrite(parsed as DatabaseState);
      }
    } catch {
      logger.info('Initializing local JSON store with sample seed data', { filePath: this.filePath });
      const initial = buildInitialSeedState(this.ingredientRepo.getMap());
      await this.atomicWrite(initial);
    }
    this.initialized = true;
  }

  private async atomicWrite(state: DatabaseState): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tempPath = `${this.filePath}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(state, null, 2), 'utf-8');
    await fs.rename(tempPath, this.filePath);
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(task, task);
    this.writeQueue = next.catch(() => undefined);
    return next;
  }

  public async readState(): Promise<DatabaseState> {
    await this.init();
    return this.enqueue(async () => {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      return JSON.parse(raw) as DatabaseState;
    });
  }

  public async updateState(
    mutator: (draft: DatabaseState) => void | Promise<void>
  ): Promise<DatabaseState> {
    await this.init();
    return this.enqueue(async () => {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const draft = JSON.parse(raw) as DatabaseState;
      await mutator(draft);
      await this.atomicWrite(draft);
      return draft;
    });
  }

  public async resetToSeed(): Promise<DatabaseState> {
    await this.init();
    return this.enqueue(async () => {
      const fresh = buildInitialSeedState(this.ingredientRepo.getMap());
      await this.atomicWrite(fresh);
      return fresh;
    });
  }
}
