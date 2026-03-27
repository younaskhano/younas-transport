import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken, hashPassword } from '@/lib/auth';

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
    const available = searchParams.get('available');
    const search = searchParams.get('search');

    const where: Record<string, unknown> = {};
    if (available === 'true') where.isAvailable = true;
    if (search) {
      where.OR = [
        { driverId: { contains: search } },
        { licenseNumber: { contains: search } },
        { user: { name: { contains: search } } },
      ];
    }

    const drivers = await db.driver.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, phone: true } },
        truck: { select: { id: true, truckId: true, plateNumber: true, model: true } },
        documents: {
          where: { type: 'DRIVER_LICENSE' },
          select: { id: true, type: true, expiryDate: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: drivers });
  } catch (error) {
    console.error('Get drivers error:', error);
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
    const { driverId, licenseNumber, phone, address, dateOfBirth, truckId, name, email, password } = body;

    if (!driverId || !licenseNumber || !phone || !name || !email) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Check if driver ID or license already exists
    const existingDriver = await db.driver.findFirst({
      where: { OR: [{ driverId }, { licenseNumber }] },
    });

    if (existingDriver) {
      return NextResponse.json({ success: false, error: 'Driver ID or license number already exists' }, { status: 400 });
    }

    // Check if email already exists
    const existingUser = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return NextResponse.json({ success: false, error: 'Email already registered' }, { status: 400 });
    }

    // Create user and driver
    const hashedPassword = await hashPassword(password || 'driver123');
    const newUser = await db.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        name,
        role: 'DRIVER',
        phone,
      },
    });

    const driver = await db.driver.create({
      data: {
        driverId,
        licenseNumber,
        phone,
        address,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        truckId: truckId || null,
        userId: newUser.id,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        truck: true,
      },
    });

    return NextResponse.json({ success: true, data: driver });
  } catch (error) {
    console.error('Create driver error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
