import { sfx } from './audio';
import { rollAddictionExposure } from './addictionSystem';
import { addLog } from './engine';
import { buildArrestPipelinePopup } from './justiceEvents';
import { CharacterState, PopupRequest } from './types';
import { clamp, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

interface DailyChoice {
  label: string;
  journal?: string;
  happ?: number;
  smarts?: number;
  karma?: number;
  health?: number;
  looks?: number;
  rel?: number;
  arrestChance?: number;
  arrestCrime?: string;
  blastChance?: number;
  alcoholCheck?: boolean;
}

interface DailyHolidayDef {
  title: string;
  body: string;
  choices: DailyChoice[];
  requiresSchool?: boolean;
  requiresPartner?: boolean;
  requiresFemale?: boolean;
}

const c = (
  label: string,
  opts: Omit<DailyChoice, 'label'> = {},
): DailyChoice => ({ label, ...opts });

export const DAILY_HOLIDAYS: Record<string, DailyHolidayDef> = {
  // --- APRIL ---
  '4-19': {
    title: '📅 April 19th — National Garlic Day',
    body: 'In honor of National Garlic Day, some food-geek friends are inviting you over to help innovate new ways to make unique garlic-flavored foods.\nWhat will you suggest?',
    choices: [
      c("I'm happy with garlic toast", { happ: 6, smarts: 2 }),
      c('Candied garlic cheesecake', { happ: 4 }),
      c('Garlic cloves dipped in chocolate', { happ: 2, smarts: -2 }),
      c('Peanut butter and jelly garlic sandwich', { happ: 2, smarts: -2 }),
    ],
  },
  '4-23': {
    title: '📅 April 23rd — International Nose Picking Day',
    body: "People around the world are celebrating International Nose Picking Day today, and you're in a conundrum on how to best celebrate the festive annual event.\nWhat will you do?",
    choices: [
      c("Use a tissue to clear 'em out", { smarts: 4, karma: 2 }),
      c("Pick my friend's nose", { happ: 4, rel: -6 }),
      c('Go raw with your finger', { happ: 2, smarts: -2 }),
      c('No thanks!', { smarts: 2 }),
    ],
  },
  '4-24': {
    title: '📅 April 24th — Pigs-in-a-Blanket Day',
    body: "You're celebrating Pigs-in-a-Blanket Day by munching on some treats, when you start to ponder the best ways to consume hot dogs. How are hot dogs best served?",
    choices: [
      c('Pigs-in-a-blanket', { happ: 6 }),
      c('Hot dog with a bun', { happ: 6 }),
      c('Hot dog in a tortilla', { happ: 4 }),
      c('Frank and beans', { happ: 4 }),
    ],
  },

  // --- MAY ---
  '5-6': {
    title: '📅 May 6th — National Tourist Appreciation Day',
    body: "You're at a coffeehouse downtown with some friends on National Tourist Appreciation Day when the conversation arises about which characteristic makes it easy to identify a tourist. What do you think?",
    choices: [
      c('The luggage', { happ: 4 }),
      c('The unusual fashion', { happ: 4 }),
      c('The camera', { happ: 4 }),
      c('The map', { happ: 4 }),
    ],
  },
  '5-8': {
    title: '📅 May 8th — National Have a Coke Day',
    body: "You're at a diner with some friends ordering drinks when the server informs you it's National Have a Coke Day today.\nWhat will you order?",
    choices: [
      c('Coke, please', { happ: 6 }),
      c('Diet Coke, please', { happ: 4 }),
      c("I'll take a Pepsi instead", { happ: 4, karma: -2 }),
      c('Water', { health: 4 }),
    ],
  },
  '5-9': {
    title: '📅 May 9th — Tear the Tags Off the Mattress Day',
    body: "You've been waiting all year, and the big day has finally arrived! It's Tear the Tags Off the Mattress Day today. What will you do?",
    choices: [
      c('Go to a mattress store and tear away', { happ: -4, karma: -8, arrestChance: 0.5, arrestCrime: 'Vandalism' }),
      c('Make a tag-tearing social media post', { happ: 4 }),
      c('Start a petition to legalize tag tearing', { karma: 4, smarts: 2 }),
      c('Respect the tags!', { karma: 4 }),
    ],
  },
  '5-10': {
    title: '📅 May 10th — National Clean Your Room Day',
    body: "It's National Clean Your Room Day today, and as you sit in your messy bedroom, you begin to question the reason why someone would want to make their bed every day.\nWhat is the best reason?",
    choices: [
      c('It looks nice', { happ: 4 }),
      c('It starts the day off productively', { smarts: 4, happ: 4 }),
      c('It discourages napping', { smarts: 2 }),
      c("I got nothin'", { happ: 2 }),
    ],
  },
  '5-11': {
    title: '📅 May 11th — National Eat What You Want Day',
    body: 'You just woke up and discover on your news feed that today is National Eat What You Want Day. Which meal lineup will you choose?',
    choices: [
      c('Bacon & eggs, pizza, chicken & waffles', { happ: 8, health: -2 }),
      c('Pancakes, mac & cheese, and pad Thai', { happ: 8, health: -2 }),
      c('Donuts, tacos, and steak', { happ: 8, health: -2 }),
      c('Oatmeal, soup, and a vegan chopped salad', { health: 6, smarts: 2 }),
    ],
  },
  '5-12': {
    requiresSchool: true,
    title: '📅 May 12th — National Limerick Day',
    body: "It's National Limerick Day, and you've been asked to write a limerick for the poetry event at your school.\nWhat will you write about?",
    choices: [
      c('Crazy Big Break characters', { happ: 6, smarts: 8 }),
      c('Wild heists & crime', { happ: 4 }),
      c('Big Break legends', { happ: 6, smarts: 8 }),
      c('Hollywood fame', { happ: 6 }),
    ],
  },
  '5-13': {
    title: '📅 May 13th — National Leprechaun Day',
    body: "Today is National Leprechaun Day. To celebrate, you decide to dress up as a leprechaun.\nWho will it be?",
    choices: [
      c('Lucky the Boston Celtic', {
        health: -12,
        happ: -8,
        journal: 'I dressed as Lucky the Boston Celtic in honor of National Leprechaun Day. I got punched in the nose by a Los Angeles Lakers fan while walking down the street, so it turned out to be a rather unlucky day.',
      }),
      c("Leprechaun from 'Leprechaun'", {
        happ: 6,
        journal: "I had a blast dressed up as Leprechaun from the 'Leprechaun' movies. I spent the entire day scaring people in honor of National Leprechaun Day.",
      }),
      c('Lucky from Lucky Charms', { happ: 6 }),
      c("I'll pass this year", {}),
    ],
  },
  '5-14': {
    title: '📅 May 14th — Chicken Dance Day',
    body: "It's Chicken Dance Day, and you're excited to join some friends in a flash-mob style chicken dance. Where will you suggest?",
    choices: [
      c('A Chick-fil-A restaurant', { happ: 6, journal: 'On Chicken Dance Day, I joined some friends at a flash-mob style chicken dance at a Chick-fil-A restaurant.' }),
      c("A farmer's front porch", { happ: 6, journal: "On Chicken Dance Day, I joined some friends at a flash-mob style chicken dance at a farmer's front porch." }),
      c('A local butcher shop', { happ: 6, journal: 'On Chicken Dance Day, I joined some friends at a flash-mob style chicken dance at a local butcher shop.' }),
      c('A random courthouse wedding', { happ: 8, journal: 'On Chicken Dance Day, I joined some friends at a flash-mob style chicken dance at a random courthouse wedding.' }),
    ],
  },
  '5-15': {
    title: '📅 May 15th — International Day of Families',
    body: "Today is International Day of Families. Which TV or movie family would you most like to be a part of?",
    choices: [
      c('The Kardashians', { happ: 4 }),
      c('The Simpsons', { happ: 6 }),
      c('The Modern Family', { happ: 6 }),
      c('The Grinch family', { happ: 4 }),
    ],
  },
  '5-16': {
    title: '📅 May 16th — National Mimosa Day',
    body: 'In honor of National Mimosa Day, you join some friends at brunch. What is the ideal ratio of orange juice to champagne in a mimosa?',
    choices: [
      c('50%/50%', { happ: 6 }),
      c('75% orange juice & 25% champagne', { happ: 4 }),
      c('25% orange juice & 75% champagne', { happ: 6 }),
      c('Just the juice, please', { health: 4 }),
    ],
  },
  '5-17': {
    title: '📅 May 17th — National Walnut Day',
    body: "On National Walnut Day, your friend says they don't like walnuts, so you decide to bake something to change their mind. What will you bake?",
    choices: [
      c('Dark chocolate walnut brownies', { happ: 6, rel: 6 }),
      c('Chocolate chip walnut cookies', { happ: 6, rel: 6 }),
      c('Mocha walnut pie', { happ: 6, rel: 6 }),
      c('Maple walnut fudge', { happ: 6, rel: 6 }),
    ],
  },
  '5-18': {
    title: '📅 May 18th — No Dirty Dishes Day',
    body: "It's time to celebrate No Dirty Dishes Day by not dirtying any dishes.\nHow will you go about it?",
    choices: [
      c('Eat out every meal', { happ: 6 }),
      c('Use disposable plates and plasticware', { happ: 4 }),
      c('Fast for the day', { health: 2 }),
      c('Go about things as usual', {}),
    ],
  },
  '5-19': {
    requiresPartner: true,
    title: "📅 May 19th — National Devil's Food Cake Day",
    body: "It's National Devil's Food Cake Day today, and you debate how this decadent dessert earned its name. What do you think?",
    choices: [
      c('The diabolical calorie content', { happ: 4 }),
      c("It's the opposite of angel food cake", { smarts: 4, happ: 4 }),
      c('Its addicting nature', { happ: 4 }),
      c('I have no idea', {}),
    ],
  },
  '5-20': {
    title: '📅 May 20th — Flower Day',
    body: 'Today is Flower Day, which causes you to reflect on the benefits flowers provide.\nWhich is the best thing about flowers?',
    choices: [
      c('The environments they create', { happ: 4, karma: 2 }),
      c("The flower's sacrificial love", { happ: 4 }),
      c('Their relationships with bees', { smarts: 4, karma: 2 }),
      c('Flowers are overrated', { happ: -2 }),
    ],
  },
  '5-21': {
    title: '📅 May 21st — National Waitstaff Day',
    body: "It's National Waitstaff Day, and you want to pay your respects by patronizing a favorite restaurant.\nWhere will you go?",
    choices: [
      c('A French restaurant', { happ: 6, karma: 4 }),
      c('A mom-and-pop restaurant', { happ: 6, karma: 6 }),
      c('A barbecue restaurant', { happ: 6, karma: 4 }),
      c('A Chinese restaurant', { happ: 6, karma: 4 }),
    ],
  },
  '5-22': {
    title: '📅 May 22nd — International Day for Biological Diversity',
    body: 'International Day for Biological Diversity has arrived. How will you participate in this important day?',
    choices: [
      c('Go to an environmental rally', { karma: 6, happ: 4 }),
      c('Participate in an environmental clean-up', { karma: 8, happ: 4 }),
      c('Watch a documentary about the topic', { smarts: 6 }),
      c('Maybe next year', {}),
    ],
  },
  '5-23': {
    title: '📅 May 23rd — National Taffy Day',
    body: "A friend pulls out a sack of candy for National Taffy Day and asks which type you like the most.\nWhich will you select?",
    choices: [
      c('Salt water taffy', { happ: 6 }),
      c('Laffy Taffy', { happ: 6 }),
      c('Bit-o-Honey', { happ: 6 }),
      c('Taffy sucks!', { happ: -2 }),
    ],
  },
  '5-24': {
    title: "📅 May 24th — National Brother's Day",
    body: "It's National Brother's Day today, which causes you to reflect on the ways brothers greet each other.\nWhich one do you like the most?",
    choices: [
      c('Bro!', { happ: 4, rel: 4 }),
      c('Bruh', { happ: 4, rel: 4 }),
      c("Brotha'", { happ: 4, rel: 4 }),
      c('Brother', { happ: 4, rel: 4 }),
    ],
  },
  '5-25': {
    title: '📅 May 25th — National Wine Day',
    body: 'Your wine-snob neighbor offers you mad respect if you can name which red grape makes Burgundy wine. What will you say?',
    choices: [
      c('Cabernet Sauvignon', { smarts: -2 }),
      c('Syrah', { smarts: -2 }),
      c('Pinot Noir', { smarts: 8, happ: 6 }),
      c('I have no idea', {}),
    ],
  },
  '5-26': {
    title: '📅 May 26th — National Paper Airplane Day',
    body: 'A debate erupts with your friends over which attribute makes the best paper airplane.\nWhat will you say?',
    choices: [
      c('Time aloft', { happ: 4, smarts: 2 }),
      c('Acrobatics', { happ: 4 }),
      c('The paper', { smarts: 2 }),
      c('Distance', { happ: 4, smarts: 2 }),
    ],
  },
  '5-27': {
    title: '📅 May 27th — National Sunscreen Day',
    body: 'Your artist friend wants to recreate a famous work of art on your back using different SPF sunscreens while you tan for two hours. Which will you choose?',
    choices: [
      c("Banksy's Balloon Girl", { happ: 4, looks: -2 }),
      c("Van Gogh's Sunflowers", { happ: 4, looks: -2 }),
      c("Picasso's Guernica", { happ: 4, looks: -2 }),
      c('Sounds like a bad idea', { smarts: 6, health: 4 }),
    ],
  },
  '5-28': {
    title: '📅 May 28th — National Hamburger Day',
    body: 'On National Hamburger Day, you debate with friends over which fast-food burger joint has the best social media account.\nWhat say you?',
    choices: [
      c("Wendy's. All. Day. Long.", { happ: 6 }),
      c("McDonald's", { happ: 4 }),
      c('Burger King', { happ: 4 }),
      c("I'm not interested in fast food", {
        smarts: 2,
        journal: "I told my friends that I have no interest in the social media accounts of fast food chains. If I want to look at fake food, I'll buy some Twinkies.",
      }),
    ],
  },
  '5-29': {
    title: '📅 May 29th — Learn About Composting Day',
    body: "An eco-conscious neighbor stops by on Learn About Composting Day offering a free bag of composting material. Which will you accept?",
    choices: [
      c('A bag of eggshells', { karma: 4, journal: 'A friendly, eco-conscious neighbor gave me a free bag of eggshells on Learn About Composting Day.' }),
      c('A bag of used coffee grounds', { karma: 4, journal: 'A friendly, eco-conscious neighbor gave me a free bag of used coffee grounds on Learn About Composting Day.' }),
      c('A bag of organic manure', { karma: 4, journal: 'A friendly, eco-conscious neighbor gave me a free bag of organic manure on Learn About Composting Day.' }),
      c('Thanks, but no thanks', {}),
    ],
  },
  '5-30': {
    title: '📅 May 30th — National Mint Julep Day',
    body: 'Friends invited you over to celebrate National Mint Julep Day and asked you to bring one essential ingredient. Which will you bring?',
    choices: [
      c('Fresh Mint', { happ: 6, rel: 6, journal: "On National Mint Julep Day, I brought some fresh mint over to my friend's house, and we partied hard while enjoying the eponymous cocktail." }),
      c('Bourbon', { happ: 8, rel: 8, journal: "On National Mint Julep Day, I brought some bourbon over to my friend's house, and we partied hard while enjoying the eponymous cocktail." }),
      c('Water', { happ: 4, journal: "On National Mint Julep Day, I brought some water over to my friend's house, and we partied hard while enjoying the eponymous cocktail." }),
      c('Sugar', { happ: 6, rel: 6, journal: "On National Mint Julep Day, I brought some sugar over to my friend's house, and we partied hard while enjoying the eponymous cocktail." }),
    ],
  },
  '5-31': {
    title: '📅 May 31st — World No Tobacco Day',
    body: "It's World No Tobacco Day, and a chain-smoking co-worker is going through a nic-fit. Your supervisor asks how to help them cope. What will you suggest?",
    choices: [
      c('Electroshock therapy', { smarts: -4 }),
      c('Essential oils', { karma: 2 }),
      c('Hypnosis', { smarts: 2 }),
      c('Play Big Break', {
        happ: 6,
        journal: 'I told my co-worker that his quantum vibrational energies are misaligned due to nicotine withdrawal, and he should play Big Break to help get his life back in balance.',
      }),
    ],
  },

  // --- JUNE ---
  '6-1': {
    title: '📅 June 1st — Global Day of Parents',
    body: "Global Day of Parents has finally arrived, and you're considering ways to show appreciation for your parents.\nWhat will you do?",
    choices: [
      c('Make them an amazing card', { karma: 6, rel: 8 }),
      c('Cook them a fancy dinner', { karma: 8, rel: 10 }),
      c('Build them a shrine of myself', { happ: 4, smarts: -2 }),
      c("I don't have time for that", { rel: -6 }),
    ],
  },
  '6-2': {
    title: '📅 June 2nd — I Love My Dentist Day',
    body: "Just before a routine dental cleaning, you realize today is I Love My Dentist Day. How will you express some love for your dentist?",
    choices: [
      c('Give them a toothbrush', { karma: 4, journal: 'I gave my dentist a toothbrush as a gift in honor of I Love My Dentist Day.' }),
      c('Give them some candy', { happ: 4 }),
      c('Give them a personalized bobblehead', { happ: 6, karma: 4 }),
      c('Nothing', {}),
    ],
  },
  '6-3': {
    title: '📅 June 3rd — National Itch Day',
    body: "You discover today is National Itch Day! Where do you think is the worst place to have an itch?",
    choices: [
      c('Back', { happ: 4 }),
      c('Bottom', { happ: 4 }),
      c('Crotch', { happ: 4 }),
      c('Eyeball', { happ: 4 }),
    ],
  },
  '6-4': {
    title: '📅 June 4th — National Hug Your Cat Day',
    body: 'A cat-loving coworker brought her feline to work for National Hug Your Cat Day and asks everyone to embrace it.\nWhat will you do?',
    choices: [
      c('Run to the bathroom', { happ: 2 }),
      c('Embrace the cat', { happ: 8, karma: 4 }),
      c('Politely decline', {}),
      c('Report her', {
        karma: -4,
        journal: 'I reported a coworker to HR for bringing her cat to work and trying to get everyone in the office to hug it. She must have misunderstood the meaning of National Hug Your Cat Day!',
      }),
    ],
  },
  '6-5': {
    requiresPartner: true,
    title: '📅 June 5th — Hot Air Balloon Day',
    body: "It's Hot Air Balloon Day, and you're on a private ride high above a farm with only the pilot. How will you make the most of the flight?",
    choices: [
      c('Drop water balloons on the farmers', { happ: 4, karma: -6 }),
      c('Get it on', {
        happ: 12,
        rel: 15,
        journal: 'I missed most of the view while on a flight during Hot Air Balloon Day because things got way too heated. The pilot seemed extremely uncomfortable.',
      }),
      c('Pilot the balloon', { smarts: 4, happ: 6 }),
      c('Just enjoy the view', { happ: 8 }),
    ],
  },
  '6-6': {
    requiresPartner: true,
    title: '📅 June 6th — National Eyewear Day',
    body: "In honor of National Eyewear Day, someone close asks which style of glasses will look best on them.\nWhat will you tell them?",
    choices: [
      c('Cool & fashionable', { looks: 2, happ: 6, rel: 6 }),
      c('Nerdy Sexy', { happ: 6, rel: 4 }),
      c('Distinguished and classy', { happ: 6, smarts: 2, rel: 6 }),
      c("You're asking the wrong person", { rel: -4 }),
    ],
  },
  '6-7': {
    title: '📅 June 7th — National Chocolate Ice Cream Day',
    body: "It's National Chocolate Ice Cream Day! Which flavor will you choose to celebrate?",
    choices: [
      c("Ben & Jerry's Peanut Butter Fudge Core", { happ: 8 }),
      c('Baskin-Robbins Rocky Road', { happ: 8 }),
      c('Haagen-Dazs Chocolate', { happ: 8 }),
      c('Vanilla frozen yogurt', { happ: 4 }),
    ],
  },
  '6-8': {
    requiresSchool: true,
    title: '📅 June 8th — World Oceans Day',
    body: 'On World Oceans Day, someone asks: "How many oceans are there in the world?"\nWhat will you say?',
    choices: [
      c('Four', { smarts: -2 }),
      c('Five', { smarts: 8, happ: 4 }),
      c('One', { smarts: 2 }),
      c('Beats me', {}),
    ],
  },
  '6-9': {
    title: '📅 June 9th — National Donald Duck Day',
    body: "Someone smugly asks if you know the name of Donald Duck's third nephew: Huey, Louie, and...?\nWhat's your answer?",
    choices: [
      c('Phooey', { smarts: -2 }),
      c('Stewie', { smarts: -2 }),
      c('Dewey', { smarts: 6, happ: 4 }),
      c('No clue', {}),
    ],
  },
  '6-10': {
    title: '📅 June 10th — National Herb and Spice Day',
    body: 'If you could only use one herb or spice for the rest of your life, what would it be?',
    choices: [
      c('Chili powder', { happ: 4 }),
      c('Garlic', { happ: 6 }),
      c('Salt', { happ: 6 }),
      c('Pumpkin spice', { happ: 4 }),
    ],
  },
  '6-11': {
    title: '📅 June 11th — National Making Life Beautiful Day',
    body: "Today is National Making Life Beautiful Day, and your parent wants you to join them in some charity work.\nWhat will you choose?",
    choices: [
      c('Volunteer in the community garden', { karma: 8, happ: 6 }),
      c('Get manicures & pedicures', { happ: 6, looks: 4 }),
      c('Volunteer for Habitat for Humanity', { karma: 10, happ: 6 }),
      c("I'd rather stay home", { rel: -4 }),
    ],
  },
  '6-12': {
    title: '📅 June 12th — Magic Day',
    body: "Today is Magic Day, and you decide to learn a new magic trick on YouTube to impress your friends.\nWhich will you choose?",
    choices: [
      c('Vanishing coin trick', { happ: 6, smarts: 2 }),
      c('Rabbit out of a hat trick', { happ: 6, smarts: 2 }),
      c('Find a card trick', { happ: 6, smarts: 2 }),
      c('Magic is not my thing', {}),
    ],
  },
  '6-13': {
    title: '📅 June 13th — Weed Your Garden Day',
    body: "Your neighbor shouts over the fence: \"It's Weed Your Garden Day!\" How will you participate?",
    choices: [
      c('Pull the weeds by hand', { health: 4, karma: 2 }),
      c('Use a hoe', { health: 4 }),
      c('Plant some weed', { happ: 6, karma: -4 }),
      c('Keep relaxing', { happ: 4 }),
    ],
  },
  '6-14': {
    title: '📅 June 14th — International Bath Day',
    body: "On International Bath Day, a Q&A forum asks: \"Why don't American men like to bathe?\"\nHow will you respond?",
    choices: [
      c("They think it's dirty", { smarts: -2 }),
      c("They think it's feminine", {}),
      c("They don't understand the benefits", { smarts: 4 }),
      c("I'm soaking in bubbles at the moment", { happ: 8, health: 4 }),
    ],
  },
  '6-16': {
    title: '📅 June 16th — National Vinegar Day',
    body: "You hear on the radio it's National Vinegar Day! What do you think is the most amazing aspect of vinegar?",
    choices: [
      c('Vinegar is best for cleaning', { smarts: 4 }),
      c('Vinegar is best for cooking', { happ: 4 }),
      c('Vinegar is best for killing weeds', { smarts: 2 }),
      c('Vinegar is a key household tonic', { smarts: 2 }),
    ],
  },
  '6-17': {
    title: '📅 June 17th — Global Garbage Man Day',
    body: 'In honor of Global Garbage Man Day, you want to gift something special to your neighborhood sanitation worker.\nWhat will you give?',
    choices: [
      c('12-pack of beer', { karma: 6, happ: 4 }),
      c('Thank you note', { karma: 8 }),
      c('Deodorant', { karma: -4 }),
      c('Leather gloves', { karma: 8 }),
    ],
  },
  '6-21': {
    title: '📅 June 21st — International Yoga Day',
    body: 'Friends want you to join an extreme yoga pose-off in a public location for 30 minutes.\nWhere and what will you choose?',
    choices: [
      c('Down dog in a pet store', { happ: 6, health: 4 }),
      c('Bridge pose on a bridge', { happ: 6, health: 4 }),
      c('Chair pose in a furniture store', { happ: 6, health: 4 }),
      c('No thanks', {}),
    ],
  },
  '6-22': {
    title: '📅 June 22nd — Stupid Guy Thing Day',
    body: 'To commemorate Stupid Guy Thing Day, your friends ask what to watch to laugh at guys doing dumb things.',
    choices: [
      c('Fail Army', { happ: 8, journal: 'In honor of Stupid Guy Thing Day, I watched Fail Army with some friends, and we laughed our heads off watching guys doing stupid things.' }),
      c('Dumb and Dumber', { happ: 8, journal: 'In honor of Stupid Guy Thing Day, I watched Dumb and Dumber with some friends, and we laughed our heads off watching guys doing stupid things.' }),
      c('A fraternity hazing', { happ: 4, karma: -4, journal: 'In honor of Stupid Guy Thing Day, I watched a fraternity hazing with some friends.' }),
      c('Jackass', { happ: 8, journal: 'In honor of Stupid Guy Thing Day, I watched Jackass with some friends, and we laughed our heads off watching guys doing stupid things.' }),
    ],
  },
  '6-23': {
    title: '📅 June 23rd — National Hydration Day',
    body: 'A surveyor stops you at the mall for National Hydration Day and asks how much water a person should drink every day.',
    choices: [
      c('Two Liters', { smarts: 6, health: 4 }),
      c('Eight Glasses', { smarts: 6, health: 4 }),
      c('Two Gallons', { smarts: -2 }),
      c("Don't know. Don't care.", {}),
    ],
  },
  '6-24': {
    title: '📅 June 24th — Museum Comes to Life Day',
    body: "While watching 'Night at the Museum', you wonder which exhibit you'd most like to see come alive.",
    choices: [
      c('A T-Rex exhibit', { happ: 6 }),
      c('A divine Greek sculpture', { happ: 6 }),
      c('A Harry Styles wax figure', { happ: 6 }),
      c('A giant venus fly trap', { happ: 4 }),
    ],
  },
  '6-27': {
    title: '📅 June 27th — National Bingo Day',
    body: 'Hosting bingo at a nursing home, you accidentally read the wrong number and a sweet old lady who has never won screams BINGO!\nWhat will you do?',
    choices: [
      c('Keep it to myself', { happ: 6, karma: 6 }),
      c('Admit my mistake', { karma: 2, happ: -4 }),
      c('Run!', { happ: -2 }),
    ],
  },
  '6-28': {
    title: '📅 June 28th — International Body Piercing Day',
    body: "In honor of International Body Piercing Day, you consider getting a piercing in an obscure spot.\nWhere will it be?",
    choices: [
      c('Uvula', { health: -4, happ: 2 }),
      c('Nose bridge', { looks: 2, happ: 4 }),
      c('Butt cheeks', { happ: 4 }),
      c('I changed my mind', { smarts: 2 }),
    ],
  },
  '6-29': {
    title: '📅 June 29th — Hug Holiday Day',
    body: "You've decided to celebrate Hug Holiday Day by giving a big bear hug to someone who needs it most.\nWho will you hug?",
    choices: [
      c('A widowed grandmother', { karma: 8, happ: 6 }),
      c('A sanitation worker', { karma: 8, happ: 6 }),
      c('A school teacher', { karma: 8, happ: 6 }),
      c('An angry old man', { karma: 6, happ: 2 }),
    ],
  },

  // --- JULY ---
  '7-10': {
    title: "📅 July 10th — Don't Step on a Bee Day",
    body: "You see a post saying today is Don't Step on a Bee Day—and instantly feel a sharp pain under your foot. You stepped on a bee!\nWhat will you do?",
    choices: [
      c('Vow to never disturb a bee again', { karma: 4 }),
      c('Create a memorial', { karma: 6, happ: 2 }),
      c('Volunteer at a bee farm', { karma: 8, smarts: 2 }),
      c('Nothing', {}),
    ],
  },
  '7-12': {
    title: '📅 July 12th — National Simplicity Day',
    body: 'On National Simplicity Day, your friend asks how they should simplify their life.\nWhat will you say?',
    choices: [
      c('Slow down', { smarts: 4, karma: 4 }),
      c("Get rid of stuff you don't need", { smarts: 4, karma: 4 }),
      c('Enjoy the small things', { happ: 6, karma: 4 }),
      c("You're already basic enough!", { rel: -8 }),
    ],
  },
  '7-23': {
    title: '📅 July 23rd — National Gorgeous Grandma Day',
    body: "Scrolling before bed, you learn it's National Gorgeous Grandma Day. Which iconic grandma will you dream about?",
    choices: [
      c('Kris Jenner', { happ: 4 }),
      c('Betty White', { happ: 8 }),
      c('Whoopi Goldberg', { happ: 6 }),
      c("I'll pass", {}),
    ],
  },
  '7-24': {
    title: '📅 July 24th — Cousins Day',
    body: 'Your quirky cousin calls on Cousins Day asking what "second cousin, once removed" means.\nWhat will you say?',
    choices: [
      c('The grandchild of my first cousin', { smarts: -2 }),
      c('The child of my second cousin', { smarts: 8, happ: 4 }),
      c('The parent of my second cousin', { smarts: -2 }),
      c("Don't know, don't care", {}),
    ],
  },
  '7-25': {
    title: '📅 July 25th — National Wine and Cheese Day',
    body: 'On National Wine and Cheese Day, which classic pairing will you serve your friends?',
    choices: [
      c('Pinot noir with gruyere', { happ: 6, smarts: 2 }),
      c('Champagne with brie', { happ: 6, smarts: 2 }),
      c('Garnacha with manchego', { happ: 6, smarts: 2 }),
      c('Grape Juice with Velveeta', { happ: 4 }),
    ],
  },
  '7-26': {
    title: '📅 July 26th — One Voice Day',
    body: 'Your friend asks you to recite the 577-word Universal Peace Covenant for One Voice Day.\nHow will you respond?',
    choices: [
      c("I'm all in!", { karma: 8, happ: 4, rel: 6 }),
      c('Too hippy-dippy for me', { rel: -4 }),
      c('Reply with a shruggie', {}),
      c('Leave it on read', { rel: -6 }),
    ],
  },
  '7-27': {
    title: '📅 July 27th — Bagpipe Appreciation Day',
    body: 'You practiced your borrowed bagpipes for Bagpipe Appreciation Day. What will you play?',
    choices: [
      c('A Celtic punk song', { happ: 8 }),
      c('A Scottish Standard', { happ: 6, smarts: 2 }),
      c('A hip hop song', { happ: 8 }),
      c("I can't do it", { happ: -2 }),
    ],
  },
  '7-29': {
    title: '📅 July 29th — International Tiger Day',
    body: 'Your friend wants to dress as a tiger and visit a live tiger-petting spot for International Tiger Day. Where do you suggest?',
    choices: [
      c('Greater Wynnewood Exotic Animal Park', { happ: 4, smarts: -4 }),
      c("Doc Antle's Myrtle Beach Safari", { happ: 4, smarts: -4 }),
      c("Carole Baskin's Big Cat Rescue", { happ: 4 }),
      c("I think that's a bad idea", { smarts: 8, karma: 4 }),
    ],
  },
  '7-30': {
    title: '📅 July 30th — International Day of Friendship',
    body: "It's International Day of Friendship! How will you show a friend you appreciate them?",
    choices: [
      c('Give them flowers', { karma: 6, rel: 10 }),
      c('Tell them how much I appreciate them', { karma: 6, rel: 10 }),
      c('Prank them', { happ: 4, rel: -4 }),
      c('Maybe next year', {}),
    ],
  },
  '7-31': {
    title: '📅 July 31st — National Avocado Day',
    body: 'Dining al fresco on National Avocado Day, which signature dish will you try?',
    choices: [
      c('Hipster avocado toast', { happ: 6, health: 2 }),
      c('Southwestern guacamole', { happ: 6, health: 2 }),
      c('Avocado ice cream', { happ: 6 }),
      c("I don't like avocados", {}),
    ],
  },

  // --- AUGUST ---
  '8-1': {
    title: '📅 August 1st — Spider-Man Day',
    body: 'At a comic store on Spider-Man Day, your friend asks which actor was the best Spider-Man.',
    choices: [
      c('Tobey Maguire', { happ: 6 }),
      c('Tom Holland', { happ: 6 }),
      c('Andrew Garfield', { happ: 6 }),
      c("Don't ask me", { journal: 'On Spider-Man Day, I told my friend that I have no idea who the quintessential Spider-Man was.' }),
    ],
  },
  '8-3': {
    title: '📅 August 3rd — National Grab Some Nuts Day',
    body: "You want to celebrate National Grab Some Nuts Day with an actual nut—not a legume or seed confused as one.\nWhat will you choose?",
    choices: [
      c('Walnuts', { smarts: 8, health: 2 }),
      c('Almonds', { smarts: 8, health: 2 }),
      c('Peanuts', { smarts: -4 }),
      c('Cashews', { smarts: -2, health: 2 }),
    ],
  },
  '8-4': {
    title: '📅 August 4th — National Chocolate Chip Cookie Day',
    body: "Your dieting friend panics on National Chocolate Chip Cookie Day and begs for help.\nHow will you help?",
    choices: [
      c('Take them out for a hike', { health: 6, rel: 8, karma: 4 }),
      c('Duct tape their mouth shut', { rel: -10 }),
      c('Tell them to give in for one day', { happ: 6 }),
      c('Give them a reassuring pep-talk', { karma: 6, rel: 8 }),
    ],
  },
  '8-5': {
    title: '📅 August 5th — National Underwear Day',
    body: 'Friends want to do a flash mob in their undies for National Underwear Day. Where do you suggest?',
    choices: [
      c('A retirement home', { happ: 4, karma: -4 }),
      c('An anonymous support meeting', { happ: 4, karma: -4 }),
      c('A church house', { karma: -8 }),
      c('Count me out', { smarts: 4 }),
    ],
  },
  '8-7': {
    title: '📅 August 7th — National Beach Party Day',
    body: 'Friends ask what quintessential activity defines a beach party for National Beach Party Day.',
    choices: [
      c('Beach volleyball', { health: 4, happ: 6 }),
      c('Music and dancing', { happ: 8 }),
      c('Cold beer!', { happ: 6 }),
      c("I don't like the beach", { happ: -2 }),
    ],
  },
  '8-9': {
    title: '📅 August 9th — Book Lovers Day',
    body: 'Your friend challenges you to put down your phone and read a classic novel for Book Lovers Day.',
    choices: [
      c("Read Tolstoy's 'Anna Karenina'", { smarts: 8, happ: 4 }),
      c("Read Ellison's 'Invisible Man'", { smarts: 8, happ: 4 }),
      c("Read Cervantes' 'Don Quixote'", { smarts: 8, happ: 4 }),
      c('I need my phone for Big Break', { happ: 6 }),
    ],
  },
  '8-10': {
    title: '📅 August 10th — National Lazy Day',
    body: "National Lazy Day is finally here! How will you get busy getting lazy?",
    choices: [
      c('Movies, couch, all day long', { happ: 8 }),
      c('Stay in bed all day', { happ: 8 }),
      c('No chores, pajamas all day', { happ: 8 }),
      c('Scroll memes', { happ: 6 }),
    ],
  },
  '8-11': {
    title: '📅 August 11th — Presidential Joke Day',
    body: 'Listening to the radio on Presidential Joke Day, your friend asks for the funniest US presidential blunder.',
    choices: [
      c("Bill Clinton's cigar incident", { happ: 4 }),
      c("JFK's jelly donut moment", { happ: 6, smarts: 2 }),
      c("George W. Bush's shoe encounter", { happ: 6 }),
      c("I don't know about all that", {}),
    ],
  },
  '8-12': {
    title: '📅 August 12th — World Elephant Day',
    body: 'Which elephant-themed movie will you watch with friends for World Elephant Day?',
    choices: [
      c('Dumbo', { happ: 6 }),
      c('Horton Hears a Who!', { happ: 6 }),
      c("Disneynature's Elephant", { smarts: 4, happ: 4 }),
      c('The Elephant Man', { happ: 4, smarts: 2 }),
    ],
  },
  '8-13': {
    title: "📅 August 13th — International Left-Handers Day",
    body: "Watching a documentary on International Left-Handers Day, you decide to try using your non-dominant hand for one activity.\nWhich will it be?",
    choices: [
      c('Writing', { smarts: 4 }),
      c('Eating', { happ: 4 }),
      c('Playing sports', { health: 4 }),
      c('Using my phone', { happ: 4 }),
    ],
  },
  '8-15': {
    title: '📅 August 15th — National Best Friends Day',
    body: 'On National Best Friends Day, who was your favorite childhood best-friend duo?',
    choices: [
      c('Ernie and Bert', { happ: 6 }),
      c('SpongeBob and Patrick', { happ: 6 }),
      c('iCarly and Sam', { happ: 6 }),
      c('Bart Simpson and Milhouse', { happ: 6 }),
    ],
  },
  '8-16': {
    title: '📅 August 16th — National Roller Coaster Day',
    body: 'A wild coaster called "The Vomitor" just opened for National Roller Coaster Day. Friends dare you to ride without vomiting!',
    choices: [
      c('Ride it!', { happ: 10 }),
      c('Ride it and vomit', { happ: -4, health: -4 }),
      c('Make my friends ride it too', { happ: 6, rel: 4 }),
      c('No way!', {}),
    ],
  },
  '8-17': {
    title: '📅 August 17th — Baby Boomers Recognition Day',
    body: 'On Baby Boomers Recognition Day, what will you say to appreciate a random boomer?',
    choices: [
      c('Thank you for inventing the internet!', { karma: 4 }),
      c('Thank you for inventing smartphones!', { smarts: -2 }),
      c('Thank you for inventing the Apple II!', { smarts: 4, karma: 4 }),
      c('Okay, boomer!', { happ: 4, karma: -4 }),
    ],
  },
  '8-19': {
    title: '📅 August 19th — World Humanitarian Day',
    body: 'In honor of World Humanitarian Day, how will you help people in need in your community?',
    choices: [
      c('Volunteer at a homeless shelter', { karma: 10, happ: 6 }),
      c('Visit a nursing home', { karma: 10, happ: 6 }),
      c("Weed a grandma's garden", { karma: 8, health: 2 }),
      c('Take a widower to lunch', { karma: 10, happ: 6 }),
    ],
  },
  '8-20': {
    title: '📅 August 20th — National Bacon Lovers Day',
    body: 'At a specialty restaurant for National Bacon Lovers Day, what will you order?',
    choices: [
      c('Candied bacon steamed buns', { happ: 8, health: -2 }),
      c('Bacon-wrapped bacon bites', { happ: 8, health: -4 }),
      c('Coffee Bacon Milkshake', { happ: 4, health: -2 }),
      c("I don't eat bacon", { health: 2 }),
    ],
  },
  '8-21': {
    title: '📅 August 21st — National Senior Citizens Day',
    body: 'On National Senior Citizens Day, who do you say is the coolest older celebrity?',
    choices: [
      c('Morgan Freeman', { happ: 6 }),
      c('Betty White', { happ: 8 }),
      c('Sir Paul McCartney', { happ: 6 }),
      c('Liza Minnelli', { happ: 6 }),
    ],
  },
  '8-22': {
    title: '📅 August 22nd — National Eat a Peach Day',
    body: 'Your friend has never eaten a peach! What advice do you give them on National Eat a Peach Day?',
    choices: [
      c("Don't eat the fuzz", { smarts: 2 }),
      c('Be careful of dripping juices', { smarts: 2 }),
      c('Add some cream', { happ: 6 }),
      c('Just enjoy it!', { happ: 6 }),
    ],
  },
  '8-24': {
    title: '📅 August 24th — International Strange Music Day',
    body: 'A friend challenges you to listen to one strange genre all day long. Which will you choose?',
    choices: [
      c('Wizard Rock', { happ: 6 }),
      c('Glitch Hop', { happ: 6 }),
      c('Hypnagogic Pop', { happ: 6 }),
      c('Kawaii Core', { happ: 6 }),
    ],
  },
  '8-25': {
    title: '📅 August 25th — National Kiss and Make Up Day',
    body: 'On National Kiss and Make Up Day, who could benefit most from forgiving and forgetting?',
    choices: [
      c('Cats and dogs', { happ: 6 }),
      c('North and South Korea', { karma: 6, smarts: 4 }),
      c('Feuding Hollywood exes', { happ: 4 }),
      c('The Montagues and Capulets', { smarts: 4, happ: 4 }),
    ],
  },
  '8-26': {
    title: "📅 August 26th — National Women's Equality Day",
    body: "Reflecting on National Women's Equality Day, which advocate had the most significant impact on society?",
    choices: [
      c('Dolores Huerta', { smarts: 4, karma: 4 }),
      c('Simone de Beauvoir', { smarts: 4, karma: 4 }),
      c('Sojourner Truth', { smarts: 4, karma: 4 }),
      c("I can't choose just one", { smarts: 6, karma: 6 }),
    ],
  },
  '8-27': {
    title: '📅 August 27th — World Rock Paper Scissors Day',
    body: 'A stranger challenges you to Rock Paper Scissors on World Rock Paper Scissors Day!\nWhat will you throw?',
    choices: [
      c('Rock', { happ: 6 }),
      c('Paper', { happ: 6 }),
      c('Scissors', { happ: 6 }),
      c('Go away', { happ: -2 }),
    ],
  },
  '8-28': {
    title: '📅 August 28th — National Bow Tie Day',
    body: 'An online poll for National Bow Tie Day asks: who is the most iconic wearer of a bow tie?',
    choices: [
      c('James Bond', { happ: 6 }),
      c('Pee-Wee Herman', { happ: 6 }),
      c('Winston Churchill', { smarts: 4, happ: 4 }),
      c('The Playboy Bunny', { happ: 4 }),
    ],
  },
  '8-29': {
    title: '📅 August 29th — Lemon Juice Day',
    body: 'What do you say is the most valuable use of lemon juice?',
    choices: [
      c('Making water taste better', { health: 4 }),
      c('Removing underarm stains', { smarts: 4 }),
      c('Lemon Cookie Bars', { happ: 6 }),
      c('A Whiskey Sour', { happ: 6 }),
    ],
  },
  '8-30': {
    title: '📅 August 30th — National Beach Day',
    body: 'A local travel agency is giving away a free beach vacation! Pick one location to enter:',
    choices: [
      c('Ibiza, Spain', { happ: 8 }),
      c('Boracay, Philippines', { happ: 8 }),
      c('Ipanema, Rio, Brazil', { happ: 8 }),
      c('Miami Beach, Florida', { happ: 8 }),
    ],
  },
  '8-31': {
    title: '📅 August 31st — Eat Outside Day',
    body: 'Your friend wants to celebrate Eat Outside Day with you. Where is the best place to dine outdoors?',
    choices: [
      c('Picnic in the park', { happ: 8, rel: 6 }),
      c('Trail mix on a hiking trail', { health: 4, happ: 6 }),
      c("Fish n' Chips on the beach", { happ: 8 }),
      c('Ice Cream anywhere', { happ: 8 }),
    ],
  },

  // --- SEPTEMBER ---
  '9-3': {
    title: '📅 September 3rd — National Skyscraper Day',
    body: 'Daydreaming on National Skyscraper Day: what would you do atop one of the tallest towers in the world?',
    choices: [
      c('Take in the amazing views', { happ: 8 }),
      c("I'd shut my eyes!", { happ: 2 }),
      c("I'd spit down and watch it fall", { karma: -4 }),
      c("I'd probably have a heart attack", { health: -2 }),
    ],
  },
  '9-4': {
    title: '📅 September 4th — National Wildlife Day',
    body: 'At the zoo on National Wildlife Day, which animal would be most terrifying to meet in the wild?',
    choices: [
      c('A king cobra', { happ: 4 }),
      c('A grizzly bear', { happ: 4 }),
      c('A great white shark', { happ: 4 }),
      c('A saltwater crocodile', { happ: 4 }),
    ],
  },
  '9-12': {
    title: '📅 September 12th — National Video Games Day',
    body: 'National Video Games Day has finally arrived! How will you celebrate?',
    choices: [
      c('Big Break', { happ: 10, smarts: 2 }),
      c("'The Legend of Zelda'", { happ: 8, smarts: 2 }),
      c("'Call of Duty'", { happ: 8 }),
      c('No time for games', { happ: -4 }),
    ],
  },
  '9-13': {
    title: '📅 September 13th — Positive Thinking Day',
    body: "It's Positive Thinking Day! How will you spread positivity today?",
    choices: [
      c('Hang out with positive people', { happ: 8 }),
      c('Show gratitude for life', { happ: 8, karma: 6 }),
      c('Forgive past grievances', { karma: 10, happ: 6 }),
      c('Be kind to an angry stranger', { karma: 8, happ: 4 }),
    ],
  },
  '9-15': {
    requiresSchool: true,
    title: '📅 September 15th — International Dot Day',
    body: 'Your teacher encourages everyone to "make your mark" for International Dot Day. What will you create?',
    choices: [
      c('Write a fun story', { smarts: 4, happ: 6, journal: 'On International Dot Day, I made my mark by writing a fun story that I made up in my head.' }),
      c('Paint a self-portrait', { happ: 6, looks: 2 }),
      c('Sing a song', { happ: 8 }),
      c('Play Big Break', { happ: 8 }),
    ],
  },
  '9-23': {
    title: '📅 September 23rd — National Dogs in Politics Day',
    body: 'Which documentary will you watch with your friend for National Dogs in Politics Day?',
    choices: [
      c("Obama's Portuguese Water Dogs", { happ: 6 }),
      c("The Queen Mother's Corgis", { happ: 6 }),
      c('Laika, the Soviet space dog', { smarts: 4, happ: 4 }),
      c('Snoop Dogg for President', { happ: 8 }),
    ],
  },
  '9-24': {
    requiresSchool: true,
    title: '📅 September 24th — National Punctuation Day',
    body: "It's National Punctuation Day! What is your favorite punctuation mark?",
    choices: [
      c('I appreciate a routine period', { smarts: 2 }),
      c('I admire a nice colon', { happ: 4 }),
      c('I enjoy the semicolon', { smarts: 6 }),
      c('I need braces!', { happ: 4 }),
    ],
  },
  '9-25': {
    requiresSchool: true,
    title: '📅 September 25th — World Dream Day',
    body: '"If you can dream it, you can be it!" Who do you dream of being?',
    choices: [
      c('A talented, famous person', { happ: 6 }),
      c('A good and happy person', { karma: 6, happ: 8 }),
      c('An extremely wealthy person', { happ: 6 }),
      c('All of the above', { happ: 10 }),
    ],
  },
  '9-26': {
    title: '📅 September 26th — National Dumpling Day',
    body: 'Which dumpling variety will you celebrate National Dumpling Day with?',
    choices: [
      c('Apple dumplings', { happ: 6 }),
      c('Wonton dumplings', { happ: 6 }),
      c('Mandu dumplings', { happ: 6 }),
      c('Sweet dumplings', { happ: 6 }),
    ],
  },
  '9-27': {
    title: '📅 September 27th — Chicken Finger Day',
    body: 'What will you dip your chicken fingers in to celebrate Chicken Finger Day?',
    choices: [
      c('Real Ranch Dressing', { happ: 6 }),
      c('Barbecue sauce', { happ: 6 }),
      c('Buffalo sauce', { happ: 6 }),
      c('No sauce needed', { happ: 4 }),
    ],
  },
  '9-28': {
    title: '📅 September 28th — National Good Neighbor Day',
    body: 'In honor of National Good Neighbor Day, how will you help a neighbor?',
    choices: [
      c("Mow a grandma's lawn", { karma: 8, health: 2 }),
      c('Bake treats for an aging hippie', { karma: 8, happ: 4 }),
      c("Seed a single mother's garden", { karma: 10 }),
      c("Take out a grandpa's trash", { karma: 8 }),
    ],
  },
  '9-29': {
    title: '📅 September 29th — International Big Break Day',
    body: 'Today celebrates classic life-sim gaming! How will you commemorate the day?',
    choices: [
      c('Leave a 5-star review', { karma: 6, happ: 6 }),
      c('Live my wildest life yet', { happ: 10 }),
      c('Share my favorite screenshot', { happ: 8 }),
      c('Tell everyone I know!', { happ: 8 }),
    ],
  },
  '9-30': {
    requiresSchool: true,
    title: '📅 September 30th — Ask a Stupid Question Day',
    body: "There are no stupid questions today! What will you ask?",
    choices: [
      c('Can I be inside an empty room?', { smarts: 4 }),
      c('Is a fly without wings called a walk?', { happ: 6 }),
      c('Do butterflies feel people in their stomachs?', { happ: 6 }),
      c('Are there rings around Uranus?', { happ: 6 }),
    ],
  },

  // --- OCTOBER ---
  '10-1': {
    title: '📅 October 1st — International Coffee Day',
    body: 'At a cafe on International Coffee Day, which coffee-themed shirt is the most cringey?',
    choices: [
      c('Caffeine Queen', { happ: 4 }),
      c('But first, coffee', { happ: 4 }),
      c('Death Before Decaf', { happ: 4 }),
      c('Just Brew It', { happ: 4 }),
    ],
  },
  '10-2': {
    title: '📅 October 2nd — World No Alcohol Day',
    body: 'Your friend offers to make you a mocktail for World No Alcohol Day. What will you drink?',
    choices: [
      c('Shirley Temple', { happ: 6 }),
      c('Roy Rogers', { happ: 6 }),
      c('Nojito', { happ: 6, health: 2 }),
      c('Bourbon!', { happ: 4, health: -4, karma: -8, alcoholCheck: true }),
    ],
  },
  '10-4': {
    title: '📅 October 4th — World Animal Day',
    body: 'An activist group invites you to help rescue wild animals from illegal sanctuaries. Which animal will you help most?',
    choices: [
      c('An elephant', { karma: 10, happ: 6 }),
      c('A wolf', { karma: 10, happ: 6 }),
      c('A monkey', { karma: 10, happ: 6 }),
      c('An eccentric zookeeper', { happ: 4 }),
    ],
  },
  '10-5': {
    requiresSchool: true,
    title: "📅 October 5th — World Teacher's Day",
    body: "Your teacher asks who you think is the greatest teacher in history. What will you say?",
    choices: [
      c('Confucius', { smarts: 4 }),
      c('Aristotle', { smarts: 4 }),
      c('Martin Luther King Jr.', { smarts: 4, karma: 4 }),
      c('You are!', { happ: 6, rel: 10 }),
    ],
  },
  '10-6': {
    title: '📅 October 6th — National Plus-Size Appreciation Day',
    body: 'How will you celebrate National Plus-Size Appreciation Day?',
    choices: [
      c('Order a swimsuit calendar', { happ: 6 }),
      c('Support models on social media', { karma: 6, happ: 4 }),
      c('Get a celebratory tattoo', { happ: 4 }),
      c('Maybe next year', {}),
    ],
  },
  '10-7': {
    title: '📅 October 7th — National Flower Day',
    body: 'A florist offers free flowers—where will you put them in your home?',
    choices: [
      c('Heather in my bedroom', { happ: 6 }),
      c('Pansies on my back porch', { happ: 6 }),
      c('Tulips on my piano', { happ: 6 }),
      c('Peonies in my bathroom', { happ: 6 }),
    ],
  },
  '10-9': {
    title: '📅 October 9th — National Sneakers Day',
    body: 'If you had to wear just one sneaker brand forever, which would you choose?',
    choices: [
      c('Converse', { happ: 6 }),
      c('Vans', { happ: 6 }),
      c('Nike', { happ: 6 }),
      c('Adidas', { happ: 6 }),
    ],
  },
  '10-10': {
    title: '📅 October 10th — National Hug-a-Kevin Day',
    body: 'If you could hug just one famous Kevin on National Hug-a-Kevin Day, who would it be?',
    choices: [
      c('Kevin Bacon', { happ: 6 }),
      c('Kevin Costner', { happ: 6 }),
      c('Kevin Hart', { happ: 6 }),
      c('A friendly guy named Kevin', { happ: 8, karma: 4 }),
    ],
  },
  '10-12': {
    title: '📅 October 12th — National Freethought Day',
    body: 'You are invited to a freethinking party! Which thought will you bring?',
    choices: [
      c('Visualize world peace', { karma: 6, happ: 4 }),
      c('Love is all you need', { karma: 6, happ: 6 }),
      c('It is what it is', { happ: 4 }),
      c('Perception is reality', { smarts: 4 }),
    ],
  },
  '10-13': {
    requiresFemale: true,
    title: '📅 October 13th — National No Bra Day',
    body: 'How will you celebrate National No Bra Day?',
    choices: [
      c('Go for a run', { health: 4, happ: 4 }),
      c('Post a selfie', { happ: 6 }),
      c('Play in the sprinklers', { happ: 8 }),
      c('Stay home', { happ: 4 }),
    ],
  },
  '10-15': {
    title: '📅 October 15th — Global Handwashing Day',
    body: 'Global Handwashing Day prompts you to reflect on your handwashing approach. Which will you adopt?',
    choices: [
      c('Thorough washes throughout the day', { health: 6, smarts: 4 }),
      c('Sporadically wash throughout the day', { health: 2 }),
      c('An occasional quick rinse', {}),
      c('That sounds like work!', { health: -4, smarts: -2 }),
    ],
  },
  '10-16': {
    title: '📅 October 16th — Global Cat Day',
    body: 'An online poll for Global Cat Day asks you to vote for your favorite cat!',
    choices: [
      c('Hello Kitty', { happ: 6 }),
      c('Grumpy Cat', { happ: 6 }),
      c('Garfield', { happ: 6 }),
      c('Cat Stevens', { happ: 6 }),
    ],
  },
  '10-19': {
    requiresSchool: true,
    title: '📅 October 19th — Evaluate Your Life Day',
    body: 'You are asked to evaluate your life today using weather terms. What will you say?',
    choices: [
      c('Bright and Sunny', { happ: 8, journal: 'On Evaluate Your Life Day, I said that my life was bright and sunny.' }),
      c('Partly cloudy', { journal: 'On Evaluate Your Life Day, I said that my life was partly cloudy.' }),
      c('Torrential downpour', { happ: -4 }),
      c('Cool and breezy', { happ: 6, journal: 'On Evaluate Your Life Day, I said that my life was cool and breezy.' }),
    ],
  },
  '10-28': {
    title: '📅 October 28th — International Animation Day',
    body: 'Which animated movie will you watch with friends for International Animation Day?',
    choices: [
      c('Spirited Away', { happ: 8, journal: "I watched 'Spirited Away' with my friends on International Animation Day." }),
      c('Toy Story', { happ: 8, journal: "I watched 'Toy Story' with my friends on International Animation Day." }),
      c('Isle of Dogs', { happ: 8, journal: "I watched 'Isle of Dogs' with my friends on International Animation Day." }),
      c('Inside Out', { happ: 8, journal: "I watched 'Inside Out' with my friends on International Animation Day." }),
    ],
  },

  // --- NOVEMBER ---
  '11-6': {
    title: '📅 November 6th — National Basketball Day',
    body: 'Shooting hoops on National Basketball Day, who do you say is the greatest scorer of all time?',
    choices: [
      c('Michael Jordan', { happ: 6 }),
      c('Kareem Abdul-Jabbar', { happ: 6, smarts: 2 }),
      c('Wilt Chamberlain', { happ: 6 }),
      c('Beats me?!', {}),
    ],
  },
  '11-25': {
    title: "📅 November 25th — Blase' Day",
    body: 'It\'s Blase\' Day! Today is the perfect day to feel "meh" about everything. How will you respond?',
    choices: [
      c('Meh', {}),
      c('Mehhh', {}),
      c('Blah blah blah', {}),
      c('Womp womp', {}),
    ],
  },
  '11-30': {
    title: '📅 November 30th — National Personal Space Day',
    body: 'Your friend says, "Hey, I need my space—it\'s National Personal Space Day!"\nHow will you react?',
    choices: [
      c('Call them a mouth-breather', { rel: -8 }),
      c('Give them a hug', { happ: 4, rel: 4 }),
      c('Get in their face', { rel: -6 }),
      c('Tell them to get lost in space', { happ: 4, rel: -4 }),
    ],
  },

  // --- DECEMBER ---
  '12-15': {
    title: '📅 December 15th — International Tea Day',
    body: 'Your friend wants to celebrate International Tea Day at a tea house. Which tea will you choose?',
    choices: [
      c('Moroccan Mint Tea', { happ: 6, health: 2 }),
      c('Indian Chai Tea', { happ: 6, health: 2 }),
      c('Japanese Matcha Tea', { happ: 6, health: 4 }),
      c('English Breakfast', { happ: 6, health: 2 }),
    ],
  },
  '12-25': {
    title: '📅 December 25th — Christmas Day',
    body: "It's Christmas Day today, and in the spirit of giving, you decide to gift your parents a special surprise.\nWhat will you gift them?",
    choices: [
      c("A cup o' cheese", { happ: 4, rel: -4 }),
      c('A crop dusting', { happ: 4, rel: -6 }),
      c("A 'silent but deadly'", { happ: 4, rel: -6 }),
      c('Hugs and kisses', {
        happ: 10,
        karma: 8,
        rel: 12,
        journal: 'On Christmas Day, I gave both of my parents a big hug and a kiss on the cheek.',
      }),
    ],
  },
  '12-27': {
    title: '📅 December 27th — National Fruitcake Day',
    body: 'You want to toss a leftover fruitcake at the Great Fruitcake Toss. What will you launch it with?',
    choices: [
      c('Catapult', { happ: 8 }),
      c('Grenade launcher', { happ: 4, karma: -6, blastChance: 0.6 }),
      c('Slingshot', { happ: 6 }),
      c('Bottle rocket', { happ: 6 }),
    ],
  },
  '12-29': {
    title: '📅 December 29th — Still Need to Do Day',
    body: "It's Still Need to Do Day! Pick the most important task to finish before the year ends:",
    choices: [
      c('Fold laundry', { smarts: 4, happ: 2, journal: 'On Still Need to Do Day, I finally folded all of my laundry.' }),
      c('Write thank-you notes', { karma: 8, smarts: 4, journal: 'On Still Need to Do Day, I finally sat down and wrote out all my overdue thank-you notes.' }),
      c('Shop for NYE', { happ: 6, journal: 'On Still Need to Do Day, I went shopping for New Year\'s Eve.' }),
      c('Sleep', { happ: 4, smarts: -4, journal: 'I ignored my to-do list on Still Need to Do Day and took a long nap instead.' }),
    ],
  },
  '12-30': {
    title: '📅 December 30th — National Bacon Day',
    body: "It's National Bacon Day! Your friend forgot to pick up bacon for breakfast and asks you to grab your favorite kind on the way over.",
    choices: [
      c('Maple bacon', { happ: 8, journal: 'On National Bacon Day, when my friend asked me to pick up some bacon for breakfast, I purchased maple bacon.' }),
      c('Thick cut bacon', { happ: 8, journal: 'On National Bacon Day, when my friend asked me to pick up some bacon for breakfast, I purchased thick cut bacon.' }),
      c('Turkey Bacon', { happ: 6, health: 2, journal: 'On National Bacon Day, when my friend asked me to pick up some bacon for breakfast, I purchased turkey bacon.' }),
      c('No Bacon', { happ: -2 }),
    ],
  },
};

function readDailyCount(dateKey: string): number {
  try {
    return Number(localStorage.getItem(`bb_dhol_${dateKey}`) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function bumpDailyCount(dateKey: string) {
  try {
    localStorage.setItem(`bb_dhol_${dateKey}`, String(readDailyCount(dateKey) + 1));
  } catch {
    // ignore storage errors
  }
}

/**
 * Fires the exact real-world calendar date's holiday pop-up with context filters
 * (school/partner/gender) and per-day diminishing weight cap.
 */
export function rollDailyHolidayPopup(
  s: CharacterState,
  onMutate: MutateFn,
  now: Date = new Date(),
): PopupRequest | null {
  if (s.jailYears > 0 || s.age < 6) return null;
  const key = `${now.getMonth() + 1}-${now.getDate()}`;
  const def = DAILY_HOLIDAYS[key];
  if (!def) return null;

  if (def.requiresSchool && !s.education) return null;
  if (def.requiresPartner && !s.people.some((p) => p.role === 'Partner')) return null;
  if (def.requiresFemale && s.gender !== 'F') return null;

  const seenToday = readDailyCount(`${now.getFullYear()}-${key}`);
  const odds = seenToday >= 2 ? 0.04 : 0.35;
  if (Math.random() > odds) return null;

  bumpDailyCount(`${now.getFullYear()}-${key}`);

  return {
    id: uid(`dhol_${key}`),
    kicker: 'Holiday',
    title: def.title,
    body: def.body,
    buttons: def.choices.map((ch) => ({
      label: ch.label,
      variant: 'primary' as const,
      onClick: () => {
        const arrested = Boolean(ch.arrestChance && Math.random() < ch.arrestChance);
        const blasted = Boolean(ch.blastChance && Math.random() < ch.blastChance);
        const blastDmg = blasted ? rand(15, 30) : 0;

        let alcPop: PopupRequest | null = null;
        let alcAddiction: CharacterState['illnesses'][number] | null = null;
        if (ch.alcoholCheck) {
          const preview = structuredClone(s);
          const before = preview.illnesses.length;
          alcPop = rollAddictionExposure(preview, 'Alcohol', 'drinking bourbon on World No Alcohol Day');
          if (preview.illnesses.length > before) {
            alcAddiction = preview.illnesses[preview.illnesses.length - 1];
          }
        }

        if (blasted) sfx.damage(s.gender, s.muted);

        const extra: PopupRequest[] = [];
        if (arrested) {
          extra.push(buildArrestPipelinePopup(s, ch.arrestCrime ?? 'Vandalism', 1, onMutate));
        }
        if (blasted) {
          extra.push({
            id: uid('dhol_blast'),
            kicker: 'Backfired!',
            title: '💥 Fruitcake Explosion',
            tone: 'bad',
            body: `The grenade launcher misfired and blew up in your face (-${blastDmg} Health)!`,
            dismissLabel: 'Ouch',
          });
        }
        if (alcPop) extra.push(alcPop);

        onMutate(
          (d) => {
            if (ch.happ) d.happiness = clamp(d.happiness + ch.happ);
            if (ch.smarts) d.smarts = clamp(d.smarts + ch.smarts);
            if (ch.karma) d.karma = clamp(d.karma + ch.karma);
            if (ch.health) d.health = clamp(d.health + ch.health);
            if (ch.looks) d.looks = clamp(d.looks + ch.looks);
            if (blasted) d.health = clamp(d.health - blastDmg);
            if (ch.rel) {
              const target = d.people.find(
                (p) => p.role === 'Friend' || p.role === 'Partner' || p.role === 'Mother' || p.role === 'Father',
              );
              if (target) target.rel = clamp(target.rel + ch.rel);
            }
            if (alcAddiction && !d.illnesses.some((i) => i.name === alcAddiction!.name)) {
              d.illnesses.push({ ...alcAddiction });
              addLog(d, 'I developed an alcohol addiction after drinking bourbon on World No Alcohol Day.', 'bad');
            }
            addLog(
              d,
              ch.journal ??
                (blasted
                  ? 'I fired a fruitcake out of a grenade launcher and injured myself!'
                  : arrested
                    ? `I got caught during "${ch.label}" and police showed up!`
                    : `On ${def.title.split('—')[1]?.trim() ?? 'the holiday'}, I chose "${ch.label}".`),
              blasted || arrested ? 'bad' : 'normal',
            );
          },
          extra.length ? extra : undefined,
        );
      },
    })),
  };
}
