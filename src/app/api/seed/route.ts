import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { Role, TruckStatus, TripStatus, OrderStatus, DocumentType, NotificationType, NotificationPriority } from '@prisma/client';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const seedKey = request.headers.get('x-seed-key');
    
    // Allow seeding with a secret key or in development
    if (seedKey !== 'younas-goods-transport-2024') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Clear existing data (in correct order due to foreign keys)
    await db.notification.deleteMany();
    await db.activityLog.deleteMany();
    await db.routePoint.deleteMany();
    await db.delay.deleteMany();
    await db.revenueLog.deleteMany();
    await db.maintenanceLog.deleteMany();
    await db.document.deleteMany();
    await db.trip.deleteMany();
    await db.order.deleteMany();
    await db.driver.deleteMany();
    await db.truck.deleteMany();
    await db.user.deleteMany();

    // Create Admin User
    const adminPassword = await hashPassword('admin123');
    const admin = await db.user.create({
      data: {
        email: 'admin@younastransport.com',
        password: adminPassword,
        name: 'Muhammad Younas',
        role: Role.ADMIN,
        phone: '+92-300-1234567',
        avatar: null,
      },
    });

    // Create Dispatcher Users
    const dispatcherPassword = await hashPassword('dispatcher123');
    const dispatcher1 = await db.user.create({
      data: {
        email: 'dispatcher1@younastransport.com',
        password: dispatcherPassword,
        name: 'Ahmed Khan',
        role: Role.DISPATCHER,
        phone: '+92-301-2345678',
      },
    });

    const dispatcher2 = await db.user.create({
      data: {
        email: 'dispatcher2@younastransport.com',
        password: dispatcherPassword,
        name: 'Fatima Ali',
        role: Role.DISPATCHER,
        phone: '+92-302-3456789',
      },
    });

    // Create Driver Users
    const driverPassword = await hashPassword('driver123');
    
    const driverUsers = await Promise.all([
      db.user.create({
        data: {
          email: 'driver1@younastransport.com',
          password: driverPassword,
          name: 'Imran Hussain',
          role: Role.DRIVER,
          phone: '+92-303-4567890',
        },
      }),
      db.user.create({
        data: {
          email: 'driver2@younastransport.com',
          password: driverPassword,
          name: 'Bilal Ahmed',
          role: Role.DRIVER,
          phone: '+92-304-5678901',
        },
      }),
      db.user.create({
        data: {
          email: 'driver3@younastransport.com',
          password: driverPassword,
          name: 'Hassan Raza',
          role: Role.DRIVER,
          phone: '+92-305-6789012',
        },
      }),
      db.user.create({
        data: {
          email: 'driver4@younastransport.com',
          password: driverPassword,
          name: 'Usman Malik',
          role: Role.DRIVER,
          phone: '+92-306-7890123',
        },
      }),
      db.user.create({
        data: {
          email: 'driver5@younastransport.com',
          password: driverPassword,
          name: 'Kamran Shah',
          role: Role.DRIVER,
          phone: '+92-307-8901234',
        },
      }),
      db.user.create({
        data: {
          email: 'driver6@younastransport.com',
          password: driverPassword,
          name: 'Tariq Mehmood',
          role: Role.DRIVER,
          phone: '+92-308-9012345',
        },
      }),
    ]);

    // Create Trucks
    const trucks = await Promise.all([
      db.truck.create({
        data: {
          truckId: 'TRK-001',
          plateNumber: 'LEA-1234',
          model: 'Hino 500',
          capacity: 15,
          status: TruckStatus.ON_TRIP,
          fuelEfficiency: 4.5,
          mileage: 125000,
          latitude: 31.5204,
          longitude: 74.3587,
          speed: 65,
          heading: 180,
          lastLocationAt: new Date(),
        },
      }),
      db.truck.create({
        data: {
          truckId: 'TRK-002',
          plateNumber: 'LEA-2345',
          model: 'Isuzu FTR',
          capacity: 10,
          status: TruckStatus.ACTIVE,
          fuelEfficiency: 5.2,
          mileage: 89000,
          latitude: 31.4504,
          longitude: 74.2687,
          speed: 0,
          heading: 90,
        },
      }),
      db.truck.create({
        data: {
          truckId: 'TRK-003',
          plateNumber: 'LEA-3456',
          model: 'Mercedes Actros',
          capacity: 25,
          status: TruckStatus.ON_TRIP,
          fuelEfficiency: 3.8,
          mileage: 230000,
          latitude: 32.5204,
          longitude: 74.5587,
          speed: 72,
          heading: 270,
          lastLocationAt: new Date(),
        },
      }),
      db.truck.create({
        data: {
          truckId: 'TRK-004',
          plateNumber: 'LEA-4567',
          model: 'Volvo FH16',
          capacity: 30,
          status: TruckStatus.IN_MAINTENANCE,
          fuelEfficiency: 3.5,
          mileage: 180000,
        },
      }),
      db.truck.create({
        data: {
          truckId: 'TRK-005',
          plateNumber: 'LEA-5678',
          model: 'MAN TGX',
          capacity: 20,
          status: TruckStatus.IDLE,
          fuelEfficiency: 4.0,
          mileage: 150000,
          latitude: 31.5204,
          longitude: 74.3587,
        },
      }),
      db.truck.create({
        data: {
          truckId: 'TRK-006',
          plateNumber: 'LEA-6789',
          model: 'Scania R500',
          capacity: 22,
          status: TruckStatus.ON_TRIP,
          fuelEfficiency: 4.2,
          mileage: 95000,
          latitude: 30.5204,
          longitude: 73.3587,
          speed: 58,
          heading: 45,
          lastLocationAt: new Date(),
        },
      }),
    ]);

    // Create Drivers
    const drivers = await Promise.all([
      db.driver.create({
        data: {
          driverId: 'DRV-001',
          licenseNumber: 'LIC-12345',
          phone: driverUsers[0].phone || '+92-303-4567890',
          address: 'Lahore, Pakistan',
          dateOfBirth: new Date('1985-03-15'),
          rating: 4.8,
          totalTrips: 156,
          completedTrips: 150,
          delayedTrips: 6,
          isAvailable: false,
          userId: driverUsers[0].id,
          truckId: trucks[0].id,
        },
      }),
      db.driver.create({
        data: {
          driverId: 'DRV-002',
          licenseNumber: 'LIC-23456',
          phone: driverUsers[1].phone || '+92-304-5678901',
          address: 'Karachi, Pakistan',
          dateOfBirth: new Date('1990-07-22'),
          rating: 4.5,
          totalTrips: 89,
          completedTrips: 87,
          delayedTrips: 2,
          isAvailable: true,
          userId: driverUsers[1].id,
          truckId: trucks[1].id,
        },
      }),
      db.driver.create({
        data: {
          driverId: 'DRV-003',
          licenseNumber: 'LIC-34567',
          phone: driverUsers[2].phone || '+92-305-6789012',
          address: 'Islamabad, Pakistan',
          dateOfBirth: new Date('1988-11-08'),
          rating: 4.9,
          totalTrips: 234,
          completedTrips: 230,
          delayedTrips: 4,
          isAvailable: false,
          userId: driverUsers[2].id,
          truckId: trucks[2].id,
        },
      }),
      db.driver.create({
        data: {
          driverId: 'DRV-004',
          licenseNumber: 'LIC-45678',
          phone: driverUsers[3].phone || '+92-306-7890123',
          address: 'Faisalabad, Pakistan',
          dateOfBirth: new Date('1992-05-30'),
          rating: 4.6,
          totalTrips: 78,
          completedTrips: 76,
          delayedTrips: 2,
          isAvailable: false,
          userId: driverUsers[3].id,
          truckId: trucks[5].id,
        },
      }),
      db.driver.create({
        data: {
          driverId: 'DRV-005',
          licenseNumber: 'LIC-56789',
          phone: driverUsers[4].phone || '+92-307-8901234',
          address: 'Multan, Pakistan',
          dateOfBirth: new Date('1987-09-12'),
          rating: 4.7,
          totalTrips: 145,
          completedTrips: 142,
          delayedTrips: 3,
          isAvailable: true,
          userId: driverUsers[4].id,
        },
      }),
      db.driver.create({
        data: {
          driverId: 'DRV-006',
          licenseNumber: 'LIC-67890',
          phone: driverUsers[5].phone || '+92-308-9012345',
          address: 'Rawalpindi, Pakistan',
          dateOfBirth: new Date('1991-01-25'),
          rating: 4.4,
          totalTrips: 67,
          completedTrips: 64,
          delayedTrips: 3,
          isAvailable: true,
          userId: driverUsers[5].id,
        },
      }),
    ]);

    // Create Documents for Trucks
    const now = new Date();
    await Promise.all([
      ...trucks.map((truck, index) =>
        db.document.createMany({
          data: [
            {
              type: DocumentType.TRUCK_REGISTRATION,
              documentNumber: `REG-${truck.truckId}`,
              expiryDate: new Date(now.getTime() + (index === 3 ? 5 : 180) * 24 * 60 * 60 * 1000),
              truckId: truck.id,
            },
            {
              type: DocumentType.TRUCK_INSURANCE,
              documentNumber: `INS-${truck.truckId}`,
              expiryDate: new Date(now.getTime() + (index === 1 ? 10 : 120) * 24 * 60 * 60 * 1000),
              truckId: truck.id,
            },
          ],
        })
      ),
    ]);

    // Create Documents for Drivers
    await Promise.all([
      ...drivers.map((driver, index) =>
        db.document.create({
          data: {
            type: DocumentType.DRIVER_LICENSE,
            documentNumber: driver.licenseNumber,
            expiryDate: new Date(now.getTime() + (index === 2 ? 15 : 200) * 24 * 60 * 60 * 1000),
            driverId: driver.id,
          },
        })
      ),
    ]);

    // Create Trips
    const trips = await Promise.all([
      db.trip.create({
        data: {
          tripId: 'TRP-001',
          loadType: 'Construction Materials',
          loadWeight: 12,
          pickupLocation: 'Lahore Industrial Area',
          pickupLatitude: 31.5204,
          pickupLongitude: 74.3587,
          dropoffLocation: 'Islamabad Sector H-12',
          dropoffLatitude: 33.6844,
          dropoffLongitude: 73.0479,
          warehouseLoader: 'Ali Muhammad',
          distance: 380,
          estimatedDuration: 5,
          startTime: new Date(Date.now() - 3 * 60 * 60 * 1000),
          estimatedDeliveryTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
          status: TripStatus.IN_TRANSIT,
          revenue: 45000,
          cost: 15000,
          truckId: trucks[0].id,
          driverId: drivers[0].id,
        },
      }),
      db.trip.create({
        data: {
          tripId: 'TRP-002',
          loadType: 'Textile Products',
          loadWeight: 8,
          pickupLocation: 'Faisalabad Textile Mills',
          pickupLatitude: 31.4504,
          pickupLongitude: 73.1350,
          dropoffLocation: 'Karachi Port',
          dropoffLatitude: 24.8607,
          dropoffLongitude: 67.0011,
          distance: 1050,
          estimatedDuration: 14,
          startTime: new Date(Date.now() - 8 * 60 * 60 * 1000),
          estimatedDeliveryTime: new Date(Date.now() + 6 * 60 * 60 * 1000),
          status: TripStatus.IN_TRANSIT,
          revenue: 85000,
          cost: 35000,
          truckId: trucks[2].id,
          driverId: drivers[2].id,
        },
      }),
      db.trip.create({
        data: {
          tripId: 'TRP-003',
          loadType: 'Agricultural Products',
          loadWeight: 18,
          pickupLocation: 'Multan Farms',
          pickupLatitude: 30.1575,
          pickupLongitude: 71.5249,
          dropoffLocation: 'Lahore Food Market',
          dropoffLatitude: 31.5204,
          dropoffLongitude: 74.3587,
          distance: 350,
          estimatedDuration: 4.5,
          startTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
          estimatedDeliveryTime: new Date(Date.now() - 30 * 60 * 1000),
          status: TripStatus.DELAYED,
          revenue: 38000,
          cost: 12000,
          truckId: trucks[5].id,
          driverId: drivers[3].id,
        },
      }),
      db.trip.create({
        data: {
          tripId: 'TRP-004',
          loadType: 'Electronics',
          loadWeight: 5,
          pickupLocation: 'Karachi Electronics Market',
          pickupLatitude: 24.8607,
          pickupLongitude: 67.0011,
          dropoffLocation: 'Lahore Commercial Area',
          dropoffLatitude: 31.5204,
          dropoffLongitude: 74.3587,
          distance: 1250,
          estimatedDuration: 16,
          startTime: new Date(Date.now() - 20 * 60 * 60 * 1000),
          endTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
          actualDeliveryTime: new Date(Date.now() - 4 * 60 * 60 * 1000),
          actualDuration: 16,
          status: TripStatus.DELIVERED,
          revenue: 75000,
          cost: 28000,
          truckId: trucks[0].id,
          driverId: drivers[0].id,
        },
      }),
      db.trip.create({
        data: {
          tripId: 'TRP-005',
          loadType: 'Furniture',
          loadWeight: 6,
          pickupLocation: 'Gujranwala Factory',
          pickupLatitude: 32.1877,
          pickupLongitude: 74.1945,
          dropoffLocation: 'Islamabad G-11',
          dropoffLatitude: 33.6844,
          dropoffLongitude: 73.0479,
          distance: 180,
          estimatedDuration: 2.5,
          status: TripStatus.PENDING,
          revenue: 22000,
          cost: 8000,
          truckId: trucks[1].id,
          driverId: drivers[1].id,
        },
      }),
    ]);

    // Create Route Points for active trips
    for (const trip of trips.slice(0, 3)) {
      if (trip.status === TripStatus.IN_TRANSIT || trip.status === TripStatus.DELAYED) {
        const routePoints = [];
        const numPoints = 10;
        for (let i = 0; i < numPoints; i++) {
          const progress = i / (numPoints - 1);
          routePoints.push({
            latitude: (trip.pickupLatitude || 31.5204) + progress * ((trip.dropoffLatitude || 33.6844) - (trip.pickupLatitude || 31.5204)),
            longitude: (trip.pickupLongitude || 74.3587) + progress * ((trip.dropoffLongitude || 73.0479) - (trip.pickupLongitude || 74.3587)),
            speed: 60 + Math.random() * 20,
            heading: Math.random() * 360,
            recordedAt: new Date(trip.startTime?.getTime() || Date.now() - i * 30 * 60 * 1000),
            tripId: trip.id,
          });
        }
        await db.routePoint.createMany({ data: routePoints });
      }
    }

    // Create Delay for delayed trip
    if (trips[2].status === TripStatus.DELAYED) {
      await db.delay.create({
        data: {
          reason: 'Traffic congestion due to road construction',
          duration: 120,
          tripId: trips[2].id,
        },
      });
    }

    // Create Orders
    await Promise.all([
      db.order.create({
        data: {
          orderId: 'ORD-001',
          customerName: 'Pakistan Steel Mills',
          customerPhone: '+92-21-1234567',
          customerEmail: 'orders@pakistansteel.com',
          pickupLocation: 'Karachi Industrial Zone',
          dropoffLocation: 'Lahore Steel Market',
          goodsType: 'Steel Sheets',
          weight: 25,
          deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          status: OrderStatus.PENDING,
          estimatedPrice: 95000,
          notes: 'Handle with care - fragile packaging',
        },
      }),
      db.order.create({
        data: {
          orderId: 'ORD-002',
          customerName: 'Nestle Pakistan',
          customerPhone: '+92-42-2345678',
          customerEmail: 'logistics@nestle.pk',
          pickupLocation: 'Sheikhupura Factory',
          dropoffLocation: 'Multan Distribution Center',
          goodsType: 'Food Products',
          weight: 12,
          deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
          status: OrderStatus.APPROVED,
          estimatedPrice: 45000,
          assignedBy: dispatcher1.id,
        },
      }),
      db.order.create({
        data: {
          orderId: 'ORD-003',
          customerName: 'Engro Corporation',
          customerPhone: '+92-21-3456789',
          customerEmail: 'supply@engro.com',
          pickupLocation: 'Port Qasim',
          dropoffLocation: 'Sahiwal Power Plant',
          goodsType: 'Chemical Equipment',
          weight: 40,
          deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          status: OrderStatus.ASSIGNED,
          estimatedPrice: 150000,
          assignedBy: admin.id,
        },
      }),
    ]);

    // Create Revenue Logs
    const revenueData = [];
    for (let i = 30; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dailyRevenue = 50000 + Math.random() * 100000;
      revenueData.push({
        amount: dailyRevenue,
        type: 'TRIP_INCOME' as const,
        description: `Daily trip revenue`,
        date: date,
        truckId: trucks[Math.floor(Math.random() * trucks.length)].id,
      });
    }
    await db.revenueLog.createMany({ data: revenueData });

    // Create Notifications
    await db.notification.createMany({
      data: [
        {
          title: 'Document Expiring Soon',
          message: 'Truck TRK-004 registration will expire in 5 days',
          type: NotificationType.DOCUMENT_EXPIRY,
          priority: NotificationPriority.HIGH,
          userId: admin.id,
        },
        {
          title: 'Insurance Expiry Alert',
          message: 'Truck TRK-002 insurance expires in 10 days',
          type: NotificationType.DOCUMENT_EXPIRY,
          priority: NotificationPriority.MEDIUM,
          userId: admin.id,
        },
        {
          title: 'Trip Delayed',
          message: 'Trip TRP-003 is delayed by 2 hours due to traffic',
          type: NotificationType.DELIVERY_DELAY,
          priority: NotificationPriority.HIGH,
          userId: dispatcher1.id,
        },
        {
          title: 'New Order Received',
          message: 'New order ORD-001 from Pakistan Steel Mills',
          type: NotificationType.NEW_ORDER,
          priority: NotificationPriority.MEDIUM,
        },
        {
          title: 'Maintenance Required',
          message: 'Truck TRK-004 is due for routine maintenance',
          type: NotificationType.TRUCK_MAINTENANCE,
          priority: NotificationPriority.MEDIUM,
          userId: dispatcher1.id,
        },
      ],
    });

    // Create Maintenance Logs
    await db.maintenanceLog.createMany({
      data: [
        {
          type: 'ROUTINE_SERVICE',
          description: 'Oil change and filter replacement',
          cost: 15000,
          mileage: 125000,
          serviceDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          nextServiceDate: new Date(Date.now() + 83 * 24 * 60 * 60 * 1000),
          serviceProvider: 'Hino Service Center Lahore',
          truckId: trucks[0].id,
        },
        {
          type: 'TIRE_REPLACEMENT',
          description: 'Replaced 4 front tires',
          cost: 45000,
          mileage: 89000,
          serviceDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          serviceProvider: 'Lahore Tire House',
          truckId: trucks[1].id,
        },
      ],
    });

    return NextResponse.json({
      success: true,
      message: 'Database seeded successfully',
      data: {
        users: { admin: 1, dispatchers: 2, drivers: 6 },
        trucks: trucks.length,
        drivers: drivers.length,
        trips: trips.length,
        orders: 3,
      },
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to seed database', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
