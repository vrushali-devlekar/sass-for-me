import React, { useState } from 'react';
import { ExternalLink, GitBranch, GitCommitHorizontal, Plus } from 'lucide-react';
import type { DevPulseState } from '../../types';
import { formatTimeShort, getLastNDaysKeys, getTodayKey } from '../../utils/date';
import { Badge, Card, SectionHeader } from '../ui/Primitives';

interface GitCommitsViewProps {
  state: DevPulseState;
  onLogCommit: (payload: { message: string; repo: string; branch: string; url?: string }) => void;
}

const PREFIXES = ['feat:', 'fix:', 'chore:', 'docs:', 'refactor:'];
const CONVENTIONAL_RE = /^(feat|fix|chore|docs|refactor)(\([a-zA-Z0-9_-]+\))?:\s+.+/;

export const GitCommitsView: React.FC<GitCommitsViewProps> = ({ state, onLogCommit }) => {
  const todayKey = getTodayKey();
  const [message, setMessage] = useState('');
  const [repo, setRepo] = useState('devpulse-saas');
  const [branch, setBranch] = useState('main');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const last30Keys = getLastNDaysKeys(30);
  const countByDay: Record<string, number> = {};
  for (const c of state.commits) {
    countByDay[c.dateKey] = (countByDay[c.dateKey] ?? 0) + 1;
  }

  const todayCount = countByDay[todayKey] ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!CONVENTIONAL_RE.test(trimmed)) {
      setError('Invalid format. Use Conventional Commits: feat:, fix:, chore:, docs:, or refactor:');
      return;
    }
    setError('');
    onLogCommit({
      message: trimmed,
      repo: repo.trim() || 'main-repo',
      branch: branch.trim() || 'main',
      url: url.trim() || undefined,
    });
    setMessage('');
    setUrl('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Daily Git Commit Tracker
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Enforce clean Conventional Commits and maintain a 30-day shipping streak
          </p>
        </div>
        <Badge variant={todayCount > 0 ? 'lime' : 'amber'}>
          {todayCount > 0 ? `${todayCount} commit(s) today` : 'Today’s commit pending'}
        </Badge>
      </div>

      {/* Commit Input Card */}
      <Card>
        <SectionHeader
          title="Log Today’s Commit"
          subtitle="Click a prefix chip or type a Conventional Commit message"
        />

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PREFIXES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  const stripped = message.replace(/^(feat|fix|chore|docs|refactor)(\([^)]*\))?:\s*/, '');
                  setMessage(`${p} ${stripped}`);
                }}
                className="rounded-md border border-[#2A2A32] bg-[#1E1E24] px-2.5 py-1 font-mono text-xs text-[#60A5FA] hover:bg-[#27272F]"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="Repository name"
              className="rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
            />
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="Branch (e.g. main)"
              className="rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
            />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Commit URL (optional)"
              className="rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none sm:col-span-2"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="feat(auth): add refresh token rotation and rbac guard"
              className="flex-1 rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
              required
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#2563EB]"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Commit
            </button>
          </div>
          {error && <p className="font-mono text-xs text-[#F87171]">{error}</p>}
        </form>
      </Card>

      {/* 30-Day Heatmap Grid */}
      <Card>
        <SectionHeader
          title="30-Day Commit Streak Heatmap"
          subtitle="Each cell represents one day over the past 30 days"
        />
        <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-15">
          {last30Keys.map((key) => {
            const count = countByDay[key] ?? 0;
            const bg =
              count === 0
                ? 'bg-[#1E1E24] border-[#2A2A32] text-[#71717A]'
                : count === 1
                  ? 'bg-[#2563EB] border-[#3B82F6] text-[#FFFFFF]'
                  : count === 2
                    ? 'bg-[#60A5FA] border-[#93C5FD] text-[#0B0B0D] font-semibold'
                    : 'bg-[#F4F4F5] border-[#FFFFFF] text-[#0B0B0D] font-bold';
            return (
              <div
                key={key}
                title={`${key}: ${count} commit(s)`}
                className={`h-7 rounded border ${bg} flex items-center justify-center font-mono text-[10px]`}
              >
                {key.slice(8)}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Commit History */}
      <Card>
        <SectionHeader
          title="Commit Log"
          subtitle={`${state.commits.length} total commits recorded`}
        />
        {state.commits.length === 0 ? (
          <div className="rounded-lg border border-[#232329] bg-[#0B0B0C] p-6 text-center text-xs text-[#8E8E98]">
            No commits logged yet. Ship something small today and log it above.
          </div>
        ) : (
          <div className="space-y-2">
            {state.commits.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-2 rounded-lg border border-[#232329] bg-[#0B0B0C] p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <GitCommitHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C563]" />
                  <div>
                    <div className="font-mono text-xs text-[#F5F5F7]">{c.message}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#8E8E98]">
                      <span>{c.repo}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="h-3 w-3" />
                        {c.branch}
                      </span>
                      <span>•</span>
                      <span>{c.dateKey} {formatTimeShort(c.createdAt)}</span>
                    </div>
                  </div>
                </div>
                {c.url && (
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FAF3D3] hover:underline"
                  >
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
