import { defineConfig } from 'vitest/config';

// Plain .js files are the web versions of anything platform-specific; .native.js ones need a device.
export default defineConfig({ test: { include: ['tests/**/*.test.js'] } });
