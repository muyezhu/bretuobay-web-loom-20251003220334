import { describe, it, expect, vi } from 'vitest';
import { createEventBus } from './index';

// Define a sample EventMap for testing
type TestEvents = {
  'test-event': [number, string];
  'other-event': [];
  'another-event': [boolean];
};

describe('EventBus', () => {
  it('TC.1.1: should call a single listener for a single event', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();
    bus.on('test-event', listener);
    bus.emit('test-event', 42, 'hello');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(42, 'hello');
  });

  it('TC.1.2: should call multiple listeners for a single event', () => {
    const bus = createEventBus<TestEvents>();
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('test-event', listener1);
    bus.on('test-event', listener2);
    bus.emit('test-event', 1, 'world');
    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener1).toHaveBeenCalledWith(1, 'world');
    expect(listener2).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledWith(1, 'world');
  });

  it('TC.1.3: should handle events with no payload', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();
    bus.on('other-event', listener);
    bus.emit('other-event');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith();
  });

  it('TC.1.4: should handle events with multiple payload arguments', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();
    bus.on('test-event', listener);
    bus.emit('test-event', 100, 'test');
    expect(listener).toHaveBeenCalledWith(100, 'test');
  });

  it('TC.1.5: should register a single listener for multiple events', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();
    bus.on(['test-event', 'another-event'], listener);
    
    bus.emit('test-event', 5, 'a');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(5, 'a');

    bus.emit('another-event', true);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenCalledWith(true);
  });

  it('TC.2.1: should unregister a specific listener', () => {
    const bus = createEventBus<TestEvents>();
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('test-event', listener1);
    bus.on('test-event', listener2);
    bus.off('test-event', listener1);
    bus.emit('test-event', 1, 'a');
    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).toHaveBeenCalledTimes(1);
  });

  it('TC.2.2: should unregister all listeners for a specific event', () => {
    const bus = createEventBus<TestEvents>();
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    const otherListener = vi.fn();
    bus.on('test-event', listener1);
    bus.on('test-event', listener2);
    bus.on('other-event', otherListener);
    bus.off('test-event');
    bus.emit('test-event', 1, 'a');
    bus.emit('other-event');
    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).not.toHaveBeenCalled();
    expect(otherListener).toHaveBeenCalledTimes(1);
  });

  it('TC.2.3: should unregister all listeners for all events', () => {
    const bus = createEventBus<TestEvents>();
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('test-event', listener1);
    bus.on('other-event', listener2);
    bus.off();
    bus.emit('test-event', 1, 'a');
    bus.emit('other-event');
    expect(listener1).not.toHaveBeenCalled();
    expect(listener2).not.toHaveBeenCalled();
  });

  it('TC.2.4: should not throw when unregistering a non-existent listener or event', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();
    const nonExistentListener = vi.fn();
    bus.on('test-event', listener);
    
    expect(() => bus.off('non-existent-event' as any)).not.toThrow();
    expect(() => bus.off('test-event', nonExistentListener)).not.toThrow();
    
    bus.emit('test-event', 1, 'a');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('TC.3.1 & TC.3.2: should call a once listener only once, with payload', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();
    bus.once('test-event', listener);
    bus.emit('test-event', 42, 'hello');
    bus.emit('test-event', 99, 'world');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(42, 'hello');
  });

  it('TC.3.3: should call multiple once listeners only once', () => {
    const bus = createEventBus<TestEvents>();
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.once('test-event', listener1);
    bus.once('test-event', listener2);
    bus.emit('test-event', 1, 'a');
    bus.emit('test-event', 2, 'b');
    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener1).toHaveBeenCalledWith(1, 'a');
    expect(listener2).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledWith(1, 'a');
  });

  it('TC.4.1: should maintain execution order when a listener emits another event', () => {
    const bus = createEventBus<TestEvents>();
    const callOrder: string[] = [];
    const listener1 = () => {
      callOrder.push('listener1');
      bus.emit('other-event');
    };
    const listener2 = () => {
      callOrder.push('listener2');
    };
    const otherListener = () => {
      callOrder.push('otherListener');
    };

    bus.on('test-event', listener1 as any);
    bus.on('test-event', listener2 as any);
    bus.on('other-event', otherListener);
    
    bus.emit('test-event', 1, 'a');
    
    expect(callOrder).toEqual(['listener1', 'listener2', 'otherListener']);
  });

  it('TC.4.2: should handle unregistering from within a listener', () => {
    const bus = createEventBus<TestEvents>();
    const listener1 = vi.fn(() => {
      bus.off('test-event', listener1);
    });
    const listener2 = vi.fn();

    bus.on('test-event', listener1);
    bus.on('test-event', listener2);

    bus.emit('test-event', 1, 'a');
    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledTimes(1);

    bus.emit('test-event', 2, 'b');
    expect(listener1).toHaveBeenCalledTimes(1); // Not called again
    expect(listener2).toHaveBeenCalledTimes(2); // Called again
  });

  it('TC.4.3: should ignore events with empty and invalid names', () => {
    const bus = createEventBus<TestEvents>();
    const listener = vi.fn();

    bus.on('test-event', listener);

    expect(() => bus.emit('' as any)).not.toThrow(); //empty string
    expect(() => bus.emit(null as any)).not.toThrow(); //null
    expect(() => bus.emit(1 as any)).not.toThrow(); //number
    expect(() => bus.emit({} as any)).not.toThrow(); //object

    bus.emit('test-event', 'valid'); //test valid event still fires

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('valid');
  });

  // TC.4.4: Type safety is checked at compile-time by TypeScript.
  // The following lines would cause a compile error if uncommented,
  // demonstrating the type safety of the EventBus.
  it('TC.4.4: provides compile-time type safety', () => {
    const bus = createEventBus<TestEvents>();
    
    // @ts-expect-error: Event 'invalid-event' does not exist on TestEvents
    bus.on('invalid-event', () => {});
    
    // @ts-expect-error: Payload for 'test-event' should be [number, string]
    bus.emit('test-event', 'wrong-type');
    
    // @ts-expect-error: Listener for 'test-event' expects [number, string]
    bus.on('test-event', (a: boolean) => {});

    expect(true).toBe(true); // Dummy assertion
  });
});
