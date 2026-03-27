import { createServer } from 'http';
import { Server } from 'socket.io';

const PORT = 3003;

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Simulated truck locations (in production, these would come from GPS devices)
interface TruckLocation {
  id: string;
  truckId: string;
  plateNumber: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  status: 'ACTIVE' | 'ON_TRIP' | 'IDLE' | 'IN_MAINTENANCE';
  driverName: string;
  lastUpdate: Date;
}

// Initial truck data
const truckLocations: Map<string, TruckLocation> = new Map([
  ['TRK-001', {
    id: '1',
    truckId: 'TRK-001',
    plateNumber: 'LEA-1234',
    latitude: 31.5204,
    longitude: 74.3587,
    speed: 65,
    heading: 180,
    status: 'ON_TRIP',
    driverName: 'Imran Hussain',
    lastUpdate: new Date(),
  }],
  ['TRK-003', {
    id: '3',
    truckId: 'TRK-003',
    plateNumber: 'LEA-3456',
    latitude: 32.5204,
    longitude: 74.5587,
    speed: 72,
    heading: 270,
    status: 'ON_TRIP',
    driverName: 'Hassan Raza',
    lastUpdate: new Date(),
  }],
  ['TRK-006', {
    id: '6',
    truckId: 'TRK-006',
    plateNumber: 'LEA-6789',
    latitude: 30.5204,
    longitude: 73.3587,
    speed: 58,
    heading: 45,
    status: 'ON_TRIP',
    driverName: 'Usman Malik',
    lastUpdate: new Date(),
  }],
]);

// Simulate truck movement
function simulateMovement() {
  truckLocations.forEach((truck) => {
    if (truck.status === 'ON_TRIP') {
      // Simulate GPS movement
      truck.latitude += (Math.random() - 0.5) * 0.005;
      truck.longitude += (Math.random() - 0.5) * 0.005;
      truck.speed = 50 + Math.random() * 30;
      truck.heading = (truck.heading + (Math.random() - 0.5) * 10) % 360;
      truck.lastUpdate = new Date();
    }
  });
}

// Broadcast updates every 5 seconds
setInterval(() => {
  simulateMovement();
  const locations = Array.from(truckLocations.values());
  io.emit('truck-locations', locations);
}, 5000);

// Handle connections
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Send current locations on connect
  socket.emit('truck-locations', Array.from(truckLocations.values()));

  // Handle location updates from trucks (in production, this would come from GPS devices)
  socket.on('update-location', (data: Partial<TruckLocation> & { truckId: string }) => {
    const truck = truckLocations.get(data.truckId);
    if (truck) {
      Object.assign(truck, data, { lastUpdate: new Date() });
      io.emit('truck-updated', truck);
    }
  });

  // Handle trip status updates
  socket.on('trip-status-update', (data: { truckId: string; status: string }) => {
    const truck = truckLocations.get(data.truckId);
    if (truck) {
      truck.status = data.status as TruckLocation['status'];
      if (data.status !== 'ON_TRIP') {
        truck.speed = 0;
      }
      io.emit('truck-updated', truck);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`🚚 Tracking service running on port ${PORT}`);
  console.log(`WebSocket endpoint: ws://localhost:${PORT}`);
});
