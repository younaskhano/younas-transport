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
import { TruckStatus } from '@prisma/client';
import { Plus, Search, Edit, Trash2, MapPin, Gauge } from 'lucide-react';
import { toast } from 'sonner';

interface Truck {
  id: string;
  truckId: string;
  plateNumber: string;
  model: string;
  capacity: number;
  status: TruckStatus;
  fuelEfficiency: number | null;
  mileage: number;
  latitude: number | null;
  longitude: number | null;
  speed: number | null;
  totalRevenue?: number;
  driver?: {
    id: string;
    driverId: string;
    user: {
      name: string;
      phone: string | null;
    };
  } | null;
  _count?: {
    trips: number;
  };
}

interface TrucksTableProps {
  trucks: Truck[];
  onRefresh: () => void;
  canEdit: boolean;
}

const statusColors: Record<TruckStatus, string> = {
  ACTIVE: 'bg-green-500',
  IN_MAINTENANCE: 'bg-amber-500',
  IDLE: 'bg-gray-500',
  ON_TRIP: 'bg-blue-500',
};

export function TrucksTable({ trucks, onRefresh, canEdit }: TrucksTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTruck, setEditingTruck] = useState<Truck | null>(null);
  const [formData, setFormData] = useState({
    truckId: '',
    plateNumber: '',
    model: '',
    capacity: '',
    status: 'ACTIVE',
    fuelEfficiency: '',
    mileage: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredTrucks = trucks.filter((truck) => {
    const matchesSearch =
      truck.truckId.toLowerCase().includes(search.toLowerCase()) ||
      truck.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
      truck.model.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || truck.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenDialog = (truck?: Truck) => {
    if (truck) {
      setEditingTruck(truck);
      setFormData({
        truckId: truck.truckId,
        plateNumber: truck.plateNumber,
        model: truck.model,
        capacity: truck.capacity.toString(),
        status: truck.status,
        fuelEfficiency: truck.fuelEfficiency?.toString() || '',
        mileage: truck.mileage.toString(),
      });
    } else {
      setEditingTruck(null);
      setFormData({
        truckId: '',
        plateNumber: '',
        model: '',
        capacity: '',
        status: 'ACTIVE',
        fuelEfficiency: '',
        mileage: '0',
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const url = editingTruck ? `/api/trucks/${editingTruck.id}` : '/api/trucks';
      const method = editingTruck ? 'PUT' : 'POST';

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
        toast.success(editingTruck ? 'Truck updated successfully' : 'Truck created successfully');
        setIsDialogOpen(false);
        onRefresh();
      } else {
        toast.error(data.error || 'Failed to save truck');
      }
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this truck?')) return;

    try {
      const response = await fetch(`/api/trucks/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Truck deleted successfully');
        onRefresh();
      } else {
        toast.error(data.error || 'Failed to delete truck');
      }
    } catch {
      toast.error('An error occurred');
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          Trucks Management
          <Badge variant="secondary">{trucks.length}</Badge>
        </CardTitle>
        {canEdit && (
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="mr-2 h-4 w-4" />
            Add Truck
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search trucks..."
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
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="ON_TRIP">On Trip</SelectItem>
              <SelectItem value="IDLE">Idle</SelectItem>
              <SelectItem value="IN_MAINTENANCE">In Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Truck ID</TableHead>
                <TableHead>Plate Number</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Trips</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTrucks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    No trucks found
                  </TableCell>
                </TableRow>
              ) : (
                filteredTrucks.map((truck) => (
                  <TableRow key={truck.id}>
                    <TableCell className="font-medium">{truck.truckId}</TableCell>
                    <TableCell>{truck.plateNumber}</TableCell>
                    <TableCell>{truck.model}</TableCell>
                    <TableCell>{truck.capacity} tons</TableCell>
                    <TableCell>
                      <Badge className={`${statusColors[truck.status]} text-white`}>
                        {truck.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {truck.driver ? (
                        <div>
                          <p className="text-sm font-medium">{truck.driver.user.name}</p>
                          <p className="text-xs text-muted-foreground">{truck.driver.user.phone}</p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>{truck._count?.trips || 0}</TableCell>
                    <TableCell>
                      PKR {truck.totalRevenue?.toLocaleString() || 0}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {truck.latitude && truck.longitude && (
                          <Button variant="ghost" size="icon" title="View on Map">
                            <MapPin className="h-4 w-4" />
                          </Button>
                        )}
                        {canEdit && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenDialog(truck)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive"
                              onClick={() => handleDelete(truck.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingTruck ? 'Edit Truck' : 'Add New Truck'}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="truckId">Truck ID</Label>
                <Input
                  id="truckId"
                  value={formData.truckId}
                  onChange={(e) => setFormData({ ...formData, truckId: e.target.value })}
                  placeholder="TRK-001"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="plateNumber">Plate Number</Label>
                <Input
                  id="plateNumber"
                  value={formData.plateNumber}
                  onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value })}
                  placeholder="LEA-1234"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="model">Model</Label>
                <Input
                  id="model"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  placeholder="Hino 500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="capacity">Capacity (tons)</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    placeholder="15"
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
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="IDLE">Idle</SelectItem>
                      <SelectItem value="IN_MAINTENANCE">In Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="fuelEfficiency">Fuel Efficiency (km/L)</Label>
                  <Input
                    id="fuelEfficiency"
                    type="number"
                    step="0.1"
                    value={formData.fuelEfficiency}
                    onChange={(e) => setFormData({ ...formData, fuelEfficiency: e.target.value })}
                    placeholder="4.5"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="mileage">Mileage (km)</Label>
                  <Input
                    id="mileage"
                    type="number"
                    value={formData.mileage}
                    onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
                    placeholder="100000"
                  />
                </div>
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
