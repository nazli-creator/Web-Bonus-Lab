// Error that carries the server's error.message (and status / details).
export class ApiError extends Error {
  constructor(message, status = 0, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// Single wrapper around fetch. Only relative URLs (/api/...) are used.
export async function request(path, { body, headers, ...options } = {}) {
  const init = { ...options, headers: { ...headers } };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError('Cannot reach the server');
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // not JSON; handled below
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message ?? `Request failed (${response.status})`,
      response.status,
      data?.error?.details ?? []
    );
  }
  return data;
}
