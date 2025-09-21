import { useAuth } from '../context/AuthContext';

export function useAuthenticatedRequest() {
  const { getAuthHeaders, user } = useAuth();

  const makeRequest = async (url: string, options: RequestInit = {}) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    const headers = {
      ...getAuthHeaders(),
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Authentication required');
      }
      throw new Error(`Request failed: ${response.statusText}`);
    }

    return response;
  };

  return { makeRequest, isAuthenticated: !!user };
}