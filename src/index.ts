export type ApiSuccess<T> = {
  status: number;
  message: string;
  data: T;
};

export type ApiError = {
  status: number;
  message: string;
  data?: unknown;
};

export type FileRecord = {
  _id?: string;
  fileId?: string;
  cloudId?: string;
  filename: string;
  originalFilename?: string;
  url: string | null;
  visibility?: 'public' | 'private';
  size: number;
  mimeType: string;
  width?: number;
  height?: number;
  folderId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type Folder = {
  _id: string;
  name: string;
  parentId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type Metrics = {
  totalFiles: number;
  totalStorageBytes: number;
  averageFileSize: number;
  storageLimitBytes: number;
  storageRemainingBytes: number;
  storageUsedPercent: number;
  uploadsLast7Days: number;
  latestUploadAt?: string | null;
  byMimeType: Record<string, number>;
};

export type FetchLike = typeof fetch;

export type RetryOptions = {
  retries: number;
  retryDelayMs?: number;
  retryOn?: number[];
};

export type VaultSensClientOptions = {
  baseUrl: string;
  apiKey?: string;
  apiSecret?: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  retry?: RetryOptions;
};

export type CompressionLevel = 'none' | 'low' | 'medium' | 'high';

export type UploadOptions = {
  name?: string;
  compression?: CompressionLevel;
  filename?: string;
  mimeType?: string;
  folderId?: string;
  visibility?: 'public' | 'private';
  /** Called as a large file uploads in parts (files above the chunked upload threshold). */
  onProgress?: (progress: UploadProgress) => void;
};

export type UploadProgress = {
  uploadedBytes: number;
  totalBytes: number;
  /** 0–100 */
  percent: number;
};

/** A chunked upload in progress (see uploadLargeFile). */
export type UploadSession = {
  id: string;
  filename: string;
  size: number;
  partSize: number;
  totalParts: number;
  receivedParts: number[];
  status: 'open' | 'completing' | 'completed' | 'failed' | 'aborted';
  fileId?: string | null;
  /** Why the last attempt to complete failed or was interrupted. */
  error?: { status: number; message: string } | null;
  /** The stored file, once status is "completed" (returned by getUpload). */
  file?: FileRecord;
  expiresAt: string;
};

export type CompleteUploadOptions = {
  /** How often to check a large upload that is being finished in the background. Default 3000 ms. */
  pollIntervalMs?: number;
  /** Give up waiting after this long. Default 6 hours. */
  timeoutMs?: number;
};

/** Files larger than this are uploaded in parts automatically (the single-request limit is 50 MB). */
export const CHUNKED_UPLOAD_THRESHOLD = 45 * 1024 * 1024;

export type TransformOptions = {
  width?: number;
  height?: number;
  format?: string;
  quality?: number | string;
  fit?: 'inside' | 'cover' | 'contain' | 'fill' | 'outside';
};

/**
 * Error codes returned by the VaultSens API.
 *
 * Upload / plan-limit errors
 *   FILE_TOO_LARGE        – 413  file exceeds plan's maxFileSizeBytes
 *   STORAGE_LIMIT         – 413  total storage quota exceeded
 *   FILE_COUNT_LIMIT      – 403  plan's maxFilesCount reached
 *   MIME_TYPE_NOT_ALLOWED – 415  file type blocked by plan
 *   COMPRESSION_NOT_ALLOWED – 403  compression level not permitted by plan
 *   SUBSCRIPTION_INACTIVE – 402  user subscription is not active
 *   FOLDER_COUNT_LIMIT    – 403  plan's maxFoldersCount reached
 *
 * Auth errors
 *   EMAIL_ALREADY_REGISTERED – 400  duplicate email on register
 *   EMAIL_NOT_VERIFIED        – 403  login attempted before verifying email
 *   INVALID_CREDENTIALS       – 400  wrong email or password
 *   INVALID_OTP               – 400  bad/expired verification code
 *
 * Generic
 *   UNAUTHORIZED – 401
 *   NOT_FOUND    – 404
 *   TIMEOUT      – 408
 */
export const VaultSensErrorCode = {
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  STORAGE_LIMIT: 'STORAGE_LIMIT',
  FILE_COUNT_LIMIT: 'FILE_COUNT_LIMIT',
  MIME_TYPE_NOT_ALLOWED: 'MIME_TYPE_NOT_ALLOWED',
  COMPRESSION_NOT_ALLOWED: 'COMPRESSION_NOT_ALLOWED',
  SUBSCRIPTION_INACTIVE: 'SUBSCRIPTION_INACTIVE',
  FOLDER_COUNT_LIMIT: 'FOLDER_COUNT_LIMIT',
  EMAIL_ALREADY_REGISTERED: 'EMAIL_ALREADY_REGISTERED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  INVALID_OTP: 'INVALID_OTP',
  UNAUTHORIZED: 'UNAUTHORIZED',
  NOT_FOUND: 'NOT_FOUND',
  TIMEOUT: 'TIMEOUT',
  UNKNOWN: 'UNKNOWN',
} as const;

export type VaultSensErrorCode = typeof VaultSensErrorCode[keyof typeof VaultSensErrorCode];

function resolveErrorCode(status: number, message: string): VaultSensErrorCode {
  const m = message.toLowerCase();
  if (status === 413 && m.includes('storage limit')) return VaultSensErrorCode.STORAGE_LIMIT;
  if (status === 413) return VaultSensErrorCode.FILE_TOO_LARGE;
  if (status === 415) return VaultSensErrorCode.MIME_TYPE_NOT_ALLOWED;
  if (status === 402) return VaultSensErrorCode.SUBSCRIPTION_INACTIVE;
  if (status === 403 && m.includes('compression')) return VaultSensErrorCode.COMPRESSION_NOT_ALLOWED;
  if (status === 403 && m.includes('folder')) return VaultSensErrorCode.FOLDER_COUNT_LIMIT;
  if (status === 403 && (m.includes('file') || m.includes('maximum'))) return VaultSensErrorCode.FILE_COUNT_LIMIT;
  if (status === 403 && m.includes('email')) return VaultSensErrorCode.EMAIL_NOT_VERIFIED;
  if (status === 400 && m.includes('already registered')) return VaultSensErrorCode.EMAIL_ALREADY_REGISTERED;
  if (status === 400 && (m.includes('invalid email or password') || m.includes('invalid credentials'))) return VaultSensErrorCode.INVALID_CREDENTIALS;
  if (status === 400 && m.includes('otp')) return VaultSensErrorCode.INVALID_OTP;
  if (status === 401) return VaultSensErrorCode.UNAUTHORIZED;
  if (status === 404) return VaultSensErrorCode.NOT_FOUND;
  if (status === 408) return VaultSensErrorCode.TIMEOUT;
  return VaultSensErrorCode.UNKNOWN;
}

export class VaultSensError extends Error {
  status: number;
  code: VaultSensErrorCode;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'VaultSensError';
    this.status = status;
    this.code = resolveErrorCode(status, message);
    this.data = data;
  }
}

export class VaultSensClient {
  private baseUrl: string;
  private apiKey?: string;
  private apiSecret?: string;
  private fetchImpl: FetchLike;
  private timeoutMs: number;
  private retry: Required<RetryOptions>;

  constructor(options: VaultSensClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.apiKey = options.apiKey;
    this.apiSecret = options.apiSecret;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 30000;
    this.retry = {
      retries: options.retry?.retries ?? 2,
      retryDelayMs: options.retry?.retryDelayMs ?? 400,
      retryOn: options.retry?.retryOn ?? [429, 500, 502, 503, 504],
    };
  }

  setAuth(apiKey: string, apiSecret: string) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
  }

  setTimeout(timeoutMs: number) {
    this.timeoutMs = timeoutMs;
  }

  setRetry(options: RetryOptions) {
    this.retry = {
      retries: options.retries,
      retryDelayMs: options.retryDelayMs ?? this.retry.retryDelayMs,
      retryOn: options.retryOn ?? this.retry.retryOn,
    };
  }

  /**
   * Upload one file. Files over CHUNKED_UPLOAD_THRESHOLD (45 MB) are sent in parts automatically,
   * so files up to your plan's limit (e.g. 200 MB) work. Pass `onProgress` to follow large uploads.
   */
  async uploadFile(file: Blob, options: UploadOptions = {}): Promise<ApiSuccess<FileRecord>> {
    if (file.size > CHUNKED_UPLOAD_THRESHOLD) {
      return this.uploadLargeFile(file, options);
    }
    const form = new FormData();
    const name = options.filename || (file instanceof File ? file.name : '') || 'file';
    form.append('file', normalizeUploadBlob(file, name, options.mimeType), name);
    if (options.name) {
      form.append('name', options.name);
    }
    if (options.compression !== undefined) {
      form.append('compression', options.compression);
    }
    if (options.folderId) {
      form.append('folderId', options.folderId);
    }
    if (options.visibility) form.append('visibility', options.visibility);

    return this.request<ApiSuccess<FileRecord>>('/api/v1/files/upload', {
      method: 'POST',
      body: form,
    });
  }

  /**
   * Upload a file in parts (any size up to your plan's limit). uploadFile calls this for large files.
   * Each part is retried like any request; if the upload fails, its parts are deleted on the server.
   */
  async uploadLargeFile(file: Blob, options: UploadOptions = {}): Promise<ApiSuccess<FileRecord>> {
    const filename = options.filename || (file instanceof File ? file.name : '') || 'file';
    const ext = filename.includes('.') ? filename.slice(filename.lastIndexOf('.')) : '';
    // Same rule as single uploads: a custom name without an extension keeps the original one.
    const finalName = options.name ? (options.name.includes('.') ? options.name : `${options.name}${ext}`) : filename;
    const { data: session } = await this.startUpload({
      filename: finalName,
      size: file.size,
      mimeType: resolveUploadMimeType(file, filename, options.mimeType),
      folderId: options.folderId,
      compression: options.compression,
      visibility: options.visibility,
    });
    try {
      let uploadedBytes = 0;
      for (let n = 1; n <= session.totalParts; n++) {
        const part = file.slice((n - 1) * session.partSize, Math.min(n * session.partSize, file.size));
        await this.uploadPart(session.id, n, part);
        uploadedBytes += part.size;
        options.onProgress?.({ uploadedBytes, totalBytes: file.size, percent: Math.round((uploadedBytes / file.size) * 100) });
      }
      return await this.completeUpload(session.id);
    } catch (error) {
      await this.abortUpload(session.id).catch(() => undefined);
      throw error;
    }
  }

  /** Low-level chunked upload: start a session. Most apps should use uploadFile/uploadLargeFile. */
  async startUpload(input: {
    filename: string;
    size: number;
    mimeType?: string;
    folderId?: string;
    compression?: CompressionLevel;
    visibility?: 'public' | 'private';
  }): Promise<ApiSuccess<UploadSession>> {
    return this.request<ApiSuccess<UploadSession>>('/api/v1/uploads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  }

  /** Send part `partNumber` (1-based). Every part is `partSize` bytes except the last. Re-sending replaces it. */
  async uploadPart(uploadId: string, partNumber: number, data: Blob): Promise<ApiSuccess<{ partNumber: number; receivedParts: number; totalParts: number }>> {
    return this.request(
      `/api/v1/uploads/${encodeURIComponent(uploadId)}/parts/${partNumber}`,
      { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: data },
      // A 16 MB part needs longer than a normal request on a slow connection.
      Math.max(this.timeoutMs, 120000)
    );
  }

  /** Status of a chunked upload, including which parts arrived (to resume after an interruption). */
  async getUpload(uploadId: string): Promise<ApiSuccess<UploadSession>> {
    return this.request<ApiSuccess<UploadSession>>(`/api/v1/uploads/${encodeURIComponent(uploadId)}`, { method: 'GET' });
  }

  /**
   * Join the parts and store the file. Safe to retry; returns the same file record as uploadFile.
   * Large files are finished in the background: the API answers 202 and this method waits, checking the
   * upload every few seconds, until the file is ready (or the upload fails).
   */
  async completeUpload(uploadId: string, options: CompleteUploadOptions = {}): Promise<ApiSuccess<FileRecord>> {
    const pollIntervalMs = options.pollIntervalMs ?? 3000;
    const deadline = Date.now() + (options.timeoutMs ?? 6 * 3600 * 1000);
    const path = `/api/v1/uploads/${encodeURIComponent(uploadId)}`;

    // Returns the file, or null if the server is still working on it.
    const callComplete = async (): Promise<ApiSuccess<FileRecord> | null> => {
      try {
        const result = await this.request<ApiSuccess<FileRecord | UploadSession>>(
          `${path}/complete`,
          { method: 'POST' },
          Math.max(this.timeoutMs, 120000)
        );
        const data = result.data as UploadSession;
        if (data && data.status === 'completing' && 'totalParts' in data) return null; // 202
        return result as ApiSuccess<FileRecord>;
      } catch (error) {
        // A proxy timeout or dropped connection: the server may still be finishing the file.
        if (error instanceof VaultSensError && [0, 408, 502, 503, 504, 524].includes(error.status)) return null;
        throw error;
      }
    };

    let resumes = 0;
    let done = await callComplete();
    while (!done) {
      if (Date.now() > deadline) throw new VaultSensError('Timed out waiting for the upload to finish', 408);
      await this.sleep(pollIntervalMs);
      let session: UploadSession;
      try {
        session = (await this.getUpload(uploadId)).data;
      } catch (error) {
        if (error instanceof VaultSensError && (error.status === 0 || error.status >= 500 || error.status === 408)) continue;
        throw error;
      }
      if (session.status === 'completed' && session.file) {
        return { status: 200, message: 'File uploaded successfully', data: session.file };
      }
      if (session.status === 'completed') {
        done = await callComplete(); // older API: ask for the file again
        continue;
      }
      if (session.status === 'failed' || session.status === 'aborted') {
        throw new VaultSensError(session.error?.message || `Upload ${session.status}`, session.error?.status || 410, session);
      }
      if (session.status === 'open') {
        // Completing was interrupted (e.g. a server restart) or parts are missing.
        if (session.error?.status === 400 || resumes >= 5) {
          throw new VaultSensError(session.error?.message || 'The upload could not be completed', session.error?.status || 500, session);
        }
        resumes += 1;
        done = await callComplete(); // resumes where it stopped
      }
    }
    return done;
  }

  /** Cancel a chunked upload and delete its parts. */
  async abortUpload(uploadId: string): Promise<ApiSuccess<null>> {
    return this.request<ApiSuccess<null>>(`/api/v1/uploads/${encodeURIComponent(uploadId)}`, { method: 'DELETE' });
  }

  async uploadFiles(
    files: Array<{ file: Blob; filename?: string; mimeType?: string }>,
    options: UploadOptions = {}
  ): Promise<ApiSuccess<FileRecord[]>> {
    const form = new FormData();
    files.forEach((item) => {
      const filename = item.filename || (item.file instanceof File ? item.file.name : '') || 'file';
      form.append('files', normalizeUploadBlob(item.file, filename, item.mimeType), filename);
    });
    if (options.name) {
      form.append('name', options.name);
    }
    if (options.compression !== undefined) {
      form.append('compression', options.compression);
    }
    if (options.folderId) {
      form.append('folderId', options.folderId);
    }
    if (options.visibility) form.append('visibility', options.visibility);

    return this.request<ApiSuccess<FileRecord[]>>('/api/v1/files/upload', {
      method: 'POST',
      body: form,
    });
  }

  async listFiles(folderId?: string): Promise<ApiSuccess<FileRecord[]>> {
    const param = folderId ?? 'all';
    const path = `/api/v1/files?folderId=${encodeURIComponent(param)}`;
    return this.request<ApiSuccess<FileRecord[]>>(path, { method: 'GET' });
  }

  async listFolders(): Promise<ApiSuccess<Folder[]>> {
    return this.request<ApiSuccess<Folder[]>>('/api/v1/folders', { method: 'GET' });
  }

  async createFolder(name: string, parentId?: string): Promise<ApiSuccess<Folder>> {
    return this.request<ApiSuccess<Folder>>('/api/v1/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parentId }),
    });
  }

  async renameFolder(folderId: string, name: string): Promise<ApiSuccess<Folder>> {
    return this.request<ApiSuccess<Folder>>(`/api/v1/folders/${folderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
  }

  async deleteFolder(folderId: string): Promise<ApiSuccess<null>> {
    return this.request<ApiSuccess<null>>(`/api/v1/folders/${folderId}`, { method: 'DELETE' });
  }

  async getFileMetadata(fileId: string): Promise<ApiSuccess<FileRecord>> {
    return this.request<ApiSuccess<FileRecord>>(`/api/v1/files/metadata/${fileId}`, {
      method: 'GET',
    });
  }

  async setFileVisibility(fileId: string, visibility: 'public' | 'private'): Promise<ApiSuccess<FileRecord>> {
    return this.request(`/api/v1/files/${encodeURIComponent(fileId)}/visibility`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visibility }),
    });
  }

  /** Call on a trusted server only. Never expose an API key or secret to a browser. */
  async createPlaybackGrant(fileId: string, expiresInSeconds = 900): Promise<ApiSuccess<{ url: string; expiresAt: string }>> {
    return this.request(`/api/v1/files/${encodeURIComponent(fileId)}/playback-grants`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresInSeconds }),
    });
  }

  async createMediaPackage(entrypoint: string, files: Array<{ path: string; fileId: string }>): Promise<ApiSuccess<{ id: string; entrypoint: string; visibility: string }>> {
    return this.request('/api/v1/media/packages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entrypoint, files }),
    });
  }

  async setMediaPackageVisibility(packageId: string, visibility: 'public' | 'private'): Promise<ApiSuccess<{ id: string; visibility: string }>> {
    return this.request(`/api/v1/media/packages/${encodeURIComponent(packageId)}/visibility`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visibility }),
    });
  }

  async deleteMediaPackage(packageId: string): Promise<ApiSuccess<{ id: string }>> {
    return this.request<ApiSuccess<{ id: string }>>(`/api/v1/media/packages/${packageId}`, { method: 'DELETE' });
  }

  /** Call on a trusted server only. The URL is scoped to this package. */
  async createMediaPackagePlaybackGrant(packageId: string, expiresInSeconds = 900): Promise<ApiSuccess<{ url: string; expiresAt: string }>> {
    return this.request(`/api/v1/media/packages/${encodeURIComponent(packageId)}/playback-grants`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresInSeconds }),
    });
  }

  async updateFile(fileId: string, file: Blob, options: UploadOptions = {}): Promise<ApiSuccess<FileRecord>> {
    const form = new FormData();
    const name = options.filename || (file instanceof File ? file.name : '') || 'file';
    form.append('file', normalizeUploadBlob(file, name, options.mimeType), name);
    if (options.name) {
      form.append('name', options.name);
    }
    if (options.compression !== undefined) {
      form.append('compression', options.compression);
    }

    return this.request<ApiSuccess<FileRecord>>(`/api/v1/files/${fileId}`, {
      method: 'PUT',
      body: form,
    });
  }

  async deleteFile(fileId: string): Promise<ApiSuccess<null>> {
    return this.request<ApiSuccess<null>>(`/api/v1/files/${fileId}`, {
      method: 'DELETE',
    });
  }

  async getMetrics(): Promise<ApiSuccess<Metrics>> {
    return this.request<ApiSuccess<Metrics>>('/api/v1/metrics', {
      method: 'GET',
    });
  }

  buildFileUrl(fileId: string, options: TransformOptions = {}) {
    const url = new URL(`${this.baseUrl}/api/v1/files/${fileId}`);
    if (options.width) url.searchParams.set('width', String(options.width));
    if (options.height) url.searchParams.set('height', String(options.height));
    if (options.format) url.searchParams.set('format', options.format);
    if (options.quality !== undefined) url.searchParams.set('quality', String(options.quality));
    if (options.fit) url.searchParams.set('fit', options.fit);
    return url.toString();
  }

  private async request<T>(path: string, init: RequestInit, timeoutMs: number = this.timeoutMs): Promise<T> {
    if (!this.apiKey || !this.apiSecret) {
      throw new VaultSensError('API key and secret are required', 401);
    }

    const headers = new Headers(init.headers || {});
    headers.set('x-api-key', this.apiKey);
    headers.set('x-api-secret', this.apiSecret);

    let attempt = 0;
    while (true) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
          ...init,
          headers,
          signal: controller.signal,
        });

        const contentType = response.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const payload = isJson ? await response.json() : await response.text();

        if (!response.ok) {
          const message = (payload && (payload.message || payload.error)) || response.statusText;
          const error = new VaultSensError(message, response.status, payload);
          if (this.shouldRetry(response.status, attempt)) {
            attempt += 1;
            await this.sleep(this.retry.retryDelayMs);
            continue;
          }
          throw error;
        }

        return payload as T;
      } catch (error: any) {
        // An error response from the API was already handled above (retried if retryable); don't treat it
        // as a network failure and send the request again.
        if (error instanceof VaultSensError) {
          throw error;
        }
        if (error?.name === 'AbortError') {
          if (this.shouldRetry(0, attempt)) {
            attempt += 1;
            await this.sleep(this.retry.retryDelayMs);
            continue;
          }
          throw new VaultSensError('Request timed out', 408);
        }

        if (this.shouldRetry(0, attempt)) {
          attempt += 1;
          await this.sleep(this.retry.retryDelayMs);
          continue;
        }
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    }
  }

  private shouldRetry(status: number, attempt: number) {
    if (attempt >= this.retry.retries) {
      return false;
    }
    if (status === 0) {
      return true;
    }
    return this.retry.retryOn.includes(status);
  }

  private async sleep(delayMs: number) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}

const toArrayBuffer = (buffer: ArrayBuffer | Uint8Array) => {
  if (buffer instanceof Uint8Array) {
    const copy = new Uint8Array(buffer.byteLength);
    copy.set(buffer);
    return copy.buffer;
  }
  return buffer;
};

const EXTENSION_MIME_TYPES: Record<string, string> = {
  csv: 'text/csv',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  json: 'application/json',
  pdf: 'application/pdf',
  png: 'image/png',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xml: 'application/xml',
  zip: 'application/zip',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const inferMimeTypeFromFilename = (filename: string) => {
  const extension = filename.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_MIME_TYPES[extension];
};

const resolveUploadMimeType = (file: Blob, filename: string, type?: string) => {
  if (type) {
    return type;
  }
  if (file.type) {
    return file.type;
  }
  return inferMimeTypeFromFilename(filename) || 'application/octet-stream';
};

const normalizeUploadBlob = (file: Blob, filename: string, type?: string) => {
  const resolvedType = resolveUploadMimeType(file, filename, type);
  if (file instanceof File && file.name === filename && file.type === resolvedType) {
    return file;
  }
  if (!(file instanceof File) && file.type === resolvedType) {
    return file;
  }
  return new File([file], filename, { type: resolvedType });
};

export const fileFromBuffer = (
  buffer: ArrayBuffer | Uint8Array,
  filename: string,
  type?: string
) => {
  const data = toArrayBuffer(buffer);
  return new File([data], filename, {
    type: type || inferMimeTypeFromFilename(filename) || 'application/octet-stream',
  });
};
