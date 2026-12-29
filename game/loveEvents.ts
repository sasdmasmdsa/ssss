import { sfx } from './audio';
import { FIRST_NAMES, LAST_NAMES } from './data';
import { rollStiExposure } from './diseaseSystem';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { clamp, npcAgeOf, npcLabel, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

const firstNameOf = (name: string) => name.split(' ')[0] || name;

function isOppositeSex(a: Gender, b: Gender): boolean {
  return a !== b;
}

function getFemaleAgeForCouple(player: CharacterState, partner: NPC): number | null {
  if (!isOppositeSex(player.gender, partner.gender)) return null;
  if (player.gender === 'F') return player.age;
  return npcAgeOf(partner, player.age);
}

/**
 * 2. Pregnancy & Overruled (🤰 Pregnancy → 🤰 No Baby)
 * Shared by annual age-up checks and immediate Make Love / Hook Up / Booty Call triggers.
 */
export function buildPregnancyPopup(
  s: CharacterState,
  partner: { id?: string; name: string; role: string; gender: Gender; married?: boolean; rel: number; craziness: number; willpower: number },
  onMutate: MutateFn,
): PopupRequest {
  const fn = firstNameOf(partner.name);
  const relWord = partner.role === 'Fling' ? 'fling' : partner.role === 'Partner' ? (partner.married ? 'spouse' : 'partner') : partner.role.toLowerCase();
  const isPlayerFemale = s.gender === 'F';

  const body = isPlayerFemale
    ? `You are pregnant with ${fn}’s baby! What will you do?`
    : `Your ${relWord}, ${fn}, is pregnant with your baby! What will you do?`;

  const applyOutcome = (wantedKeep: boolean) => {
    const craziness = partner.craziness;
    const willpower = partner.willpower;
    // Higher chance of overruling if unmarried, low rel, or high partner Willpower/Craziness
    const baseOverrule = wantedKeep ? 0.16 : 0.22;
    const relFactor = partner.rel < 40 ? 0.12 : partner.rel > 80 ? -0.06 : 0;
    const statFactor = (craziness + willpower - 100) / 600;
    const marriedFactor = partner.married ? -0.06 : 0.04;
    const overruleOdds = clamp(Math.round((baseOverrule + relFactor + statFactor + marriedFactor) * 100), 10, 45) / 100;
    const overruled = Math.random() < overruleOdds;

    const finalKeep = overruled ? !wantedKeep : wantedKeep;

    const ensurePartner = (draft: CharacterState): NPC | undefined => {
      if (partner.id) return draft.people.find((p) => p.id === partner.id);
      return undefined;
    };

    const resultPopup: PopupRequest = overruled
      ? {
          id: uid('preg_over'),
          kicker: 'Overruled',
          title: '🤰 No Baby',
          tone: 'bad',
          body: finalKeep
            ? `${fn} overruled you and decided to keep the baby!`
            : `${fn} overruled you and decided not to keep the baby!`,
          dismissLabel: 'Overruled',
        }
      : {
          id: uid('preg_res'),
          kicker: wantedKeep
            ? pick(['Oh ok wow', 'Baby on the way!'])
            : pick(['Family planner', 'Not ready for that', 'Pro-choice', "Women's rights"]),
          title: finalKeep ? '🤰 Baby on the Way!' : '🤰 No Baby',
          tone: finalKeep ? 'good' : 'default',
          body: finalKeep
            ? isPlayerFemale
              ? `I am pregnant with ${fn}’s baby!`
              : `${fn} is pregnant with my baby!`
            : 'You decided not to keep the baby.',
          dismissLabel: 'OK',
        };

    onMutate(
      (d) => {
        const npc = ensurePartner(d);
        if (finalKeep) {
          if (npc) {
            npc.expecting = true;
          } else {
            // Casual fling pregnancy — record them as a Fling so the baby delivers next year!
            const fling = createNpc({
              name: partner.name,
              role: 'Fling',
              gender: partner.gender,
              rel: clamp(partner.rel),
              fixedAge: Math.max(18, d.age + rand(-4, 5)),
              sinceAge: d.age,
            });
            fling.expecting = true;
            d.people.push(fling);
          }
        } else if (npc) {
          npc.expecting = false;
        }

        if (overruled) {
          if (finalKeep) {
            // Forced to keep
            if (npc) npc.rel = clamp(npc.rel - rand(25, 40));
            d.happiness = clamp(d.happiness - rand(12, 20));
            addLog(
              d,
              isPlayerFemale
                ? `I am pregnant with ${fn}’s baby! I didn't want to keep it, but ${fn} decided to keep it!`
                : `${fn} is pregnant with my baby! I didn't want to keep it, but ${fn} decided to keep it!`,
              'bad',
            );
          } else {
            // Forced not to keep
            if (npc) npc.rel = clamp(npc.rel - rand(30, 50));
            d.happiness = clamp(d.happiness - rand(20, 30));
            addLog(
              d,
              isPlayerFemale
                ? `I was pregnant with ${fn}’s baby! I wanted to keep the baby, but ${fn} decided not to keep it!`
                : `${fn} was pregnant with my baby! I wanted to keep the baby, but ${fn} decided not to keep it!`,
              'bad',
            );
          }
        } else if (finalKeep) {
          d.happiness = clamp(d.happiness + rand(15, 25));
          if (npc) npc.rel = clamp(npc.rel + rand(6, 12));
          addLog(
            d,
            isPlayerFemale ? `I am pregnant with ${fn}’s baby!` : `${fn} is pregnant with my baby!`,
            'love',
          );
        } else {
          if (npc) npc.rel = clamp(npc.rel - rand(10, 20));
          d.karma = clamp(d.karma - 5);
          addLog(d, `I decided not to keep ${fn}’s baby.`);
        }
      },
      [resultPopup],
      finalKeep && !overruled,
    );
  };

  return {
    id: uid('preg'),
    kicker: 'Pregnancy',
    title: '🤰 Pregnancy',
    body,
    buttons: [
      { label: 'Keep the baby', variant: 'primary', onClick: () => applyOutcome(true) },
      { label: "Don't keep the baby", variant: 'secondary', onClick: () => applyOutcome(false) },
    ],
  };
}

/**
 * 1. Premarital Relations (🍒 Relationship Progression Gate)
 * Fires ~40–60%/yr for unmarried adult Partners who haven't unlocked intimacy yet.
 */
export function buildPremaritalRelationsPopup(
  partner: NPC,
  onMutate: MutateFn,
): PopupRequest {
  const fn = firstNameOf(partner.name);

  return {
    id: uid('premarital'),
    kicker: 'Premarital Relations',
    title: '🍒 Premarital Relations',
    body: `Your partner, ${fn}, says they want to take your relationship to the next level and begin making love. How will you react?`,
    buttons: [
      {
        label: "Let's do it",
        variant: 'primary',
        onClick: () => {
          const tagline = pick(['Down and dirty', 'Just do it', 'Woohoo!']);
          onMutate(
            (d) => {
              const npc = d.people.find((p) => p.id === partner.id);
              if (!npc) return;
              npc.intimacyUnlocked = true;
              npc.rel = clamp(npc.rel + rand(15, 25));
              d.happiness = clamp(d.happiness + rand(10, 15));
              addLog(d, `${fn} asked me if we can start making love. I told them that I am cool with that.`, 'love');
            },
            [
              {
                id: uid('prem_ok'),
                kicker: tagline,
                title: '🍒 Next Level',
                tone: 'good',
                body: `You told your partner, ${fn}, that you are ready to take your relationship to the next level.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'They need to wait until marriage',
        variant: 'secondary',
        onClick: () => {
          const craziness = partner.stats.Craziness;
          const relig = partner.stats.Religiousness;
          const roll = Math.random();
          // High religiousness increases respect; high craziness increases slammed-door breakup risk
          const respectCutoff = clamp(Math.round(38 + (relig - 50) * 0.35 + (partner.rel - 50) * 0.2), 15, 70) / 100;
          const angryCutoff = respectCutoff + clamp(Math.round(36 - (craziness - 50) * 0.25), 15, 45) / 100;

          if (roll < respectCutoff) {
            onMutate(
              (d) => {
                addLog(d, `I told ${fn} they need to wait until marriage. They said they understood and respect my position.`);
              },
              [
                {
                  id: uid('prem_wait'),
                  kicker: 'Respected',
                  title: '🍒 Waiting for Marriage',
                  tone: 'good',
                  body: `You told your partner that they need to wait until marriage. They said they understood and respect your position.`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else if (roll < angryCutoff) {
            const msg = pick([
              'They said they understood but left crying.',
              'They shook their head and walked out of the room.',
            ]);
            onMutate(
              (d) => {
                const npc = d.people.find((p) => p.id === partner.id);
                if (npc) npc.rel = clamp(npc.rel - rand(15, 25));
                d.happiness = clamp(d.happiness - 5);
                addLog(d, `I told ${fn} they need to wait until marriage. ${msg}`, 'bad');
              },
              [
                {
                  id: uid('prem_cry'),
                  kicker: 'Upset',
                  title: '🍒 Waiting for Marriage',
                  tone: 'bad',
                  body: `You told your partner that they need to wait until marriage. ${msg}`,
                  dismissLabel: 'OK',
                },
              ],
            );
          } else {
            const brokeUp = Math.random() < (craziness > 70 ? 0.38 : 0.22);
            onMutate(
              (d) => {
                const npc = d.people.find((p) => p.id === partner.id);
                if (npc) {
                  npc.rel = clamp(npc.rel - rand(35, 50));
                  if (brokeUp) {
                    npc.role = 'Ex';
                    npc.engaged = false;
                  }
                }
                d.happiness = clamp(d.happiness - 12);
                addLog(
                  d,
                  `I told ${fn} they need to wait until marriage. They walked out of the room and slammed the door on me.${brokeUp ? ' We broke up!' : ''}`,
                  'bad',
                );
              },
              [
                {
                  id: uid('prem_slam'),
                  kicker: brokeUp ? 'Breakup' : 'Walked Out',
                  title: '🍒 Door Slammed',
                  tone: 'bad',
                  body: `You told your partner that they need to wait until marriage. They walked out of the room and slammed the door on you.${brokeUp ? `\n\n${fn} broke up with you.` : ''}`,
                  dismissLabel: 'Ouch',
                },
              ],
            );
          }
        },
      },
      {
        label: 'Hmmm, not yet',
        variant: 'secondary',
        onClick: () => {
          onMutate(
            (d) => {
              const npc = d.people.find((p) => p.id === partner.id);
              if (npc) npc.rel = clamp(npc.rel - rand(5, 10));
              addLog(d, `I told ${fn} I wasn't quite ready to take things to the next level yet.`);
            },
          );
        },
      },
    ],
  };
}

export function rollPremaritalRelationsPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 18) return null;
  const partner = s.people.find(
    (p) => p.role === 'Partner' && !p.married && !p.intimacyUnlocked && npcAgeOf(p, s.age) >= 18,
  );
  if (!partner) return null;
  if (Math.random() > 0.5) return null;
  return buildPremaritalRelationsPopup(partner, onMutate);
}

/**
 * Annual pregnancy roll for adult partners with unlocked intimacy or marriage.
 */
export function rollAnnualPregnancyPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 18 || s.infertile) return null;
  const partner = s.people.find(
    (p) => p.role === 'Partner' && !p.expecting && (p.married || p.intimacyUnlocked),
  );
  if (!partner) return null;
  const femAge = getFemaleAgeForCouple(s, partner);
  if (femAge == null || femAge < 18 || femAge > 50) return null;

  let odds = 0;
  if (partner.birthControl) {
    odds = 0.02; // 1–3% contraceptive failure
  } else if (femAge <= 35) {
    odds = 0.28; // 25–40%
  } else if (femAge <= 44) {
    odds = 0.09; // 5–12%
  } else {
    odds = 0.008; // <1% at 45–50
  }

  if (Math.random() >= odds) return null;
  return buildPregnancyPopup(
    s,
    {
      id: partner.id,
      name: partner.name,
      role: npcLabel(partner),
      gender: partner.gender,
      married: partner.married,
      rel: partner.rel,
      craziness: partner.stats.Craziness,
      willpower: partner.stats.Willpower,
    },
    onMutate,
  );
}

/**
 * 3. Hook Up (🖤) & Safe Sex (⛑️ Dual Variants + Female Same-Sex Exemption)
 */
export function launchHookUpFlow(
  s: CharacterState,
  target: { name: string; gender: Gender; existingFlingId?: string },
  mutate: MutateFn,
  notify: (p: PopupRequest) => void,
  markKey?: string,
) {
  const fn = firstNameOf(target.name);
  const craziness = rand(25, 90);
  const willpower = rand(25, 85);

  const finishEncounter = (protectedSex: boolean, journalOverride?: string) => {
    sfx.hookup(target.gender, s.muted);
    const isOpposite = isOppositeSex(s.gender, target.gender);
    const protectionFailed = protectedSex && Math.random() < 0.02;
    const femaleSameSex = s.gender === 'F' && target.gender === 'F';
    const preview = structuredClone(s);
    let followPop: PopupRequest | null = null;
    let pregCandidate = false;
    let stiName: string | null = null;

    if ((!protectedSex || protectionFailed) && !femaleSameSex) {
      const beforeCount = preview.illnesses.length;
      followPop = rollStiExposure(preview);
      if (preview.illnesses.length > beforeCount) {
        stiName = preview.illnesses[preview.illnesses.length - 1].name;
      }
      if (!s.infertile && isOpposite && Math.random() < 0.28) {
        pregCandidate = true;
      }
    } else if (femaleSameSex && Math.random() < 0.03) {
      const beforeCount = preview.illnesses.length;
      followPop = rollStiExposure(preview);
      if (preview.illnesses.length > beforeCount) {
        stiName = preview.illnesses[preview.illnesses.length - 1].name;
      }
    }

    mutate((d) => {
      if (markKey) {
        d.didThisYear[markKey] = (d.didThisYear[markKey] ?? 0) + 1;
      }
      d.happiness = clamp(d.happiness + rand(8, 15));

      if (journalOverride) {
        addLog(d, journalOverride, 'love');
      } else if (protectedSex) {
        addLog(d, 'I practiced safe sex.', 'love');
      } else if (!(d.gender === 'F' && target.gender === 'F')) {
        addLog(d, 'I practiced unsafe sex.', 'love');
      } else {
        addLog(d, `I hooked up with ${target.name}.`, 'love');
      }

      if (!target.existingFlingId && !d.people.some((p) => p.name === target.name && p.role === 'Fling')) {
        const fling = createNpc({
          name: target.name,
          role: 'Fling',
          gender: target.gender,
          rel: rand(52, 78),
          fixedAge: Math.max(18, d.age + rand(-5, 6)),
          sinceAge: d.age,
        });
        d.people.push(fling);
      } else if (target.existingFlingId) {
        const f = d.people.find((p) => p.id === target.existingFlingId);
        if (f) f.rel = clamp(f.rel + rand(15, 25));
      }

      if (stiName && !d.illnesses.some((i) => i.name === stiName)) {
        d.illnesses.push({ name: stiName, severity: 4, yearsActive: 0 });
        addLog(d, `I have been diagnosed with ${stiName}.`, 'bad');
      }
    });

    if (followPop) {
      notify(followPop);
    } else if (pregCandidate) {
      notify(
        buildPregnancyPopup(
          s,
          {
            id: target.existingFlingId,
            name: target.name,
            role: 'Fling',
            gender: target.gender,
            rel: 55,
            craziness,
            willpower,
          },
          mutate,
        ),
      );
    } else {
      notify({
        id: uid('hook_done'),
        kicker: protectedSex ? 'Safe Sex' : 'Hook Up',
        title: `🖤 ${fn}`,
        tone: 'good',
        body: journalOverride
          ? journalOverride
          : protectedSex
            ? 'Things went great and you practiced safe sex.'
            : `You had a wild night with ${fn}.`,
        dismissLabel: 'OK',
      });
    }
  };

  const openSafeSex = () => {
    // Explicit female same-sex exemption from the spec!
    if (s.gender === 'F' && target.gender === 'F') {
      finishEncounter(false);
      return;
    }

    // Variant A (rely on partner to wear condom) vs Variant B (player controls condom)
    const variantA = target.gender === 'M' && s.gender === 'F';
    if (variantA) {
      notify({
        id: uid('safe_a'),
        kicker: 'Safe Sex',
        title: '⛑️ Safe Sex',
        body: "Things are getting hot with your hook up and you're thinking about safe sex.\nWhat will you do?",
        buttons: [
          {
            label: 'Make them use a condom',
            variant: 'primary',
            onClick: () => {
              const refused = Math.random() < (craziness > 65 ? 0.34 : 0.2);
              if (refused) {
                finishEncounter(false, 'I wanted to practice safe sex but they refused to use a condom.');
              } else {
                finishEncounter(true, 'I practiced safe sex.');
              }
            },
          },
          {
            label: "They don't use a condom",
            variant: 'danger',
            onClick: () => finishEncounter(false, 'I practiced unsafe sex.'),
          },
        ],
      });
    } else {
      notify({
        id: uid('safe_b'),
        kicker: 'Safe Sex',
        title: '⛑️ Safe Sex',
        body: "Things are getting hot with your hook up and you're thinking about safe sex.\nWhat will you do?",
        buttons: [
          {
            label: 'Use a condom',
            variant: 'primary',
            onClick: () => finishEncounter(true, 'I practiced safe sex.'),
          },
          {
            label: "Don't use a condom",
            variant: 'danger',
            onClick: () => finishEncounter(false, 'I practiced unsafe sex.'),
          },
        ],
      });
    }
  };

  notify({
    id: uid('hook_confirm'),
    kicker: 'Hook Up',
    title: '🖤 Hook Up',
    body: `You hit it off with ${target.name}. Things are heating up fast—what will you do?`,
    buttons: [
      { label: 'Do them', variant: 'primary', onClick: openSafeSex },
      { label: 'Actually, never mind', variant: 'secondary' },
    ],
  });
}

/**
 * 4. Txxxt (📱 Fling Messaging Event)
 */
export function rollTxxxtPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 18) return null;
  const flings = s.people.filter((p) => p.role === 'Fling');
  if (!flings.length || Math.random() > 0.3) return null;
  const fling = pick(flings);
  const fn = firstNameOf(fling.name);

  return {
    id: uid('txxxt'),
    kicker: 'Txxxt',
    title: '📱 Txxxt',
    body: `Your fling, ${fn}, just sent you a [nsfw].\nWhat will you do?`,
    buttons: [
      {
        label: 'Send them a txxxt back',
        variant: 'primary',
        onClick: () => {
          const leaked = Math.random() < (s.fame >= 40 ? 0.2 : 0.1);
          onMutate(
            (d) => {
              const target = d.people.find((p) => p.id === fling.id);
              if (target) target.rel = clamp(target.rel + (leaked ? -25 : rand(20, 35)));
              if (leaked) {
                d.happiness = clamp(d.happiness - 15);
                d.fame = clamp(d.fame - 8);
                addLog(d, `I sent ${fn} back a [nsfw] and it got leaked online!`, 'bad');
              } else {
                d.happiness = clamp(d.happiness + rand(10, 15));
                addLog(d, `I sent ${fn} back a [nsfw].`, 'love');
              }
            },
            [
              {
                id: uid('tx_res'),
                kicker: 'Do these save to the cloud?',
                title: leaked ? '📱 Leaked!' : '📱 Sent!',
                tone: leaked ? 'bad' : 'good',
                body: leaked
                  ? `You sent them back a [nsfw], and someone leaked it online!`
                  : `You sent them back a [nsfw]. ${fn} loved it!`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const target = d.people.find((p) => p.id === fling.id);
            if (target) target.rel = clamp(target.rel - rand(5, 10));
            addLog(d, `I ignored a [nsfw] message from my fling, ${fn}.`);
          }),
      },
      {
        label: 'Forward it to my friends',
        variant: 'secondary',
        onClick: () => {
          const caught = Math.random() < 0.8;
          const sued = caught && Math.random() < 0.16;
          onMutate(
            (d) => {
              d.karma = clamp(d.karma - 15);
              if (caught) {
                d.people = d.people.filter((p) => p.id !== fling.id);
              }
              if (sued) d.cash = Math.max(0, d.cash - 5_000);
              addLog(d, 'I forwarded it to all of my friends.', caught ? 'bad' : 'normal');
            },
            [
              {
                id: uid('tx_fwd'),
                kicker: sued ? 'Lawsuit!' : caught ? 'Exposed' : 'Forwarded',
                title: '📱 Sent to Friends',
                tone: caught ? 'bad' : 'default',
                body: sued
                  ? `${fn} found out you forwarded it to all of your friends and sued you for $5,000!`
                  : caught
                    ? `${fn} found out you forwarded it to your friends and cut ties permanently.`
                    : 'I forwarded it to all of my friends.',
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
      {
        label: 'File a restraining order',
        variant: 'danger',
        onClick: () => {
          const granted = Math.random() < 0.75;
          onMutate(
            (d) => {
              if (granted) {
                d.people = d.people.filter((p) => p.id !== fling.id);
                addLog(d, `A court granted my restraining order against my fling, ${fn}.`);
              } else {
                d.happiness = clamp(d.happiness - 5);
                addLog(d, `A court denied my restraining order against ${fn}.`, 'bad');
              }
            },
            [
              {
                id: uid('tx_ro'),
                kicker: granted ? 'Granted' : 'Denied',
                title: '⚖️ Restraining Order',
                tone: granted ? 'good' : 'bad',
                body: granted
                  ? `The restraining order against ${fn} was granted. They are gone from your life.`
                  : `The judge denied your restraining order request against ${fn}.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
    ],
  };
}

/**
 * 5. Booty Call (☎️ Fling Late-Night Invite)
 */
export function rollBootyCallPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 18) return null;
  const flings = s.people.filter((p) => p.role === 'Fling');
  if (!flings.length || Math.random() > 0.3) return null;
  const fling = pick(flings);
  const fn = firstNameOf(fling.name);

  return {
    id: uid('booty'),
    kicker: 'Booty Call',
    title: '☎️ Booty Call',
    body: `Your fling, ${fn}, asks you if you have any interest in a late night cardio session.\nWhat will you do?`,
    buttons: [
      {
        label: 'Go see them',
        variant: 'primary',
        onClick: () => {
          const partner = s.people.find((p) => p.role === 'Partner');
          const caughtCheating = !!partner && Math.random() < 0.25;
          const dumped = caughtCheating && Math.random() < 0.75;
          const femSameSex = s.gender === 'F' && fling.gender === 'F';
          const unprotected = !femSameSex && Math.random() < 0.35;

          const preview = structuredClone(s);
          let stiPop: PopupRequest | null = null;
          let stiName: string | null = null;
          let pregCheck = false;
          if (unprotected) {
            const beforeCount = preview.illnesses.length;
            stiPop = rollStiExposure(preview);
            if (preview.illnesses.length > beforeCount) {
              stiName = preview.illnesses[preview.illnesses.length - 1].name;
            }
            if (!s.infertile && isOppositeSex(s.gender, fling.gender) && Math.random() < 0.25) {
              pregCheck = true;
            }
          }

          onMutate(
            (d) => {
              const target = d.people.find((p) => p.id === fling.id);
              if (target) target.rel = clamp(target.rel + rand(20, 30));
              d.happiness = clamp(d.happiness + rand(12, 20));
              addLog(d, "I told them I couldn't wait to come over.", 'love');

              if (stiName && !d.illnesses.some((i) => i.name === stiName)) {
                d.illnesses.push({ name: stiName, severity: 4, yearsActive: 0 });
                addLog(d, `I have been diagnosed with ${stiName}.`, 'bad');
              }

              if (caughtCheating && partner) {
                const p = d.people.find((x) => x.id === partner.id);
                if (p) {
                  p.rel = clamp(p.rel - rand(50, 80));
                  if (dumped) {
                    p.role = 'Ex';
                    p.married = false;
                    p.engaged = false;
                  }
                }
                d.happiness = clamp(d.happiness - 22);
                addLog(
                  d,
                  `${partner.name} caught me cheating with ${fn}!${dumped ? ' They ended our relationship!' : ''}`,
                  'bad',
                );
              }
            },
            [
              {
                id: uid('bc_res'),
                kicker: caughtCheating ? 'Caught Cheating!' : "Ripped n'dipped",
                title: caughtCheating ? '💔 Busted!' : '☎️ Late Night Visit',
                tone: caughtCheating ? 'bad' : 'good',
                body: caughtCheating
                  ? `You told ${fn} you couldn't wait to come over — and ${partner?.name} caught you cheating!${dumped ? `\n\n${partner?.name} broke up with you.` : ''}`
                  : `You told them you couldn't wait to come over.`,
                dismissLabel: 'OK',
              },
              ...(stiPop ? [stiPop] : []),
              ...(pregCheck
                ? [
                    buildPregnancyPopup(
                      s,
                      {
                        id: fling.id,
                        name: fling.name,
                        role: 'Fling',
                        gender: fling.gender,
                        rel: fling.rel,
                        craziness: fling.stats.Craziness,
                        willpower: fling.stats.Willpower,
                      },
                      onMutate,
                    ),
                  ]
                : []),
            ],
          );
        },
      },
      {
        label: 'Politely decline',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const target = d.people.find((p) => p.id === fling.id);
            if (target) target.rel = clamp(target.rel - rand(10, 15));
            addLog(d, `I politely declined a late-night invite from ${fn}.`);
          }),
      },
      {
        label: 'Ignore them',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const target = d.people.find((p) => p.id === fling.id);
            if (target) target.rel = clamp(target.rel - rand(10, 15));
            addLog(d, `I ignored a booty call from ${fn}.`);
          }),
      },
      {
        label: 'File a restraining order',
        variant: 'danger',
        onClick: () => {
          const granted = Math.random() < 0.75;
          onMutate(
            (d) => {
              if (granted) {
                d.people = d.people.filter((p) => p.id !== fling.id);
                addLog(d, `A court granted my restraining order against ${fn}.`);
              } else {
                d.happiness = clamp(d.happiness - 5);
                addLog(d, `A court denied my restraining order against ${fn}.`, 'bad');
              }
            },
            [
              {
                id: uid('bc_ro'),
                kicker: granted ? 'Granted' : 'Denied',
                title: '⚖️ Restraining Order',
                tone: granted ? 'good' : 'bad',
                body: granted
                  ? `The restraining order against ${fn} was granted.`
                  : `The judge denied your restraining order request against ${fn}.`,
                dismissLabel: 'OK',
              },
            ],
          );
        },
      },
    ],
  };
}

/**
 * Helper to generate a fresh random fling candidate name + gender.
 */
export function randomFlingCandidate(): { name: string; gender: Gender } {
  const gender: Gender = Math.random() < 0.5 ? 'F' : 'M';
  return {
    gender,
    name: `${pick(FIRST_NAMES[gender])} ${pick(LAST_NAMES)}`,
  };
}
