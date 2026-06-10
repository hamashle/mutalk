const URL_PATTERN = /https?:\/\/\S+/giu;
const CUSTOM_EMOJI_PATTERN = /<a?:([^:>]+):\d+>/gu;
const USER_MENTION_PATTERN = /<@!?\d+>/gu;
const ROLE_MENTION_PATTERN = /<@&\d+>/gu;
const CHANNEL_MENTION_PATTERN = /<#\d+>/gu;

export function prepareSpeechText(input: string, maxLength: number): string {
  return input
    .replace(URL_PATTERN, " URL ")
    .replace(CUSTOM_EMOJI_PATTERN, " $1 ")
    .replace(USER_MENTION_PATTERN, " メンション ")
    .replace(ROLE_MENTION_PATTERN, " ロール ")
    .replace(CHANNEL_MENTION_PATTERN, " チャンネル ")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, maxLength);
}
