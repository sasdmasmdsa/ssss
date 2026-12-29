import { sfx } from './audio';
import { addLog } from './engine';
import { rollCarGiftOfferPopup } from './milestoneAndSchoolEvents';
import { CharacterState, PopupRequest } from './types';
import { clamp, pick, pronounOf, rand, uid } from './utils';

function markSeen(draft: CharacterState, key: string) {
  if (!draft.seenEvents) draft.seenEvents = [];
  if (!draft.seenEvents.includes(key)) draft.seenEvents.push(key);
}

/* ============================================================================
 * 1. VACCINATION (💉 Early childhood doctor visit, ages 2–5, once per life)
 * ============================================================================ */

export function rollVaccinationPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.age < 2 || s.age > 5 || s.inOrphanage || s.jailYears > 0) return null;
  if (s.seenEvents?.includes('vaccination_event')) return null;
  if (Math.random() > 0.26) return null;

  const parents = s.people.filter(
    (p) => p.diedAt == null && (p.role === 'Mother' || p.role === 'Father'),
  );
  if (!parents.length) return null;

  const parent = pick(parents);
  const parentRole = parent.role.toLowerCase();
  const pr = pronounOf(parent.gender);

  // ~7% chance parents are anti-vaxxers
  const antiVax = Math.random() < 0.07;
  if (antiVax) {
    markSeen(s, 'vaccination_event');
    markSeen(s, 'unvaccinated_antivax');
    const logLine = `My ${parentRole} refused to let the doctor vaccinate me because of something ${pr.sub} read online.`;
    addLog(s, `💉 ${logLine}`, 'bad');
    void onMutate;
    return {
      id: uid('vax_no'),
      kicker: 'Doctor Visit 💉',
      title: 'Refused Vaccines',
      tone: 'bad',
      body: `Your ${parentRole}, ${parent.name}, decided not to get you vaccinated today. You remain unprotected against preventable childhood diseases.`,
      dismissibleBackdrop: true,
    };
  }

  return {
    id: uid('vax'),
    kicker: 'Doctor Visit 💉',
    title: 'Time for Shots!',
    body: `Your ${parentRole}, ${parent.name}, is taking you to the doctor’s office to get vaccinated.\n\nHow will you behave?`,
    buttons: [
      {
        label: 'Try to stay calm',
        variant: 'primary',
        onClick: () => {
          const smooth = Math.random() < 0.9;
          const logLine = smooth
            ? `I remained calm when my ${parentRole} took me to the doctor’s office to get vaccinated.`
            : `I tried to stay calm during my shots, though the needle still stung a little.`;
          onMutate(
            (draft) => {
              markSeen(draft, 'vaccination_event');
              markSeen(draft, 'vaccinated');
              if (smooth) {
                draft.happiness = clamp(draft.happiness + rand(4, 8));
                draft.smarts = clamp(draft.smarts + 4);
                const p = draft.people.find((x) => x.id === parent.id);
                if (p) p.rel = clamp(p.rel + rand(5, 10));
              } else {
                draft.happiness = clamp(draft.happiness - 2);
              }
              addLog(draft, `💉 ${logLine}`, smooth ? 'milestone' : 'normal');
            },
            [
              {
                id: uid('vax_calm'),
                kicker: 'Vaccinated',
                title: smooth ? 'So Brave!' : 'Little Pinch',
                tone: smooth ? 'good' : 'default',
                body: `${logLine} You are now protected against common childhood diseases.`,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: 'Throw a conniption fit',
        variant: 'danger',
        onClick: () => {
          const happyDrop = rand(20, 30);
          const relDrop = rand(5, 10);
          const logLine = `I threw a huge tantrum when my ${parentRole} took me to the doctor’s office to get vaccinated.`;
          onMutate(
            (draft) => {
              markSeen(draft, 'vaccination_event');
              markSeen(draft, 'vaccinated');
              draft.happiness = clamp(draft.happiness - happyDrop);
              const p = draft.people.find((x) => x.id === parent.id);
              if (p) p.rel = clamp(p.rel - relDrop);
              addLog(draft, `💉 ${logLine}`, 'bad');
            },
            [
              {
                id: uid('vax_fit'),
                kicker: 'Vaccinated Anyway',
                title: 'Major Tantrum',
                tone: 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
      {
        label: `Bite ${pr.obj}`,
        variant: 'danger',
        onClick: () => {
          sfx.damage(parent.gender, s.muted);
          const happyDrop = rand(8, 12);
          const relDrop = rand(10, 20);
          const logLine = `I bit my ${parentRole} when ${pr.sub} took me to the doctor’s office to get vaccinated!`;
          onMutate(
            (draft) => {
              markSeen(draft, 'vaccination_event');
              markSeen(draft, 'vaccinated');
              draft.happiness = clamp(draft.happiness - happyDrop);
              const p = draft.people.find((x) => x.id === parent.id);
              if (p) p.rel = clamp(p.rel - relDrop);
              addLog(draft, `💉 ${logLine}`, 'bad');
            },
            [
              {
                id: uid('vax_bite'),
                kicker: 'Vaccinated Anyway',
                title: 'Chomp!',
                tone: 'bad',
                body: logLine,
                dismissibleBackdrop: true,
              },
            ],
          );
        },
      },
    ],
  };
}

/* ============================================================================
 * 2. DRIVER'S LICENSE (Country Age-Locked Quiz + Free First Try + $45 Retries)
 * ============================================================================ */

const DRIVING_AGES: Record<string, number> = {
  'United States': 16,
  Canada: 16,
  Australia: 16,
  'United Kingdom': 17,
  Ireland: 17,
  France: 18,
  Japan: 18,
  Spain: 18,
};

export function getDrivingAge(country: string): number {
  return DRIVING_AGES[country] ?? 18;
}

interface DrivingQuestion {
  q: string;
  options: [string, string, string, string];
  answerIndex: number;
}

const DRIVING_QUIZ: DrivingQuestion[] = [
  { q: 'What does a solid yellow circular road sign with a black X and “R R” mean?', options: ['Railroad Crossing', 'Rest Area', 'Road Repair', 'Right Turn Only'], answerIndex: 0 },
  { q: 'What does an octagonal red road sign always mean?', options: ['Yield', 'Stop completely', 'Slow down', 'No entry'], answerIndex: 1 },
  { q: 'What does a downward-pointing triangle sign tell drivers to do?', options: ['Speed up', 'Stop permanently', 'Yield right-of-way', 'Merge left'], answerIndex: 2 },
  { q: 'What does a yellow diamond sign showing a car with wavy skid marks mean?', options: ['Winding road', 'Slippery when wet', 'Steep hill', 'Raceway ahead'], answerIndex: 1 },
  { q: 'What should you do when you see a flashing yellow traffic light?', options: ['Accelerate through', 'Stop and wait', 'Proceed with caution', 'Make a U-turn'], answerIndex: 2 },
  { q: 'What does a flashing red traffic light mean?', options: ['Same as a stop sign', 'Caution only', 'Yield to left only', 'Road closed'], answerIndex: 0 },
  { q: 'What does a red circle with a slash over a curved U-shaped arrow mean?', options: ['Sharp bend', 'U-turn required', 'No U-turn', 'One-way street'], answerIndex: 2 },
  { q: 'What do double solid yellow lines in the center of a road mean?', options: ['Passing allowed', 'No passing either way', 'Bike lane', 'Bus lane only'], answerIndex: 1 },
  { q: 'What does a pentagon-shaped yellow sign showing two figures walking mean?', options: ['Hospital zone', 'School zone', 'Mall ahead', 'Playground closed'], answerIndex: 1 },
  { q: 'What must you do when an emergency vehicle approaches with flashing lights and siren?', options: ['Race ahead of it', 'Pull over and stop', 'Keep constant speed', 'Honk back'], answerIndex: 1 },
  { q: 'What does a sign showing a red circle with a white horizontal bar mean?', options: ['Do not enter', 'Parking allowed', 'Hospital ahead', 'Toll road'], answerIndex: 0 },
  { q: 'What does a white rectangular sign with a black number indicate?', options: ['Route number', 'Legal speed limit', 'Exit distance', 'Elevation'], answerIndex: 1 },
  { q: 'When parallel parking on a level street, how close should your wheels be to the curb?', options: ['Within 12–18 inches', '3 feet away', 'Touching the sidewalk', 'No limit'], answerIndex: 0 },
  { q: 'What should you do if your car begins to hydroplane on wet pavement?', options: ['Slam the brakes', 'Jerk the steering wheel', 'Ease off the gas', 'Shift into reverse'], answerIndex: 2 },
  { q: 'What does a yellow diamond sign with a deer silhouette warn of?', options: ['Zoo ahead', 'Deer crossing area', 'Hunting zone', 'National park exit'], answerIndex: 1 },
  { q: 'What does a green traffic arrow pointing left mean?', options: ['No left turn', 'Protected left turn', 'Wait for red', 'Keep right'], answerIndex: 1 },
  { q: 'Which lane is typically intended for slower traffic on a highway?', options: ['Center lane', 'Passing lane', 'Rightmost (outer) lane', 'Shoulder'], answerIndex: 2 },
  { q: 'What does a sign with a truck tilted on a triangle slope warn drivers about?', options: ['Steep downgrade ahead', 'Truck stop', 'Flat bridge', 'Low clearance'], answerIndex: 0 },
  { q: 'Before changing lanes on a highway, what should you always do?', options: ['Check mirrors & blind spot', 'Turn off headlights', 'Brake suddenly', 'Honk twice'], answerIndex: 0 },
  { q: 'What does a sign showing two arrows pointing in opposite directions around a median mean?', options: ['One-way road', 'Two-way traffic ahead', 'Roundabout', 'Dead end'], answerIndex: 1 },
  { q: 'What does a yellow sign with a black “+” symbol indicate?', options: ['Hospital ahead', 'Crossroad intersection', 'Pharmacy', 'Bridge crossing'], answerIndex: 1 },
  { q: 'What is the safest following distance rule in normal dry weather?', options: ['Half a car length', 'At least 3 seconds', 'Bumper-to-bumper', '10 feet'], answerIndex: 1 },
  { q: 'What does an orange diamond road sign usually indicate?', options: ['Tourist spot', 'Construction / work zone', 'Scenic route', 'Rest stop'], answerIndex: 1 },
  { q: 'What does a blue rectangular sign with a white “H” indicate?', options: ['Helipad', 'Hotel', 'Hospital', 'Highway patrol'], answerIndex: 2 },
  { q: 'What should you do at a four-way stop when two vehicles arrive at the exact same time?', options: ['Driver on left goes first', 'Driver on right goes first', 'Louder horn goes first', 'Bigger car goes first'], answerIndex: 1 },
  { q: 'What does a sign with a curved arrow and “25 MPH” below it mean?', options: ['Minimum speed', 'Recommended curve speed', 'Bridge weight', 'School bus stop'], answerIndex: 1 },
  { q: 'When parking uphill with a curb, which way should you turn your front wheels?', options: ['Toward the curb', 'Away from the curb', 'Straight ahead', 'Doesn’t matter'], answerIndex: 1 },
  { q: 'What does a white dashed lane line mean?', options: ['Never cross it', 'Lane changes allowed if safe', 'Railroad ahead', 'No parking'], answerIndex: 1 },
  { q: 'What does a sign showing a person with a flag in an orange diamond mean?', options: ['Parade ahead', 'Flagger / road worker ahead', 'Finish line', 'School crossing'], answerIndex: 1 },
  { q: 'What is the primary purpose of hazard lights on your car?', options: ['Park anywhere illegally', 'Warn others of a breakdown/hazard', 'Drive faster in rain', 'Signal a turn'], answerIndex: 1 },
];

export const DRIVING_RETRY_FEE = 45;

export function buildDrivingQuizPopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
  isRetry: boolean,
): PopupRequest {
  const item = pick(DRIVING_QUIZ);
  const feeText = isRetry ? ` (Retry fee: $${DRIVING_RETRY_FEE})` : ' (First attempt is free!)';

  return {
    id: uid('drv_quiz'),
    kicker: isRetry ? `Driving Test · $${DRIVING_RETRY_FEE}` : 'Driving Test 🚗',
    title: 'Road Sign & Rules Quiz',
    body: `${item.q}${feeText}`,
    buttons: item.options.map((opt, idx) => ({
      label: opt,
      variant: 'primary' as const,
      onClick: () => {
        const passed = idx === item.answerIndex;
        if (passed) {
          sfx.car(s.muted);
          sfx.stamp(s.muted);
          const happyGain = rand(10, 15);
          const carOffer = rollCarGiftOfferPopup(
            { ...s, hasLicense: true },
            onMutate,
            { immediate: true },
          );
          const logLine = isRetry
            ? `I paid $${DRIVING_RETRY_FEE} to retake my driving test and passed!`
            : 'I passed my driving test on the first try and got my driver’s license!';

          const nextPops: PopupRequest[] = [
            {
              id: uid('drv_pass'),
              kicker: 'License Earned',
              title: 'Passed!',
              tone: 'good',
              body: `${logLine} You officially have your driver’s license.`,
              dismissibleBackdrop: true,
            },
            ...(carOffer ? [carOffer] : []),
          ];

          onMutate((draft) => {
            markSeen(draft, 'drive_test_tried');
            markSeen(draft, 'drive_test_auto_prompted');
            if (isRetry) draft.cash -= DRIVING_RETRY_FEE;
            draft.hasLicense = true;
            draft.happiness = clamp(draft.happiness + happyGain);
            if (carOffer) markSeen(draft, 'parent_car_offer');
            addLog(draft, `🚗 ${logLine}`, 'milestone');
          }, nextPops);
        } else {
          const correctLabel = item.options[item.answerIndex];
          const logLine = `I failed my driving test! I’ll have to pay $${DRIVING_RETRY_FEE} if I want to take it again.`;
          onMutate(
            (draft) => {
              markSeen(draft, 'drive_test_tried');
              markSeen(draft, 'drive_test_auto_prompted');
              if (isRetry) draft.cash -= DRIVING_RETRY_FEE;
              draft.happiness = clamp(draft.happiness - rand(5, 10));
              addLog(draft, logLine, 'bad');
            },
            [
              {
                id: uid('drv_fail'),
                kicker: 'Failed',
                title: 'Wrong Answer',
                tone: 'bad',
                body: `The correct answer was: “${correctLabel}”.\n\nYou can retake the test under Activities → Driving Test for $${DRIVING_RETRY_FEE}.`,
                dismissibleBackdrop: true,
              },
            ],
          );
        }
      },
    })),
  };
}

export function rollAutoDrivingLicensePopup(
  s: CharacterState,
  onMutate: (fn: (draft: CharacterState) => void, nextPopups?: PopupRequest[]) => void,
): PopupRequest | null {
  if (s.hasLicense || s.jailYears > 0) return null;
  if (s.seenEvents?.includes('drive_test_auto_prompted')) return null;
  const reqAge = getDrivingAge(s.country);
  if (s.age !== reqAge) return null;

  markSeen(s, 'drive_test_auto_prompted');
  const isRetry = !!s.seenEvents?.includes('drive_test_tried');
  return {
    id: uid('drv_auto_intro'),
    kicker: 'Milestone!',
    title: `Old Enough to Drive!`,
    tone: 'good',
    body: `You’re finally ${reqAge}—the legal driving age in ${s.country}! Take your multiple-choice driver’s test now for free?`,
    buttons: [
      {
        label: 'Take the test',
        variant: 'primary',
        onClick: () => {
          onMutate(() => {}, [buildDrivingQuizPopup(s, onMutate, isRetry)]);
        },
      },
      {
        label: 'Maybe later',
        variant: 'secondary',
        onClick: () => {
          onMutate((draft) => {
            addLog(draft, `I reached the legal driving age in ${s.country} (${reqAge}) but put off taking my test for now.`);
          });
        },
      },
    ],
  };
}
