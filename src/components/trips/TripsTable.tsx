'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { TripStatus } from '@prisma/client';
import { Plus, Search, MapPin, ArrowRight, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface Trip {
  id: string;
  tripId: string;
  loadType: string;
  loadWeight: number;
  pickupLocation: string;
  dropoffLocation: string;
  distance: number | null;
  estimatedDuration: number | null;
  actualDuration: number | null;
  startTime: Date | null;
  endTime: Date | null;
  status: TripStatus;
  revenue: number;
  cost: number;
  notes: string | null;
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
  delays?: {
    id: string;
    reason: string;
    duration: number;
  }[];
}

interface Truck {
  id: string;
  truckId: string;
  plateNumber: string;
  status: string;
}

interface Driver {
  id: string;
  driverId: string;
  user: {
    name: string;
  };
  isAvailable: boolean;
}

interface TripsTableProps {
  trips: Trip[];
  trucks: Truck[];
  drivers: Driver[];
  onRefresh: () => void;
  canEdit: boolean;
  isDriver?: boolean;
}

const statusColors: Record<TripStatus, string> = {
  PENDING: 'bg-amber-500',
  ASSIGNED: 'bg-blue-500',
  IN_TRANSIT: 'bg-cyan-500',
  DELIVERED: 'bg-green-500',
  DELAYED: 'bg-red-500',
  CANCELLED: 'bg-gray-500',
};

const statusIcons: Record<TripStatus, typeof Clock> = {
  PENDING: Clock,
  ASSIGNED: Clock,
  IN_TRANSIT: MapPin,
  DELIVERED: CheckCircle,
  DELAYED: AlertTriangle,
  CANCELLED: AlertTriangle,
};

export function TripsTable({ trips, trucks, drivers, onRefresh, canEdit, isDriver }: TripsTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [formData, setFormData] = useState({
    tripId: '',
    loadType: '',
    loadWeight: '',
    pickupLocation: '',
    dropoffLocation: '',
    distance: '',
    estimatedDuration: '',
    truckId: '',
    driverId: '',
    revenue: '',
    cost: '',
    notes: '',
    status: 'PENDING',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredTrips = trips.filter((trip) => {
    const matchesSearch =
      trip.tripId.toLowerCase().includes(search.toLowerCase()) ||
      trip.pickupLocation.toLowerCase().includes(search.toLowerCase()) ||
      trip.dropoffLocation.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || trip.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenDialog = (trip?: Trip) => {
    if (trip) {
      setSelectedTrip(trip);
      setFormData({
        tripId: trip.tripId,
        loadType: trip.loadType,
        loadWeight: trip.loadWeight.toString(),
        pickupLocation: trip.pickupLocation,
        dropoffLocation: trip.dropoffLocation,
        distance: trip.distance?.toString() || '',
        estimatedDuration: trip.estimatedDuration?.toString() || '',
        truckId: trip.truck.id,
        driverId: trip.driver.id,
        revenue: trip.revenue.toString(),
        cost: trip.cost.toString(),
        notes: trip.notes || '',
        status: trip.status,
      });
    } else {
      setSelectedTrip(null);
      setFormData({
        tripId: `TRP-${Date.now().toString().slice(-6)}`,
        loadType: '',
        loadWeight: '',
        pickupLocation: '',
        dropoffLocation: '',
        distance: '',
        estimatedDuration: '',
        truckId: '',
        driverId: '',
        revenue: '',
        cost: '',
        notes: '',
        status: 'PENDING',
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const url = selectedTrip ? `/api/trips/${selectedTrip.id}` : '/api/trips';
      const method = selectedTrip ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(selectedTrip ? 'Trip updated successfully' : 'Trip created successfully');
        setIsDialogOpen(false);
        onRefresh();
      } else {
        toast.error(data.error || 'Failed to save trip');
      }
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusUpdate = async (tripId: string, newStatus: TripStatus) => {
    try {
      const response = await fetch(`/api/trips/${tripId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Trip status updated');
        onRefresh();
      } else {
        toast.error(data.error || 'Failed to update status');
      }
    } catch {
      toast.error('An error occurred');
    }
  };

  const formatDuration = (hours: number | null) => {
    if (!hours) return '-';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          {isDriver ? 'My Trips' : 'Trips Management'}
          <Badge variant="secondary">{trips.length}</Badge>
        </CardTitle>
        {canEdit && !isDriver && (
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="mr-2 h-4 w-4" />
            Create Trip
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search trips..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="ASSIGNED">Assigned</SelectItem>
              <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="DELAYED">Delayed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trip ID</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Load</TableHead>
                <TableHead>Truck</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTrips.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    No trips found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTrips.map((trip) => {
                  const StatusIcon = statusIcons[trip.status];
                  return (
                    <TableRow key={trip.id}>
                      <TableCell className="font-medium">{trip.tripId}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-green-500" />
                              <span className="truncate max-w-[120px]">{trip.pickupLocation}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-red-500" />
                              <span className="truncate max-w-[120px]">{trip.dropoffLocation}</span>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{trip.loadType}</p>
                          <p className="text-muted-foreground">{trip.loadWeight} tons</p>
                        </div>
                      </TableCell>
                      <TableCell>{trip.truck.plateNumber}</TableCell>
                      <TableCell>{trip.driver.user.name}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{formatDuration(trip.estimatedDuration)}</p>
                          {trip.actualDuration && (
                            <p className="text-muted-foreground">Actual: {formatDuration(trip.actualDuration)}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${statusColors[trip.status]} text-white`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {trip.status.replace('_', ' ')}
                        </Badge>
                        {trip.delays && trip.delays.length > 0 && (
                          <p className="text-xs text-red-500 mt-1">
                            {trip.delays[0].reason}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        PKR {trip.revenue.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {isDriver && trip.status === 'IN_TRANSIT' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusUpdate(trip.id, 'DELIVERED')}
                            >
                              Complete
                            </Button>
                          )}
                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenDialog(trip)}
                            >
                              Edit
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedTrip ? 'Edit Trip' : 'Create New Trip'}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="tripId">Trip ID</Label>
                  <Input
                    id="tripId"
                    value={formData.tripId}
                    onChange={(e) => setFormData({ ...formData, tripId: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="ASSIGNED">Assigned</SelectItem>
                      <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
                      <SelectItem value="DELIVERED">Delivered</SelectItem>
                      <SelectItem value="DELAYED">Delayed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="loadType">Load Type</Label>
                  <Input
                    id="loadType"
                    value={formData.loadType}
                    onChange={(e) => setFormData({ ...formData, loadType: e.target.value })}
                    placeholder="Construction Materials"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="loadWeight">Load Weight (tons)</Label>
                  <Input
                    id="loadWeight"
                    type="number"
                    value={formData.loadWeight}
                    onChange={(e) => setFormData({ ...formData, loadWeight: e.target.value })}
                    placeholder="10"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="pickupLocation">Pickup Location</Label>
                  <Input
                    id="pickupLocation"
                    value={formData.pickupLocation}
                    onChange={(e) => setFormData({ ...formData, pickupLocation: e.target.value })}
                    placeholder="Lahore Industrial Area"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="dropoffLocation">Drop-off Location</Label>
                  <Input
                    id="dropoffLocation"
                    value={formData.dropoffLocation}
                    onChange={(e) => setFormData({ ...formData, dropoffLocation: e.target.value })}
                    placeholder="Islamabad Sector H-12"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="distance">Distance (km)</Label>
                  <Input
                    id="distance"
                    type="number"
                    value={formData.distance}
                    onChange={(e) => setFormData({ ...formData, distance: e.target.value })}
                    placeholder="380"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="estimatedDuration">Est. Duration (hours)</Label>
                  <Input
                    id="estimatedDuration"
                    type="number"
                    step="0.5"
                    value={formData.estimatedDuration}
                    onChange={(e) => setFormData({ ...formData, estimatedDuration: e.target.value })}
                    placeholder="5"
                  />
                </div>
              </div>
              {!selectedTrip && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="truckId">Assign Truck</Label>
                    <Select
                      value={formData.truckId}
                      onValueChange={(value) => setFormData({ ...formData, truckId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select truck" />
                      </SelectTrigger>
                      <SelectContent>
                        {trucks.filter(t => t.status === 'ACTIVE' || t.status === 'IDLE').map((truck) => (
                          <SelectItem key={truck.id} value={truck.id}>
                            {truck.truckId} - {truck.plateNumber}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="driverId">Assign Driver</Label>
                    <Select
                      value={formData.driverId}
                      onValueChange={(value) => setFormData({ ...formData, driverId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select driver" />
                      </SelectTrigger>
                      <SelectContent>
                        {drivers.filter(d => d.isAvailable).map((driver) => (
                          <SelectItem key={driver.id} value={driver.id}>
                            {driver.driverId} - {driver.user.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="revenue">Revenue (PKR)</Label>
                  <Input
                    id="revenue"
                    type="number"
                    value={formData.revenue}
                    onChange={(e) => setFormData({ ...formData, revenue: e.target.value })}
                    placeholder="45000"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cost">Cost (PKR)</Label>
                  <Input
                    id="cost"
                    type="number"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    placeholder="15000"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional notes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
