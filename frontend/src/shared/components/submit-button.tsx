import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';

interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly pending: boolean;
  readonly pendingLabel: string;
}

export function SubmitButton({
  children,
  pending,
  pendingLabel,
  disabled,
  ...buttonProps
}: PropsWithChildren<SubmitButtonProps>) {
  return (
    <button
      {...buttonProps}
      className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
      aria-busy={pending}
      disabled={disabled || pending}
      type="submit"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
