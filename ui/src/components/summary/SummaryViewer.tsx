import React from 'react';
import { Tab } from '@headlessui/react';
import { clsx } from 'clsx';
import { AllergiesSection } from './AllergiesSection';
import { ConditionsSection } from './ConditionsSection';
import { MedicationsSection } from './MedicationsSection';
import { DevicesSection } from './DevicesSection';
import { JsonToggle } from './JsonToggle';
import { Button } from '@/components/ui/Button';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { extractResourcesFromBundle, downloadJson } from '@/lib/fhir-utils';
import type { 
  FHIRBundle, 
  FHIRAllergyIntolerance, 
  FHIRCondition, 
  FHIRMedicationStatement,
  FHIRMedicationAdministration,
  FHIRDeviceUseStatement,
  FHIRDevice
} from '@/types/fhir';

interface SummaryViewerProps {
  bundle: FHIRBundle;
  patientId?: string;
}

export function SummaryViewer({ bundle, patientId }: SummaryViewerProps) {
  const allergies = extractResourcesFromBundle<FHIRAllergyIntolerance>(bundle, 'AllergyIntolerance');
  const conditions = extractResourcesFromBundle<FHIRCondition>(bundle, 'Condition');
  // Try both MedicationStatement and MedicationAdministration (due to transformation workaround)
  const medicationStatements = extractResourcesFromBundle<FHIRMedicationStatement>(bundle, 'MedicationStatement');
  const medicationAdministrations = extractResourcesFromBundle<FHIRMedicationAdministration>(bundle, 'MedicationAdministration');
  const medications = [...medicationStatements, ...medicationAdministrations];
  const deviceUseStatements = extractResourcesFromBundle<FHIRDeviceUseStatement>(bundle, 'DeviceUseStatement');
  const devices = extractResourcesFromBundle<FHIRDevice>(bundle, 'Device');
  const resourceCounts = Object.entries((bundle.entry || []).reduce<Record<string, number>>((counts, entry) => {
    const resourceType = entry.resource?.resourceType;
    if (typeof resourceType === 'string') counts[resourceType] = (counts[resourceType] || 0) + 1;
    return counts;
  }, {})).sort(([first], [second]) => first.localeCompare(second));

  const handleExport = () => {
    const filename = patientId 
      ? `patient-${patientId}-summary.json` 
      : 'patient-summary.json';
    downloadJson(bundle, filename);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-900">Patient Summary</h2>
        <Button variant="outline" onClick={handleExport}>
          <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
          Export Summary
        </Button>
      </div>

      <p className="text-sm text-slate-600">This summary contains resources returned from the openEHR-backed service. Missing entries do not establish that no information exists in the original bundle.</p>

      <Tab.Group>
        <Tab.List className="flex flex-wrap gap-1 rounded-lg bg-primary-100 p-1">
          {['Allergies', 'Conditions', 'Medications', 'Devices', 'All resources'].map((category) => (
            <Tab
              key={category}
              className={({ selected }) =>
                clsx(
                  'flex-1 min-w-[8rem] rounded-lg py-2.5 text-sm font-medium leading-5',
                  'ring-white ring-opacity-60 ring-offset-2 ring-offset-primary-400 focus:outline-none focus:ring-2',
                  selected
                    ? 'bg-white text-primary-700 shadow'
                    : 'text-primary-600 hover:bg-white/[0.12] hover:text-primary-800'
                )
              }
            >
              {category}
            </Tab>
          ))}
        </Tab.List>
        <Tab.Panels className="mt-6">
          <Tab.Panel>
            <AllergiesSection allergies={allergies} />
          </Tab.Panel>
          <Tab.Panel>
            <ConditionsSection conditions={conditions} />
          </Tab.Panel>
          <Tab.Panel>
            <MedicationsSection medications={medications} />
          </Tab.Panel>
          <Tab.Panel>
            <DevicesSection 
              deviceUseStatements={deviceUseStatements} 
              devices={devices} 
            />
          </Tab.Panel>
          <Tab.Panel className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">Returned FHIR resources</h3>
            {resourceCounts.length ? (
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {resourceCounts.map(([resourceType, count]) => (
                  <li key={resourceType} className="flex justify-between gap-4 py-2 text-sm">
                    <span>{resourceType}</span><span>{count}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-slate-600">No resources were returned.</p>}
            <JsonToggle data={bundle} label="View returned FHIR bundle" />
          </Tab.Panel>
        </Tab.Panels>
      </Tab.Group>
    </div>
  );
}
