# mutalk

Discordでマイクをミュートしている間、テキストチャンネルへの投稿をVOICEVOXで読み上げ、
参加中のボイスチャンネルへ流すBotです。

## 動き

1. Botを導入したサーバーで、読み上げたい人がボイスチャンネルへ入る
2. 読み上げに使うテキストチャンネルで `/join`
3. 同じボイスチャンネルにいる「ミュート中」の人が投稿すると読み上げる
4. `/leave` で終了する

読み上げはサーバーごとに1チャンネルです。投稿は順番にキューへ入ります。

## 必要なもの

- Node.js 22.12以上
- VOICEVOX Engine（標準では `http://127.0.0.1:50021`）
- Discord Botトークン

この実装はDiscordのDAVE E2EEに対応した `@discordjs/voice` を使います。
音声はコード内で48kHzステレオPCMへ変換するため、FFmpegは不要です。

## Discord Botの作成

1. [Discord Developer Portal](https://discord.com/developers/applications) でApplicationを作る
2. `Bot` ページでBotを作り、トークンを取得する
3. `Privileged Gateway Intents` の `Message Content Intent` を有効にする
4. OAuth2 URL Generatorで `bot` と `applications.commands` を選ぶ
5. Bot権限として以下を付けてサーバーへ招待する

- View Channels
- Send Messages
- Read Message History
- Connect
- Speak

## 起動

VOICEVOXを起動してから、以下を実行します。

```bash
npm install
cp .env.example .env
```

`.env` にBotトークンを設定します。

```dotenv
DISCORD_TOKEN=ここにBotトークン
```

Botを起動します。

```bash
npm start
```

グローバルスラッシュコマンドはDiscordへの反映に少し時間がかかることがあります。

VOICEVOX Engineの起動確認:

```bash
curl http://127.0.0.1:50021/version
```

バージョン番号が返らず接続エラーになる場合、VOICEVOXが起動していません。

## 設定

| 環境変数 | 初期値 | 内容 |
| --- | --- | --- |
| `VOICEVOX_URL` | `http://127.0.0.1:50021` | VOICEVOX EngineのURL |
| `VOICEVOX_SPEAKER` | `1` | VOICEVOXのスタイルID |
| `ONLY_MUTED` | `true` | `false`ならミュート状態に関係なく読む |
| `MAX_TEXT_LENGTH` | `160` | 1投稿あたりの最大文字数 |

VOICEVOXのスタイルID一覧は、Engine起動中に次で確認できます。

```bash
curl http://127.0.0.1:50021/speakers
```
