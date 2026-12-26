import type { FoodServiceMode, IntegrationActivityEntry } from '@nutrilens/shared';

export class IntegrationActivityService {
  private entries: IntegrationActivityEntry[] = [];
  private currentMode: FoodServiceMode;

  constructor(initialMode: FoodServiceMode) {
    this.currentMode = initialMode;
    this.record(
      initialMode,
      'INITIALIZE',
      'info',
      initialMode === 'mock'
        ? 'Initialized in Mock Food Service mode using local sample data.'
        : 'Initialized in Swiggy Food MCP mode (requires OAuth 2.1 authentication).'
    );
  }

  public getMode(): FoodServiceMode {
    return this.currentMode;
  }

  public setMode(mode: FoodServiceMode): void {
    this.currentMode = mode;
    this.record(
      mode,
      'SWITCH_MODE',
      'info',
      mode === 'mock'
        ? 'Switched to MockFoodService (Sample Data).'
        : 'Switched to SwiggyFoodService (Live Swiggy MCP).'
    );
  }

  public record(
    mode: FoodServiceMode,
    operation: string,
    status: 'success' | 'error' | 'info',
    message: string,
    details?: string
  ): IntegrationActivityEntry {
    const entry: IntegrationActivityEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      mode,
      operation,
      status,
      message,
      details,
    };
    this.entries.unshift(entry);
    if (this.entries.length > 30) {
      this.entries = this.entries.slice(0, 30);
    }
    return entry;
  }

  public list(): IntegrationActivityEntry[] {
    return this.entries;
  }
}
