import { Role, TruckStatus, TripStatus, OrderStatus, DocumentType, NotificationType, NotificationPriority } from '@prisma/client';

export type {
  Role,
  TruckStatus,
  TripStatus,
  OrderStatus,
  DocumentType,
  NotificationType,
  NotificationPriority,
};

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface DashboardStats {
  totalTrucks: number;
  activeTrucks: number;
  idleTrucks: number;
  inMaintenanceTrucks: number;
  totalDrivers: number;
  availableDrivers: number;
  totalTrips: number;
  activeTrips: number;
  completedTrips: number;
  delayedTrips: number;
  totalRevenue: number;
  monthlyRevenue: number;
  weeklyRevenue: number;
  dailyRevenue: number;
  pendingOrders: number;
  activeOrders: number;
}

export interface TruckWithDetails {
  id: string;
  truckId: string;
  plateNumber: string;
  model: string;
  capacity: number;
  status: TruckStatus;
  fuelEfficiency: number | null;
  mileage: number;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  heading: number | null;
  lastLocationAt: Date | null;
  driver: {
    id: string;
    driverId: string;
    licenseNumber: string;
    user: {
      name: string;
      phone: string | null;
    };
  } | null;
  _count?: {
    trips: number;
  };
  totalRevenue?: number;
}

export interface DriverWithDetails {
  id: string;
  driverId: string;
  licenseNumber: string;
  phone: string;
  address: string | null;
  dateOfBirth: Date | null;
  hireDate: Date;
  rating: number;
  totalTrips: number;
  completedTrips: number;
  delayedTrips: number;
  isAvailable: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
  };
  truck: {
    id: string;
    truckId: string;
    plateNumber: string;
    model: string;
  } | null;
  documents?: {
    id: string;
    type: DocumentType;
    expiryDate: Date;
  }[];
}

export interface TripWithDetails {
  id: string;
  tripId: string;
  loadType: string;
  loadWeight: number;
  pickupLocation: string;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  dropoffLocation: string;
  dropoffLatitude: number | null;
  dropoffLongitude: number | null;
  warehouseLoader: string | null;
  distance: number | null;
  estimatedDuration: number | null;
  actualDuration: number | null;
  estimatedDeliveryTime: Date | null;
  actualDeliveryTime: Date | null;
  startTime: Date | null;
  endTime: Date | null;
  status: TripStatus;
  revenue: number;
  cost: number;
  notes: string | null;
  createdAt: Date;
  truck: {
    id: string;
    truckId: string;
    plateNumber: string;
    model: string;
  };
  driver: {
    id: string;
    driverId: string;
    user: {
      name: string;
    };
  };
  order?: {
    id: string;
    orderId: string;
    customerName: string;
  } | null;
  delays?: {
    id: string;
    reason: string;
    duration: number;
    reportedAt: Date;
  }[];
}

export interface OrderWithDetails {
  id: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  pickupLocation: string;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  dropoffLocation: string;
  dropoffLatitude: number | null;
  dropoffLongitude: number | null;
  goodsType: string;
  weight: number;
  deadline: Date | null;
  status: OrderStatus;
  estimatedPrice: number | null;
  finalPrice: number | null;
  notes: string | null;
  createdAt: Date;
  assignedByUser?: {
    id: string;
    name: string;
  } | null;
  trips?: {
    id: string;
    tripId: string;
    status: TripStatus;
  }[];
}

export interface NotificationWithDetails {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  isRead: boolean;
  actionUrl: string | null;
  createdAt: Date;
}

export interface ChartData {
  name: string;
  value: number;
  date?: string;
}

export interface RevenueChartData {
  date: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export interface TripChartData {
  date: string;
  completed: number;
  delayed: number;
  total: number;
}

export interface TruckUtilizationData {
  truckId: string;
  plateNumber: string;
  trips: number;
  revenue: number;
  utilization: number;
}

export interface MapTruckLocation {
  id: string;
  truckId: string;
  plateNumber: string;
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  status: TruckStatus;
  driverName: string | null;
  currentTrip: {
    tripId: string;
    pickupLocation: string;
    dropoffLocation: string;
    status: TripStatus;
  } | null;
}
