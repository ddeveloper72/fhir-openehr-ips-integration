# GitHub Issue: Add MedicationStatement Support for IPS Use Cases

**Repository**: https://github.com/openFHIR/openfhir

**Title**: Add MedicationStatement to ACTION.medication mapping for IPS compatibility

---

## Description

The current FHIRConnect mapping library includes an ACTION.medication.v1 mapper, but it only supports `MedicationAdministration` resources. The International Patient Summary (IPS) specification uses `MedicationStatement` resources for the Medication List section, creating a compatibility gap.

## Current State

**Supported**: 
- `MedicationAdministration` -> `openEHR-EHR-ACTION.medication.v1`
- Grammar version: FHIRConnect/v1.0.0 (in mapping library main branch)
- Grammar version: FHIRConnect/v0.9.0 (in mapping library v0.9.0 release)

**Not Supported**:
- `MedicationStatement` -> `openEHR-EHR-ACTION.medication.v1`

## Use Case

When implementing IPS Bundle ingestion, the Medication List section contains `MedicationStatement` resources as per the IPS specification (http://hl7.org/fhir/uv/ips/). The current openFHIR engine cannot process these resources because:

1. The ACTION.medication.v1 mapper specifies `MedicationAdministration` as the structure definition
2. No alternative mapper exists for `MedicationStatement`
3. This results in medications being silently skipped during bundle processing

## Expected Behavior

openFHIR should support both FHIR medication resource types:
- `MedicationAdministration`: Actual administration events (dose given at specific time)
- `MedicationStatement`: Patient/clinician reports of medication use (past or current)

## Proposed Solution

Add a separate mapper: `ACTION.medication_statement.v1.yml` based on the existing MedicationAdministration mapper with adaptations for:

1. Structure definition: `http://hl7.org/fhir/StructureDefinition/MedicationStatement`
2. Status mapping adjustments (MedicationStatement uses: active, completed, entered-in-error, intended, stopped, on-hold, unknown, not-taken)
3. Field mapping for MedicationStatement-specific elements:
   - `statusReason` for why medication was stopped/on-hold
   - `category` (inpatient, outpatient, community)
   - `informationSource` (who provided the information)
   - `derivedFrom` (supporting information)

## ISM Transition Mapping

Based on the official v0.9.0 MedicationAdministration mapper, ISM transitions for MedicationStatement could map:

| FHIR Status | openEHR ISM Code | openEHR State |
|-------------|------------------|---------------|
| active | 245 | Active |
| completed | 532 | Completed |
| stopped | 532 | Completed |
| on-hold | 530 | Suspended |
| entered-in-error | 528 | Cancelled |
| not-taken | 166 | Withheld |

## Environment

- openFHIR version: 2.2.3 (latest as of May 2026)
- FHIRConnect grammar: v0.9.0 (engine only supports v0.9.0, not v1.0.0)
- FHIR version: R4
- Use case: International Patient Summary (IPS) implementation

## References

- FHIRConnect Mapping Library: https://github.com/SevKohler/FHIRconnect-mapping-lib
- Existing MedicationAdministration mapper: https://github.com/SevKohler/FHIRconnect-mapping-lib/blob/main/model/action/org.openehr/medication.v1.yml
- IPS Specification: http://hl7.org/fhir/uv/ips/
- FHIR MedicationStatement: http://hl7.org/fhir/R4/medicationstatement.html

## Workaround Implemented

As a temporary solution, we have implemented client-side transformation that converts MedicationStatement resources to MedicationAdministration before bundle submission. However, this is semantically incorrect as these resource types represent different concepts.

## Impact

This limitation affects:
- IPS Bundle ingestion workflows
- Medication reconciliation scenarios
- Patient summary generation
- Any implementation using MedicationStatement resources

## Questions

1. Is there a technical reason why MedicationStatement is not supported?
2. Would a community contribution of this mapper be accepted?
3. Does the Enterprise version include MedicationStatement support?
4. Are there plans to add this in an upcoming release?

## Additional Context

We discovered this while building a FHIR facade for IPS using the openFHIR Converge & Collaborate Dublin tutorial. All other IPS sections (Allergies, Conditions, Devices) work correctly with EVALUATION archetypes, but medications fail silently with the log message: "Even though a Resource matched criteria, nothing was added to the openEHR composition from it: MedicationStatement"

---

Thank you for maintaining this excellent open-source project. We are happy to contribute a mapper if this would be helpful to the community.
