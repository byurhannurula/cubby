'use client';

import { Page } from '@/components/app/page';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Page>
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="text-xl title-type">This page could not load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your data is safe on the server. Check that it is running, then try
          again.
        </p>
        <Button className="mt-5" onClick={reset}>
          Try again
        </Button>
      </div>
    </Page>
  );
}
