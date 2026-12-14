export async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("We couldn't reach UyMahal. Check that the server is running and try again.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('UyMahal returned an unreadable response. Please try again.');
  }

  if (!result || typeof result !== 'object') {
    throw new Error('UyMahal returned an unreadable response. Please try again.');
  }
  if (!response.ok || result.success === false) {
    throw new Error(result.message || "We couldn't complete that request. Please try again.");
  }
  return result;
}