import React, { useState, useEffect } from 'react';
import { PatientSearch } from './PatientSearch';
import { PatientList } from './PatientList';
import type { FHIRPatient } from '@/types/fhir';

export function PatientSearchAndList() {
  const [searchResults, setSearchResults] = useState<FHIRPatient[] | undefined>(undefined);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearchResults = (patients: FHIRPatient[]) => {
    setSearchResults(patients);
    setHasSearched(true);
  };

  return (
    <div className="space-y-6">
      <PatientSearch onResults={handleSearchResults} />
      
      {hasSearched && searchResults && searchResults.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-900 text-sm font-medium">No patients found</p>
          <p className="text-yellow-700 text-xs mt-1">Try a different search term or browse all patients below</p>
        </div>
      )}
      
      <div>
        {hasSearched && searchResults ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-slate-600">
                Found {searchResults.length} patient{searchResults.length !== 1 ? 's' : ''}
              </p>
              <button
                onClick={() => {
                  setSearchResults(undefined);
                  setHasSearched(false);
                }}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                Clear search
              </button>
            </div>
            <PatientList patients={searchResults} />
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">All Patients</h2>
            <PatientList />
          </>
        )}
      </div>
    </div>
  );
}
