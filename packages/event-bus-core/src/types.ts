export type EventMap = Record<string | symbol, unknown[] | undefined>;

export type GenericListener = (...args: unknown[]) => void;

export type Listener<K extends keyof M, M extends EventMap> = (
  ...args: M[K] extends any[] ? M[K] : []
) => void;

export interface EventBus<M extends EventMap> {
  on<K extends keyof M>(event: K | K[], listener: Listener<K, M>): void;
  once<K extends keyof M>(event: K, listener: Listener<K, M>): void;
  off<K extends keyof M>(event: K, listener: Listener<K, M>): void;
  off<K extends keyof M>(event: K): void;
  off(listener: GenericListener): void;
  off(): void;
  emit<K extends keyof M>(event: K, ...args: M[K] extends any[] ? M[K] : []): void;
  emit(event: string, ...args: unknown[]): void;
}
