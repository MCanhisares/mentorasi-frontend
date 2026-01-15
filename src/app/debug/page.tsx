'use client';

import { useState, useEffect } from 'react';
import { debugLocalStorage } from '@/utils/storage-debug';

export default function DebugPage() {
  const [storageData, setStorageData] = useState<any>(null);

  useEffect(() => {
    // Only access localStorage on client side
    setStorageData({
      token: localStorage.getItem('token'),
      user: localStorage.getItem('user')
    });
  }, []);

  const handleDebug = () => {
    debugLocalStorage();
    setStorageData({
      token: localStorage.getItem('token'),
      user: localStorage.getItem('user')
    });
  };

  const handleClear = () => {
    localStorage.clear();
    console.log('LocalStorage cleared');
    setStorageData({
      token: null,
      user: null
    });
  };

  const handleSetTest = () => {
    const testUser = { id: 'test', email: 'test@test.com', name: 'Test User' };
    localStorage.setItem('user', JSON.stringify(testUser));
    localStorage.setItem('token', 'test-token');
    console.log('Test data set');
    debugLocalStorage();
    setStorageData({
      token: 'test-token',
      user: JSON.stringify(testUser)
    });
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">Debug Page</h1>
      
      <div className="space-y-4">
        <button 
          onClick={handleDebug}
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
          Debug LocalStorage
        </button>
        
        <button 
          onClick={handleClear}
          className="px-4 py-2 bg-red-500 text-white rounded ml-2"
        >
          Clear LocalStorage
        </button>
        
        <button 
          onClick={handleSetTest}
          className="px-4 py-2 bg-green-500 text-white rounded ml-2"
        >
          Set Test Data
        </button>
      </div>
      
      <div className="mt-8 p-4 bg-gray-100 rounded">
        <h2 className="font-bold mb-2">Current LocalStorage:</h2>
        <pre className="text-sm">
          {JSON.stringify(storageData, null, 2)}
        </pre>
      </div>
    </div>
  );
}