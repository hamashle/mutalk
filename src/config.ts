import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  const value = raw === undefined ? fallback : Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export const config = {
  discordToken: required("DISCORD_TOKEN"),
  voicevoxUrl: (process.env.VOICEVOX_URL ?? "http://127.0.0.1:50021").replace(/\/$/, ""),
  voicevoxSpeaker: positiveInteger("VOICEVOX_SPEAKER", 1),
  onlyMuted: (process.env.ONLY_MUTED ?? "true").toLowerCase() !== "false",
  maxTextLength: positiveInteger("MAX_TEXT_LENGTH", 160),
};
