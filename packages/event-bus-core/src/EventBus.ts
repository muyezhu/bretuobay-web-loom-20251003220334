import type { EventMap, EventBus, Listener, GenericListener } from './types';

/**
 * Implementation of the EventBus interface.
 * @template M The EventMap defining event names and their payload types.
 */
export class EventBusImpl<M extends EventMap> implements EventBus<M> {
  private listeners: Map<keyof M, GenericListener[]> = new Map();

  /**
   * Registers one or more listener functions for a given event name.
   * @param event The event name(s) to listen for. Can be a single string or an array of strings.
   * @param listener The callback function to be invoked when the event is emitted.
   */
  on<K extends keyof M>(event: K | K[], listener: Listener<K, M>): void {
    const events = Array.isArray(event) ? event : [event];
    
    events.forEach((eventName) => {
      const eventListeners = this.listeners.get(eventName) || [];
      eventListeners.push(listener as GenericListener);
      this.listeners.set(eventName, eventListeners);
    });
  }

  /**
   * Registers a listener function that is invoked at most once for a given event name.
   * @param event The event name to listen for.
   * @param listener The callback function to be invoked once when the event is emitted.
   */
  once<K extends keyof M>(event: K, listener: Listener<K, M>): void {
    const onceListener = ((...args: any[]) => {
      this.off(event, onceListener as any);
      listener(...args as any);
    }) as GenericListener;

    this.on(event, onceListener as any);
  }

  /**
   * Unregisters specific listener functions from an event name, or all listeners.
   * @param event The event name to unregister from. If undefined, unregisters from all events.
   * @param listener The specific listener function to unregister. If undefined, all listeners for the event are removed.
   */
  off<K extends keyof M>(event?: K, listener?: Listener<K, M>): void;
  off(event?: keyof M, listener?: GenericListener): void {
    // If no event is provided, clear all listeners
    if (event === undefined) {
      this.listeners.clear();
      return;
    }

    // If no listener is provided, remove all listeners for the event
    if (listener === undefined) {
      this.listeners.delete(event);
      return;
    }

    // Remove specific listener from the event
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const filteredListeners = eventListeners.filter((l) => l !== listener);
      if (filteredListeners.length === 0) {
        this.listeners.delete(event);
      } else {
        this.listeners.set(event, filteredListeners);
      }
    }
  }

  /**
   * Emits an event, invoking all registered listener functions for that event name.
   * @param event The event name to emit.
   * @param args The payload arguments to pass to the listeners.
   */
  emit<K extends keyof M>(event: K, ...args: M[K] extends any[] ? M[K] : []): void;
  emit(event: string, ...args: any[]): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      // Create a copy of the listeners array to prevent issues if listeners modify the array during iteration
      const listenersCopy = [...eventListeners];
      listenersCopy.forEach((listener) => {
        listener(...args);
      });
    }
  }
}

/**
 * Creates a new EventBus instance.
 * @template M The EventMap defining event names and their payload types.
 * @returns A new EventBus instance.
 */
export function createEventBus<M extends EventMap = EventMap>(): EventBus<M> {
  return new EventBusImpl<M>();
}