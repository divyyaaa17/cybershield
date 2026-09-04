"""
CyberShield Discord Moderation Bot
-----------------------------------
Listens to messages in a Discord server, sends them to your CyberShield
Moderation API, and takes action (delete + warn, or just flag in a mod
channel) if the message is flagged as toxic.

SETUP:
1. Create a Discord application + bot at https://discord.com/developers/applications
   - Enable "Message Content Intent" under Bot settings (required to read messages).
   - Copy the bot token.
2. pip install -r requirements.txt
3. Set environment variables in .env:
     DISCORD_BOT_TOKEN=your-bot-token
     MODERATION_API_URL=http://localhost:8000/moderate
     MODERATION_API_KEY=dev-key-change-me
     MOD_LOG_CHANNEL_NAME=mod-log
4. Invite the bot to a server with "Manage Messages" + "Send Messages" perms.
5. python bot.py
"""

import os
import logging
import requests
import discord
from discord.ext import commands

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("cybershield-bot")

DISCORD_BOT_TOKEN = os.environ.get("DISCORD_BOT_TOKEN")
MODERATION_API_URL = os.environ.get("MODERATION_API_URL", "http://localhost:8000/moderate")
MODERATION_API_KEY = os.environ.get("MODERATION_API_KEY", "dev-key-change-me")
MOD_LOG_CHANNEL_NAME = os.environ.get("MOD_LOG_CHANNEL_NAME", "mod-log")

# Safety switch: keep False until the model's accuracy is proven on this server.
AUTO_DELETE = os.environ.get("AUTO_DELETE", "false").lower() in ("true", "1", "yes")
CONFIDENCE_THRESHOLD = float(os.environ.get("CONFIDENCE_THRESHOLD", "0.6"))

intents = discord.Intents.default()
intents.message_content = True  # required to read message text
intents.guilds = True

bot = commands.Bot(command_prefix="!shield ", intents=intents)


def check_message(text: str) -> dict:
    try:
        resp = requests.post(
            MODERATION_API_URL,
            json={"text": text},
            headers={"x-api-key": MODERATION_API_KEY},
            timeout=20,
        )
        resp.raise_for_status()
        return resp.json()
    except Exception as e:
        logger.error(f"Moderation API call failed: {e}")
        return {"toxic": False, "confidence": 0.0, "category": "error", "mode": "error", "action": "Allow"}


@bot.event
async def on_ready():
    logger.info(f"CyberShield bot logged in as {bot.user} (id: {bot.user.id})")
    logger.info(f"API Target: {MODERATION_API_URL}")
    logger.info(f"Auto-delete mode: {AUTO_DELETE} | Threshold: {CONFIDENCE_THRESHOLD}")
    print("=" * 50)
    print(f" CyberShield Bot is LIVE as {bot.user}!")
    print(f" Target Moderation API: {MODERATION_API_URL}")
    print(f" Logging channel: #{MOD_LOG_CHANNEL_NAME}")
    print(f" Auto-delete: {AUTO_DELETE} | Threshold: {CONFIDENCE_THRESHOLD}")
    print("=" * 50)


@bot.event
async def on_message(message: discord.Message):
    # Ignore the bot's own messages and other bots
    if message.author.bot:
        return

    # Process explicit commands (e.g. !shield status)
    if message.content.startswith(bot.command_prefix):
        await bot.process_commands(message)
        return

    if not message.content.strip():
        return

    result = check_message(message.content)

    if result.get("toxic") and result.get("confidence", 0.0) >= CONFIDENCE_THRESHOLD:
        mod_channel = discord.utils.get(message.guild.text_channels, name=MOD_LOG_CHANNEL_NAME) if message.guild else None

        if AUTO_DELETE:
            try:
                await message.delete()
                await message.channel.send(
                    f"{message.author.mention}, your message was removed for violating community guidelines.",
                    delete_after=8,
                )
            except discord.Forbidden:
                logger.warning("Missing permissions to delete message.")

        if mod_channel:
            embed = discord.Embed(
                title="⚠️ Flagged Message" + (" (Auto-Deleted)" if AUTO_DELETE else " (Flag Only)"),
                description=f"```{message.content}```",
                color=discord.Color.red() if AUTO_DELETE else discord.Color.orange(),
            )
            embed.add_field(name="User", value=f"{message.author.mention} ({message.author})", inline=True)
            embed.add_field(name="Channel", value=message.channel.mention, inline=True)
            embed.add_field(name="Confidence", value=f"{result['confidence'] * 100:.1f}%", inline=True)
            embed.add_field(name="Category", value=result.get("category", "harassment").capitalize(), inline=True)
            embed.add_field(name="Action Recommended", value=result.get("action", "Block"), inline=True)
            embed.add_field(name="Engine Mode", value=result.get("mode", "ensemble"), inline=True)
            await mod_channel.send(embed=embed)
        else:
            logger.warning(
                f"No '{MOD_LOG_CHANNEL_NAME}' channel found in guild '{message.guild.name if message.guild else 'DM'}'. "
                f"Create a text channel named '#{MOD_LOG_CHANNEL_NAME}' for moderation logs."
            )


@bot.command(name="status")
async def status(ctx):
    """Check the status of the CyberShield bot and its connection to the Moderation API."""
    health_url = MODERATION_API_URL.replace("/moderate", "/health")
    api_status = "Disconnected ❌"
    model_mode = "unknown"
    try:
        resp = requests.get(health_url, timeout=3)
        if resp.status_code == 200:
            data = resp.json()
            api_status = "Connected ✅"
            model_mode = "Real Ensemble Model" if data.get("model_loaded") else "Placeholder"
    except Exception:
        pass

    embed = discord.Embed(title="🛡️ CyberShield Bot Status", color=discord.Color.blue())
    embed.add_field(name="Moderation API", value=f"`{MODERATION_API_URL}`", inline=False)
    embed.add_field(name="API Health", value=api_status, inline=True)
    embed.add_field(name="Model Mode", value=model_mode, inline=True)
    embed.add_field(name="Auto Delete", value="`Enabled`" if AUTO_DELETE else "`Disabled (Log Only)`", inline=True)
    embed.add_field(name="Sensitivity Threshold", value=f"`{CONFIDENCE_THRESHOLD}`", inline=True)
    embed.add_field(name="Mod Log Channel", value=f"`#{MOD_LOG_CHANNEL_NAME}`", inline=True)
    await ctx.send(embed=embed)


@bot.command(name="test")
async def test_text(ctx, *, text: str):
    """Test text against the CyberShield Moderation engine directly."""
    result = check_message(text)
    is_toxic = result.get("toxic", False)
    conf = result.get("confidence", 0.0)

    embed = discord.Embed(
        title="🧪 Moderation Test Result",
        color=discord.Color.red() if is_toxic else discord.Color.green(),
    )
    embed.add_field(name="Input Text", value=f"```{text}```", inline=False)
    embed.add_field(name="Toxic?", value="🚨 Yes" if is_toxic else "✅ No (Safe)", inline=True)
    embed.add_field(name="Confidence", value=f"{conf * 100:.1f}%", inline=True)
    embed.add_field(name="Action", value=result.get("action", "Allow"), inline=True)
    embed.add_field(name="Engine", value=result.get("mode", "ensemble"), inline=True)
    await ctx.send(embed=embed)


if __name__ == "__main__":
    if not DISCORD_BOT_TOKEN or DISCORD_BOT_TOKEN == "your-discord-bot-token-here":
        print("\n" + "=" * 60)
        print(" [!] DISCORD_BOT_TOKEN is not set in .env or environment variables.")
        print(" Please create a bot at https://discord.com/developers/applications,")
        print(" enable Message Content Intent, and paste your token in bot/.env")
        print("=" * 60 + "\n")
        raise SystemExit(1)

    bot.run(DISCORD_BOT_TOKEN)
