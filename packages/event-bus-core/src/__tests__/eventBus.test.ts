import { describe, expect, it, vi, expectTypeOf } from 'vitest';

import { createEventBus } from '../eventBus';

interface UserPayload {
  id: string;
  name: string;
}

type SampleEvents = {
  'user:created': [UserPayload];
  'app:loaded': undefined;
  'numbers:generated': [number, number, number];
  'message:received': [string, boolean];
  'shared:ping': [];
  'chained:event': [string];
};

describe('createEventBus', () => {
  it('calls a single listener with the provided payload', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.on('user:created', listener);
    const payload: UserPayload = { id: '1', name: 'Alice' };
    bus.emit('user:created', payload);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(payload);
  });

  it('supports multiple listeners for the same event', () => {
    const bus = createEventBus<SampleEvents>();
    const first = vi.fn();
    const second = vi.fn();

    bus.on('message:received', first);
    bus.on('message:received', second);

    bus.emit('message:received', 'hello', true);

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('handles events without payloads', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.on('app:loaded', listener);
    bus.emit('app:loaded');

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith();
  });

  it('passes multiple payload arguments in order', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.on('numbers:generated', listener);
    bus.emit('numbers:generated', 1, 2, 3);

    expect(listener).toHaveBeenCalledWith(1, 2, 3);
  });

  it('allows registering a listener for multiple events', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.on(['app:loaded', 'shared:ping'], listener);

    bus.emit('app:loaded');
    bus.emit('shared:ping');

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('unregisters a specific listener for an event', () => {
    const bus = createEventBus<SampleEvents>();
    const retained = vi.fn();
    const removed = vi.fn();

    bus.on('message:received', retained);
    bus.on('message:received', removed);

    bus.off('message:received', removed);
    bus.emit('message:received', 'hello', true);

    expect(retained).toHaveBeenCalledTimes(1);
    expect(removed).not.toHaveBeenCalled();
  });

  it('unregisters all listeners for a specific event', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.on('message:received', listener);
    bus.off('message:received');
    bus.emit('message:received', 'hello', false);

    expect(listener).not.toHaveBeenCalled();
  });

  it('unregisters all listeners across events', () => {
    const bus = createEventBus<SampleEvents>();
    const first = vi.fn();
    const second = vi.fn();

    bus.on('message:received', first);
    bus.on('shared:ping', second);

    bus.off();

    bus.emit('message:received', 'payload', false);
    bus.emit('shared:ping');

    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });

  it('removes a listener from all events when called with the listener only', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.on('message:received', listener);
    bus.on('shared:ping', listener);

    bus.off(listener);

    bus.emit('message:received', 'payload', false);
    bus.emit('shared:ping');

    expect(listener).not.toHaveBeenCalled();
  });

  it('ignores removal of listeners that were never registered', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    expect(() => bus.off('message:received', listener)).not.toThrow();
    expect(() => bus.off(listener)).not.toThrow();
  });

  it('invokes once listeners a single time', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.once('shared:ping', listener);

    bus.emit('shared:ping');
    bus.emit('shared:ping');

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('supports once listeners with payloads', () => {
    const bus = createEventBus<SampleEvents>();
    const listener = vi.fn();

    bus.once('message:received', listener);
    bus.emit('message:received', 'Hello', true);
    bus.emit('message:received', 'Hello again', false);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith('Hello', true);
  });

  it('handles multiple once listeners for the same event', () => {
    const bus = createEventBus<SampleEvents>();
    const first = vi.fn();
    const second = vi.fn();

    bus.once('shared:ping', first);
    bus.once('shared:ping', second);

    bus.emit('shared:ping');
    bus.emit('shared:ping');

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('preserves listener order during nested emissions', () => {
    const bus = createEventBus<SampleEvents>();
    const events: string[] = [];

    bus.on('shared:ping', () => {
      events.push('first');
      bus.emit('chained:event', 'nested');
    });

    bus.on('shared:ping', () => {
      events.push('second');
    });

    bus.on('chained:event', (payload) => {
      events.push(`chained:${payload}`);
    });

    bus.emit('shared:ping');

    expect(events).toEqual(['first', 'second', 'chained:nested']);
  });

  it('allows listeners to unregister themselves during emission without affecting others', () => {
    const bus = createEventBus<SampleEvents>();
    const calls: string[] = [];

    const removable = vi.fn(() => {
      calls.push('removable');
      bus.off(removable);
    });

    const persistent = vi.fn(() => {
      calls.push('persistent');
    });

    bus.on('shared:ping', removable);
    bus.on('shared:ping', persistent);

    bus.emit('shared:ping');
    bus.emit('shared:ping');

    expect(removable).toHaveBeenCalledTimes(1);
    expect(persistent).toHaveBeenCalledTimes(2);
    expect(calls).toEqual(['removable', 'persistent', 'persistent']);
  });

  it('provides strong TypeScript inference for listeners and emitters', () => {
    const bus = createEventBus<SampleEvents>();

    bus.on('message:received', (message, flag) => {
      expectTypeOf(message).toBeString();
      expectTypeOf(flag).toBeBoolean();
    });

    // @ts-expect-error - wrong payload shape
    bus.emit('user:created', { id: '1' });
    // @ts-expect-error - unknown event name
    bus.on('unknown:event', () => {});
  });
});
