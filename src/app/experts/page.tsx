'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Expert {
  id: string;
  title: string;
  bio?: string;
  timezone: string;
  hourlyRate?: number;
  avatarUrl?: string;
  user: {
    name: string;
    email: string;
  };
}

export default function ExpertsPage() {
  const [experts, setExperts] = useState<Expert[]>([]);
  const [filteredExperts, setFilteredExperts] = useState<Expert[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchExperts();
  }, []);

  useEffect(() => {
    const filtered = experts.filter(expert =>
      expert.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (expert.bio && expert.bio.toLowerCase().includes(searchTerm.toLowerCase()))
    );
    setFilteredExperts(filtered);
  }, [searchTerm, experts]);

  const fetchExperts = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/experts`);
      if (response.ok) {
        const data = await response.json();
        setExperts(data);
        setFilteredExperts(data);
      }
    } catch (error) {
      console.error('Error fetching experts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <div className="container mx-auto py-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-4">Find Experts</h1>
        <p className="text-gray-600 mb-6">Connect with verified experts for personalized guidance</p>
        
        <div className="max-w-md mx-auto">
          <Label htmlFor="search" className="sr-only">Search experts</Label>
          <Input
            id="search"
            type="text"
            placeholder="Search by name, title, or expertise..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      {filteredExperts.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">
            {searchTerm ? 'No experts found matching your search.' : 'No experts available at the moment.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExperts.map((expert) => (
            <Card key={expert.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center space-x-4">
                  {expert.avatarUrl ? (
                    <img
                      src={expert.avatarUrl}
                      alt={expert.user.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                      <span className="text-xl font-semibold text-gray-600">
                        {expert.user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-lg">{expert.user.name}</CardTitle>
                    <CardDescription>{expert.title}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {expert.bio && (
                  <p className="text-gray-600 mb-4 line-clamp-3">{expert.bio}</p>
                )}
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-gray-500">
                    <strong>Timezone:</strong> {expert.timezone}
                  </p>
                  {expert.hourlyRate && (
                    <p className="text-sm text-gray-500">
                      <strong>Rate:</strong> ${expert.hourlyRate}/hour
                    </p>
                  )}
                </div>
                <Button asChild className="w-full">
                  <a href={`/book/${expert.id}`}>Book Meeting</a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}