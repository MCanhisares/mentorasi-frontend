'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function ExpertProfileContent() {
  const { user, token, isLoading: authLoading, updateUser } = useAuth();
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publicLink, setPublicLink] = useState<string | null>(null);
  const [calendarStatus, setCalendarStatus] = useState<{ connected: boolean } | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    bio: '',
    timezone: '',
    hourlyRate: '',
    avatarUrl: '',
  });

  useEffect(() => {
    // Wait for auth to load and token to be available
    if (authLoading) return;

    if (!token) {
      setIsLoading(false);
      return;
    }

    fetchProfile();
    fetchCalendarStatus();

    // Check for calendar connection result from URL params
    const calendarResult = searchParams.get('calendar');
    if (calendarResult === 'connected') {
      alert('Google Calendar connected successfully!');
      fetchCalendarStatus();
    } else if (calendarResult === 'error') {
      alert('Failed to connect Google Calendar. Please try again.');
    }
  }, [token, authLoading, searchParams]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/experts/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setProfile(data);
        setFormData({
          title: data.title,
          bio: data.bio || '',
          timezone: data.timezone,
          hourlyRate: data.hourlyRate?.toString() || '',
          avatarUrl: data.avatarUrl || '',
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCalendarStatus = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/google-calendar/status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCalendarStatus(data);
      }
    } catch (error) {
      console.error('Error fetching calendar status:', error);
    }
  };

  const connectGoogleCalendar = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/google-calendar/auth-url`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        window.location.href = data.authUrl;
      }
    } catch (error) {
      console.error('Error getting auth URL:', error);
    }
  };

  const disconnectGoogleCalendar = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/google-calendar/disconnect`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setCalendarStatus({ connected: false });
        alert('Google Calendar disconnected.');
      }
    } catch (error) {
      console.error('Error disconnecting calendar:', error);
    }
  };

  const generatePublicLink = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public-links/generate`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setPublicLink(data.publicLink);
      }
    } catch (error) {
      console.error('Error generating public link:', error);
    }
  };

  const toggleTransparentMode = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public-links/transparent-mode`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: !profile?.transparentMode }),
      });

      if (response.ok) {
        const data = await response.json();
        setProfile({ ...profile, transparentMode: data.transparentMode });
      }
    } catch (error) {
      console.error('Error toggling transparent mode:', error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Link copied to clipboard!');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload: any = {
      title: formData.title,
      bio: formData.bio,
      timezone: formData.timezone,
    };

    if (formData.hourlyRate) {
      payload.hourlyRate = parseFloat(formData.hourlyRate);
    }

    if (formData.avatarUrl) {
      payload.avatarUrl = formData.avatarUrl;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/experts/profile`, {
        method: profile ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        setProfile(data);
        setIsEditing(false);

        // Update user role to EXPERT if this was a new profile creation
        if (!profile && data.user) {
          updateUser(data.user);
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.message || 'Failed to save profile. Please try again.');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      setError('Failed to save profile. Please check your connection.');
    }
  };

  if (isLoading || authLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="container mx-auto py-8">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="py-8">
            <p className="text-center text-gray-600">Please log in to access your expert profile.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Expert Profile</CardTitle>
          <CardDescription>
            Manage your expert profile and availability settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
              {error}
            </div>
          )}
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Professional Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <textarea
                  id="bio"
                  className="w-full p-2 border rounded-md"
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Input
                  id="timezone"
                  value={formData.timezone}
                  onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
                <Input
                  id="hourlyRate"
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="avatarUrl">Avatar URL</Label>
                <Input
                  id="avatarUrl"
                  type="url"
                  value={formData.avatarUrl}
                  onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                />
              </div>
              <div className="flex space-x-2">
                <Button type="submit">Save Profile</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {profile ? (
                <>
                  <div>
                    <h3 className="font-semibold">Title</h3>
                    <p>{profile.title}</p>
                  </div>
                  {profile.bio && (
                    <div>
                      <h3 className="font-semibold">Bio</h3>
                      <p>{profile.bio}</p>
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold">Timezone</h3>
                    <p>{profile.timezone}</p>
                  </div>
                  {profile.hourlyRate && (
                    <div>
                      <h3 className="font-semibold">Hourly Rate</h3>
                      <p>${profile.hourlyRate}/hour</p>
                    </div>
                  )}
                  {profile.avatarUrl && (
                    <div>
                      <h3 className="font-semibold">Avatar</h3>
                      <img
                        src={profile.avatarUrl}
                        alt="Profile"
                        className="w-20 h-20 rounded-full"
                      />
                    </div>
                  )}
                </>
              ) : (
                <p>No profile created yet.</p>
              )}
              <Button onClick={() => setIsEditing(true)}>
                {profile ? 'Edit Profile' : 'Create Profile'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {profile && (
        <>
          {/* Google Calendar Integration */}
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Google Calendar Integration</CardTitle>
              <CardDescription>
                Connect your Google Calendar to automatically sync bookings and create Google Meet links
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Calendar Status</p>
                    <p className="text-sm text-gray-500">
                      {calendarStatus?.connected ? (
                        <span className="text-green-600">Connected</span>
                      ) : (
                        <span className="text-gray-500">Not connected</span>
                      )}
                    </p>
                  </div>
                  {calendarStatus?.connected ? (
                    <Button variant="outline" onClick={disconnectGoogleCalendar}>
                      Disconnect
                    </Button>
                  ) : (
                    <Button onClick={connectGoogleCalendar}>
                      Connect Google Calendar
                    </Button>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  When connected, bookings will automatically appear in your Google Calendar with Google Meet links.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Public Booking Link */}
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Public Booking Link</CardTitle>
              <CardDescription>
                Share this link for anyone to book mentoring sessions. Sessions are automatically assigned to available experts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Button onClick={generatePublicLink}>
                    Get Public Link
                  </Button>
                </div>

                {publicLink && (
                  <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-md">
                    <div className="flex items-center justify-between">
                      <code className="text-sm break-all dark:text-gray-200">{publicLink}</code>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(publicLink)}
                      >
                        Copy
                      </Button>
                    </div>
                  </div>
                )}

                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This is a shared booking page for all experts. Mentees see aggregate availability and are automatically matched with an available mentor when they book.
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function ExpertProfilePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ExpertProfileContent />
    </Suspense>
  );
}