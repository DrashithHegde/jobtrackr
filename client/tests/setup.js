import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect, vi } from 'vitest';

// The '@testing-library/jest-dom/vitest' entry imports 'vitest' itself, but npm workspaces hoist
// jest-dom to the root node_modules while vitest lives in client/node_modules, so that import
// can't be resolved. The plain matchers entry has no such import.
expect.extend(matchers);

// Testing Library only auto-cleans up when test globals are enabled; they aren't here.
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
