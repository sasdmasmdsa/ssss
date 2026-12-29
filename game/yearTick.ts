import {
  CHILD_DILEMMAS,
  FIRST_NAMES,
  FRANCHISES,
  LIFE_SCENARIOS,
} from './data';
import { rollBullyPopup } from './bullyEvents';
import { checkOrphanageTrigger, rollChildhoodPopup } from './childEvents';
import { rollClassmateActingUpPopup } from './classmateEvents';
import {
  rollClassClownPopup,
  rollFamilyPetOfferPopup,
  rollInstructorConductPopup,
} from './schoolAndPetEvents';
import {
  rollCarGiftOfferPopup,
  rollSchoolDancePopup,
  rollSwearClubPopup,
} from './milestoneAndSchoolEvents';
import {
  rollClubOrTryoutPopup,
  rollFirstKissPopup,
  rollNeighborsMoviePopup,
} from './teenAndClubEvents';
import {
  rollDaredevilPopup,
  rollPlaygroundPopup,
  rollSchoolPeerPressurePopup,
  rollSubstanceOfferPopup,
} from './peerPressureAndPlayEvents';
import {
  rollFamilyEmigrationPopup,
  rollFamilyTripPopup,
  rollPickingTeamsPopup,
} from './tripsTeamsEmigrationEvents';
import {
  rollAutoDrivingLicensePopup,
  rollVaccinationPopup,
} from './vaccinationAndLicenseEvents';
import {
  rollAnswerKeyPopup,
  rollBleacherBullyPopup,
  rollCastingCallPopup,
  rollClubPromotionPopup,
  rollDistractionPopup,
  rollInstrumentsPopup,
  rollLockerRoomTalkPopup,
  rollPepRallyPopup,
  rollPottyFlavorsPopup,
  rollPrankstersPopup,
  rollSneezePopup,
} from './schoolScenarioPack';
import { tickActiveAddictions } from './addictionSystem';
import { rollBoostEventPopup, rollChildhoodBoostPopup } from './boostEvents';
import { rollChristmasEventPopup } from './christmasEvents';
import { rollDailyHolidayPopup } from './dailyHolidayEvents';
import { rollYearlyDiseases, tickExistingIllnesses } from './diseaseSystem';
import { rollYearlyEncounterPopup } from './encounterEvents';
import { checkFamousUnlockPopup, rollYearlyFameEventPopup } from './fameEvents';
import { pickNpcDeathCause, pickPetDeathCause, tickAnnualFamilyExpansion } from './familyTree';
import { rollYearlyFriendEnemyPopup } from './friendEvents';
import { rollHalloweenEventPopup } from './halloweenEvents';
import {
  rollAnnualPregnancyPopup,
  rollBootyCallPopup,
  rollPremaritalRelationsPopup,
  rollTxxxtPopup,
} from './loveEvents';
import { rollVehicleMaintenancePopup, rollYearlyMiscEventPopup } from './miscEvents';
import { rollOrphanageEventPopup } from './orphanageEvents';
import { rollYearlyPetEventPopup } from './petEvents';
import { rollYearlyPassiveEvents } from './randomEvents';
import { rollYearlyRelationshipEventPopup } from './relationshipEvents';
import { tickAnnualRelationshipDecay } from './relationshipSystem';
import { buildNewbornChoicesPopup, rollChildCriticalEventPopup } from './romanceAndParenting';
import { rollYearlySubstancePopup } from './substanceEvents';
import { rollYearlyWorkEventPopup } from './workEvents';
import {
  addLog,
  calcAnnualExpenses,
  calcAnnualIncome,
  calcNetWorth,
  createNpc,
  ensurePeers,
  estimateRoleFee,
} from './engine';
import { CharacterState, FilmCredit, FilmRoleType, Gender, PopupRequest } from './types';
import { clamp, formatMoney, npcAgeOf, npcLabel, pick, rand, uid } from './utils';

export interface YearTickResult {
  popups: PopupRequest[];
  confetti: boolean;
  sound: 'age' | 'win' | 'bad';
  died: boolean;
}

export function runYearTick(
  s: CharacterState,
  onMutate: (mutator: (draft: CharacterState) => void, nextPopups?: PopupRequest[], triggerConfetti?: boolean) => void,
): YearTickResult {
  const popups: PopupRequest[] = [];
  let confetti = false;
  let sound: 'age' | 'win' | 'bad' = 'age';

  // Snapshot previous relationships for bar change indicators
  s.people.forEach((p) => {
    p.prevRel = p.rel;
  });

  // 1. Resolve any active filming job before advancing the year
  if (s.activeFilm) {
    const job = s.activeFilm;
    s.activeFilm = null;
    const prepBonus = (job.prep - 55) / 2.6;
    const relBonus = (job.castRel - 50) / 8;
    const effectiveTalent = clamp(s.talent + prepBonus + relBonus);
    const perf = clamp(effectiveTalent + rand(-14, 14));
    const score = clamp(job.quality * 0.65 + perf * 0.35 + rand(-8, 8));
    let mult =
      Math.pow(score / 55, 3) * (0.6 + Math.random() * 1.4) +
      s.fame / 200 +
      (job.franchiseId != null ? 1 : 0);
    if (job.budgetM < 10 && score > 80) mult *= 1 + Math.random() * 5.5;

    const budget = Math.round(job.budgetM * 1_000_000);
    const gross = Math.round(budget * mult);
    const fee = estimateRoleFee(s, job.budgetM, job.role, job.payMult);
    const verdict =
      mult >= 3.5 ? 'Smash hit' : mult >= 2.5 ? 'Success' : mult >= 1.8 ? 'Underperformed' : 'Flop';
    const share = job.role === 'Lead' ? 1 : job.role === 'Supporting' ? 0.4 : 0.08;

    s.cash += fee;
    s.currentActingEarnings += fee;
    s.fame = clamp(
      s.fame + ((mult > 2.5 ? 6 : 2) + Math.sqrt(job.budgetM) / (mult > 1 ? 2 : 5)) * (share + 0.2),
    );
    const permGain = Math.max(2, Math.round(3 + Math.max(0, prepBonus / 5)));
    s.talent = clamp(s.talent + permGain);
    s.happiness = clamp(s.happiness + (mult > 2.5 ? 9 : -7));

    if (mult >= 2.5) {
      confetti = true;
      sound = 'win';
    } else if (mult < 1.8) {
      sound = 'bad';
    }

    const credit: FilmCredit = {
      id: uid('cr'),
      title: job.title,
      kind: job.franchiseId != null ? 'Franchise' : 'Film',
      role: job.role,
      director: job.director,
      age: s.age,
      budget,
      boxOffice: gross,
      fee,
      critics: score,
      performance: perf,
      verdict,
      awards: [],
    };
    s.filmCredits.unshift(credit);

    addLog(
      s,
      `🎬 ${job.title} (${job.role}) made ${formatMoney(gross)} at the box office — ${verdict}! Critics: ${score}%. My fee: ${formatMoney(fee)}. (+${permGain} Talent)`,
      'film',
    );

    popups.push({
      id: uid('pop'),
      kicker: 'Box Office Release',
      title: job.title,
      tone: mult >= 2.5 ? 'good' : mult < 1.8 ? 'bad' : 'default',
      body: `Director: ${job.director}\nRole: ${job.role}\nBudget: ${formatMoney(budget)}\nBox office: ${formatMoney(gross)} (${verdict})\nMy fee: ${formatMoney(fee)}\nPermanent skill gain: +${permGain} Talent`,
      meters: [
        { label: 'Box Office', value: clamp(mult * 25) },
        { label: 'Critics', value: score },
        { label: 'Performance', value: perf },
      ],
    });

    // Franchise contract follow-up
    if (job.franchiseId != null && s.contracts[job.franchiseId]) {
      const fr = FRANCHISES[job.franchiseId];
      const con = s.contracts[job.franchiseId];
      con.nextIndex += 1;
      con.waitYears = s.age < 18 ? 1 : 2;
      if (con.nextIndex >= fr.length) {
        delete s.contracts[job.franchiseId];
        s.doneFranchises[job.franchiseId] = true;
        addLog(s, `I completed the entire ${fr.name} saga!`, 'award');
      } else if (mult < 1.8) {
        delete s.contracts[job.franchiseId];
        addLog(s, `The studio cancelled the rest of the ${fr.name} franchise.`, 'bad');
      } else if (mult > 3.5) {
        con.payMult = Number((con.payMult * 1.5).toFixed(2));
        addLog(s, `It was a smash! My agent secured a 50% raise for the next ${fr.name} film.`, 'milestone');
      }
    }

    // Award nominations (Golden Globe / Oscar)
    if (job.role !== 'Bit' && s.age >= 10 && perf >= 70) {
      const makeAwardPopup = (awardName: 'Golden Globe' | 'Oscar', baseOdds: number): PopupRequest => ({
        id: uid('pop'),
        kicker: 'Awards Season',
        title: `${awardName} Nomination`,
        tone: 'award',
        body: `I have been nominated for a ${awardName} for ${job.title}! How do I attend?`,
        buttons: [
          {
            label: 'Attend in person',
            variant: 'primary',
            onClick: () => resolveAward(awardName, job.title, credit.id, baseOdds, 0.05),
          },
          {
            label: 'Attend by video',
            variant: 'secondary',
            onClick: () => resolveAward(awardName, job.title, credit.id, baseOdds, 0),
          },
          {
            label: 'Skip the ceremony',
            variant: 'danger',
            onClick: () => {
              onMutate((d) => {
                d.fame = clamp(d.fame - 3);
                addLog(d, `I skipped the ${awardName} ceremony.`, 'bad');
              });
              resolveAward(awardName, job.title, credit.id, baseOdds, -0.1);
            },
          },
        ],
      });

      const resolveAward = (
        awardName: 'Golden Globe' | 'Oscar',
        title: string,
        creditId: string,
        odds: number,
        mod: number,
      ) => {
        if (Math.random() < odds + mod) {
          onMutate(
            (d) => {
              if (awardName === 'Oscar') d.oscars += 1;
              else d.goldenGlobes += 1;
              d.fame = clamp(d.fame + 10);
              const target = d.filmCredits.find((c) => c.id === creditId);
              if (target) target.awards.push(awardName);
              addLog(d, `🏆 I won the ${awardName} for ${title}!`, 'award');
            },
            [
              {
                id: uid('pop'),
                kicker: 'And the winner is...',
                title: `I won the ${awardName}!`,
                tone: 'award',
                body: `The crowd erupted as I accepted the ${awardName} for ${title}. (+10 Fame)`,
              },
            ],
            true,
          );
        } else {
          onMutate(
            (d) => {
              addLog(d, `I lost the ${awardName} nomination for ${title}.`);
            },
            [
              {
                id: uid('pop'),
                kicker: 'Awards Season',
                title: `I lost the ${awardName}`,
                body: 'How should I react to the cameras?',
                buttons: [
                  {
                    label: 'Clap graciously',
                    variant: 'primary',
                    onClick: () =>
                      onMutate((d) => {
                        d.fame = clamp(d.fame + 3);
                        addLog(d, 'I applauded warmly for the winner. (+3 Fame)');
                      }),
                  },
                  {
                    label: 'Scowl spitefully',
                    variant: 'danger',
                    onClick: () =>
                      onMutate((d) => {
                        d.fame = clamp(d.fame - 6);
                        addLog(d, 'My bitter scowl went viral overnight. (-6 Fame)', 'bad');
                      }),
                  },
                  {
                    label: 'Shrug it off',
                    variant: 'secondary',
                    onClick: () =>
                      onMutate((d) => {
                        d.happiness = clamp(d.happiness + 4);
                        addLog(d, 'I skipped the afterparty and got late-night chips instead. (+4 Happiness)');
                      }),
                  },
                ],
              },
            ],
          );
        }
      };

      if (score >= 80) popups.push(makeAwardPopup('Golden Globe', 0.42));
      if (score >= 86) popups.push(makeAwardPopup('Oscar', 0.32));
    }
  }

  // 2. Advance age & reset yearly flags
  s.age += 1;
  s.workedThisYear = false;
  s.roleOffers = [];
  s.roleOffersAge = -1;
  if (!s.heirloomReady && Math.random() < 0.28) {
    s.heirloomReady = true;
  }
  s.prayReady = true;
  if (s.heirlooms) {
    s.heirlooms.forEach((h) => {
      h.ageYears += 1;
      h.playedThisYear = false;
      const mult = h.rarity === 'Super Rare' ? 1.04 : h.rarity === 'Rare' ? 1.025 : 1.01;
      h.value = Math.max(10, Math.round(h.value * mult));
      h.condition = clamp(h.condition - (Math.random() < 0.35 ? 1 : 0));
    });
  }
  s.socials.forEach((acc) => {
    acc.postsThisYear = 0;
    const growth = Math.max(5, Math.round(acc.followers * (0.04 + Math.random() * 0.08) + s.fame * 80));
    acc.followers += growth;
    if (acc.monetized) {
      const adPay = Math.round(acc.followers * 0.02);
      s.cash += adPay;
      if (adPay >= 500) {
        addLog(s, `My ${acc.platform} account earned ${formatMoney(adPay)} in ad revenue.`);
      }
    }
  });

  // 3. Natural stat drift & adult transition
  if (s.fame > 20) s.fame = clamp(s.fame - 3);
  if (s.age > 30) s.looks = clamp(s.looks - (s.age > 55 ? 2 : 1));
  if (s.age > 35) s.health = clamp(s.health - (s.age > 65 ? 4 : s.age > 50 ? 2 : 1));
  if (s.age < 22) s.smarts = clamp(s.smarts + 2);
  s.happiness = clamp(s.happiness + 2);

  if (s.age === 18) {
    s.fame = clamp(s.fame * 0.8);
    if (s.inOrphanage) {
      s.inOrphanage = false;
      addLog(s, 'I turned 18 and aged out of the orphanage.', 'milestone');
    }
    addLog(s, 'I turned 18. Adult casting directors need convincing all over again.', 'milestone');
  }

  // Automatic one-time 🌟 Famous unlock banner
  const famousBanner = checkFamousUnlockPopup(s, onMutate);
  if (famousBanner) {
    popups.push(famousBanner);
    confetti = true;
    sound = 'win';
  }

  // 4. Jail / Juvie countdown & transfer at age 18 + Death sentence countdown
  if (s.jailYears > 0) {
    s.jailYears -= 1;
    if ((s.juvieYears ?? 0) > 0) s.juvieYears = Math.max(0, (s.juvieYears ?? 0) - 1);
    s.prisonBehavior = clamp((s.prisonBehavior ?? 65) + rand(-4, 6));
    s.prisonRespect = clamp((s.prisonRespect ?? 45) + rand(-3, 5));
    s.prisonRelations = clamp((s.prisonRelations ?? 50) + rand(-3, 4));
    if (s.deathSentenceYearsLeft != null) {
      s.deathSentenceYearsLeft -= 1;
      if (s.deathSentenceYearsLeft <= 0) {
        s.health = 0;
        s.dead = true;
        s.deathCause = `Executed by ${s.deathSentenceMethod ?? 'lethal injection'}`;
        addLog(s, `I was executed by ${s.deathSentenceMethod ?? 'lethal injection'} at age ${s.age}.`, 'bad');
      }
    } else if (s.age >= 18 && (s.pendingAdultPrisonYears ?? 0) > 0 && s.jailYears === 0) {
      const rem = s.pendingAdultPrisonYears ?? 0;
      s.pendingAdultPrisonYears = 0;
      s.jailYears = rem;
      addLog(s, `Having turned 18, I was transferred from juvenile detention to adult prison for the remaining ${rem} year${rem === 1 ? '' : 's'} of my sentence.`, 'bad');
      popups.push({
        id: uid('juv_xfer'),
        kicker: 'Transfer',
        title: '🔒 Adult Prison Transfer',
        tone: 'bad',
        body: `Now that you've turned 18, you've been transferred from juvenile detention to adult prison to serve the remaining ${rem} year${rem === 1 ? '' : 's'} of your sentence.`,
      });
    } else if (s.jailYears === 0) {
      addLog(s, 'I was released from prison and stepped back into the world.', 'milestone');
    }
  }

  // 5. Finances (REAL integer-dollar cashflow & real debt!)
  s.lastActingEarnings = s.currentActingEarnings;
  s.currentActingEarnings = 0;
  const income = calcAnnualIncome(s);
  const expenses = calcAnnualExpenses(s);

  s.cash += income.salaryGross - income.tax + income.partTime + income.rental + income.pension;
  s.cash -= expenses.living + expenses.kids + expenses.maintenance;

  // Apply mortgage principal reductions
  s.assets.forEach((a) => {
    a.age += 1;
    if (a.category === 'property') {
      a.currentValue = Math.round(a.currentValue * (1 + rand(2, 5) / 100));
      a.condition = clamp(a.condition - rand(1, 3));
      if (a.mortgageRemaining && a.mortgageRemaining > 0) {
        const pay = Math.min(a.mortgageRemaining, a.mortgagePayment ?? 0);
        s.cash -= pay;
        a.mortgageRemaining -= pay;
        if (a.mortgageRemaining === 0) {
          addLog(s, `I finally paid off the mortgage on my ${a.name}!`, 'milestone');
        }
      }
    } else if (a.category === 'vehicle') {
      a.currentValue = Math.max(200, Math.round(a.currentValue * (1 - rand(6, 11) / 100)));
      a.condition = clamp(a.condition - rand(3, 6));
    } else {
      a.currentValue = Math.round(a.currentValue * (1 + rand(-2, 7) / 100));
    }
  });

  // Apply loan repayments
  if (s.studentLoan > 0) {
    const pay = Math.min(s.studentLoan, Math.max(1_200, Math.round((s.work?.salary ?? 0) * 0.05)));
    s.cash -= pay;
    s.studentLoan -= pay;
  }
  if (s.bankLoan > 0) {
    const interest = Math.round(s.bankLoan * 0.07);
    s.bankLoan += interest;
    const pay = Math.min(s.bankLoan, Math.round(s.bankLoan * 0.1 + 1_000));
    s.cash -= pay;
    s.bankLoan -= pay;
  }
  // Overdraft interest if cash is negative
  if (s.cash < 0) {
    const fee = Math.max(150, Math.round(Math.abs(s.cash) * 0.05));
    s.cash -= fee;
    if (s.age >= 18) {
      addLog(s, `I am in debt (${formatMoney(s.cash)}). Overdraft interest cost ${formatMoney(fee)}.`, 'bad');
    }
  }

  // Regular job performance & promotion
  if (s.work && !s.jailYears) {
    s.work.yearsWorked += 1;
    s.work.performance = clamp(s.work.performance - 4);
    if (s.work.performance >= 78 && Math.random() < 0.3 && s.work.level < 4) {
      s.work.level += 1;
      const prefix = s.work.level === 2 ? '' : s.work.level === 3 ? 'Senior ' : 'Lead ';
      const cleanTitle = s.work.title.replace(/^(Senior |Lead )/, '');
      s.work.title = `${prefix}${cleanTitle}`;
      s.work.salary = Math.round(s.work.salary * 1.18);
      if (!s.peakJob || s.work.salary > s.peakJob.salary) {
        s.peakJob = { title: s.work.title, salary: s.work.salary };
      }
      addLog(s, `I was promoted to ${s.work.title} (${formatMoney(s.work.salary)}/yr)!`, 'milestone');
      popups.push({
        id: uid('pop'),
        kicker: 'Career Promotion',
        title: 'Promoted!',
        tone: 'good',
        body: `Congratulations! I was promoted to ${s.work.title} at ${s.work.company} earning ${formatMoney(s.work.salary)} a year.`,
      });
    }
  }

  // 6. Education progression
  if (s.age === 5 && !s.droppedOut) {
    s.education = { stage: 'primary', yearsLeft: 6, clubs: [] };
    ensurePeers(s, 'Classmate', 4);
    ensurePeers(s, 'Faculty', 4);
    addLog(s, 'I started primary school.', 'milestone');
    popups.push({
      id: uid('pop'),
      kicker: 'Education',
      title: 'Primary School',
      body: 'I am starting primary school this year.',
    });
  } else if (s.age === 11 && !s.droppedOut && s.education?.stage === 'primary') {
    s.education = { stage: 'secondary', yearsLeft: 7, isPrivate: s.education.isPrivate, clubs: [] };
    s.people = s.people.filter((p) => p.role !== 'Classmate');
    ensurePeers(s, 'Classmate', 4);
    addLog(s, 'I moved up to secondary school.', 'milestone');
    popups.push({
      id: uid('pop'),
      kicker: 'Education',
      title: 'Secondary School',
      body: 'Time for secondary school. New classmates and tougher exams await.',
    });
  } else if (s.age === 18 && s.education?.stage === 'secondary') {
    s.education = null;
    s.people = s.people.filter((p) => p.role !== 'Classmate' && p.role !== 'Faculty');
    addLog(s, 'I graduated from secondary school!', 'milestone');
  } else if (s.education && (s.education.stage === 'university' || s.education.stage === 'grad')) {
    s.education.yearsLeft -= 1;
    if (s.education.yearsLeft <= 0) {
      const deg = s.education.major ?? 'General Studies';
      if (!s.degrees.includes(deg)) s.degrees.push(deg);
      s.education = null;
      s.people = s.people.filter((p) => p.role !== 'Classmate');
      addLog(s, `I graduated with a degree in ${deg}!`, 'award');
      confetti = true;
      popups.push({
        id: uid('pop'),
        kicker: 'Graduation',
        title: `Graduated in ${deg}!`,
        tone: 'good',
        body: `All those late nights paid off. I now hold a degree in ${deg}.`,
      });
    }
  }

  // 7. Franchise callback (if not already filming & not in jail)
  if (!s.jailYears && !s.activeFilm) {
    for (const key of Object.keys(s.contracts)) {
      const con = s.contracts[Number(key)];
      if (!con) continue;
      con.waitYears -= 1;
      if (con.waitYears <= 0) {
        const fr = FRANCHISES[con.franchiseId];
        const nextFilm = fr.films[con.nextIndex];
        s.activeFilm = {
          title: nextFilm.title,
          director: nextFilm.director,
          budgetM: nextFilm.budgetM,
          quality: rand(70, 92),
          role: 'Lead' as FilmRoleType,
          payMult: con.payMult,
          franchiseId: fr.id,
          prep: 32,
          castRel: 55,
          used: {},
        };
        s.workedThisYear = true;
        addLog(s, `My ${fr.name} contract called me back to film ${nextFilm.title}!`, 'film');
        popups.push({
          id: uid('pop'),
          kicker: 'Franchise Callback',
          title: nextFilm.title,
          tone: 'default',
          body: `The studio called me back for the next chapter of ${fr.name} (directed by ${nextFilm.director}). Open Job → Actor to prepare before aging up.`,
        });
        break;
      }
    }
  }

  // 8. Disease & Illness 3-stage lifecycle (Persistence / Recovery -> New Diagnoses)
  popups.push(...tickExistingIllnesses(s));
  if (s.age >= 3 && s.age <= 9 && !s.caughtChickenPox && Math.random() < 0.12) {
    s.caughtChickenPox = true;
    s.illnesses.push({ name: 'Chicken Pox', severity: 5, yearsActive: 0 });
    addLog(s, 'I have been diagnosed with Chicken Pox.', 'bad');
    popups.push({
      id: uid('pop'),
      kicker: 'Diagnosis',
      title: '🤒 Chicken Pox',
      tone: 'bad',
      body: 'You have been diagnosed with Chicken Pox.',
      dismissLabel: 'OK',
    });
  } else {
    popups.push(...rollYearlyDiseases(s));
  }

  // Active addiction annual drains, cravings, interventions, firing & overdose
  if (!s.dead && s.health > 0) {
    popups.push(...tickActiveAddictions(s, onMutate));
  }

  // 9. Relationships: babies, drift, autonomy, deaths & inheritances
  s.people.forEach((p) => {
    if (p.role === 'Late' || p.role === 'Ex') return;
    if (p.role === 'Partner' && p.fixedAge != null) p.fixedAge += 1;
    if (p.role === 'Coworker' && p.fixedAge != null) p.fixedAge += 1;

    // Expecting baby delivery
    if (p.expecting) {
      p.expecting = false;
      const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
      const child = createNpc({
        name: `${pick(FIRST_NAMES[g])} ${s.lastName}`,
        role: 'Child',
        gender: g,
        rel: 100,
        bornAt: s.age,
        withPartner: p.name,
        named: false,
      });
      s.people.push(child);
      s.biologicalChildrenCount = (s.biologicalChildrenCount ?? 0) + 1;
      addLog(s, `👶 ${p.name} and I welcomed a baby ${g === 'F' ? 'girl' : 'boy'}: ${child.name}!`, 'love');
      confetti = true;
      popups.push({
        id: uid('pop'),
        kicker: 'New Arrival',
        title: `Meet ${child.name}!`,
        tone: 'good',
        body: `I welcomed a healthy baby ${g === 'F' ? 'daughter' : 'son'} with ${p.name}. I can rename them from their profile anytime.`,
        input: {
          label: 'First name',
          defaultValue: child.name.split(' ')[0],
          onSubmit: (val) => {
            onMutate(
              (d) => {
                const target = d.people.find((x) => x.id === child.id);
                const cleaned = val.replace(/[<>&"'`]/g, '').trim();
                if (target && cleaned) {
                  target.name = `${cleaned} ${d.lastName}`;
                  addLog(d, `I named my child ${target.name}.`);
                }
                if (target) target.named = true;
              },
              [buildNewbornChoicesPopup(s, child, onMutate)],
            );
          },
        },
      });
    }

    // Annual relationship decay is applied cleanly via tickAnnualRelationshipDecay below.

    // Partner autonomy (higher breakup odds for childhood school romances)
    if (p.role === 'Partner') {
      const teenSplit = s.age < 18 && !p.married && Math.random() < 0.22;
      if (p.rel < 14 || teenSplit) {
        p.role = 'Ex';
        p.married = false;
        p.engaged = false;
        s.happiness = clamp(s.happiness - 14);
        addLog(s, `💔 ${p.name} left me because our relationship fell apart.`, 'bad');
        popups.push({
          id: uid('pop'),
          kicker: 'Breakup',
          title: `${p.name} left me`,
          tone: 'bad',
          body: 'Things grew too distant and they ended the relationship.',
        });
      } else if (!p.engaged && !p.married && p.rel >= 85 && s.age - (p.sinceAge ?? s.age) >= 2 && Math.random() < 0.14) {
        popups.push({
          id: uid('pop'),
          kicker: 'Big Question',
          title: `${p.name} proposed!`,
          tone: 'award',
          body: `${p.name} got down on one knee and asked me to marry them.`,
          buttons: [
            {
              label: 'Say yes!',
              variant: 'primary',
              onClick: () =>
                onMutate(
                  (d) => {
                    const target = d.people.find((x) => x.id === p.id);
                    if (target) {
                      target.engaged = true;
                      target.rel = clamp(target.rel + 20);
                    }
                    d.happiness = clamp(d.happiness + 18);
                    addLog(d, `💍 I said yes to ${p.name}’s proposal!`, 'love');
                  },
                  undefined,
                  true,
                ),
            },
            {
              label: 'Not ready yet',
              variant: 'secondary',
              onClick: () =>
                onMutate((d) => {
                  const target = d.people.find((x) => x.id === p.id);
                  if (target) target.rel = clamp(target.rel - 14);
                  addLog(d, `I turned down ${p.name}’s proposal for now.`, 'bad');
                }),
            },
          ],
        });
      }
    }

    // Death of elderly NPCs + inheritance (with Silent Death Rule for estranged/abandoned kin)
    const npcAge = npcAgeOf(p, s.age);
    if (npcAge > 72 && Math.random() < (npcAge - 70) * 0.025) {
      const wasLabel = npcLabel(p);
      const cause = pickNpcDeathCause(p, npcAge);
      const isExOrFling = p.role === 'Ex' || p.role === 'Fling';
      const isSilent = isExOrFling || Boolean(p.abandoned && (p.role === 'Child' || p.role === 'Grandchild'));
      p.formerRole = p.role;
      if (isExOrFling) {
        if (p.role === 'Fling') p.isFlingEx = true;
        p.role = 'Ex';
      } else {
        p.role = 'Late';
      }
      p.diedAt = s.age;
      p.diedAge = npcAge;
      p.deathCause = cause;
      const inherits =
        !isSilent &&
        (p.formerRole === 'Mother' || p.formerRole === 'Father' || p.married) &&
        p.money > 2_000
          ? Math.round(p.money * (p.married ? 0.85 : 0.45))
          : 0;
      if (inherits > 0) s.cash += inherits;
      if (!isSilent) {
        addLog(
          s,
          `🕯️ My ${wasLabel.toLowerCase()}, ${p.name}, passed away aged ${npcAge} (${cause}).${inherits > 0 ? ` I inherited ${formatMoney(inherits)}.` : ''}`,
          'bad',
        );
        popups.push({
          id: uid('pop'),
          kicker: 'In Mourning',
          title: `${p.name} died`,
          tone: 'bad',
          body: `My ${wasLabel.toLowerCase()}, ${p.name}, passed away aged ${npcAge}.\nCause of death: ${cause}${inherits > 0 ? `\n\nTheir will left me ${formatMoney(inherits)}.` : ''}`,
        });
      }
    }
  });

  // Annual decay (1–5 pts on un-interacted living NPCs) + Devoted Family Man counter
  tickAnnualRelationshipDecay(s);

  // Extended family growth (new siblings/half-siblings, step-parents, nieces/nephews, grandchildren)
  tickAnnualFamilyExpansion(s, popups);

  // 10. Pet aging, relationship decay, illness & health
  const PET_ILLNESSES = ['Fleas', 'Ear Infection', 'Kennel Cough', 'Stomach Bug', 'Arthritis', 'Ringworm'];
  s.pets.forEach((pet) => {
    if (pet.diedAt != null) return;
    pet.age += 1;
    pet.happiness = clamp(pet.happiness - rand(3, 7));
    pet.rel = clamp((pet.rel ?? 75) - rand(1, 4));
    const hasCondition = Boolean(pet.illness);
    pet.health = clamp(
      pet.health - (hasCondition ? rand(6, 12) : pet.age > 8 ? rand(6, 12) : rand(1, 3)),
    );
    if (!pet.illness && Math.random() < (pet.age > 8 || pet.health < 45 ? 0.14 : 0.04)) {
      pet.illness = pick(PET_ILLNESSES);
      addLog(s, `🤒 ${pet.name} (${pet.kind}) came down with ${pet.illness}.`, 'bad');
    }
    const lifespan =
      pet.kind === 'Hamster'
        ? 3
        : pet.kind === 'Rabbit'
          ? 8
          : pet.kind === 'Horse'
            ? 25
            : pet.kind === 'Exotic'
              ? 14
              : 13;
    if (pet.health <= 0 || (pet.age > lifespan && Math.random() < 0.35)) {
      pet.diedAt = s.age;
      pet.deathCause = pickPetDeathCause(pet.illness);
      s.happiness = clamp(s.happiness - 10);
      const deathLine =
        pet.ownership === 'Family'
          ? `The family ${pet.kind.toLowerCase()}, ${pet.name}, died at the age of ${pet.age}.`
          : `Your ${pet.kind.toLowerCase()}, ${pet.name}, died at the age of ${pet.age}.`;
      addLog(s, `🕯️ ${deathLine}`, 'bad');
      popups.push({
        id: uid('pop'),
        kicker: 'In Mourning',
        title: `${pet.name} passed away`,
        tone: 'bad',
        body: `${deathLine} (${pet.deathCause})`,
      });
    }
  });

  // 11. BitLife-paced passive random events & world news (~2–3 lines/yr, no same-year duplicates)
  const passiveLines = rollYearlyPassiveEvents(s);
  for (const line of passiveLines) {
    addLog(s, line.text, line.kind === 'normal' ? 'normal' : line.kind);
  }

  const tryShuffled = (rollers: Array<() => PopupRequest | null>): PopupRequest | null => {
    const order = [...rollers].sort(() => Math.random() - 0.5);
    for (const r of order) {
      const pop = r();
      if (pop) return pop;
    }
    return null;
  };

  // Urgent/milestone triggers always bypass the annual pacing gate.
  const orphanPop = checkOrphanageTrigger(s, onMutate);
  const orphanEventPop = !orphanPop && s.inOrphanage && s.age >= 1 && s.age <= 17 ? rollOrphanageEventPopup(s, onMutate) : null;
  const emigPop = !orphanPop && !orphanEventPop ? rollFamilyEmigrationPopup(s, onMutate) : null;
  const autoDrivePop = !orphanPop && !orphanEventPop && !emigPop ? rollAutoDrivingLicensePopup(s, onMutate) : null;
  const pregPop = !orphanPop && !orphanEventPop && !emigPop && !autoDrivePop && s.age >= 16 && !s.jailYears
    ? rollAnnualPregnancyPopup(s, onMutate)
    : null;

  // Global pacing gate: ~50% of normal years stay popup-free for brisk progression.
  const allowOptionalPopup = popups.length === 0 && Math.random() < (s.age <= 15 ? 0.45 : 0.48);

  if (orphanPop) {
    popups.push(orphanPop);
  } else if (orphanEventPop) {
    popups.push(orphanEventPop);
  } else if (emigPop) {
    popups.push(emigPop);
  } else if (autoDrivePop) {
    popups.push(autoDrivePop);
  } else if (pregPop) {
    popups.push(pregPop);
  } else if (!allowOptionalPopup) {
    // Intentionally quiet year — let passive diary lines & stats advance cleanly.
  } else if (s.age >= 1 && s.age <= 15) {
    const childPop =
      rollDailyHolidayPopup(s, onMutate) ??
      tryShuffled([
        () => rollChildhoodPopup(s, onMutate),
        () => rollChildhoodBoostPopup(s, onMutate),
        () => rollVaccinationPopup(s, onMutate),
        () => rollClubPromotionPopup(s, onMutate),
        () => rollCastingCallPopup(s, onMutate),
        () => rollSneezePopup(s, onMutate),
        () => rollInstrumentsPopup(s, onMutate),
        () => rollDistractionPopup(s, onMutate),
        () => rollPottyFlavorsPopup(s, onMutate),
        () => rollPrankstersPopup(s, onMutate),
        () => rollBleacherBullyPopup(s, onMutate),
        () => rollLockerRoomTalkPopup(s, onMutate),
        () => rollAnswerKeyPopup(s, onMutate),
        () => rollPepRallyPopup(s, onMutate),
        () => rollPickingTeamsPopup(s, onMutate),
        () => rollFamilyTripPopup(s, onMutate),
        () => rollSubstanceOfferPopup(s, onMutate),
        () => rollPlaygroundPopup(s, onMutate),
        () => rollDaredevilPopup(s, onMutate),
        () => rollSchoolPeerPressurePopup(s, onMutate),
        () => rollFirstKissPopup(s, onMutate),
        () => rollNeighborsMoviePopup(s, onMutate),
        () => rollClubOrTryoutPopup(s, onMutate),
        () => rollClassmateActingUpPopup(s, onMutate),
        () => rollBullyPopup(s, onMutate),
        () => rollClassClownPopup(s, onMutate),
        () => rollSchoolDancePopup(s, onMutate),
        () => rollSwearClubPopup(s, onMutate),
        () => rollFamilyPetOfferPopup(s, onMutate),
      ]);
    if (childPop) {
      popups.push(childPop);
    } else if (s.age >= 3 && s.age <= 7 && Math.random() < 0.25) {
      const d = pick(CHILD_DILEMMAS);
      popups.push({
        id: uid('pop'),
        kicker: 'Childhood Moment',
        title: 'What will I do?',
        body: d.q,
        buttons: d.choices.map((c) => ({
          label: c.label,
          variant: 'primary' as const,
          onClick: () =>
            onMutate((draft) => {
              Object.entries(c.changes).forEach(([k, v]) => {
                const key = k as 'karma' | 'happiness' | 'smarts';
                draft[key] = clamp(draft[key] + (v ?? 0));
              });
              addLog(draft, c.msg);
            }),
        })),
      });
    }
  } else if (s.age >= 16 && !s.jailYears) {
    const carOfferPop = s.age <= 19 ? rollCarGiftOfferPopup(s, onMutate) : null;
    const seasonalPop =
      carOfferPop ??
      rollDailyHolidayPopup(s, onMutate) ??
      rollChristmasEventPopup(s, onMutate) ??
      rollHalloweenEventPopup(s, onMutate);
    if (seasonalPop) {
      popups.push(seasonalPop);
    } else {
      const lifePop = tryShuffled([
        ...(s.age <= 18
          ? [
              () => rollClubPromotionPopup(s, onMutate),
              () => rollAnswerKeyPopup(s, onMutate),
              () => rollSneezePopup(s, onMutate),
              () => rollDistractionPopup(s, onMutate),
              () => rollPottyFlavorsPopup(s, onMutate),
              () => rollPrankstersPopup(s, onMutate),
              () => rollBleacherBullyPopup(s, onMutate),
              () => rollLockerRoomTalkPopup(s, onMutate),
              () => rollPepRallyPopup(s, onMutate),
              () => rollSubstanceOfferPopup(s, onMutate),
              () => rollDaredevilPopup(s, onMutate),
              () => rollSchoolPeerPressurePopup(s, onMutate),
              () => rollFirstKissPopup(s, onMutate),
              () => rollClubOrTryoutPopup(s, onMutate),
              () => rollClassmateActingUpPopup(s, onMutate),
              () => rollBullyPopup(s, onMutate),
              () => rollClassClownPopup(s, onMutate),
              () => rollSchoolDancePopup(s, onMutate),
            ]
          : []),
        ...(s.age <= 17
          ? [
              () => rollFamilyTripPopup(s, onMutate),
              () => rollFamilyPetOfferPopup(s, onMutate),
            ]
          : []),
        ...(s.age >= 18 ? [() => rollInstructorConductPopup(s, onMutate)] : []),
        () => rollYearlyFameEventPopup(s, onMutate),
        () => rollVehicleMaintenancePopup(s, onMutate),
        () => rollPremaritalRelationsPopup(s, onMutate),
        () => rollTxxxtPopup(s, onMutate),
        () => rollBootyCallPopup(s, onMutate),
        () => rollYearlyPetEventPopup(s, onMutate),
        () => rollYearlyWorkEventPopup(s, onMutate),
        () => rollYearlyFriendEnemyPopup(s, onMutate),
        () => rollYearlyRelationshipEventPopup(s, onMutate),
        () => rollChildCriticalEventPopup(s, onMutate),
        () => rollYearlyEncounterPopup(s, onMutate),
        () => rollYearlySubstancePopup(s, onMutate),
        () => rollYearlyMiscEventPopup(s, onMutate),
        () => (s.age <= 17 ? rollChildhoodBoostPopup(s, onMutate) : rollBoostEventPopup(s, onMutate)),
      ]);
      if (lifePop) {
        popups.push(lifePop);
      } else if (Math.random() < 0.35) {
        const sc = pick(LIFE_SCENARIOS);
        popups.push({
          id: uid('pop'),
          kicker: 'Life Scenario',
          title: 'What will I do?',
          body: sc.q,
          buttons: sc.choices.map((c) => ({
            label: c.label,
            variant: 'primary' as const,
            onClick: () =>
              onMutate((draft) => {
                Object.entries(c.changes).forEach(([k, v]) => {
                  if (k === 'cash') draft.cash += v ?? 0;
                  else {
                    const key = k as 'happiness' | 'health' | 'smarts' | 'karma' | 'talent' | 'fame';
                    draft[key] = clamp(draft[key] + (v ?? 0));
                  }
                });
                addLog(draft, c.msg);
              }),
          })),
        });
      }
    }
  } else if (s.jailYears > 0 && allowOptionalPopup) {
    const prisonDrug = rollYearlySubstancePopup(s, onMutate);
    if (prisonDrug) popups.push(prisonDrug);
  }

  // Warn low happiness or deep debt
  if (s.happiness < 22) {
    addLog(s, 'I am feeling burnt out and miserable. I should take a break or see a therapist.', 'bad');
  }

  // 12. Check death
  let died = false;
  if (s.health <= 0) {
    s.dead = true;
    if (!s.deathCause) {
      s.deathCause = s.illnesses[0]?.name ? `Complications from ${s.illnesses[0].name.toLowerCase()}` : 'Poor health';
    }
    died = true;
  } else if (s.age >= s.maxAge) {
    s.dead = true;
    s.deathCause = 'Natural causes';
    died = true;
  }

  if (died) {
    sound = 'bad';
    addLog(s, `I passed away at age ${s.age} (${s.deathCause}). Final net worth: ${formatMoney(calcNetWorth(s))}.`, 'bad');
  }

  return { popups, confetti, sound, died };
}
