'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TruckStatus, TripStatus } from '@prisma/client';
import { MapPin, Truck, User, Navigation, RefreshCw, Gauge, ArrowRight } from 'lucide-react';

interface TruckLocation {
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

interface LiveTrackingProps {
  initialTrucks: TruckLocation[];
}

const statusColors: Record<TruckStatus, string> = {
  ACTIVE: '#22c55e',
  IN_MAINTENANCE: '#f59e0b',
  IDLE: '#6b7280',
  ON_TRIP: '#3b82f6',
};

export function LiveTracking({ initialTrucks }: LiveTrackingProps) {
  const [trucks, setTrucks] = useState<TruckLocation[]>(initialTrucks);
  const [selectedTruck, setSelectedTruck] = useState<TruckLocation | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 31.5204, lng: 74.3587 }); // Lahore, Pakistan

  const refreshLocations = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/tracking', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setTrucks(data.data);
      }
    } catch (error) {
      console.error('Failed to refresh locations:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      setTrucks((prevTrucks) =>
        prevTrucks.map((truck) => {
          if (truck.status === 'ON_TRIP') {
            // Simulate movement
            const newLat = truck.latitude + (Math.random() - 0.5) * 0.01;
            const newLng = truck.longitude + (Math.random() - 0.5) * 0.01;
            const newSpeed = 50 + Math.random() * 30;
            const newHeading = (truck.heading || 0) + (Math.random() - 0.5) * 10;
            return {
              ...truck,
              latitude: newLat,
              longitude: newLng,
              speed: newSpeed,
              heading: newHeading,
            };
          }
          return truck;
        })
      );
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleTruckClick = (truck: TruckLocation) => {
    setSelectedTruck(truck);
    setMapCenter({ lat: truck.latitude, lng: truck.longitude });
  };

  // Calculate map bounds
  const bounds = trucks.reduce(
    (acc, truck) => ({
      minLat: Math.min(acc.minLat, truck.latitude),
      maxLat: Math.max(acc.maxLat, truck.latitude),
      minLng: Math.min(acc.minLng, truck.longitude),
      maxLng: Math.max(acc.maxLng, truck.longitude),
    }),
    { minLat: 90, maxLat: -90, minLng: 180, maxLng: -180 }
  );

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Map View */}
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" />
            Live Map View
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={refreshLocations}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          <div className="relative h-[500px] bg-muted rounded-lg overflow-hidden">
            {/* Simulated Map Grid */}
            <div className="absolute inset-0">
              <svg
                viewBox={`${bounds.minLng - 1} ${bounds.minLat - 1} ${bounds.maxLng - bounds.minLng + 2} ${bounds.maxLat - bounds.minLat + 2}`}
                className="w-full h-full"
                style={{ transform: 'scaleY(-1)' }}
              >
                {/* Grid lines */}
                <defs>
                  <pattern id="grid" width="0.2" height="0.2" patternUnits="userSpaceOnUse">
                    <path d="M 0.2 0 L 0 0 0 0.2" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="0.01" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
                
                {/* Trucks */}
                {trucks.map((truck) => (
                  <g
                    key={truck.id}
                    transform={`translate(${truck.longitude}, ${truck.latitude})`}
                    onClick={() => handleTruckClick(truck)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      r="0.15"
                      fill={statusColors[truck.status]}
                      stroke="white"
                      strokeWidth="0.05"
                    />
                    {truck.heading !== null && (
                      <line
                        x1="0"
                        y1="0"
                        x2={Math.sin((truck.heading * Math.PI) / 180) * 0.25}
                        y2={Math.cos((truck.heading * Math.PI) / 180) * 0.25}
                        stroke={statusColors[truck.status]}
                        strokeWidth="0.08"
                      />
                    )}
                  </g>
                ))}
              </svg>
            </div>

            {/* Legend */}
            <div className="absolute bottom-4 left-4 bg-background/90 p-3 rounded-lg shadow-lg">
              <p className="text-xs font-medium mb-2">Legend</p>
              <div className="space-y-1">
                {Object.entries(statusColors).map(([status, color]) => (
                  <div key={status} className="flex items-center gap-2 text-xs">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span>{status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Truck Info */}
            {selectedTruck && (
              <div className="absolute top-4 right-4 bg-background/95 p-4 rounded-lg shadow-lg max-w-xs">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium">{selectedTruck.plateNumber}</p>
                    <p className="text-sm text-muted-foreground">{selectedTruck.truckId}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => setSelectedTruck(null)}
                  >
                    ×
                  </Button>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge style={{ backgroundColor: statusColors[selectedTruck.status], color: 'white' }}>
                      {selectedTruck.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  {selectedTruck.driverName && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedTruck.driverName}</span>
                    </div>
                  )}
                  {selectedTruck.speed !== null && (
                    <div className="flex items-center gap-2">
                      <Gauge className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedTruck.speed.toFixed(0)} km/h</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {selectedTruck.latitude.toFixed(4)}, {selectedTruck.longitude.toFixed(4)}
                    </span>
                  </div>
                  {selectedTruck.currentTrip && (
                    <div className="pt-2 border-t">
                      <p className="text-xs font-medium mb-1">Current Trip</p>
                      <div className="flex items-center gap-1 text-xs">
                        <span className="truncate max-w-[80px]">{selectedTruck.currentTrip.pickupLocation}</span>
                        <ArrowRight className="h-3 w-3" />
                        <span className="truncate max-w-[80px]">{selectedTruck.currentTrip.dropoffLocation}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Truck List */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Active Trucks ({trucks.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[450px] overflow-y-auto">
            {trucks.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No trucks with GPS data available
              </p>
            ) : (
              trucks.map((truck) => (
                <div
                  key={truck.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted ${
                    selectedTruck?.id === truck.id ? 'border-primary bg-muted' : ''
                  }`}
                  onClick={() => handleTruckClick(truck)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4" />
                      <span className="font-medium">{truck.plateNumber}</span>
                    </div>
                    <Badge
                      variant="outline"
                      style={{ borderColor: statusColors[truck.status], color: statusColors[truck.status] }}
                    >
                      {truck.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  {truck.driverName && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {truck.driverName}
                    </p>
                  )}
                  {truck.speed !== null && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Gauge className="h-3 w-3" />
                      {truck.speed.toFixed(0)} km/h
                    </p>
                  )}
                  {truck.currentTrip && (
                    <div className="mt-2 text-xs flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-3 w-3 text-green-500" />
                      <span className="truncate">{truck.currentTrip.pickupLocation}</span>
                      <ArrowRight className="h-3 w-3" />
                      <MapPin className="h-3 w-3 text-red-500" />
                      <span className="truncate">{truck.currentTrip.dropoffLocation}</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
