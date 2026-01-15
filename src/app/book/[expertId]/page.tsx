'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format, addDays, setHours, setMinutes } from 'date-fns';

interface Expert {
  id: string;
  title: string;
  bio?: string;
  timezone: string;
  hourlyRate?: number;
  avatarUrl?: string;
  transparentMode?: boolean;
  user: {
    name: string;
    email?: string;
  };
  availabilities: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
}

interface TimeSlot {
  startTime: Date;
  endTime: Date;
}

export default function BookPage() {
  const params = useParams();
  const expertId = params.expertId as string;
  const [expert, setExpert] = useState<Expert | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    if (expertId) {
      fetchExpert();
    }
  }, [expertId]);

  useEffect(() => {
    if (selectedDate && expert) {
      fetchAvailableSlots();
    }
  }, [selectedDate, expert]);

  const fetchExpert = async () => {
    try {
      // Try the new public link endpoint first (uses publicLinkId)
      let response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public-links/book/${expertId}`);

      if (!response.ok) {
        // Fallback to expert ID lookup for backward compatibility
        response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/experts/${expertId}`);
      }

      if (response.ok) {
        const data = await response.json();
        setExpert(data);
      }
    } catch (error) {
      console.error('Error fetching expert:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAvailableSlots = async () => {
    if (!selectedDate || !expert) return;

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      // Use the actual expert ID for availability lookup
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/availability/expert/${expert.id}/slots?date=${dateStr}`);
      
      if (response.ok) {
        const data = await response.json();
        generateTimeSlots(data.availabilities, data.bookedTimeSlots);
      }
    } catch (error) {
      console.error('Error fetching available slots:', error);
    }
  };

  const generateTimeSlots = (availabilities: any[], bookedSlots: any[]) => {
    if (!selectedDate) return;

    const slots: TimeSlot[] = [];
    const dayOfWeek = selectedDate.getDay();

    const dayAvailabilities = availabilities.filter(avail => avail.dayOfWeek === dayOfWeek);

    for (const avail of dayAvailabilities) {
      const [startHour, startMin] = avail.startTime.split(':').map(Number);
      const [endHour, endMin] = avail.endTime.split(':').map(Number);

      let currentTime = setMinutes(setHours(selectedDate, startHour), startMin);
      const endTime = setMinutes(setHours(selectedDate, endHour), endMin);

      while (currentTime < endTime) {
        const slotEndTime = new Date(currentTime.getTime() + 60 * 60 * 1000); // 1 hour slots
        
        if (slotEndTime <= endTime) {
          const isBooked = bookedSlots.some(booked => {
            const bookedStart = new Date(booked.startTime);
            const bookedEnd = new Date(booked.endTime);
            return (currentTime >= bookedStart && currentTime < bookedEnd) ||
                   (slotEndTime > bookedStart && slotEndTime <= bookedEnd);
          });

          if (!isBooked && currentTime > new Date()) {
            slots.push({
              startTime: currentTime,
              endTime: slotEndTime,
            });
          }
        }

        currentTime = new Date(currentTime.getTime() + 60 * 60 * 1000);
      }
    }

    setAvailableSlots(slots);
  };

  const handleBooking = async () => {
    if (!selectedSlot || !expert) return;

    setIsBooking(true);
    
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          expertId: expert.id,
          startTime: selectedSlot.startTime.toISOString(),
          endTime: selectedSlot.endTime.toISOString(),
        }),
      });

      if (response.ok) {
        alert('Booking confirmed! Check your email for meeting details.');
        setSelectedSlot(null);
        fetchAvailableSlots();
      } else {
        alert('Booking failed. Please try again.');
      }
    } catch (error) {
      console.error('Error creating booking:', error);
      alert('Booking failed. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!expert) {
    return <div>Expert not found.</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>{expert.user.name}</CardTitle>
            <CardDescription>{expert.title}</CardDescription>
            {expert.transparentMode && (
              <span className="inline-block mt-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                Anonymous Booking
              </span>
            )}
          </CardHeader>
          <CardContent>
            {!expert.transparentMode && expert.avatarUrl && (
              <img
                src={expert.avatarUrl}
                alt={expert.user.name}
                className="w-24 h-24 rounded-full mb-4"
              />
            )}
            {expert.transparentMode ? (
              <p className="mb-4 text-gray-600">
                This expert has enabled anonymous booking. You will see their full profile after your session is confirmed.
              </p>
            ) : (
              expert.bio && <p className="mb-4">{expert.bio}</p>
            )}
            <p className="text-sm text-gray-600 mb-2">Timezone: {expert.timezone}</p>
            {expert.hourlyRate && (
              <p className="text-sm text-gray-600 mb-4">Rate: ${expert.hourlyRate}/hour</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Book a Meeting</CardTitle>
            <CardDescription>Select a date and time slot</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Select Date</Label>
                <Calendar
                  mode="single"
                  selected={selectedDate || undefined}
                  onSelect={(date) => {
                    setSelectedDate(date || null);
                    setSelectedSlot(null);
                  }}
                  disabled={(date) => date < new Date() || date > addDays(new Date(), 30)}
                  className="rounded-md border"
                />
              </div>

              {selectedDate && availableSlots.length > 0 && (
                <div>
                  <Label>Available Time Slots</Label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {availableSlots.map((slot, index) => (
                      <Button
                        key={index}
                        variant={selectedSlot === slot ? "default" : "outline"}
                        onClick={() => setSelectedSlot(slot)}
                        className="text-sm"
                      >
                        {format(slot.startTime, 'h:mm a')} - {format(slot.endTime, 'h:mm a')}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {selectedDate && availableSlots.length === 0 && (
                <p className="text-gray-500">No available slots for this date.</p>
              )}

              {selectedSlot && (
                <div className="space-y-2">
                  <Label>Selected Time</Label>
                  <p className="font-medium">
                    {format(selectedSlot.startTime, 'MMM d, yyyy h:mm a')} - 
                    {format(selectedSlot.endTime, 'h:mm a')}
                  </p>
                  <Button 
                    onClick={handleBooking} 
                    disabled={isBooking}
                    className="w-full"
                  >
                    {isBooking ? 'Booking...' : 'Confirm Booking'}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}