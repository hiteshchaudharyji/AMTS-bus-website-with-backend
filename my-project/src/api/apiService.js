const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
export const TOKEN_STORAGE_KEY = "amtsToken";

function getStoredToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function buildHeaders({ includeJson = false, token = undefined } = {}) {
  const headers = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  const activeToken = token !== undefined ? token : getStoredToken();
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }
  return headers;
}

async function parseErrorMessage(response, fallbackMessage) {
  try {
    const data = await response.json();
    if (data && typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  } catch {
    // ignore non-JSON error bodies
  }
  return fallbackMessage;
}

function createHttpError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export const apiService = {
  // Authentication API
  async login(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true, token: null }),
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Invalid email or password."),
        response.status
      );
    }
    return await response.json();
  },

  async register({ name, email, password, phone }) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true, token: null }),
      body: JSON.stringify({ name, email, password, phone }),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Registration failed."),
        response.status
      );
    }
    return await response.json();
  },

  async getCurrentUser(tokenOverride) {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: buildHeaders({ token: tokenOverride }),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Session expired. Please sign in again."),
        response.status
      );
    }
    return await response.json();
  },

  async logout(tokenOverride) {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: buildHeaders({ token: tokenOverride }),
      });
    } catch {
      // ignore network failure during local sign-out
    }
  },

  // Routes API (GET is public; mutations require ADMIN token)
  async getRoutes({ q, type, signal } = {}) {
    const params = new URLSearchParams();
    if (q && q.trim()) params.set("q", q.trim());
    if (type && type !== "all") params.set("type", type);
    const qs = params.toString();
    const response = await fetch(`${API_BASE_URL}/routes${qs ? `?${qs}` : ""}`, { signal });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Unable to load routes from server."),
        response.status
      );
    }
    return await response.json();
  },

  async createRoute(routeData) {
    const response = await fetch(`${API_BASE_URL}/routes`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true }),
      body: JSON.stringify(routeData),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to save route to database."),
        response.status
      );
    }
    return await response.json();
  },

  async deleteRoute(id) {
    const response = await fetch(`${API_BASE_URL}/routes/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: buildHeaders(),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to delete route."),
        response.status
      );
    }
  },

  async updateRoute(id, routeData) {
    const response = await fetch(`${API_BASE_URL}/routes/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: buildHeaders({ includeJson: true }),
      body: JSON.stringify(routeData),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to update route."),
        response.status
      );
    }
    return await response.json();
  },

  // Tickets API (requires Bearer token)
  async bookTicket(ticketData) {
    const response = await fetch(`${API_BASE_URL}/tickets`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true }),
      body: JSON.stringify(ticketData),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to book ticket."),
        response.status
      );
    }
    return await response.json();
  },

  async getTickets() {
    const response = await fetch(`${API_BASE_URL}/tickets`, {
      method: "GET",
      headers: buildHeaders(),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to fetch tickets."),
        response.status
      );
    }
    return await response.json();
  },

  // Newsletter API (public POST)
  async subscribeNewsletter(email) {
    const response = await fetch(`${API_BASE_URL}/newsletter`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true, token: null }),
      body: JSON.stringify({ email }),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Unable to subscribe right now."),
        response.status
      );
    }
    return await response.json();
  },

  // Passes API (all endpoints require Bearer token)
  async getPasses() {
    const response = await fetch(`${API_BASE_URL}/passes`, {
      method: "GET",
      headers: buildHeaders(),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to fetch passes."),
        response.status
      );
    }
    return await response.json();
  },

  async applyPass(passData) {
    const response = await fetch(`${API_BASE_URL}/passes/apply`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true }),
      body: JSON.stringify(passData),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to submit pass application."),
        response.status
      );
    }
    return await response.json();
  },

  async issuePass(passData) {
    const response = await fetch(`${API_BASE_URL}/passes`, {
      method: "POST",
      headers: buildHeaders({ includeJson: true }),
      body: JSON.stringify(passData),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to issue pass."),
        response.status
      );
    }
    return await response.json();
  },

  async approvePass(id) {
    const response = await fetch(`${API_BASE_URL}/passes/${encodeURIComponent(id)}/approve`, {
      method: "PUT",
      headers: buildHeaders(),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to approve pass."),
        response.status
      );
    }
    return await response.json();
  },

  async rejectPass(id, reason) {
    const response = await fetch(`${API_BASE_URL}/passes/${encodeURIComponent(id)}/reject`, {
      method: "PUT",
      headers: buildHeaders({ includeJson: true }),
      body: JSON.stringify({ reason }),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to reject pass."),
        response.status
      );
    }
    return await response.json();
  },

  async deletePass(id) {
    const response = await fetch(`${API_BASE_URL}/passes/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: buildHeaders(),
    });
    if (!response.ok) {
      throw createHttpError(
        await parseErrorMessage(response, "Failed to delete pass."),
        response.status
      );
    }
  },
};
