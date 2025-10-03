import type { EventBus, EventMap, GenericListener } from './types';

type EventKey = keyof any;

type QueuedEvent = {
  event: EventKey;
  args: unknown[];
};

const ensureArray = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value]);

function addListener(collection: Map<EventKey, GenericListener[]>, event: EventKey, listener: GenericListener) {
  const existing = collection.get(event);
  if (existing) {
    existing.push(listener);
    return;
  }

  collection.set(event, [listener]);
}

function removeListener(collection: Map<EventKey, GenericListener[]>, event: EventKey, listener: GenericListener | undefined) {
  if (!listener) {
    collection.delete(event);
    return;
  }

  const existing = collection.get(event);
  if (!existing) {
    return;
  }

  let index = existing.findIndex((fn) => fn === listener);
  while (index !== -1) {
    existing.splice(index, 1);
    index = existing.findIndex((fn) => fn === listener);
  }

  if (existing.length === 0) {
    collection.delete(event);
  }
}

function removeListenerFromAll(collection: Map<EventKey, GenericListener[]>, listener: GenericListener) {
  for (const [event, listeners] of collection.entries()) {
    let index = listeners.findIndex((fn) => fn === listener);
    while (index !== -1) {
      listeners.splice(index, 1);
      index = listeners.findIndex((fn) => fn === listener);
    }

    if (listeners.length === 0) {
      collection.delete(event);
    }
  }
}

export function createEventBus<M extends EventMap>(): EventBus<M> {
  const listeners = new Map<EventKey, GenericListener[]>();
  const queue: QueuedEvent[] = [];
  let isProcessing = false;

  const on: EventBus<M>['on'] = (event, listener) => {
    const events = ensureArray(event as keyof M | (keyof M)[]);
    for (const eventName of events) {
      addListener(listeners, eventName as EventKey, listener as unknown as GenericListener);
    }
  };

  const once: EventBus<M>['once'] = (event, listener) => {
    const onceListener: GenericListener = (...args) => {
      off(event as keyof M, onceListener);
      (listener as GenericListener)(...args);
    };

    addListener(listeners, event as EventKey, onceListener);
  };

  function off(): void;
  function off(event: keyof M): void;
  function off(event: keyof M, listener: GenericListener): void;
  function off(listener: GenericListener): void;
  function off(first?: keyof M | GenericListener, second?: GenericListener): void {
    if (typeof first === 'function') {
      removeListenerFromAll(listeners, first);
      return;
    }

    if (first === undefined) {
      if (second) {
        removeListenerFromAll(listeners, second);
        return;
      }

      listeners.clear();
      queue.length = 0;
      return;
    }

    if (second) {
      removeListener(listeners, first as EventKey, second);
      return;
    }

    removeListener(listeners, first as EventKey, undefined);
  }

  function processQueue() {
    if (isProcessing) {
      return;
    }

    isProcessing = true;
    try {
      while (queue.length > 0) {
        const { event, args } = queue.shift()!;
        const targetListeners = listeners.get(event);
        if (!targetListeners || targetListeners.length === 0) {
          continue;
        }

        const listenersSnapshot = [...targetListeners];
        for (const listener of listenersSnapshot) {
          listener(...args);
        }
      }
    } finally {
      isProcessing = false;
    }
  }

  function emit<K extends keyof M>(event: K, ...args: M[K] extends any[] ? M[K] : []): void;
  function emit(event: string, ...args: unknown[]): void;
  function emit(event: keyof M | string, ...args: unknown[]): void {
    queue.push({ event: event as EventKey, args });
    processQueue();
  }

  const bus: EventBus<M> = {
    on,
    once,
    off,
    emit,
  };

  return bus;
}
