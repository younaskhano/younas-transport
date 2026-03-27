'use client';
export const dynamic = 'force-dynamic'

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { Role } from '@/types';
import { LoginForm } from '@/components/layout/LoginForm';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { Charts } from '@/components/dashboard/Charts';
import { RecentTrips } from '@/components/dashboard/RecentTrips';
import { AlertsPanel } from '@/components/dashboard/AlertsPanel';
import { TrucksTable } from '@/components/trucks/TrucksTable';
import { DriversTable } from '@/components/drivers/DriversTable';
import { TripsTable } from '@/components/trips/TripsTable';
import { OrdersTable } from '@/components/orders/OrdersTable';
import { LiveTracking } from '@/components/tracking/LiveTracking';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Truck, Loader2, Database } from 'lucide-react';
import { toast } from 'sonner';

// Types
interface DashboardData {
  stats: {
    totalTrucks: number;
    activeTrucks: number;
    onTripTrucks: number;
    idleTrucks: number;
    inMaintenanceTrucks: number;
    totalDrivers: number;
    availableDrivers: number;
    totalTrips: number;
    activeTrips: number;
    completedTrips: number;
    delayedTrips: number;
    pendingTrips: number;
    pendingOrders: number;
    activeOrders: number;
    dailyRevenue: number;
    weeklyRevenue: number;
    monthlyRevenue: number;
    totalRevenue: number;
  };
  recentTrips: unknown[];
  alerts: {
    expiringDocuments: unknown[];
    delayedTrips: unknown[];
  };
  charts: {
    revenue: { date: string; revenue: number; expenses: number; profit: number }[];
    truckUtilization: { truckId: string; plateNumber: string; trips: number; revenue: number; utilization: number }[];
  };
}

export default function DashboardPage() {
  const { user, token, isAuthenticated, isLoading, logout, setLoading } = useAuthStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = searchParams.get('tab') || 'dashboard';
  
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [trucks, setTrucks] = useState<unknown[]>([]);
  const [drivers, setDrivers] = useState<unknown[]>([]);
  const [trips, setTrips] = useState<unknown[]>([]);
  const [orders, setOrders] = useState<unknown[]>([]);
  const [truckLocations, setTruckLocations] = useState<unknown[]>([]);
  const [notifications, setNotifications] = useState<{ unreadCount: number }>({ unreadCount: 0 });
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Check auth on mount
  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const response = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!response.ok) {
            logout();
          }
        } catch {
          logout();
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, [token, logout, setLoading]);

  // Fetch data based on tab
  const fetchData = useCallback(async () => {
    if (!token || !isAuthenticated) return;

    setDataLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch dashboard data
      const dashboardRes = await fetch('/api/dashboard', { headers });
      if (dashboardRes.ok) {
        const data = await dashboardRes.json();
        if (data.success) {
          setDashboardData(data.data);
        }
      }

      // Fetch trucks
      const trucksRes = await fetch('/api/trucks', { headers });
      if (trucksRes.ok) {
        const data = await trucksRes.json();
        if (data.success) setTrucks(data.data);
      }

      // Fetch drivers
      const driversRes = await fetch('/api/drivers', { headers });
      if (driversRes.ok) {
        const data = await driversRes.json();
        if (data.success) setDrivers(data.data);
      }

      // Fetch trips
      const tripsRes = await fetch('/api/trips', { headers });
      if (tripsRes.ok) {
        const data = await tripsRes.json();
        if (data.success) setTrips(data.data);
      }

      // Fetch orders
      const ordersRes = await fetch('/api/orders', { headers });
      if (ordersRes.ok) {
        const data = await ordersRes.json();
        if (data.success) setOrders(data.data);
      }

      // Fetch tracking
      const trackingRes = await fetch('/api/tracking', { headers });
      if (trackingRes.ok) {
        const data = await trackingRes.json();
        if (data.success) setTruckLocations(data.data);
      }

      // Fetch notifications
      const notifRes = await fetch('/api/notifications', { headers });
      if (notifRes.ok) {
        const data = await notifRes.json();
        if (data.success) setNotifications({ unreadCount: data.data.unreadCount });
      }

    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load data');
    } finally {
      setDataLoading(false);
    }
  }, [token, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated, fetchData]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      const response = await fetch('/api/seed', {
        method: 'POST',
        headers: {
          'x-seed-key': 'younas-goods-transport-2024',
        },
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Database seeded successfully! You can now login.');
        fetchData();
      } else {
        toast.error(data.error || 'Failed to seed database');
      }
    } catch {
      toast.error('Failed to seed database');
    } finally {
      setSeeding(false);
    }
  };

  const handleTabChange = (newTab: string) => {
    router.push(`/?tab=${newTab}`);
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Show login form if not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="relative">
        <LoginForm />
        <div className="fixed bottom-4 right-4">
          <Button
            onClick={handleSeedDatabase}
            disabled={seeding}
            variant="outline"
            className="gap-2"
          >
            {seeding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            {seeding ? 'Seeding...' : 'Seed Demo Data'}
          </Button>
        </div>
      </div>
    );
  }

  const canEdit = user.role === 'ADMIN' || user.role === 'DISPATCHER';
  const isDriver = user.role === 'DRIVER';

  // Render content based on tab
  const renderContent = () => {
    if (dataLoading && !dashboardData) {
      return (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }

    switch (tab) {
      case 'trucks':
        return (
          <TrucksTable
            trucks={trucks as never[]}
            onRefresh={fetchData}
            canEdit={canEdit}
          />
        );
      case 'drivers':
        return (
          <DriversTable
            drivers={drivers as never[]}
            onRefresh={fetchData}
            canEdit={canEdit}
          />
        );
      case 'trips':
        return (
          <TripsTable
            trips={trips as never[]}
            trucks={trucks as never[]}
            drivers={drivers as never[]}
            onRefresh={fetchData}
            canEdit={canEdit}
            isDriver={isDriver}
          />
        );
      case 'my-trips':
        return (
          <TripsTable
            trips={trips as never[]}
            trucks={trucks as never[]}
            drivers={drivers as never[]}
            onRefresh={fetchData}
            canEdit={false}
            isDriver={true}
          />
        );
      case 'orders':
        return (
          <OrdersTable
            orders={orders as never[]}
            onRefresh={fetchData}
            canEdit={canEdit}
          />
        );
      case 'tracking':
        return <LiveTracking initialTrucks={truckLocations as never[]} />;
      case 'analytics':
        return dashboardData ? (
          <AnalyticsCharts
            revenueData={dashboardData.charts.revenue}
            truckUtilization={dashboardData.charts.truckUtilization}
            stats={dashboardData.stats}
          />
        ) : null;
      case 'alerts':
        return dashboardData ? (
          <div className="space-y-4">
            <AlertsPanel
              expiringDocuments={dashboardData.alerts.expiringDocuments as never[]}
              delayedTrips={dashboardData.alerts.delayedTrips as never[]}
            />
          </div>
        ) : null;
      case 'settings':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Settings panel coming soon. You can configure system preferences, user management, and integrations here.
              </p>
            </CardContent>
          </Card>
        );
      default:
        // Dashboard
        return dashboardData ? (
          <div className="space-y-4">
            <StatsCards stats={dashboardData.stats} />
            <Charts
              revenueData={dashboardData.charts.revenue}
              truckUtilization={dashboardData.charts.truckUtilization}
              tripStats={{
                completed: dashboardData.stats.completedTrips,
                delayed: dashboardData.stats.delayedTrips,
                pending: dashboardData.stats.pendingTrips,
                inTransit: dashboardData.stats.activeTrips,
              }}
            />
            <div className="grid gap-4 lg:grid-cols-2">
              <RecentTrips
                trips={dashboardData.recentTrips as never[]}
                onViewAll={() => handleTabChange('trips')}
              />
              <AlertsPanel
                expiringDocuments={dashboardData.alerts.expiringDocuments as never[]}
                delayedTrips={dashboardData.alerts.delayedTrips as never[]}
              />
            </div>
          </div>
        ) : null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar role={user.role as Role} onLogout={handleLogout} />
      
      <div className="lg:pl-64">
        <Header
          user={user}
          unreadNotifications={notifications.unreadCount}
          onLogout={handleLogout}
        />
        
        <main className="p-4 lg:p-6 pb-20">
          {/* Page Title */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">
              {tab === 'dashboard' && 'Dashboard Overview'}
              {tab === 'trucks' && 'Truck Management'}
              {tab === 'drivers' && 'Driver Management'}
              {tab === 'trips' && 'Trip Management'}
              {tab === 'my-trips' && 'My Trips'}
              {tab === 'orders' && 'Customer Orders'}
              {tab === 'tracking' && 'Live Tracking'}
              {tab === 'analytics' && 'Analytics & Reports'}
              {tab === 'alerts' && 'Alerts & Notifications'}
              {tab === 'settings' && 'Settings'}
            </h1>
            <p className="text-muted-foreground">
              {tab === 'dashboard' && 'Welcome back! Here\'s an overview of your transportation business.'}
              {tab === 'trucks' && 'Manage your fleet of trucks and their documents.'}
              {tab === 'drivers' && 'Manage drivers and their assignments.'}
              {tab === 'trips' && 'Create and track transportation trips.'}
              {tab === 'my-trips' && 'View your assigned trips and update their status.'}
              {tab === 'orders' && 'Manage customer shipment orders.'}
              {tab === 'tracking' && 'Real-time location tracking of your fleet.'}
              {tab === 'analytics' && 'Revenue, performance, and utilization analytics.'}
              {tab === 'alerts' && 'Important alerts and notifications.'}
              {tab === 'settings' && 'System configuration and preferences.'}
            </p>
          </div>

          {renderContent()}
        </main>

        {/* Footer */}
        <footer className="fixed bottom-0 left-0 lg:left-64 right-0 bg-background border-t py-3 px-4 text-center text-sm text-muted-foreground">
          <div className="flex items-center justify-center gap-2">
            <Truck className="h-4 w-4" />
            <span>Younas Goods Transportation Company</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">© {new Date().getFullYear()}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
