import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { TripStatus, TruckStatus, OrderStatus } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const user = await getUserFromToken(token);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Get truck statistics
    const totalTrucks = await db.truck.count();
    const activeTrucks = await db.truck.count({
      where: { status: { in: [TruckStatus.ACTIVE, TruckStatus.ON_TRIP] } },
    });
    const onTripTrucks = await db.truck.count({
      where: { status: TruckStatus.ON_TRIP },
    });
    const idleTrucks = await db.truck.count({
      where: { status: TruckStatus.IDLE },
    });
    const inMaintenanceTrucks = await db.truck.count({
      where: { status: TruckStatus.IN_MAINTENANCE },
    });

    // Get driver statistics
    const totalDrivers = await db.driver.count();
    const availableDrivers = await db.driver.count({
      where: { isAvailable: true },
    });

    // Get trip statistics
    const totalTrips = await db.trip.count();
    const activeTrips = await db.trip.count({
      where: { status: TripStatus.IN_TRANSIT },
    });
    const completedTrips = await db.trip.count({
      where: { status: TripStatus.DELIVERED },
    });
    const delayedTrips = await db.trip.count({
      where: { status: TripStatus.DELAYED },
    });
    const pendingTrips = await db.trip.count({
      where: { status: TripStatus.PENDING },
    });

    // Get order statistics
    const pendingOrders = await db.order.count({
      where: { status: OrderStatus.PENDING },
    });
    const activeOrders = await db.order.count({
      where: { status: { in: [OrderStatus.APPROVED, OrderStatus.ASSIGNED, OrderStatus.IN_TRANSIT] } },
    });

    // Get revenue statistics
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const dailyRevenue = await db.revenueLog.aggregate({
      where: {
        date: { gte: startOfDay },
        type: 'TRIP_INCOME',
      },
      _sum: { amount: true },
    });

    const weeklyRevenue = await db.revenueLog.aggregate({
      where: {
        date: { gte: startOfWeek },
        type: 'TRIP_INCOME',
      },
      _sum: { amount: true },
    });

    const monthlyRevenue = await db.revenueLog.aggregate({
      where: {
        date: { gte: startOfMonth },
        type: 'TRIP_INCOME',
      },
      _sum: { amount: true },
    });

    const totalRevenue = await db.revenueLog.aggregate({
      where: { type: 'TRIP_INCOME' },
      _sum: { amount: true },
    });

    // Get recent trips
    const recentTrips = await db.trip.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        truck: { select: { truckId: true, plateNumber: true, model: true } },
        driver: {
          select: {
            driverId: true,
            user: { select: { name: true } },
          },
        },
      },
    });

    // Get alerts (expiring documents, delayed trips, etc.)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const expiringDocuments = await db.document.findMany({
      where: {
        expiryDate: { lte: thirtyDaysFromNow },
        isExpired: false,
      },
      take: 5,
      include: {
        truck: { select: { truckId: true, plateNumber: true } },
        driver: { select: { driverId: true, user: { select: { name: true } } } },
      },
    });

    const delayedTripsList = await db.trip.findMany({
      where: { status: TripStatus.DELAYED },
      include: {
        truck: { select: { truckId: true, plateNumber: true } },
        delays: true,
      },
    });

    // Get revenue chart data for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const revenueLogs = await db.revenueLog.findMany({
      where: {
        date: { gte: thirtyDaysAgo },
      },
      orderBy: { date: 'asc' },
    });

    // Group revenue by date
    const revenueByDate = revenueLogs.reduce((acc, log) => {
      const dateKey = log.date.toISOString().split('T')[0];
      if (!acc[dateKey]) {
        acc[dateKey] = { revenue: 0, expenses: 0 };
      }
      if (log.type === 'TRIP_INCOME' || log.type === 'OTHER_INCOME') {
        acc[dateKey].revenue += log.amount;
      } else {
        acc[dateKey].expenses += log.amount;
      }
      return acc;
    }, {} as Record<string, { revenue: number; expenses: number }>);

    const revenueChartData = Object.entries(revenueByDate).map(([date, data]) => ({
      date,
      revenue: data.revenue,
      expenses: data.expenses,
      profit: data.revenue - data.expenses,
    }));

    // Get truck utilization
    const truckUtilization = await db.truck.findMany({
      include: {
        _count: { select: { trips: true } },
        revenueLogs: {
          where: { type: 'TRIP_INCOME' },
          select: { amount: true },
        },
      },
      take: 10,
    });

    const truckUtilizationData = truckUtilization.map((truck) => ({
      truckId: truck.truckId,
      plateNumber: truck.plateNumber,
      trips: truck._count.trips,
      revenue: truck.revenueLogs.reduce((sum, log) => sum + log.amount, 0),
      utilization: truck.status === TruckStatus.ON_TRIP ? 100 : truck.status === TruckStatus.ACTIVE ? 75 : 25,
    }));

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalTrucks,
          activeTrucks,
          onTripTrucks,
          idleTrucks,
          inMaintenanceTrucks,
          totalDrivers,
          availableDrivers,
          totalTrips,
          activeTrips,
          completedTrips,
          delayedTrips,
          pendingTrips,
          pendingOrders,
          activeOrders,
          dailyRevenue: dailyRevenue._sum.amount || 0,
          weeklyRevenue: weeklyRevenue._sum.amount || 0,
          monthlyRevenue: monthlyRevenue._sum.amount || 0,
          totalRevenue: totalRevenue._sum.amount || 0,
        },
        recentTrips,
        alerts: {
          expiringDocuments,
          delayedTrips: delayedTripsList,
        },
        charts: {
          revenue: revenueChartData,
          truckUtilization: truckUtilizationData,
        },
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
