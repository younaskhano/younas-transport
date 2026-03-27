'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, FileWarning, Clock, Wrench } from 'lucide-react';

interface ExpiringDocument {
  id: string;
  type: string;
  expiryDate: Date;
  truck?: {
    truckId: string;
    plateNumber: string;
  } | null;
  driver?: {
    driverId: string;
    user: {
      name: string;
    };
  } | null;
}

interface DelayedTrip {
  id: string;
  tripId: string;
  truck: {
    truckId: string;
    plateNumber: string;
  };
  delays: {
    reason: string;
    duration: number;
  }[];
}

interface AlertsPanelProps {
  expiringDocuments: ExpiringDocument[];
  delayedTrips: DelayedTrip[];
}

export function AlertsPanel({ expiringDocuments, delayedTrips }: AlertsPanelProps) {
  const getDaysUntilExpiry = (expiryDate: Date) => {
    const days = Math.ceil((new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const getExpiryUrgency = (days: number) => {
    if (days <= 7) return { color: 'bg-red-500', label: 'Urgent' };
    if (days <= 30) return { color: 'bg-amber-500', label: 'Warning' };
    return { color: 'bg-blue-500', label: 'Notice' };
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Expiring Documents */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileWarning className="h-5 w-5 text-amber-500" />
            Expiring Documents
          </CardTitle>
          <Badge variant="secondary">{expiringDocuments.length}</Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[250px] overflow-y-auto">
            {expiringDocuments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No documents expiring soon</p>
            ) : (
              expiringDocuments.map((doc) => {
                const days = getDaysUntilExpiry(doc.expiryDate);
                const urgency = getExpiryUrgency(days);
                return (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {doc.type.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {doc.truck ? `Truck: ${doc.truck.plateNumber}` : 
                         doc.driver ? `Driver: ${doc.driver.user.name}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {days} days
                      </span>
                      <Badge className={`${urgency.color} text-white text-xs`}>
                        {urgency.label}
                      </Badge>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delayed Trips */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-red-500" />
            Delayed Trips
          </CardTitle>
          <Badge variant="secondary">{delayedTrips.length}</Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[250px] overflow-y-auto">
            {delayedTrips.length === 0 ? (
              <p className="text-sm text-muted-foreground">No delayed trips</p>
            ) : (
              delayedTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{trip.tripId}</p>
                    <p className="text-xs text-muted-foreground">
                      Truck: {trip.truck.plateNumber}
                    </p>
                    {trip.delays[0] && (
                      <p className="text-xs text-red-500">
                        {trip.delays[0].reason} ({trip.delays[0].duration} min)
                      </p>
                    )}
                  </div>
                  <Button variant="ghost" size="sm">
                    View
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
