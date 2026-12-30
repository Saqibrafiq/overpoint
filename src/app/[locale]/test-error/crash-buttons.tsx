'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card, CardTitle } from '@/shared/ui/card';
import { SectionBoundary } from '@/shared/ui/feedback/section-boundary';

function CrashButton({ label }: { label: string }) {
  const [crashed, setCrashed] = useState(false);
  if (crashed) throw new Error(`Test error: ${label}`);

  return (
    <Button
      onClick={() => {
        setCrashed(true);
      }}
    >
      {label}
    </Button>
  );
}

export function CrashButtons() {
  return (
    <main className="flex flex-col items-center gap-4 p-8">
      <h1 className="text-h2">Test errors</h1>
      <CrashButton label="Crash page" />
      <Card>
        <CardTitle>Section</CardTitle>
        <SectionBoundary feature="test">
          <CrashButton label="Crash section" />
        </SectionBoundary>
      </Card>
    </main>
  );
}
