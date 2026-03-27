'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Truck,
  Users,
  Route,
  Package,
  Map,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Gauge,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useState } from 'react';
import { Role } from '@/types';

interface SidebarProps {
  role: Role;
  onLogout: () => void;
}

const navItems = {
  ADMIN: [
    { href: '/', label: 'Dashboard', icon: Gauge },
    { href: '/?tab=trucks', label: 'Trucks', icon: Truck },
    { href: '/?tab=drivers', label: 'Drivers', icon: Users },
    { href: '/?tab=trips', label: 'Trips', icon: Route },
    { href: '/?tab=orders', label: 'Orders', icon: Package },
    { href: '/?tab=tracking', label: 'Live Tracking', icon: Map },
    { href: '/?tab=analytics', label: 'Analytics', icon: BarChart3 },
    { href: '/?tab=alerts', label: 'Alerts', icon: Bell },
    { href: '/?tab=settings', label: 'Settings', icon: Settings },
  ],
  DISPATCHER: [
    { href: '/', label: 'Dashboard', icon: Gauge },
    { href: '/?tab=trucks', label: 'Trucks', icon: Truck },
    { href: '/?tab=drivers', label: 'Drivers', icon: Users },
    { href: '/?tab=trips', label: 'Trips', icon: Route },
    { href: '/?tab=orders', label: 'Orders', icon: Package },
    { href: '/?tab=tracking', label: 'Live Tracking', icon: Map },
  ],
  DRIVER: [
    { href: '/', label: 'Dashboard', icon: Gauge },
    { href: '/?tab=my-trips', label: 'My Trips', icon: Route },
    { href: '/?tab=tracking', label: 'Tracking', icon: Map },
  ],
};

export function Sidebar({ role, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const items = navItems[role] || navItems.DRIVER;

  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/' && !new URLSearchParams(window.location.search).get('tab');
    }
    return pathname === '/' && window.location.search.includes(href.split('=')[1]);
  };

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-screen w-64 border-r bg-background transition-transform lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center border-b px-6">
            <Truck className="h-6 w-6 text-primary mr-2" />
            <span className="font-bold text-lg">Younas Transport</span>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 px-3 py-4">
            <nav className="space-y-2">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive(item.href)
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </ScrollArea>

          {/* Logout */}
          <div className="border-t p-4">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
              onClick={onLogout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
