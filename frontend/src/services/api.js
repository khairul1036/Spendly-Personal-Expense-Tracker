import { useQuery } from '@tanstack/react-query';

export async function api(path, { method = 'GET', body, signal } = {}) {
  const writes = method !== 'GET';
  let response;
  try {
    response = await fetch('/api' + path, {
      method, signal, credentials: 'same-origin',
      headers: {
        ...(writes && { 'X-Spendly-Request': '1' }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Unable to reach Spendly. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  const content = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(content?.message || 'Something went wrong. Please try again.'), {
    status: response.status, fields: content?.fields,
  });
  return content;
}

export function url(path, params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  return query.size ? path + '?' + query : path;
}

export function useApi(key, path, options) {
  return useQuery({ queryKey: key, queryFn: ({ signal }) => api(path, { signal }), ...options });
}
