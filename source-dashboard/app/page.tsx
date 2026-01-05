'use client';

import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

interface MutationRecord {
  id: string;
  rekening: string;
  amount: number;
  description: string;
  created_at: string;
}

export default function SourceDashboard() {
  const [mutations, setMutations] = useState<MutationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  
  // Form state
  const [selectedRekening, setSelectedRekening] = useState('A');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const rekeningOptions = ['A', 'B', 'C', 'D', 'E'];

  useEffect(() => {
    fetchMutations();
  }, []);

  const fetchMutations = async () => {
    try {
      const response = await fetch('/api/mutations');
      if (response.ok) {
        const data = await response.json();
        setMutations(Array.isArray(data) ? data : []);
      } else {
        console.error('Failed to fetch mutations:', response.statusText);
        setMutations([]);
      }
    } catch (error) {
      console.error('Failed to fetch mutations:', error);
      setMutations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMutation = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);

    try {
      const newMutation = {
        id: uuidv4(),
        rekening: selectedRekening,
        amount: parseFloat(amount) || 0,
        description: description || `Transaction for rekening ${selectedRekening}`,
      };

      const response = await fetch('/api/mutations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newMutation),
      });

      if (response.ok) {
        // Reset form
        setAmount('');
        setDescription('');
        
        // Refresh data
        await fetchMutations();
        
        alert('Data berhasil ditambahkan dan dikirim ke Kafka!');
      } else {
        throw new Error('Failed to add mutation');
      }
    } catch (error) {
      console.error('Failed to add mutation:', error);
      alert('Gagal menambahkan data');
    } finally {
      setAdding(false);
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
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Source Database Dashboard
        </h1>

        {/* Add New Data Form */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Add New Transaction</h2>
          
          <form onSubmit={handleAddMutation} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rekening
              </label>
              <select
                value={selectedRekening}
                onChange={(e) => setSelectedRekening(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {rekeningOptions.map((rek) => (
                  <option key={rek} value={rek}>
                    Rekening {rek}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Transaction description"
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={adding}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              >
                {adding ? 'Adding...' : 'Add Data'}
              </button>
            </div>
          </form>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold">All Transactions ({mutations.length})</h2>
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
                    Created At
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
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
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
                      {new Date(mutation.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {mutations.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-500">No transactions yet. Add some data above!</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}