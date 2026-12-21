import { lazy } from 'react';

/**
 * Wraps React.lazy for named or default page exports and retries once
 * if a transient network glitch interrupts dynamic chunk loading.
 */
export function lazyRoute(importer, exportName = 'default') {
  return lazy(async () => {
    try {
      const mod = await importer();
      return { default: mod[exportName] ?? mod.default };
    } catch {
      const mod = await importer();
      return { default: mod[exportName] ?? mod.default };
    }
  });
}
