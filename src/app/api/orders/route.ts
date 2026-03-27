import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import { OrderStatus } from '@prisma/client';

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
    if (status && Object.values(OrderStatus).includes(status as OrderStatus)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { orderId: { contains: search } },
        { customerName: { contains: search } },
        { pickupLocation: { contains: search } },
        { dropoffLocation: { contains: search } },
      ];
    }

    const orders = await db.order.findMany({
      where,
      include: {
        assignedByUser: { select: { id: true, name: true } },
        trips: {
          include: {
            truck: { select: { truckId: true, plateNumber: true } },
            driver: { select: { user: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: orders });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    
    // Allow public order creation without auth for customer orders
    let user = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      user = await getUserFromToken(token);
    }

    const body = await request.json();
    const {
      orderId,
      customerName,
      customerPhone,
      customerEmail,
      pickupLocation,
      pickupLatitude,
      pickupLongitude,
      dropoffLocation,
      dropoffLatitude,
      dropoffLongitude,
      goodsType,
      weight,
      deadline,
      estimatedPrice,
      notes,
    } = body;

    if (!customerName || !customerPhone || !pickupLocation || !dropoffLocation || !goodsType || !weight) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
    }

    // Generate order ID if not provided
    const generatedOrderId = orderId || `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const order = await db.order.create({
      data: {
        orderId: generatedOrderId,
        customerName,
        customerPhone,
        customerEmail,
        pickupLocation,
        pickupLatitude: pickupLatitude ? parseFloat(pickupLatitude) : null,
        pickupLongitude: pickupLongitude ? parseFloat(pickupLongitude) : null,
        dropoffLocation,
        dropoffLatitude: dropoffLatitude ? parseFloat(dropoffLatitude) : null,
        dropoffLongitude: dropoffLongitude ? parseFloat(dropoffLongitude) : null,
        goodsType,
        weight: parseFloat(weight),
        deadline: deadline ? new Date(deadline) : null,
        estimatedPrice: estimatedPrice ? parseFloat(estimatedPrice) : null,
        notes,
        status: OrderStatus.PENDING,
        assignedBy: user?.id || null,
      },
    });

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
