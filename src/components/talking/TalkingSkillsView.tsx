import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Mic,
  Square,
  Trash2,
  Upload,
  Video,
  Volume2,
} from 'lucide-react';
import { deleteMediaBlob, getMediaBlob, saveMediaBlob } from '../../storage/indexedDb';
import type { DevPulseState, TalkingMediaKind, TalkingTag, TalkingUploadMeta } from '../../types';
import { formatBytes, formatTimeShort, getTodayKey } from '../../utils/date';
import { Badge, Card, SectionHeader } from '../ui/Primitives';

interface TalkingSkillsViewProps {
  state: DevPulseState;
  onAddUpload: (meta: TalkingUploadMeta) => void;
  onUpdateReviewNote: (id: string, note: string) => void;
  onDeleteUpload: (id: string) => void;
  onToggleDailyComplete: (dateKey: string) => void;
}

const TAGS: TalkingTag[] = [
  'Self Intro',
  'Project Explanation',
  'HR Question',
  'Technical Walkthrough',
];

function detectKind(file: File): TalkingMediaKind {
  const name = file.name.toLowerCase();
  if (file.type.startsWith('audio/') || /\.(mp3|wav|m4a)$/.test(name)) return 'audio';
  if (file.type.startsWith('video/') || /\.(mp4|mov)$/.test(name)) return 'video';
  if (name.endsWith('.webm')) {
    return file.type.startsWith('video/') ? 'video' : 'audio';
  }
  return 'document';
}

export const TalkingSkillsView: React.FC<TalkingSkillsViewProps> = ({
  state,
  onAddUpload,
  onUpdateReviewNote,
  onDeleteUpload,
  onToggleDailyComplete,
}) => {
  const todayKey = getTodayKey();
  const [selectedTag, setSelectedTag] = useState<TalkingTag>('Self Intro');
  const [filterTag, setFilterTag] = useState<TalkingTag | 'All'>('All');
  const [selfNote, setSelfNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // MediaRecorder state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Blob URL cache for playback
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [textPreviews, setTextPreviews] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  // Load blob URLs for stored uploads
  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      for (const item of state.talkingUploads) {
        if (blobUrls[item.id]) continue;
        try {
          const blob = await getMediaBlob(item.id);
          if (!blob || !active) continue;
          const url = URL.createObjectURL(blob);
          setBlobUrls((prev) => ({ ...prev, [item.id]: url }));
          if (item.kind === 'document' && !item.fileName.toLowerCase().endsWith('.pdf')) {
            const txt = await blob.text();
            if (active) {
              setTextPreviews((prev) => ({ ...prev, [item.id]: txt.slice(0, 600) }));
            }
          }
        } catch {
          // ignore missing blob
        }
      }
    };
    loadAll();
    return () => {
      active = false;
    };
  }, [state.talkingUploads]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError('');
    for (const file of Array.from(files)) {
      const okExt = /\.(mp3|wav|m4a|webm|mp4|mov|txt|md|pdf)$/i.test(file.name);
      if (!okExt) {
        setUploadError(`Unsupported file: ${file.name}. Use audio, video, .txt, .md, or .pdf.`);
        continue;
      }
      const id = `talk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveMediaBlob(id, file);
      const url = URL.createObjectURL(file);
      setBlobUrls((prev) => ({ ...prev, [id]: url }));
      const kind = detectKind(file);
      if (kind === 'document' && !file.name.toLowerCase().endsWith('.pdf')) {
        const txt = await file.text();
        setTextPreviews((prev) => ({ ...prev, [id]: txt.slice(0, 600) }));
      }
      onAddUpload({
        id,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        kind,
        tag: selectedTag,
        selfReviewNote: selfNote.trim(),
        createdAt: new Date().toISOString(),
        dateKey: todayKey,
      });
    }
    setSelfNote('');
  };

  const startRecording = async () => {
    setUploadError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const id = `talk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await saveMediaBlob(id, blob);
        const url = URL.createObjectURL(blob);
        setBlobUrls((prev) => ({ ...prev, [id]: url }));
        onAddUpload({
          id,
          fileName: `mic-recording-${todayKey}.webm`,
          mimeType: 'audio/webm',
          sizeBytes: blob.size,
          kind: 'audio',
          tag: selectedTag,
          selfReviewNote: selfNote.trim(),
          createdAt: new Date().toISOString(),
          dateKey: todayKey,
        });
        setSelfNote('');
        setRecordSeconds(0);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setUploadError('Microphone access denied or unavailable in this browser.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleDelete = async (id: string) => {
    await deleteMediaBlob(id);
    if (blobUrls[id]) URL.revokeObjectURL(blobUrls[id]);
    onDeleteUpload(id);
  };

  const doneToday = state.talkingCompletedDates.includes(todayKey);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Talking Skills Studio
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Record or upload audio, video, and scripts for remote interview fluency (stored locally in IndexedDB)
          </p>
        </div>

        <button
          onClick={() => onToggleDailyComplete(todayKey)}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            doneToday
              ? 'bg-[#FAF3D3] text-[#0B0B0C]'
              : 'border border-[#232329] bg-[#131316] text-[#F5F5F7] hover:border-[#F5C563]/50'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {doneToday ? 'Today’s Session Complete' : 'Mark Daily Session Complete'}
        </button>
      </div>

      {/* Upload & Recorder Card */}
      <Card>
        <SectionHeader
          title="Upload or Record Practice Clip"
          subtitle="Tag your recording and add a quick self-review note before or after uploading"
        />

        <div className="mb-4 flex flex-wrap gap-1.5">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedTag === tag
                  ? 'border-[#F5C563]/50 bg-[#F5C563]/15 text-[#FAF3D3]'
                  : 'border-[#232329] bg-[#0B0B0C] text-[#A1A1AA] hover:text-[#F5F5F7]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={selfNote}
          onChange={(e) => setSelfNote(e.target.value)}
          placeholder="Optional self-review note (e.g. Pacing was solid, reduce 'um' fillers)"
          className="mb-4 w-full rounded-lg border border-[#232329] bg-[#0B0B0C] px-3 py-2 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#F5C563]/50 focus:outline-none"
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`md:col-span-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-[#F5C563] bg-[#F5C563]/10'
                : 'border-[#2E2E36] bg-[#0B0B0C] hover:border-[#F5C563]/50'
            }`}
          >
            <Upload className="h-6 w-6 text-[#F5C563]" />
            <p className="mt-2 text-xs font-medium text-[#F5F5F7]">
              Drop audio, video, or transcript files here, or click to browse
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#8E8E98]">
              .mp3, .wav, .m4a, .webm, .mp4, .mov, .txt, .md, .pdf
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".mp3,.wav,.m4a,.webm,.mp4,.mov,.txt,.md,.pdf"
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
          </div>

          {/* In-Browser Mic Recorder */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#232329] bg-[#0B0B0C] p-6 text-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full border ${
                recording
                  ? 'border-red-500 bg-red-500/15 text-red-400 animate-pulse'
                  : 'border-[#232329] bg-[#131316] text-[#F5C563]'
              }`}
            >
              <Mic className="h-5 w-5" />
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-[#F5F5F7]">
              {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
              {String(recordSeconds % 60).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                recording
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-[#FAF3D3] text-[#0B0B0C] hover:bg-[#FAF3D3]'
              }`}
            >
              {recording ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  Stop & Save
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" />
                  Record Mic
                </>
              )}
            </button>
          </div>
        </div>

        {uploadError && <p className="mt-3 font-mono text-xs text-red-400">{uploadError}</p>}
      </Card>

      {/* Uploaded Clips & Notes List */}
      <Card>
        <SectionHeader
          title="Recorded & Uploaded Sessions"
          subtitle={`${state.talkingUploads.length} total items stored locally`}
          right={
            <div className="flex flex-wrap gap-1">
              {(['All', ...TAGS] as const).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setFilterTag(tag)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    filterTag === tag
                      ? 'bg-[#FAF3D3] text-[#0B0B0C]'
                      : 'border border-[#232329] bg-[#0B0B0C] text-[#8E8E98] hover:text-[#F5F5F7]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          }
        />

        {state.talkingUploads.filter((u) => filterTag === 'All' || u.tag === filterTag).length === 0 ? (
          <div className="rounded-lg border border-[#232329] bg-[#0B0B0C] p-8 text-center space-y-3">
            <p className="text-xs text-[#8E8E98]">
              {state.talkingUploads.length === 0
                ? 'No practice clips yet. Record a 60-second Self Intro or upload a video walkthrough.'
                : `No clips tagged "${filterTag}".`}
            </p>
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C563] px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#FAF3D3]"
            >
              <Mic className="h-3.5 w-3.5" />
              Start 60s Mic Recording
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {state.talkingUploads
              .filter((u) => filterTag === 'All' || u.tag === filterTag)
              .map((item) => {
              const url = blobUrls[item.id];
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#232329] bg-[#0B0B0C] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {item.kind === 'audio' ? (
                        <Volume2 className="h-4 w-4 text-[#F5C563]" />
                      ) : item.kind === 'video' ? (
                        <Video className="h-4 w-4 text-[#F5C563]" />
                      ) : (
                        <FileText className="h-4 w-4 text-[#F5C563]" />
                      )}
                      <div>
                        <div className="text-xs font-semibold text-[#F5F5F7]">{item.fileName}</div>
                        <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[#8E8E98]">
                          <span>{item.dateKey}</span>
                          <span>•</span>
                          <span>{formatTimeShort(item.createdAt)}</span>
                          <span>•</span>
                          <span>{formatBytes(item.sizeBytes)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="lime">{item.tag}</Badge>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="text-[#8E8E98] hover:text-red-400"
                        aria-label="Delete upload"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Playback / Preview */}
                  {url && item.kind === 'audio' && (
                    <audio controls src={url} className="w-full h-9" />
                  )}
                  {url && item.kind === 'video' && (
                    <video
                      controls
                      src={url}
                      className="max-h-64 w-full rounded-lg border border-[#232329] bg-black"
                    />
                  )}
                  {item.kind === 'document' && (
                    <div className="rounded border border-[#232329] bg-[#131316] p-3">
                      {textPreviews[item.id] ? (
                        <pre className="whitespace-pre-wrap font-mono text-[11px] text-[#A1A1AA]">
                          {textPreviews[item.id]}
                        </pre>
                      ) : url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-xs text-[#FAF3D3] underline"
                        >
                          Open {item.fileName}
                        </a>
                      ) : null}
                    </div>
                  )}

                  {/* Editable Self-Review Note */}
                  <input
                    type="text"
                    value={item.selfReviewNote}
                    onChange={(e) => onUpdateReviewNote(item.id, e.target.value)}
                    placeholder="Add self-review note..."
                    className="w-full rounded border border-[#232329] bg-[#131316] px-2.5 py-1.5 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#F5C563]/40 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
