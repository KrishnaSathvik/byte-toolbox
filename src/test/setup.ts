import '@testing-library/jest-dom/vitest';
import { webcrypto } from 'node:crypto';

// jsdom has no crypto.subtle, and every browser the site supports does.
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
