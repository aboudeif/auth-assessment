import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { i18n, i18nReady } from '../shared/i18n';
import { App } from './App';
import { AppProviders } from './providers/AppProviders';
import { appQueryClient } from './providers/query-client';

const fetchMock = vi.fn<typeof fetch>();
const signedInUser = {
  user: {
    id: 'user-1',
    email: 'amira@example.com',
    name: 'Amira Hassan',
    createdAt: '2026-12-04T12:00:00.000Z',
  },
};

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function unauthenticatedResponse(): Response {
  return jsonResponse(
    {
      statusCode: 401,
      code: 'UNAUTHENTICATED',
      message: 'Authentication is required.',
    },
    401,
  );
}

function renderApp(): void {
  render(
    <AppProviders>
      <App />
    </AppProviders>,
  );
}

beforeEach(async () => {
  appQueryClient.clear();
  window.history.replaceState({}, '', '/');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  await i18nReady;
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
  appQueryClient.clear();
  vi.unstubAllGlobals();
});

describe('authentication application flows', () => {
  it('restores an anonymous session and redirects the visitor to sign in', async () => {
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/me',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('registers a user, verifies the new cookie through /me, and opens the protected page', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signup');
    fetchMock
      .mockResolvedValueOnce(unauthenticatedResponse())
      .mockResolvedValueOnce(jsonResponse(signedInUser, 201))
      .mockResolvedValueOnce(jsonResponse(signedInUser, 200));

    renderApp();
    await screen.findByRole('heading', { name: 'Create your account' });
    await user.type(screen.getByLabelText('Email address'), 'Amira@Example.com');
    await user.type(screen.getByLabelText('Full name'), ' Amira Hassan ');
    await user.type(screen.getByLabelText('Password'), 'abcdef1!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeTruthy();
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
      email: 'amira@example.com',
      name: 'Amira Hassan',
      password: 'abcdef1!',
    });
    expect(fetchMock.mock.calls[2]?.[0]).toBe('/api/v1/auth/me');
  });

  it('maps a duplicate-email API code to the email field without rendering backend prose', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signup');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse()).mockResolvedValueOnce(
      jsonResponse(
        {
          statusCode: 409,
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'Backend duplicate account message',
        },
        409,
      ),
    );

    renderApp();
    await screen.findByRole('heading', { name: 'Create your account' });
    await user.type(screen.getByLabelText('Email address'), 'amira@example.com');
    await user.type(screen.getByLabelText('Full name'), 'Amira Hassan');
    await user.type(screen.getByLabelText('Password'), 'abcdef1!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An account with this email address already exists.'),
    ).toBeTruthy();
    expect(screen.queryByText('Backend duplicate account message')).toBeNull();
  });

  it('maps backend password detail codes to localized field errors', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signup');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse()).mockResolvedValueOnce(
      jsonResponse(
        {
          statusCode: 400,
          code: 'VALIDATION_FAILED',
          message: 'The request is invalid.',
          details: { password: ['PASSWORD_MISSING_NUMBER'] },
        },
        400,
      ),
    );

    renderApp();
    await screen.findByRole('heading', { name: 'Create your account' });
    await user.type(screen.getByLabelText('Email address'), 'amira@example.com');
    await user.type(screen.getByLabelText('Full name'), 'Amira Hassan');
    await user.type(screen.getByLabelText('Password'), 'abcdef1!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Add at least one number to your password.')).toBeTruthy();
    expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe('true');
  });

  it('sends Remember me during sign-in and verifies the server session before navigation', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signin');
    fetchMock
      .mockResolvedValueOnce(unauthenticatedResponse())
      .mockResolvedValueOnce(jsonResponse(signedInUser, 200))
      .mockResolvedValueOnce(jsonResponse(signedInUser, 200));

    renderApp();
    await screen.findByRole('heading', { name: 'Sign in' });
    await user.type(screen.getByLabelText('Email address'), 'Amira@Example.com');
    await user.type(screen.getByLabelText('Password'), 'legacy-password');
    await user.click(screen.getByRole('checkbox', { name: 'Remember me' }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeTruthy();
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
      email: 'amira@example.com',
      password: 'legacy-password',
      rememberMe: true,
    });
  });

  it('maps invalid credentials by stable code and does not display the API message', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signin');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse()).mockResolvedValueOnce(
      jsonResponse(
        {
          statusCode: 401,
          code: 'INVALID_CREDENTIALS',
          message: 'Backend message that must not be used as UI text',
        },
        401,
      ),
    );

    renderApp();
    await screen.findByRole('heading', { name: 'Sign in' });
    await user.type(screen.getByLabelText('Email address'), 'wrong@example.com');
    await user.type(screen.getByLabelText('Password'), 'incorrect');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The email address or password is incorrect.',
    );
    expect(screen.queryByText('Backend message that must not be used as UI text')).toBeNull();
  });

  it('clears the authenticated query only after the server confirms sign-out', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/welcome');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(signedInUser, 200))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      // Sign-out clears the cached session (removeQueries), which refetches
      // /me; that refetch reports the session as unauthenticated.
      .mockResolvedValueOnce(unauthenticatedResponse());

    renderApp();
    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/v1/auth/signout');
  });

  it('keeps the authenticated page visible when the server does not confirm sign-out', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/welcome');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(signedInUser, 200))
      .mockResolvedValueOnce(
        jsonResponse({ statusCode: 500, code: 'INTERNAL_ERROR', message: 'Internal error' }, 500),
      );

    renderApp();
    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Welcome to the application.' })).toBeTruthy();
  });

  it('blocks access to the protected page when /me reports an unauthenticated session', async () => {
    window.history.replaceState({}, '', '/welcome');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).toBeNull();
  });

  it('prevents an authenticated user from revisiting guest-only forms', async () => {
    window.history.replaceState({}, '', '/signup');
    fetchMock.mockResolvedValueOnce(jsonResponse(signedInUser, 200));
    renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeTruthy();
  });

  it('uses English as the only active locale and sets document metadata', async () => {
    window.history.replaceState({}, '', '/signin');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
    expect(i18n.resolvedLanguage).toBe('en');
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en');
      expect(document.documentElement.dir).toBe('ltr');
    });
    expect(i18n.options.supportedLngs).toContain('en');
    expect(i18n.options.supportedLngs).not.toContain('ar');
  });

  it('associates field validation messages with their inputs', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signup');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());
    renderApp();
    await screen.findByRole('heading', { name: 'Create your account' });

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    const nameInput = screen.getByLabelText('Full name');
    const passwordInput = screen.getByLabelText('Password');
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');
    expect(nameInput.getAttribute('aria-describedby')).toBe('signup-name-error');
    expect(passwordInput.getAttribute('aria-describedby')).toContain('signup-password-hint');
    expect(passwordInput.getAttribute('aria-describedby')).toContain('signup-password-error');
    expect(await screen.findByText('Your name must contain at least 3 characters.')).toBeTruthy();
    expect(
      await screen.findByText('Your password must contain at least 8 characters.'),
    ).toBeTruthy();
  });

  it('shows all local password policy violations and does not submit invalid input', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signup');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());

    renderApp();
    await screen.findByRole('heading', { name: 'Create your account' });
    await user.type(screen.getByLabelText('Email address'), 'amira@example.com');
    await user.type(screen.getByLabelText('Full name'), 'Amira Hassan');
    await user.type(screen.getByLabelText('Password'), 'abcdefgh');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Add at least one number to your password.')).toBeTruthy();
    expect(screen.getByText('Add at least one special character to your password.')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('disables the sign-in button while pending and submits only once', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signin');
    let resolveSignIn: ((response: Response) => void) | undefined;
    const signInResponse = new Promise<Response>((resolve) => {
      resolveSignIn = resolve;
    });
    fetchMock
      .mockResolvedValueOnce(unauthenticatedResponse())
      .mockImplementationOnce(() => signInResponse)
      .mockResolvedValueOnce(jsonResponse(signedInUser, 200));

    renderApp();
    await screen.findByRole('heading', { name: 'Sign in' });
    await user.type(screen.getByLabelText('Email address'), 'amira@example.com');
    await user.type(screen.getByLabelText('Password'), 'abcdef1!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const pendingButton = screen.getByRole('button', { name: 'Signing in…' });
    expect(pendingButton.getAttribute('disabled')).not.toBeNull();
    expect(pendingButton.getAttribute('aria-busy')).toBe('true');

    // A second click while pending must not start a second request.
    await user.click(pendingButton);
    resolveSignIn?.(jsonResponse(signedInUser, 200));

    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeTruthy();
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/v1/auth/signin')).toHaveLength(1);
  });

  it('validates the sign-in form on the client and never submits invalid input', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/signin');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());
    renderApp();
    await screen.findByRole('heading', { name: 'Sign in' });

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows a session-check loading state while /me is pending', async () => {
    window.history.replaceState({}, '', '/welcome');
    fetchMock.mockImplementationOnce(() => new Promise<Response>(() => {}));
    renderApp();

    expect(screen.getByRole('status').textContent).toContain('Checking your session…');
    expect(screen.queryByRole('heading', { name: 'Welcome to the application.' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Sign in' })).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/me',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('falls back to English translations for an unregistered language', async () => {
    window.history.replaceState({}, '', '/signin');
    fetchMock.mockResolvedValueOnce(unauthenticatedResponse());
    renderApp();
    await screen.findByRole('heading', { name: 'Sign in' });

    await i18n.changeLanguage('fr');
    expect(i18n.resolvedLanguage).toBe('en');
    expect(i18n.t('auth.signin.title')).toBe('Sign in');
    expect(i18n.t('auth.signin.title', { lng: 'fr' })).toBe('Sign in');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy();
  });
});
