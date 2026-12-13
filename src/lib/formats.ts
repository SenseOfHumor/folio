export const MAX_FILES = 20;
export const MAX_FILE_SIZE = 25 * 1024 * 1024;
export const MAX_TOTAL_SIZE = 100 * 1024 * 1024;
export const OFFICE_EXTENSIONS = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'odp', 'ods', 'rtf'];
export const TEXT_EXTENSIONS = ['txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'xml', 'yaml', 'yml', 'log', 'html', 'htm'];
export const EXTENSIONS = ['pdf', ...OFFICE_EXTENSIONS, ...TEXT_EXTENSIONS, 'png', 'jpg', 'jpeg'];
export const ACCEPT = EXTENSIONS.map(ext => `.${ext}`).join(',');
export const extension = (name: string) => name.split('.').pop()?.toLowerCase() || '';
export function validateFiles(files: {name: string; size: number}[]) {
  if (!files.length) return 'Add at least one document to get started.';
  if (files.length > MAX_FILES) return `Choose up to ${MAX_FILES} files at a time.`;
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_SIZE) return 'Your files exceed 100 MB in total. Remove a file and try again.';
  for (const file of files) {
    if (!EXTENSIONS.includes(extension(file.name))) return `“${file.name}” isn’t a supported format. Choose a document, text file, PDF, PNG, or JPG.`;
    if (!file.size) return `“${file.name}” is empty. Choose a file with content.`;
    if (file.size > MAX_FILE_SIZE) return `“${file.name}” exceeds 25 MB. Choose a smaller file.`;
  }
  return null;
}
export const formatSize = (bytes: number) => bytes === 0 ? '0 KB' : bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
