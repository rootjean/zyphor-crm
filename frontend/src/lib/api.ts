const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('crm_token');
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('crm_token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  return res.json();
}

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    request<{ accessToken: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (data: any) =>
    request<{ accessToken: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  me: () => request<any>('/auth/me'),
  listUsers: () => request<any[]>('/auth/users'),
  updateUser: (id: string, data: any) =>
    request<any>(`/auth/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
};

// Leads
export const leadsApi = {
  getAll: (params?: Record<string, any>) => {
    const qs = params ? '?' + new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
    ).toString() : '';
    return request<{ data: any[]; total: number; page: number; pages: number }>(`/leads${qs}`);
  },
  getOne: (id: string) => request<any>(`/leads/${id}`),
  create: (data: any) => request<any>('/leads', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: any) =>
    request<any>(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/leads/${id}`, { method: 'DELETE' }),
  stats: () => request<any>('/leads/stats'),
};

// Chats
export const chatsApi = {
  getMessages: (leadId: string) => request<any[]>(`/chats/${leadId}/messages`),
  getAiContext: (leadId: string) => request<any[]>(`/chats/${leadId}/ai-context`),
};

// WhatsApp
export const whatsappApi = {
  getSessions: () => request<any[]>('/whatsapp/sessions'),
  createSession: (label?: string) =>
    request<any>('/whatsapp/sessions', { method: 'POST', body: JSON.stringify({ label }) }),
  deleteSession: (sessionId: string, unlink = false) =>
    request<void>(`/whatsapp/sessions/${sessionId}?unlink=${unlink}`, { method: 'DELETE' }),
  send: (sessionId: string, to: string, text: string, leadId: string) =>
    request<any>(`/whatsapp/sessions/${sessionId}/send`, {
      method: 'POST',
      body: JSON.stringify({ to, text, leadId }),
    }),
};

// Admin
export const adminApi = {
  dashboard: () => request<any>('/admin/dashboard'),
};

export default request;
