import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { clearAll } from '@/lib/loadCache';

// Suppress console.warn and console.error globally — these fire from expected
// code paths (e.g. unconfigured env vars, deliberately triggered DB errors)
// and would otherwise pollute test output with noise unrelated to test failures.
vi.spyOn(console, 'warn').mockImplementation(() => {});
vi.spyOn(console, 'error').mockImplementation(() => {});

// Note: Component cleanup is handled by each test file as needed
// Note: MSW server lifecycle is managed per-test-file to avoid runner conflicts

// The Load Cache lives in localStorage and a module-level in-flight map: reset
// both between tests so no cached rows or shared requests leak across them.
afterEach(() => clearAll());
