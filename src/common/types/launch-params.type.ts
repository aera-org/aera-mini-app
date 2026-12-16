export type LaunchParams = {
  characterName?: string;
  scenarioId?: string;
  // The chat the page was opened from: the "chat" parameter of the link.
  // Sent back with a purchase or a gift, so the server knows whose chat it
  // is — a scenario's or the girlfriend mode's.
  chatId?: string;
  // Which paywall the page was opened from: the "paywall" parameter of the
  // link. Sent back with a purchase, to trace it to what made him pay.
  paywall?: string;
  startParam?: string;
};
