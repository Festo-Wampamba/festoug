// One entry per fixed public list, never keyed by a user, slug or search input.
// Share pending reads and bypass disk for short bursts on a single server.
type Entry = { expires: number; result: Promise<unknown> };
export class PublicLists {
  private entries = new Map<string, Entry>();

  async read<T>(key: string, load: () => Promise<T>): Promise<T> {
    let entry = this.entries.get(key);
    if (!entry || entry.expires <= performance.now()) {
      entry = { expires: performance.now() + 10_000, result: load() };
      this.entries.set(key, entry);
    }
    try {
      // Each render gets its own objects, including independent Date instances.
      return structuredClone(await entry.result as T);
    } catch (error) {
      if (this.entries.get(key) === entry) this.entries.delete(key);
      throw error;
    }
  }

  clear() {
    this.entries.clear();
  }
}
