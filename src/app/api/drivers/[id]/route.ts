import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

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
    const driver = await db.driver.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, phone: true } },
        truck: { select: { id: true, truckId: true, plateNumber: true, model: true, status: true } },
        documents: true,
        trips: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            truck: { select: { truckId: true, plateNumber: true } },
          },
        },
      },
    });

    if (!driver) {
      return NextResponse.json({ success: false, error: 'Driver not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: driver });
  } catch (error) {
    console.error('Get driver error:', error);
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
    const { driverId, licenseNumber, phone, address, dateOfBirth, truckId, isAvailable, name, email } = body;

    const updateData: Record<string, unknown> = {};
    if (driverId) updateData.driverId = driverId;
    if (licenseNumber) updateData.licenseNumber = licenseNumber;
    if (phone) updateData.phone = phone;
    if (address !== undefined) updateData.address = address;
    if (dateOfBirth) updateData.dateOfBirth = new Date(dateOfBirth);
    if (truckId !== undefined) updateData.truckId = truckId || null;
    if (isAvailable !== undefined) updateData.isAvailable = isAvailable;

    const driver = await db.driver.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        truck: true,
      },
    });

    // Update user info if provided
    if (name || email) {
      await db.user.update({
        where: { id: driver.userId },
        data: {
          ...(name && { name }),
          ...(email && { email: email.toLowerCase() }),
        },
      });
    }

    return NextResponse.json({ success: true, data: driver });
  } catch (error) {
    console.error('Update driver error:', error);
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
    const driver = await db.driver.findUnique({ where: { id }, select: { userId: true } });
    
    if (driver) {
      await db.driver.delete({ where: { id } });
      await db.user.delete({ where: { id: driver.userId } });
    }

    return NextResponse.json({ success: true, message: 'Driver deleted successfully' });
  } catch (error) {
    console.error('Delete driver error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
