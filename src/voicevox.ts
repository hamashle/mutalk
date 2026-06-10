export class VoicevoxClient {
  public constructor(
    private readonly baseUrl: string,
    private readonly speaker: number,
  ) {}

  public async getVersion(): Promise<string> {
    const response = await fetch(new URL("/version", this.baseUrl), {
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) {
      throw new Error(`VOICEVOX version check failed: ${response.status}`);
    }
    return response.text();
  }

  public async synthesize(text: string): Promise<Buffer> {
    const queryUrl = new URL("/audio_query", this.baseUrl);
    queryUrl.searchParams.set("text", text);
    queryUrl.searchParams.set("speaker", String(this.speaker));

    const queryResponse = await fetch(queryUrl, {
      method: "POST",
      signal: AbortSignal.timeout(30_000),
    });
    if (!queryResponse.ok) {
      throw new Error(`VOICEVOX audio_query failed: ${queryResponse.status}`);
    }

    const synthesisUrl = new URL("/synthesis", this.baseUrl);
    synthesisUrl.searchParams.set("speaker", String(this.speaker));

    const synthesisResponse = await fetch(synthesisUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await queryResponse.text(),
      signal: AbortSignal.timeout(30_000),
    });
    if (!synthesisResponse.ok) {
      throw new Error(`VOICEVOX synthesis failed: ${synthesisResponse.status}`);
    }

    return Buffer.from(await synthesisResponse.arrayBuffer());
  }
}
