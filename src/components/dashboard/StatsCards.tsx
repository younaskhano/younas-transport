'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Truck, 
  Users, 
  Route, 
  DollarSign, 
  Package, 
  AlertTriangle,
  TrendingUp,
  Clock
} from 'lucide-react';

interface StatsCardsProps {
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
}

export function StatsCards({ stats }: StatsCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const cards = [
    {
      title: 'Total Trucks',
      value: stats.totalTrucks,
      description: `${stats.onTripTrucks} on trip, ${stats.idleTrucks} idle`,
      icon: Truck,
      trend: `${stats.inMaintenanceTrucks} in maintenance`,
      trendType: 'warning' as const,
    },
    {
      title: 'Total Drivers',
      value: stats.totalDrivers,
      description: `${stats.availableDrivers} available`,
      icon: Users,
      trend: `${((stats.availableDrivers / stats.totalDrivers) * 100).toFixed(0)}% availability`,
      trendType: 'success' as const,
    },
    {
      title: 'Active Trips',
      value: stats.activeTrips,
      description: `${stats.pendingTrips} pending, ${stats.delayedTrips} delayed`,
      icon: Route,
      trend: `${stats.completedTrips} completed`,
      trendType: 'info' as const,
    },
    {
      title: 'Monthly Revenue',
      value: formatCurrency(stats.monthlyRevenue),
      description: `${formatCurrency(stats.dailyRevenue)} today`,
      icon: DollarSign,
      trend: '+12.5% from last month',
      trendType: 'success' as const,
    },
    {
      title: 'Pending Orders',
      value: stats.pendingOrders,
      description: `${stats.activeOrders} in progress`,
      icon: Package,
      trend: 'New orders awaiting approval',
      trendType: 'info' as const,
    },
    {
      title: 'Delayed Trips',
      value: stats.delayedTrips,
      description: 'Requires attention',
      icon: AlertTriangle,
      trend: 'View all delays',
      trendType: 'danger' as const,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <Card key={card.title} className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
            <div className={`text-xs mt-2 flex items-center gap-1 ${
              card.trendType === 'success' ? 'text-green-600' :
              card.trendType === 'warning' ? 'text-amber-600' :
              card.trendType === 'danger' ? 'text-red-600' :
              'text-blue-600'
            }`}>
              {card.trendType === 'success' && <TrendingUp className="h-3 w-3" />}
              {card.trendType === 'warning' && <Clock className="h-3 w-3" />}
              {card.trendType === 'danger' && <AlertTriangle className="h-3 w-3" />}
              {card.trend}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
