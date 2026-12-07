import type { PropsWithChildren } from 'react';

import { AuthBrandPanel } from './auth-brand-panel';

/**
 * Two-column layout for the sign-in and sign-up pages.
 *
 * Takes no props besides `children` (required): the `AuthCard` for the page,
 * rendered centered in the right-hand column. The left-hand column is the
 * `AuthBrandPanel`, which is decorative and hidden below the `lg` breakpoint,
 * so on small screens the form is the only content. This component has no
 * variants, states or callbacks; the page inside `children` owns the form.
 */
export function AuthFormLayout({ children }: PropsWithChildren) {
  return (
    <main className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-12 pt-6 sm:px-6 lg:grid-cols-[1fr_1fr] lg:gap-12 lg:px-10 lg:py-10">
      <AuthBrandPanel />
      <section className="flex w-full justify-center">{children}</section>
    </main>
  );
}
