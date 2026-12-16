import TelegramWebApp from '@twa-dev/sdk';

// Opens the bot chat for the scenario and closes the mini app.
// Returns false when the chat could not be opened.
export function openScenarioChat(slug: string): boolean {
  const botUsername = import.meta.env.VITE_BOT_USERNAME;
  if (!botUsername) {
    console.error('VITE_BOT_USERNAME is not set');
    return false;
  }

  TelegramWebApp.openTelegramLink(`https://t.me/${botUsername}?start=s_${slug}`);
  TelegramWebApp.close();
  return true;
}

// Opens the girlfriend mode chat with the character in the bot and closes the
// mini app: the bot starts a new chat with her, or offers to continue the one
// he has. Returns false when the chat could not be opened.
export function openGirlfriendChat(characterId: string): boolean {
  const botUsername = import.meta.env.VITE_BOT_USERNAME;
  if (!botUsername) {
    console.error('VITE_BOT_USERNAME is not set');
    return false;
  }

  TelegramWebApp.openTelegramLink(
    `https://t.me/${botUsername}?start=gf_${characterId}`,
  );
  TelegramWebApp.close();
  return true;
}
