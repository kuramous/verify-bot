// Bot Discord - Vérification par formulaire (modal)
// Nécessite: npm install discord.js

const {
  Client,
  GatewayIntentBits,
  Events,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField,
} = require('discord.js');

// ====== CONFIGURATION ======
const TOKEN = process.env.DISCORD_TOKEN; // ton token de bot
const VERIFIED_ROLE_ID = 'ID_DU_ROLE_VERIFIE'; // rôle donné après vérification
// ============================

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once(Events.ClientReady, () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
});

// Commande slash pour poster le message de vérification
const commands = [
  new SlashCommandBuilder()
    .setName('setup-verify')
    .setDescription('Poste le message de vérification dans ce salon')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator),
];

client.once(Events.ClientReady, async () => {
  await client.application.commands.set(commands);
});

client.on(Events.InteractionCreate, async (interaction) => {
  // --- Commande /setup-verify ---
  if (interaction.isChatInputCommand() && interaction.commandName === 'setup-verify') {
    const button = new ButtonBuilder()
      .setCustomId('open_verify_modal')
      .setLabel('Vérifier mon compte')
      .setStyle(ButtonStyle.Success)
      .setEmoji('✅');

    const row = new ActionRowBuilder().addComponents(button);

    await interaction.channel.send({
      content:
        '## Bienvenue !\nClique sur le bouton ci-dessous et remplis le formulaire pour accéder au serveur.',
      components: [row],
    });

    await interaction.reply({ content: 'Message de vérification envoyé.', ephemeral: true });
  }

  // --- Clic sur le bouton -> ouvre le formulaire ---
  if (interaction.isButton() && interaction.customId === 'open_verify_modal') {
    const modal = new ModalBuilder()
      .setCustomId('verify_modal')
      .setTitle('Formulaire de vérification');

    const pseudoInput = new TextInputBuilder()
      .setCustomId('pseudo_mc')
      .setLabel('Ton pseudo Minecraft / Hypixel')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const ageInput = new TextInputBuilder()
      .setCustomId('age')
      .setLabel('Ton âge')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const rulesInput = new TextInputBuilder()
      .setCustomId('rules')
      .setLabel('As-tu lu le règlement ? (oui/non)')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(pseudoInput),
      new ActionRowBuilder().addComponents(ageInput),
      new ActionRowBuilder().addComponents(rulesInput)
    );

    await interaction.showModal(modal);
  }

  // --- Soumission du formulaire ---
  if (interaction.isModalSubmit() && interaction.customId === 'verify_modal') {
    const pseudo = interaction.fields.getTextInputValue('pseudo_mc');
    const age = interaction.fields.getTextInputValue('age');
    const rules = interaction.fields.getTextInputValue('rules').toLowerCase();

    if (rules !== 'oui' && rules !== 'yes') {
      return interaction.reply({
        content: 'Tu dois lire et accepter le règlement avant de continuer.',
        ephemeral: true,
      });
    }

    // Donne le rôle vérifié
    try {
      const member = interaction.member;
      await member.roles.add(VERIFIED_ROLE_ID);
    } catch (err) {
      console.error('Erreur ajout rôle:', err);
      return interaction.reply({
        content: "Erreur : impossible d'ajouter le rôle. Vérifie la config du bot.",
        ephemeral: true,
      });
    }

    await interaction.reply({
      content: `Vérification réussie ! Bienvenue **${pseudo}** (âge: ${age}). Tu as maintenant accès au serveur.`,
      ephemeral: true,
    });

    // Optionnel: renomme le membre avec son pseudo MC
    try {
      await interaction.member.setNickname(pseudo);
    } catch (e) {
      // pas grave si le bot n'a pas la permission (ex: sur le propriétaire)
    }
  }
});

client.login(TOKEN);
