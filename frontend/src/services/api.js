/**
 * ChemStudio API service module.
 * Handles communication between React and the FastAPI + RDKit backend.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'chemstudio_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions).
  }
}

class ApiError extends Error {
  constructor(message, { status = 0, issues = [], isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
    this.isNetworkError = isNetworkError;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError(
      'Cannot reach the ChemStudio backend API. Make sure FastAPI is running on port 8000.',
      { isNetworkError: true }
    );
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const detail = data?.detail;
    if (detail && typeof detail === 'object') {
      throw new ApiError(detail.message || 'The server could not process this request.', {
        status: response.status,
        issues: Array.isArray(detail.issues) ? detail.issues : [],
      });
    }
    throw new ApiError(
      typeof detail === 'string'
        ? detail
        : `Request failed (HTTP ${response.status}). Check your input and try again.`,
      { status: response.status }
    );
  }

  return data;
}

// ---------- Health & Capabilities ----------
export function checkHealth() {
  return request('/api/health', { method: 'GET' });
}

export function fetchCapabilities() {
  return request('/api/capabilities', { method: 'GET' });
}

// ---------- Chemistry ----------
export function processStructure(structure, format = 'auto') {
  return request('/api/chemistry/structure', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function processSmiles(smiles) {
  return request('/api/chemistry/smiles', {
    method: 'POST',
    body: JSON.stringify({ smiles }),
  });
}

export function validateStructure(structure, format = 'auto') {
  return request('/api/chemistry/validate', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function analyzeStructure(structure, format = 'auto') {
  return request('/api/chemistry/analyze', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function getFunctionalGroups(structure, format = 'auto') {
  return request('/api/chemistry/functional-groups', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function convertStructure(structure, sourceFormat, targetFormat) {
  return request('/api/chemistry/convert', {
    method: 'POST',
    body: JSON.stringify({
      structure,
      source_format: sourceFormat,
      target_format: targetFormat,
    }),
  });
}

export function clean2DStructure(structure, format = 'auto') {
  return request('/api/chemistry/clean2d', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function generate3DConformer(structure, format = 'auto') {
  return request('/api/chemistry/conformer3d', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function nameToStructure(name) {
  return request('/api/chemistry/name-to-structure', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function structureToIupac(structure, format = 'auto') {
  return request('/api/chemistry/structure-to-iupac', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

export function fetchTemplates() {
  return request('/api/chemistry/templates', { method: 'GET' });
}

export function fetchSpectroscopyStatus() {
  return request('/api/chemistry/spectroscopy/status', { method: 'GET' });
}

export function predictSpectroscopy(structure, format = 'auto') {
  return request('/api/chemistry/spectroscopy/predict', {
    method: 'POST',
    body: JSON.stringify({ structure, format }),
  });
}

// ---------- Coordination Chemistry ----------
export function fetchCoordinationMetadata() {
  return request('/api/coordination/metadata', { method: 'GET' });
}

export function analyzeCoordinationComplex(payload) {
  return request('/api/coordination/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ---------- Reactions Auto-Detection ----------
export function predictReactionProduct(payload) {
  return request('/api/reactions/predict', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function predictReactionWithModel(payload) {
  return request('/api/reactions/predict-ml', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchReactionEngineStatus() {
  return request('/api/reactions/engine-status', { method: 'GET' });
}

export function mapReactionAtoms(payload) {
  return request('/api/reactions/map-atoms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ---------- Authentication ----------
export async function registerUser({ email, fullName, password }) {
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, full_name: fullName, password }),
  });
  setStoredToken(res.access_token);
  return res;
}

export async function loginUser({ email, password }) {
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setStoredToken(res.access_token);
  return res;
}

export async function logoutUser() {
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } catch {
    // Always clear client token even if offline.
  }
  setStoredToken('');
}

export function getMe() {
  return request('/api/auth/me', { method: 'GET' });
}

export function requestPasswordReset(email) {
  return request('/api/auth/password-reset/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

// ---------- Projects & Saved Items ----------
export function listProjects() {
  return request('/api/projects', { method: 'GET' });
}

export function createProject({ name, description = '' }) {
  return request('/api/projects', {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
}

export function listSavedItems(projectId = null) {
  const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : '';
  return request(`/api/projects/items${query}`, { method: 'GET' });
}

export function saveItem(payload) {
  return request('/api/projects/items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteSavedItem(itemId) {
  return request(`/api/projects/items/${itemId}`, { method: 'DELETE' });
}

export { ApiError };
