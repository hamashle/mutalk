import {
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  GuildMember,
  REST,
  Routes,
  SlashCommandBuilder,
} from "discord.js";
import {
  entersState,
  getVoiceConnection,
  joinVoiceChannel,
  VoiceConnectionStatus,
} from "@discordjs/voice";
import { config } from "./config.js";
import { GuildPlayer } from "./guild-player.js";
import { prepareSpeechText } from "./text.js";
import { VoicevoxClient } from "./voicevox.js";

const commands = [
  new SlashCommandBuilder()
    .setName("join")
    .setDescription("あなたのボイスチャンネルに参加し、このチャンネルを読み上げ対象にします"),
  new SlashCommandBuilder().setName("leave").setDescription("ボイスチャンネルから退出します"),
  new SlashCommandBuilder().setName("status").setDescription("読み上げ設定を表示します"),
].map((command) => command.toJSON());

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const rest = new REST({ version: "10" }).setToken(config.discordToken);
const voicevox = new VoicevoxClient(config.voicevoxUrl, config.voicevoxSpeaker);
const players = new Map<string, GuildPlayer>();

client.once(Events.ClientReady, async (readyClient) => {
  await rest.put(Routes.applicationCommands(readyClient.user.id), { body: commands });
  console.log(`Logged in as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !interaction.guild || !interaction.guildId) {
    return;
  }

  const guildId = interaction.guildId;

  if (interaction.commandName === "join") {
    const member = interaction.member as GuildMember;
    const voiceChannel = member.voice.channel;
    if (!voiceChannel) {
      await interaction.reply({ content: "先にボイスチャンネルへ入ってください。", ephemeral: true });
      return;
    }
    if (
      interaction.channel?.type !== ChannelType.GuildText &&
      interaction.channel?.type !== ChannelType.GuildAnnouncement
    ) {
      await interaction.reply({
        content: "サーバーのテキストチャンネルで実行してください。",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      const version = await voicevox.getVersion();
      console.log(`VOICEVOX Engine ${version.trim()} is ready`);
    } catch (error) {
      console.error("VOICEVOX connection failed:", error);
      await interaction.editReply(
        `VOICEVOX Engineへ接続できません。VOICEVOXを起動し、\`${config.voicevoxUrl}\` を確認してください。`,
      );
      return;
    }

    players.get(guildId)?.destroy();
    players.delete(guildId);
    getVoiceConnection(guildId)?.destroy();

    const connection = joinVoiceChannel({
      guildId,
      channelId: voiceChannel.id,
      adapterCreator: interaction.guild.voiceAdapterCreator,
      selfDeaf: true,
      selfMute: false,
    });

    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
      players.set(
        guildId,
        new GuildPlayer(connection, interaction.channelId, voicevox),
      );
      await interaction.editReply(
        `${voiceChannel} に参加しました。このチャンネルのミュート中の投稿を読み上げます。`,
      );
    } catch (error) {
      connection.destroy();
      console.error("Voice connection failed:", error);
      await interaction.editReply(
        "ボイスチャンネルへ接続できませんでした。Botの権限を確認してください。",
      );
    }
    return;
  }

  if (interaction.commandName === "leave") {
    players.get(guildId)?.destroy();
    players.delete(guildId);
    getVoiceConnection(guildId)?.destroy();
    await interaction.reply("ボイスチャンネルから退出しました。");
    return;
  }

  const player = players.get(guildId);
  await interaction.reply({
    content: player
      ? `読み上げ中です。対象チャンネル: <#${player.textChannelId}>`
      : "現在は読み上げていません。`/join` で開始できます。",
    ephemeral: true,
  });
});

client.on(Events.MessageCreate, (message) => {
  if (!message.guild || !message.guildId || message.author.bot || !message.member) {
    return;
  }

  const player = players.get(message.guildId);
  if (!player || player.textChannelId !== message.channelId) {
    return;
  }

  const memberVoice = message.member.voice;
  const botVoiceChannelId = message.guild.members.me?.voice.channelId;
  if (!memberVoice.channelId || memberVoice.channelId !== botVoiceChannelId) {
    return;
  }
  if (config.onlyMuted && !memberVoice.selfMute && !memberVoice.serverMute) {
    return;
  }

  const text = prepareSpeechText(message.content, config.maxTextLength);
  if (text) {
    player.enqueue(text);
  }
});

client.on(Events.Error, (error) => console.error("Discord client error:", error));

const shutdown = (): void => {
  for (const player of players.values()) {
    player.destroy();
  }
  client.destroy();
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

await client.login(config.discordToken);
