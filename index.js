require("dotenv").config();
const express = require("express");
const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
} = require("discord.js");

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ Render keep-alive web server
app.get("/", (req, res) => {
  res.send("✅ Elite Cheats Discord Bot aktif ve çalışıyor!");
});
app.listen(PORT, () => console.log(`🌐 Web sunucusu çalışıyor: ${PORT}`));

// === DISCORD CLIENT ===
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel],
});

// === CONFIG ===
const ABONE_SS_KANAL_ID = "1435186028116967518"; // 📸 Abone SS kanalı ID'si
const MESAI_LOG_KANAL_ID = "1435653783333109810"; // Mesai log kanalı
const MESAI_KOMUT_KANAL_ID = "1435564610840297542"; // !mesai-sistem komutunun çalışacağı kanal
const MESAI_YETKI_ROL_ID = "1434460575475175535"; // Mesai sistemini kurabilecek rol
const ABONE_ROL_ID = "1353373172111769631"; // SS kabul edilince verilecek rol

// === VERİLER ===
let mesaideOlanlar = new Set();

// === MESAI SİSTEMİ ===
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (message.channel.id !== MESAI_KOMUT_KANAL_ID) return;

  if (message.content.toLowerCase() === "!mesai-sistem") {
    if (!message.member.roles.cache.has(MESAI_YETKI_ROL_ID))
      return message.reply("🚫 Yeterli yetkiniz yok!");

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("mesai_basla")
        .setLabel("Mesaiye Başla")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("mesai_bitir")
        .setLabel("Mesaiyi Bitir")
        .setStyle(ButtonStyle.Danger)
    );

    const embed = new EmbedBuilder()
      .setColor("Blue")
      .setTitle("🕓 Mesai Sistemi")
      .setDescription(
        "Aşağıdaki butonları kullanarak mesaiye başla veya mesaini bitir.\n\nMesaiye giren yetkililer abone SS gönderildiğinde etiketlenecektir."
      )
      .setFooter({ text: "Elite Cheats Mesai Sistemi" });

    await message.channel.send({ embeds: [embed], components: [row] });
  }
});

// === MESAI BUTONLARI ===
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;
  const user = interaction.user;
  const logChannel = interaction.guild.channels.cache.get(MESAI_LOG_KANAL_ID);

  if (interaction.customId === "mesai_basla") {
    if (mesaideOlanlar.has(user.id))
      return interaction.reply({ content: "Zaten mesaidesin!", ephemeral: true });

    mesaideOlanlar.add(user.id);
    await interaction.reply({ content: "Mesaiye başladın. ✅", ephemeral: true });
    await logChannel.send(`🟢 ${user} mesaiye **başladı**.`);
  }

  if (interaction.customId === "mesai_bitir") {
    if (!mesaideOlanlar.has(user.id))
      return interaction.reply({ content: "Zaten mesaide değilsin!", ephemeral: true });

    mesaideOlanlar.delete(user.id);
    await interaction.reply({ content: "Mesain bitti. 🔴", ephemeral: true });
    await logChannel.send(`🔴 ${user} mesaiyi **bitirdi**.`);
  }

  // === SS KABUL/RED ===
  if (interaction.customId.startsWith("ss_kabul_")) {
    const targetId = interaction.customId.split("_")[2];
    const member = await interaction.guild.members.fetch(targetId).catch(() => null);
    if (!member)
      return interaction.reply({ content: "Kullanıcı bulunamadı!", ephemeral: true });

    await member.roles.add(ABONE_ROL_ID).catch(() => null);
    await interaction.reply({ content: `✅ ${member} abone rolü verildi!`, ephemeral: false });
  }

  if (interaction.customId.startsWith("ss_reddet_")) {
    const targetId = interaction.customId.split("_")[2];
    const member = await interaction.guild.members.fetch(targetId).catch(() => null);
    if (!member)
      return interaction.reply({ content: "Kullanıcı bulunamadı!", ephemeral: true });

    await interaction.reply({
      content: `❌ ${member} yanlış SS gönderdiniz!\n\nLütfen şunlara uygun SS atınız:\n1️⃣ Kanala abone olun\n2️⃣ Son videoya like & yorum atın\n3️⃣ Tam ekran ve tarih gözükecek şekilde SS atın.`,
      ephemeral: false,
    });
  }
});

// === ABONE SS KONTROLÜ ===
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (message.channel.id !== ABONE_SS_KANAL_ID) return;

  const hasAttachment = message.attachments.size > 0;
  if (!hasAttachment) return;

  const ssAtan = message.author;
  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ss_kabul_${ssAtan.id}`)
      .setLabel("Kabul Et")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`ss_reddet_${ssAtan.id}`)
      .setLabel("Reddet")
      .setStyle(ButtonStyle.Danger)
  );

  if (mesaideOlanlar.size > 0) {
    const mentionList = Array.from(mesaideOlanlar)
      .map((id) => `<@${id}>`)
      .join(" ");
    await message.channel.send({
      content: `📸 SS atıldı! Mesaideki yetkililer: ${mentionList}`,
      components: [buttons],
    });
  } else {
    await message.channel.send("⚠️ Şu anda mesaide olan yetkili yok.");
  }
});

// === READY ===
client.once("ready", () => {
  console.log(`✅ ${client.user.tag} olarak giriş yapıldı!`);
});

client.login(process.env.TOKEN);


