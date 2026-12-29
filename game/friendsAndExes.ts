import { sfx } from './audio';
import { addLog } from './engine';
import { triggerLoverArgument } from './romanceAndParenting';
import { CharacterState, NPC, PopupRequest } from './types';
import { clamp, npcAgeOf, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

export interface PartyOption {
  prompt: string;
  journal: string;
  minAge: number;
  highIntensity?: boolean;
}

export const PARTY_POOL: PartyOption[] = [
  // Child / Teen Friendly
  {
    prompt: "Forehead crushing juice boxes at your friend's birthday party",
    journal: "I forehead crushed juice boxes at my friend's birthday party.",
    minAge: 3,
  },
  {
    prompt: 'Getting lit at the school book fair together',
    journal: 'I had a blast at the school book fair with my friend.',
    minAge: 5,
  },
  {
    prompt: "Wearing your favorite pajamas to a sleepover party at your friend's house",
    journal: "I wore my favorite pajamas to a sleepover party at my friend's house.",
    minAge: 5,
  },
  {
    prompt: "Going to a pizza party at your friend's house",
    journal: "I crushed seven slices of pizza when I attended a pizza party at my friend's house.",
    minAge: 5,
  },
  {
    prompt: "Going to your friend's family holiday party and playing [console] games",
    journal: "I played [console] games at my friend's family holiday party.",
    minAge: 6,
  },
  // All Ages / Social
  {
    prompt: "Attending one of your friend's exclusive 'Let's Play' gaming parties",
    journal: "I attended one of my best friend's exclusive 'Let's Play' gaming parties.",
    minAge: 10,
  },
  {
    prompt: "Attending your friend's family cookout",
    journal: "I went to my friend's family cookout.",
    minAge: 4,
  },
  {
    prompt: "Dressing in full cosplay with your friend to attend Comic-Con's Anime Dance Bash",
    journal: "My friend and I went to Comic-Con's Anime Dance Bash dressed in cosplay from head-to-toe.",
    minAge: 12,
  },
  {
    prompt: 'Eating scones and sipping Earl Grey with your friend at an afternoon tea party',
    journal: 'My friend and I got our dunk on with some scones and a cuppa at an afternoon tea party.',
    minAge: 8,
  },
  {
    prompt: 'Going to a costume party with your friend dressed as a [character]',
    journal: 'I had a blast dressing up as a [character] and going to a costume party with my friend.',
    minAge: 5,
  },
  {
    prompt: "Going to your friend's birthday bash to celebrate his/her existence",
    journal: "I went to my friend's birthday bash to celebrate his/her life.",
    minAge: 5,
  },
  {
    prompt: "Going to your friend's father's wedding reception",
    journal: "I went to my friend's father's wedding reception.",
    minAge: 6,
  },
  {
    prompt: 'Going wedding crashing with your friend',
    journal: 'I went wedding crashing with my friend.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: "Going with your friend to celebrate his/her cousin's graduation party",
    journal: "I enjoyed some celebratory cake with my friend at his/her cousin's graduation party.",
    minAge: 6,
  },
  {
    prompt: 'Playing spin the bottle/suck and blow with others at a house party',
    journal: 'I went to a house party with my friend, in which we all played spin the bottle/suck and blow.',
    minAge: 14,
  },
  {
    prompt: 'Wearing your sexiest swimsuit for some fun in the sun at a pool party',
    journal: 'My best friend and I both got second-degree sunburns when we spent several scantily clad hours baking under the sun at a pool party.',
    minAge: 16,
  },
  {
    prompt: "Attending your friend's crazy [Superhero] themed party at his/her house",
    journal: "I attended my friend's [Superhero] themed party.",
    minAge: 6,
  },
  // Adult / 18+ & High Craziness
  {
    prompt: 'Attending an orgy with your friend and some of his/her saucy friends',
    journal: 'My friend and I rubbed elbows, amongst other things, with some of his/her wild friends.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Doing keg stands at an epic rager',
    journal: 'I impressed the entire crowd by doing a 30-second keg stand at an epic rager I attended with my friend.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Enjoying charcuterie and oaky reds at a wine tasting party with your friend',
    journal: 'My friend and I enjoyed some charcuterie and oaky reds at a wine tasting event with some of his/her sommelier homies.',
    minAge: 18,
  },
  {
    prompt: 'Enjoying some libations at a cocktail party with your friend',
    journal: 'My friend and I drank some mint juleps that tickled our fancy at an elegant cocktail party.',
    minAge: 18,
  },
  {
    prompt: 'Getting the inside scoop on a listening party for a new hip-hop album',
    journal: 'My friend and I attended an exclusive album listening party.',
    minAge: 18,
  },
  {
    prompt: 'Going clubbing and popping bottles with your friend',
    journal: 'I went clubbing and popped bottles with my friend.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Going dancing at a rave with your friend',
    journal: 'My friend and I did some glow stick dancing when we partied all night at a rave.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Going out for some good conversation and cocktails with your friend',
    journal: 'I went out with my friend and enjoyed good conversation and strong cocktails.',
    minAge: 18,
  },
  {
    prompt: "Going to a holiday office party at your friend's work",
    journal: "I got hammered and embarrassed myself at my friend's work party after drinking six glasses of spiked eggnog.",
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Going to a home party where the host presented and sold makeup products',
    journal: 'I felt obligated to buy a makeup product at a home party I attended with my friend, but I ended up purchasing three items because I loved them so much.',
    minAge: 18,
  },
  {
    prompt: 'Going to a house party and playing beer pong with your friend',
    journal: 'My friend and I owned the beer pong scene at a house party we attended.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: "Going to a New Year's Eve gala at a swank nightclub",
    journal: "My friend and I shared a midnight kiss when the clock struck midnight at a swank New Year's Eve event we attended.",
    minAge: 18,
  },
  {
    prompt: 'Going to a raging tailgate party with your friend',
    journal: 'My friend and I indulged in an abundance of meats and beers at an epic pre-game tailgate party.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: "Going to a shindig to celebrate his/her friend's divorce",
    journal: "My friend and I laughed, cried, and partied at a get-together celebrating his/her friend's freshly signed divorce papers.",
    minAge: 18,
  },
  {
    prompt: 'Going to a toga party with your friend',
    journal: 'My friend and I got our Greek on at an awesome toga party.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Hobnobbing with the elite at a black-tie event',
    journal: 'My friend and I exchanged business cards with the elite at a black-tie event we attended.',
    minAge: 18,
  },
  {
    prompt: 'Making it rain at the strip club with your friend',
    journal: 'I created a shower of money at the strip club with my friend.',
    minAge: 18,
    highIntensity: true,
  },
  {
    prompt: 'Sipping Mai Tais and hula dancing at a luau with your friend',
    journal: "My friend and I got a taste of the aloha spirit when we got lei'd at a luau.",
    minAge: 18,
  },
  {
    prompt: 'Sipping martinis at a masquerade ball',
    journal: 'My friend and I sipped dirty martinis and tangoed with masked strangers at a masquerade ball.',
    minAge: 18,
  },
];

export const RUMOR_POOL: string[] = [
  'Your friend compulsively touches everything he/she sees with both hands.',
  'Your friend drunkenly hooked up with [person] at a party once.',
  'Your friend has [phobia].',
  'Your friend has not just one, but many venereal diseases.',
  "Your friend hates all genres of music and can't stand melodic tones.",
  'Your friend is addicted to [substance].',
  'Your friend is a foreign undercover spy.',
  'Your friend is incredibly turned on by [object].',
  'Your friend is the foreign prince that scammed hundreds of people out of their hard-earned cash.',
  'Your friend is turned on by the mere sight of a fictional fantasy groundskeeper.',
  'Your friend makes out with a photo of [person] every time he/she uses the restroom.',
  "Your friend's father said that he/she was the biggest mistake of his life.",
  "Your friend's mother fed him/her like a bird for years.",
  "Your friend's mother never loved him/her.",
  'Your friend thinks [food] is disgusting.',
  "Your friend won't let anyone see a picture of him/her without meticulously Photoshopping it first.",
];

export const PRANK_POOL: string[] = [
  'Anonymously gifting your friend a delicious, caramel-dunked onion.',
  "Cutting out a cardboard silhouette of a [insect] and placing it on the inside of your friend's lamp shade.",
  "Dressing up in a slasher costume and scaring your friend when he/she left his/her house late at night.",
  'Giving your friend a plate of sandwich cookies, after replacing the sweet cream filling with toothpaste.',
  'Giving your friend a plate of oatmeal raisin cookies and telling them they were chocolate chip.',
  "Hiding three of your friend's things, but telling him/her you hid four.",
  "Licking the flavoring off all of your friend's [chips] and then putting them back in the bag.",
  'Pantsing your friend in front of his/her other friends.',
  "Posting an advertisement online for free purebred golden retriever puppies using your friend's name and phone number.",
  "Putting tacks in your friend's shoes.",
  "Replacing the deodorant in your friend's deodorant stick with cream cheese.",
  "Replacing your friend's family photos with a variety of different pictures of yourself.",
  "Sending your friend a secret glitter bomb package that blew up in his/her face.",
  "Setting [number] separate alarms on your friend's phone for a couple hours before he/she needs to wake up.",
  "Signing your friend up for a subscription to '[Name]' magazine.",
  "Stealing your friend's lawn ornament and placing it in your garden.",
  "Toilet papering your friend's house.",
];

export const CREATOR_CHANNEL_POOL: string[] = [
  'Annika Osterlund', 'Aphmau', 'AyChristeneGames', 'AzzyLand', 'Bijuu Mike', 'Call Me Kevin',
  'CaptainSauce', 'Carmen King', 'Clare Siobhan', 'Danny Jesden', 'DanTDM', 'Dariya Rain',
  'Deligracy', 'Dois Marmotas', 'Drae', 'Drew Durnil', 'Fernanfloo', 'FlyGunCZ',
  'funBABE', 'Gloom', 'HaleyJean ASMR', 'iamSanna', 'iHasCupquake', 'ItsFunneh',
  'Jacksepticeye', 'Jelly', 'jennxpenn', 'Joey Graceffa', 'Jr e Mi', 'Kelsey Impicciche',
  'Kwebbelkop', 'Kubz Scouts', 'Lavender Towne', 'LaurenzSide', 'LazarBeam', 'lonniedos',
  'LubaTV', 'Lucas', 'MacNcheeseP1z', 'Markiplier', 'MattShea', 'MaxPalaro',
  'MxR Plays', 'O Jean Luca', 'oompaville', 'Oyun Konsolu', 'PewDiePie', 'Plumbella',
  'Razzbowski', 'Simplynessa15', 'SSSniperWolf', 'SSundee', 'T3ddy', 'Tanya Bregar',
  'TheOrionSound', 'VanossGaming', 'Vixella', 'windy31', 'Yammy', 'ZaiLetsPlay',
];

export const CONCERT_ARTISTS: string[] = [
  'Taylor Swift', 'Drake', 'Kendrick Lamar', 'Billie Eilish', 'Bad Bunny', 'The Weeknd',
  'Olivia Rodrigo', 'Dua Lipa', 'Coldplay', 'SZA', 'Bruno Mars', 'Doja Cat',
  'Arctic Monkeys', 'Ariana Grande', 'Travis Scott', 'Harry Styles', 'Sabrina Carpenter', 'Foo Fighters',
];

const CONSOLES = ['PlayStation', 'Xbox', 'Nintendo Switch', 'Wii', 'Dreamcast'];
const CHARACTERS = ['vampire', 'pirate', 'astronaut', 'banana', 'cyberpunk detective', 'wizard'];
const SUPERHEROES = ['Spider-Man', 'Batman', 'Wonder Woman', 'Iron Man', 'X-Men', 'Black Panther'];
const PHOBIAS = ['fear of ducks', 'arachnophobia', 'fear of mayonnaise', 'fear of escalators', 'fear of belly buttons'];
const SUBSTANCES = ['cough syrup', 'energy drinks', 'whiskey', 'diet soda', 'gas station sushi'];
const OBJECTS = ['garden gnomes', 'bubble wrap', 'tax forms', 'toasters', 'traffic cones'];
const FOODS = ['pizza', 'tacos', 'chocolate', 'french fries', 'ice cream'];
const INSECTS = ['cockroach', 'tarantula', 'centipede', 'praying mantis', 'giant moth'];
const CHIPS = ['Doritos', 'Cool Ranch chips', 'Takis', 'Cheez-Its', 'sour cream chips'];
const MAGAZINES = ['Cat Fancy', 'Extreme Couponing Weekly', 'Toe Jam Digest', 'Mullet Monthly', 'Tractor Enthusiast'];

function pronounSwap(text: string, npc: NPC): string {
  const f = npc.gender === 'F';
  return text
    .replace(/his\/her/g, f ? 'her' : 'his')
    .replace(/him\/her/g, f ? 'her' : 'him')
    .replace(/he\/she/g, f ? 'she' : 'he');
}

export function pickPartyOption(playerAge: number, craziness: number): PartyOption {
  const eligible = PARTY_POOL.filter((p) => playerAge >= p.minAge);
  const weighted = eligible.map((p) => {
    let w = 1;
    if (p.highIntensity) w = craziness >= 65 ? 3.2 : craziness >= 40 ? 1.3 : 0.45;
    if (playerAge >= 18 && p.minAge >= 18) w *= 1.5;
    return { p, w };
  });
  const total = weighted.reduce((acc, x) => acc + x.w, 0);
  let r = Math.random() * total;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.p;
  }
  return eligible[0] ?? PARTY_POOL[0];
}

export function formatPartyText(text: string, npc: NPC): string {
  return pronounSwap(text, npc)
    .replace(/\[console\]/g, () => pick(CONSOLES))
    .replace(/\[character\]/g, () => pick(CHARACTERS))
    .replace(/\[Superhero\]/g, () => pick(SUPERHEROES));
}

export function formatRumorText(s: CharacterState, npc: NPC): string {
  const other = pick(s.people.filter((p) => p.id !== npc.id && p.diedAt == null))?.name ?? 'a stranger';
  return pronounSwap(pick(RUMOR_POOL), npc)
    .replace(/\[person\]/g, other)
    .replace(/\[phobia\]/g, () => pick(PHOBIAS))
    .replace(/\[substance\]/g, () => pick(SUBSTANCES))
    .replace(/\[object\]/g, () => pick(OBJECTS))
    .replace(/\[food\]/g, () => pick(FOODS));
}

export function formatPrankText(npc: NPC): string {
  return pronounSwap(pick(PRANK_POOL), npc)
    .replace(/\[insect\]/g, () => pick(INSECTS))
    .replace(/\[chips\]/g, () => pick(CHIPS))
    .replace(/\[number\]/g, () => String(rand(8, 25)))
    .replace(/\[Name\]/g, () => pick(MAGAZINES));
}

/**
 * Strict Minor/Adult Legal Gate (Step 4):
 * - Blocks if one person is < 18 and the other is >= 18.
 * - Blocks if either person is below minAge (e.g., 16 for Hook Up, 12 for school Ask Out).
 */
export function isAgeGapLegalForRomance(
  playerAge: number,
  npcAge: number,
  minAge = 16,
): boolean {
  if (playerAge < minAge || npcAge < minAge) return false;
  if ((playerAge < 18 && npcAge >= 18) || (playerAge >= 18 && npcAge < 18)) return false;
  return true;
}

/**
 * Authority Figure Fraternization Check when befriending Teachers, Supervisors, or Military Officers.
 */
export function tryBefriendPopupOrOutcome(
  s: CharacterState,
  npc: NPC,
  onMutate: MutateFn,
): { ok: boolean; pop?: PopupRequest; title: string; msg: string } {
  const isMilitary = Boolean(s.work?.title && /soldier|private|sergeant|officer|lieutenant|captain|marine|navy|army/i.test(s.work.title));
  const isAuthority = npc.role === 'Faculty' || Boolean(npc.isSupervisor) || (isMilitary && npc.role === 'Coworker');
  if (!isAuthority) {
    return {
      ok: true,
      title: 'New Friend!',
      msg: `${npc.name} is now in my Friends list.`,
    };
  }
  const prof = npc.professionalism ?? rand(45, 92);
  const cool = npc.coolness ?? rand(20, 82);
  const odds = clamp(Math.round(cool * 0.65 - prof * 0.45 + npc.rel * 0.3), 10, 85) / 100;
  if (Math.random() < odds) {
    return {
      ok: true,
      title: 'New Friend!',
      msg: `${npc.name} broke the ice and agreed to be friends!`,
    };
  }
  if (isMilitary && Math.random() < 0.55) {
    return {
      ok: false,
      title: 'Fraternization Reprimand!',
      msg: `${npc.name} reported your attempt to fraternize to the chain of command!`,
      pop: {
        id: uid('mil_frat'),
        kicker: 'Chain of Command',
        title: 'Fraternization Reprimand',
        tone: 'bad',
        body: `Your attempt to befriend ${npc.name} violated military fraternization rules. You received a formal reprimand.`,
        buttons: [
          {
            label: 'Accept',
            variant: 'primary',
            onClick: () =>
              onMutate((d) => {
                const target = d.people.find((p) => p.id === npc.id);
                if (target) target.rel = clamp(target.rel - 18);
                if (d.work) d.work.performance = clamp(d.work.performance - 18);
                d.happiness = clamp(d.happiness - 10);
                addLog(d, `I received a formal reprimand for attempting to fraternize with ${npc.name}.`, 'bad');
              }),
          },
        ],
      },
    };
  }
  return {
    ok: false,
    title: 'Kept It Professional',
    msg: `${npc.name} politely declined to be friends outside of ${npc.role === 'Faculty' ? 'school' : 'work'}.`,
  };
}

/**
 * Single Best Friend Rule: upgrades candidate and downgrades any previous Best Friend with a rel penalty.
 */
export function buildBestFriendOfferAction(
  s: CharacterState,
  npc: NPC,
  onMutate: MutateFn,
): PopupRequest {
  const oldBf = s.people.find((p) => p.role === 'Friend' && p.isBestFriend && p.id !== npc.id);
  const acceptOdds = clamp(Math.round(npc.rel * 0.8 + s.looks * 0.1 - 12), 18, 92) / 100;
  const accepted = Math.random() < acceptOdds;

  if (!accepted) {
    return {
      id: uid('bf_rej'),
      kicker: 'Best Friends',
      title: 'Turned Down',
      tone: 'bad',
      body: `${npc.name} said they aren't ready to call you their best friend yet.`,
      buttons: [
        {
          label: 'OK',
          variant: 'primary',
          onClick: () =>
            onMutate((d) => {
              const target = d.people.find((p) => p.id === npc.id);
              if (target) {
                target.rel = clamp(target.rel - rand(10, 18));
                target.interactedThisYear = true;
              }
              addLog(d, `${npc.name} turned down my offer to become best friends.`);
            }),
        },
      ],
    };
  }

  return {
    id: uid('bf_acc'),
    kicker: 'Best Friends',
    title: `💛 Best Friends with ${npc.name}!`,
    tone: 'good',
    body: oldBf
      ? `${npc.name} accepted! Your previous best friend, ${oldBf.name}, was downgraded to a regular friend and is hurt.`
      : `${npc.name} happily agreed to become your best friend!`,
    buttons: [
      {
        label: 'Awesome!',
        variant: 'primary',
        onClick: () =>
          onMutate(
            (d) => {
              if (oldBf) {
                const prev = d.people.find((p) => p.id === oldBf.id);
                if (prev) {
                  prev.isBestFriend = false;
                  prev.rel = clamp(prev.rel - rand(25, 40));
                  addLog(d, `${prev.name} was hurt after I replaced them as my best friend.`, 'bad');
                }
              }
              const target = d.people.find((p) => p.id === npc.id);
              if (target) {
                target.isBestFriend = true;
                target.rel = clamp(target.rel + 12);
                target.interactedThisYear = true;
              }
              d.happiness = clamp(d.happiness + 10);
              addLog(d, `💛 ${npc.name} and I became best friends!`, 'milestone');
            },
            undefined,
            true,
          ),
      },
    ],
  };
}

/**
 * Escalate a Friend to Enemy if relationship hits 0 (instead of removing them).
 */
export function maybeEscalateFriendToEnemy(npc: NPC): boolean {
  if (npc.role === 'Friend' && npc.rel <= 0) {
    npc.role = 'Enemy';
    npc.isBestFriend = false;
    return true;
  }
  return false;
}

/**
 * Incoming Prank Event from a Friend (Laugh It Off, Insult, or Assault).
 */
export function buildIncomingPrankPopup(
  s: CharacterState,
  friend: NPC,
  onMutate: MutateFn,
): PopupRequest {
  const prankText = formatPrankText(friend);
  return {
    id: uid('fr_inprank'),
    kicker: 'Pranked!',
    title: `🤡 ${friend.name}`,
    body: `Your friend, ${friend.name}, pulled a prank on you:\n"${prankText}"\n\nHow will you react?`,
    buttons: [
      {
        label: 'Laugh It Off',
        variant: 'primary',
        onClick: () =>
          onMutate((d) => {
            const t = d.people.find((p) => p.id === friend.id);
            if (t) {
              t.rel = clamp(t.rel + 8);
              t.interactedThisYear = true;
            }
            d.happiness = clamp(d.happiness + 5);
            addLog(d, `I laughed off the prank ${friend.name} pulled on me.`);
          }),
      },
      {
        label: 'Insult Them',
        variant: 'secondary',
        onClick: () =>
          onMutate((d) => {
            const t = d.people.find((p) => p.id === friend.id);
            if (t) {
              t.rel = clamp(t.rel - rand(16, 28));
              t.interactedThisYear = true;
              if (maybeEscalateFriendToEnemy(t)) {
                addLog(d, `I insulted ${t.name} over their prank and we became enemies!`, 'bad');
                return;
              }
            }
            addLog(d, `I insulted ${friend.name} after they pranked me.`);
          }),
      },
      {
        label: 'Assault Them',
        variant: 'danger',
        onClick: () => {
          sfx.damage(s.gender, s.muted);
          onMutate((d) => {
            const t = d.people.find((p) => p.id === friend.id);
            if (t) {
              t.rel = clamp(t.rel - rand(35, 55));
              t.interactedThisYear = true;
              maybeEscalateFriendToEnemy(t);
            }
            d.karma = clamp(d.karma - 15);
            addLog(d, `I assaulted ${friend.name} after their prank! We are done as friends.`, 'bad');
          });
        },
      },
    ],
  };
}

/**
 * Watch Videos Creator Selector Popup with audio/visual celebration cue.
 */
export function buildWatchVideosPopup(
  s: CharacterState,
  npc: NPC,
  onMutate: MutateFn,
): PopupRequest {
  const sample = [...CREATOR_CHANNEL_POOL].sort(() => Math.random() - 0.5).slice(0, 12);
  return {
    id: uid('watch_vid'),
    kicker: 'Watch Videos',
    title: `Watch Videos with ${npc.name}`,
    body: 'Pick a creator channel to binge together:',
    select: {
      label: 'Creator Channel',
      options: sample.map((ch) => ({ label: ch, value: ch })),
      defaultValue: sample[0],
      actionLabel: 'Watch',
      onConfirm: (creator) => {
        sfx.win(s.muted);
        onMutate(
          (d) => {
            const target = d.people.find((p) => p.id === npc.id);
            if (target) {
              target.rel = clamp(target.rel + rand(8, 14));
              target.interactedThisYear = true;
            }
            d.happiness = clamp(d.happiness + 7);
            addLog(d, `I binged ${creator} videos with ${npc.name}!`, 'milestone');
          },
          undefined,
          true,
        );
      },
    },
  };
}

/**
 * Escalate repeated bothering/stalking of an Ex into a Restraining Order or lethal retaliation.
 */
export function evaluateExRestrainingOrder(
  s: CharacterState,
  ex: NPC,
  isStalking: boolean,
  onMutate: MutateFn,
): PopupRequest[] {
  const count = (ex.exBotherCount ?? 0) + 1;
  const roOdds = isStalking ? 0.36 + count * 0.14 : count >= 3 ? 0.3 : 0;
  const lethalOdds = isStalking && ex.stats.Craziness >= 75 ? 0.16 : 0;

  if (Math.random() < lethalOdds) {
    sfx.damage(s.gender, s.muted);
    return [
      {
        id: uid('ex_retal'),
        kicker: 'Retaliation!',
        title: `⚠️ ${ex.name} Snapped!`,
        tone: 'bad',
        body: `While you were stalking ${ex.name}, they spotted you and attacked you in a fit of rage!`,
        buttons: [
          {
            label: 'OK',
            variant: 'danger',
            onClick: () =>
              onMutate((d) => {
                const dmg = rand(45, 95);
                d.health = clamp(d.health - dmg);
                addLog(d, `🩸 My crazed ex, ${ex.name}, retaliated while I stalked them! (-${dmg} Health)`, 'bad');
                if (d.health <= 0) {
                  d.dead = true;
                  d.deathCause = `Killed by ex ${ex.name} during a stalking confrontation`;
                }
              }),
          },
        ],
      },
    ];
  }

  if (Math.random() < roOdds) {
    const pops: PopupRequest[] = [
      {
        id: uid('ex_ro'),
        kicker: 'Legal Notice',
        title: 'Restraining Order Filed!',
        tone: 'bad',
        body: `${ex.name} had enough of your behavior and obtained a court-ordered Restraining Order against you. All contact is now locked.`,
        buttons: [{ label: 'OK', variant: 'primary' }],
      },
    ];
    if (s.people.some((p) => p.role === 'Partner')) {
      const arg = triggerLoverArgument(s, 'restraining_order', onMutate);
      if (arg) pops.push(arg);
    }
    onMutate((d) => {
      const target = d.people.find((p) => p.id === ex.id);
      if (target) {
        target.restrainingOrder = true;
        target.rel = 0;
        target.exBotherCount = count;
      }
      d.happiness = clamp(d.happiness - 14);
      addLog(d, `⚖️ ${ex.name} filed a restraining order against me!`, 'bad');
    });
    return pops;
  }

  onMutate((d) => {
    const target = d.people.find((p) => p.id === ex.id);
    if (target) target.exBotherCount = count;
  });
  return [];
}

export function getNpcAgeSafe(npc: NPC, playerAge: number): number {
  return npcAgeOf(npc, playerAge);
}
