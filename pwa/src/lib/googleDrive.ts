import { cacheMediaBlob, getCachedMediaBlob } from './offlineStore';
import type { Curriculum, Lesson, MediaTrack, ModuleId, QuizQuestion, StudyState } from './types';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly';

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
}

interface TokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

let accessToken: string | null = null;
let tokenExpiresAt = 0;

export function getStoredAccessToken(): string | null {
  if (accessToken && Date.now() < tokenExpiresAt) {
    return accessToken;
  }
  return null;
}

export function clearAccessToken(): void {
  accessToken = null;
  tokenExpiresAt = 0;
}

export function requestGoogleAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const existing = getStoredAccessToken();
    if (existing) {
      resolve(existing);
      return;
    }

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('Google Identity Services script has not loaded yet.'));
      return;
    }

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error ?? 'Failed to obtain Google Drive access token.'));
          return;
        }
        accessToken = resp.access_token;
        tokenExpiresAt = Date.now() + 50 * 60 * 1000;
        resolve(resp.access_token);
      },
    });

    client.requestAccessToken({ prompt: '' });
  });
}

async function driveFetch(path: string, token: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${DRIVE_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Drive API error (${res.status}): ${text}`);
  }
  return res;
}

async function findFolderId(name: string, token: string, parentId?: string): Promise<string | null> {
  const clauses = [
    `name = '${name.replace(/'/g, "\\'")}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    `trashed = false`,
  ];
  if (parentId) {
    clauses.push(`'${parentId}' in parents`);
  }
  const q = encodeURIComponent(clauses.join(' and '));
  const res = await driveFetch(`/files?q=${q}&fields=files(id,name,mimeType)&pageSize=10`, token);
  const data = (await res.json()) as { files?: DriveFile[] };
  return data.files?.[0]?.id ?? null;
}

async function listFolderFiles(folderId: string, token: string): Promise<DriveFile[]> {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const res = await driveFetch(`/files?q=${q}&fields=files(id,name,mimeType)&pageSize=200`, token);
  const data = (await res.json()) as { files?: DriveFile[] };
  return data.files ?? [];
}

async function downloadTextFile(fileId: string, token: string): Promise<string> {
  const res = await driveFetch(`/files/${fileId}?alt=media`, token);
  return res.text();
}

export interface StudyAppHandles {
  rootId: string;
  lessonsFolderId: string | null;
  mediaFolderId: string | null;
  studyStateFileId: string | null;
}

async function createFolder(name: string, token: string, parentId?: string): Promise<string> {
  const metadata: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }
  const res = await driveFetch('/files?fields=id', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  });
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function locateStudyApp(token: string): Promise<StudyAppHandles> {
  let rootId = await findFolderId('_StudyApp', token);
  if (!rootId) {
    rootId = await createFolder('_StudyApp', token);
  }
  const [existingLessonsId, existingMediaId, rootFiles] = await Promise.all([
    findFolderId('lessons', token, rootId),
    findFolderId('media', token, rootId),
    listFolderFiles(rootId, token),
  ]);

  const [lessonsFolderId, mediaFolderId] = await Promise.all([
    existingLessonsId ?? createFolder('lessons', token, rootId),
    existingMediaId ?? createFolder('media', token, rootId),
  ]);

  const studyStateFileId = rootFiles.find((f) => f.name === 'study_state.json')?.id ?? null;
  return { rootId, lessonsFolderId, mediaFolderId, studyStateFileId };
}

export function parseLessonMarkdown(
  slug: string,
  rawMarkdown: string,
  driveFileId?: string
): Lesson {
  const fmMatch = rawMarkdown.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fmMatch) {
    return {
      slug,
      title: slug.replace(/-/g, ' '),
      moduleId: 'mod-1',
      relevanceScore: 3,
      sourceFile: `${slug}.md`,
      createdAt: new Date().toISOString(),
      audioFile: null,
      wikilinks: [],
      bodyMarkdown: rawMarkdown,
      driveFileId,
    };
  }

  const [, frontmatter, body] = fmMatch;
  const getField = (key: string): string | undefined => {
    const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
    return match?.[1]?.trim().replace(/^["']|["']$/g, '');
  };

  const wikilinks: string[] = [];
  const wlBlock = frontmatter.match(/wikilinks:\s*\n((?:\s+-\s+.+\n?)*)/);
  if (wlBlock) {
    for (const line of wlBlock[1].split('\n')) {
      const item = line.replace(/^\s*-\s*/, '').trim().replace(/^["']|["']$/g, '');
      if (item) wikilinks.push(item);
    }
  }

  const rawMod = getField('module_id') ?? 'mod-1';
  const moduleId = (/^mod-[1-6]$/.test(rawMod) ? rawMod : 'mod-1') as ModuleId;
  const audioVal = getField('audio_file');

  return {
    slug,
    title: getField('title') ?? slug,
    moduleId,
    relevanceScore: Number(getField('relevance_score') ?? 4),
    sourceFile: getField('source_file') ?? `${slug}.md`,
    createdAt: getField('created_at') ?? new Date().toISOString(),
    audioFile: audioVal && audioVal !== 'null' ? audioVal : null,
    wikilinks,
    bodyMarkdown: body.trim(),
    driveFileId,
  };
}

export async function fetchAllStudyData(token: string, handles: StudyAppHandles): Promise<{
  curriculum: Curriculum | null;
  quizBank: QuizQuestion[];
  studyState: StudyState | null;
  lessons: Lesson[];
  mediaTracks: MediaTrack[];
}> {
  const rootFiles = await listFolderFiles(handles.rootId, token);
  const byName = new Map(rootFiles.map((f) => [f.name, f.id]));

  const curriculumId = byName.get('curriculum.json');
  const quizBankId = byName.get('quiz_bank.json');
  const studyStateId = byName.get('study_state.json');

  const [curriculumRaw, quizRaw, stateRaw] = await Promise.all([
    curriculumId ? downloadTextFile(curriculumId, token) : Promise.resolve(null),
    quizBankId ? downloadTextFile(quizBankId, token) : Promise.resolve(null),
    studyStateId ? downloadTextFile(studyStateId, token) : Promise.resolve(null),
  ]);

  const curriculum = curriculumRaw ? (JSON.parse(curriculumRaw) as Curriculum) : null;
  const quizBank = quizRaw
    ? ((JSON.parse(quizRaw) as { questions?: QuizQuestion[] }).questions ?? [])
    : [];
  const studyState = stateRaw ? (JSON.parse(stateRaw) as StudyState) : null;

  const lessonFiles = handles.lessonsFolderId
    ? (await listFolderFiles(handles.lessonsFolderId, token)).filter((f) =>
        f.name.endsWith('.md')
      )
    : [];

  const lessons = (
    await Promise.all(
      lessonFiles.map(async (f) => {
        const slug = f.name.replace(/\.md$/, '');
        const text = await downloadTextFile(f.id, token);
        return parseLessonMarkdown(slug, text, f.id);
      })
    )
  ).sort((a, b) => a.moduleId.localeCompare(b.moduleId) || a.slug.localeCompare(b.slug));

  const mediaFiles = handles.mediaFolderId
    ? (await listFolderFiles(handles.mediaFolderId, token)).filter(
        (f) => f.name.endsWith('.mp3') || f.name.endsWith('.mp4')
      )
    : [];

  const lessonByAudio = new Map(
    lessons.filter((l) => l.audioFile).map((l) => [l.audioFile as string, l])
  );

  const mediaTracks: MediaTrack[] = mediaFiles.map((f) => {
    const matchedLesson = lessonByAudio.get(f.name);
    const slug = matchedLesson?.slug ?? f.name.replace(/\.(mp3|mp4)$/, '');
    return {
      id: f.id,
      title: matchedLesson?.title ?? slug.replace(/-/g, ' '),
      slug,
      moduleId: matchedLesson?.moduleId ?? 'mod-1',
      fileName: f.name,
      mimeType: f.name.endsWith('.mp4') ? 'video/mp4' : 'audio/mpeg',
      driveFileId: f.id,
    };
  });

  return { curriculum, quizBank, studyState, lessons, mediaTracks };
}

let saveStateChain: Promise<string> = Promise.resolve('');

export function saveStudyStateToDrive(
  token: string,
  handles: StudyAppHandles,
  state: StudyState
): Promise<string> {
  const next = saveStateChain
    .catch(() => '')
    .then(() => performSaveStudyState(token, handles, state));
  saveStateChain = next;
  return next;
}

async function performSaveStudyState(
  token: string,
  handles: StudyAppHandles,
  state: StudyState
): Promise<string> {
  const payload = JSON.stringify(state, null, 2);

  if (handles.studyStateFileId) {
    const res = await fetch(
      `${DRIVE_UPLOAD_BASE}/files/${handles.studyStateFileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: payload,
      }
    );
    if (res.ok) {
      return handles.studyStateFileId;
    }
    if (res.status !== 403 && res.status !== 404) {
      throw new Error(`Failed to update study_state.json (${res.status})`);
    }
  }

  const boundary = 'agentflow_boundary_7f3a';
  const metadata = JSON.stringify({
    name: 'study_state.json',
    parents: [handles.rootId],
    mimeType: 'application/json',
  });
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${payload}\r\n--${boundary}--`;

  const res = await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!res.ok) {
    throw new Error(`Failed to create study_state.json (${res.status})`);
  }
  const created = (await res.json()) as { id: string };
  handles.studyStateFileId = created.id;
  return created.id;
}

export async function resolveMediaBlobUrl(
  fileId: string,
  token: string | null
): Promise<string> {
  const cached = await getCachedMediaBlob(fileId);
  if (cached) {
    return URL.createObjectURL(cached);
  }
  if (!token) {
    throw new Error('Cannot stream Drive media whilst offline without a cached copy.');
  }
  const res = await driveFetch(`/files/${fileId}?alt=media`, token);
  const blob = await res.blob();
  await cacheMediaBlob(fileId, blob);
  return URL.createObjectURL(blob);
}
