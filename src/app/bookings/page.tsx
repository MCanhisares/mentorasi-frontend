'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

interface Booking {
  id: string;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  meetLink?: string;
  expert: {
    title: string;
    user: {
      name: string;
      email: string;
    };
  };
  user?: {
    name: string;
    email: string;
  };
}

export default function BookingsPage() {
  const { token, user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/my`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setBookings(data);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, status: string) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        fetchBookings();
      }
    } catch (error) {
      console.error('Error updating booking:', error);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  const otherPerson = user?.role === 'EXPERT' ? 'user' : 'expert';

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">My Bookings</h1>

      {bookings.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500 mb-4">No bookings found.</p>
            <Button asChild>
              <a href="/experts">Browse Experts</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>
                      Meeting with {otherPerson === 'user' ? booking.user?.name : booking.expert.user.name}
                    </CardTitle>
                    <CardDescription>
                      {booking.expert.title}
                    </CardDescription>
                  </div>
                  <span className={`px-2 py-1 rounded text-sm font-medium ${
                    booking.status === 'SCHEDULED' ? 'bg-blue-100 text-blue-800' :
                    booking.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {booking.status}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p>
                    <strong>Date:</strong> {format(new Date(booking.startTime), 'MMMM d, yyyy')}
                  </p>
                  <p>
                    <strong>Time:</strong> {format(new Date(booking.startTime), 'h:mm a')} - {format(new Date(booking.endTime), 'h:mm a')}
                  </p>
                  <p>
                    <strong>Email:</strong> {otherPerson === 'user' ? booking.user?.email : booking.expert.user.email}
                  </p>
                  {booking.meetLink && (
                    <p>
                      <strong>Meeting Link:</strong>{' '}
                      <a href={booking.meetLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        Join Meeting
                      </a>
                    </p>
                  )}
                  {booking.notes && (
                    <p>
                      <strong>Notes:</strong> {booking.notes}
                    </p>
                  )}
                  
                  {booking.status === 'SCHEDULED' && (
                    <div className="flex space-x-2 mt-4">
                      {user?.role === 'EXPERT' && (
                        <Button
                          onClick={() => updateBookingStatus(booking.id, 'COMPLETED')}
                          variant="outline"
                          size="sm"
                        >
                          Mark Complete
                        </Button>
                      )}
                      <Button
                        onClick={() => updateBookingStatus(booking.id, 'CANCELLED')}
                        variant="destructive"
                        size="sm"
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}