import type { EventBus, EventMap, GenericListener, Listener } from './types';

/**
 * Creates a new EventBus instance.
 * @template M The EventMap defining event names and their payload types.
 * @returns A new EventBus instance.
 */
export function createEventBus<M extends EventMap>(): EventBus<M> {
  const all = new Map<keyof M, GenericListener[]>();
  const emitQueue: { event: keyof M; args: any[] }[] = [];
  let isEmitting = false;

  const processQueue = () => {
    while (emitQueue.length > 0) {
      const { event, args } = emitQueue.shift()!;
      const listeners = all.get(event);
      if (listeners) {
        [...listeners].forEach((listener) => {
          listener(...args);
        });
      }
    }
  };

  const bus: EventBus<M> = {
    on<K extends keyof M>(event: K | K[], listener: Listener<K, M>) {
      const events = Array.isArray(event) ? event : [event];
      for (const eventName of events) {
        const listeners = all.get(eventName) ?? [];
        listeners.push(listener);
        all.set(eventName, listeners);
      }
    },

    off<K extends keyof M>(event?: K, listener?: Listener<K, M>) {
      if (!event) {
        all.clear();
        return;
      }
      if (listener) {
        const listeners = all.get(event) ?? [];
        const filteredListeners = listeners.filter((l) => l !== listener);
        if (filteredListeners.length > 0) {
          all.set(event, filteredListeners);
        } else {
          all.delete(event);
        }
      } else {
        all.delete(event);
      }
    },

    once<K extends keyof M>(event: K, listener: Listener<K, M>) {
      const onceListener: GenericListener = (...args: any[]) => {
        bus.off(event, onceListener as Listener<K, M>);
        listener(...args);
      };
      bus.on(event, onceListener as Listener<K, M>);
    },

    emit<K extends keyof M>(event: K, ...args: M[K] extends any[] ? M[K] : []) {
      emitQueue.push({ event, args });

      if (isEmitting) {
        return;
      }

      isEmitting = true;
      try {
        processQueue();
      } finally {
        isEmitting = false;
      }
    },
  };
  
  return bus;
}