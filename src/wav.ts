type WavData = {
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
  pcm: Buffer;
};

function parseWav(input: Buffer): WavData {
  if (input.toString("ascii", 0, 4) !== "RIFF" || input.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("VOICEVOX returned an invalid WAV file");
  }

  let offset = 12;
  let format: Omit<WavData, "pcm"> | undefined;
  let pcm: Buffer | undefined;

  while (offset + 8 <= input.length) {
    const chunkId = input.toString("ascii", offset, offset + 4);
    const chunkSize = input.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkSize;
    if (chunkEnd > input.length) {
      break;
    }

    if (chunkId === "fmt ") {
      const audioFormat = input.readUInt16LE(chunkStart);
      if (audioFormat !== 1) {
        throw new Error(`Unsupported WAV format: ${audioFormat}`);
      }
      format = {
        channels: input.readUInt16LE(chunkStart + 2),
        sampleRate: input.readUInt32LE(chunkStart + 4),
        bitsPerSample: input.readUInt16LE(chunkStart + 14),
      };
    } else if (chunkId === "data") {
      pcm = input.subarray(chunkStart, chunkEnd);
    }

    offset = chunkEnd + (chunkSize % 2);
  }

  if (!format || !pcm) {
    throw new Error("WAV is missing fmt or data chunk");
  }
  if (format.bitsPerSample !== 16 || format.channels < 1) {
    throw new Error(
      `Unsupported WAV layout: ${format.bitsPerSample}-bit, ${format.channels} channel(s)`,
    );
  }

  return { ...format, pcm };
}

export function wavToDiscordPcm(input: Buffer): Buffer {
  const wav = parseWav(input);
  const bytesPerFrame = wav.channels * 2;
  const inputFrames = Math.floor(wav.pcm.length / bytesPerFrame);
  if (inputFrames === 0) {
    return Buffer.alloc(0);
  }
  const outputFrames = Math.ceil((inputFrames * 48_000) / wav.sampleRate);
  const output = Buffer.allocUnsafe(outputFrames * 4);

  for (let outputFrame = 0; outputFrame < outputFrames; outputFrame += 1) {
    const sourcePosition = (outputFrame * wav.sampleRate) / 48_000;
    const firstFrame = Math.min(Math.floor(sourcePosition), inputFrames - 1);
    const secondFrame = Math.min(firstFrame + 1, inputFrames - 1);
    const fraction = sourcePosition - firstFrame;

    let firstSample = 0;
    let secondSample = 0;
    for (let channel = 0; channel < wav.channels; channel += 1) {
      firstSample += wav.pcm.readInt16LE(firstFrame * bytesPerFrame + channel * 2);
      secondSample += wav.pcm.readInt16LE(secondFrame * bytesPerFrame + channel * 2);
    }

    const sample = Math.round(
      (firstSample + (secondSample - firstSample) * fraction) / wav.channels,
    );
    output.writeInt16LE(sample, outputFrame * 4);
    output.writeInt16LE(sample, outputFrame * 4 + 2);
  }

  return output;
}
