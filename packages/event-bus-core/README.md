# Event Bus Core

A lightweight, framework-agnostic event bus for coordinating communication between decoupled modules. The library is written in TypeScript with full type inference for event names and payloads, making it a great companion for any client- or server-state management strategy.

## Features

- 🔌 **Framework agnostic** – works with React, Vue, Angular, Svelte, or vanilla JavaScript.
- 🧠 **Type-safe API** – TypeScript enforces the contract between emitters and listeners.
- 🔄 **Rich listener controls** – register, unregister, and register once with a clean, minimal API.
- ⚡️ **Synchronous execution** – listeners run in the order they were registered.

## Installation

```bash
npm install @web-loom/event-bus-core
```

## Usage

```ts
import { createEventBus } from '@web-loom/event-bus-core';

type Events = {
  'user:created': [{ id: string; name: string }];
  'app:loaded': undefined;
};

const bus = createEventBus<Events>();

bus.on('user:created', (user) => {
  console.log(user.id);
});

bus.emit('user:created', { id: '123', name: 'Ada Lovelace' });
```

## API

- `on(event, listener)` – subscribe to one or many events.
- `once(event, listener)` – subscribe to an event only once.
- `off()` – remove listeners globally, per event, or by listener reference.
- `emit(event, ...args)` – synchronously notify listeners with payload arguments.

## Development

```bash
# Install dependencies
npm install

# Run tests
npm run test --workspace packages/event-bus-core
```

## License

MIT
