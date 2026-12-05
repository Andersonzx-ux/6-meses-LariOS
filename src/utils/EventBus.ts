type Handler<T> = (payload: T) => void;

/** Emissor de eventos tipado e mínimo. */
export class EventBus<Events extends object> {
  private readonly handlers = new Map<keyof Events, Set<Handler<never>>>();

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => set.delete(handler as Handler<never>);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    this.handlers.get(event)?.forEach((handler) => {
      try {
        (handler as Handler<Events[K]>)(payload);
      } catch (error) {
        console.error(`[EventBus] erro no ouvinte de "${String(event)}"`, error);
      }
    });
  }
}
