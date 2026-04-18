const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits } = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

let startTimes = {};
let totalTime = {};

client.once("ready", () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║     🎯  ACTIVITY BOT IS NOW ONLINE!  🎯             ║
╠══════════════════════════════════════════════════════╣
║  📊 Bot: ${client.user.tag}                                
║  🕐 Time: ${new Date().toLocaleString()}                      
╚══════════════════════════════════════════════════════╝
  `);
});

function getRank(totalHours) {
  if (totalHours >= 1000) return { name: "LEGEND", emoji: "🏆", color: 0xFFD700 };
  if (totalHours >= 500) return { name: "DIAMOND", emoji: "💎", color: 0x00D4FF };
  if (totalHours >= 250) return { name: "PLATINUM", emoji: "⭐", color: 0xE67E22 };
  if (totalHours >= 100) return { name: "GOLD", emoji: "🥇", color: 0xFEE75C };
  if (totalHours >= 50) return { name: "SILVER", emoji: "🥈", color: 0xC0C0C0 };
  if (totalHours >= 10) return { name: "BRONZE", emoji: "🥉", color: 0xCD7F32 };
  return { name: "STONE", emoji: "🪨", color: 0x95A5A6 };
}

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  
  if (message.content === "!activity") {
    console.log(`📊 [ACTIVITY] ${message.author.tag} opened panel`);
    
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("on").setLabel("ON DUTY").setStyle(ButtonStyle.Success).setEmoji("🟢"),
      new ButtonBuilder().setCustomId("off").setLabel("OFF DUTY").setStyle(ButtonStyle.Danger).setEmoji("🔴"),
      new ButtonBuilder().setCustomId("leaderboard").setLabel("LEADERBOARD").setStyle(ButtonStyle.Primary).setEmoji("🏆"),
      new ButtonBuilder().setCustomId("stats").setLabel("MY STATS").setStyle(ButtonStyle.Secondary).setEmoji("📊")
    );

    const userStats = totalTime[message.author.id] || 0;
    const hours = (userStats / 3600000).toFixed(2);
    const rank = getRank(hours);
    
    const embed = new EmbedBuilder()
      .setColor(rank.color)
      .setAuthor({ name: `Activity System`, iconURL: message.guild.iconURL() })
      .setTitle(`${rank.emoji} ACTIVITY TRACKER ${rank.emoji}`)
      .setDescription(`> **${message.author}** ${rank.emoji} **${rank.name}**\n> ⏱️ **Total:** \`${hours}\` hours\n`)
      .addFields(
        { name: "🟢 ON DUTY", value: "Ξεκινάει την καταγραφή χρόνου", inline: true },
        { name: "🔴 OFF DUTY", value: "Σταματάει και αποθηκεύει", inline: true },
        { name: "🏆 LEADERBOARD", value: "Δες τους TOP 10", inline: true },
        { name: "📊 MY STATS", value: "Αναλυτικά στατιστικά", inline: true }
      )
      .setFooter({ text: `⚡ ${message.author.username}`, iconURL: message.author.displayAvatarURL() })
      .setTimestamp();

    await message.channel.send({ embeds: [embed], components: [row] });
  }

  if (message.content === "!reset-activity" && message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    totalTime = {};
    startTimes = {};
    console.log(`⚠️ [ADMIN] ${message.author.tag} RESET all activity data`);
    
    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle("🔄 ACTIVITY DATA RESET")
      .setDescription("✅ All activity data has been **successfully reset** by an administrator.")
      .setFooter({ text: `Reset by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
      .setTimestamp();
    
    await message.channel.send({ embeds: [embed] });
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  const id = interaction.user.id;

  if (interaction.customId === "on") {
    if (startTimes[id]) {
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xED4245).setDescription("⚠️ You are already **ON DUTY**!")], 
        ephemeral: true 
      });
    }
    startTimes[id] = Date.now();
    console.log(`🟢 [ON] ${interaction.user.tag} started session`);
    
    await interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0x57F287).setDescription("🟢 **ON DUTY!**\nYour time is now being tracked.")], 
      ephemeral: true 
    });
  }

  if (interaction.customId === "off") {
    if (!startTimes[id]) {
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xED4245).setDescription("❌ You are not **ON DUTY**!")], 
        ephemeral: true 
      });
    }

    const diff = Date.now() - startTimes[id];
    totalTime[id] = (totalTime[id] || 0) + diff;
    delete startTimes[id];
    
    const minutes = (diff / 60000).toFixed(1);
    const totalHours = (totalTime[id] / 3600000).toFixed(2);
    console.log(`🔴 [OFF] ${interaction.user.tag} +${minutes}min (Total: ${totalHours}h)`);
    
    await interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xED4245).setDescription(`🔴 **OFF DUTY!**\n\n📊 **Session:** +${minutes} minutes\n🏆 **Total:** ${totalHours} hours`)], 
      ephemeral: true 
    });
  }

  if (interaction.customId === "leaderboard") {
    const sorted = Object.entries(totalTime).sort((a, b) => b[1] - a[1]);
    
    const embed = new EmbedBuilder()
      .setColor(0xFEE75C)
      .setTitle("🏆 ACTIVITY LEADERBOARD 🏆")
      .setThumbnail(interaction.guild.iconURL())
      .setTimestamp();

    if (sorted.length === 0) {
      embed.setDescription("```diff\n- No activity data yet!\n- Type !activity to start\n```");
    } else {
      let description = "```ml\n";
      for (let i = 0; i < Math.min(sorted.length, 10); i++) {
        const [user, ms] = sorted[i];
        const hours = (ms / 3600000).toFixed(2);
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i+1}.`;
        description += `${medal} <@${user}> → ${hours}h\n`;
      }
      description += "```";
      embed.setDescription(description);
      embed.setFooter({ text: `Total users: ${sorted.length}`, iconURL: interaction.user.displayAvatarURL() });
    }
    
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (interaction.customId === "stats") {
    const userStats = totalTime[id] || 0;
    const hours = (userStats / 3600000).toFixed(2);
    const minutes = (userStats / 60000).toFixed(1);
    const rank = getRank(hours);
    
    const sessions = startTimes[id] ? "🟢 Active" : "⚫ Offline";
    
    const embed = new EmbedBuilder()
      .setColor(rank.color)
      .setAuthor({ name: interaction.user.username, iconURL: interaction.user.displayAvatarURL() })
      .setTitle(`${rank.emoji} YOUR STATISTICS ${rank.emoji}`)
      .setThumbnail(interaction.user.displayAvatarURL())
      .addFields(
        { name: "🏆 RANK", value: `${rank.emoji} **${rank.name}**`, inline: true },
        { name: "⏱️ TOTAL HOURS", value: `\`${hours}\` hours`, inline: true },
        { name: "⏱️ TOTAL MINUTES", value: `\`${minutes}\` min`, inline: true },
        { name: "🟢 STATUS", value: sessions, inline: true },
        { name: "📊 NEXT RANK", value: `${getRank(hours + 0.1).emoji} ${getRank(hours + 0.1).name}`, inline: true }
      )
      .setFooter({ text: `Keep going! 💪`, iconURL: interaction.guild.iconURL() })
      .setTimestamp();
    
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
});


client.login("MTQ5MzM1OTUxMzAwNzU1ODcyNg.G1cxT-.AjMRQnI9cZLa_6CBuM2OmmsZLB2C1dQ-OfQ9CA");