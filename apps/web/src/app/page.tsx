'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function Home() {
  const [partyId, setPartyId] = useState('party_123');
  const [payload, setPayload] = useState('{\n  "amount": 100,\n  "currency": "AED"\n}');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [decrypted, setDecrypted] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleEncrypt = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setDecrypted(null);
    try {
      const parsedPayload = JSON.parse(payload);
      const res = await fetch(`${API_URL}/tx/encrypt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partyId,
          payload: parsedPayload
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Encryption failed');
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFetch = async () => {
    if (!result?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/tx/${result.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Fetch failed');
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDecrypt = async () => {
    if (!result?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/tx/${result.id}/decrypt`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Decryption failed');
      setDecrypted(data.payload);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-200 p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight text-white">
            Secure Transactions <span className="text-indigo-500">Service</span>
          </h1>
          <p className="text-slate-400">Envelope Encryption (AES-256-GCM) with Global Key Management</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Input Section */}
          <section className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6">
            <h2 className="text-xl font-semibold text-white">New Transaction</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Party ID</label>
                <input
                  type="text"
                  value={partyId}
                  onChange={(e) => setPartyId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">JSON Payload</label>
                <textarea
                  value={payload}
                  onChange={(e) => setPayload(e.target.value)}
                  rows={6}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-sm"
                />
              </div>

              <button
                onClick={handleEncrypt}
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition-all shadow-lg active:scale-95 disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Encrypt & Save'}
              </button>
            </div>
          </section>

          {/* Result Section */}
          <section className="space-y-8">
            {error && (
              <div className="bg-red-900/20 border border-red-800 text-red-400 p-4 rounded-xl text-sm">
                <strong>Error:</strong> {error}
              </div>
            )}

            {result && (
              <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-white">Stored Record</h2>
                  <div className="flex space-x-2">
                    <button
                      onClick={handleFetch}
                      className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded-full transition-colors"
                    >
                      Fetch Freshly
                    </button>
                    <button
                      onClick={handleDecrypt}
                      className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded-full transition-colors"
                    >
                      Decrypt
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Record ID</span>
                    <span className="text-indigo-400 font-mono">{result.id}</span>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 h-64 overflow-y-auto font-mono text-xs">
                    <pre>{JSON.stringify(result, null, 2)}</pre>
                  </div>
                </div>
              </div>
            )}

            {decrypted && (
              <div className="bg-emerald-900/10 border border-emerald-800/50 p-6 rounded-2xl shadow-xl space-y-4 animate-in zoom-in duration-300">
                <h2 className="text-xl font-semibold text-emerald-400 flex items-center">
                  <span className="mr-2">✓</span> Original Payload
                </h2>
                <div className="bg-slate-950 p-4 rounded-xl border border-emerald-800/30 font-mono text-sm text-emerald-100">
                  <pre>{JSON.stringify(decrypted, null, 2)}</pre>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
