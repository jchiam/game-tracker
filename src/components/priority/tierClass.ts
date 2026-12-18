/**
 * Canonical tier colour class (`.tier-banner-*` in party.css) for a Priority
 * Tier, or the untiered outline. Shared by the Priority view's group headings
 * and the Grind Brief's row badges.
 */
export const tierClass = (tier: string | null) =>
  tier ? `tier-banner-${tier.replace('+', 'plus')}` : 'priority-tier-untiered';
