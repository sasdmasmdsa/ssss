import { FIRST_NAMES, LAST_NAMES } from './data';
import { addLog, createNpc } from './engine';
import { CharacterState, Gender, NPC, PopupRequest } from './types';
import { npcAgeOf, pick, rand, uid } from './utils';

const OLD_AGE_CAUSES = [
  'Natural causes',
  'Old age',
  'Heart failure',
  'Stroke',
  'Pneumonia',
  'Cancer',
];

const YOUNGER_DEATH_CAUSES = [
  'Car accident',
  'Illness',
  'Heart attack',
  'House fire',
  'Medical complications',
];

const PET_DEATH_CAUSES = [
  'Old age',
  'Natural causes',
  'Kidney failure',
  'Illness',
  'Cancer',
];

export const ADOPTION_REASONS = [
  'my biological parents were teenagers and unable to care for me',
  'my biological parents struggled with severe financial hardship',
  'my biological parents surrendered me to give me a better chance at life',
  'my biological mother passed away shortly after childbirth',
  'my biological parents went missing when I was an infant',
];

export function pickNpcDeathCause(npc: NPC, age: number): string {
  if (npc.deathCause) return npc.deathCause;
  if (npc.illness) return `Complications from ${npc.illness.toLowerCase()}`;
  return age >= 65 ? pick(OLD_AGE_CAUSES) : pick(YOUNGER_DEATH_CAUSES);
}

export function pickPetDeathCause(illness?: string): string {
  if (illness) return `Complications from ${illness.toLowerCase()}`;
  return pick(PET_DEATH_CAUSES);
}

/**
 * Step-Children Acquisition Rule:
 * Unmarried lovers' children stay ONLY on the partner's profile (`partnerChildren`).
 * Once married, promote them into `d.people` as Step-Children ordered chronologically by `becameStepAt`.
 */
export function onMarriagePromoteStepChildren(d: CharacterState, partner: NPC): void {
  const kids = partner.partnerChildren ?? [];
  if (!kids.length) return;
  kids.forEach((k, idx) => {
    const stepChild = createNpc({
      name: k.name,
      role: 'Child',
      gender: k.gender,
      rel: rand(42, 74),
      bornAt: k.bornAtPlayerAge,
      withPartner: partner.name,
      isStepChild: true,
      becameStepAt: d.age * 100 + idx, // preserves exact chronological acquisition order
    });
    d.people.push(stepChild);
    addLog(d, `${stepChild.name} became my step${k.gender === 'F' ? 'daughter' : 'son'} when I married ${partner.name}.`, 'milestone');
  });
  partner.partnerChildren = [];
}

/**
 * Divorce Rule: Immediately remove all Step-Children from the player's roster on divorce.
 * (Widowhood leaves Step-Children permanently in the roster.)
 */
export function onDivorceRemoveStepChildren(d: CharacterState): void {
  const hadStepKids = d.people.some((p) => p.role === 'Child' && p.isStepChild);
  if (!hadStepKids) return;
  d.people = d.people.filter((p) => !(p.role === 'Child' && p.isStepChild));
  addLog(d, 'After the divorce, my step-children left my household and roster.', 'bad');
}

/**
 * Valid heirs include both biological children and step-children.
 */
export function getEligibleHeirs(s: CharacterState): NPC[] {
  return s.people.filter((p) => p.role === 'Child');
}

/**
 * Annual Family Expansion (Step 2):
 * - Fertile parents may have a new Sibling or Half-Sibling (if remarried)
 * - Single parent may remarry, adding a Step-Parent & 0–2 Step-Siblings
 * - Adult siblings may have children -> Nieces & Nephews
 * - Adult children / step-children may have children -> Grandchildren
 */
export function tickAnnualFamilyExpansion(s: CharacterState, popups: PopupRequest[]): void {
  const bioParents = s.people.filter(
    (p) => (p.role === 'Mother' || p.role === 'Father') && !p.isStepParent,
  );
  const stepParents = s.people.filter(
    (p) => (p.role === 'Mother' || p.role === 'Father') && p.isStepParent,
  );
  const mom = bioParents.find((p) => p.role === 'Mother');
  const dad = bioParents.find((p) => p.role === 'Father');
  const momAge = mom ? npcAgeOf(mom, s.age) : 99;
  const dadAge = dad ? npcAgeOf(dad, s.age) : 99;

  // 1. Parent remarriage -> adds Step-Parent + 0–2 Step-Siblings
  if (
    s.age >= 1 &&
    s.age <= 35 &&
    bioParents.length === 1 &&
    stepParents.length === 0 &&
    Math.random() < 0.045
  ) {
    const aliveParent = bioParents[0];
    const spRole: 'Mother' | 'Father' = aliveParent.role === 'Mother' ? 'Father' : 'Mother';
    const spGender: Gender = spRole === 'Mother' ? 'F' : 'M';
    const spLast = pick(LAST_NAMES);
    const spName = `${pick(FIRST_NAMES[spGender])} ${spLast}`;
    const sp = createNpc({
      name: spName,
      role: spRole,
      gender: spGender,
      rel: rand(35, 72),
      fixedAge: Math.max(24, npcAgeOf(aliveParent, s.age) + rand(-5, 7)),
      isStepParent: true,
    });
    s.people.push(sp);
    addLog(
      s,
      `My ${aliveParent.role.toLowerCase()}, ${aliveParent.name}, married ${spName}, who is now my step${spRole.toLowerCase()}.`,
      'milestone',
    );
    const numStepKids = rand(0, 2);
    for (let i = 0; i < numStepKids; i += 1) {
      const kg: Gender = Math.random() < 0.5 ? 'F' : 'M';
      const sk = createNpc({
        name: `${pick(FIRST_NAMES[kg])} ${spLast}`,
        role: 'Sibling',
        gender: kg,
        rel: rand(32, 68),
        ageOffset: rand(-5, 7),
        isStepSibling: true,
        otherBioParent: spName,
      });
      s.people.push(sk);
      addLog(s, `I gained a new step${kg === 'F' ? 'sister' : 'brother'}, ${sk.name}.`);
    }
  }

  // 2. Parents having a new baby (Sibling or Half-Sibling if remarried)
  const canHaveBaby =
    (mom && momAge >= 18 && momAge <= 42) ||
    (dad && stepParents.length > 0 && npcAgeOf(stepParents[0], s.age) <= 42 && dadAge <= 55);
  const existingSibs = s.people.filter((p) => p.role === 'Sibling').length;
  if (canHaveBaby && existingSibs < 6 && s.age >= 1 && s.age <= 20 && Math.random() < 0.045) {
    const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
    const isHalf = stepParents.length > 0 || (mom && !dad);
    const otherParent = isHalf ? (stepParents[0]?.name ?? `${pick(FIRST_NAMES.M)} ${pick(LAST_NAMES)}`) : undefined;
    const baby = createNpc({
      name: `${pick(FIRST_NAMES[g])} ${s.lastName}`,
      role: 'Sibling',
      gender: g,
      rel: rand(60, 88),
      bornAt: s.age,
      isHalfSibling: isHalf || undefined,
      otherBioParent: otherParent,
    });
    s.people.push(baby);
    addLog(
      s,
      `My family welcomed ${baby.name}, my new ${isHalf ? 'half-' : ''}${g === 'F' ? 'sister' : 'brother'}!`,
      'milestone',
    );
  }

  // 3. Adult siblings having children -> Nieces & Nephews
  const adultSiblings = s.people.filter((p) => p.role === 'Sibling' && npcAgeOf(p, s.age) >= 22 && npcAgeOf(p, s.age) <= 42);
  const nephewsCount = s.people.filter((p) => p.role === 'Nephew').length;
  if (adultSiblings.length > 0 && nephewsCount < 5 && Math.random() < 0.06) {
    const parentSib = pick(adultSiblings);
    const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
    const neph = createNpc({
      name: `${pick(FIRST_NAMES[g])} ${parentSib.name.split(' ').slice(-1)[0] || s.lastName}`,
      role: 'Nephew',
      gender: g,
      rel: rand(55, 82),
      bornAt: s.age,
      withPartner: parentSib.name,
    });
    s.people.push(neph);
    addLog(s, `My sibling ${parentSib.name} welcomed a baby ${g === 'F' ? 'girl' : 'boy'}, ${neph.name}!`, 'milestone');
  }

  // 4. Adult children / step-children having children -> Grandchildren (severed if abandoned)
  const adultKids = s.people.filter(
    (p) => p.role === 'Child' && !p.abandoned && npcAgeOf(p, s.age) >= 22 && npcAgeOf(p, s.age) <= 44,
  );
  const grandkidsCount = s.people.filter((p) => p.role === 'Grandchild').length;
  if (adultKids.length > 0 && grandkidsCount < 8 && Math.random() < 0.065) {
    const parentKid = pick(adultKids);
    const g: Gender = Math.random() < 0.5 ? 'F' : 'M';
    const gk = createNpc({
      name: `${pick(FIRST_NAMES[g])} ${parentKid.name.split(' ').slice(-1)[0] || s.lastName}`,
      role: 'Grandchild',
      gender: g,
      rel: rand(70, 95),
      bornAt: s.age,
      withPartner: parentKid.name,
    });
    s.people.push(gk);
    addLog(s, `👶 My ${parentKid.isStepChild ? 'step' : ''}${parentKid.gender === 'F' ? 'daughter' : 'son'} ${parentKid.name} welcomed my new grand${g === 'F' ? 'daughter' : 'son'}, ${gk.name}!`, 'milestone');
    popups.push({
      id: uid('gk_born'),
      kicker: 'Growing Family',
      title: '👶 New Grandchild!',
      tone: 'good',
      body: `Your ${parentKid.gender === 'F' ? 'daughter' : 'son'} ${parentKid.name} just had a baby ${g === 'F' ? 'girl' : 'boy'} named ${gk.name}!`,
    });
  }
}
