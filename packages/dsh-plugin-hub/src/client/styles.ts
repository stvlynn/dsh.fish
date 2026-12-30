/** One local token set for the two surfaces and the native README dialog.
 * Keep the host's light/dark aliases, including explicit theme overrides.
 * The harness loads a standalone client bundle without the site's stylesheet. */
const marketStyles = String.raw`
.dshFishMarket {
  container: dshMarket / inline-size;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: var(--dsh-text-primary);
  background: var(--dsh-canvas);
}

.dshFishMarket__bar {
  position: relative;
  flex: none;
  border-bottom: 1px solid var(--dsh-border-l1);
}
.dshFishMarket__header,
.dshFishMarket__identity,
.dshFishMarket__profile,
.dshFishMarket__tabs {
  display: flex;
  align-items: center;
}
.dshFishMarket__header {
  min-height: 52px;
  gap: 14px;
  padding: 0 16px;
}
.dshFishMarket__identity {
  gap: 9px;
  min-width: 0;
  margin-inline-end: auto;
}
.dshFishMarket__identity svg { color: var(--dsh-brand-primary); }
.dshFishMarket__title {
  margin: 0;
  font: inherit;
  font-size: 16px;
  font-weight: 550;
  letter-spacing: -.015em;
}
.dshFishMarket__profile {
  color: var(--dsh-text-secondary);
  font-size: 13px;
  gap: 6px;
  min-width: 0;
  max-width: min(22%, 160px);
}
.dshFishMarket__profile > [aria-hidden] {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dshFishMarket__close, .dshFish__fieldAction {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  background: transparent;
  color: var(--dsh-text-secondary);
  border: 0;
  border-radius: 9px;
  cursor: pointer;
}
.dshFishMarket__close:hover { background: var(--dsh-well); }
.dshFishMarket__tabsRow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  max-width: 100%;
}
.dshFishMarket__tabs {
  gap: 2px;
  padding: 3px;
  background: var(--dsh-well);
  border-radius: 11px;
  box-shadow: var(--dsh-inset);
}
.dshFishMarket__tab {
  padding: 6px 14px;
  font: inherit;
  font-size: 13px;
  line-height: 17px;
  font-weight: 500;
  color: var(--dsh-text-secondary);
  white-space: nowrap;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
}
.dshFishMarket__tab:hover { color: var(--dsh-text-primary); }
.dshFishMarket__tab--active {
  color: var(--dsh-text-primary);
  background: var(--dsh-face);
  box-shadow: 0 1px 3px #0e1e381c, 0 0 0 1px #0e1e3806, inset 0 1px #ffffff20;
}
.dshFishMarket__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px clamp(16px, 3cqi, 36px) 40px;
}
.dshFishMarket__panel { max-width: 1080px; margin: auto; }
.dshFishMarket__panel[hidden] { display: none; }

@container dshMarket (max-width: 800px) {
  .dshFishMarket__tabsRow {
    position: static;
    transform: none;
    padding: 0 16px 12px;
  }
  .dshFishMarket__tabs { max-width: 400px; margin: auto; }
  .dshFishMarket__tab { flex: 1; padding-inline: 5px; }
  .dshFishMarket__body { padding-top: 16px; }
}
`

export const styles = String.raw`
/* Semantic tokens with solid fallbacks */
.dshFish, .dshFishMarket, .dshFish__modalOverlay {
  --dsh-bg-primary: var(--dsw-alias-bg-primary, #ffffff);
  --dsh-bg-secondary: var(--dsw-alias-bg-secondary, #f4f4f6);
  --dsh-bg-elevated: var(--dsw-alias-bg-elevated, #ffffff);
  --dsh-bg-modal: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-primary, #ffffff));
  --dsh-bg-card: var(--dsw-alias-bg-card, #ffffff);
  --dsh-border-l1: var(--dsw-alias-border-l1, #e4e4e7);
  --dsh-border-l2: var(--dsw-alias-border-l2, #ebebee);
  --dsh-text-primary: var(--dsw-alias-label-primary, #18181b);
  --dsh-text-secondary: var(--dsw-alias-label-secondary, #52525b);
  --dsh-text-tertiary: var(--dsw-alias-label-tertiary, #71717a);
  --dsh-brand-primary: var(--dsw-alias-state-business-primary, #0b5bc9);
  --dsh-code-bg: var(--dsw-alias-bg-secondary, #f4f4f6);
}

@media (prefers-color-scheme: dark) {
  :is(.dshFish, .dshFishMarket, .dshFish__modalOverlay) {
    --dsh-bg-primary: var(--dsw-alias-bg-primary, #18181b);
    --dsh-bg-secondary: var(--dsw-alias-bg-secondary, #222226);
    --dsh-bg-elevated: var(--dsw-alias-bg-elevated, #242428);
    --dsh-bg-modal: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-primary, #1e1e22));
    --dsh-bg-card: var(--dsw-alias-bg-card, #1f1f23);
    --dsh-border-l1: var(--dsw-alias-border-l1, #3f3f46);
    --dsh-border-l2: var(--dsw-alias-border-l2, #2e2e33);
    --dsh-text-primary: var(--dsw-alias-label-primary, #f4f4f5);
    --dsh-text-secondary: var(--dsw-alias-label-secondary, #a1a1aa);
    --dsh-text-tertiary: var(--dsw-alias-label-tertiary, #71717a);
    --dsh-brand-primary: var(--dsw-alias-state-business-primary, #84bdff);
    --dsh-code-bg: var(--dsw-alias-bg-secondary, #242428);
  }
}

:is([data-theme="dark"], .dark) :is(.dshFish, .dshFishMarket, .dshFish__modalOverlay) {
  --dsh-bg-primary: var(--dsw-alias-bg-primary, #18181b);
  --dsh-bg-secondary: var(--dsw-alias-bg-secondary, #222226);
  --dsh-bg-elevated: var(--dsw-alias-bg-elevated, #242428);
  --dsh-bg-modal: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-primary, #1e1e22));
  --dsh-bg-card: var(--dsw-alias-bg-card, #1f1f23);
  --dsh-border-l1: var(--dsw-alias-border-l1, #3f3f46);
  --dsh-border-l2: var(--dsw-alias-border-l2, #2e2e33);
  --dsh-text-primary: var(--dsw-alias-label-primary, #f4f4f5);
  --dsh-text-secondary: var(--dsw-alias-label-secondary, #a1a1aa);
  --dsh-text-tertiary: var(--dsw-alias-label-tertiary, #71717a);
  --dsh-brand-primary: var(--dsw-alias-state-business-primary, #84bdff);
  --dsh-code-bg: var(--dsw-alias-bg-secondary, #242428);
}

.dshFish, .dshFishMarket, .dshFish__modalOverlay {
  --dsh-canvas: var(--dsh-bg-primary);
  --dsh-well: color-mix(in srgb, var(--dsh-bg-primary), var(--dsh-text-primary) 5%);
  --dsh-face: linear-gradient(175deg, var(--dsh-bg-card), color-mix(in srgb, var(--dsh-bg-card), var(--dsh-text-primary) 1.8%));
  --dsh-shadow: inset 0 1px #ffffff12, 0 1px 2px #11213a0a, 0 4px 12px -8px #11213a21;
  --dsh-inset: inset 0 1px 2px #102a4a0c;
  font-family: inherit;
  overflow-wrap: anywhere;
}
:is(.dshFish, .dshFishMarket, .dshFish__modalOverlay) :is(button,a):focus-visible {
  outline: 2px solid var(--dsh-brand-primary);
  outline-offset: 3px;
}
.dshFish {
  max-width: 760px;
  color: var(--dsh-text-primary);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.dshFish__header {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dshFish__headerTitleRow {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.dshFish__heading {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.dshFish__versionBadge {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--dsh-bg-secondary);
  border: 1px solid var(--dsh-border-l2);
  color: var(--dsh-text-secondary);
  font-family: monospace;
}
.dshFish__checkUpdateBtn {
  border: 1px solid var(--dsh-border-l2);
  background: transparent;
  color: var(--dsh-text-secondary);
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 150ms, background-color 150ms, border-color 150ms, box-shadow 150ms;
}
.dshFish__checkUpdateBtn:hover:not(:disabled) {
  color: var(--dsh-text-primary);
  background: var(--dsh-bg-secondary);
  border-color: var(--dsh-border-l1);
}
.dshFish__checkUpdateBtn:disabled {
  opacity: 0.6;
  cursor: default;
}
.dshFish__updateBanner {
  margin-top: 4px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(0, 112, 243, 0.08);
  border: 1px solid rgba(0, 112, 243, 0.25);
  color: var(--dsh-text-primary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12.5px;
  font-weight: 500;
}
.dshFish__intro {
  margin: 0;
  color: var(--dsh-text-tertiary);
  font-size: 13px;
  line-height: 1.5;
}
.dshFish__tabs {
  border-bottom: 1px solid var(--dsh-border-l2);
  display: flex;
  align-items: flex-end;
  gap: 22px;
  margin-top: 2px;
}
.dshFish__tab {
  border: 0;
  padding: 8px 2px 10px;
  position: relative;
  background: transparent;
  color: var(--dsh-text-tertiary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
  transition: color 0.15s ease;
}
.dshFish__tab:hover,
.dshFish__tab[data-active="true"] {
  color: var(--dsh-text-primary);
}
.dshFish__tab[data-active="true"]::after,
.dshFish__tab:focus-visible::after {
  content: "";
  height: 2px;
  border-radius: 2px 2px 0 0;
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  background: var(--dsh-text-primary);
}
.dshFish__tab:focus-visible {
  border-radius: 2px;
  outline: 2px solid var(--dsh-brand-primary);
  outline-offset: 2px;
}
.dshFish__panel {
  min-width: 0;
  padding-top: 2px;
}
.dshFish__panelBody {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.dshFish__search {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dshFish__field,
.dshFish__filter {
  display: flex;
  align-items: center;
  gap: 2px;
  color: var(--dsh-text-secondary);
  border: 1px solid var(--dsh-border-l1);
  background: var(--dsh-bg-primary);
  border-radius: 11px;
  font: inherit;
  min-height: 38px;
}
.dshFish__field {
  flex: 1;
  padding-inline: 2px 6px;
  min-width: 0;
  box-shadow: var(--dsh-inset);
}
.dshFish__filter {
  position: relative;
  max-width: 43%;
  background: var(--dsh-face);
  box-shadow: var(--dsh-shadow);
}
.dshFish__filter svg {
  pointer-events: none;
  position: absolute;
  inset-inline-end: 10px;
}
.dshFish__fieldAction:hover { color: var(--dsh-brand-primary); }
.dshFish__input, .dshFish__select {
  min-width: 0;
  width: 100%;
  height: 36px;
  font: inherit;
  font-size: 14px;
  background: transparent;
  padding: 0;
  color: var(--dsh-text-primary);
  border: 0;
  box-shadow: none;
  appearance: none;
}
.dshFish__select {
  font-size: 13px;
  cursor: pointer;
  padding-inline: 12px 32px;
}
.dshFish__select option { background: var(--dsh-bg-elevated); }
.dshFish__input::-webkit-search-cancel-button { display: none; }
.dshFish__input::placeholder { color: var(--dsh-text-tertiary); }
.dshFish__field:focus-within, .dshFish__filter:focus-within {
  border-color: var(--dsh-brand-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsh-brand-primary) 14%, transparent);
}
.dshFish__input:focus, .dshFish__select:focus { outline: none; }
.dshFish__button,
.dshFish__buttonQuiet {
  border: 1px solid var(--dsh-border-l2);
  border-radius: 12px;
  padding: 7px 13px;
  min-height: 32px;
  background: var(--dsh-face);
  box-shadow: var(--dsh-shadow);
  color: var(--dsh-text-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: color 150ms, background-color 150ms, border-color 150ms, box-shadow 150ms;
}
.dshFish__button:hover:not(:disabled) {
  border-color: var(--dsh-border-l1);
}
.dshFish__button:disabled,
.dshFish__buttonQuiet:disabled {
  opacity: 0.55;
  cursor: default;
}
.dshFish__button--sm {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 6px;
}
.dshFish__buttonQuiet {
  box-shadow: none;
  background: transparent;
  color: var(--dsh-text-secondary);
}
.dshFish__buttonQuiet:hover:not(:disabled) {
  background: var(--dsh-bg-secondary);
  color: var(--dsh-text-primary);
}
.dshFish__button--primary {
  color: var(--dsh-bg-primary);
  background: var(--dsh-text-primary);
  border-color: transparent;
  box-shadow: inset 0 1px #ffffff22, 0 1px 2px #10204012;
}
.dshFish__button--primary:hover:not(:disabled) { opacity: .88; }
.dshFish__card .dshFish__button--primary {
  color: var(--dsh-text-primary);
  background: var(--dsh-face);
  border: 1px solid var(--dsh-border-l1);
  padding: 5px 12px;
  border-radius: 9px;
  box-shadow: 0 1px 2px #0d213010, inset 0 1px #ffffff24;
}
.dshFish__card .dshFish__button--primary:hover:not(:disabled) {
  color: var(--dsh-bg-primary);
  background: var(--dsh-text-primary);
  border-color: transparent;
  opacity: 1;
}
.dshFish__button:active:not(:disabled) {
  box-shadow: inset 0 2px 4px #112d5866;
}
.dshFish__button--destructive {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.25);
}
.dshFish__button--destructive:hover:not(:disabled) {
  background: rgba(220, 38, 38, 0.08);
  border-color: #dc2626;
  color: #dc2626;
}

.dshFish__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 288px), 1fr));
  gap: 14px;
}
.dshFish__card {
  position: relative;
  min-width: 0;
  border: 1px solid var(--dsh-border-l1);
  border-radius: 18px;
  padding: 18px;
  background: var(--dsh-face);
  color: var(--dsh-text-primary);
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: var(--dsh-shadow);
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .dshFish__card { transition: translate 160ms ease; }
  .dshFish__card:hover { translate: 0 -1px; box-shadow: 0 4px 14px -6px #0f234127; }
  .dshFish__avatarImg, .dshFish__badgeImg, .dshFish__proseImg {
    transition: scale 180ms ease, translate 180ms ease;
  }
  .dshFish__avatarImg:hover, .dshFish__avatarTrigger:is(:hover, :focus-visible) .dshFish__avatarImg {
    scale: 1.04;
  }
  .dshFish__proseImg:hover { scale: 1.008; translate: 0 -1px; }
  .dshFish__badgeImg:hover, .dshFish__badgeLink:focus-visible .dshFish__badgeImg { translate: 0 -2px; }
}
.dshFish__cardHead {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.dshFish__kindIcon {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  --tone: #3478e6;
  color: color-mix(in srgb, var(--tone) 83%, var(--dsh-text-primary));
  background: linear-gradient(155deg, color-mix(in srgb, var(--tone) 7%, var(--dsh-bg-card)), color-mix(in srgb, var(--tone) 16%, var(--dsh-bg-card)));
  box-shadow: inset 0 1px #ffffff36, 0 0 0 1px color-mix(in srgb, var(--tone) 12%, transparent);
}
.dshFish__kindIcon[data-kind="skill"] { --tone: #7c5bdb; }
.dshFish__kindIcon[data-kind="profile"] { --tone: #16988f; }
.dshFish__kindIcon[data-kind="agent-preset"] { --tone: #546ad1; }
.dshFish__identity { display: grid; gap: 3px; }
.dshFish__kindLabel { font-size: 12px; font-weight: 400; color: var(--dsh-text-secondary); letter-spacing: normal; }
.dshFish__cardName {
  display: flex;
  gap: 12px;
  align-items: center;
  font: inherit;
  font-size: 15px;
  text-align: left;
  font-weight: 600;
  letter-spacing: -.015em;
  color: var(--dsh-text-primary);
  background: none;
  padding: 0;
  border: 0;
  cursor: pointer;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dshFish__cardName::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 18px;
}
.dshFish__cardName:focus-visible::after {
  outline: 2px solid var(--dsh-brand-primary);
  outline-offset: 2px;
}
.dshFish__cardFoot :is(a,button) { position: relative; }
.dshFish__seal {
  display: inline-flex;
  color: var(--dsh-brand-primary);
  align-self: flex-start;
  margin-top: 2px;
}
.dshFish__count {
  margin: 0;
  font-size: 12px;
  color: var(--dsh-text-secondary);
  font-variant-numeric: tabular-nums;
}
.dshFish__approval, .dshFish__empty {
  border-radius: 14px;
  background: var(--dsh-well);
  padding: 16px;
  box-shadow: var(--dsh-inset);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.dshFish__approval p { margin: 0; flex-basis: 100%; }
.dshFish__cardSummary {
  margin: 0;
  color: var(--dsh-text-secondary);
  font-size: 14px;
  line-height: 1.52;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.dshFish__cardFoot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: auto;
  padding-top: 6px;
}
.dshFish__cardActions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.dshFish__tag {
  border-radius: 999px;
  padding: 1.5px 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dshFish__tag--kind {
  background: var(--dsh-well);
  border: 1px solid transparent;
  color: var(--dsh-text-secondary);
}
.dshFish__tag--verified {
  background: rgba(0, 112, 243, 0.08);
  color: var(--dsh-brand-primary);
  border: 1px solid rgba(0, 112, 243, 0.22);
}
.dshFish__tag--deprecated {
  background: rgba(220, 38, 38, 0.08);
  color: #dc2626;
  border: 1px solid rgba(220, 38, 38, 0.22);
}
.dshFish__tag--ai {
  background: rgba(147, 51, 234, 0.08);
  color: #9333ea;
  border: 1px solid rgba(147, 51, 234, 0.22);
}
.dshFish__meta,
.dshFish__empty {
  margin: 0;
  color: var(--dsh-text-tertiary);
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dshFish__link {
  color: var(--dsh-brand-primary);
  font-size: 12px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dshFish__link:hover {
  text-decoration: underline;
}
.dshFish__link--source {
  font-weight: 500;
  color: var(--dsh-text-secondary);
}
.dshFish__link--source:hover { color: var(--dsh-brand-primary); }
@media (pointer: coarse) {
  .dshFishMarket__tab, .dshFish__cardActions button, .dshFishMarket__close, .dshFish__fieldAction, .dshFish__select {
    min-height: 40px;
  }
}
.dshFish__warning,
.dshFish__error {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
}
.dshFish__warning {
  color: var(--dsh-text-secondary);
}
.dshFish__error {
  color: #dc2626;
}
.dshFish__notice {
  margin: 0;
  color: var(--dsh-text-secondary);
  font-size: 12px;
}
.dshFish__device {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
  padding: 12px;
  background: var(--dsh-bg-secondary);
  border: 1px solid var(--dsh-border-l2);
  border-radius: 10px;
}
.dshFish__code {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.05em;
  font-family: monospace;
}
.dshFish__waitingRow {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dshFish__signedOut {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: flex-start;
}

/* Avatar Component */
.dshFish__avatar {
  border-radius: 50%;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--dsh-bg-secondary);
  border: 1px solid var(--dsh-border-l2);
  color: var(--dsh-text-primary);
  flex-shrink: 0;
  user-select: none;
}
.dshFish__avatarImg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.dshFish__avatarInitial {
  font-size: 16px;
  font-weight: 600;
  line-height: 1;
}

/* Tooltip Component */
.dshFish__tooltipWrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.dshFish__avatarTrigger {
  cursor: pointer;
  display: inline-flex;
  border-radius: 50%;
}
.dshFish__tooltip {
  position: absolute;
  z-index: 1000;
  padding: 5px 9px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  background: var(--dsh-bg-secondary);
  color: var(--dsh-text-primary);
  border: 1px solid var(--dsh-border-l1);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
  opacity: 0;
  animation: dshFishTooltipFade 0.15s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.dshFish__tooltip--top {
  bottom: calc(100% + 7px);
  left: 50%;
  transform: translateX(-50%);
}
.dshFish__tooltip--bottom {
  top: calc(100% + 7px);
  left: 50%;
  transform: translateX(-50%);
}
@keyframes dshFishTooltipFade {
  from { opacity: 0; transform: translate(-50%, 3px); }
  to { opacity: 1; transform: translate(-50%, 0); }
}

/* Account Card */
.dshFish__accountCard {
  border: 1px solid var(--dsh-border-l2);
  border-radius: 12px;
  padding: 16px 18px;
  background: var(--dsh-face);
  box-shadow: var(--dsh-shadow);
  flex-wrap: wrap;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.dshFish__accountInfo {
  display: flex;
  align-items: center;
  gap: 14px;
}
.dshFish__accountText {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dshFish__accountName {
  font-size: 15px;
  font-weight: 600;
  color: var(--dsh-text-primary);
}
.dshFish__accountSub {
  font-size: 12px;
  color: var(--dsh-text-tertiary);
}

/* Plugin Maintenance Section */
.dshFish__pluginSection {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dshFish__sectionTitle {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsh-text-secondary);
}
.dshFish__pluginCard {
  border: 1px solid var(--dsh-border-l2);
  border-radius: 12px;
  padding: 14px 16px;
  background: var(--dsh-face);
  box-shadow: var(--dsh-shadow);
  flex-wrap: wrap;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.dshFish__pluginInfo {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dshFish__pluginName {
  font-size: 13.5px;
  font-weight: 600;
  font-family: monospace;
  color: var(--dsh-text-primary);
}
.dshFish__pluginActions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dshFish__modalOverlay {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(820px, 100% - 24px);
  max-width: none;
  max-height: calc(100dvh - 24px);
  background: none;
  padding: 0;
  border: none;
  border-radius: 18px;
  overscroll-behavior: contain;
}
.dshFish__modalOverlay::backdrop {
  background: #09182f88;
  backdrop-filter: blur(4px);
}
.dshFish__modal {
  background-color: var(--dsh-bg-modal);
  color: var(--dsh-text-primary);
  border: 1px solid var(--dsh-border-l1);
  border-radius: 14px;
  box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.4), 0 0 0 1px var(--dsh-border-l1);
  max-height: calc(100dvh - 24px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: dshFishModalEnter 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes dshFishModalEnter {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}
.dshFish__modalHead {
  padding: 16px 22px;
  border-bottom: 1px solid var(--dsh-border-l2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  background-color: var(--dsh-bg-modal);
  color: var(--dsh-text-primary);
}
.dshFish__modalHeadTitle {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.dshFish__modalTitle {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--dsh-text-primary);
  overflow-wrap: break-word;
}
.dshFish__modalBadges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.dshFish__modalHeadActions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.dshFish__modalClose {
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--dsh-text-tertiary);
  padding: 6px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: color 150ms, background-color 150ms, border-color 150ms, box-shadow 150ms;
}
.dshFish__modalClose:hover {
  color: var(--dsh-text-primary);
  background: var(--dsh-bg-secondary);
}
.dshFish__modalMeta {
  padding: 12px 22px;
  background-color: var(--dsh-bg-secondary);
  border-bottom: 1px solid var(--dsh-border-l2);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dshFish__modalSummary {
  margin: 0;
  font-size: 13px;
  color: var(--dsh-text-secondary);
  line-height: 1.5;
}
.dshFish__modalMetaRow {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 12px;
}
.dshFish__modalBody {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
  min-height: min(12rem, 32dvh);
  background-color: var(--dsh-bg-modal);
  color: var(--dsh-text-primary);
}
.dshFish__modalLoading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 0;
  color: var(--dsh-text-tertiary);
  font-size: 13px;
}

/* Markdown Prose in Readme Modal */
.dshFish__prose {
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--dsh-text-primary);
  word-break: break-word;
}
.dshFish__h1 { font-size: 21px; font-weight: 700; margin: 20px 0 10px; border-bottom: 1px solid var(--dsh-border-l2); padding-bottom: 8px; color: var(--dsh-text-primary); }
.dshFish__h2 { font-size: 18px; font-weight: 600; margin: 18px 0 8px; border-bottom: 1px solid var(--dsh-border-l2); padding-bottom: 6px; color: var(--dsh-text-primary); }
.dshFish__h3 { font-size: 15.5px; font-weight: 600; margin: 15px 0 6px; color: var(--dsh-text-primary); }
.dshFish__h4 { font-size: 14px; font-weight: 600; margin: 12px 0 4px; color: var(--dsh-text-primary); }
.dshFish__h5, .dshFish__h6 { font-size: 13px; font-weight: 600; margin: 10px 0 4px; color: var(--dsh-text-primary); }
.dshFish__p { margin: 10px 0; line-height: 1.7; color: var(--dsh-text-primary); }
.dshFish__codeInline {
  background: var(--dsh-code-bg);
  border: 1px solid var(--dsh-border-l2);
  border-radius: 4px;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 0.9em;
  color: var(--dsh-text-primary);
}
.dshFish__codeBlock {
  margin: 14px 0;
  border: 1px solid var(--dsh-border-l2);
  border-radius: 8px;
  overflow: hidden;
  background: var(--dsh-code-bg);
}
.dshFish__codeBlockHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  border-bottom: 1px solid var(--dsh-border-l2);
  background: var(--dsh-bg-primary);
  font-size: 11px;
  color: var(--dsh-text-tertiary);
}
.dshFish__codeLang {
  font-family: monospace;
  text-transform: lowercase;
}
.dshFish__codeCopyBtn {
  border: 0;
  background: transparent;
  color: var(--dsh-text-tertiary);
  font-size: 11px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
  transition: color 150ms, background-color 150ms, border-color 150ms, box-shadow 150ms;
}
.dshFish__codeCopyBtn:hover {
  color: var(--dsh-text-primary);
  background: var(--dsh-bg-secondary);
}
.dshFish__pre {
  margin: 0;
  padding: 14px;
  overflow-x: auto;
  font-family: monospace;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--dsh-text-primary);
}
.dshFish__ul, .dshFish__ol {
  margin: 10px 0;
  padding-left: 22px;
}
.dshFish__ul li, .dshFish__ol li {
  margin: 4px 0;
  line-height: 1.6;
}
.dshFish__taskItem {
  list-style: none;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 4px 0;
}
.dshFish__checkbox {
  margin-top: 4px;
  cursor: default;
}
.dshFish__blockquote {
  margin: 12px 0;
  padding: 6px 14px;
  border-left: 3px solid var(--dsh-brand-primary);
  background: var(--dsh-bg-secondary);
  border-radius: 0 6px 6px 0;
  color: var(--dsh-text-secondary);
}
.dshFish__hr {
  border: 0;
  border-top: 1px solid var(--dsh-border-l2);
  margin: 20px 0;
}
.dshFish__tableWrapper {
  margin: 14px 0;
  overflow-x: auto;
  border: 1px solid var(--dsh-border-l2);
  border-radius: 8px;
}
.dshFish__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
.dshFish__table th, .dshFish__table td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--dsh-border-l2);
  text-align: left;
}
.dshFish__table th {
  background: var(--dsh-bg-secondary);
  font-weight: 600;
  color: var(--dsh-text-primary);
}
.dshFish__table tr:last-child td {
  border-bottom: 0;
}
.dshFish__proseImg {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 10px 0;
  display: block;
}
.dshFish__badgeImg {
  display: inline-block;
  vertical-align: middle;
  height: auto;
  max-height: 24px;
}
.dshFish__badgeLink {
  display: inline-block;
  vertical-align: middle;
  margin: 2px 4px 2px 0;
}
.dshFish__srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.dshFish__modalMeta { overflow-y: auto; }
@media (max-width: 520px), (max-height: 480px) {
  .dshFish__modalHead, .dshFish__modalMeta, .dshFish__modalBody { padding: 12px; }
  .dshFish__modal { max-height: none; }
  .dshFish__modalBody { flex: auto; overflow: visible; }
  .dshFish__modalHead { position: sticky; top: 0; z-index: 1; }
  .dshFish__modalHeadTitle { max-width: 100%; }
  .dshFish__modalTitle { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}
@media (prefers-reduced-motion: reduce) {
  .dshFish__tooltip { opacity: 1; }
  :is(.dshFish, .dshFishMarket, .dshFish__modalOverlay) * {
    animation: none;
    transition: none;
  }
}
${marketStyles}
`
