// Passed to the subscription page when a non-subscriber tries to open a premium
// scenario chat, so the chat can be opened right after the purchase.
export type PremiumScenarioRouteState = {
  source: 'premium-scenario';
  scenarioSlug: string;
};
