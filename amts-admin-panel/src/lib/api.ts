export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api";

export const ADMIN_TOKEN_KEY = "amtsAdminToken";
export const ADMIN_USER_KEY = "amtsAdminUser";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  createdAt?: string;
}

export interface StationItem {
  id?: string;
  name: string;
  time?: string;
  distance?: string;
  lat?: number;
  lng?: number;
  platform?: string;
  fareFromStart?: number;
}

export interface LiveBusInfo {
  id?: string;
  busNumber?: string;
  driver?: string;
  speed?: number;
  lat?: number;
  lng?: number;
  nextStop?: string;
  eta?: string;
}

export interface RouteItem {
  id: string;
  code: string;
  from: string;
  to: string;
  title?: string;
  type: string;
  start?: string;
  end?: string;
  duration?: string;
  firstBus?: string;
  lastBus?: string;
  headwayMinutes?: number;
  distance: number;
  seats: number;
  fare: number;
  frequency?: string;
  liveBus?: LiveBusInfo;
  stations?: StationItem[];
}

export interface RoutePayload {
  code: string;
  from: string;
  to: string;
  title?: string;
  type: string;
  start: string;
  end: string;
  duration: string;
  firstBus?: string;
  lastBus?: string;
  headwayMinutes?: number;
  distance: number;
  seats: number;
  fare: number;
  frequency: string;
  stations?: StationItem[];
}

export interface PassItem {
  id: string;
  ownerUserId?: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  type: string;
  zone?: string;
  expiry?: string;
  issued?: string;
  balance?: string;
  status: string;
  documentType?: string;
  documentName?: string;
  documentUrl?: string;
  qrData?: string;
  rejectionReason?: string;
}

export interface IssuePassPayload {
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  type: string;
  zone: string;
  status?: "Active" | "Pending Verification";
}

export interface TicketPassenger {
  name: string;
  age: number;
  seatType: string;
  seatNumber: string;
  fare: number;
}

export interface TicketItem {
  id: string;
  ownerUserId?: string;
  ownerEmail?: string;
  routeId: string;
  routeCode: string;
  from: string;
  to: string;
  duration?: string;
  distance?: number;
  travelDate: string;
  totalFare: number;
  status: string;
  createdAt?: string;
  passengers: TicketPassenger[];
}

export interface NewsletterSubscriber {
  email: string;
  subscribedAt?: string;
}

export interface BusItem {
  id: string;
  registrationNumber: string;
  type: "AC" | "Non-AC" | "Electric";
  capacity: number;
  status: "Active" | "Maintenance" | "Inactive";
  depot: string;
  assignedRouteCode?: string;
}

export interface BusPayload {
  registrationNumber: string;
  type: "AC" | "Non-AC" | "Electric";
  capacity: number;
  status: "Active" | "Maintenance" | "Inactive";
  depot: string;
  assignedRouteCode?: string;
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export function getStoredAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null,
  notifyUnauthorized = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = tokenOverride === undefined ? getStoredAdminToken() : tokenOverride;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON body
  }

  if (!response.ok) {
    if (response.status === 401 && notifyUnauthorized && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const message =
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof (data as { message?: unknown }).message === "string"
        ? (data as { message: string }).message
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const authApi = {
  login(email: string, password: string) {
    return request<{ message: string; token: string; user: AuthUser }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      null,
      false
    );
  },

  me(tokenOverride?: string) {
    return request<{ user: AuthUser }>("/auth/me", { method: "GET" }, tokenOverride, false);
  },

  async logout(tokenOverride?: string | null) {
    try {
      await request<{ message: string }>("/auth/logout", { method: "POST" }, tokenOverride, false);
    } catch {
      // Ignore network errors while signing out locally
    }
  },
};

export const routesApi = {
  getAll() {
    return request<RouteItem[]>("/routes", { method: "GET" }, null, false);
  },
  create(payload: RoutePayload) {
    return request<RouteItem>("/routes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<RoutePayload>) {
    return request<RouteItem>(`/routes/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<void>(`/routes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export const passesApi = {
  getAll() {
    return request<PassItem[]>("/passes", { method: "GET" });
  },
  getPending() {
    return request<PassItem[]>("/passes/pending", { method: "GET" });
  },
  issue(payload: IssuePassPayload) {
    return request<PassItem>("/passes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  approve(id: string) {
    return request<PassItem>(`/passes/${encodeURIComponent(id)}/approve`, {
      method: "PUT",
    });
  },
  reject(id: string, reason: string) {
    return request<PassItem>(`/passes/${encodeURIComponent(id)}/reject`, {
      method: "PUT",
      body: JSON.stringify({ reason }),
    });
  },
  remove(id: string) {
    return request<void>(`/passes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export const ticketsApi = {
  getAll() {
    return request<TicketItem[]>("/tickets", { method: "GET" });
  },
};

export const newsletterApi = {
  getAll() {
    return request<NewsletterSubscriber[]>("/newsletter", { method: "GET" });
  },
};

export const busesApi = {
  getAll() {
    return request<BusItem[]>("/buses", { method: "GET" });
  },
  create(payload: BusPayload) {
    return request<BusItem>("/buses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: BusPayload) {
    return request<BusItem>(`/buses/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<void>(`/buses/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export const usersApi = {
  getAll() {
    return request<AuthUser[]>("/users", { method: "GET" });
  },
  updateRole(id: string, role: "USER" | "ADMIN") {
    return request<AuthUser>(`/users/${encodeURIComponent(id)}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    });
  },
};
