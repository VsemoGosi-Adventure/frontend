export async function getPushInstallation(): Promise<string | null> {
  return null;
}

export async function ensurePushInstallation(): Promise<string> {
  throw new Error('Push installation requires a native build');
}
