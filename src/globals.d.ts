/** The Claude artifact runtime, present only when the page runs as a Claude artifact. */
interface ClaudeDownloads {
  save(request: { filename: string; data: string | Blob }): Promise<{ status: 'saved' | 'delivered' }>;
}
interface Window {
  claude?: { use(name: 'downloads'): Promise<ClaudeDownloads | null> };
}
