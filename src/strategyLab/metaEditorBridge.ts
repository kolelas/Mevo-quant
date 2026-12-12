export const DEFAULT_METAEDITOR_BRIDGE_URL = 'http://127.0.0.1:8765';

export interface MetaEditorBridgeHealth {
  service: string;
  version: string;
  bridgeReady: boolean;
  compilerFound: boolean;
  compilerPath: string | null;
  mql5IncludeRoot: string | null;
  compileSupported: boolean;
}

export interface MetaEditorCompileResult {
  status: 'success' | 'failed' | 'unknown' | 'timeout';
  errorCount: number | null;
  warningCount: number | null;
  message: string;
  log: string;
  compiledFileBase64: string | null;
  compiledFileName: string | null;
}

function normalizeBridgeUrl(value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    throw new Error('Enter a valid local bridge URL.');
  }

  const allowedHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);
  if (!allowedHosts.has(parsed.hostname)) {
    throw new Error('For safety, the compiler bridge URL must point to this PC (127.0.0.1 or localhost).');
  }
  if (parsed.protocol !== 'http:') {
    throw new Error('The local compiler bridge uses HTTP on loopback. Use http://127.0.0.1:8765.');
  }

  return parsed.toString().replace(/\/+$/, '');
}

async function bridgeRequest<T>(
  baseUrl: string,
  token: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = normalizeBridgeUrl(baseUrl);
  const headers = new Headers(options.headers);
  headers.set('Authorization', 'Bearer ' + token.trim());
  if (options.body) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(url + path, {
      ...options,
      headers,
      cache: 'no-store',
      signal: options.signal ?? AbortSignal.timeout(120000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error('The local compiler bridge did not respond before the connection timed out.');
    }
    throw new Error(
      'Could not reach the local bridge. Start the PowerShell bridge on this Windows PC and allow local-network access in your browser.'
    );
  }

  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(String(payload.message ?? payload.error ?? ('Bridge returned HTTP ' + response.status)));
  }
  return payload as T;
}

export function connectMetaEditorBridge(baseUrl: string, token: string) {
  if (!token.trim()) throw new Error('Paste the pairing token shown in the bridge PowerShell window.');
  return bridgeRequest<MetaEditorBridgeHealth>(baseUrl, token, '/health', { method: 'GET' });
}

export function compileWithMetaEditor(
  baseUrl: string,
  token: string,
  input: { fileName: string; source: string }
) {
  if (!token.trim()) throw new Error('Connect to the local compiler bridge first.');
  if (!input.source.trim()) throw new Error('There is no MQL5 source file to compile.');
  return bridgeRequest<MetaEditorCompileResult>(baseUrl, token, '/compile', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function downloadCompiledEx5(result: MetaEditorCompileResult): void {
  if (!result.compiledFileBase64 || !result.compiledFileName) return;
  const binary = atob(result.compiledFileBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = result.compiledFileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}