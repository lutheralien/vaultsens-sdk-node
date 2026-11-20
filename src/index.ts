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
  url: string;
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
};

export type TransformOptions = {
  width?: number;
  height?: number;
  format?: string;
  quality?: number | string;
  fit?: 'inside' | 'cover' | 'contain' | 'fill' | 'outside';
};

// ---- Imports (migrations from S3-compatible storage and Cloudinary) ----

export type S3ImportSource = {
  type: 's3';
  bucket: string;
  /** Only import keys starting with this prefix. */
  prefix?: string;
  /** AWS region, or 'auto' for Cloudflare R2. Defaults to us-east-1. */
  region?: string;
  /** Endpoint for non-AWS providers, e.g. https://<account>.r2.cloudflarestorage.com */
  endpoint?: string;
  pathStyle?: boolean;
  /** Public/CDN base URL your app used for these files; added to the URL mapping. */
  publicBaseUrl?: string;
};

export type CloudinaryImportSource = {
  type: 'cloudinary';
  cloudName: string;
  resourceTypes?: Array<'image' | 'video' | 'raw'>;
  prefix?: string;
};

export type S3ImportCredentials = { accessKeyId: string; secretAccessKey: string; sessionToken?: string };
export type CloudinaryImportCredentials = { apiKey: string; apiSecret: string };

export type ImportOptions = {
  /** Defaults to 'none' so originals are kept byte-for-byte. */
  compression?: CompressionLevel;
  /** Recreate the source folder structure. Defaults to true. */
  preserveFolders?: boolean;
  /** Import into this folder instead of the root. */
  targetFolderId?: string | null;
};

export type CreateImportInput =
  | { source: S3ImportSource; credentials: S3ImportCredentials; options?: ImportOptions }
  | { source: CloudinaryImportSource; credentials: CloudinaryImportCredentials; options?: ImportOptions };

export type ImportStatus = 'queued' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';

export type ImportJob = {
  id: string;
  source: S3ImportSource | CloudinaryImportSource;
  options: { compression: CompressionLevel; preserveFolders: boolean; targetFolderId?: string | null };
  status: ImportStatus;
  /** Why the import is paused or failed, e.g. { code: 'STORAGE_LIMIT', message: '...' }. */
  reason?: { code: string; message: string } | null;
  listingDone: boolean;
  counters: { discovered: number; imported: number; failed: number; bytesImported: number };
  createdByEmail?: string;
  startedAt?: string | null;
  pausedAt?: string | null;
  finishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ImportItemStatus = 'pending' | 'imported' | 'failed';

export type ImportItem = {
  id: string;
  jobId: string;
  sourceId: string;
  filename: string;
  folderPath: string;
  size: number;
  status: ImportItemStatus;
  fileId?: string | null;
  url?: string | null;
  oldUrls: string[];
  error?: { code: string; message: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type ImportItemsPage = { items: ImportItem[]; total: number; page: number; limit: number };

export type ImportMappingRow = { sourceId: string; oldUrls: string[]; newUrl: string; fileId: string };

export type WaitForImportOptions = {
  /** Poll interval. Defaults to 2000 ms. */
  intervalMs?: number;
  /** Give up after this long (throws a TIMEOUT error). Defaults to no limit. */
  timeoutMs?: number;
  /** Called after every poll. */
  onProgress?: (job: ImportJob) => void;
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
 *   CONFLICT     – 409  e.g. another import is already in progress, folder already exists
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
  CONFLICT: 'CONFLICT',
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
  if (status === 409) return VaultSensErrorCode.CONFLICT;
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

  async uploadFile(file: Blob, options: UploadOptions = {}): Promise<ApiSuccess<FileRecord>> {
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

    return this.request<ApiSuccess<FileRecord>>('/api/v1/files/upload', {
      method: 'POST',
      body: form,
    });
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

  // ---- Imports ----

  /**
   * Start importing files from an S3-compatible bucket or Cloudinary. The API tests the credentials first,
   * so a wrong key or bucket fails here. Only one import per workspace can be active (409 CONFLICT otherwise).
   */
  async createImport(input: CreateImportInput): Promise<ApiSuccess<ImportJob>> {
    return this.request<ApiSuccess<ImportJob>>('/api/v1/imports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  }

  async listImports(): Promise<ApiSuccess<ImportJob[]>> {
    return this.request<ApiSuccess<ImportJob[]>>('/api/v1/imports', { method: 'GET' });
  }

  async getImport(importId: string): Promise<ApiSuccess<ImportJob>> {
    return this.request<ApiSuccess<ImportJob>>(`/api/v1/imports/${encodeURIComponent(importId)}`, { method: 'GET' });
  }

  /** Cancel a queued, running or paused import. Its stored source credentials are deleted. */
  async cancelImport(importId: string): Promise<ApiSuccess<ImportJob>> {
    return this.request<ApiSuccess<ImportJob>>(`/api/v1/imports/${encodeURIComponent(importId)}/cancel`, { method: 'POST' });
  }

  /** Resume a paused import, for example after upgrading the plan whose limit paused it. */
  async resumeImport(importId: string): Promise<ApiSuccess<ImportJob>> {
    return this.request<ApiSuccess<ImportJob>>(`/api/v1/imports/${encodeURIComponent(importId)}/resume`, { method: 'POST' });
  }

  async listImportItems(
    importId: string,
    options: { status?: ImportItemStatus; page?: number; limit?: number } = {}
  ): Promise<ApiSuccess<ImportItemsPage>> {
    const q = new URLSearchParams();
    if (options.status) q.set('status', options.status);
    if (options.page) q.set('page', String(options.page));
    if (options.limit) q.set('limit', String(options.limit));
    const qs = q.toString();
    return this.request<ApiSuccess<ImportItemsPage>>(
      `/api/v1/imports/${encodeURIComponent(importId)}/items${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
  }

  /** Old URL -> new URL for every imported file. Use it to update URLs stored in your database or code. */
  async getImportMapping(importId: string): Promise<ApiSuccess<ImportMappingRow[]>> {
    return this.request<ApiSuccess<ImportMappingRow[]>>(
      `/api/v1/imports/${encodeURIComponent(importId)}/mapping?format=json`,
      { method: 'GET' }
    );
  }

  /** The same mapping as CSV text (source_id,old_url,new_url,file_id), one row per old URL. */
  async getImportMappingCsv(importId: string): Promise<string> {
    return this.request<string>(`/api/v1/imports/${encodeURIComponent(importId)}/mapping`, { method: 'GET' });
  }

  /** Poll until the import stops running: completed, failed, cancelled or paused. Returns the final job. */
  async waitForImport(importId: string, options: WaitForImportOptions = {}): Promise<ImportJob> {
    const intervalMs = options.intervalMs ?? 2000;
    const started = Date.now();
    while (true) {
      const { data: job } = await this.getImport(importId);
      options.onProgress?.(job);
      if (job.status !== 'queued' && job.status !== 'running') {
        return job;
      }
      if (options.timeoutMs !== undefined && Date.now() - started > options.timeoutMs) {
        throw new VaultSensError(`Import ${importId} is still ${job.status} after ${options.timeoutMs} ms`, 408);
      }
      await this.sleep(intervalMs);
    }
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

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    if (!this.apiKey || !this.apiSecret) {
      throw new VaultSensError('API key and secret are required', 401);
    }

    const headers = new Headers(init.headers || {});
    headers.set('x-api-key', this.apiKey);
    headers.set('x-api-secret', this.apiSecret);

    let attempt = 0;
    while (true) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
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
