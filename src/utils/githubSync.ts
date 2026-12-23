import type { UserProgress } from '../types';
import { mergeProgress, normalizeProgress, serializeProgress } from '../useProgress';

const GH_CONFIG_KEY = 'pypath-github-sync-v1';
export const PROGRESS_FILE_PATH = 'public/progress.json';

export interface DiscoveredRepo {
  owner: string;
  repo: string;
  fullName: string;
  branch: string;
  canPush: boolean;
}

export interface GitHubSyncConfig {
  token: string;
  target: DiscoveredRepo | null;
  autoSyncOnLoad: boolean;
  autoPush: boolean;
  skipCi: boolean;
  lastSyncedAt: string | null;
}

const DEFAULT_CONFIG: GitHubSyncConfig = {
  token: '',
  target: null,
  autoSyncOnLoad: true,
  autoPush: false,
  skipCi: true,
  lastSyncedAt: null,
};

export function loadGitHubConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(GH_CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    const t = parsed.target;
    const target: DiscoveredRepo | null =
      t &&
      typeof t === 'object' &&
      typeof t.owner === 'string' &&
      typeof t.repo === 'string' &&
      typeof t.branch === 'string'
        ? {
            owner: t.owner,
            repo: t.repo,
            fullName: typeof t.fullName === 'string' ? t.fullName : `${t.owner}/${t.repo}`,
            branch: t.branch,
            canPush: t.canPush !== false,
          }
        : null;
    return {
      token: typeof parsed.token === 'string' ? parsed.token : '',
      target,
      autoSyncOnLoad: typeof parsed.autoSyncOnLoad === 'boolean' ? parsed.autoSyncOnLoad : true,
      autoPush: typeof parsed.autoPush === 'boolean' ? parsed.autoPush : false,
      skipCi: typeof parsed.skipCi === 'boolean' ? parsed.skipCi : true,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveGitHubConfig(config: GitHubSyncConfig): void {
  try {
    localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function clearGitHubConfig(): GitHubSyncConfig {
  try {
    localStorage.removeItem(GH_CONFIG_KEY);
  } catch {
    // Ignore
  }
  return { ...DEFAULT_CONFIG };
}

export function isGitHubReady(config: GitHubSyncConfig): boolean {
  return Boolean(config.token.trim() && config.target);
}

// UTF-8 safe Base64 helpers
function decodeBase64Utf8(b64: string): string {
  const cleaned = b64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function ghHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function buildContentsUrl(target: DiscoveredRepo): string {
  const owner = encodeURIComponent(target.owner);
  const repo = encodeURIComponent(target.repo);
  const filePath = PROGRESS_FILE_PATH.split('/').map(encodeURIComponent).join('/');
  return `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
}

function friendlyError(status: number, fallback: string): string {
  switch (status) {
    case 401:
      return 'Token rejected (401). Check that your GitHub token is valid and not expired.';
    case 403:
      return 'Permission denied (403). Make sure the token has "Contents: Read and write" access.';
    case 404:
      return 'Repository or branch not found (404). Verify the token has access to the repo.';
    case 409:
      return 'Remote file changed at the same time (409). Please try again.';
    case 422:
      return 'GitHub rejected the update (422).';
    default:
      return fallback;
  }
}

function guessRepoFromLocation(): { owner: string; repo: string } | null {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();
  if (!host.endsWith('.github.io')) return null;
  const owner = host.slice(0, -'.github.io'.length);
  const repo = (window.location.pathname.split('/').filter(Boolean)[0] ?? '').toLowerCase();
  return owner && repo ? { owner, repo } : null;
}

interface GitHubRepoApiItem {
  name: string;
  full_name: string;
  default_branch?: string;
  owner?: { login?: string };
  permissions?: { push?: boolean };
}

/**
 * Discovers which repository a fine-grained (or classic) PAT has access to
 * so the user never has to type owner, repo name, or branch.
 */
export async function discoverReposFromToken(token: string): Promise<{
  selected: DiscoveredRepo | null;
  candidates: DiscoveredRepo[];
}> {
  const clean = token.trim();
  if (!clean) {
    throw new Error('Paste your GitHub repository token first.');
  }

  const res = await fetch(
    'https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member',
    {
      headers: ghHeaders(clean),
      cache: 'no-store',
    }
  );

  if (!res.ok) {
    throw new Error(friendlyError(res.status, `Could not verify token (HTTP ${res.status}).`));
  }

  const items = (await res.json()) as GitHubRepoApiItem[];
  const candidates: DiscoveredRepo[] = items
    .filter((item) => item?.owner?.login && item?.name)
    .map((item) => ({
      owner: item.owner!.login!,
      repo: item.name,
      fullName: item.full_name || `${item.owner!.login}/${item.name}`,
      branch: item.default_branch || 'main',
      canPush: item.permissions?.push !== false,
    }));

  if (candidates.length === 0) {
    throw new Error(
      'This token has no accessible repositories. Grant it access to your PyPath repo with Contents: Read and write.'
    );
  }

  // Single repo token (ideal fine-grained PAT case)
  if (candidates.length === 1) {
    return { selected: candidates[0], candidates };
  }

  // If hosted on GitHub Pages, automatically prefer the matching repo
  const pageHint = guessRepoFromLocation();
  if (pageHint) {
    const exact = candidates.find(
      (c) =>
        c.owner.toLowerCase() === pageHint.owner && c.repo.toLowerCase() === pageHint.repo
    );
    if (exact) {
      return { selected: exact, candidates };
    }
  }

  // Multiple repos available — let the user tap one (no typing needed)
  return { selected: null, candidates };
}

interface RemoteFileResult {
  exists: boolean;
  sha: string | null;
  progress: UserProgress | null;
}

async function fetchRemoteFile(
  token: string,
  target: DiscoveredRepo,
  fallbackTheme: 'light' | 'dark'
): Promise<RemoteFileResult> {
  const url = `${buildContentsUrl(target)}?ref=${encodeURIComponent(target.branch)}&t=${Date.now()}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: ghHeaders(token),
    cache: 'no-store',
  });

  if (res.status === 404) {
    return { exists: false, sha: null, progress: null };
  }
  if (!res.ok) {
    throw new Error(friendlyError(res.status, `GitHub pull failed (HTTP ${res.status}).`));
  }

  const data = (await res.json()) as {
    sha?: string;
    content?: string;
  };
  if (typeof data.content !== 'string') {
    return { exists: true, sha: data.sha ?? null, progress: null };
  }

  const decoded = decodeBase64Utf8(data.content);
  const parsed = JSON.parse(decoded) as unknown;
  return {
    exists: true,
    sha: data.sha ?? null,
    progress: normalizeProgress(parsed, fallbackTheme),
  };
}

export async function pullProgressFromGitHub(
  config: GitHubSyncConfig,
  fallbackTheme: 'light' | 'dark'
): Promise<{ progress: UserProgress | null; syncedAt: string; message: string }> {
  if (!config.token.trim() || !config.target) {
    throw new Error('Connect your GitHub repo token first.');
  }
  const remote = await fetchRemoteFile(config.token, config.target, fallbackTheme);
  const syncedAt = new Date().toISOString();
  if (!remote.exists || !remote.progress) {
    return {
      progress: null,
      syncedAt,
      message: `${PROGRESS_FILE_PATH} does not exist yet — push once to create it.`,
    };
  }
  return {
    progress: remote.progress,
    syncedAt,
    message: `Pulled latest progress from ${config.target.fullName}.`,
  };
}

export async function pushProgressToGitHub(
  config: GitHubSyncConfig,
  local: UserProgress
): Promise<{ progress: UserProgress; syncedAt: string; commitUrl?: string; message: string }> {
  if (!config.token.trim() || !config.target) {
    throw new Error('Connect your GitHub repo token first.');
  }
  const target = config.target;

  const attemptPush = async (isRetry: boolean) => {
    const remote = await fetchRemoteFile(config.token, target, local.theme);
    // Merge remote + local first so pushing from mobile never wipes desktop progress
    const merged: UserProgress = remote.progress
      ? mergeProgress(local, remote.progress)
      : { ...local };
    const nowIso = new Date().toISOString();
    const stamped: UserProgress = {
      ...merged,
      updatedAt: nowIso,
    };

    const jsonText = serializeProgress(stamped);
    const shortStamp = nowIso.slice(0, 16).replace('T', ' ');
    const commitMsg = config.skipCi
      ? `Save learning progress (${shortStamp} UTC) [skip ci]`
      : `Save learning progress (${shortStamp} UTC)`;

    const body: Record<string, unknown> = {
      message: commitMsg,
      content: encodeBase64Utf8(jsonText),
      branch: target.branch,
    };
    if (remote.sha) {
      body.sha = remote.sha;
    }

    const res = await fetch(buildContentsUrl(target), {
      method: 'PUT',
      headers: {
        ...ghHeaders(config.token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (res.status === 409 && !isRetry) {
      return attemptPush(true);
    }
    if (!res.ok) {
      throw new Error(friendlyError(res.status, `GitHub push failed (HTTP ${res.status}).`));
    }

    const data = (await res.json()) as { commit?: { html_url?: string } };
    return {
      progress: stamped,
      syncedAt: nowIso,
      commitUrl: data.commit?.html_url,
      message: `Pushed progress to ${target.fullName}.`,
    };
  };

  return attemptPush(false);
}
