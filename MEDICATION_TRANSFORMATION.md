# IPS Medication Mapping

## Overview

The current IPS medication mapping is incomplete. An isolated conversion test with openFHIR 3.0.8 did not map a synthetic `MedicationStatement` into the openEHR composition, even after correcting the medication section path. A successful upload does not prove that medication entries were stored.

## Problem Statement

The International Patient Summary (IPS) specification uses `MedicationStatement` resources for the Medication List section. The local ACTION.medication.v1 mapper targets `MedicationAdministration` instead.

### Resource Type Difference

- **MedicationStatement**: Records that a patient is taking or has taken a medication
  - Status values: active, completed, entered-in-error, intended, stopped, on-hold, unknown, not-taken
  - Represents patient/clinician assertion of medication use
  - Used in: IPS Medication Summary section

- **MedicationAdministration**: Records the actual administration of a medication
  - Status values: in-progress, not-done, on-hold, completed, entered-in-error, stopped, unknown
  - Represents actual medication administration event
  - Used in: Detailed medication administration records

## Submission

The UI submits medication resources without changing their type. It previously converted `MedicationStatement` to `MedicationAdministration`, but the two represent different clinical concepts and the conversion did not fix the mapping. Previously submitted data is not repaired by this change.

## Limitations

Keep the original bundle and do not use this development stack for clinical decisions. Medication statements may not be stored or returned. The upstream IPS medication entry mapping is also unfinished.

## Verification

Using synthetic data, submit an IPS bundle containing MedicationStatement resources through the UI and check the resulting medication resources and patient summary. Do not use real patient data with the development stack.

## Future Improvements

Implementing medication support requires a clinically reviewed mapping and synthetic end-to-end tests for status, medication identification, dose, timing, references, and round-trip fidelity.

## Related Files

- **Submission**: `ui/src/lib/fhir-client.ts`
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
2. Verify the returned summary against the original bundle using synthetic data
3. Review the GitHub issue draft for detailed technical background

---

Last Updated: December 16, 2026
