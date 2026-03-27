import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { TripStatus, TruckStatus } from '@prisma/client';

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
    const trip = await db.trip.findUnique({
      where: { id },
      include: {
        truck: true,
        driver: {
          include: { user: { select: { name: true, phone: true } } },
        },
        order: true,
        delays: true,
        routeHistory: {
          orderBy: { recordedAt: 'asc' },
        },
      },
    });

    if (!trip) {
      return NextResponse.json({ success: false, error: 'Trip not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: trip });
  } catch (error) {
    console.error('Get trip error:', error);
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
    if (!user) {
      return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, startTime, endTime, actualDeliveryTime, actualDuration, notes, latitude, longitude, speed, heading } = body;

    const updateData: Record<string, unknown> = {};
    if (status && Object.values(TripStatus).includes(status)) updateData.status = status;
    if (startTime) updateData.startTime = new Date(startTime);
    if (endTime) updateData.endTime = new Date(endTime);
    if (actualDeliveryTime) updateData.actualDeliveryTime = new Date(actualDeliveryTime);
    if (actualDuration !== undefined) updateData.actualDuration = parseFloat(actualDuration);
    if (notes !== undefined) updateData.notes = notes;

    const trip = await db.trip.findUnique({
      where: { id },
      include: { truck: true, driver: true },
    });

    if (!trip) {
      return NextResponse.json({ success: false, error: 'Trip not found' }, { status: 404 });
    }

    // Update trip
    const updatedTrip = await db.trip.update({
      where: { id },
      data: updateData,
    });

    // Add route point if location provided
    if (latitude && longitude) {
      await db.routePoint.create({
        data: {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          speed: speed ? parseFloat(speed) : null,
          heading: heading ? parseFloat(heading) : null,
          tripId: id,
        },
      });

      // Update truck location
      await db.truck.update({
        where: { id: trip.truckId },
        data: {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          speed: speed ? parseFloat(speed) : null,
          heading: heading ? parseFloat(heading) : null,
          lastLocationAt: new Date(),
        },
      });
    }

    // Handle status changes
    if (status === TripStatus.IN_TRANSIT && !trip.startTime) {
      await db.trip.update({
        where: { id },
        data: { startTime: new Date() },
      });
    }

    if (status === TripStatus.DELIVERED) {
      await db.truck.update({
        where: { id: trip.truckId },
        data: { status: TruckStatus.ACTIVE },
      });
      await db.driver.update({
        where: { id: trip.driverId },
        data: { isAvailable: true },
      });

      // Create revenue log
      await db.revenueLog.create({
        data: {
          amount: trip.revenue,
          type: 'TRIP_INCOME',
          description: `Revenue from trip ${trip.tripId}`,
          truckId: trip.truckId,
          tripId: id,
        },
      });
    }

    return NextResponse.json({ success: true, data: updatedTrip });
  } catch (error) {
    console.error('Update trip error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
