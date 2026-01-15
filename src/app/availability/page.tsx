'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Availability {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

const daysOfWeek = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

export default function AvailabilityPage() {
  const { token } = useAuth();
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAvailabilities();
  }, []);

  const fetchAvailabilities = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/availability/my`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAvailabilities(data);
      }
    } catch (error) {
      console.error('Error fetching availabilities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addAvailability = () => {
    setAvailabilities([...availabilities, {
      id: Date.now().toString(),
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '10:00',
    }]);
  };

  const removeAvailability = (id: string) => {
    setAvailabilities(availabilities.filter(avail => avail.id !== id));
  };

  const updateAvailability = (id: string, field: keyof Availability, value: any) => {
    setAvailabilities(availabilities.map(avail =>
      avail.id === id ? { ...avail, [field]: value } : avail
    ));
  };

  const saveAvailabilities = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/availability/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          availabilities: availabilities.map(({ id, ...avail }) => avail)
        }),
      });

      if (response.ok) {
        alert('Availabilities saved successfully!');
        fetchAvailabilities();
      }
    } catch (error) {
      console.error('Error saving availabilities:', error);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Manage Availability</CardTitle>
          <CardDescription>
            Set your available time slots for meetings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {availabilities.map((availability) => (
              <div key={availability.id} className="flex items-center space-x-2 p-4 border rounded-md">
                <div className="flex-1">
                  <Label>Day</Label>
                  <select
                    value={availability.dayOfWeek}
                    onChange={(e) => updateAvailability(availability.id, 'dayOfWeek', parseInt(e.target.value))}
                    className="w-full p-2 border rounded-md"
                  >
                    {daysOfWeek.map((day, index) => (
                      <option key={index} value={index}>{day}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Start Time</Label>
                  <Input
                    type="time"
                    value={availability.startTime}
                    onChange={(e) => updateAvailability(availability.id, 'startTime', e.target.value)}
                  />
                </div>
                <div>
                  <Label>End Time</Label>
                  <Input
                    type="time"
                    value={availability.endTime}
                    onChange={(e) => updateAvailability(availability.id, 'endTime', e.target.value)}
                  />
                </div>
                <Button
                  variant="destructive"
                  onClick={() => removeAvailability(availability.id)}
                  className="mt-6"
                >
                  Remove
                </Button>
              </div>
            ))}
            
            <div className="flex space-x-2">
              <Button onClick={addAvailability} variant="outline">
                Add Time Slot
              </Button>
              <Button onClick={saveAvailabilities}>
                Save All Availabilities
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}