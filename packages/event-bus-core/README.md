# @web-loom/event-bus-core

A lightweight, framework-agnostic Event Bus library for decoupled component communication through publish-subscribe pattern.

## Features

- ­ƒÜÇ **Lightweight**: Minimal bundle size with zero dependencies
- ­ƒöÆ **Type-safe**: Full TypeScript support with strong typing for event names and payloads
- ­ƒÄ» **Framework-agnostic**: Works with React, Vue, Angular, Svelte, or vanilla JavaScript
- ­ƒº® **Simple API**: Intuitive methods - `on`, `off`, `once`, and `emit`
- ÔÜí **High performance**: Efficient event registration and emission

## Installation

```bash
npm install @web-loom/event-bus-core
# or
yarn add @web-loom/event-bus-core
# or
pnpm add @web-loom/event-bus-core
```

## Usage

### Basic Example

```typescript
import { createEventBus } from '@web-loom/event-bus-core';

// Create an event bus instance
const eventBus = createEventBus();

// Register a listener
eventBus.on('user:login', (username) => {
  console.log(`User ${username} logged in`);
});

// Emit an event
eventBus.emit('user:login', 'john.doe');
```

### Type-Safe Events

```typescript
import { createEventBus, EventMap } from '@web-loom/event-bus-core';

// Define your event map
interface AppEventMap extends EventMap {
  'user:created': [{ id: string; name: string; email: string }];
  'user:deleted': [string]; // userId
  'app:loaded': []; // no payload
  'counter:update': [number];
}

// Create a typed event bus
const eventBus = createEventBus<AppEventMap>();

// TypeScript will enforce correct payloads
eventBus.on('user:created', (user) => {
  // user is typed as { id: string; name: string; email: string }
  console.log(`New user: ${user.name}`);
});

eventBus.emit('user:created', { 
  id: '123', 
  name: 'John Doe', 
  email: 'john@example.com' 
});
```

### API Reference

#### `createEventBus<T>()`

Creates a new EventBus instance.

```typescript
const eventBus = createEventBus();
```

#### `on(event, listener)`

Registers a listener for one or more events.

```typescript
// Single event
eventBus.on('event:name', (payload) => {
  // Handle event
});

// Multiple events
eventBus.on(['event:one', 'event:two'], (payload) => {
  // Handle either event
});
```

#### `once(event, listener)`

Registers a listener that will be called at most once.

```typescript
eventBus.once('event:name', (payload) => {
  // Called only on first emission
});
```

#### `off(event?, listener?)`

Unregisters listeners.

```typescript
// Remove specific listener
eventBus.off('event:name', specificListener);

// Remove all listeners for an event
eventBus.off('event:name');

// Remove all listeners for all events
eventBus.off();
```

#### `emit(event, ...args)`

Emits an event with optional payload.

```typescript
// With payload
eventBus.emit('user:created', { id: '123', name: 'John' });

// Without payload
eventBus.emit('app:loaded');

// Multiple arguments
eventBus.emit('data:update', 'arg1', 42, true);
```

## Examples

### React Integration

```typescript
import { useEffect } from 'react';
import { createEventBus } from '@web-loom/event-bus-core';

const globalEventBus = createEventBus();

function UserNotifications() {
  useEffect(() => {
    const handleUserLogin = (username: string) => {
      console.log(`${username} logged in`);
    };

    globalEventBus.on('user:login', handleUserLogin);
    
    return () => {
      globalEventBus.off('user:login', handleUserLogin);
    };
  }, []);

  return <div>Notifications</div>;
}
```

### Vue Integration

```typescript
import { onMounted, onUnmounted } from 'vue';
import { createEventBus } from '@web-loom/event-bus-core';

const eventBus = createEventBus();

export default {
  setup() {
    const handleUpdate = (data: any) => {
      console.log('Data updated:', data);
    };

    onMounted(() => {
      eventBus.on('data:update', handleUpdate);
    });

    onUnmounted(() => {
      eventBus.off('data:update', handleUpdate);
    });

    return {};
  }
};
```

## License

MIT ┬® Festus Yeboah