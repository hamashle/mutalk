import assert from "node:assert/strict";
import test from "node:test";
import { wavToDiscordPcm } from "../src/wav.js";

function monoWav(sampleRate: number, samples: number[]): Buffer {
  const dataSize = samples.length * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataSize, 40);
  samples.forEach((sample, index) => wav.writeInt16LE(sample, 44 + index * 2));
  return wav;
}

test("wavToDiscordPcm resamples mono WAV to 48kHz stereo PCM", () => {
  const output = wavToDiscordPcm(monoWav(24_000, [1_000, 2_000]));

  assert.equal(output.length, 4 * 4);
  for (let offset = 0; offset < output.length; offset += 4) {
    assert.equal(output.readInt16LE(offset), output.readInt16LE(offset + 2));
  }
  assert.equal(output.readInt16LE(0), 1_000);
  assert.equal(output.readInt16LE(4), 1_500);
  assert.equal(output.readInt16LE(8), 2_000);
});
