import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'yaml';

const patientIdPattern = /^[A-Za-z0-9.-]{1,64}$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const versionUidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}::[A-Za-z0-9._-]+::[1-9][0-9]*$/i;
const templateId = 'International Patient Summary';
const ehrIdSystem = 'http://openehr.org/NamingSystem/ehr-id';
const query = 'SELECT c/uid/value, c/name/value, c/archetype_details/template_id/value, c/context/start_time/value FROM EHR e CONTAINS COMPOSITION c WHERE e/ehr_id/value = $ehrId';

interface Cdr {
  id: string;
  baseUrl: string;
  authMethod: string;
  basicAuth?: { username?: string; password?: string };
}

interface Composition {
  uid: string;
  name: string;
  date: string | null;
}

class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function getPatientCdr(patientId: string): Promise<{ ehrId: string; baseUrl: string; headers: Headers }> {
  if (!patientIdPattern.test(patientId) || patientId === '.' || patientId === '..') throw new RequestError('Invalid patient ID.', 400);

  const fhirUrl = process.env.FHIR_API_URL || import.meta.env.PUBLIC_FHIR_API_URL || 'http://localhost:4080';
  const patientResponse = await fetch(`${fhirUrl.replace(/\/$/, '')}/Patient/${encodeURIComponent(patientId)}`, {
    headers: { Accept: 'application/fhir+json' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (patientResponse.status === 404) throw new RequestError('Patient not found.', 404);
  if (!patientResponse.ok) throw new RequestError('Unable to retrieve the patient.', 502);

  const patient = await patientResponse.json();
  const identifiers = (Array.isArray(patient.identifier) ? patient.identifier : []).filter(
    (identifier: { system?: string; value?: string }) => identifier.system === ehrIdSystem && uuidPattern.test(identifier.value || ''),
  );
  if (identifiers.length !== 1) throw new RequestError('The patient must have exactly one openEHR identifier.', 409);

  const configPath = process.env.CDRS_CONFIG_FILE || (process.env.FHIR_API_URL
    ? '/app/config/cdrs.yml'
    : resolve(process.cwd(), '../config/cdrs.yml'));
  const cdrs: unknown = parse(await readFile(configPath, 'utf8'));
  if (!Array.isArray(cdrs)) throw new RequestError('The CDR configuration is invalid.', 500);
  const cdrId = identifiers[0].assigner?.display;
  const matches = cdrId ? cdrs.filter((cdr: Cdr) => cdr.id === cdrId) : cdrs.length === 1 ? cdrs : [];
  if (matches.length !== 1) throw new RequestError('The patient CDR cannot be identified unambiguously.', 409);

  const cdr: Cdr = matches[0];
  let baseUrl: URL;
  try {
    baseUrl = new URL(cdr.baseUrl);
  } catch {
    throw new RequestError('The CDR configuration is invalid.', 500);
  }
  if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) {
    throw new RequestError('The CDR configuration is invalid.', 500);
  }
  if (!process.env.FHIR_API_URL && baseUrl.hostname === 'ehrbase' && baseUrl.port === '8080') {
    baseUrl.hostname = 'localhost';
    baseUrl.port = '8084';
  }
  const headers = new Headers({ Accept: 'application/json' });
  if (cdr.authMethod === 'basic' && typeof cdr.basicAuth?.username === 'string' && typeof cdr.basicAuth?.password === 'string') {
    headers.set('Authorization', `Basic ${Buffer.from(`${cdr.basicAuth.username}:${cdr.basicAuth.password}`).toString('base64')}`);
  } else if (cdr.authMethod !== 'none') {
    throw new RequestError('This CDR authentication method is not supported.', 501);
  }
  return { ehrId: identifiers[0].value, baseUrl: baseUrl.toString().replace(/\/$/, ''), headers };
}

async function listCompositions(cdr: Awaited<ReturnType<typeof getPatientCdr>>): Promise<Composition[]> {
  const headers = new Headers(cdr.headers);
  headers.set('Content-Type', 'application/json');
  const response = await fetch(`${cdr.baseUrl}/openehr/v1/query/aql`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ q: query, query_parameters: { ehrId: cdr.ehrId } }),
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new RequestError('Unable to list stored compositions.', 502);
  const result = await response.json();
  if (!Array.isArray(result.rows)) throw new RequestError('The CDR returned an invalid response.', 502);
  return result.rows.flatMap((row: unknown) => {
    if (!Array.isArray(row)) return [];
    const [uid, name, template, date] = row;
    if (template !== templateId || typeof uid !== 'string' || !versionUidPattern.test(uid)) return [];
    return [{ uid, name: typeof name === 'string' ? name : templateId, date: typeof date === 'string' ? date : null }];
  });
}

function failure(error: unknown): Response {
  return error instanceof RequestError ? json({ error: error.message }, error.status) : json({ error: 'Unable to access the CDR.' }, 502);
}

export const GET: APIRoute = async ({ params }) => {
  try {
    const cdr = await getPatientCdr(params.id || '');
    return json({ compositions: await listCompositions(cdr) });
  } catch (error) {
    return failure(error);
  }
};

export const DELETE: APIRoute = async ({ params, request, url }) => {
  try {
    if (request.headers.get('origin') !== url.origin || request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      throw new RequestError('Invalid request origin or content type.', 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body.uid !== 'string' || !versionUidPattern.test(body.uid)) throw new RequestError('Invalid composition version.', 400);
    const cdr = await getPatientCdr(params.id || '');
    const compositions = await listCompositions(cdr);
    if (compositions.filter((composition) => composition.uid === body.uid).length !== 1) {
      throw new RequestError('The composition is no longer available for this patient. Refresh the list.', 409);
    }
    let response: Response;
    try {
      response = await fetch(`${cdr.baseUrl}/openehr/v1/ehr/${encodeURIComponent(cdr.ehrId)}/composition/${encodeURIComponent(body.uid)}`, {
        method: 'DELETE',
        headers: cdr.headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new RequestError('The deletion result is unknown. Refresh the list before trying again.', 502);
    }
    if ([404, 409, 412].includes(response.status)) throw new RequestError('The composition changed or was already deleted. Refresh the list.', 409);
    if (!response.ok) throw new RequestError('Unable to delete the composition.', 502);
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return failure(error);
  }
};