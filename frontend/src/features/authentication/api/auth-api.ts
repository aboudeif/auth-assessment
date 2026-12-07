import { z } from 'zod';

import { ApiClientError, apiRequest } from '../../../shared/api/api-client';

const userSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string().datetime(),
});

const authResponseSchema = z.object({ user: userSchema });

export type AuthenticatedUser = z.infer<typeof userSchema>;

export interface SignUpPayload {
  readonly email: string;
  readonly name: string;
  readonly password: string;
}

export interface SignInPayload {
  readonly email: string;
  readonly password: string;
  readonly rememberMe: boolean;
}

export const authApi = Object.freeze({
  async signUp(payload: SignUpPayload): Promise<AuthenticatedUser> {
    const response = await apiRequest<unknown>('/auth/signup', {
      method: 'POST',
      body: payload,
    });
    return parseAuthResponse(response);
  },

  async signIn(payload: SignInPayload): Promise<AuthenticatedUser> {
    const response = await apiRequest<unknown>('/auth/signin', {
      method: 'POST',
      body: payload,
    });
    return parseAuthResponse(response);
  },

  async me(signal?: AbortSignal): Promise<AuthenticatedUser> {
    const response = await apiRequest<unknown>('/auth/me', { signal });
    return parseAuthResponse(response);
  },

  async signOut(): Promise<void> {
    await apiRequest<undefined>('/auth/signout', { method: 'POST' });
  },
});

function parseAuthResponse(payload: unknown): AuthenticatedUser {
  const result = authResponseSchema.safeParse(payload);
  if (!result.success) throw new ApiClientError('INVALID_RESPONSE');
  return result.data.user;
}
