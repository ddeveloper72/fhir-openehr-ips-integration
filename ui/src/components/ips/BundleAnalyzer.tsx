import React from 'react';
import { 
  UserIcon, 
  DocumentTextIcon, 
  BeakerIcon, 
  ClipboardDocumentListIcon,
  HeartIcon,
  WrenchScrewdriverIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import type { FHIRBundle } from '@/types/fhir';

interface BundleAnalyzerProps {
  bundle: FHIRBundle;
  patientId?: string;
}

interface BundleAnalysis {
  hasPatient: boolean;
  patientName?: string;
  patientReference?: string;
  compositionCount: number;
  allergyCount: number;
  conditionCount: number;
  medicationCount: number;
  deviceCount: number;
  totalResources: number;
  resourceTypes: string[];
  resourceTypeCounts: Record<string, number>;
}

export function BundleAnalyzer({ bundle, patientId }: BundleAnalyzerProps) {
  const analysis = React.useMemo(() => analyzeBundle(bundle), [bundle]);

  const getStatusIcon = () => {
    if (patientId) {
      return <CheckCircleIcon className="w-6 h-6 text-green-600" />;
    }
    if (analysis.hasPatient) {
      return <InformationCircleIcon className="w-6 h-6 text-blue-600" />;
    }
    return <ExclamationTriangleIcon className="w-6 h-6 text-yellow-600" />;
  };

  const getStatusColor = () => {
    if (patientId) return 'green';
    if (analysis.hasPatient) return 'blue';
    return 'yellow';
  };

  const statusColor = getStatusColor();

  return (
    <div className="bg-white rounded-lg shadow-md border border-slate-200 p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        {getStatusIcon()}
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-slate-900">Bundle Analysis</h3>
          <p className="text-sm text-slate-600 mt-1">
            Found {analysis.totalResources} resources in this IPS Bundle
          </p>
        </div>
      </div>

      {/* Resource Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <ResourceCard
          icon={<UserIcon className="w-5 h-5" />}
          label="Patient"
          count={analysis.hasPatient ? 1 : 0}
          color={analysis.hasPatient ? 'green' : 'gray'}
        />
        <ResourceCard
          icon={<DocumentTextIcon className="w-5 h-5" />}
          label="Composition"
          count={analysis.compositionCount}
          color="blue"
        />
        <ResourceCard
          icon={<BeakerIcon className="w-5 h-5" />}
          label="Allergies"
          count={analysis.allergyCount}
          color="orange"
        />
        <ResourceCard
          icon={<ClipboardDocumentListIcon className="w-5 h-5" />}
          label="Conditions"
          count={analysis.conditionCount}
          color="purple"
        />
        <ResourceCard
          icon={<HeartIcon className="w-5 h-5" />}
          label="Medications"
          count={analysis.medicationCount}
          color="red"
        />
        <ResourceCard
          icon={<WrenchScrewdriverIcon className="w-5 h-5" />}
          label="Devices"
          count={analysis.deviceCount}
          color="indigo"
        />
      </div>

      {analysis.medicationCount > 0 && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded p-3">
          This bundle contains {analysis.medicationCount} medication statement or request resource(s). The current mapping does not reliably store these entries.
        </p>
      )}

      {/* Patient Information */}
      {analysis.hasPatient && (
        <div className={`bg-${statusColor}-50 border border-${statusColor}-200 rounded-lg p-4`}>
          <div className="flex items-start gap-2">
            <UserIcon className={`w-5 h-5 text-${statusColor}-600 flex-shrink-0 mt-0.5`} />
            <div className="flex-1">
              <p className={`text-sm font-semibold text-${statusColor}-900`}>
                Patient Resource Found
              </p>
              {analysis.patientName && (
                <p className={`text-xs text-${statusColor}-800 mt-1`}>
                  Name: <span className="font-medium">{analysis.patientName}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reference Information */}
      {analysis.patientReference && (
        <div className={`bg-${statusColor}-50 border border-${statusColor}-200 rounded-lg p-4`}>
          <div className="flex items-start gap-2">
            <DocumentTextIcon className={`w-5 h-5 text-${statusColor}-600 flex-shrink-0 mt-0.5`} />
            <div className="flex-1">
              <p className={`text-sm font-semibold text-${statusColor}-900`}>
                Patient Reference in Composition
              </p>
              <p className={`text-xs text-${statusColor}-800 mt-1 font-mono`}>
                {analysis.patientReference}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Workflow Guide */}
      <div className="border-t border-slate-200 pt-4">
        <h4 className="text-sm font-semibold text-slate-900 mb-3">
          📋 What happens next:
        </h4>
        
        {patientId ? (
          // Patient ID provided - ready to submit
          <div className="space-y-3">
            <WorkflowStep
              step={1}
              status="complete"
              title="Patient Selected"
              description={`Bundle will be submitted for Patient ID: ${patientId}`}
            />
            <WorkflowStep
              step={2}
              status="ready"
              title="Ready to Submit"
              description="Click 'Submit Bundle' below to upload this IPS bundle to the FHIR server"
            />
            <WorkflowStep
              step={3}
              status="pending"
              title="View Summary"
              description="After submission, you'll be redirected to view the patient's IPS summary"
            />
          </div>
        ) : analysis.hasPatient ? (
          // Bundle contains patient - can auto-create
          <div className="space-y-3">
            <WorkflowStep
              step={1}
              status="ready"
              title="Create Patient"
              description="Click 'Create Patient & Submit' to automatically create the patient from the bundle"
            />
            <WorkflowStep
              step={2}
              status="pending"
              title="Submit Bundle"
              description="After patient creation, the bundle will be automatically submitted"
            />
            <WorkflowStep
              step={3}
              status="pending"
              title="View Summary"
              description="You'll be redirected to view the patient's IPS summary"
            />
          </div>
        ) : (
          // No patient - need to create one first
          <div className="space-y-3">
            <WorkflowStep
              step={1}
              status="warning"
              title="Create Patient First"
              description={
                <span>
                  Select an existing patient for this bundle before submitting.
                  <a href="/patients/new" className="text-primary-600 hover:text-primary-700 underline ml-1 font-medium">
                    Create a patient
                  </a> first.
                </span>
              }
            />
            <WorkflowStep
              step={2}
              status="pending"
              title="Return with Patient ID"
              description="Come back to this page with the URL: /bundles/upload?patientId=YOUR_PATIENT_ID"
            />
            <WorkflowStep
              step={3}
              status="pending"
              title="Submit Bundle"
              description="The system will automatically update the patient reference and submit"
            />
          </div>
        )}
      </div>

      {/* All Resource Types */}
      {analysis.resourceTypes.length > 0 && (
        <details className="border-t border-slate-200 pt-4">
          <summary className="text-sm font-medium text-slate-700 cursor-pointer hover:text-slate-900">
            View all resource types ({analysis.resourceTypes.length})
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {analysis.resourceTypes.map((type) => (
              <span
                key={type}
                className="px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded"
              >
                {type}: {analysis.resourceTypeCounts[type]}
              </span>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function ResourceCard({ 
  icon, 
  label, 
  count, 
  color 
}: { 
  icon: React.ReactNode; 
  label: string; 
  count: number;
  color: string;
}) {
  const colorClasses = {
    green: 'bg-green-50 text-green-700 border-green-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    gray: 'bg-slate-50 text-slate-400 border-slate-200',
  };

  return (
    <div className={`border rounded-lg p-3 ${colorClasses[color as keyof typeof colorClasses]}`}>
      <div className="flex items-center gap-2">
        {icon}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate">{label}</p>
          <p className="text-lg font-bold">{count}</p>
        </div>
      </div>
    </div>
  );
}

function WorkflowStep({
  step,
  status,
  title,
  description
}: {
  step: number;
  status: 'complete' | 'ready' | 'warning' | 'pending';
  title: string;
  description: React.ReactNode;
}) {
  const statusColors = {
    complete: 'bg-green-100 text-green-700 border-green-300',
    ready: 'bg-blue-100 text-blue-700 border-blue-300',
    warning: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    pending: 'bg-slate-100 text-slate-400 border-slate-300',
  };

  const icons = {
    complete: '✓',
    ready: '▶',
    warning: '⚠',
    pending: '○',
  };

  return (
    <div className="flex items-start gap-3">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold border-2 flex-shrink-0 ${statusColors[status]}`}>
        {icons[status]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="text-xs text-slate-600 mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function analyzeBundle(bundle: FHIRBundle): BundleAnalysis {
  const entries = bundle.entry || [];
  
  const patientEntry = entries.find(e => e.resource?.resourceType === 'Patient');
  const compositionEntry = entries.find(e => e.resource?.resourceType === 'Composition');
  
  const patientName = patientEntry?.resource?.name?.[0]
    ? `${patientEntry.resource.name[0].given?.join(' ') || ''} ${patientEntry.resource.name[0].family || ''}`.trim()
    : undefined;

  const patientReference = compositionEntry?.resource?.subject?.reference;

  const resourceTypeCounts = entries.reduce((acc, entry) => {
    const type = entry.resource?.resourceType;
    if (type) {
      acc[type] = (acc[type] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  return {
    hasPatient: !!patientEntry,
    patientName,
    patientReference,
    compositionCount: resourceTypeCounts['Composition'] || 0,
    allergyCount: resourceTypeCounts['AllergyIntolerance'] || 0,
    conditionCount: resourceTypeCounts['Condition'] || 0,
    medicationCount: (resourceTypeCounts['MedicationStatement'] || 0) + (resourceTypeCounts['MedicationRequest'] || 0),
    deviceCount: resourceTypeCounts['DeviceUseStatement'] || 0,
    totalResources: entries.length,
    resourceTypes: Object.keys(resourceTypeCounts).sort(),
    resourceTypeCounts,
  };
}
