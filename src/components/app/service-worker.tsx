'use client';

import { useEffect } from 'react';

/** A worker left from a production run would serve old code in development. */
async function removeWorkers() {
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((w) => w.unregister()));
  const names = await caches.keys();
  await Promise.all(
    names.filter((n) => n.startsWith('cubby-')).map((n) => caches.delete(n)),
  );
}

export function ServiceWorker() {
  useEffect(() => {
    // Browsers offer this only over HTTPS or on localhost.
    if (!('serviceWorker' in navigator)) return;
    const done =
      process.env.NODE_ENV === 'production'
        ? navigator.serviceWorker.register('/sw.js')
        : removeWorkers();
    done.catch(console.warn);
  }, []);
  return null;
}
