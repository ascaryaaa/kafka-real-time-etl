'use client';

import { useState, useEffect } from 'react';

interface FilteredMutation {
  id: string;
  rekening: string;
  amount: number;
  description: string;
  received_at: string;
  source_timestamp: string;
}

interface Stats {
  total: number;
  byRekening: Record<string, number>;
}

export default function DestinationDashboard() {
  const [mutations, setMutations] = useState<FilteredMutation[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, byRekening: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    
    // Auto-refresh every 2 seconds for real-time updates
    const interval = setInterval(fetchData, 2000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [mutationsResponse, statsResponse] = await Promise.all([
        fetch('/api/mutations'),
        fetch('/api/stats')
      ]);
      
      if (mutationsResponse.ok && statsResponse.ok) {
        const mutationsData = await mutationsResponse.json();
        const statsData = await statsResponse.json();
        
        setMutations(Array.isArray(mutationsData) ? mutationsData : []);
        setStats(statsData && typeof statsData === 'object' ? statsData : { total: 0, byRekening: {} });
      } else {
        console.error('Failed to fetch data');
        setMutations([]);
        setStats({ total: 0, byRekening: {} });
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setMutations([]);
      setStats({ total: 0, byRekening: {} });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Destination Database Dashboard
          </h1>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">Real-time updates</span>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Filtered Records</div>
          </div>
          
          {stats.byRekening && Object.entries(stats.byRekening).map(([rekening, count]) => (
            <div key={rekening} className="bg-white rounded-lg shadow p-6">
              <div className="text-2xl font-bold text-green-600">{count}</div>
              <div className="text-sm text-gray-600">Rekening {rekening}</div>
            </div>
          ))}
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold">Filtered Transactions ({mutations.length})</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rekening
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Received At
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {mutations.length > 0 && mutations.map((mutation) => (
                  <tr key={mutation.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {mutation.id.substring(0, 8)}...
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {mutation.rekening}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ${Number(mutation.amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {mutation.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(mutation.received_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {mutations.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-500">
                  No filtered data yet. Add some data in the source dashboard!
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}