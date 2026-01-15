'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format, addDays } from 'date-fns';

interface TimeSlot {
  startTime: string;
  endTime: string;
  availableExperts: number;
}

interface SlotData {
  date: string;
  dayOfWeek: number;
  slots: TimeSlot[];
}

export default function GlobalBookPage() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [slotsData, setSlotsData] = useState<SlotData | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState('');
  const [guestName, setGuestName] = useState('');

  useEffect(() => {
    if (selectedDate) {
      fetchAvailableSlots();
    }
  }, [selectedDate]);

  const fetchAvailableSlots = async () => {
    if (!selectedDate) return;

    setIsLoading(true);
    setError(null);

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public-links/slots?date=${dateStr}`);

      if (response.ok) {
        const data = await response.json();
        // Filter out past slots
        const now = new Date();
        const filteredSlots = data.slots.filter((slot: TimeSlot) => {
          const slotTime = new Date(`${dateStr}T${slot.startTime}:00`);
          return slotTime > now;
        });
        setSlotsData({ ...data, slots: filteredSlots });
      } else {
        setError('Failed to fetch available slots');
      }
    } catch (error) {
      console.error('Error fetching available slots:', error);
      setError('Failed to fetch available slots');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBooking = async () => {
    if (!selectedSlot || !selectedDate) return;

    if (!guestEmail) {
      setError('Please enter your email address');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(guestEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsBooking(true);
    setError(null);

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      // Create UTC times to match server expectations
      const startTime = new Date(`${dateStr}T${selectedSlot.startTime}:00.000Z`);
      const endTime = new Date(`${dateStr}T${selectedSlot.endTime}:00.000Z`);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          guestEmail,
          guestName: guestName || undefined,
        }),
      });

      if (response.ok) {
        setBookingSuccess(true);
        setSelectedSlot(null);
        setGuestEmail('');
        setGuestName('');
        fetchAvailableSlots();
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.message || 'Booking failed. Please try again.');
      }
    } catch (error) {
      console.error('Error creating booking:', error);
      setError('Booking failed. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-2xl mx-auto">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">Book a Mentoring Session</CardTitle>
            <CardDescription className="dark:text-gray-300">
              Select an available time slot to book a session with one of our expert mentors
            </CardDescription>
          </CardHeader>
          <CardContent>
            {bookingSuccess && (
              <div className="mb-6 p-4 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-100 rounded-md">
                <h3 className="font-semibold">Booking Confirmed!</h3>
                <p className="text-sm mt-1">
                  Your session has been scheduled. You will receive meeting details via email.
                </p>
                <Button
                  className="mt-3"
                  variant="outline"
                  onClick={() => setBookingSuccess(false)}
                >
                  Book Another Session
                </Button>
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-100 rounded-md">
                {error}
              </div>
            )}

            {!bookingSuccess && (
              <div className="space-y-6">
                <div>
                  <Label className="dark:text-gray-200">Select Date</Label>
                  <Calendar
                    mode="single"
                    selected={selectedDate || undefined}
                    onSelect={(date) => {
                      setSelectedDate(date || null);
                      setSelectedSlot(null);
                    }}
                    disabled={(date) => date < new Date() || date > addDays(new Date(), 30)}
                    className="rounded-md border dark:border-gray-600 mt-2"
                  />
                </div>

                {selectedDate && isLoading && (
                  <div className="text-center py-4 dark:text-gray-300">
                    Loading available slots...
                  </div>
                )}

                {selectedDate && !isLoading && slotsData && slotsData.slots.length > 0 && (
                  <div>
                    <Label className="dark:text-gray-200">Available Time Slots</Label>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                      {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {slotsData.slots.map((slot, index) => (
                        <Button
                          key={index}
                          variant={selectedSlot === slot ? "default" : "outline"}
                          onClick={() => setSelectedSlot(slot)}
                          className="text-sm"
                        >
                          {slot.startTime} - {slot.endTime}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDate && !isLoading && slotsData && slotsData.slots.length === 0 && (
                  <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                    No available slots for this date. Please select another date.
                  </div>
                )}

                {selectedSlot && (
                  <div className="space-y-4 pt-4 border-t dark:border-gray-600">
                    <div>
                      <Label className="dark:text-gray-200">Selected Time</Label>
                      <p className="font-medium text-lg dark:text-white">
                        {format(selectedDate!, 'MMMM d, yyyy')} at {selectedSlot.startTime} - {selectedSlot.endTime}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="guestEmail" className="dark:text-gray-200">
                          Your Email <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="guestEmail"
                          type="email"
                          placeholder="your@email.com"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          className="mt-1"
                          required
                        />
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Calendar invite will be sent to this email
                        </p>
                      </div>

                      <div>
                        <Label htmlFor="guestName" className="dark:text-gray-200">
                          Your Name (optional)
                        </Label>
                        <Input
                          id="guestName"
                          type="text"
                          placeholder="Your name"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <Button
                      onClick={handleBooking}
                      disabled={isBooking || !guestEmail}
                      className="w-full"
                      size="lg"
                    >
                      {isBooking ? 'Booking...' : 'Confirm Booking'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>Sessions are 1 hour long. You will be automatically matched with an available mentor.</p>
        </div>
      </div>
    </div>
  );
}
