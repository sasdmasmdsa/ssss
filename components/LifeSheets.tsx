import { useState } from 'react';
import { sfx } from '../game/audio';
import {
  ALL_RIBBONS,
  ASSET_CATALOG,
  AVATAR_OPTIONS,
  COUNTRIES,
  CRIMES,
  DEAL_JUNK,
  FIRST_NAMES,
  GIFTS,
  LAST_NAMES,
  NPC_JOBS,
  PET_CATALOG,
  PROPOSAL_SETTINGS,
  RINGS,
} from '../game/data';
import {
  addLog,
  buyAssetItem,
  calcAnnualExpenses,
  calcAnnualIncome,
  calcAssetValue,
  calcNetWorth,
  calcTotalDebt,
  createNpc,
  createPet,
  hasBeenUsed,
  markUsed,
} from '../game/engine';
import {
  CHALLENGES,
  getChallengeProgress,
  rarityColorClass,
  talentBadgeEmoji,
} from '../game/extras';
import {
  buildDrivingQuizPopup,
  DRIVING_RETRY_FEE,
  getDrivingAge,
} from '../game/vaccinationAndLicenseEvents';
import {
  getDoctorVisitCost,
  recordCuredIllness,
  resolveDoctorVisit,
  resolveWitchDoctorVisit,
  rollAnimalExposure,
  rollTravelExposure,
} from '../game/diseaseSystem';
import {
  getActiveAddictions,
  getRehabTiers,
  resolveRehabAttempt,
  rollAddictionExposure,
} from '../game/addictionSystem';
import { rollWildAnimalEncounterPopup } from '../game/encounterEvents';
import { buildCommercialPopup, buildPhotoShootPopup } from '../game/fameEvents';
import { buildArrestPipelinePopup } from '../game/justiceEvents';
import {
  buildPregnancyPopup,
  buildPremaritalRelationsPopup,
  launchHookUpFlow,
  randomFlingCandidate,
} from '../game/loveEvents';
import {
  buildAlcoholOfferPopup,
  buildDrugOfferPopup,
  getLegalDrinkingAge,
} from '../game/substanceEvents';
import { rollTravelEventPopup } from '../game/travelEvents';
import {
  AssetCategory,
  CharacterState,
  CustomLifeOptions,
  Gender,
  NPC,
  PopupRequest,
  SavedMeta,
  SheetRoute,
  SpecialTalent,
} from '../game/types';
import {
  clamp,
  formatCompact,
  formatMoney,
  npcAgeOf,
  npcEmoji,
  npcLabel,
  pick,
  pronounOf,
  rand,
  sanitizeName,
  uid,
} from '../game/utils';
import { AvatarSvg } from './AvatarSvg';
import { SheetContext } from './CareerSheets';
import { NpcProfileHeaderCard, PetProfileHeaderCard, PlayerProfileView } from './ProfileModule';
import { SheetRow, SheetSection } from './SheetShell';
import { StatBar } from './StatBar';
import { buildFullNpcProfilePopup } from '../game/profileSystem';
import { getRelationshipBarTone } from '../game/relationshipSystem';
import { onDivorceRemoveStepChildren, onMarriagePromoteStepChildren } from '../game/familyTree';
import { isSameSexMarriageLegal, triggerLoverArgument } from '../game/romanceAndParenting';
import {
  buildBestFriendOfferAction,
  buildWatchVideosPopup,
  CONCERT_ARTISTS,
  evaluateExRestrainingOrder,
  formatPartyText,
  formatPrankText,
  formatRumorText,
  isAgeGapLegalForRomance,
  maybeEscalateFriendToEnemy,
  pickPartyOption,
  tryBefriendPopupOrOutcome,
} from '../game/friendsAndExes';
import { runComplimentInteraction } from '../game/complimentSystem';

interface LifeSheetArgs {
  route: SheetRoute;
  ctx: SheetContext;
  meta: SavedMeta;
  onCreateCustomLife: (opts: CustomLifeOptions) => void;
}

function CustomLifeForm({
  onSubmit,
}: {
  onSubmit: (opts: CustomLifeOptions) => void;
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<Gender>('F');
  const [country, setCountry] = useState(COUNTRIES[0].name);
  const [talent, setTalent] = useState(55);
  const [looks, setLooks] = useState(65);
  const [smarts, setSmarts] = useState(65);
  const [health, setHealth] = useState(90);
  const [cash, setCash] = useState(0);
  const [godMode, setGodMode] = useState(false);
  const [specialTalent, setSpecialTalent] = useState<SpecialTalent>('Acting');

  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--bb-soft)]">First name</label>
          <input
            type="text"
            value={firstName}
            placeholder="Random"
            onChange={(e) => setFirstName(e.target.value)}
            className="w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface)] px-3 py-2 text-sm focus:border-[var(--bb-brand)] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--bb-soft)]">Last name</label>
          <input
            type="text"
            value={lastName}
            placeholder="Random"
            onChange={(e) => setLastName(e.target.value)}
            className="w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface)] px-3 py-2 text-sm focus:border-[var(--bb-brand)] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--bb-soft)]">Gender</label>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bb-surface-alt)] p-1">
            {(['F', 'M'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  gender === g
                    ? 'bg-[var(--bb-brand)] text-white'
                    : 'text-[var(--bb-soft)] hover:text-[var(--bb-ink)]'
                }`}
              >
                {g === 'F' ? 'Female' : 'Male'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--bb-soft)]">Country</label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface)] px-2.5 py-2 text-sm focus:border-[var(--bb-brand)] focus:outline-none"
          >
            {COUNTRIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
        {[
          ['Talent', talent, setTalent],
          ['Looks', looks, setLooks],
          ['Smarts', smarts, setSmarts],
          ['Health', health, setHealth],
        ].map(([label, val, setter]) => (
          <div key={label as string} className="grid grid-cols-[72px_1fr_36px] items-center gap-2 text-sm">
            <span className="font-medium">{label as string}</span>
            <input
              type="range"
              min={10}
              max={100}
              value={val as number}
              onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))}
              className="accent-[var(--bb-brand)]"
            />
            <span className="text-right font-semibold tabular-nums">{val as number}</span>
          </div>
        ))}
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--bb-soft)]">
            Special talent
          </label>
          <select
            value={specialTalent}
            onChange={(e) => setSpecialTalent(e.target.value as SpecialTalent)}
            className="w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-sm"
          >
            <option value="Acting">🎭 Acting</option>
            <option value="Music">🎵 Music</option>
            <option value="Sports">⚽ Sports</option>
            <option value="Crime">🦝 Crime</option>
            <option value="None">None</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--bb-soft)]">
            Starting cash
          </label>
          <select
            value={cash}
            onChange={(e) => setCash(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-2 text-sm"
          >
            <option value={0}>$0 (Standard)</option>
            <option value={50_000}>$50,000 (Trust fund)</option>
            <option value={500_000}>$500,000 (Wealthy family)</option>
            <option value={5_000_000}>$5,000,000 (Sandbox)</option>
          </select>
        </div>
        <label className="flex items-center gap-2 pt-1 text-sm">
          <input
            type="checkbox"
            checked={godMode}
            onChange={(e) => setGodMode(e.target.checked)}
            className="h-4 w-4 accent-[var(--bb-brand)]"
          />
          <span>Enable God Mode from birth</span>
        </label>
      </div>

      <button
        type="button"
        onClick={() =>
          onSubmit({
            firstName: sanitizeName(firstName) || undefined,
            lastName: sanitizeName(lastName) || undefined,
            gender,
            country,
            talent,
            looks,
            smarts,
            health,
            startingCash: cash,
            godMode,
            specialTalent,
          })
        }
        className="w-full rounded-xl bg-[var(--bb-accent)] px-4 py-3 text-sm font-bold text-white shadow-sm transition-transform hover:opacity-95 active:scale-[0.98]"
      >
        Start This Life
      </button>
    </div>
  );
}

export function renderLifeSheet({
  route,
  ctx,
  meta,
  onCreateCustomLife,
}: LifeSheetArgs): { title: string; body: React.ReactNode } | null {
  const { state: s, push, pop, closeAll, mutate, notify, toastInfo } = ctx;

  const guardOnce = (key: string, fn: (draft: CharacterState) => void): boolean => {
    if (hasBeenUsed(s, key)) {
      toastInfo('Already done', 'I have already done that this year.');
      return false;
    }
    mutate((d) => {
      markUsed(d, key);
      fn(d);
    });
    return true;
  };

  // --- ASSETS & FINANCES ---
  if (route.type === 'assets') {
    const inc = calcAnnualIncome(s);
    const exp = calcAnnualExpenses(s);
    const debt = calcTotalDebt(s);
    const nw = calcNetWorth(s);
    return {
      title: 'Assets',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <h3 className="font-display mb-2 text-base font-bold">Finances</h3>
            <div className="grid grid-cols-2 gap-y-1.5 text-sm">
              <span className="text-[var(--bb-soft)]">Bank Balance</span>
              <span className={`text-right font-semibold tabular-nums ${s.cash < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>
                {formatMoney(s.cash)}
              </span>
              <span className="text-[var(--bb-soft)]">Asset Value</span>
              <span className="text-right font-semibold tabular-nums">{formatMoney(calcAssetValue(s))}</span>
              <span className="text-[var(--bb-soft)]">Total Debt</span>
              <span className={`text-right font-semibold tabular-nums ${debt > 0 ? 'text-amber-600 dark:text-amber-400' : ''}`}>
                {formatMoney(debt)}
              </span>
              <span className="text-[var(--bb-soft)]">Annual Income (Net)</span>
              <span className="text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(inc.totalNet)}
              </span>
              <span className="text-[var(--bb-soft)]">Annual Expenses</span>
              <span className="text-right font-semibold tabular-nums">{formatMoney(exp.total)}</span>
              <span className="border-t border-[var(--bb-line)] pt-1.5 font-bold">Net Worth</span>
              <span className="border-t border-[var(--bb-line)] pt-1.5 text-right font-bold tabular-nums">
                {formatMoney(nw)}
              </span>
            </div>
            {(s.studentLoan > 0 || s.bankLoan > 0) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {s.studentLoan > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Math.min(s.studentLoan, Math.max(0, s.cash));
                      if (amt <= 0) return toastInfo('Insufficient Funds', 'Need cash to pay off student loan.', 'bad');
                      mutate((d) => {
                        d.cash -= amt;
                        d.studentLoan -= amt;
                        addLog(d, `I paid ${formatMoney(amt)} toward my student loan.`);
                      });
                    }}
                    className="rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-1.5 text-xs font-semibold"
                  >
                    Pay Student Loan ({formatMoney(s.studentLoan)})
                  </button>
                )}
                {s.bankLoan > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Math.min(s.bankLoan, Math.max(0, s.cash));
                      if (amt <= 0) return toastInfo('Insufficient Funds', 'Need cash to repay bank loan.', 'bad');
                      mutate((d) => {
                        d.cash -= amt;
                        d.bankLoan -= amt;
                        addLog(d, `I repaid ${formatMoney(amt)} on my bank loan.`);
                      });
                    }}
                    className="rounded-lg border border-[var(--bb-line)] bg-[var(--bb-surface-alt)] px-3 py-1.5 text-xs font-semibold"
                  >
                    Repay Bank Loan ({formatMoney(s.bankLoan)})
                  </button>
                )}
              </div>
            )}
          </div>

          <SheetSection title={`Owned (${s.assets.length})`} />
          {s.assets.length === 0 ? (
            <div className="bg-[var(--bb-surface)] px-4 py-4 text-sm text-[var(--bb-soft)]">
              Nothing owned yet.
            </div>
          ) : (
            s.assets.map((a) => (
              <SheetRow
                key={a.id}
                icon={a.icon}
                title={a.name}
                subtitle={`Condition ${a.condition}%${a.rentedOut ? ' · Rented out' : ''}${a.mortgageRemaining ? ` · Mortgage ${formatMoney(a.mortgageRemaining)}` : ''}`}
                rightText={formatMoney(a.currentValue)}
                onClick={() => push({ type: 'assetDetail', assetId: a.id })}
              />
            ))
          )}

          <SheetSection title="Go Shopping" />
          <SheetRow
            icon="🚗"
            title="Vehicles"
            subtitle="Bikes, sedans, convertibles"
            onClick={() => push({ type: 'shop', category: 'vehicle' })}
          />
          <SheetRow
            icon="🏠"
            title="Real Estate"
            subtitle="Buy outright or with a 20% mortgage"
            onClick={() => push({ type: 'shop', category: 'property' })}
          />
          <SheetRow
            icon="💎"
            title="Luxury & Collectibles"
            subtitle="Watches, fine art, yachts"
            onClick={() => push({ type: 'shop', category: 'luxury' })}
          />
          {s.age >= 18 && (
            <>
              <SheetRow
                icon="🏦"
                title="Take a Bank Loan"
                subtitle="Borrow up to $100,000 (7% annual interest)"
                onClick={() =>
                  notify({
                    id: uid('pop'),
                    title: 'Bank Loan',
                    body: 'Choose how much to borrow (7% interest per year).',
                    slider: {
                      label: 'Loan amount',
                      min: 5_000,
                      max: 100_000,
                      step: 5_000,
                      defaultValue: 20_000,
                      formatValue: formatMoney,
                      actionLabel: 'Borrow',
                      onConfirm: (amt) => {
                        mutate((d) => {
                          d.cash += amt;
                          d.bankLoan += amt;
                          addLog(d, `I took out a ${formatMoney(amt)} bank loan.`);
                        });
                        toastInfo('Loan Approved', `${formatMoney(amt)} deposited to my account.`, 'good');
                      },
                    },
                  })
                }
              />
              <SheetSection title="Special Ventures" />
              {!s.spyAgency ? (
                <SheetRow
                  icon="🕵️"
                  title="Open a Spy Agency"
                  subtitle="Unlocks operative missions on NPC profiles"
                  rightText="$5m"
                  onClick={() => {
                    if (s.cash < 5_000_000) return toastInfo('Not enough cash', 'Opening a spy agency costs $5m.', 'bad');
                    mutate((d) => {
                      d.cash -= 5_000_000;
                      d.spyAgency = true;
                      addLog(d, 'I opened a very discreet spy agency.', 'milestone');
                    });
                    toastInfo('Agency Opened', 'Now hire operatives right here to unlock Spy actions.', 'good');
                  }}
                />
              ) : (
                <SheetRow
                  icon="🕵️"
                  title="Hire Spy Operative"
                  subtitle={`${s.spyAgents} of 3 operatives hired`}
                  rightText="$200,000"
                  locked={s.spyAgents >= 3}
                  onClick={() => {
                    if (s.spyAgents >= 3) return toastInfo('Full Roster', 'All 3 operatives are already hired.');
                    if (s.cash < 200_000) return toastInfo('Not enough cash', 'Each operative costs $200,000.', 'bad');
                    mutate((d) => {
                      d.cash -= 200_000;
                      d.spyAgents += 1;
                      addLog(d, `I hired a new spy operative (${d.spyAgents}/3).`);
                    });
                    toastInfo('Hired!', 'Open any adult NPC profile to run a Spy mission.', 'good');
                  }}
                />
              )}
            </>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'shop') {
    const cat: AssetCategory = route.category;
    const items = ASSET_CATALOG.map((item, idx) => ({ item, idx })).filter((x) => x.item.category === cat);
    const label = cat === 'vehicle' ? 'Vehicles' : cat === 'property' ? 'Real Estate' : 'Luxury';
    return {
      title: label,
      body: (
        <div>
          {items.map(({ item, idx }) => (
            <SheetRow
              key={item.name}
              icon={item.icon}
              title={item.name}
              subtitle={`Maint. ${formatMoney(item.maintenance)}/yr${item.annualRent ? ` · Rent ${formatMoney(item.annualRent)}/yr` : ''}`}
              rightText={formatMoney(item.price)}
              onClick={() => {
                if (item.category === 'property') {
                  const down = Math.round(item.price * 0.2);
                  notify({
                    id: uid('pop'),
                    kicker: 'Real Estate',
                    title: item.name,
                    body: `Price: ${formatMoney(item.price)}\n20% down payment: ${formatMoney(down)}\nEst. rent: ${formatMoney(item.annualRent ?? 0)}/yr`,
                    buttons: [
                      {
                        label: `Pay Cash (${formatMoney(item.price)})`,
                        variant: 'primary',
                        onClick: () => {
                          let res = { ok: false, msg: '' };
                          mutate((d) => {
                            res = buyAssetItem(d, idx, false);
                          });
                          toastInfo(res.ok ? 'Purchased!' : 'Cannot Buy', res.msg, res.ok ? 'good' : 'bad');
                        },
                      },
                      {
                        label: `Mortgage (20% down: ${formatMoney(down)})`,
                        variant: 'secondary',
                        onClick: () => {
                          let res = { ok: false, msg: '' };
                          mutate((d) => {
                            res = buyAssetItem(d, idx, true);
                          });
                          toastInfo(res.ok ? 'Purchased!' : 'Cannot Buy', res.msg, res.ok ? 'good' : 'bad');
                        },
                      },
                      { label: 'Cancel', variant: 'danger' },
                    ],
                  });
                } else {
                  let res = { ok: false, msg: '' };
                  mutate((d) => {
                    res = buyAssetItem(d, idx, false);
                  });
                  if (res.ok) {
                    if (/boat|yacht/i.test(item.name)) sfx.boat();
                    else if (item.category === 'vehicle') sfx.car();
                    else sfx.coin();
                  }
                  toastInfo(res.ok ? 'Purchased!' : 'Cannot Buy', res.msg, res.ok ? 'good' : 'bad');
                }
              }}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'assetDetail') {
    const asset = s.assets.find((a) => a.id === route.assetId);
    if (!asset) return { title: 'Asset', body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Asset no longer owned.</div> };
    const maintainCost = Math.max(80, Math.round(asset.basePrice * 0.015));
    const sellValue = Math.max(100, Math.round(asset.currentValue * (0.78 + asset.condition / 500)));
    return {
      title: asset.name,
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="text-4xl">{asset.icon}</span>
              <div>
                <h3 className="font-display text-lg font-bold">{asset.name}</h3>
                <p className="text-xs text-[var(--bb-soft)]">
                  Value {formatMoney(asset.currentValue)} · Owned {asset.age} yr{asset.age === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <StatBar label="Condition" value={asset.condition} />
            {asset.mortgageRemaining != null && asset.mortgageRemaining > 0 && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                Mortgage remaining: {formatMoney(asset.mortgageRemaining)} ({formatMoney(asset.mortgagePayment ?? 0)}/yr)
              </p>
            )}
          </div>
          <SheetRow
            icon="🔧"
            title="Maintain / Repair"
            subtitle={asset.outOfOrder ? `Out of order (${asset.brokenPart ?? 'damaged'}) — restore to 100%` : 'Restore condition to 100%'}
            rightText={formatMoney(maintainCost)}
            onClick={() => {
              if (s.cash < maintainCost) return toastInfo('Not enough cash', `Need ${formatMoney(maintainCost)}.`, 'bad');
              mutate((d) => {
                const a = d.assets.find((x) => x.id === asset.id);
                if (!a) return;
                d.cash -= maintainCost;
                a.condition = 100;
                a.outOfOrder = false;
                a.brokenPart = undefined;
                addLog(d, `I paid ${formatMoney(maintainCost)} to maintain my ${a.name}.`);
              });
              toastInfo('Fresh as New', `${asset.name} restored to 100% condition.`, 'good');
            }}
          />
          {asset.category === 'property' && (
            <SheetRow
              icon="🔑"
              title={asset.rentedOut ? 'Stop Renting Out' : 'Rent Out Property'}
              subtitle={`Earns ${formatMoney(asset.annualRent ?? 0)}/yr rental income`}
              onClick={() =>
                mutate((d) => {
                  const a = d.assets.find((x) => x.id === asset.id);
                  if (!a) return;
                  a.rentedOut = !a.rentedOut;
                  addLog(d, a.rentedOut ? `I started renting out my ${a.name}.` : `I stopped renting out my ${a.name}.`);
                })
              }
            />
          )}
          {asset.mortgageRemaining != null && asset.mortgageRemaining > 0 && (
            <SheetRow
              icon="🏦"
              title="Pay Off Mortgage"
              subtitle="Own it outright"
              rightText={formatMoney(asset.mortgageRemaining)}
              onClick={() => {
                const owe = asset.mortgageRemaining ?? 0;
                if (s.cash < owe) return toastInfo('Not enough cash', `Need ${formatMoney(owe)}.`, 'bad');
                mutate((d) => {
                  const a = d.assets.find((x) => x.id === asset.id);
                  if (!a) return;
                  d.cash -= owe;
                  a.mortgageRemaining = 0;
                  addLog(d, `I paid off the mortgage on my ${a.name}!`, 'milestone');
                });
                sfx.stamp();
                toastInfo('Paid Off!', `I own ${asset.name} free and clear.`, 'good');
              }}
            />
          )}
          <SheetRow
            icon="💵"
            title="Sell Asset"
            subtitle={`Estimated payout ${formatMoney(sellValue)}${asset.mortgageRemaining ? ' minus remaining mortgage' : ''}`}
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: `Sell ${asset.name}?`,
                body: `Sale price: ${formatMoney(sellValue)}${asset.mortgageRemaining ? `\nMortgage payoff: -${formatMoney(asset.mortgageRemaining)}` : ''}`,
                buttons: [
                  { label: 'Keep it', variant: 'secondary' },
                  {
                    label: 'Sell now',
                    variant: 'danger',
                    onClick: () => {
                      sfx.coin();
                      mutate((d) => {
                        const net = sellValue - (asset.mortgageRemaining ?? 0);
                        d.cash += net;
                        d.assets = d.assets.filter((x) => x.id !== asset.id);
                        addLog(d, `I sold my ${asset.name} (net ${formatMoney(net)}).`);
                      });
                      pop();
                    },
                  },
                ],
              })
            }
          />
        </div>
      ),
    };
  }

  // --- RELATIONSHIPS ---
  if (route.type === 'relationships') {
    const byRole = (...roles: NPC['role'][]) => s.people.filter((p) => roles.includes(p.role));
    const livePets = s.pets.filter((p) => p.diedAt == null);
    const latePets = s.pets.filter((p) => p.diedAt != null);
    const canCult = s.age >= 18 && s.fame >= 80;

    const renderNpcRow = (p: NPC) => (
      <SheetRow
        key={p.id}
        icon={npcEmoji(p, s.age)}
        title={`${p.name} (${npcLabel(p)})`}
      subtitle={
          p.role === 'Late' ? (
            `Age ${p.diedAge ?? npcAgeOf(p, s.age)} · ${p.deathCause ?? 'Natural causes'} · ${s.age - (p.diedAt ?? s.age)} yr ago`
          ) : (
            <StatBar
              label="Relationship"
              value={p.rel}
              compact
              toneOverride={getRelationshipBarTone(p.rel)}
            />
          )
        }
        onClick={() => push({ type: 'npc', npcId: p.id })}
      />
    );

    const sortedChildren = [...byRole('Child')].sort((a, b) => {
      if (Boolean(a.isStepChild) !== Boolean(b.isStepChild)) return a.isStepChild ? 1 : -1;
      if (a.isStepChild && b.isStepChild) return (a.becameStepAt ?? 0) - (b.becameStepAt ?? 0);
      return npcAgeOf(b, s.age) - npcAgeOf(a, s.age);
    });

    const sortedExes = [...byRole('Ex')].sort((a, b) => {
      const aDead = a.diedAt != null;
      const bDead = b.diedAt != null;
      if (aDead !== bDead) return aDead ? 1 : -1;
      return 0;
    });

    const groups: Array<[string, NPC[]]> = [
      ['Love', byRole('Partner')],
      ['Flings', byRole('Fling')],
      ['Parents', byRole('Mother', 'Father')],
      ['Siblings', byRole('Sibling')],
      ['Children', sortedChildren],
      ['Grandchildren', byRole('Grandchild')],
      ['Best Friends', byRole('Friend').filter((p) => p.isBestFriend)],
      ['Friends', byRole('Friend').filter((p) => !p.isBestFriend)],
      ['Nieces & Nephews', byRole('Nephew')],
      ['Classmates', byRole('Classmate')],
      ['Supervisors', byRole('Coworker').filter((p) => p.isSupervisor)],
      ['Co-workers', byRole('Coworker').filter((p) => !p.isSupervisor)],
      ['School Faculty', byRole('Faculty')],
      ['Exes', sortedExes],
      ['Enemies', byRole('Enemy')],
      ['Late Relatives', byRole('Late')],
    ];

    return {
      title: 'Relationships',
      body: (
        <div>
          <SheetSection title="Special" />
          <SheetRow
            icon="🕯️"
            title="Commune"
            subtitle={
              s.cult
                ? `${s.people.filter((p) => p.cult).length} followers from my circle`
                : canCult
                  ? 'Start a cult following'
                  : 'Unlocks at age 18 with 80%+ fame'
            }
            locked={!s.cult && !canCult}
            onClick={() => {
              if (s.cult) {
                const followers = s.people.filter((p) => p.cult).map((p) => p.name);
                toastInfo(
                  'My Commune',
                  followers.length
                    ? `Members: ${followers.join(', ')}`
                    : 'Nobody I know has joined yet. Recruit adults from their profile.',
                );
                return;
              }
              if (!canCult) return toastInfo('Locked', 'Reach age 18 and 80% fame to start a commune.');
              mutate((d) => {
                d.cult = true;
                addLog(d, '🕯️ My most devoted fans started a commune wearing matching hats.', 'milestone');
              });
              toastInfo('Commune Started', 'Recruit is now unlocked on adult NPC profiles.', 'good');
            }}
          />

          {groups.map(([heading, list]) =>
            list.length > 0 ? (
              <div key={heading}>
                <SheetSection title={heading} />
                {list.map(renderNpcRow)}
              </div>
            ) : null,
          )}

          {livePets.length > 0 && (
            <>
              <SheetSection title="Pets" />
              {livePets.map((pet) => {
                const icon = pet.kind === 'Exotic' ? '🦝' : PET_CATALOG.find((x) => x.kind === pet.kind)?.icon ?? '🐾';
                const rel = pet.rel ?? 75;
                const ownerTag = pet.ownership === 'Family' ? 'Family' : 'Personal';
                return (
                  <SheetRow
                    key={pet.id}
                    icon={icon}
                    title={`${pet.name} (${pet.kind} · ${ownerTag})`}
                    subtitle={
                      <StatBar
                        label="Relationship"
                        value={rel}
                        compact
                        toneOverride={getRelationshipBarTone(rel)}
                      />
                    }
                    onClick={() => push({ type: 'petDetail', petId: pet.id })}
                  />
                );
              })}
            </>
          )}

          {latePets.length > 0 && (
            <>
              <SheetSection title="Late Pets" />
              {latePets.map((pet) => (
                <SheetRow
                  key={pet.id}
                  icon="☠️"
                  title={`${pet.name} (Your ${pet.kind})`}
                  subtitle={`Age ${pet.age} · ${pet.deathCause ?? 'Old age'} · ${s.age - (pet.diedAt ?? s.age)} yr ago`}
                  onClick={() =>
                    toastInfo(
                      `${pet.name} (Your ${pet.kind})`,
                      `Age at death: ${pet.age}. Cause of death: ${pet.deathCause ?? 'Old age'}.`,
                    )
                  }
                />
              ))}
            </>
          )}

          <SheetSection title="Actions" />
          <SheetRow
            icon="🕰️"
            title="Spend Time With All"
            subtitle="Boost everyone’s relationship slightly"
            onClick={() =>
              guardOnce('spendAll', (d) => {
                d.people.forEach((p) => {
                  if (p.role !== 'Ex' && p.role !== 'Late') {
                    p.rel = clamp(p.rel + 4);
                    p.interactedThisYear = true;
                  }
                });
                addLog(d, 'I spent quality time catching up with everyone.');
                toastInfo('Quality Time', 'Everyone appreciated hearing from me.', 'good');
              })
            }
          />
          <SheetRow
            icon="🤝"
            title="Make a Friend"
            subtitle="Meet someone new"
            onClick={() =>
              guardOnce('makeFriend', (d) => {
                const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
                const f = createNpc({
                  name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
                  role: 'Friend',
                  gender: g,
                  rel: rand(48, 70),
                  ageOffset: rand(-3, 3),
                });
                d.people.push(f);
                addLog(d, `I made a new friend: ${f.name}.`);
                toastInfo('New Friend', `I met ${f.name}!`, 'good');
              })
            }
          />
          <SheetRow
            icon="🐾"
            title="Adopt a Pet"
            subtitle="Open the pet shelter & shop"
            onClick={() => push({ type: 'petShop' })}
          />
        </div>
      ),
    };
  }

  // --- NPC PROFILE & ACTIONS (PROPERLY SEPARATED FOR EXES, PARTNER, FRIENDS, FAMILY, PEERS!) ---
  if (route.type === 'npc') {
    const p = s.people.find((x) => x.id === route.npcId);
    if (!p) return { title: 'Person', body: <div className="p-6 text-center text-sm">Not found.</div> };
    const age = npcAgeOf(p, s.age);
    const pr = pronounOf(p.gender);
    const relName = npcLabel(p);
    const isAdult = s.age >= 18 && age >= 18;
    const isLate = p.role === 'Late';
    const isEx = p.role === 'Ex';
    const isPartner = p.role === 'Partner';
    const isFriend = p.role === 'Friend';
    const isFamily = ['Mother', 'Father', 'Sibling', 'Child', 'Nephew'].includes(p.role);
    const isPeer = ['Classmate', 'Coworker', 'Faculty'].includes(p.role);

    const doNpc = (key: string, delta: number, title: string, msg: string, cost = 0, extra?: (d: CharacterState, npc: NPC) => void) => {
      if (cost > s.cash) return toastInfo('Insufficient Funds', `Need ${formatMoney(cost)}.`, 'bad');
      let appliedDelta = delta;
      mutate((d) => {
        const npc = d.people.find((x) => x.id === p.id);
        if (!npc) return;
        d.cash -= cost;
        const count = (npc.actionCounts[key] = (npc.actionCounts[key] ?? 0) + 1);
        if (delta > 0 && count === 2) appliedDelta = Math.max(1, Math.round(delta * 0.35));
        else if (delta > 0 && count > 2) appliedDelta = 0;
        npc.rel = clamp(npc.rel + appliedDelta);
        npc.interactedThisYear = true;
        extra?.(d, npc);
        addLog(d, msg);
      });
      toastInfo(title, msg, appliedDelta < 0 ? 'bad' : 'good');
    };

    const showProfileModal = () => {
      notify(buildFullNpcProfilePopup(s, p));
    };

    if (isLate) {
      return {
        title: p.name,
        body: (
          <div>
            <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-6 text-center">
              <div className="text-5xl">🕯️</div>
              <h3 className="font-display mt-2 text-xl font-bold">{p.name}</h3>
              <p className="text-sm text-[var(--bb-soft)]">
                My {relName.toLowerCase()} · Lived to age {p.diedAge ?? age}
              </p>
            </div>
            <SheetRow
              icon="💐"
              title="Mourn"
              subtitle={p.mourned ? 'Already paid my respects' : 'Find a little peace (+8 Happiness)'}
              locked={p.mourned}
              onClick={() => {
                if (p.mourned) return;
                mutate((d) => {
                  const npc = d.people.find((x) => x.id === p.id);
                  if (!npc) return;
                  npc.mourned = true;
                  d.happiness = clamp(d.happiness + 8);
                  addLog(d, `I mourned ${npc.name} and found some peace.`);
                });
                toastInfo('Remembered Fondly', `I honoured ${p.name}’s memory. (+8 Happiness)`, 'good');
              }}
            />
          </div>
        ),
      };
    }

    // Dedicated Ex screen — handles deceased, restraining order, and Step 4 Ex actions
    if (isEx) {
      if (p.diedAt != null) {
        return {
          title: 'Late Ex',
          body: (
            <div>
              <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-6 text-center">
                <div className="text-5xl">🕯️</div>
                <h3 className="font-display mt-2 text-xl font-bold">{p.name}</h3>
                <p className="text-sm text-[var(--bb-soft)]">
                  {p.isFlingEx ? 'Former fling' : 'Former partner'} · Died at age {p.diedAge ?? age}
                  {p.deathCause ? ` (${p.deathCause})` : ''}
                </p>
              </div>
              <SheetRow
                icon="🚮"
                title="Remove from Contacts"
                subtitle="Clear from your Exes list"
                danger
                onClick={() => {
                  mutate((d) => {
                    d.people = d.people.filter((x) => x.id !== p.id);
                    addLog(d, `I removed ${p.name} from my contacts.`);
                  });
                  pop();
                }}
              />
            </div>
          ),
        };
      }

      const roLocked = Boolean(p.restrainingOrder);
      const easeBonus = p.isFlingEx ? 0.16 : 0;

      return {
        title: p.isFlingEx ? 'Ex-Fling' : 'Ex',
        body: (
          <div>
            <NpcProfileHeaderCard
              s={s}
              npc={p}
              onOpenFullProfile={showProfileModal}
            />
            {roLocked && (
              <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                ⚖️ Restraining Order active — all contact is legally locked.
              </div>
            )}
            <SheetSection title="Actions" />
            <SheetRow
              icon="💬"
              title="Call / Text"
              subtitle={roLocked ? 'Blocked by restraining order' : 'Chat or compliment them'}
              locked={roLocked}
              onClick={() => {
                if (roLocked) return;
                const ok = Math.random() < 0.52 + easeBonus;
                const pops = !ok ? evaluateExRestrainingOrder(s, p, false, mutate) : [];
                mutate(
                  (d) => {
                    const npc = d.people.find((x) => x.id === p.id);
                    if (!npc) return;
                    npc.rel = clamp(npc.rel + (ok ? rand(8, 14) : -rand(6, 12)));
                    npc.interactedThisYear = true;
                    addLog(d, ok ? `I had a pleasant chat with my ex, ${p.name}.` : `${p.name} sounded annoyed when I called.`);
                  },
                  pops.length > 0 ? pops : undefined,
                );
                toastInfo(ok ? 'Nice Chat' : 'Cold Shoulder', ok ? `${p.name} appreciated hearing from you.` : `${p.name} brushed you off.`, ok ? 'good' : 'bad');
              }}
            />
            <SheetRow
              icon="🎁"
              title="Gift"
              subtitle={roLocked ? 'Blocked by restraining order' : 'Send a gift'}
              locked={roLocked}
              onClick={() => {
                if (roLocked) return;
                const pool = GIFTS.filter((g) => !g.kidOnly);
                notify({
                  id: uid('pop'),
                  title: `Gift for ${p.name}`,
                  body: `Bank balance: ${formatMoney(s.cash)}`,
                  select: {
                    label: 'Pick a gift',
                    options: pool.map((g) => ({ label: `${g.name} (${formatMoney(g.price)})`, value: g.name })),
                    defaultValue: pool[0].name,
                    actionLabel: 'Give Gift',
                    onConfirm: (name) => {
                      const g = pool.find((x) => x.name === name);
                      if (!g) return;
                      if (g.price > s.cash) return toastInfo('Insufficient Funds', `Need ${formatMoney(g.price)}.`, 'bad');
                      const partnerExists = s.people.some((x) => x.role === 'Partner');
                      const argPop = partnerExists ? triggerLoverArgument(s, 'ex_contact', mutate) : null;
                      mutate(
                        (d) => {
                          const npc = d.people.find((x) => x.id === p.id);
                          if (!npc) return;
                          d.cash -= g.price;
                          npc.rel = clamp(npc.rel + (g.tier === 'luxury' ? rand(18, 28) : rand(8, 16)));
                          npc.interactedThisYear = true;
                          addLog(d, `I sent my ex, ${p.name}, a ${g.name.toLowerCase()}.`);
                        },
                        argPop ? [argPop] : undefined,
                      );
                    },
                  },
                });
              }}
            />
            <SheetRow
              icon="🔥"
              title="Explicit Text / Booty Call"
              subtitle={roLocked ? 'Blocked by restraining order' : s.age < 16 ? 'Unlocks at age 16' : 'Risky late-night message'}
              locked={roLocked || s.age < 16}
              onClick={() => {
                if (roLocked || s.age < 16) return;
                const partnerExists = s.people.some((x) => x.role === 'Partner');
                const ok = Math.random() < (p.rel * 0.65 + s.looks * 0.25) / 100 + easeBonus;
                const pops: PopupRequest[] = [];
                if (!ok) pops.push(...evaluateExRestrainingOrder(s, p, false, mutate));
                if (partnerExists) {
                  const arg = triggerLoverArgument(s, 'ex_contact', mutate);
                  if (arg) pops.push(arg);
                }
                mutate(
                  (d) => {
                    const npc = d.people.find((x) => x.id === p.id);
                    if (!npc) return;
                    npc.rel = clamp(npc.rel + (ok ? 16 : -22));
                    npc.interactedThisYear = true;
                    if (ok) d.happiness = clamp(d.happiness + 12);
                    addLog(
                      d,
                      ok
                        ? `I sent an explicit text to my ex, ${p.name}, and they responded eagerly.`
                        : `My explicit text to ${p.name} backfired badly!`,
                      ok ? 'love' : 'bad',
                    );
                  },
                  pops.length > 0 ? pops : undefined,
                );
              }}
            />
            <SheetRow
              icon="🔭"
              title="Stalk"
              subtitle={roLocked ? 'Blocked by restraining order' : s.age < 16 ? 'Unlocks at age 16' : 'Warning: restraining order / danger risk'}
              locked={roLocked || s.age < 16}
              danger
              onClick={() => {
                if (roLocked || s.age < 16) return;
                notify({
                  id: uid('stalk_warn'),
                  kicker: 'Warning',
                  title: `Stalk ${p.name}?`,
                  tone: 'bad',
                  body: 'Stalking an ex carries a severe risk of a Restraining Order, partner outrage, or violent retaliation.',
                  buttons: [
                    { label: 'Back Out', variant: 'secondary' },
                    {
                      label: 'Stalk Anyway',
                      variant: 'danger',
                      onClick: () => {
                        const pops = evaluateExRestrainingOrder(s, p, true, mutate);
                        mutate(
                          (d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (npc) npc.rel = clamp(npc.rel - 18);
                            d.karma = clamp(d.karma - 12);
                            addLog(d, `I stalked my ex, ${p.name}.`, 'bad');
                          },
                          pops.length > 0 ? pops : undefined,
                        );
                      },
                    },
                  ],
                });
              }}
            />
            <SheetRow
              icon="❤️"
              title="Try to Reconcile"
              subtitle={roLocked ? 'Blocked by restraining order' : s.people.some((x) => x.role === 'Partner') ? 'Already seeing someone' : 'Ask for another chance'}
              locked={roLocked || s.people.some((x) => x.role === 'Partner')}
              onClick={() => {
                if (roLocked || s.people.some((x) => x.role === 'Partner')) return;
                if (p.rel >= 45 && Math.random() < (p.rel + s.looks) / 210 + easeBonus) {
                  mutate((d) => {
                    const npc = d.people.find((x) => x.id === p.id);
                    if (!npc) return;
                    npc.role = 'Partner';
                    npc.rel = clamp(npc.rel + 20);
                    npc.sinceAge = d.age;
                    d.happiness = clamp(d.happiness + 12);
                    addLog(d, `❤️ ${npc.name} and I got back together!`, 'love');
                  });
                  toastInfo('Back Together!', `${p.name} agreed to give us another shot.`, 'good');
                } else {
                  doNpc('exRec', -10, 'Turned Down', `${p.name} said we are better off as exes.`);
                }
              }}
            />
            <SheetRow
              icon="🚮"
              title="Remove from Contacts"
              subtitle="Cut ties completely"
              danger
              onClick={() =>
                notify({
                  id: uid('pop'),
                  title: `Remove ${p.name}?`,
                  body: 'Delete them from my relationships list.',
                  buttons: [
                    { label: 'Keep', variant: 'secondary' },
                    {
                      label: 'Remove',
                      variant: 'danger',
                      onClick: () => {
                        mutate((d) => {
                          d.people = d.people.filter((x) => x.id !== p.id);
                          addLog(d, `I cut ties completely with ${p.name}.`);
                        });
                        pop();
                      },
                    },
                  ],
                })
              }
            />
          </div>
        ),
      };
    }

    const openProposal = (preselectRingId?: string) => {
      const ringOptions = [
        { label: 'No ring', value: 'none' },
        ...s.rings.map((r) => ({ label: r.name, value: r.id })),
      ];
      const defaultRing =
        preselectRingId && s.rings.some((r) => r.id === preselectRingId)
          ? preselectRingId
          : s.rings.length > 0
            ? s.rings[s.rings.length - 1].id
            : 'none';

      notify({
        id: uid('pop'),
        kicker: 'Proposal',
        title: `Propose to ${p.name}`,
        body: 'Pick a ring and setting. Buying a better ring raises the odds.',
        select: {
          label: 'Ring',
          options: ringOptions,
          defaultValue: defaultRing,
          extraSelect: {
            label: 'Setting',
            options: PROPOSAL_SETTINGS.map((st) => ({ label: st.name, value: st.name })),
            defaultValue: PROPOSAL_SETTINGS[0].name,
          },
          actionLabel: 'Propose',
          onConfirm: (ringId, settingName) => {
            const ring = s.rings.find((r) => r.id === ringId);
            if (ring?.isFakeRing) {
              const arg = triggerLoverArgument(s, 'fake_ring', mutate);
              mutate(
                (d) => {
                  const npc = d.people.find((x) => x.id === p.id);
                  if (npc) npc.rel = clamp(npc.rel - 28);
                  d.rings = d.rings.filter((r) => r.id !== ring.id);
                  addLog(d, `💍 ${p.name} noticed the ring I proposed with was a cheap fake and rejected me!`, 'bad');
                },
                arg ? [arg] : undefined,
              );
              return;
            }
            const setting = PROPOSAL_SETTINGS.find((st) => st.name === settingName) ?? PROPOSAL_SETTINGS[0];
            const odds = p.rel * 0.006 + (ring?.quality ?? 0) * 0.0035 - 0.12 + setting.bonus;
            if (p.rel >= 60 && Math.random() < odds) {
              mutate((d) => {
                const npc = d.people.find((x) => x.id === p.id);
                if (!npc) return;
                npc.engaged = true;
                npc.rel = clamp(npc.rel + 22);
                if (ring) d.rings = d.rings.filter((r) => r.id !== ring.id);
                d.happiness = clamp(d.happiness + 18);
                addLog(d, `💍 I proposed to ${p.name} at the ${setting.name.toLowerCase()} and ${pr.sub} said yes!`, 'love');
              }, undefined, true);
              toastInfo(`${pr.Sub} Said Yes!`, `We are engaged!`, 'award');
            } else {
              doNpc('propose', -20, 'Turned Down', `I proposed at the ${setting.name.toLowerCase()}, and ${p.name} said not yet.`);
            }
          },
        },
      });
    };

    const openRingShop = () => {
      notify({
        id: uid('pop'),
        kicker: 'Ring Shopping',
        title: 'Choose a Ring',
        body: `Bank balance: ${formatMoney(s.cash)}`,
        select: {
          label: 'Ring',
          options: RINGS.map((r) => ({ label: `${r.name} (${formatMoney(r.price)})`, value: r.name })),
          defaultValue: RINGS[1].name,
          actionLabel: 'Buy & Propose',
          onConfirm: (ringName) => {
            const chosen = RINGS.find((r) => r.name === ringName);
            if (!chosen) return;
            if (s.cash < chosen.price) return toastInfo('Not enough cash', `Need ${formatMoney(chosen.price)}.`, 'bad');
            const ringId = uid('ring');
            mutate((d) => {
              d.cash -= chosen.price;
              d.rings.push({ id: ringId, ...chosen });
              addLog(d, `I bought a ${chosen.name} for ${formatMoney(chosen.price)}.`);
            });
            // Pre-select the newly bought ring!
            setTimeout(() => openProposal(ringId), 60);
          },
        },
      });
    };

    return {
      title: relName,
      body: (
        <div>
          <NpcProfileHeaderCard
            s={s}
            npc={p}
            onOpenFullProfile={showProfileModal}
            onEditNpc={() =>
              notify({
                id: uid('pop'),
                kicker: 'God Mode',
                title: p.name,
                body: '',
                godModeTarget: { kind: 'npc', npcId: p.id },
              })
            }
          />

          <SheetRow
            icon="✏️"
            title="Edit (God Mode)"
            subtitle={`Adjust ${p.name}’s relationship, stats, or name`}
            onClick={() => {
              if (!s.godMode) {
                notify({
                  id: uid('pop'),
                  title: 'Turn on God Mode?',
                  body: 'God Mode lets me edit anyone’s stats anytime for free.',
                  buttons: [
                    {
                      label: 'Turn it on',
                      variant: 'primary',
                      onClick: () => {
                        mutate((d) => {
                          d.godMode = true;
                        });
                        notify({
                          id: uid('pop'),
                          kicker: 'God Mode',
                          title: p.name,
                          body: '',
                          godModeTarget: { kind: 'npc', npcId: p.id },
                        });
                      },
                    },
                    { label: 'Cancel', variant: 'secondary' },
                  ],
                });
                return;
              }
              notify({
                id: uid('pop'),
                kicker: 'God Mode',
                title: p.name,
                body: '',
                godModeTarget: { kind: 'npc', npcId: p.id },
              });
            }}
          />

          <SheetSection title="Activities" />
          {!p.abandoned && (
            <>
              <SheetRow
                icon="🕰️"
                title="Spend Time"
                subtitle={`Hang out with ${pr.obj}`}
                onClick={() =>
                  doNpc(
                    'time',
                    rand(8, 14),
                    'Quality Time',
                    pick([
                      `I went for a long walk with ${p.name}.`,
                      `I binged a show with ${p.name}.`,
                      `I grabbed coffee and pastries with ${p.name}.`,
                    ]),
                    0,
                    (d) => {
                      d.happiness = clamp(d.happiness + 5);
                    },
                  )
                }
              />
              <SheetRow
                icon="💬"
                title="Conversation"
                subtitle={`Talk with ${pr.obj}`}
                onClick={() =>
                  doNpc(
                    'chat',
                    rand(6, 12),
                    'Conversation',
                    pick([
                      `${p.name} and I talked about childhood memories.`,
                      `${p.name} and I debated movies for an hour.`,
                      `${p.name} and I swapped local gossip.`,
                    ]),
                  )
                }
              />
              <SheetRow
                icon="😘"
                title="Compliment"
                subtitle={
                  s.jailYears > 0
                    ? 'Unavailable while incarcerated'
                    : s.age < 3
                      ? 'Unlocks at age 3'
                      : `Say something kind to ${pr.obj}`
                }
                locked={s.age < 3 || s.jailYears > 0}
                onClick={() => {
                  if (s.age < 3 || s.jailYears > 0) return;
                  notify(runComplimentInteraction(s, p, mutate));
                }}
              />
            </>
          )}
          <SheetRow
            icon="🎁"
            title="Gift"
            subtitle="Choose a present"
            onClick={() => {
              const pool = GIFTS.filter((g) => (age < 13 ? g.kidOnly : !g.kidOnly));
              notify({
                id: uid('pop'),
                title: `Gift for ${p.name}`,
                body: `Bank balance: ${formatMoney(s.cash)}`,
                select: {
                  label: 'Pick a gift',
                  options: pool.map((g) => ({ label: `${g.name} (${formatMoney(g.price)})`, value: g.name })),
                  defaultValue: pool[0].name,
                  actionLabel: 'Give Gift',
                  onConfirm: (name) => {
                    const g = pool.find((x) => x.name === name);
                    if (!g) return;
                    if (g.tier === 'risky' && p.stats.Willpower > 55) {
                      doNpc('gift', -rand(6, 12), 'Awkward', `I gave ${p.name} a ${g.name.toLowerCase()}. ${pr.Sub} looked offended.`, g.price);
                    } else {
                      doNpc('gift', g.tier === 'luxury' ? rand(22, 36) : rand(10, 18), 'Gift Accepted', `${p.name} loved the ${g.name.toLowerCase()}!`, g.price);
                    }
                  },
                },
              });
            }}
          />
          {!isFriend && (
            <SheetRow
              icon="🎭"
              title="Movie Theater"
              subtitle={isAdult ? '$30' : 'Free'}
              onClick={() =>
                doNpc('movie', rand(8, 14), 'Movie Night', `I took ${p.name} to see a film at the cinema.`, isAdult ? 30 : 0, (d) => {
                  d.happiness = clamp(d.happiness + 6);
                })
              }
            />
          )}
          {(isFamily || isPartner) && (
            <>
              <SheetRow
                icon="💰"
                title="Ask for Money"
                subtitle={s.age < 6 ? 'From age 6' : `Ask ${pr.obj} for help`}
                locked={s.age < 6}
                onClick={() => {
                  if (s.age < 6) return;
                  if (p.money >= 50 && Math.random() < (p.stats.Generosity * 0.5 + p.rel * 0.4) / 100) {
                    const amt = rand(20, Math.max(25, Math.min(Math.round(p.money * 0.15), isAdult ? 2_500 : 120)));
                    doNpc('ask', p.stats.Generosity > 65 ? 0 : -rand(2, 5), 'Here You Go', `${p.name} gave me ${formatMoney(amt)}.`, 0, (d, npc) => {
                      d.moneyRequestsCount = (d.moneyRequestsCount ?? 0) + 1;
                      d.cash += amt;
                      npc.money = Math.max(0, npc.money - amt);
                    });
                  } else {
                    doNpc('ask', -rand(3, 7), 'Refused', `${p.name} told me money does not grow on trees.`, 0, (d) => {
                      d.moneyRequestsCount = (d.moneyRequestsCount ?? 0) + 1;
                    });
                  }
                }}
              />
              <SheetRow
                icon="💸"
                title="Give Money"
                subtitle="Send cash"
                onClick={() => {
                  const max = Math.min(100_000, Math.floor(s.cash));
                  if (max < 10) return toastInfo('Insufficient Funds', 'Need at least $10.', 'bad');
                  notify({
                    id: uid('pop'),
                    title: `Give Money to ${p.name}`,
                    body: `Bank balance: ${formatMoney(s.cash)}`,
                    slider: {
                      label: 'Amount',
                      min: 10,
                      max,
                      step: max > 1_000 ? 100 : 10,
                      defaultValue: Math.min(100, max),
                      formatValue: formatMoney,
                      actionLabel: 'Give',
                      onConfirm: (amt) => {
                        doNpc('give', Math.min(28, Math.max(4, Math.round(Math.log10(amt) * 6))), 'Generous', `I gave ${p.name} ${formatMoney(amt)}.`, amt, (_d, npc) => {
                          npc.money += amt;
                        });
                      },
                    },
                  });
                }}
              />
            </>
          )}
          <SheetRow
            icon="😎"
            title="Deal"
            subtitle={isAdult ? 'Try selling something' : 'Adults only'}
            locked={!isAdult}
            onClick={() => {
              if (!isAdult) return;
              notify({
                id: uid('pop'),
                title: `Sell to ${p.name}`,
                body: 'Pick something to pitch.',
                select: {
                  label: 'Item',
                  options: DEAL_JUNK.map((j) => ({ label: `${j.name} (${formatMoney(j.value)})`, value: j.name })),
                  defaultValue: DEAL_JUNK[0].name,
                  actionLabel: 'Make Offer',
                  onConfirm: (name) => {
                    const item = DEAL_JUNK.find((j) => j.name === name)!;
                    if (Math.random() < (p.stats.Craziness * 0.5 + p.rel * 0.35 - p.stats.Willpower * 0.2) / 100) {
                      doNpc('deal', -2, 'Deal Closed!', `${p.name} bought my ${item.name.toLowerCase()} for ${formatMoney(item.value)}.`, 0, (d) => {
                        d.cash += item.value;
                      });
                    } else {
                      doNpc('deal', -rand(4, 9), 'No Sale', `${p.name} declined to buy my ${item.name.toLowerCase()}.`);
                    }
                  },
                },
              });
            }}
          />
          <SheetRow
            icon="🤬"
            title="Insult"
            subtitle="Pick a fight"
            onClick={() => doNpc('insult', -rand(16, 26), 'Ouch', `I insulted ${p.name} and ${pr.sub} stormed off.`)}
          />

          {/* Partner-specific actions */}
          {isPartner && (
            <>
              <SheetSection title="Relationship" />
              <SheetRow
                icon="🕯️"
                title="Romantic Date"
                subtitle="$90"
                onClick={() =>
                  doNpc('date', rand(10, 18), 'Date Night', `I took ${p.name} out for a romantic evening.`, 90, (d) => {
                    d.happiness = clamp(d.happiness + 10);
                  })
                }
              />
              <SheetRow
                icon="❤️"
                title="Make Love"
                subtitle={s.age >= 16 && age >= 16 ? 'Intimate night together' : 'Both partners must be 16+'}
                locked={s.age < 16 || age < 16}
                onClick={() => {
                  if (s.age < 16 || age < 16) return;
                  if (!p.married && !p.intimacyUnlocked) {
                    notify(buildPremaritalRelationsPopup(p, mutate));
                    return;
                  }
                  const conceived = !s.infertile && !p.birthControl && !p.expecting && Math.random() < 0.35;
                  if (conceived) {
                    notify(
                      buildPregnancyPopup(
                        s,
                        {
                          id: p.id,
                          name: p.name,
                          role: npcLabel(p),
                          gender: p.gender,
                          married: p.married,
                          rel: p.rel,
                          craziness: p.stats.Craziness,
                          willpower: p.stats.Willpower,
                        },
                        mutate,
                      ),
                    );
                    return;
                  }
                  doNpc(
                    'love',
                    rand(8, 15),
                    'Intimate Night',
                    `${p.name} and I spent a wonderful night together.`,
                    0,
                    (d) => {
                      d.happiness = clamp(d.happiness + 12);
                    },
                  );
                }}
              />
              <SheetRow
                icon="💊"
                title="Birth Control"
                subtitle={
                  p.gender !== 'F'
                    ? 'Female partners only'
                    : age < 14 || s.age < 14
                      ? 'Available from age 14'
                      : p.birthControl
                        ? 'Currently ON · tap to toggle'
                        : 'Currently OFF · tap to toggle'
                }
                locked={p.gender !== 'F' || age < 14 || s.age < 14}
                onClick={() => {
                  if (p.gender !== 'F' || age < 14 || s.age < 14) return;
                  const argChance = !p.birthControl && p.stats.Craziness >= 60 ? 0.3 : 0.12;
                  const sparkArg = Math.random() < argChance;
                  mutate(
                    (d) => {
                      const npc = d.people.find((x) => x.id === p.id);
                      if (!npc) return;
                      npc.birthControl = !npc.birthControl;
                      addLog(d, npc.birthControl ? `${npc.name} and I decided to use birth control.` : `${npc.name} and I stopped using birth control.`);
                    },
                    sparkArg ? [triggerLoverArgument(s, 'birth_control', mutate)].filter((x): x is NonNullable<typeof x> => Boolean(x)) : undefined,
                  );
                }}
              />
              <SheetRow
                icon="🛋️"
                title="Counseling"
                subtitle="$150"
                onClick={() => {
                  const ok = Math.random() < 0.72;
                  doNpc('counsel', ok ? rand(16, 26) : -rand(5, 10), ok ? 'Breakthrough' : 'Tense Session', ok ? `${p.name} and I worked through our issues.` : `${p.name} and I argued through the whole session.`, 150);
                }}
              />
              {!p.married && !p.engaged && (
                <>
                  <SheetRow icon="💍" title="Buy a Ring & Propose" subtitle="Picks your new ring automatically" onClick={openRingShop} />
                  <SheetRow icon="💘" title="Propose" subtitle={s.rings.length ? `${s.rings.length} ring(s) owned` : 'Propose without a ring'} onClick={() => openProposal()} />
                </>
              )}
              {p.engaged && !p.married && (
                <>
                  <SheetRow
                    icon="💒"
                    title="Plan Wedding"
                    subtitle={
                      s.age < 18
                        ? 'Must be 18+ to marry'
                        : !isSameSexMarriageLegal(s.country, s.gender, p.gender)
                          ? `Not legal in ${s.country}`
                          : 'Venue, honeymoon & optional prenup'
                    }
                    locked={s.age < 18 || !isSameSexMarriageLegal(s.country, s.gender, p.gender)}
                    onClick={() => {
                      if (s.age < 18) return toastInfo('Too Young', 'You are not old enough to get married.');
                      if (!isSameSexMarriageLegal(s.country, s.gender, p.gender)) {
                        return toastInfo('Not Legal', `Same-sex marriage is not legally recognized in ${s.country}.`);
                      }
                      notify({
                        id: uid('pop'),
                        title: `Marry ${p.name}`,
                        body: 'A magazine offered $2m for exclusive photos, or pick a private ceremony:',
                        buttons: [
                          {
                            label: 'Sell photos (+$2m & +8 Fame)',
                            variant: 'primary',
                            onClick: () => {
                              mutate((d) => {
                                const npc = d.people.find((x) => x.id === p.id);
                                if (!npc) return;
                                npc.engaged = false;
                                npc.married = true;
                                npc.publicCouple = true;
                                onMarriagePromoteStepChildren(d, npc);
                                d.cash += 2_000_000;
                                d.fame = clamp(d.fame + 8);
                                d.happiness = clamp(d.happiness + 20);
                                addLog(d, `💒 I married ${npc.name} in a glamorous magazine wedding! (+$2m)`, 'love');
                              }, undefined, true);
                              toastInfo('Just Married!', 'Our photos were on every newsstand.', 'award');
                            },
                          },
                          {
                            label: 'Private ceremony ($20,000)',
                            variant: 'secondary',
                            onClick: () => {
                              if (s.cash < 20_000) return toastInfo('Not enough cash', 'Need $20,000.', 'bad');
                              mutate((d) => {
                                const npc = d.people.find((x) => x.id === p.id);
                                if (!npc) return;
                                npc.engaged = false;
                                npc.married = true;
                                onMarriagePromoteStepChildren(d, npc);
                                d.cash -= 20_000;
                                d.happiness = clamp(d.happiness + 22);
                                addLog(d, `💒 I married ${npc.name} in a small private ceremony.`, 'love');
                              }, undefined, true);
                              toastInfo('Just Married!', 'Intimate, warm, and unforgettable.', 'award');
                            },
                          },
                          {
                            label: 'Private w/ Prenup ($20,000)',
                            variant: 'secondary',
                            onClick: () => {
                              if (s.cash < 20_000) return toastInfo('Not enough cash', 'Need $20,000.', 'bad');
                              const agreed = Math.random() < (p.rel >= 65 ? 0.72 : 0.45);
                              if (agreed) {
                                mutate((d) => {
                                  const npc = d.people.find((x) => x.id === p.id);
                                  if (!npc) return;
                                  npc.engaged = false;
                                  npc.married = true;
                                  npc.hasPrenup = true;
                                  onMarriagePromoteStepChildren(d, npc);
                                  d.cash -= 20_000;
                                  d.happiness = clamp(d.happiness + 20);
                                  addLog(d, `💒 I married ${npc.name} with a signed prenuptial agreement.`, 'love');
                                }, undefined, true);
                              } else {
                                const arg = triggerLoverArgument(s, 'prenup_refusal', mutate);
                                mutate((d) => {
                                  const npc = d.people.find((x) => x.id === p.id);
                                  if (npc) npc.rel = clamp(npc.rel - 12);
                                }, arg ? [arg] : undefined);
                              }
                            },
                          },
                        ],
                      });
                    }}
                  />
                  <SheetRow
                    icon="🏃"
                    title="Elope"
                    subtitle="Secret low-cost marriage"
                    onClick={() => {
                      if (s.age < 18) return toastInfo('Too Young', 'You are not old enough to get married.');
                      if (!isSameSexMarriageLegal(s.country, s.gender, p.gender)) {
                        return toastInfo('Not Legal', `Same-sex marriage is not legally recognized in ${s.country}.`);
                      }
                      const ok = Math.random() < 0.35;
                      if (ok) {
                        mutate((d) => {
                          const npc = d.people.find((x) => x.id === p.id);
                          if (!npc) return;
                          npc.engaged = false;
                          npc.married = true;
                          onMarriagePromoteStepChildren(d, npc);
                          d.happiness = clamp(d.happiness + 18);
                          addLog(d, `💒 ${npc.name} and I eloped in secret!`, 'love');
                        }, undefined, true);
                      } else {
                        doNpc('elope', -12, 'Turned Down', `${p.name} refused to elope without a proper wedding.`);
                      }
                    }}
                  />
                  <SheetRow
                    icon="🚫"
                    title="Cancel Engagement"
                    subtitle="Call off the wedding"
                    danger
                    onClick={() =>
                      mutate((d) => {
                        const npc = d.people.find((x) => x.id === p.id);
                        if (!npc) return;
                        npc.engaged = false;
                        npc.rel = clamp(npc.rel - 22);
                        addLog(d, `I called off my engagement with ${npc.name}.`, 'bad');
                      })
                    }
                  />
                </>
              )}
              {p.married && (
                <SheetRow
                  icon="💐"
                  title="Renew Vows"
                  subtitle="$5,000 · Boost your marriage"
                  onClick={() => {
                    if (s.cash < 5_000) return toastInfo('Insufficient Funds', 'Need $5,000.', 'bad');
                    const yes = Math.random() < (p.rel >= 50 ? 0.85 : 0.45);
                    doNpc('renewVows', yes ? rand(14, 22) : -12, yes ? 'Vows Renewed!' : 'Refused', yes ? `${p.name} and I renewed our wedding vows!` : `${p.name} declined to renew our vows.`, 5_000);
                  }}
                />
              )}
              {!p.publicCouple && (
                <SheetRow
                  icon="📸"
                  title="Red Carpet Debut"
                  subtitle="Go public as a couple (+8 Fame)"
                  onClick={() =>
                    doNpc('debut', 6, 'Official!', `The cameras went wild when ${p.name} and I stepped out together. (+8 Fame)`, 0, (d, npc) => {
                      npc.publicCouple = true;
                      d.fame = clamp(d.fame + 8);
                    })
                  }
                />
              )}
              <SheetRow
                icon="💔"
                title={p.married ? 'Divorce' : 'Break Up'}
                subtitle={
                  p.married
                    ? p.hasPrenup
                      ? 'Prenup protects your cash'
                      : 'Splits a third of my cash'
                    : 'End the relationship'
                }
                danger
                onClick={() =>
                  notify({
                    id: uid('pop'),
                    title: `${p.married ? 'Divorce' : 'Break up with'} ${p.name}?`,
                    body: p.married
                      ? p.hasPrenup
                        ? 'Your signed prenup protects your bank balance. Step-children will be removed from your roster.'
                        : 'Divorce costs one third of my bank balance and removes step-children from your roster.'
                      : 'This moves them to Exes.',
                    buttons: [
                      { label: 'Stay together', variant: 'secondary' },
                      {
                        label: p.married ? 'Divorce' : 'Break up',
                        variant: 'danger',
                        onClick: () => {
                          mutate((d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (!npc) return;
                            const wasMarried = Boolean(npc.married);
                            if (wasMarried && !npc.hasPrenup && d.cash > 0) d.cash = Math.round(d.cash * 0.67);
                            if (wasMarried) onDivorceRemoveStepChildren(d);
                            npc.role = 'Ex';
                            npc.married = false;
                            npc.engaged = false;
                            npc.hasPrenup = false;
                            d.happiness = clamp(d.happiness - 14);
                            addLog(d, `💔 ${npc.name} and I ${wasMarried ? 'divorced' : 'broke up'}.`, 'bad');
                          });
                          pop();
                        },
                      },
                    ],
                  })
                }
              />
            </>
          )}

          {/* Friend / Peer specific actions (Step 4) */}
          {(isFriend || isPeer) && (
            <>
              <SheetSection title={isFriend ? (p.isBestFriend ? 'Best Friend' : 'Friendship') : 'School / Work'} />
              {isPeer && (
                <SheetRow
                  icon="🤝"
                  title="Befriend"
                  subtitle="Check compatibility & fraternization rules"
                  onClick={() => {
                    const outcome = tryBefriendPopupOrOutcome(s, p, mutate);
                    if (outcome.ok) {
                      mutate((d) => {
                        const npc = d.people.find((x) => x.id === p.id);
                        if (!npc) return;
                        npc.role = 'Friend';
                        npc.rel = clamp(npc.rel + 12);
                        npc.interactedThisYear = true;
                        addLog(d, `I became close friends with ${npc.name}.`);
                      });
                      toastInfo(outcome.title, outcome.msg, 'good');
                    } else if (outcome.pop) {
                      notify(outcome.pop);
                    } else {
                      doNpc('befriend', -6, outcome.title, outcome.msg);
                    }
                  }}
                />
              )}
              {isFriend && s.age < 3 ? (
                <SheetRow
                  icon="🚮"
                  title="Unfriend"
                  subtitle="Only interaction available under age 3"
                  danger
                  onClick={() => {
                    mutate((d) => {
                      d.people = d.people.filter((x) => x.id !== p.id);
                      addLog(d, `I unfriended ${p.name}.`);
                    });
                    pop();
                  }}
                />
              ) : (
                <>
                  {isFriend && !p.isBestFriend && (
                    <SheetRow
                      icon="💛"
                      title="Ask to be Best Friends"
                      subtitle="Only one Best Friend allowed"
                      onClick={() => notify(buildBestFriendOfferAction(s, p, mutate))}
                    />
                  )}
                  {isAgeGapLegalForRomance(s.age, age, 12) && !s.people.some((x) => x.role === 'Partner') && (
                    <SheetRow
                      icon="❤️"
                      title="Ask Out"
                      subtitle={s.age < 18 ? 'Start a school romance' : 'Take things further'}
                      onClick={() => {
                        const sexCompat =
                          !p.sexuality ||
                          p.sexuality === 'Bisexual' ||
                          (p.sexuality === 'Straight' && p.gender !== s.gender) ||
                          (p.sexuality === 'Gay' && p.gender === s.gender);
                        if (!sexCompat) {
                          doNpc('askOut', -6, 'Not Compatible', `${p.name} kindly explained they aren't interested romantically.`);
                          return;
                        }
                        if (Math.random() < (p.rel * 0.55 + s.looks * 0.35) / 100) {
                          mutate((d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (!npc) return;
                            npc.role = 'Partner';
                            npc.isBestFriend = false;
                            npc.isSchoolRomance = d.age < 18;
                            npc.fixedAge = age;
                            npc.sinceAge = d.age;
                            npc.rel = clamp(npc.rel + 15);
                            addLog(d, `❤️ ${npc.name} and I started dating!`, 'love');
                          });
                          toastInfo('It’s Official!', `${p.name} said yes!`, 'good');
                        } else {
                          doNpc('askOut', -10, 'Friendzoned', `${p.name} would rather stay friends.`);
                        }
                      }}
                    />
                  )}
                  {isFriend && isAgeGapLegalForRomance(s.age, age, 16) && (
                    <SheetRow
                      icon="🔥"
                      title="Hook Up"
                      subtitle="Age 16+ & strict minor/adult lock"
                      onClick={() => {
                        const partnerExists = s.people.some((x) => x.role === 'Partner');
                        const accepted = p.rel >= 35 && Math.random() < (p.rel * 0.45 + s.looks * 0.4) / 100;
                        const followUps =
                          accepted && partnerExists
                            ? [triggerLoverArgument(s, 'cheating', mutate)].filter((x): x is PopupRequest => Boolean(x))
                            : undefined;
                        mutate(
                          (d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (!npc) return;
                            if (accepted) {
                              npc.rel = clamp(npc.rel + 16);
                              d.happiness = clamp(d.happiness + 14);
                              addLog(d, `I hooked up with my friend, ${npc.name}.`, 'love');
                            } else {
                              npc.rel = clamp(npc.rel - 18);
                              maybeEscalateFriendToEnemy(npc);
                              addLog(d, `${npc.name} rejected my hook-up offer.`, 'bad');
                            }
                          },
                          followUps,
                        );
                        toastInfo(accepted ? 'Steam!' : 'Rejected', accepted ? `You and ${p.name} hooked up.` : `${p.name} wasn't into that.`, accepted ? 'good' : 'bad');
                      }}
                    />
                  )}
                  {isFriend && (
                    <>
                      <SheetRow
                        icon="🎉"
                        title="Party"
                        subtitle={s.age < 18 ? 'Friend hangout / party' : 'Age & craziness weighted pool'}
                        onClick={() => {
                          if (p.rel < 20) {
                            toastInfo('Refused', `${p.name} doesn't like you enough to party right now.`, 'bad');
                            return;
                          }
                          const opt = pickPartyOption(s.age, p.stats.Craziness);
                          const promptLine = formatPartyText(opt.prompt, p);
                          const journalLine = formatPartyText(opt.journal, p);
                          const alcoholRisk = Boolean(opt.highIntensity && s.age >= 18 && Math.random() < 0.14);
                          mutate((d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (npc) {
                              npc.rel = clamp(npc.rel + rand(8, 16));
                              npc.interactedThisYear = true;
                            }
                            d.happiness = clamp(d.happiness + rand(8, 14));
                            addLog(d, journalLine, 'milestone');
                            if (alcoholRisk) {
                              if (!d.illnesses.some((i) => i.name.toLowerCase() === 'alcohol addiction')) {
                                d.illnesses.push({ name: 'Alcohol Addiction', severity: 5, yearsActive: 0 });
                                addLog(d, '🍺 After a wild night of partying, I developed an alcohol addiction!', 'bad');
                              }
                            }
                          });
                          toastInfo('Wild Party!', promptLine, alcoholRisk ? 'bad' : 'good');
                        }}
                      />
                      <SheetRow
                        icon="😈"
                        title="Start a Rumor"
                        subtitle={s.age < 12 ? 'Unlocks at age 12' : 'Spreads gossip & lowers bond'}
                        locked={s.age < 12}
                        onClick={() => {
                          if (s.age < 12) return;
                          const rumor = formatRumorText(s, p);
                          const retaliate = Math.random() < 0.55;
                          const assaulted = retaliate && Math.random() < (p.stats.Craziness >= 60 ? 0.55 : 0.25);
                          if (assaulted) sfx.damage(s.gender, s.muted);
                          mutate((d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (npc) {
                              npc.rel = clamp(npc.rel - rand(18, 32));
                              npc.interactedThisYear = true;
                              maybeEscalateFriendToEnemy(npc);
                            }
                            d.karma = clamp(d.karma - 8);
                            if (assaulted) {
                              const dmg = rand(8, 20);
                              d.health = clamp(d.health - dmg);
                              addLog(d, `I spread a rumor: "${rumor}" — ${p.name} assaulted me! (-${dmg} Health)`, 'bad');
                            } else if (retaliate) {
                              addLog(d, `I spread a rumor: "${rumor}" — ${p.name} started one about me too!`, 'bad');
                            } else {
                              addLog(d, `I spread a rumor about ${p.name}: "${rumor}"`);
                            }
                          });
                          toastInfo('Rumor Spread', assaulted ? `${p.name} retaliated physically!` : rumor, 'bad');
                        }}
                      />
                      <SheetRow
                        icon="🤡"
                        title="Prank"
                        subtitle={s.age < 14 ? 'Unlocks at age 14' : 'Pull a prank from the prank pool'}
                        locked={s.age < 14}
                        onClick={() => {
                          if (s.age < 14) return;
                          const prank = formatPrankText(p);
                          const roll = Math.random();
                          const appreciate = roll < (p.rel >= 55 ? 0.5 : 0.25) - p.stats.Craziness * 0.002;
                          const assaulted = !appreciate && Math.random() < (p.stats.Craziness >= 65 ? 0.45 : 0.15);
                          if (assaulted) sfx.damage(s.gender, s.muted);
                          mutate((d) => {
                            const npc = d.people.find((x) => x.id === p.id);
                            if (npc) {
                              npc.rel = clamp(npc.rel + (appreciate ? rand(6, 12) : assaulted ? -rand(24, 38) : -rand(10, 18)));
                              npc.interactedThisYear = true;
                              maybeEscalateFriendToEnemy(npc);
                            }
                            if (assaulted) {
                              const dmg = rand(8, 18);
                              d.health = clamp(d.health - dmg);
                              addLog(d, `My prank backfired: "${prank}" — ${p.name} assaulted me! (-${dmg} Health)`, 'bad');
                            } else {
                              addLog(d, appreciate ? `I pranked ${p.name} ("${prank}") and they laughed hard!` : `${p.name} was furious at my prank ("${prank}").`);
                            }
                          });
                          toastInfo(appreciate ? 'Got Them!' : assaulted ? 'Assaulted!' : 'Backfired', prank, appreciate ? 'good' : 'bad');
                        }}
                      />
                      <SheetRow
                        icon="🎤"
                        title="Concert"
                        subtitle="See a live musical artist"
                        onClick={() => {
                          if (p.rel < 20) {
                            toastInfo('Refused', `${p.name} refused to go to a concert with you.`, 'bad');
                            return;
                          }
                          const artist = pick(CONCERT_ARTISTS);
                          doNpc('concert', rand(10, 16), 'Live Show!', `I saw ${artist} live in concert with ${p.name}!`, isAdult ? 45 : 0, (d) => {
                            d.happiness = clamp(d.happiness + 10);
                          });
                        }}
                      />
                      <SheetRow
                        icon="📺"
                        title="Watch Videos"
                        subtitle="Pick from 60 creator channels"
                        onClick={() => notify(buildWatchVideosPopup(s, p, mutate))}
                      />
                      {p.locationCountry && p.locationCountry !== s.country && (
                        <SheetRow
                          icon="✈️"
                          title={`Visit in ${p.locationCountry}`}
                          subtitle="Cross-border trip ($450)"
                          onClick={() => {
                            if (s.cash < 450) return toastInfo('Not enough cash', 'Trip costs $450.', 'bad');
                            mutate((d) => {
                              d.cash -= 450;
                              d.people.forEach((x) => {
                                if (x.locationCountry === p.locationCountry && x.diedAt == null) {
                                  x.rel = clamp(x.rel + rand(12, 20));
                                  x.interactedThisYear = true;
                                }
                              });
                              d.happiness = clamp(d.happiness + 10);
                              addLog(d, `✈️ I flew to ${p.locationCountry} to visit ${p.name}!`, 'milestone');
                            });
                            toastInfo('Great Trip!', `You visited ${p.name} in ${p.locationCountry}.`, 'good');
                          }}
                        />
                      )}
                      <SheetRow
                        icon="🚮"
                        title="Unfriend"
                        subtitle="Remove from friends"
                        danger
                        onClick={() => {
                          mutate((d) => {
                            d.people = d.people.filter((x) => x.id !== p.id);
                            addLog(d, `I unfriended ${p.name}.`);
                          });
                          pop();
                        }}
                      />
                    </>
                  )}
                </>
              )}
            </>
          )}

          {/* Child Abandonment & Reconnection (Step 3) */}
          {p.role === 'Child' && (
            <>
              <SheetSection title="Parenting" />
              {p.abandoned ? (
                <SheetRow
                  icon="🤲"
                  title="Reconnect"
                  subtitle={age < 6 ? 'Available once child turns 6' : 'Ask to rebuild your bond'}
                  locked={age < 6}
                  onClick={() => {
                    if (age < 6) return;
                    const odds = clamp(30 + p.stats.Generosity * 0.55 - p.stats.Craziness * 0.35, 10, 90) / 100;
                    if (Math.random() < odds) {
                      mutate((d) => {
                        const c = d.people.find((x) => x.id === p.id);
                        if (!c) return;
                        c.abandoned = false;
                        c.rel = 0;
                        addLog(d, `${c.name} accepted my attempt to reconnect!`, 'milestone');
                      });
                      toastInfo('Reconnected', `${p.name} agreed to talk again.`, 'good');
                    } else {
                      toastInfo('Rejected', `${p.name} is not ready to forgive you yet.`, 'bad');
                    }
                  }}
                />
              ) : (
                <SheetRow
                  icon="🚪"
                  title="Abandon"
                  subtitle="Cut off contact & empty relationship"
                  danger
                  onClick={() =>
                    notify({
                      id: uid('abandon'),
                      title: `Abandon ${p.name}?`,
                      body: 'This empties your relationship to 0 with both your child and your partner, and locks interactions except Gift and Reconnect.',
                      buttons: [
                        { label: 'Cancel', variant: 'secondary' },
                        {
                          label: 'Abandon',
                          variant: 'danger',
                          onClick: () =>
                            mutate((d) => {
                              const c = d.people.find((x) => x.id === p.id);
                              if (c) {
                                c.abandoned = true;
                                c.rel = 0;
                              }
                              const partner = d.people.find((x) => x.role === 'Partner');
                              if (partner) partner.rel = 0;
                              d.karma = clamp(d.karma - 25);
                              addLog(d, `I abandoned my child, ${p.name}.`, 'bad');
                            }),
                        },
                      ],
                    })
                  }
                />
              )}
            </>
          )}

          {/* Special unlocks: Commune & Spy */}
          {((s.cult && isAdult && !p.cult) || (s.spyAgency && s.spyAgents > 0 && isAdult)) && (
            <>
              <SheetSection title="Special" />
              {s.cult && isAdult && !p.cult && (
                <SheetRow
                  icon="🕯️"
                  title="Recruit for Commune"
                  subtitle="Invite them to join my followers"
                  onClick={() => {
                    if (Math.random() < (p.rel + 40 - p.stats.Willpower * 0.4) / 130) {
                      doNpc('recruit', 10, 'Converted!', `${p.name} joined my commune!`, 0, (_d, npc) => {
                        npc.cult = true;
                      });
                    } else {
                      doNpc('recruit', -12, 'Refused', `${p.name} wants nothing to do with my commune.`);
                    }
                  }}
                />
              )}
              {s.spyAgency && s.spyAgents > 0 && isAdult && (
                <SheetRow
                  icon="👁️"
                  title="Spy Mission"
                  subtitle="Send an operative to dig up dirt"
                  onClick={() => {
                    const secret = pick([
                      'has been secretly funding a failed cafe',
                      'runs an anonymous neighbourhood drama blog',
                      'faked a cold to get out of jury duty',
                    ]);
                    notify({
                      id: uid('pop'),
                      kicker: 'Intel Report',
                      title: p.name,
                      body: `My operative discovered ${p.name} ${secret}.`,
                      buttons: [
                        {
                          label: 'Blackmail (+$2,500)',
                          variant: 'danger',
                          onClick: () =>
                            doNpc('spy', -30, 'Blackmail', `I blackmailed ${p.name} for $2,500.`, 0, (d) => {
                              d.cash += 2_500;
                            }),
                        },
                        {
                          label: 'Spread rumor',
                          variant: 'secondary',
                          onClick: () => doNpc('spy', -18, 'Rumor', `Word got out about ${p.name}.`),
                        },
                        { label: 'Keep quiet', variant: 'primary' },
                      ],
                    });
                  }}
                />
              )}
            </>
          )}
        </div>
      ),
    };
  }

  // --- LIVE PETS & PET SHOP ---
  if (route.type === 'petShop') {
    return {
      title: 'Pet Shop & Shelter',
      body: (
        <div>
          {PET_CATALOG.map((pc) => (
            <SheetRow
              key={pc.kind}
              icon={pc.icon}
              title={`Adopt a ${pc.kind}`}
              subtitle="Care for, train, and bond with it"
              rightText={formatMoney(pc.price)}
              onClick={() => {
                if (s.cash < pc.price && s.age >= 18) {
                  return toastInfo('Not enough cash', `Need ${formatMoney(pc.price)}.`, 'bad');
                }
                const pet = createPet(pc.kind, undefined, { ownership: 'Personal' });
                pet.sinceAge = s.age;
                notify({
                  id: uid('pop'),
                  kicker: 'New Pet',
                  title: `Name my ${pc.kind}`,
                  body: `Adoption fee: ${s.age < 18 ? 'Parents pay' : formatMoney(pc.price)}`,
                  input: {
                    label: 'Pet name',
                    defaultValue: pet.name,
                    onSubmit: (raw) => {
                      pet.name = sanitizeName(raw) || pet.name;
                      mutate((d) => {
                        if (d.age >= 18) d.cash -= pc.price;
                        d.pets.push(pet);
                        d.happiness = clamp(d.happiness + 12);
                        addLog(d, `${pc.icon} I adopted a ${pc.kind.toLowerCase()} named ${pet.name}!`, 'milestone');
                      }, undefined, true);
                      push({ type: 'petDetail', petId: pet.id });
                    },
                  },
                });
              }}
            />
          ))}
          {s.age >= 18 && (
            <>
              <SheetSection title="Exotic Dealer" />
              <SheetRow
                icon="🦝"
                title="Exotic Pet (Black Market)"
                subtitle="High risk of bites & rare disease"
                rightText="$1,200"
                onClick={() => {
                  if (s.cash < 1_200) return toastInfo('Not enough cash', 'Need $1,200.', 'bad');
                  const exoticPet = createPet('Exotic', undefined, { ownership: 'Personal', isExotic: true });
                  exoticPet.sinceAge = s.age;
                  const preview = structuredClone(s);
                  const before = preview.illnesses.length;
                  const expPop = rollAnimalExposure(preview, 0.14);
                  const gotDisease =
                    preview.illnesses.length > before
                      ? preview.illnesses[preview.illnesses.length - 1].name
                      : null;
                  const loverArg = s.people.some((p) => p.role === 'Partner') && Math.random() < 0.72;
                  notify({
                    id: uid('pop'),
                    kicker: 'Exotic Dealer',
                    title: `Adopt a ${exoticPet.breed}?`,
                    body: 'Exotic pets have high Craziness, steep vet costs, and serious attack risk. Name it to adopt:',
                    input: {
                      label: 'Pet name',
                      defaultValue: exoticPet.name,
                      onSubmit: (raw) => {
                        exoticPet.name = sanitizeName(raw) || exoticPet.name;
                        const followUps: PopupRequest[] = [];
                        if (expPop) followUps.push(expPop);
                        if (loverArg) {
                          const arg = triggerLoverArgument(s, 'exotic_pet', mutate);
                          if (arg) followUps.push(arg);
                        }
                        mutate(
                          (d) => {
                            d.cash -= 1_200;
                            d.karma = clamp(d.karma - 5);
                            d.pets.push(exoticPet);
                            if (!expPop) {
                              d.happiness = clamp(d.happiness + 12);
                              addLog(
                                d,
                                `🦝 I bought an exotic ${exoticPet.breed} named ${exoticPet.name} from a black-market dealer!`,
                                'milestone',
                              );
                            } else {
                              addLog(d, `The exotic ${exoticPet.breed}, ${exoticPet.name}, bit me hard!`, 'bad');
                              if (gotDisease && !d.illnesses.some((i) => i.name === gotDisease)) {
                                d.illnesses.push({ name: gotDisease, severity: 5, yearsActive: 0 });
                                addLog(d, `I have been diagnosed with ${gotDisease}.`, 'bad');
                              }
                            }
                          },
                          followUps.length > 0 ? followUps : undefined,
                        );
                        push({ type: 'petDetail', petId: exoticPet.id });
                      },
                    },
                  });
                }}
              />
            </>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'petDetail') {
    const pet = s.pets.find((x) => x.id === route.petId);
    if (!pet) return { title: 'Pet', body: <div className="p-6 text-center text-sm">Pet not found.</div> };
    const craziness = pet.craziness ?? (pet.isExotic ? 74 : pet.kind === 'Cat' ? 52 : pet.kind === 'Dog' ? 38 : 30);
    const vetCost = pet.isExotic ? 280 : pet.kind === 'Horse' ? 350 : 120;
    const salePrice = pet.isExotic ? 650 : pet.kind === 'Horse' ? 2200 : pet.kind === 'Dog' ? 180 : 90;
    const coopOdds = clamp(
      Math.round(92 - craziness * 0.55 - (pet.illness ? 14 : 0) - (pet.health < 35 ? 12 : 0)),
      18,
      95,
    ) / 100;
    return {
      title: pet.name,
      body: (
        <div>
          <PetProfileHeaderCard s={s} pet={pet} />
          <SheetRow
            icon="🍖"
            title="Feed / Treat"
            subtitle="+Happiness, +Relationship"
            onClick={() =>
              guardOnce(`pet_treat_${pet.id}`, (d) => {
                const pt = d.pets.find((x) => x.id === pet.id);
                if (!pt) return;
                const coop = Math.random() < Math.min(0.96, coopOdds + 0.14);
                if (coop) {
                  pt.happiness = clamp(pt.happiness + rand(10, 16));
                  pt.rel = clamp((pt.rel ?? 75) + rand(6, 12));
                  pt.health = clamp(pt.health + rand(2, 5));
                  d.happiness = clamp(d.happiness + 4);
                  sfx.pet(pet.kind);
                  addLog(d, `I gave ${pt.name} a tasty treat.`);
                  toastInfo('Happy Pet!', `${pt.name} gobbled up the treat.`, 'good');
                } else {
                  pt.rel = clamp((pt.rel ?? 75) - rand(2, 5));
                  addLog(d, `${pt.name} ignored the treat I offered.`);
                  toastInfo('Refused', `${pt.name} wasn't in the mood for treats.`, 'default');
                }
              })
            }
          />
          <SheetRow
            icon="🚶"
            title="Walk / Play"
            subtitle="+Happiness, +Health, +Relationship"
            onClick={() =>
              guardOnce(`pet_walk_${pet.id}`, (d) => {
                const pt = d.pets.find((x) => x.id === pet.id);
                if (!pt) return;
                const coop = Math.random() < coopOdds;
                if (coop) {
                  pt.happiness = clamp(pt.happiness + rand(10, 15));
                  pt.health = clamp(pt.health + rand(5, 9));
                  pt.rel = clamp((pt.rel ?? 75) + rand(6, 10));
                  d.health = clamp(d.health + 2);
                  d.happiness = clamp(d.happiness + 4);
                  sfx.pet(pet.kind);
                  addLog(d, `I took ${pt.name} out to play and stretch its legs.`);
                } else {
                  pt.happiness = clamp(pt.happiness - rand(2, 5));
                  pt.rel = clamp((pt.rel ?? 75) - rand(3, 7));
                  addLog(d, `${pt.name} refused to cooperate during playtime.`);
                  toastInfo('Uncooperative', `${pt.name} refused to play today.`, 'default');
                }
              })
            }
          />
          <SheetRow
            icon="🛁"
            title="Bathe"
            subtitle={pet.isExotic ? 'Very high attack risk!' : craziness >= 60 ? 'Risky · High Craziness' : '+Health, +Happiness'}
            onClick={() => {
              const coop = Math.random() < coopOdds;
              if (coop) {
                guardOnce(`pet_bathe_${pet.id}`, (d) => {
                  const pt = d.pets.find((x) => x.id === pet.id);
                  if (!pt) return;
                  pt.happiness = clamp(pt.happiness + rand(6, 12));
                  pt.health = clamp(pt.health + rand(5, 10));
                  pt.rel = clamp((pt.rel ?? 75) + rand(4, 8));
                  sfx.pet(pet.kind);
                  addLog(d, `I gave ${pt.name} a nice bath.`);
                  toastInfo('Squeaky Clean!', `${pt.name} tolerated the bath nicely.`, 'good');
                });
                return;
              }
              const attackOdds = clamp(Math.round(craziness * 0.72 + (pet.isExotic ? 22 : 0)), 12, 90) / 100;
              const attacked = Math.random() < attackOdds;
              const dmg = pet.isExotic ? rand(18, 35) : rand(6, 16);
              const sparkArg = attacked && s.people.some((p) => p.role === 'Partner') && Math.random() < 0.45;
              const followUps = sparkArg
                ? [triggerLoverArgument(s, 'pet_attack', mutate)].filter((x): x is NonNullable<typeof x> => Boolean(x))
                : undefined;
              if (attacked) sfx.damage(s.gender, s.muted);
              mutate(
                (d) => {
                  const pt = d.pets.find((x) => x.id === pet.id);
                  if (pt) {
                    pt.rel = clamp((pt.rel ?? 75) - (attacked ? rand(10, 18) : rand(4, 8)));
                    pt.happiness = clamp(pt.happiness - rand(6, 14));
                  }
                  if (attacked) {
                    d.health = clamp(d.health - dmg);
                    d.happiness = clamp(d.happiness - 6);
                    addLog(d, `🩸 ${pet.name} attacked me while I tried to bathe it! (-${dmg} Health)`, 'bad');
                  } else {
                    addLog(d, `${pet.name} panicked and bolted away from the bath.`);
                  }
                },
                followUps,
              );
              toastInfo(
                attacked ? 'Pet Attack!' : 'Bath Failed',
                attacked
                  ? `${pet.name} attacked you during bath time! (-${dmg} Health)`
                  : `${pet.name} refused to get in the tub.`,
                attacked ? 'bad' : 'default',
              );
            }}
          />
          <SheetRow
            icon="🎾"
            title="Train"
            subtitle="+Smartness, -Craziness"
            onClick={() =>
              guardOnce(`pet_train_${pet.id}`, (d) => {
                const pt = d.pets.find((x) => x.id === pet.id);
                if (!pt) return;
                const coop = Math.random() < coopOdds;
                if (coop) {
                  pt.smartness = clamp(pt.smartness + rand(7, 13));
                  pt.craziness = clamp((pt.craziness ?? craziness) - rand(6, 12));
                  pt.rel = clamp((pt.rel ?? 75) + rand(4, 8));
                  sfx.pet(pet.kind);
                  addLog(d, `I trained ${pt.name}—its obedience improved!`);
                  toastInfo('Good Pet!', `${pt.name} nailed the training.`, 'good');
                } else {
                  const bit = Math.random() < (craziness >= 65 ? 0.35 : 0.1);
                  const dmg = pet.isExotic ? rand(14, 26) : rand(5, 12);
                  pt.rel = clamp((pt.rel ?? 75) - rand(4, 9));
                  if (bit) {
                    sfx.damage(d.gender, d.muted);
                    d.health = clamp(d.health - dmg);
                    addLog(d, `${pt.name} snapped at me during training! (-${dmg} Health)`, 'bad');
                    toastInfo('Snapped!', `${pt.name} bit you during training! (-${dmg} Health)`, 'bad');
                  } else {
                    addLog(d, `I tried to train ${pt.name}, but it refused to listen.`);
                    toastInfo('Stubborn', `${pt.name} ignored your commands.`, 'default');
                  }
                }
              })
            }
          />
          <SheetRow
            icon="🩺"
            title="Visit the Vet"
            subtitle={
              pet.illness
                ? `Cure ${pet.illness} · ${s.age < 18 ? 'Parents pay' : formatMoney(vetCost)}`
                : s.age < 18
                  ? 'Parents pay · +22 Health'
                  : `${formatMoney(vetCost)} · +22 Health`
            }
            onClick={() => {
              if (s.age >= 18 && s.cash < vetCost) {
                return toastInfo('Not enough cash', `Vet visit costs ${formatMoney(vetCost)}.`, 'bad');
              }
              const cured = pet.illness;
              mutate((d) => {
                const pt = d.pets.find((x) => x.id === pet.id);
                if (!pt) return;
                if (d.age >= 18) d.cash -= vetCost;
                pt.health = clamp(pt.health + 22);
                pt.happiness = clamp(pt.happiness + 8);
                pt.rel = clamp((pt.rel ?? 75) + 5);
                if (pt.illness) {
                  addLog(d, `The vet cured ${pt.name} of ${pt.illness}!`, 'milestone');
                  pt.illness = undefined;
                } else {
                  addLog(d, `I took ${pt.name} to the vet for a checkup.`);
                }
              });
              toastInfo(
                cured ? 'Cured!' : 'Healthy!',
                cured ? `${pet.name} recovered from ${cured}.` : `${pet.name} is feeling much better.`,
                'good',
              );
            }}
          />
          <SheetRow
            icon="🏡"
            title="Sell / Release Pet"
            subtitle={`Rehome or sell (${formatMoney(salePrice)})`}
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: `Get rid of ${pet.name}?`,
                body: `Choose how to part ways with ${pet.name}.`,
                buttons: [
                  { label: 'Keep', variant: 'secondary' },
                  {
                    label: `Sell (${formatMoney(salePrice)})`,
                    variant: 'primary',
                    onClick: () => {
                      const sparkArg = s.people.some((p) => p.role === 'Partner') && Math.random() < 0.6;
                      const followUps = sparkArg
                        ? [triggerLoverArgument(s, 'sell_pet', mutate)].filter((x): x is NonNullable<typeof x> => Boolean(x))
                        : undefined;
                      mutate(
                        (d) => {
                          d.pets = d.pets.filter((x) => x.id !== pet.id);
                          d.cash += salePrice;
                          d.happiness = clamp(d.happiness - 8);
                          addLog(d, `I sold ${pet.name} (${pet.kind}) for ${formatMoney(salePrice)}.`);
                        },
                        followUps,
                      );
                      pop();
                    },
                  },
                  {
                    label: 'Release',
                    variant: 'danger',
                    onClick: () => {
                      const sparkArg = s.people.some((p) => p.role === 'Partner') && Math.random() < 0.6;
                      const followUps = sparkArg
                        ? [triggerLoverArgument(s, 'sell_pet', mutate)].filter((x): x is NonNullable<typeof x> => Boolean(x))
                        : undefined;
                      mutate(
                        (d) => {
                          d.pets = d.pets.filter((x) => x.id !== pet.id);
                          d.happiness = clamp(d.happiness - 10);
                          d.karma = clamp(d.karma - 8);
                          addLog(d, `I released ${pet.name} (${pet.kind}) into the wild.`, 'bad');
                        },
                        followUps,
                      );
                      pop();
                    },
                  },
                ],
              })
            }
          />
        </div>
      ),
    };
  }

  // --- ACTIVITIES ---
  if (route.type === 'activities') {
    if (s.age < 5) {
      return {
        title: 'Playtime',
        body: (
          <div>
            <SheetRow
              icon="🧸"
              title="Play"
              subtitle="+8 Happiness, +2 Health"
              onClick={() =>
                guardOnce('play', (d) => {
                  d.happiness = clamp(d.happiness + 8);
                  d.health = clamp(d.health + 2);
                  addLog(d, 'I played until I fell over giggling.');
                })
              }
            />
            <SheetRow
              icon="🗣️"
              title="Copy Voices"
              subtitle="Early performing (+4 Talent)"
              onClick={() =>
                guardOnce('mimic', (d) => {
                  d.talent = clamp(d.talent + 4);
                  d.happiness = clamp(d.happiness + 3);
                  addLog(d, 'I copied a grown-up’s voice and got a huge laugh. (+4 Talent)');
                })
              }
            />
            <SheetRow
              icon="😴"
              title="Take a Nap"
              subtitle="+6 Health"
              onClick={() =>
                guardOnce('nap', (d) => {
                  d.health = clamp(d.health + 6);
                  addLog(d, 'I had a magnificent afternoon nap.');
                })
              }
            />
            {s.age >= 2 && (
              <>
                <SheetRow
                  icon="📖"
                  title="Story Time"
                  subtitle="+5 Smarts"
                  onClick={() =>
                    guardOnce('story', (d) => {
                      d.smarts = clamp(d.smarts + 5);
                      addLog(d, 'I asked for the same bedtime story three times.');
                    })
                  }
                />
                <SheetRow
                  icon="🎩"
                  title="Dress Up"
                  subtitle="+4 Talent, +4 Happiness"
                  onClick={() =>
                    guardOnce('dress', (d) => {
                      d.talent = clamp(d.talent + 4);
                      d.happiness = clamp(d.happiness + 4);
                      addLog(d, 'I played a pirate, then a very serious dentist.');
                    })
                  }
                />
              </>
            )}
          </div>
        ),
      };
    }

    return {
      title: 'Activities',
      body: (
        <div>
          <SheetSection title="Lifestyle" />
          <SheetRow icon="⭐" title="Fame" subtitle="Talk shows, commercials & charity" onClick={() => push({ type: 'fame' })} />
          <SheetRow icon="📱" title="Social Media" subtitle="InstaFrame, TokClip & CineTube" onClick={() => push({ type: 'social' })} />
          <SheetRow icon="❤️" title="Love" subtitle="Dating app & adoption" onClick={() => push({ type: 'love' })} />
          <SheetRow
            icon="🩺"
            title="Doctor"
            subtitle={(() => {
              const cost = getDoctorVisitCost(s);
              if (s.illnesses.length) {
                return `Ill: ${s.illnesses.map((i) => i.name).join(', ')}`;
              }
              return cost === 0 ? 'Free check-up' : `$${cost} visit`;
            })()}
            onClick={() => {
              const cost = getDoctorVisitCost(s);
              if (s.cash < cost) return toastInfo('Not enough cash', `Doctor visit costs $${cost}.`, 'bad');
              if (hasBeenUsed(s, 'doctor')) {
                return toastInfo('Already done', 'I have already done that this year.');
              }
              const res = resolveDoctorVisit(s);
              mutate(
                (d) => {
                  markUsed(d, 'doctor');
                  d.cash -= cost;
                  if (res.cured.length) {
                    d.illnesses = d.illnesses.filter((i) => !res.cured.includes(i.name));
                    res.cured.forEach((name) => recordCuredIllness(d, name));
                    d.health = clamp(d.health + rand(10, 20));
                    res.cured.forEach((name) => addLog(d, `I was cured of ${name}.`, 'milestone'));
                  }
                  if (res.stillSick.length) {
                    res.stillSick.forEach((name) => addLog(d, `I continue to suffer from ${name}.`, 'bad'));
                  }
                  if (!res.cured.length && !res.stillSick.length) {
                    d.health = clamp(d.health + rand(6, 12));
                    addLog(d, 'Clean bill of health! Feeling refreshed.');
                  }
                },
                [
                  {
                    id: uid('doc_res'),
                    kicker: res.kicker,
                    title: res.title,
                    tone: res.tone,
                    body: res.body,
                    dismissLabel: res.buttonLabel,
                  },
                ],
                res.cured.length > 0 && res.stillSick.length === 0,
              );
            }}
          />
          <SheetRow
            icon="🧙"
            title="Witch Doctor"
            subtitle={s.age < 18 ? 'From age 18' : '$50 risky remedy'}
            locked={s.age < 18}
            onClick={() => {
              if (s.age < 18) return;
              if (s.cash < 50) return toastInfo('Not enough cash', 'Witch Doctor visit costs $50.', 'bad');
              if (hasBeenUsed(s, 'witchDoctor')) {
                return toastInfo('Already done', 'I have already done that this year.');
              }
              const res = resolveWitchDoctorVisit(s);
              if (res.harmed) sfx.damage(s.gender, s.muted);
              mutate(
                (d) => {
                  markUsed(d, 'witchDoctor');
                  d.cash -= 50;
                  if (res.cured.length) {
                    d.illnesses = d.illnesses.filter((i) => !res.cured.includes(i.name));
                    res.cured.forEach((name) => recordCuredIllness(d, name));
                    d.health = clamp(d.health + rand(20, 35));
                    d.happiness = clamp(d.happiness + 18);
                    res.cured.forEach((name) => addLog(d, `I was cured of ${name}.`, 'milestone'));
                  } else if (res.harmed) {
                    d.health = clamp(d.health - res.dmg);
                    d.happiness = clamp(d.happiness - 14);
                    addLog(d, `The Witch Doctor’s remedy poisoned me (-${res.dmg} Health).`, 'bad');
                    if (d.health <= 0) {
                      d.dead = true;
                      d.deathCause = 'Witch doctor poisoning';
                      addLog(d, `I passed away at age ${d.age} (${d.deathCause}).`, 'bad');
                    }
                  } else if (d.illnesses.length) {
                    addLog(d, `I continue to suffer from ${d.illnesses.map((i) => i.name).join(', ')}.`, 'bad');
                  } else {
                    addLog(d, res.body);
                  }
                },
                [
                  {
                    id: uid('wd_res'),
                    kicker: res.kicker,
                    title: res.title,
                    tone: res.tone,
                    body: res.body,
                    dismissLabel: res.buttonLabel,
                  },
                ],
                res.cured.length > 0,
              );
            }}
          />
          <SheetRow
            icon="🕊️"
            title="Rehab"
            subtitle={(() => {
              const active = getActiveAddictions(s);
              return active.length ? `Treat: ${active.join(', ')}` : 'No active addictions';
            })()}
            locked={getActiveAddictions(s).length === 0}
            onClick={() => {
              const active = getActiveAddictions(s);
              if (!active.length) return toastInfo('No Addictions', 'I have no active addictions to treat.');
              const target = active[0];
              const tiers = getRehabTiers(s);
              notify({
                id: uid('rehab_pick'),
                kicker: 'Rehab',
                title: `Treat ${target}`,
                body: 'Choose a recovery program tier:',
                buttons: tiers.map((t) => ({
                  label: `${t.label}${t.cost ? ` (${formatMoney(t.cost)})` : ' (Free)'}`,
                  variant: t.id === 'luxury' ? 'primary' : 'secondary',
                  onClick: () => {
                    if (s.cash < t.cost) return toastInfo('Not enough cash', `Need ${formatMoney(t.cost)}.`, 'bad');
                    notify(resolveRehabAttempt(s, target, t.id, mutate));
                  },
                })),
              });
            }}
          />
          <SheetRow
            icon="🪩"
            title="Go Clubbing"
            subtitle={s.age < getLegalDrinkingAge(s.country) ? `Legal age ${getLegalDrinkingAge(s.country)} in ${s.country}` : 'Nightlife, drinks & wild offers'}
            locked={s.age < getLegalDrinkingAge(s.country)}
            onClick={() => {
              if (s.age < getLegalDrinkingAge(s.country)) {
                return toastInfo('Too Young', `Drinking age in ${s.country} is ${getLegalDrinkingAge(s.country)}.`);
              }
              const roll = Math.random();
              if (roll < 0.45) {
                notify(buildDrugOfferPopup(s, mutate, 'nightclub'));
              } else if (roll < 0.85) {
                notify(buildAlcoholOfferPopup(s, mutate, 'nightclub'));
              } else {
                const cand = randomFlingCandidate();
                launchHookUpFlow(s, cand, mutate, notify);
              }
            }}
          />
          <SheetRow icon="🧘" title="Mind & Body" subtitle="Gym, meditate, library, therapist, surgery" onClick={() => push({ type: 'mind' })} />
          <SheetRow icon="🐾" title="Pets" subtitle="Adopt or manage live pets" onClick={() => push({ type: 'petShop' })} />
          <SheetRow
            icon="🚗"
            title={s.hasLicense ? 'Driver’s License (Passed)' : 'Driving Test'}
            subtitle={(() => {
              const reqAge = getDrivingAge(s.country);
              const isRetry = !!s.seenEvents?.includes('drive_test_tried');
              if (s.age < reqAge) return `From age ${reqAge} in ${s.country}`;
              if (s.hasLicense) return 'Already licensed';
              return isRetry ? `Retake quiz ($${DRIVING_RETRY_FEE})` : 'Take the road-sign quiz (Free!)';
            })()}
            locked={s.age < getDrivingAge(s.country) || s.hasLicense}
            onClick={() => {
              const reqAge = getDrivingAge(s.country);
              if (s.age < reqAge || s.hasLicense) return;
              const isRetry = !!s.seenEvents?.includes('drive_test_tried');
              if (isRetry && s.cash < DRIVING_RETRY_FEE) {
                toastInfo('Insufficient Funds', `You need $${DRIVING_RETRY_FEE} to retake the driving test.`, 'bad');
                return;
              }
              mutate(() => {}, [buildDrivingQuizPopup(s, mutate, isRetry)]);
            }}
          />
          <SheetRow icon="💆" title="Salon & Spa" subtitle="Haircuts & spa days" onClick={() => push({ type: 'salon' })} />
          <SheetRow icon="🌳" title="Outdoor" subtitle="Walks & fishing" onClick={() => push({ type: 'outdoor' })} />
          <SheetSection title="Risk & Travel" />
          <SheetRow icon="🎰" title="Casino & Lottery" subtitle="Test my luck" onClick={() => push({ type: 'casino' })} />
          <SheetRow icon="🕶️" title="Crime" subtitle={s.jailYears ? 'Currently in prison' : 'High risk, fast cash'} onClick={() => push(s.jailYears ? { type: 'prison' } : { type: 'crime' })} />
          <SheetRow icon="✈️" title="Emigrate" subtitle={`Currently in ${s.country}`} onClick={() => push({ type: 'emigrate' })} />
          <SheetRow icon="💎" title="Luxury" subtitle="Private jets & galas" onClick={() => push({ type: 'luxury' })} />
          {s.godMode && (
            <>
              <SheetSection title="Sandbox" />
              <SheetRow
                icon="✨"
                title="Edit My Stats (God Mode)"
                subtitle="Adjust my stats freely"
                onClick={() =>
                  notify({
                    id: uid('pop'),
                    kicker: 'God Mode',
                    title: s.name,
                    body: '',
                    godModeTarget: { kind: 'player' },
                  })
                }
              />
            </>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'fame') {
    return {
      title: 'Fame',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <StatBar label="Fame" value={s.fame} />
          </div>
          <SheetRow icon="🎙️" title="Talk Show Appearance" subtitle="+5 Fame" onClick={() => guardOnce('talkShow', (d) => { d.fame = clamp(d.fame + 5); addLog(d, 'I told a wild story on a late-night talk show. (+5 Fame)'); toastInfo('Talk Show', 'Audience loved it! (+5 Fame)', 'good'); })} />
          <SheetRow icon="🤝" title="Charity Gala" subtitle="+3 Fame, +6 Happiness, +6 Karma" onClick={() => guardOnce('charity', (d) => { d.fame = clamp(d.fame + 3); d.happiness = clamp(d.happiness + 6); d.karma = clamp(d.karma + 6); addLog(d, 'I hosted a charity fundraiser.'); toastInfo('Charity Gala', 'Raised money and felt great.', 'good'); })} />
          <SheetRow icon="📸" title="Photo Shoot" subtitle={s.fame < 20 ? 'Needs 20% Fame' : 'Magazine spread with live reception'} locked={s.fame < 20} onClick={() => {
            if (s.fame < 20) return toastInfo('Locked', 'Build up to 20% Fame first.');
            if (hasBeenUsed(s, 'photoShoot')) return toastInfo('Photo Shoot', 'I already posed for a magazine this year.');
            mutate((d) => { markUsed(d, 'photoShoot'); }, [buildPhotoShootPopup(s, mutate)]);
          }} />
          <SheetRow icon="📺" title="Commercial Deal" subtitle={s.fame < 25 ? 'Needs 25% Fame' : 'Endorsement deal with live reception'} locked={s.fame < 25} onClick={() => {
            if (s.fame < 25) return toastInfo('Locked', 'Build up to 25% Fame first.');
            if (hasBeenUsed(s, 'commercial')) return toastInfo('Commercial Deal', 'I already shot a commercial this year.');
            mutate((d) => { markUsed(d, 'commercial'); }, [buildCommercialPopup(s, mutate)]);
          }} />
          <SheetRow icon="📕" title="Write a Memoir" subtitle={s.fame < 45 ? 'Needs 45% Fame' : 'Big book advance'} locked={s.fame < 45} onClick={() => {
            if (s.fame < 45) return toastInfo('Locked', 'Build up to 45% Fame first.');
            guardOnce('memoir', (d) => {
              const pay = Math.round(40_000 + d.fame * 6_000);
              d.cash += pay;
              d.fame = clamp(d.fame + 6);
              addLog(d, `I published my memoir and earned ${formatMoney(pay)}!`, 'milestone');
              toastInfo('Bestseller!', `My memoir earned ${formatMoney(pay)}.`, 'good');
            });
          }} />
        </div>
      ),
    };
  }

  if (route.type === 'social') {
    const platforms: Array<'InstaFrame' | 'TokClip' | 'CineTube'> = ['InstaFrame', 'TokClip', 'CineTube'];
    return {
      title: 'Social Media',
      body: (
        <div>
          {platforms.map((pf) => {
            const acc = s.socials.find((a) => a.platform === pf);
            if (!acc) {
              return (
                <SheetRow
                  key={pf}
                  icon="📱"
                  title={`Join ${pf}`}
                  subtitle="Create an account and grow an audience"
                  onClick={() =>
                    mutate((d) => {
                      d.socials.push({
                        platform: pf,
                        followers: rand(12, 80) + d.fame * 120,
                        verified: d.fame >= 60,
                        monetized: false,
                        postsThisYear: 0,
                      });
                      addLog(d, `I created a ${pf} account.`);
                    })
                  }
                />
              );
            }
            return (
              <div key={pf} className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">
                      {pf} {acc.verified ? '✓' : ''}
                    </div>
                    <div className="text-xs tabular-nums text-[var(--bb-soft)]">
                      {formatCompact(acc.followers)} followers {acc.monetized ? '· Monetized' : ''}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (acc.postsThisYear >= 3) return toastInfo('Posted Enough', 'Max 3 posts per platform each year.');
                        mutate((d) => {
                          const target = d.socials.find((a) => a.platform === pf);
                          if (!target) return;
                          target.postsThisYear += 1;
                          const viral = Math.random() < 0.22 + d.fame / 300;
                          const gained = viral
                            ? rand(1_500, 18_000) + d.fame * 450
                            : rand(40, 450) + d.fame * 60;
                          target.followers += gained;
                          if (viral) {
                            d.fame = clamp(d.fame + 3);
                            sfx.starburst();
                          }
                          addLog(d, viral ? `My ${pf} post went viral! (+${formatCompact(gained)} followers)` : `I posted on ${pf}. (+${formatCompact(gained)} followers)`);
                        });
                      }}
                      className="rounded-lg bg-[var(--bb-brand)] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Post
                    </button>
                    {!acc.monetized && acc.followers >= 5_000 && (
                      <button
                        type="button"
                        onClick={() =>
                          mutate((d) => {
                            const target = d.socials.find((a) => a.platform === pf);
                            if (target) target.monetized = true;
                            addLog(d, `I monetized my ${pf} account!`, 'milestone');
                          })
                        }
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Monetize
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ),
    };
  }

  if (route.type === 'love') {
    if (s.age < 18) {
      return {
        title: 'Love',
        body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Dating opens at age 18.</div>,
      };
    }
    const openDateCard = () => {
      const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
      const candidate = createNpc({
        name: `${pick(FIRST_NAMES[g])} ${pick(LAST_NAMES)}`,
        role: 'Partner',
        gender: g,
        rel: 65,
        fixedAge: Math.max(18, s.age + rand(-5, 6)),
        sinceAge: s.age,
      });
      notify({
        id: uid('pop'),
        kicker: 'Dating App',
        title: `${candidate.name}, ${candidate.fixedAge}`,
        body: `${candidate.jobTitle}\nNet worth: ${formatMoney(candidate.money)}`,
        meters: [
          { label: 'Looks', value: candidate.stats.Looks },
          { label: 'Smarts', value: candidate.stats.Smarts },
          { label: 'Craziness', value: candidate.stats.Craziness },
        ],
        buttons: [
          {
            label: 'Ask on a Date ($50)',
            variant: 'primary',
            onClick: () => {
              if (s.people.some((x) => x.role === 'Partner')) {
                return toastInfo('Already Taken', 'Break up with my current partner first.');
              }
              if (s.cash < 50) return toastInfo('Not enough cash', 'Need $50 for the date.', 'bad');
              mutate((d) => {
                d.cash -= 50;
              });
              if (Math.random() < 0.45 + s.looks / 220) {
                sfx.hookup(candidate.gender);
                mutate((d) => {
                  d.people.push(candidate);
                  addLog(d, `❤️ I started dating ${candidate.name}!`, 'love');
                });
                push({ type: 'npc', npcId: candidate.id });
              } else {
                toastInfo('No Match', `${candidate.name} declined.`, 'bad');
              }
            },
          },
          { label: 'Swipe Left (Next)', variant: 'secondary', onClick: openDateCard },
          { label: 'Close', variant: 'danger' },
        ],
      });
    };
    return {
      title: 'Love',
      body: (
        <div>
          <SheetRow icon="💘" title="Dating App" subtitle="Find a partner ($50 per date)" onClick={openDateCard} />
          <SheetRow
            icon="🔥"
            title="Hook Up"
            subtitle="Casual fling (Safe Sex & Fling tracking)"
            onClick={() => {
              if (hasBeenUsed(s, 'hookup')) return toastInfo('Already done', 'I have already done that this year.');
              const cand = randomFlingCandidate();
              launchHookUpFlow(s, cand, mutate, notify, 'hookup');
            }}
          />
          <SheetRow
            icon="🧒"
            title="Adopt a Child"
            subtitle={s.age < 21 ? 'From age 21' : '$5,000 adoption fee'}
            locked={s.age < 21}
            onClick={() => {
              if (s.age < 21) return;
              if (s.cash < 5_000) return toastInfo('Not enough cash', 'Adoption costs $5,000.', 'bad');
              const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
              const child = createNpc({
                name: `${pick(FIRST_NAMES[g])} ${s.lastName}`,
                role: 'Child',
                gender: g,
                rel: 85,
                bornAt: s.age - rand(0, 6),
              });
              mutate((d) => {
                d.cash -= 5_000;
                d.people.push(child);
                d.happiness = clamp(d.happiness + 14);
                addLog(d, `I adopted a child: ${child.name}!`, 'love');
              }, undefined, true);
              toastInfo('Welcome Home!', `I adopted ${child.name}.`, 'good');
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'mind') {
    const cost = (n: number) => (s.age < 18 ? 0 : n);
    return {
      title: 'Mind & Body',
      body: (
        <div>
          <SheetRow icon="🏋️" title="Go to the Gym" subtitle={`${s.age < 18 ? 'Free' : '$40'} · +5 Health, +3 Looks`} onClick={() => { if (s.cash < cost(40)) return toastInfo('Not enough cash', 'Need $40.', 'bad'); guardOnce('gym', (d) => { d.cash -= cost(40); d.health = clamp(d.health + 5); d.looks = clamp(d.looks + 3); d.happiness = clamp(d.happiness + 3); sfx.boost(); addLog(d, 'I crushed a workout at the gym.'); }); }} />
          <SheetRow icon="🧘" title="Meditate" subtitle="Free · +6 Happiness, +2 Smarts" onClick={() => guardOnce('med', (d) => { d.happiness = clamp(d.happiness + 6); d.smarts = clamp(d.smarts + 2); sfx.boost(); addLog(d, 'I took time to meditate and clear my head.'); })} />
          <SheetRow icon="📚" title="Read a Book" subtitle="Free · +4 Smarts" onClick={() => guardOnce('book', (d) => { d.smarts = clamp(d.smarts + 4); sfx.book(); addLog(d, 'I finished a great book.'); })} />
          <SheetRow icon="🛋️" title="See a Therapist" subtitle={`${s.age < 18 ? 'Free' : '$200'} · +14 Happiness`} onClick={() => { if (s.cash < cost(200)) return toastInfo('Not enough cash', 'Need $200.', 'bad'); guardOnce('therapist', (d) => { d.cash -= cost(200); d.happiness = clamp(d.happiness + 14); addLog(d, 'I had a grounding session with a therapist. (+14 Happiness)'); }); }} />
          {s.age >= 18 && (
            <SheetRow icon="✨" title="Cosmetic Procedure" subtitle="$6,500 · +10–18 Looks (tiny risk)" onClick={() => { if (s.cash < 6_500) return toastInfo('Not enough cash', 'Need $6,500.', 'bad'); guardOnce('surgery', (d) => { d.cash -= 6_500; if (Math.random() < 0.85) { const gain = rand(10, 18); d.looks = clamp(d.looks + gain); sfx.starburst(); addLog(d, `My cosmetic procedure went smoothly! (+${gain} Looks)`); toastInfo('Looks Great!', `+${gain} Looks.`, 'good'); } else { d.looks = clamp(d.looks - 10); d.health = clamp(d.health - 6); sfx.damage(d.gender); addLog(d, 'A cosmetic procedure went wrong.', 'bad'); toastInfo('Botched!', 'Lost 10 Looks and 6 Health.', 'bad'); } }); }} />
          )}
        </div>
      ),
    };
  }

  if (route.type === 'crime') {
    if (s.age < 18) return { title: 'Crime', body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Adults only.</div> };
    return {
      title: 'Crime',
      body: (
        <div>
          {CRIMES.map((cr) => {
            const odds = clamp(25 + (s.smarts + s.looks) / 4 + cr.mod * 100, 5, 90);
            return (
              <SheetRow
                key={cr.name}
                icon={cr.icon}
                title={cr.name}
                subtitle={`${odds}% success rate`}
                onClick={() =>
                  guardOnce(`crime_${cr.name}`, (d) => {
                    d.karma = clamp(d.karma - 10);
                    if (Math.random() * 100 < odds) {
                      const loot = rand(cr.minLoot, cr.maxLoot);
                      d.cash += loot;
                      d.happiness = clamp(d.happiness + 6);
                      sfx.coin();
                      addLog(d, `I got away with ${cr.name.toLowerCase()} and netted ${formatMoney(loot)}.`);
                      toastInfo('Got Away!', `Scored ${formatMoney(loot)}.`, 'good');
                    } else {
                      const yrs = rand(cr.jailMin, cr.jailMax);
                      const isSevere = cr.jailMax >= 6;
                      notify(
                        buildArrestPipelinePopup(s, cr.name, yrs, mutate, {
                          isSevere,
                          canBeLife: isSevere,
                          canBeDeath: isSevere && cr.name.toLowerCase().includes('murder'),
                        }),
                      );
                    }
                  })
                }
              />
            );
          })}
        </div>
      ),
    };
  }

  if (route.type === 'prison') {
    return {
      title: 'Prison Yard',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4 text-center">
            <h3 className="font-display text-lg font-bold">{s.jailYears} Year{s.jailYears === 1 ? '' : 's'} Remaining</h3>
          </div>
          <SheetRow icon="🏋️" title="Prison Gym" subtitle="+6 Health" onClick={() => guardOnce('pgym', (d) => { d.health = clamp(d.health + 6); sfx.boost(); addLog(d, 'I lifted weights in the prison yard.'); })} />
          <SheetRow icon="📚" title="Prison Library" subtitle="+5 Smarts" onClick={() => guardOnce('plib', (d) => { d.smarts = clamp(d.smarts + 5); sfx.book(); addLog(d, 'I read law books in the prison library.'); })} />
          <SheetRow icon="🏃" title="Attempt Escape" subtitle="Risky — adds years if caught" danger onClick={() => guardOnce('escape', (d) => {
            if (Math.random() < 0.25 + d.smarts / 350) {
              d.jailYears = 0;
              d.fame = clamp(d.fame + 8);
              sfx.bugleSuccess();
              addLog(d, 'I escaped from prison!', 'milestone');
              toastInfo('Escaped!', 'I slipped past the guards!', 'good');
              closeAll();
            } else {
              d.jailYears += 2;
              d.health = clamp(d.health - 10);
              sfx.cops();
              addLog(d, 'My escape failed. Two years were added to my sentence.', 'bad');
              toastInfo('Caught!', '+2 years added to sentence.', 'bad');
            }
          })} />
        </div>
      ),
    };
  }

  if (route.type === 'casino') {
    return {
      title: 'Casino & Lottery',
      body: (
        <div>
          <SheetRow
            icon="🎟️"
            title="Buy Lottery Ticket"
            subtitle="$20 · Jackpot $5m"
            onClick={() => {
              if (s.cash < 20) return toastInfo('Not enough cash', 'Need $20.', 'bad');
              mutate((d) => {
                d.cash -= 20;
                const roll = Math.random();
                if (roll < 0.004) {
                  d.cash += 5_000_000;
                  d.happiness = clamp(d.happiness + 30);
                  sfx.coin();
                  addLog(d, '🎉 I WON THE $5,000,000 LOTTERY!!', 'award');
                  toastInfo('JACKPOT!!', 'I won $5,000,000!', 'award');
                } else if (roll < 0.06) {
                  d.cash += 500;
                  sfx.coin();
                  addLog(d, 'I won $500 on a lottery ticket.');
                  toastInfo('Small Win', 'Won $500!', 'good');
                } else {
                  sfx.dice();
                  toastInfo('No Luck', 'Not a winning ticket.');
                }
              });
            }}
          />
          <SheetRow
            icon="🃏"
            title="High-Low Bet"
            subtitle="Wager cash (48% chance to double)"
            onClick={() => {
              const max = Math.min(50_000, Math.floor(s.cash));
              if (max < 50) return toastInfo('Not enough cash', 'Need at least $50 to bet.', 'bad');
              notify({
                id: uid('pop'),
                title: 'Place Wager',
                body: `Bank balance: ${formatMoney(s.cash)}`,
                slider: {
                  label: 'Wager',
                  min: 50,
                  max,
                  step: max >= 1_000 ? 100 : 50,
                  defaultValue: Math.min(500, max),
                  formatValue: formatMoney,
                  actionLabel: 'Bet',
                  onConfirm: (amt) => {
                    const won = Math.random() < 0.48;
                    const nextBets = (s.didThisYear.casinoBets ?? 0) + 1;
                    const preview = structuredClone(s);
                    const before = preview.illnesses.length;
                    const addPop =
                      nextBets >= 3
                        ? rollAddictionExposure(preview, 'Gambling', 'betting at the casino')
                        : null;
                    const newAddiction =
                      nextBets >= 3 && preview.illnesses.length > before
                        ? preview.illnesses[preview.illnesses.length - 1]
                        : null;
                    mutate((d) => {
                      d.didThisYear.casinoBets = (d.didThisYear.casinoBets ?? 0) + 1;
                      if (won) {
                        d.cash += amt;
                        sfx.coin();
                        addLog(d, `I won ${formatMoney(amt)} at the casino!`);
                      } else {
                        d.cash -= amt;
                        sfx.dice();
                        addLog(d, `I lost ${formatMoney(amt)} at the casino.`, 'bad');
                      }
                      if (newAddiction && !d.illnesses.some((i) => i.name === newAddiction.name)) {
                        d.illnesses.push({ ...newAddiction });
                        addLog(d, 'I developed a gambling addiction after betting at the casino.', 'bad');
                      }
                    });
                    if (won) toastInfo('Winner!', `+${formatMoney(amt)}!`, 'good');
                    else toastInfo('Lost', `-${formatMoney(amt)}.`, 'bad');
                    if (addPop) notify(addPop);
                  },
                },
              });
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'emigrate') {
    return {
      title: 'Emigrate',
      body: (
        <div>
          {COUNTRIES.filter((c) => c.name !== s.country).map((c) => (
            <SheetRow
              key={c.name}
              icon={c.flag}
              title={c.name}
              subtitle={`Tax rate ${Math.round(c.taxRate * 100)}%`}
              rightText="$3,500"
              onClick={() => {
                if (s.age < 18) return toastInfo('Too young', 'Must be 18 to emigrate.');
                if (s.cash < 3_500) return toastInfo('Not enough cash', 'Moving costs $3,500.', 'bad');
                mutate((d) => {
                  d.cash -= 3_500;
                  d.country = c.name;
                  d.city = pick(c.cities);
                  d.work = null;
                  addLog(d, `✈️ I emigrated to ${d.city}, ${c.name} ${c.flag}!`, 'milestone');
                });
                sfx.plane();
                toastInfo('Moved!', `Welcome to ${c.name}!`, 'good');
                closeAll();
              }}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'salon') {
    return {
      title: 'Salon & Spa',
      body: (
        <div>
          <SheetRow icon="💇" title="Fresh Haircut" subtitle="Free · +4 Looks" onClick={() => guardOnce('haircut', (d) => { d.looks = clamp(d.looks + 4); addLog(d, 'I got a fresh haircut.'); })} />
          <SheetRow icon="💆" title="Spa Day" subtitle={`${s.age < 18 ? 'Free' : '$500'} · +10 Happiness, +4 Health`} onClick={() => { const c = s.age < 18 ? 0 : 500; if (s.cash < c) return toastInfo('Not enough cash', 'Need $500.', 'bad'); guardOnce('spa', (d) => { d.cash -= c; d.happiness = clamp(d.happiness + 10); d.health = clamp(d.health + 4); addLog(d, 'I melted into a massage chair at the spa.'); }); }} />
        </div>
      ),
    };
  }

  if (route.type === 'outdoor') {
    return {
      title: 'Outdoor',
      body: (
        <div>
          <SheetRow
            icon="🥾"
            title="Long Walk"
            subtitle="+5 Health, +4 Happiness"
            onClick={() => {
              const wildPop = rollWildAnimalEncounterPopup(s, mutate, true);
              if (wildPop) {
                notify(wildPop);
                return;
              }
              const preview = structuredClone(s);
              const before = preview.illnesses.length;
              const bitePop = Math.random() < 0.03 ? rollAnimalExposure(preview, 0.15) : null;
              const gotDisease =
                preview.illnesses.length > before
                  ? preview.illnesses[preview.illnesses.length - 1].name
                  : null;
              guardOnce('walk', (d) => {
                d.health = clamp(d.health + 5);
                d.happiness = clamp(d.happiness + 4);
                addLog(d, 'I got pleasantly lost on a long walk.');
                if (bitePop) {
                  addLog(d, 'A wild animal bit me on the trail!', 'bad');
                  if (gotDisease && !d.illnesses.some((i) => i.name === gotDisease)) {
                    d.illnesses.push({ name: gotDisease, severity: 5, yearsActive: 0 });
                    addLog(d, `I have been diagnosed with ${gotDisease}.`, 'bad');
                  }
                }
              });
              if (bitePop) notify(bitePop);
            }}
          />
          <SheetRow icon="🎣" title="Fishing" subtitle="+6 Happiness" onClick={() => guardOnce('fish', (d) => { d.happiness = clamp(d.happiness + 6); addLog(d, 'I went fishing and caught one impressive boot.'); })} />
        </div>
      ),
    };
  }

  if (route.type === 'luxury') {
    if (s.age < 18) return { title: 'Luxury', body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Come back as an adult.</div> };
    return {
      title: 'Luxury',
      body: (
        <div>
          <SheetRow icon="🛩️" title="Private Jet Escape" subtitle="+20 Happiness, +3 Fame" rightText="$80,000" onClick={() => { if (s.cash < 80_000) return toastInfo('Not enough cash', 'Need $80,000.', 'bad'); guardOnce('jet', (d) => { d.cash -= 80_000; d.happiness = clamp(d.happiness + 20); d.fame = clamp(d.fame + 3); addLog(d, 'I flew somewhere sunny on a private jet.'); }); }} />
          <SheetRow
            icon="✈️"
            title="International Vacation"
            subtitle="+12 Happiness, +3 Health (travel event chance)"
            rightText="$2,500"
            onClick={() => {
              if (s.cash < 2_500) return toastInfo('Not enough cash', 'Need $2,500.', 'bad');
              const tripPop = rollTravelEventPopup(s, 'vacation', mutate);
              const preview = structuredClone(s);
              const before = preview.illnesses.length;
              const travelIll = !tripPop ? rollTravelExposure(preview) : null;
              const gotDisease =
                preview.illnesses.length > before
                  ? preview.illnesses[preview.illnesses.length - 1].name
                  : null;
              guardOnce('intl_vacay', (d) => {
                d.cash -= 2_500;
                d.totalTripsTaken = (d.totalTripsTaken ?? 0) + 1;
                d.happiness = clamp(d.happiness + 12);
                d.health = clamp(d.health + 3);
                addLog(d, 'I went on an exciting international vacation.');
                if (gotDisease && !d.illnesses.some((i) => i.name === gotDisease)) {
                  d.illnesses.push({ name: gotDisease, severity: 5, yearsActive: 0 });
                  addLog(d, `I have been diagnosed with ${gotDisease}.`, 'bad');
                }
              });
              if (tripPop) notify(tripPop);
              else if (travelIll) notify(travelIll);
            }}
          />
          <SheetRow
            icon="🚢"
            title="Book a Cruise"
            subtitle="+14 Happiness, +4 Health (cruise event chance)"
            rightText="$4,500"
            onClick={() => {
              if (s.cash < 4_500) return toastInfo('Not enough cash', 'Need $4,500.', 'bad');
              const cruisePop = rollTravelEventPopup(s, 'cruise', mutate);
              guardOnce('cruise', (d) => {
                d.cash -= 4_500;
                d.totalTripsTaken = (d.totalTripsTaken ?? 0) + 1;
                d.happiness = clamp(d.happiness + 14);
                d.health = clamp(d.health + 4);
                addLog(d, 'I booked a relaxing ocean cruise vacation.');
              });
              if (cruisePop) notify(cruisePop);
            }}
          />
          <SheetRow
            icon="🏝️"
            title="World Vacation"
            subtitle="+15 Happiness, +5 Health (travel event & illness risk)"
            rightText="$12,000"
            onClick={() => {
              if (s.cash < 12_000) return toastInfo('Not enough cash', 'Need $12,000.', 'bad');
              const tripPop = rollTravelEventPopup(s, 'vacation', mutate);
              const preview = structuredClone(s);
              const before = preview.illnesses.length;
              const travelIll = rollTravelExposure(preview);
              const gotDisease =
                preview.illnesses.length > before
                  ? preview.illnesses[preview.illnesses.length - 1].name
                  : null;
              guardOnce('vacay', (d) => {
                d.cash -= 12_000;
                d.totalTripsTaken = (d.totalTripsTaken ?? 0) + 1;
                d.happiness = clamp(d.happiness + 15);
                d.health = clamp(d.health + 5);
                addLog(d, 'I took an unforgettable vacation abroad.');
                if (gotDisease && !d.illnesses.some((i) => i.name === gotDisease)) {
                  d.illnesses.push({ name: gotDisease, severity: 5, yearsActive: 0 });
                  addLog(d, `I have been diagnosed with ${gotDisease}.`, 'bad');
                }
              });
              if (tripPop) notify(tripPop);
              else if (travelIll) notify(travelIll);
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'avatar') {
    const labels: Record<keyof typeof AVATAR_OPTIONS, string> = {
      skin: 'Skin tone',
      hair: 'Hair style',
      colour: 'Hair colour',
      eyes: 'Eye colour',
      mouth: 'Mouth',
      extra: 'Extra',
    };
    return {
      title: 'Customize Look',
      body: (
        <div>
          <div className="flex justify-center border-b border-[var(--bb-line)] bg-[var(--bb-surface)] py-6">
            <AvatarSvg avatar={s.avatar} age={s.age} className="h-32 w-32" />
          </div>
          {(Object.keys(AVATAR_OPTIONS) as Array<keyof typeof AVATAR_OPTIONS>).map((k) => (
            <SheetRow
              key={k}
              title={labels[k]}
              subtitle="Tap to cycle"
              onClick={() =>
                mutate((d) => {
                  d.avatar[k] = (d.avatar[k] + 1) % AVATAR_OPTIONS[k].length;
                })
              }
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'profile') {
    return {
      title: s.name,
      body: (
        <PlayerProfileView
          s={s}
          onEditAvatar={() => push({ type: 'avatar' })}
          onEditStats={() =>
            ctx.notify({
              id: uid('gm'),
              title: `Edit ${s.name}`,
              body: 'Slide your stats to whatever you want.',
              godModeTarget: { kind: 'player' },
            })
          }
          onOpenAssets={() => push({ type: 'assets' })}
          onOpenHeirlooms={() => push({ type: 'heirlooms' })}
        />
      ),
    };
  }

  if (route.type === 'challenges') {
    return {
      title: 'Challenges & World',
      body: (
        <div>
          <SheetSection title="Active & Classic Challenges" />
          <div className="space-y-3 bg-[var(--bb-surface-alt)] p-3">
            {CHALLENGES.map((ch) => {
              const prog = getChallengeProgress(ch, s);
              return (
                <div
                  key={ch.id}
                  className="overflow-hidden rounded-xl border border-[var(--bb-line)] bg-[var(--bb-surface)] p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[#005aa8] dark:text-sky-300">
                        {ch.subtitle}
                      </div>
                      <h3 className="font-display text-base font-extrabold">
                        {ch.icon} {ch.title}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-extrabold ${
                        prog.done
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                          : 'bg-sky-100 text-[#005aa8] dark:bg-sky-900/40 dark:text-sky-300'
                      }`}
                    >
                      {prog.completed}/{prog.total}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {ch.requirements.map((req) => {
                      const ok = req.check(s);
                      return (
                        <div key={req.id} className="flex items-center gap-2 text-xs">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white ${
                              ok ? 'bg-[#099e16]' : 'bg-slate-300 dark:bg-slate-600'
                            }`}
                          >
                            {ok ? '✓' : ''}
                          </span>
                          <span className={ok ? 'font-semibold text-[var(--bb-ink)]' : 'text-[var(--bb-soft)]'}>
                            {req.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <SheetSection title="Global Snapshot" />
          <SheetRow icon="🪦" title="Past Lives Recorded" subtitle="Open Cemetery" rightText={`${meta.cemetery.length}`} onClick={() => push({ type: 'cemetery' })} />
          <SheetRow icon="🎗️" title="Ribbons Unlocked" subtitle="View collection" rightText={`${meta.ribbons.length}/${ALL_RIBBONS.length}`} onClick={() => push({ type: 'ribbons' })} />
          <SheetRow icon="💵" title="Current Net Worth" subtitle={s.country} rightText={formatMoney(calcNetWorth(s))} onClick={() => push({ type: 'assets' })} />
        </div>
      ),
    };
  }

  if (route.type === 'heirlooms') {
    const heirlooms = s.heirlooms ?? [];
    return {
      title: 'Heirlooms',
      body:
        heirlooms.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
            No family heirlooms yet. Tap the yellow <strong>New Heirloom!</strong> banner on the main screen whenever one appears.
          </div>
        ) : (
          <div>
            <SheetSection title={`Collection (${heirlooms.length})`} />
            {heirlooms.map((h) => (
              <SheetRow
                key={h.id}
                icon={h.icon}
                title={h.name}
                subtitle={`${h.rarity} · ${h.ageYears} yrs old · Condition ${h.condition}%`}
                rightText={formatMoney(h.value)}
                onClick={() => push({ type: 'heirloomDetail', heirloomId: h.id })}
              />
            ))}
          </div>
        ),
    };
  }

  if (route.type === 'heirloomDetail') {
    const item = (s.heirlooms ?? []).find((h) => h.id === route.heirloomId);
    if (!item) {
      return {
        title: 'Heirloom',
        body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">This heirloom is no longer in your collection.</div>,
      };
    }
    const refurbishCost = Math.max(50, Math.round(item.value * 0.15));
    return {
      title: item.name,
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-5 text-center">
            <div className="text-5xl">{item.icon}</div>
            <h3 className="font-display mt-2 text-lg font-extrabold">{item.name}</h3>
            <div className={`text-xs font-bold uppercase tracking-wide ${rarityColorClass(item.rarity)}`}>
              {item.rarity}
            </div>
            <div className="mt-2 font-display text-xl font-extrabold text-[#005aa8] dark:text-sky-300">
              {formatMoney(item.value)}
            </div>
            <div className="mt-3 px-4">
              <StatBar label="✨ Condition" value={item.condition} />
            </div>
          </div>
          <SheetSection title="Actions" />
          <SheetRow
            icon="🎲"
            title="Play With It"
            subtitle={item.playedThisYear ? 'Already enjoyed this year' : 'Boost happiness'}
            locked={!!item.playedThisYear}
            onClick={() => {
              if (item.playedThisYear) return;
              sfx.dice();
              mutate((d) => {
                const h = d.heirlooms?.find((x) => x.id === item.id);
                if (!h) return;
                h.playedThisYear = true;
                h.condition = clamp(h.condition - rand(1, 5));
                d.happiness = clamp(d.happiness + rand(6, 14));
                addLog(d, `${h.icon} I spent some time admiring and playing with my ${h.name}.`);
              });
              ctx.toastInfo('Played With Heirloom', `I had a wonderful time with my ${item.name}!`, 'good');
            }}
          />
          <SheetRow
            icon="🛠️"
            title="Refurbish"
            subtitle={`Restore condition & increase value (${formatMoney(refurbishCost)})`}
            locked={s.cash < refurbishCost || item.condition >= 98}
            onClick={() => {
              if (s.cash < refurbishCost || item.condition >= 98) return;
              sfx.boost();
              mutate((d) => {
                const h = d.heirlooms?.find((x) => x.id === item.id);
                if (!h || d.cash < refurbishCost) return;
                d.cash -= refurbishCost;
                h.condition = 100;
                h.refurbished = true;
                h.value = Math.round(h.value * 1.25);
                addLog(d, `I paid ${formatMoney(refurbishCost)} to professionally refurbish my ${h.name}.`);
              });
              ctx.toastInfo('Refurbished!', `My ${item.name} looks brand new and rose in value.`, 'good');
            }}
          />
          <SheetRow
            icon="🎗️"
            title="Donate to Charity"
            subtitle="Boost karma & happiness"
            onClick={() => {
              mutate((d) => {
                d.heirlooms = (d.heirlooms ?? []).filter((x) => x.id !== item.id);
                d.karma = clamp(d.karma + rand(8, 16));
                d.happiness = clamp(d.happiness + 6);
                addLog(d, `I donated my ${item.name} (${formatMoney(item.value)}) to charity.`);
              });
              ctx.pop();
              ctx.toastInfo('Donated', `I donated my ${item.name} to a museum/charity. (+Karma)`, 'good');
            }}
          />
          <SheetRow
            icon="💵"
            title="Sell"
            subtitle={`Receive ${formatMoney(item.value)} immediately`}
            onClick={() => {
              sfx.coin();
              mutate((d) => {
                d.heirlooms = (d.heirlooms ?? []).filter((x) => x.id !== item.id);
                d.cash += item.value;
                addLog(d, `I sold my ${item.name} for ${formatMoney(item.value)}.`, 'milestone');
              });
              ctx.pop();
              ctx.toastInfo('Sold!', `I sold my ${item.name} for ${formatMoney(item.value)}.`, 'good');
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'menu') {
    return {
      title: 'Menu',
      body: (
        <div>
          <SheetSection title="Current Life" />
          <SheetRow icon="🪪" title="Character Profile" subtitle={`${s.name} · Age ${s.age}`} onClick={() => push({ type: 'profile' })} />
          <SheetRow icon="🏆" title="Challenges" subtitle="Track live goals & rewards" onClick={() => push({ type: 'challenges' })} />
          <SheetRow icon="🏺" title="Heirlooms" subtitle={`${(s.heirlooms ?? []).length} collected`} onClick={() => push({ type: 'heirlooms' })} />
          <SheetSection title="Lives & History" />
          <SheetRow icon="🧬" title="Custom Life" subtitle="Choose name, country, stats & cash" onClick={() => push({ type: 'customLife' })} />
          <SheetRow icon="🎲" title="Start Random New Life" subtitle="Wipes the current life" onClick={() => ctx.onStartNewLife(false)} />
          <SheetRow icon="🪦" title="Cemetery" subtitle={`${meta.cemetery.length} past lives`} onClick={() => push({ type: 'cemetery' })} />
          <SheetRow icon="🎗️" title="Ribbons" subtitle={`${meta.ribbons.length} / ${ALL_RIBBONS.length} earned`} onClick={() => push({ type: 'ribbons' })} />
          <SheetSection title="Settings" />
          <SheetRow icon={ctx.darkMode ? '☀️' : '🌙'} title="Appearance" subtitle={ctx.darkMode ? 'Dark mode' : 'Light mode'} onClick={ctx.onToggleDark} />
          <SheetRow icon={s.muted ? '🔇' : '🔊'} title="Sound Effects" subtitle={s.muted ? 'Muted' : 'On'} onClick={() => mutate((d) => { d.muted = !d.muted; })} />
          <SheetRow
            icon="✨"
            title="God Mode"
            subtitle={s.godMode ? 'Enabled — edit self & NPCs' : 'Off — tap to enable'}
            onClick={() => mutate((d) => { d.godMode = !d.godMode; })}
          />
        </div>
      ),
    };
  }

  if (route.type === 'customLife') {
    return {
      title: 'Custom Life',
      body: <CustomLifeForm onSubmit={onCreateCustomLife} />,
    };
  }

  if (route.type === 'cemetery') {
    return {
      title: 'Cemetery',
      body: meta.cemetery.length === 0 ? (
        <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
          No past lives recorded yet. Complete a life to see it remembered here.
        </div>
      ) : (
        <div className="divide-y divide-[var(--bb-line)] bg-[var(--bb-surface)]">
          {meta.cemetery.map((c) => (
            <div key={c.id} className="px-4 py-3.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">
                    {c.name} <span className="text-xs font-normal text-[var(--bb-soft)]">(Gen {c.generation})</span>
                  </div>
                  <div className="text-xs text-[var(--bb-soft)]">
                    Age {c.age} · {c.country} · {c.deathCause}
                  </div>
                  <div className="mt-1 text-xs text-[var(--bb-ink)]">
                    {c.peak} · {formatMoney(c.netWorth)} · {c.children} child{c.children === 1 ? '' : 'ren'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-sm font-bold text-amber-600 dark:text-amber-400">
                    {c.ribbon}
                  </div>
                  <div className="text-xs tabular-nums text-[var(--bb-soft)]">{c.rating}/100</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'ribbons') {
    return {
      title: 'Ribbons',
      body: (
        <div className="divide-y divide-[var(--bb-line)] bg-[var(--bb-surface)]">
          {ALL_RIBBONS.map((r) => {
            const owned = meta.ribbons.includes(r.name);
            return (
              <div key={r.name} className={`flex items-center justify-between px-4 py-3.5 ${owned ? '' : 'opacity-45'}`}>
                <div>
                  <div className="font-semibold">{owned ? '🎗️ ' : ''}{r.name}</div>
                  <div className="text-xs text-[var(--bb-soft)]">{r.desc}</div>
                </div>
                <span className="text-xs font-semibold">{owned ? 'Earned' : 'Locked'}</span>
              </div>
            );
          })}
        </div>
      ),
    };
  }

  return null;
}
