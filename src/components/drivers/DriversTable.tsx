'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { Plus, Search, Edit, Trash2, Star, Phone, Truck } from 'lucide-react';
import { toast } from 'sonner';

interface Driver {
  id: string;
  driverId: string;
  licenseNumber: string;
  phone: string;
  address: string | null;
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
    phone: string | null;
  };
  truck?: {
    id: string;
    truckId: string;
    plateNumber: string;
    model: string;
  } | null;
  documents?: {
    id: string;
    type: string;
    expiryDate: Date;
  }[];
}

interface DriversTableProps {
  drivers: Driver[];
  onRefresh: () => void;
  canEdit: boolean;
}

export function DriversTable({ drivers, onRefresh, canEdit }: DriversTableProps) {
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    driverId: '',
    licenseNumber: '',
    address: '',
    dateOfBirth: '',
    password: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredDrivers = drivers.filter((driver) => {
    const matchesSearch =
      driver.driverId.toLowerCase().includes(search.toLowerCase()) ||
      driver.licenseNumber.toLowerCase().includes(search.toLowerCase()) ||
      driver.user.name.toLowerCase().includes(search.toLowerCase());
    const matchesAvailability =
      availabilityFilter === 'all' ||
      (availabilityFilter === 'available' && driver.isAvailable) ||
      (availabilityFilter === 'busy' && !driver.isAvailable);
    return matchesSearch && matchesAvailability;
  });

  const handleOpenDialog = (driver?: Driver) => {
    if (driver) {
      setEditingDriver(driver);
      setFormData({
        name: driver.user.name,
        email: driver.user.email,
        phone: driver.phone,
        driverId: driver.driverId,
        licenseNumber: driver.licenseNumber,
        address: driver.address || '',
        dateOfBirth: '',
        password: '',
      });
    } else {
      setEditingDriver(null);
      setFormData({
        name: '',
        email: '',
        phone: '',
        driverId: '',
        licenseNumber: '',
        address: '',
        dateOfBirth: '',
        password: '',
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const url = editingDriver ? `/api/drivers/${editingDriver.id}` : '/api/drivers';
      const method = editingDriver ? 'PUT' : 'POST';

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
        toast.success(editingDriver ? 'Driver updated successfully' : 'Driver created successfully');
        setIsDialogOpen(false);
        onRefresh();
      } else {
        toast.error(data.error || 'Failed to save driver');
      }
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this driver?')) return;

    try {
      const response = await fetch(`/api/drivers/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Driver deleted successfully');
        onRefresh();
      } else {
        toast.error(data.error || 'Failed to delete driver');
      }
    } catch {
      toast.error('An error occurred');
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          Drivers Management
          <Badge variant="secondary">{drivers.length}</Badge>
        </CardTitle>
        {canEdit && (
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="mr-2 h-4 w-4" />
            Add Driver
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search drivers..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={availabilityFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAvailabilityFilter('all')}
            >
              All
            </Button>
            <Button
              variant={availabilityFilter === 'available' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAvailabilityFilter('available')}
              className="bg-green-600 hover:bg-green-700"
            >
              Available
            </Button>
            <Button
              variant={availabilityFilter === 'busy' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAvailabilityFilter('busy')}
            >
              On Trip
            </Button>
          </div>
        </div>

        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Driver</TableHead>
                <TableHead>Driver ID</TableHead>
                <TableHead>License</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assigned Truck</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Trips</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDrivers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground">
                    No drivers found
                  </TableCell>
                </TableRow>
              ) : (
                filteredDrivers.map((driver) => (
                  <TableRow key={driver.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={driver.user.avatar || undefined} />
                          <AvatarFallback>
                            {driver.user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{driver.user.name}</p>
                          <p className="text-xs text-muted-foreground">{driver.user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{driver.driverId}</TableCell>
                    <TableCell>{driver.licenseNumber}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {driver.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={driver.isAvailable ? 'bg-green-500' : 'bg-amber-500'}
                      >
                        {driver.isAvailable ? 'Available' : 'On Trip'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {driver.truck ? (
                        <div className="flex items-center gap-1">
                          <Truck className="h-3 w-3" />
                          {driver.truck.plateNumber}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                        <span>{driver.rating.toFixed(1)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <span className="text-green-600">{driver.completedTrips}</span>
                        <span className="text-muted-foreground">/{driver.totalTrips}</span>
                        {driver.delayedTrips > 0 && (
                          <span className="text-red-600 ml-1">({driver.delayedTrips} delayed)</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {canEdit && (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDialog(driver)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => handleDelete(driver.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingDriver ? 'Edit Driver' : 'Add New Driver'}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
              <div className="grid gap-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="driver@example.com"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+92-300-1234567"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="driverId">Driver ID</Label>
                  <Input
                    id="driverId"
                    value={formData.driverId}
                    onChange={(e) => setFormData({ ...formData, driverId: e.target.value })}
                    placeholder="DRV-001"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="licenseNumber">License Number</Label>
                  <Input
                    id="licenseNumber"
                    value={formData.licenseNumber}
                    onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                    placeholder="LIC-12345"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Lahore, Pakistan"
                />
              </div>
              {!editingDriver && (
                <div className="grid gap-2">
                  <Label htmlFor="password">Password (default: driver123)</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Leave empty for default password"
                  />
                </div>
              )}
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
