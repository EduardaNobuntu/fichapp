import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TempSubformBufferService {
  private buffers = new Map<string, any[]>();

  save(key: string, items: any[]) {
    this.buffers.set(key, JSON.parse(JSON.stringify(items || []))); // clone
  }

  get(key: string): any[] | null {
    const v = this.buffers.get(key);
    return v ? JSON.parse(JSON.stringify(v)) : null; // clone
  }

  clear(key: string) {
    this.buffers.delete(key);
  }

  clearAll() {
    this.buffers.clear();
  }
}
