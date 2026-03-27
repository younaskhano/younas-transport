'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { TripStatus } from '@prisma/client';
import { MapPin, Clock, ArrowRight, ExternalLink } from 'lucide-react';

interface Trip {
  id: string;
  tripId: string;
  loadType: string;
  loadWeight: number;
  pickupLocation: string;
  dropoffLocation: string;
  status: TripStatus;
  revenue: number;
  createdAt: Date;
  truck: {
    truckId: string;
    plateNumber: string;
    model: string;
  };
  driver: {
    driverId: string;
    user: {
      name: string;
    };
  };
}

interface RecentTripsProps {
  trips: Trip[];
  onViewAll?: () => void;
}

const statusColors: Record<TripStatus, string> = {
  PENDING: 'bg-amber-500',
  ASSIGNED: 'bg-blue-500',
  IN_TRANSIT: 'bg-cyan-500',
  DELIVERED: 'bg-green-500',
  DELAYED: 'bg-red-500',
  CANCELLED: 'bg-gray-500',
};

export function RecentTrips({ trips, onViewAll }: RecentTripsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Recent Trips</CardTitle>
        {onViewAll && (
          <Button variant="ghost" size="sm" onClick={onViewAll}>
            View All
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Trip ID</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Truck</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trips.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No trips found
                </TableCell>
              </TableRow>
            ) : (
              trips.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell className="font-medium">{trip.tripId}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-green-500" />
                        <span className="truncate max-w-[100px]">{trip.pickupLocation}</span>
                      </div>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-red-500" />
                        <span className="truncate max-w-[100px]">{trip.dropoffLocation}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{trip.driver.user.name}</TableCell>
                  <TableCell>
                    <span className="text-sm">{trip.truck.plateNumber}</span>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${statusColors[trip.status]} text-white`}>
                      {trip.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(trip.revenue)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
