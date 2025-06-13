'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut, User } from 'lucide-react';
import toast from 'react-hot-toast';

interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
}

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();
  }, [pathname]);

  const checkSession = async () => {
    try {
      const response = await fetch('/api/auth/session');
      const data = await response.json();
      setUser(data.user);
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (response.ok) {
        setUser(null);
        toast.success('Logged out successfully');
        router.push('/');
      }
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  const isPublicRoute = ['/', '/login'].includes(pathname);

  return (
    <>
      <div className="hidden md:flex items-center gap-8">
        {!isPublicRoute && (
          <>
            <Link href="/shifts" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
              Shifts
            </Link>
            <Link href="/preferences" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
              Preferences
            </Link>
            <Link href="/schedule" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
              Schedule
            </Link>
            <Link href="/reports" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
              Reports
            </Link>
            {user?.isAdmin && (
              <Link href="/admin" className="text-gray-700 hover:text-orange-600 transition-colors font-medium">
                Admin
              </Link>
            )}
          </>
        )}
      </div>

      <div className="flex items-center gap-4">
        {!loading && (
          <>
            {user ? (
              <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-gray-600" />
                  <span className="text-gray-700">{user.name || user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn btn-ghost flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            ) : (
              <Link href="/login" className="btn btn-primary">
                Sign In
              </Link>
            )}
          </>
        )}
      </div>
    </>
  );
}