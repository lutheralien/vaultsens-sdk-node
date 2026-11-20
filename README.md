# @vaultsens/sdk

JavaScript/TypeScript SDK for VaultSens. Supports API key + secret auth, file uploads, folder management, and image transforms.

## Install

```bash
npm install @vaultsens/sdk
```

## Quick start

```ts
import { VaultSensClient, fileFromBuffer } from '@vaultsens/sdk';

const client = new VaultSensClient({
  baseUrl: 'https://api.vaultsens.com',
  apiKey: 'your-api-key',
  apiSecret: 'your-api-secret',
});

// Upload a file (browser)
const file = new File([blobData], 'photo.png', { type: 'image/png' });
const result = await client.uploadFile(file, { name: 'hero', compression: 'low' });
console.log(result.data._id, result.data.url);

// Upload from a Buffer (Node.js)
import { readFile } from 'node:fs/promises';
const buffer = await readFile('./photo.png');
const blob = fileFromBuffer(buffer, 'photo.png');
const result = await client.uploadFile(blob, { filename: 'photo.png' });
```

## Auth

Credentials are sent as request headers:

```
x-api-key:    <apiKey>
x-api-secret: <apiSecret>
```

---

## API reference

### `new VaultSensClient(options)`

| Option | Type | Default | Description |
|---|---|---|---|
| `baseUrl` | `string` | — | Your VaultSens API base URL |
| `apiKey` | `string?` | — | API key |
| `apiSecret` | `string?` | — | API secret |
| `timeoutMs` | `number?` | `30000` | Request timeout in ms |
| `fetchImpl` | `FetchLike?` | `globalThis.fetch` | Custom fetch implementation |
| `retry.retries` | `number` | `2` | Number of retry attempts |
| `retry.retryDelayMs` | `number?` | `400` | Delay between retries in ms |
| `retry.retryOn` | `number[]?` | `[429,500,502,503,504]` | Status codes to retry on |

---

### Files

#### `uploadFile(file, options?)`

Upload a single file.

```ts
const result = await client.uploadFile(blob, {
  name: 'my-image',        // optional display name stored with the file
  filename: 'photo.png',   // filename sent to the server (used for MIME detection)
  compression: 'medium',   // compression level applied server-side
  folderId: 'folder-id',   // place the file inside this folder
});
// result.data._id  — file ID
// result.data.url  — public URL
```

**Upload options**

| Option | Type | Description |
|---|---|---|
| `name` | `string?` | Display name stored with the file |
| `filename` | `string?` | Filename hint sent to the server (used for MIME type detection) |
| `mimeType` | `string?` | Explicit MIME type override. If omitted, the SDK uses the blob's type or infers from `filename` |
| `compression` | `CompressionLevel?` | Server-side compression: `'none'` \| `'low'` \| `'medium'` \| `'high'`. Must be allowed by your plan |
| `folderId` | `string?` | ID of the folder to place the file in. Omit for root |

#### `uploadFiles(files, options?)`

Upload multiple files in one request. Accepts the same options as `uploadFile`.

```ts
const result = await client.uploadFiles(
  [
    { file: blob1, filename: 'a.png', mimeType: 'image/png' },
    { file: blob2, filename: 'b.jpg' },
  ],
  { compression: 'low', folderId: 'folder-id' }
);
```

#### `listFiles(folderId?)`

List all files. Pass `folderId` to filter by folder, or `"root"` for files not in any folder.

```ts
const all    = await client.listFiles();
const inDir  = await client.listFiles('folder-id');
const atRoot = await client.listFiles('root');
```

#### `getFileMetadata(fileId)`

```ts
const meta = await client.getFileMetadata('file-id');
```

#### `updateFile(fileId, file, options?)`

Replace a file's content. Accepts `name`, `filename`, `mimeType`, and `compression` — same as `uploadFile` but `folderId` is not supported (the file stays in its current folder).

```ts
await client.updateFile('file-id', newBlob, { compression: 'high' });
```

#### `deleteFile(fileId)`

```ts
await client.deleteFile('file-id');
```

#### `buildFileUrl(fileId, options?)`

Build a URL for dynamic image transforms (served by the API). No network request is made.

```ts
const url = client.buildFileUrl('file-id', {
  width: 800,
  height: 600,
  format: 'webp',
  quality: 80,
});
```

**Transform options**

| Option | Type | Description |
|---|---|---|
| `width` | `number?` | Output width in pixels |
| `height` | `number?` | Output height in pixels (fit: inside, aspect ratio preserved) |
| `format` | `string?` | Output format e.g. `'webp'`, `'jpeg'`, `'png'` |
| `quality` | `number \| string?` | Compression quality `1–100` |

---

### Folders

#### `listFolders()`

```ts
const { data: folders } = await client.listFolders();
```

#### `createFolder(name, parentId?)`

```ts
const { data: folder } = await client.createFolder('Marketing');
// nested folder:
await client.createFolder('2024', folder._id);
```

#### `renameFolder(folderId, name)`

```ts
await client.renameFolder('folder-id', 'New Name');
```

#### `deleteFolder(folderId)`

Deletes the folder and moves all its files back to root.

```ts
await client.deleteFolder('folder-id');
```

---

### Metrics

```ts
const { data } = await client.getMetrics();
// data.totalFiles, data.totalStorageBytes, data.storageUsedPercent, ...
```

---

### Imports (migrate from S3 or Cloudinary)

Copy existing files into VaultSens from any S3-compatible bucket (AWS S3, Cloudflare R2, Backblaze B2,
Supabase Storage, MinIO) or from Cloudinary. VaultSens does the copying in the background; your code only starts
the import and reads the result.

- The source credentials are tested before the import starts, so a wrong key or bucket fails immediately.
- Files go through the same type checks and plan limits as uploads. Originals are kept (`compression: 'none'`).
- The folder structure is recreated. Re-running an import skips files that were already imported and are unchanged.
- Credentials are encrypted at rest and deleted when the import finishes, fails or is cancelled.
- Use a read-only key for the source: VaultSens only lists and reads.

```ts
const { data: job } = await client.createImport({
  source: { type: 's3', bucket: 'my-uploads', region: 'eu-west-1', prefix: 'images/' },
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! },
});

const done = await client.waitForImport(job.id, {
  onProgress: (j) => console.log(`${j.counters.imported}/${j.counters.discovered} imported`),
});

if (done.status === 'paused') {
  // A plan limit was reached, e.g. done.reason = { code: 'STORAGE_LIMIT', message: '...' }.
  // Upgrade, then: await client.resumeImport(job.id);
}

// Files that could not be imported, with the reason for each
const { data: failed } = await client.listImportItems(job.id, { status: 'failed' });

// Old URL -> new URL, to update the URLs stored in your database
const { data: mapping } = await client.getImportMapping(job.id);
for (const row of mapping) {
  for (const oldUrl of row.oldUrls) await db.query('UPDATE products SET image_url = $1 WHERE image_url = $2', [row.newUrl, oldUrl]);
}
```

**Other sources**

```ts
// Cloudflare R2
source: { type: 's3', bucket: 'assets', region: 'auto', endpoint: 'https://<account-id>.r2.cloudflarestorage.com' }
// Backblaze B2
source: { type: 's3', bucket: 'assets', region: 'us-west-004', endpoint: 'https://s3.us-west-004.backblazeb2.com' }
// Supabase Storage (S3 access keys from Project Settings > Storage)
source: { type: 's3', bucket: 'avatars', region: '<project-region>', endpoint: 'https://<project-ref>.supabase.co/storage/v1/s3' }
// Cloudinary (public "upload" assets)
{ source: { type: 'cloudinary', cloudName: 'my-cloud' }, credentials: { apiKey: '...', apiSecret: '...' } }
```

If your app served the files from a CDN or custom domain, pass it as `publicBaseUrl` (S3 sources) so those URLs
are included in the mapping too.

| Method | Description |
|---|---|
| `createImport(input)` | Start an import. One import per workspace can be active (`CONFLICT` otherwise) |
| `getImport(id)` / `listImports()` | Status and counters: `discovered`, `imported`, `failed`, `bytesImported` |
| `waitForImport(id, { intervalMs?, timeoutMs?, onProgress? })` | Poll until it is `completed`, `failed`, `cancelled` or `paused` |
| `cancelImport(id)` / `resumeImport(id)` | Cancel (deletes the stored credentials) or resume a paused import |
| `listImportItems(id, { status?, page?, limit? })` | Per-file results; `status: 'failed'` includes an error code and message |
| `getImportMapping(id)` / `getImportMappingCsv(id)` | Old URL → new URL for every imported file |

Requires the `imports.manage` workspace permission (API keys have it).

---

### Utilities

#### `fileFromBuffer(buffer, filename, type?)`

Convert a `Buffer` or `ArrayBuffer` to a `Blob` for upload in Node.js environments.

```ts
import { fileFromBuffer } from '@vaultsens/sdk';

const blob = fileFromBuffer(buffer, 'photo.png', 'image/png');
await client.uploadFile(blob, { filename: 'photo.png' });
```

#### `setAuth(apiKey, apiSecret)`
#### `setTimeout(timeoutMs)`
#### `setRetry(options)`

---

## Error handling

All API errors throw a `VaultSensError` with a `code`, `status`, and `message`.

```ts
import { VaultSensError, VaultSensErrorCode } from '@vaultsens/sdk';

try {
  await client.uploadFile(blob);
} catch (err) {
  if (err instanceof VaultSensError) {
    switch (err.code) {
      case VaultSensErrorCode.FILE_TOO_LARGE:
        console.error('File exceeds your plan limit');
        break;
      case VaultSensErrorCode.STORAGE_LIMIT:
        console.error('Storage quota exceeded');
        break;
      case VaultSensErrorCode.MIME_TYPE_NOT_ALLOWED:
        console.error('File type not allowed on your plan');
        break;
      case VaultSensErrorCode.COMPRESSION_NOT_ALLOWED:
        console.error('Compression level not permitted on your plan');
        break;
      case VaultSensErrorCode.FILE_COUNT_LIMIT:
        console.error('File count limit reached');
        break;
      case VaultSensErrorCode.FOLDER_COUNT_LIMIT:
        console.error('Folder count limit reached');
        break;
      case VaultSensErrorCode.SUBSCRIPTION_INACTIVE:
        console.error('Subscription is not active');
        break;
    }
  }
}
```

### Error codes

| Code | Status | Description |
|---|---|---|
| `FILE_TOO_LARGE` | 413 | File exceeds plan's `maxFileSizeBytes` |
| `STORAGE_LIMIT` | 413 | Total storage quota exceeded |
| `FILE_COUNT_LIMIT` | 403 | Plan's `maxFilesCount` reached |
| `MIME_TYPE_NOT_ALLOWED` | 415 | File type blocked by plan |
| `COMPRESSION_NOT_ALLOWED` | 403 | Compression level not permitted by plan |
| `SUBSCRIPTION_INACTIVE` | 402 | User subscription is not active |
| `FOLDER_COUNT_LIMIT` | 403 | Plan's `maxFoldersCount` reached |
| `EMAIL_ALREADY_REGISTERED` | 400 | Duplicate email on register |
| `EMAIL_NOT_VERIFIED` | 403 | Login attempted before verifying email |
| `INVALID_CREDENTIALS` | 400 | Wrong email or password |
| `INVALID_OTP` | 400 | Bad or expired verification code |
| `UNAUTHORIZED` | 401 | Missing or invalid credentials |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | E.g. another import is already in progress, or the folder already exists |
| `TIMEOUT` | 408 | Request timed out |
| `UNKNOWN` | — | Any other error |

---

## License

MIT
