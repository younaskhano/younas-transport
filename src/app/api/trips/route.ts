import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { TripStatus, TruckStatus } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const user = await getUserFromToken(token);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const driverId = searchParams.get('driverId');

    const where: Record<string, unknown> = {};
    if (status && Object.values(TripStatus).includes(status as TripStatus)) {
      where.status = status;
    }
    if (driverId) where.driverId = driverId;
    if (search) {
      where.OR = [
        { tripId: { contains: search } },
        { pickupLocation: { contains: search } },
        { dropoffLocation: { contains: search } },
      ];
    }

    // If user is driver, only show their trips
    if (user.role === 'DRIVER') {
      const driver = await db.driver.findUnique({ where: { userId: user.id } });
      if (driver) where.driverId = driver.id;
    }

    const trips = await db.trip.findMany({
      where,
      include: {
        truck: { select: { id: true, truckId: true, plateNumber: true, model: true } },
        driver: {
          select: {
            id: true,
            driverId: true,
            user: { select: { name: true } },
          },
        },
        order: { select: { orderId: true, customerName: true } },
        delays: true,
        routeHistory: {
          take: 20,
          orderBy: { recordedAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: trips });
  } catch (error) {
    console.error('Get trips error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const user = await getUserFromToken(token);
    if (!user || user.role === 'DRIVER') {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const {
      tripId,
      loadType,
      loadWeight,
      pickupLocation,
      pickupLatitude,
      pickupLongitude,
      dropoffLocation,
      dropoffLatitude,
      dropoffLongitude,
      warehouseLoader,
      distance,
      estimatedDuration,
      truckId,
      driverId,
      orderId,
      revenue,
      cost,
      notes,
    } = body;

    if (!tripId || !loadType || !loadWeight || !pickupLocation || !dropoffLocation || !truckId || !driverId) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Calculate estimated delivery time
    const estimatedDeliveryTime = estimatedDuration
      ? new Date(Date.now() + estimatedDuration * 60 * 60 * 1000)
      : null;

    const trip = await db.trip.create({
      data: {
        tripId,
        loadType,
        loadWeight: parseFloat(loadWeight),
        pickupLocation,
        pickupLatitude: pickupLatitude ? parseFloat(pickupLatitude) : null,
        pickupLongitude: pickupLongitude ? parseFloat(pickupLongitude) : null,
        dropoffLocation,
        dropoffLatitude: dropoffLatitude ? parseFloat(dropoffLatitude) : null,
        dropoffLongitude: dropoffLongitude ? parseFloat(dropoffLongitude) : null,
        warehouseLoader,
        distance: distance ? parseFloat(distance) : null,
        estimatedDuration: estimatedDuration ? parseFloat(estimatedDuration) : null,
        estimatedDeliveryTime,
        truckId,
        driverId,
        orderId: orderId || null,
        revenue: revenue ? parseFloat(revenue) : 0,
        cost: cost ? parseFloat(cost) : 0,
        notes,
        status: TripStatus.PENDING,
      },
      include: {
        truck: true,
        driver: { include: { user: { select: { name: true } } } },
      },
    });

    // Update truck status to on trip
    await db.truck.update({
      where: { id: truckId },
      data: { status: TruckStatus.ON_TRIP },
    });

    // Update driver availability
    await db.driver.update({
      where: { id: driverId },
      data: { isAvailable: false },
    });

    return NextResponse.json({ success: true, data: trip });
  } catch (error) {
    console.error('Create trip error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
