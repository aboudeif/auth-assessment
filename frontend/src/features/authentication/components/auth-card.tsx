import type { PropsWithChildren, ReactNode } from 'react';

interface AuthCardProps extends PropsWithChildren {
  readonly title: string;
  readonly description: string;
  readonly footer: ReactNode;
}

/**
 * Card shell for the sign-in and sign-up forms.
 *
 * Props:
 * - `title` (required): the page heading, rendered as the card's `<h1>`.
 * - `description` (required): one short line under the heading explaining the form.
 * - `footer` (required): the bottom row, normally the link to the other auth page.
 * - `children` (required): the form itself, rendered between the heading and the footer.
 *
 * The card has no variants or callbacks of its own; validation, submission and
 * navigation live in the page that renders it.
 */
export function AuthCard({ title, description, footer, children }: AuthCardProps) {
  return (
    <section className="w-full max-w-md rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-[0_24px_80px_-48px_rgba(28,25,23,0.38)] sm:p-9">
      <div className="mb-8 grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-950">{title}</h1>
        <p className="text-sm leading-6 text-stone-600">{description}</p>
      </div>
      {children}
      <div className="mt-7 border-t border-stone-100 pt-6 text-center text-sm text-stone-600">
        {footer}
      </div>
    </section>
  );
}
