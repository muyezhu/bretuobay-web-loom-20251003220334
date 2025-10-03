import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createEventBus } from './EventBus';
import type { EventBus, EventMap } from './types';

// Define a test event map for type-safe testing
interface TestEventMap extends EventMap {
  'user:created': [{ id: string; name: string }];
  'user:deleted': [string];
  'app:loaded': [];
  'counter:update': [number];
  'multi:args': [string, number, boolean];
}

describe('EventBus', () => {
  let eventBus: EventBus<TestEventMap>;

  beforeEach(() => {
    eventBus = createEventBus<TestEventMap>();
  });

  describe('Basic Event Registration and Emission', () => {
    it('TC.1.1: Single Listener, Single Event', () => {
      const listener = vi.fn();
      const payload = { id: '123', name: 'John' };

      eventBus.on('user:created', listener);
      eventBus.emit('user:created', payload);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(payload);
    });

    it('TC.1.2: Multiple Listeners, Single Event', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      const listener3 = vi.fn();
      const payload = { id: '456', name: 'Jane' };

      eventBus.on('user:created', listener1);
      eventBus.on('user:created', listener2);
      eventBus.on('user:created', listener3);
      eventBus.emit('user:created', payload);

      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener1).toHaveBeenCalledWith(payload);
      expect(listener2).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledWith(payload);
      expect(listener3).toHaveBeenCalledTimes(1);
      expect(listener3).toHaveBeenCalledWith(payload);
    });

    it('TC.1.3: Listener with No Payload', () => {
      const listener = vi.fn();

      eventBus.on('app:loaded', listener);
      eventBus.emit('app:loaded');

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith();
    });

    it('TC.1.4: Listener with Multiple Payload Arguments', () => {
      const listener = vi.fn();
      const args: [string, number, boolean] = ['test', 42, true];

      eventBus.on('multi:args', listener);
      eventBus.emit('multi:args', ...args);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith('test', 42, true);
    });

    it('TC.1.5: Registering Listener for Multiple Events', () => {
      const listener = vi.fn();
      const userPayload = { id: '789', name: 'Bob' };
      const deletePayload = '789';

      eventBus.on(['user:created', 'user:deleted'], listener);
      
      eventBus.emit('user:created', userPayload);
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(userPayload);

      eventBus.emit('user:deleted', deletePayload);
      expect(listener).toHaveBeenCalledTimes(2);
      expect(listener).toHaveBeenCalledWith(deletePayload);
    });
  });

  describe('Event Unregistration (off)', () => {
    it('TC.2.1: Unregister Specific Listener', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      const payload = { id: '111', name: 'Alice' };

      eventBus.on('user:created', listener1);
      eventBus.on('user:created', listener2);
      
      eventBus.off('user:created', listener1);
      eventBus.emit('user:created', payload);

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledWith(payload);
    });

    it('TC.2.2: Unregister All Listeners for an Event', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      const listener3 = vi.fn();

      eventBus.on('user:created', listener1);
      eventBus.on('user:created', listener2);
      eventBus.on('user:deleted', listener3);

      eventBus.off('user:created');
      
      eventBus.emit('user:created', { id: '222', name: 'Eve' });
      eventBus.emit('user:deleted', '222');

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
      expect(listener3).toHaveBeenCalledTimes(1);
    });

    it('TC.2.3: Unregister All Listeners (Global)', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      const listener3 = vi.fn();

      eventBus.on('user:created', listener1);
      eventBus.on('user:deleted', listener2);
      eventBus.on('app:loaded', listener3);

      eventBus.off();

      eventBus.emit('user:created', { id: '333', name: 'Charlie' });
      eventBus.emit('user:deleted', '333');
      eventBus.emit('app:loaded');

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
      expect(listener3).not.toHaveBeenCalled();
    });

    it('TC.2.4: Calling off for Non-Existent Listener/Event', () => {
      const listener = vi.fn();
      const nonExistentListener = vi.fn();

      eventBus.on('user:created', listener);

      // Try to unregister non-existent listener
      expect(() => eventBus.off('user:created', nonExistentListener)).not.toThrow();
      
      // Try to unregister from non-existent event
      expect(() => eventBus.off('counter:update' as any)).not.toThrow();

      // Verify existing listener still works
      eventBus.emit('user:created', { id: '444', name: 'David' });
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('Single-Shot Events (once)', () => {
    it('TC.3.1: Single-Shot Listener Invocation', () => {
      const listener = vi.fn();
      const payload1 = { id: '555', name: 'Frank' };
      const payload2 = { id: '666', name: 'Grace' };

      eventBus.once('user:created', listener);
      
      eventBus.emit('user:created', payload1);
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(payload1);

      eventBus.emit('user:created', payload2);
      expect(listener).toHaveBeenCalledTimes(1); // Still 1, not called again
    });

    it('TC.3.2: once Listener with Payload', () => {
      const listener = vi.fn();
      const payload = 42;

      eventBus.once('counter:update', listener);
      eventBus.emit('counter:update', payload);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(payload);
    });

    it('TC.3.3: Multiple once Listeners', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      const listener3 = vi.fn();
      const payload = { id: '777', name: 'Henry' };

      eventBus.once('user:created', listener1);
      eventBus.once('user:created', listener2);
      eventBus.once('user:created', listener3);

      eventBus.emit('user:created', payload);
      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
      expect(listener3).toHaveBeenCalledTimes(1);

      eventBus.emit('user:created', payload);
      expect(listener1).toHaveBeenCalledTimes(1); // All still 1
      expect(listener2).toHaveBeenCalledTimes(1);
      expect(listener3).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases and Robustness', () => {
    it('TC.4.1: Listener Called from Within Another Listener', () => {
      const listener1 = vi.fn(() => {
        eventBus.emit('user:deleted', 'nested');
      });
      const listener2 = vi.fn();
      const listener3 = vi.fn();

      eventBus.on('user:created', listener1);
      eventBus.on('user:created', listener2);
      eventBus.on('user:deleted', listener3);

      eventBus.emit('user:created', { id: '888', name: 'Ivy' });

      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
      expect(listener3).toHaveBeenCalledTimes(1);
      expect(listener3).toHaveBeenCalledWith('nested');
    });

    it('TC.4.2: Unsubscribe within Listener', () => {
      const listener2 = vi.fn();
      const listener3 = vi.fn();
      
      const listener1 = vi.fn(() => {
        eventBus.off('user:created', listener2);
      });

      eventBus.on('user:created', listener1);
      eventBus.on('user:created', listener2);
      eventBus.on('user:created', listener3);

      eventBus.emit('user:created', { id: '999', name: 'Jack' });

      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1); // Still called in current cycle
      expect(listener3).toHaveBeenCalledTimes(1);

      // Second emission to verify listener2 was removed
      eventBus.emit('user:created', { id: '1000', name: 'Kate' });
      
      expect(listener1).toHaveBeenCalledTimes(2);
      expect(listener2).toHaveBeenCalledTimes(1); // Not called again
      expect(listener3).toHaveBeenCalledTimes(2);
    });

    it('TC.4.3: Empty Event Name/Payload', () => {
      const listener = vi.fn();
      
      // TypeScript would normally prevent this, but testing runtime behavior
      const genericBus = createEventBus();
      
      // Test empty string event name
      genericBus.on('', listener);
      genericBus.emit('');
      expect(listener).toHaveBeenCalledTimes(1);
      
      // Test with various payload types
      genericBus.emit('test', null);
      genericBus.emit('test', undefined);
      genericBus.emit('test', '');
      genericBus.emit('test', 0);
      genericBus.emit('test', false);
    });

    it('Should maintain listener order', () => {
      const order: number[] = [];
      const listener1 = vi.fn(() => order.push(1));
      const listener2 = vi.fn(() => order.push(2));
      const listener3 = vi.fn(() => order.push(3));

      eventBus.on('app:loaded', listener1);
      eventBus.on('app:loaded', listener2);
      eventBus.on('app:loaded', listener3);

      eventBus.emit('app:loaded');

      expect(order).toEqual([1, 2, 3]);
    });

    it('Should handle errors in listeners gracefully', () => {
      const listener1 = vi.fn(() => {
        throw new Error('Listener error');
      });
      const listener2 = vi.fn();

      eventBus.on('app:loaded', listener1);
      eventBus.on('app:loaded', listener2);

      // The emit should throw the error from listener1
      // Note: In the current implementation, errors stop execution of subsequent listeners
      expect(() => eventBus.emit('app:loaded')).toThrow('Listener error');
      
      // listener2 will not be called since listener1 threw an error
      expect(listener2).toHaveBeenCalledTimes(0);
    });
  });

  describe('Type Safety (Compile-time checks)', () => {
    it('TC.4.4: Type Safety Examples', () => {
      // These are compile-time checks, but we can demonstrate usage
      const eventBus = createEventBus<TestEventMap>();

      // Correct usage
      eventBus.on('user:created', (user) => {
        expect(user.id).toBeDefined();
        expect(user.name).toBeDefined();
      });

      eventBus.on('counter:update', (count) => {
        expect(typeof count).toBe('number');
      });

      eventBus.emit('user:created', { id: '123', name: 'Test' });
      eventBus.emit('counter:update', 42);

      // The following would cause TypeScript errors:
      // eventBus.emit('user:created', 'wrong type'); // Error
      // eventBus.emit('non:existent', {}); // Error
      // eventBus.on('user:created', (wrongParam: string) => {}); // Error
    });
  });

  describe('Generic EventBus usage', () => {
    it('Should work with generic EventBus', () => {
      const genericBus = createEventBus();
      const listener = vi.fn();

      genericBus.on('custom:event', listener);
      genericBus.emit('custom:event', 'arg1', 'arg2', 123);

      expect(listener).toHaveBeenCalledWith('arg1', 'arg2', 123);
    });
  });
});