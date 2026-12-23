import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { UserProgress } from '../types';
import type { SyncStatus } from '../useProgress';
import {
  discoverReposFromToken,
  isGitHubReady,
  PROGRESS_FILE_PATH,
  type DiscoveredRepo,
  type GitHubSyncConfig,
} from '../utils/githubSync';

interface SyncModalProps {
  progress: UserProgress;
  syncStatus: SyncStatus;
  syncMessage: string;
  ghConfig: GitHubSyncConfig;
  ghBusy: boolean;
  lastCommitUrl: string | null;
  onClose: () => void;
  onUpdateGhConfig: (next: GitHubSyncConfig) => void;
  onDisconnectGh: () => void;
  onConnectAndPull: (token: string, target: DiscoveredRepo) => Promise<{ ok: boolean; message: string }>;
  onGhPull: (mode: 'merge' | 'replace') => Promise<{ ok: boolean; message: string }>;
  onGhPush: () => Promise<{ ok: boolean; message: string }>;
}

export function SyncModal({
  progress,
  syncStatus,
  syncMessage,
  ghConfig,
  ghBusy,
  lastCommitUrl,
  onClose,
  onUpdateGhConfig,
  onDisconnectGh,
  onConnectAndPull,
  onGhPull,
  onGhPush,
}: SyncModalProps) {
  const [tokenInput, setTokenInput] = useState(ghConfig.token);
  const [showToken, setShowToken] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [candidates, setCandidates] = useState<DiscoveredRepo[]>([]);
  const [pullMode, setPullMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const connected = isGitHubReady(ghConfig);

  const handleField = <K extends keyof GitHubSyncConfig>(key: K, value: GitHubSyncConfig[K]) => {
    onUpdateGhConfig({ ...ghConfig, [key]: value });
  };

  const handleConnect = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setConnecting(true);
    setFeedback(null);
    setCandidates([]);
    try {
      const { selected, candidates: found } = await discoverReposFromToken(tokenInput);
      if (selected) {
        const res = await onConnectAndPull(tokenInput.trim(), selected);
        setFeedback({ ok: res.ok, text: res.message });
      } else {
        setCandidates(found);
        setFeedback({
          ok: true,
          text: `Found ${found.length} repositories on this token — tap the one to sync.`,
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not verify token.',
      });
    } finally {
      setConnecting(false);
    }
  };

  const handlePickCandidate = async (repo: DiscoveredRepo) => {
    setConnecting(true);
    setFeedback(null);
    setCandidates([]);
    const res = await onConnectAndPull(tokenInput.trim(), repo);
    setFeedback({ ok: res.ok, text: res.message });
    setConnecting(false);
  };

  const handlePull = async () => {
    setFeedback(null);
    const res = await onGhPull(pullMode);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handlePush = async () => {
    setFeedback(null);
    const res = await onGhPush();
    setFeedback({ ok: res.ok, text: res.message });
  };

  const fmtTime = (iso: string | null) =>
    iso ? new Date(iso).toLocaleString() : 'Never';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-dialog-title"
      onClick={onClose}
    >
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="sync-modal-head">
          <div>
            <h3 id="sync-dialog-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <GitBranch size={18} style={{ color: 'var(--accent)' }} />
              GitHub Sync
            </h3>
            <p className="sync-sub">
              Token-only sync for <code className="inline-code">{PROGRESS_FILE_PATH}</code>
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close sync dialog">
            <X size={16} />
          </button>
        </div>

        <div className={`sync-status-banner status-${syncStatus}`}>
          <span className={`sync-dot status-${syncStatus}`} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong>{syncMessage}</strong>
            <div className="sync-times">
              <span>Last change: {fmtTime(progress.updatedAt)}</span>
              <span>Last sync: {fmtTime(ghConfig.lastSyncedAt)}</span>
            </div>
            {lastCommitUrl ? (
              <a
                href={lastCommitUrl}
                target="_blank"
                rel="noreferrer"
                className="sync-commit-link"
              >
                View commit on GitHub <ExternalLink size={11} />
              </a>
            ) : null}
          </div>
        </div>

        {connected && ghConfig.target ? (
          <>
            <div className="connected-repo-card">
              <div style={{ minWidth: 0 }}>
                <div className="connected-kicker">
                  <CheckCircle2 size={13} /> Connected repository (auto-detected)
                </div>
                <div className="connected-name">{ghConfig.target.fullName}</div>
                <div className="connected-meta">
                  branch <code className="inline-code">{ghConfig.target.branch}</code>
                  {ghConfig.target.canPush ? '' : ' · read-only token'}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--wrong)', flexShrink: 0 }}
                onClick={() => {
                  onDisconnectGh();
                  setTokenInput('');
                  setCandidates([]);
                  setFeedback({ ok: true, text: 'Token cleared from this browser.' });
                }}
              >
                <Trash2 size={14} /> Disconnect
              </button>
            </div>

            <div className="sync-section">
              <div className="sync-section-head">
                <span className="sync-section-title">Pull / Push</span>
                <div className="pill-group" style={{ gap: 4 }}>
                  <button
                    type="button"
                    className={`choice-pill mini ${pullMode === 'merge' ? 'active' : ''}`}
                    onClick={() => setPullMode('merge')}
                    title="Combine remote and local progress"
                  >
                    Merge
                  </button>
                  <button
                    type="button"
                    className={`choice-pill mini ${pullMode === 'replace' ? 'active' : ''}`}
                    onClick={() => setPullMode('replace')}
                    title="Overwrite local browser state with remote"
                  >
                    Replace
                  </button>
                </div>
              </div>
              <div className="sync-actions-grid">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={ghBusy}
                  style={{ opacity: ghBusy ? 0.55 : 1, flex: 1 }}
                  onClick={handlePull}
                >
                  <ArrowDownToLine size={15} /> {ghBusy ? 'Syncing…' : 'Pull'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={ghBusy}
                  style={{ opacity: ghBusy ? 0.55 : 1, flex: 1 }}
                  onClick={handlePush}
                >
                  <ArrowUpFromLine size={15} /> {ghBusy ? 'Syncing…' : 'Push'}
                </button>
              </div>
              <p className="sync-hint">
                Push merges the latest remote file first, so saving on mobile never overwrites
                laptop progress.
              </p>
            </div>

            <div className="gh-toggles">
              <label className="gh-check">
                <input
                  type="checkbox"
                  checked={ghConfig.autoSyncOnLoad}
                  onChange={(e) => handleField('autoSyncOnLoad', e.target.checked)}
                />
                <span>Auto-pull when opening the app</span>
              </label>
              <label className="gh-check">
                <input
                  type="checkbox"
                  checked={ghConfig.autoPush}
                  onChange={(e) => handleField('autoPush', e.target.checked)}
                />
                <span>Auto-push 3s after finishing a lesson or MCQ</span>
              </label>
              <label className="gh-check">
                <input
                  type="checkbox"
                  checked={ghConfig.skipCi}
                  onChange={(e) => handleField('skipCi', e.target.checked)}
                />
                <span>
                  Skip Pages rebuilds with <code className="inline-code">[skip ci]</code>
                </span>
              </label>
            </div>
          </>
        ) : (
          <form onSubmit={handleConnect}>
            <label className="gh-field">
              <span>GitHub Repository Token</span>
              <div className="gh-token-wrap">
                <input
                  type={showToken ? 'text' : 'password'}
                  className="gh-input"
                  placeholder="github_pat_..."
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="gh-eye-btn"
                  onClick={() => setShowToken((s) => !s)}
                  aria-label={showToken ? 'Hide token' : 'Show token'}
                >
                  {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!tokenInput.trim() || connecting}
              style={{ width: '100%', marginTop: 8, opacity: !tokenInput.trim() || connecting ? 0.55 : 1 }}
            >
              <KeyRound size={15} /> {connecting ? 'Finding repository…' : 'Connect & Pull'}
            </button>

            {candidates.length > 1 ? (
              <div className="repo-picker">
                <div className="sync-section-title" style={{ marginTop: 14 }}>
                  Pick repository
                </div>
                <div className="repo-picker-list">
                  {candidates.map((repo) => (
                    <button
                      key={repo.fullName}
                      type="button"
                      className="repo-pick-btn"
                      onClick={() => handlePickCandidate(repo)}
                    >
                      <strong>{repo.fullName}</strong>
                      <span>{repo.branch}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="gh-security-note">
              <ShieldCheck size={14} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }} />
              <span>
                No username or repo name needed. Create a <strong>Fine-grained token</strong> scoped
                to <strong>only this repository</strong> with{' '}
                <strong>Contents: Read and write</strong> — the app detects the repo automatically
                and stores the token only in this browser’s <code className="inline-code">localStorage</code>.
              </span>
            </div>
          </form>
        )}

        {feedback ? (
          <div className={`sync-feedback ${feedback.ok ? 'ok' : 'err'}`}>{feedback.text}</div>
        ) : null}
      </div>
    </div>
  );
}
