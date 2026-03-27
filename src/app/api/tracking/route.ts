import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { TruckStatus, TripStatus } from '@prisma/client';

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

    // Get all trucks with their current locations
    const trucks = await db.truck.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
      },
      include: {
        driver: {
          select: {
            user: { select: { name: true } },
          },
        },
        trips: {
          where: { status: TripStatus.IN_TRANSIT },
          take: 1,
          select: {
            tripId: true,
            pickupLocation: true,
            dropoffLocation: true,
            status: true,
          },
        },
      },
    });

    const truckLocations = trucks.map((truck) => ({
      id: truck.id,
      truckId: truck.truckId,
      plateNumber: truck.plateNumber,
      latitude: truck.latitude!,
      longitude: truck.longitude!,
      speed: truck.speed,
      heading: truck.heading,
      status: truck.status,
      lastLocationAt: truck.lastLocationAt,
      driverName: truck.driver?.user.name || null,
      currentTrip: truck.trips[0] || null,
    }));

    return NextResponse.json({ success: true, data: truckLocations });
  } catch (error) {
    console.error('Get tracking error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
