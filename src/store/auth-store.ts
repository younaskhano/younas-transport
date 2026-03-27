import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Role } from '@prisma/client';

export interface AuthState {
  user: {
    id: string;
    email: string;
    name: string;
    role: Role;
    phone: string | null;
    avatar: string | null;
  } | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: AuthState['user'], token: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true,
      login: (user, token) => {
        set({ user, token, isAuthenticated: true, isLoading: false });
      },
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      },
      setLoading: (loading) => {
        set({ isLoading: loading });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export interface AlertState {
  alerts: {
    id: string;
    type: 'document_expiry' | 'delivery_delay' | 'truck_maintenance' | 'new_order' | 'trip_update';
    title: string;
    message: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    createdAt: Date;
    isRead: boolean;
  }[];
  addAlert: (alert: AlertState['alerts'][0]) => void;
  markAsRead: (id: string) => void;
  clearAlerts: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  addAlert: (alert) => {
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 50),
    }));
  },
  markAsRead: (id) => {
    set((state) => ({
      alerts: state.alerts.map((alert) =>
        alert.id === id ? { ...alert, isRead: true } : alert
      ),
    }));
  },
  clearAlerts: () => {
    set({ alerts: [] });
  },
}));
