import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { TruckStatus } from '@prisma/client';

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

    const where: Record<string, unknown> = {};
    if (status && Object.values(TruckStatus).includes(status as TruckStatus)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { truckId: { contains: search } },
        { plateNumber: { contains: search } },
        { model: { contains: search } },
      ];
    }

    const trucks = await db.truck.findMany({
      where,
      include: {
        driver: {
          select: {
            id: true,
            driverId: true,
            licenseNumber: true,
            user: { select: { name: true, phone: true } },
          },
        },
        _count: { select: { trips: true } },
        revenueLogs: {
          where: { type: 'TRIP_INCOME' },
          select: { amount: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const trucksWithRevenue = trucks.map((truck) => ({
      ...truck,
      totalRevenue: truck.revenueLogs.reduce((sum, log) => sum + log.amount, 0),
    }));

    return NextResponse.json({ success: true, data: trucksWithRevenue });
  } catch (error) {
    console.error('Get trucks error:', error);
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
    const { truckId, plateNumber, model, capacity, status, fuelEfficiency, mileage, imageUrl } = body;

    if (!truckId || !plateNumber || !model || !capacity) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    const existingTruck = await db.truck.findFirst({
      where: { OR: [{ truckId }, { plateNumber }] },
    });

    if (existingTruck) {
      return NextResponse.json({ success: false, error: 'Truck ID or plate number already exists' }, { status: 400 });
    }

    const truck = await db.truck.create({
      data: {
        truckId,
        plateNumber,
        model,
        capacity: parseFloat(capacity),
        status: status || TruckStatus.ACTIVE,
        fuelEfficiency: fuelEfficiency ? parseFloat(fuelEfficiency) : null,
        mileage: mileage ? parseFloat(mileage) : 0,
        imageUrl,
      },
    });

    return NextResponse.json({ success: true, data: truck });
  } catch (error) {
    console.error('Create truck error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
