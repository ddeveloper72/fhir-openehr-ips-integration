import axios, { AxiosError } from 'axios';
import { FHIR_API_URL } from './constants';
import type { FHIRPatient, FHIRBundle, FHIROperationOutcome } from '@/types/fhir';
import type { ApiError, ServerStatus } from '@/types/app';

const apiClient = axios.create({
  baseURL: FHIR_API_URL,
  headers: {
    'Content-Type': 'application/fhir+json',
    'Accept': 'application/fhir+json',
  },
});

// Error handler
function handleApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<FHIROperationOutcome>;
    
    if (axiosError.response?.data?.resourceType === 'OperationOutcome') {
      const outcome = axiosError.response.data;
      const firstIssue = outcome.issue[0];
      return {
        message: firstIssue.diagnostics || firstIssue.details?.text || 'API error occurred',
        statusCode: axiosError.response.status,
        details: JSON.stringify(outcome.issue, null, 2),
      };
    }
    
    return {
      message: axiosError.message,
      statusCode: axiosError.response?.status,
      details: axiosError.response?.statusText,
    };
  }
  
  return {
    message: error instanceof Error ? error.message : 'Unknown error occurred',
  };
}

// Patient operations
export async function createPatient(patient: Partial<FHIRPatient>): Promise<FHIRPatient> {
  try {
    const response = await apiClient.post<FHIRPatient>('/Patient', patient);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
}

export async function searchPatients(params: {
  name?: string;
  id?: string;
  _count?: number;
  _offset?: number;
}): Promise<FHIRBundle> {
  try {
    const response = await apiClient.get<FHIRBundle>('/Patient', { params });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
}

export async function getPatient(id: string): Promise<FHIRPatient> {
  try {
    const response = await apiClient.get<FHIRPatient>(`/Patient/${id}`);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
}

// Transform MedicationStatement to MedicationAdministration for openFHIR compatibility
// openFHIR's ACTION.medication mapper expects MedicationAdministration, not MedicationStatement
function transformMedicationStatementToAdministration(statement: any): any {
  const administration: any = {
    resourceType: 'MedicationAdministration',
    id: statement.id,
    meta: statement.meta,
    status: statement.status === 'active' ? 'in-progress' : 
            statement.status === 'completed' ? 'completed' :
            statement.status === 'stopped' ? 'stopped' :
            statement.status === 'entered-in-error' ? 'entered-in-error' : 'unknown',
    medicationCodeableConcept: statement.medicationCodeableConcept,
    medicationReference: statement.medicationReference,
    subject: statement.subject,
    context: statement.context,
    effectiveDateTime: statement.effectiveDateTime,
    effectivePeriod: statement.effectivePeriod,
    dateAsserted: statement.dateAsserted,
    informationSource: statement.informationSource,
    reasonCode: statement.reasonCode,
    reasonReference: statement.reasonReference,
    note: statement.note,
    dosage: statement.dosage,
  };

  // Map medication choice element
  if (statement.medicationCodeableConcept) {
    administration.medicationCodeableConcept = statement.medicationCodeableConcept;
  } else if (statement.medicationReference) {
    administration.medicationReference = statement.medicationReference;
  }

  return administration;
}

// Transform bundle to convert MedicationStatement resources to MedicationAdministration
function transformBundleForOpenFHIR(bundle: FHIRBundle): FHIRBundle {
  if (!bundle.entry) {
    return bundle;
  }

  const transformedBundle = {
    ...bundle,
    entry: bundle.entry.map((entry: any) => {
      if (entry.resource?.resourceType === 'MedicationStatement') {
        return {
          ...entry,
          resource: transformMedicationStatementToAdministration(entry.resource),
        };
      }
      return entry;
    }),
  };

  return transformedBundle;
}

// Bundle operations
export async function submitBundle(bundle: FHIRBundle): Promise<FHIRBundle> {
  try {
    // Transform MedicationStatement to MedicationAdministration for openFHIR compatibility
    const transformedBundle = transformBundleForOpenFHIR(bundle);
    const response = await apiClient.post<FHIRBundle>('/', transformedBundle);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
}

// Summary operations
export async function getPatientSummary(patientId: string): Promise<FHIRBundle> {
  try {
    const response = await apiClient.get<FHIRBundle>(`/Patient/${patientId}/$summary`);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
}

// Health check
export async function checkApiHealth(): Promise<boolean> {
  try {
    await apiClient.get('/metadata');
    return true;
  } catch {
    return false;
  }
}

// Detailed server status check
export async function checkServerStatus(): Promise<ServerStatus> {
  try {
    const response = await apiClient.get('/metadata', {
      timeout: 5000,
    });
    
    return {
      isAvailable: true,
      isLicenseValid: true,
      isInitializing: false,
      message: 'Server is operational',
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<FHIROperationOutcome>;
      
      // Check if it's a 423 Locked response (server initializing)
      if (axiosError.response?.status === 423) {
        const outcome = axiosError.response.data;
        const issue = outcome?.issue?.[0];
        
        if (issue?.code === 'lock-error') {
          return {
            isAvailable: true,
            isLicenseValid: true,
            isInitializing: true,
            message: issue.details?.text || 'Server is initializing. Please wait...',
            errorCode: 'INITIALIZING',
          };
        }
      }
      
      // Check for connection errors
      if (axiosError.code === 'ECONNREFUSED' || axiosError.code === 'ECONNABORTED') {
        return {
          isAvailable: false,
          isLicenseValid: false,
          isInitializing: false,
          message: 'Cannot connect to FHIR server. Please ensure the server is running.',
          errorCode: 'CONNECTION_ERROR',
        };
      }
      
      // Check for 500 errors that might indicate license issues
      if (axiosError.response?.status === 500) {
        return {
          isAvailable: true,
          isLicenseValid: false,
          isInitializing: false,
          message: 'Server error detected. This may indicate a license issue.',
          errorCode: 'SERVER_ERROR',
        };
      }
    }
    
    // Generic error
    return {
      isAvailable: false,
      isLicenseValid: false,
      isInitializing: false,
      message: 'Failed to connect to FHIR server',
      errorCode: 'UNKNOWN_ERROR',
    };
  }
}
