import { fileURLToPath } from 'node:url';
import { playwrightConfig } from 'qa-cockpit/playwright';
import config from './qa-cockpit.config.mjs';

// A failed cockpit.test.mjs leaves a private copy for debugging. Its
// recordings must never be discovered by a run of the example itself.
const local = fileURLToPath(new URL('./.qa-cockpit/', import.meta.url)).replaceAll('\\', '/');
export default playwrightConfig(config, { testIgnore: ['**/node_modules/**', local + '**'] });
