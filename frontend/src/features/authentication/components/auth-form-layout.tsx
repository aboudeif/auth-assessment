import type { PropsWithChildren } from 'react';

import { AuthBrandPanel } from './auth-brand-panel';

export function AuthFormLayout({ children }: PropsWithChildren) {
  return (
    <main className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-12 pt-6 sm:px-6 lg:grid-cols-[1fr_1fr] lg:gap-12 lg:px-10 lg:py-10">
      <AuthBrandPanel />
      <section className="flex w-full justify-center">{children}</section>
    </main>
  );
}
