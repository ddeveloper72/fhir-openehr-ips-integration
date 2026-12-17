import React, { useCallback, useEffect, useState } from 'react';
import { ArrowPathIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface Composition {
  uid: string;
  name: string;
  date: string | null;
}

interface PatientCompositionsProps {
  readonly patientId: string;
}

export function PatientCompositions({ patientId }: PatientCompositionsProps): React.JSX.Element {
  const [compositions, setCompositions] = useState<Composition[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [selected, setSelected] = useState<Composition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const endpoint = `/api/patients/${encodeURIComponent(patientId)}/compositions`;

  const loadCompositions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(endpoint, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load stored bundles.');
      setCompositions(data.compositions);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load stored bundles.');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void loadCompositions();
  }, [loadCompositions]);

  async function deleteComposition() {
    if (!selected || deleting) return;
    setDeleting(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: selected.uid }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Unable to delete the stored bundle.');
      }
      setCompositions((current) => current.filter((composition) => composition.uid !== selected.uid));
      setSelected(null);
      setMessage('Stored bundle deleted. The patient record was not deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete the stored bundle.');
      setSelected(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="border-t border-slate-200 pt-6" aria-labelledby="stored-bundles-title">
      <div className="flex items-center justify-between gap-4">
        <h2 id="stored-bundles-title" className="text-xl font-semibold text-slate-900">Stored IPS bundles</h2>
        <button type="button" title="Refresh stored bundles" aria-label="Refresh stored bundles" onClick={() => void loadCompositions()} disabled={loading || deleting} className="p-2 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-50">
          <ArrowPathIcon className="h-5 w-5" />
        </button>
      </div>
      {message && <p role="status" className="mt-3 text-sm text-green-700">{message}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="mt-3 text-sm text-slate-600">Loading stored bundles...</p> : !error && compositions.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">No stored IPS compositions were found.</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
          {compositions.map((composition) => (
            <li key={composition.uid} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{composition.name}</p>
                {composition.date && <p className="text-sm text-slate-600">{composition.date}</p>}
                <p className="mt-1 break-all font-mono text-xs text-slate-500">{composition.uid}</p>
              </div>
              <button type="button" title="Delete this stored bundle" aria-label={`Delete stored bundle ${composition.uid}`} onClick={() => setSelected(composition)} disabled={deleting} className="shrink-0 rounded p-2 text-red-700 hover:bg-red-50 disabled:opacity-50">
                <TrashIcon className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal isOpen={selected !== null} onClose={() => { if (!deleting) setSelected(null); }} title="Delete stored bundle?">
        <p className="text-sm text-slate-700">This removes the selected IPS composition from the current patient summary. The patient and other compositions are not deleted. openEHR version history remains, but this action cannot be undone in this app.</p>
        {selected && <p className="mt-3 break-all font-mono text-xs text-slate-600">{selected.uid}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="outline" disabled={deleting} onClick={() => setSelected(null)}>Cancel</Button>
          <Button type="button" variant="error" disabled={deleting} onClick={() => void deleteComposition()}>
            <TrashIcon className="mr-2 h-4 w-4" />{deleting ? 'Deleting...' : 'Delete bundle'}
          </Button>
        </div>
      </Modal>
    </section>
  );
}