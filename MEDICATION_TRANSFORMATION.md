# MedicationStatement Transformation - Implementation Notes

## Overview

This document describes the workaround implemented to handle the incompatibility between IPS Bundles (which use MedicationStatement) and openFHIR's ACTION.medication mapper (which expects MedicationAdministration).

## Problem Statement

The International Patient Summary (IPS) specification uses `MedicationStatement` resources for the Medication List section. However, openFHIR v2.2.3's ACTION.medication.v1 mapper only supports `MedicationAdministration` resources, based on the FHIRConnect mapping library.

### Resource Type Difference

- **MedicationStatement**: Records that a patient is taking or has taken a medication
  - Status values: active, completed, entered-in-error, intended, stopped, on-hold, unknown, not-taken
  - Represents patient/clinician assertion of medication use
  - Used in: IPS Medication Summary section

- **MedicationAdministration**: Records the actual administration of a medication
  - Status values: in-progress, not-done, on-hold, completed, entered-in-error, stopped, unknown
  - Represents actual medication administration event
  - Used in: Detailed medication administration records

## Solution Implemented

### Client-Side Transformation

A transformation function was added to the UI's FHIR client (`ui/src/lib/fhir-client.ts`) that automatically converts MedicationStatement resources to MedicationAdministration before bundle submission.

### Transformation Logic

```typescript
function transformMedicationStatementToAdministration(statement: any): any {
  const administration = {
    resourceType: 'MedicationAdministration',
    id: statement.id,
    meta: statement.meta,
    
    // Status mapping
    status: statement.status === 'active' ? 'in-progress' : 
            statement.status === 'completed' ? 'completed' :
            statement.status === 'stopped' ? 'stopped' :
            statement.status === 'entered-in-error' ? 'entered-in-error' : 'unknown',
    
    // Preserved fields
    medicationCodeableConcept: statement.medicationCodeableConcept,
    medicationReference: statement.medicationReference,
    subject: statement.subject,
    context: statement.context,
    effectiveDateTime: statement.effectiveDateTime,
    effectivePeriod: statement.effectivePeriod,
    reasonCode: statement.reasonCode,
    reasonReference: statement.reasonReference,
    note: statement.note,
    dosage: statement.dosage,
  };
  
  return administration;
}
```

### Status Mapping

| MedicationStatement Status | MedicationAdministration Status | Notes |
|---------------------------|--------------------------------|-------|
| active | in-progress | Ongoing medication |
| completed | completed | Medication course finished |
| stopped | stopped | Medication discontinued |
| entered-in-error | entered-in-error | Data entry error |
| intended | in-progress | Planned medication treated as active |
| on-hold | on-hold | Temporarily suspended |
| not-taken | not-done | Not actually taken |
| unknown | unknown | Status unclear |

## Limitations

1. **Semantic Mismatch**: MedicationStatement and MedicationAdministration represent different concepts. This transformation loses some semantic precision.

2. **Lost Information**: Some MedicationStatement-specific fields are not mapped:
   - `statusReason`: Why medication was stopped/held
   - `category`: Setting where medication is taken (inpatient/outpatient/community)
   - `informationSource`: Who provided the information
   - `derivedFrom`: Supporting documentation

3. **One-Way Transformation**: This is a client-side workaround. The openEHR CDR will store the data as ACTION.medication, but retrieval will return MedicationAdministration, not the original MedicationStatement.

## Testing

A test script is provided: `test_medication_transformation.ps1`

Run the test:
```powershell
.\test_medication_transformation.ps1
```

The test verifies:
1. MedicationStatement resources in the input bundle
2. Successful transformation and submission
3. MedicationAdministration resources in the output
4. Medications appear in patient summary

## Future Improvements

### Short-term
- Add logging to track transformations
- Include transformation metadata in resource meta field
- Add validation warnings for lost information

### Long-term (requires openFHIR changes)
- Native MedicationStatement support in openFHIR
- Separate ACTION mapper for MedicationStatement
- Proper ISM transition mapping for MedicationStatement workflow states

## Related Files

- **Transformation Logic**: `ui/src/lib/fhir-client.ts`
- **Test Script**: `test_medication_transformation.ps1`
- **GitHub Issue Draft**: `GITHUB_ISSUE_DRAFT.md`
- **Documentation**: `README.md` (Known Limitations section)

## References

- [FHIR MedicationStatement](http://hl7.org/fhir/R4/medicationstatement.html)
- [FHIR MedicationAdministration](http://hl7.org/fhir/R4/medicationadministration.html)
- [IPS Medication Summary](http://hl7.org/fhir/uv/ips/STU1.1/StructureDefinition-MedicationStatement-uv-ips.html)
- [openFHIR ACTION.medication mapper](https://github.com/SevKohler/FHIRconnect-mapping-lib/blob/main/model/action/org.openehr/medication.v1.yml)

## Questions or Issues

If you encounter problems with medication mapping:
1. Check Docker logs: `docker logs openfhir`
2. Verify transformation in browser developer tools (Network tab)
3. Test with the provided test script
4. Review the GitHub issue draft for detailed technical background

---

Last Updated: May 27, 2026
