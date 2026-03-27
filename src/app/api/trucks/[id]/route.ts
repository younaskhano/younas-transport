import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { TruckStatus } from '@prisma/client';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    const { id } = await params;
    const truck = await db.truck.findUnique({
      where: { id },
      include: {
        driver: {
          select: {
            id: true,
            driverId: true,
            licenseNumber: true,
            phone: true,
            user: { select: { name: true, phone: true, email: true } },
          },
        },
        documents: true,
        maintenanceLogs: { take: 5, orderBy: { serviceDate: 'desc' } },
        trips: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            driver: { select: { user: { select: { name: true } } } },
          },
        },
        revenueLogs: {
          where: { type: 'TRIP_INCOME' },
          select: { amount: true },
        },
      },
    });

    if (!truck) {
      return NextResponse.json({ success: false, error: 'Truck not found' }, { status: 404 });
    }

    const totalRevenue = truck.revenueLogs.reduce((sum, log) => sum + log.amount, 0);

    return NextResponse.json({ success: true, data: { ...truck, totalRevenue } });
  } catch (error) {
    console.error('Get truck error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

    const { id } = await params;
    const body = await request.json();
    const { truckId, plateNumber, model, capacity, status, fuelEfficiency, mileage, imageUrl, latitude, longitude, speed, heading } = body;

    const updateData: Record<string, unknown> = {};
    if (truckId) updateData.truckId = truckId;
    if (plateNumber) updateData.plateNumber = plateNumber;
    if (model) updateData.model = model;
    if (capacity) updateData.capacity = parseFloat(capacity);
    if (status && Object.values(TruckStatus).includes(status)) updateData.status = status;
    if (fuelEfficiency !== undefined) updateData.fuelEfficiency = fuelEfficiency ? parseFloat(fuelEfficiency) : null;
    if (mileage !== undefined) updateData.mileage = parseFloat(mileage);
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (latitude !== undefined) updateData.latitude = parseFloat(latitude);
    if (longitude !== undefined) updateData.longitude = parseFloat(longitude);
    if (speed !== undefined) updateData.speed = parseFloat(speed);
    if (heading !== undefined) updateData.heading = parseFloat(heading);

    const truck = await db.truck.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, data: truck });
  } catch (error) {
    console.error('Update truck error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const user = await getUserFromToken(token);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 });
    }

    const { id } = await params;
    await db.truck.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Truck deleted successfully' });
  } catch (error) {
    console.error('Delete truck error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
