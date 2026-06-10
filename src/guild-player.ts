import {
  AudioPlayerStatus,
  NoSubscriberBehavior,
  StreamType,
  VoiceConnection,
  createAudioPlayer,
  createAudioResource,
} from "@discordjs/voice";
import { Readable } from "node:stream";
import { VoicevoxClient } from "./voicevox.js";
import { wavToDiscordPcm } from "./wav.js";

type Speech = {
  text: string;
};

export class GuildPlayer {
  private readonly player = createAudioPlayer({
    behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
  });
  private readonly queue: Speech[] = [];
  private busy = false;

  public constructor(
    public readonly connection: VoiceConnection,
    public readonly textChannelId: string,
    private readonly voicevox: VoicevoxClient,
  ) {
    connection.subscribe(this.player);
    this.player.on(AudioPlayerStatus.Idle, () => {
      this.busy = false;
      void this.playNext();
    });
    this.player.on("error", (error) => {
      console.error("Audio player error:", error);
      this.busy = false;
      void this.playNext();
    });
  }

  public enqueue(text: string): void {
    this.queue.push({ text });
    void this.playNext();
  }

  public destroy(): void {
    this.queue.length = 0;
    this.player.stop(true);
    this.connection.destroy();
  }

  private async playNext(): Promise<void> {
    if (this.busy) {
      return;
    }

    const speech = this.queue.shift();
    if (!speech) {
      return;
    }

    this.busy = true;
    try {
      const wav = await this.voicevox.synthesize(speech.text);
      const pcm = wavToDiscordPcm(wav);
      const resource = createAudioResource(Readable.from(pcm), {
        inputType: StreamType.Raw,
      });
      this.player.play(resource);
    } catch (error) {
      console.error("Speech synthesis failed:", error);
      this.busy = false;
      void this.playNext();
    }
  }
}
