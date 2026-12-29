import { addLog } from './engine';
import { CharacterState, Gender, PopupRequest } from './types';
import { clamp, pick, rand, uid } from './utils';

type MutateFn = (
  fn: (draft: CharacterState) => void,
  popups?: PopupRequest[],
  confetti?: boolean,
) => void;

type StatKey = 'happiness' | 'health' | 'smarts' | 'looks';

interface BoostDef {
  stat: StatKey;
  title: string;
  body: string;
  yes: string;
  no: string;
  result: string;
  journal: string;
  genderOnly?: Gender;
}

const FRUITS = ['apple', 'pear', 'peach', 'cherry', 'strawberry'];
const SUBJECTS = ['religion', 'philosophy', 'astronomy', 'world history', 'neuroscience'];

function buildBoostCatalog(gender: Gender): BoostDef[] {
  const fruit = pick(FRUITS);
  const subject = pick(SUBJECTS);

  return [
    // --- 😆 HAPPINESS BOOSTS (14) ---
    {
      stat: 'happiness',
      title: '😆 Motivational Seminar',
      body: "There is a Tony Robbins motivational seminar happening today at the convention center. You're feeling like unleashing the power within.\nWhat will you do?",
      yes: 'Yes I can!',
      no: "I don't have the motivation",
      result: 'You attended a motivational seminar hosted by Tony Robbins.',
      journal: 'I feel more happy after going to hear Tony Robbins speak on motivation.',
    },
    {
      stat: 'happiness',
      title: '😆 Simplify',
      body: 'You have been watching "Tidying Up with Marie Kondo" and realize how cluttered your home has become. You\'re really feeling a need to simplify.\nWhat will you do?',
      yes: 'I need more joy in my life',
      no: 'I like hoarding',
      result: 'You donated many of your things as you decluttered your home.',
      journal: "I'm feeling joyful after mindfully evaluating my possessions and simplifying my life.",
    },
    {
      stat: 'happiness',
      title: '😆 Nude Art Model',
      body: "You receive an invitation to be a nude art model for an introductory painting class at the community college. You've been wanting to step out of your comfort zone.\nWhat will you do?",
      yes: "I'll put on my birthday suit",
      no: "No, I haven't shaved",
      result: 'You were a nude art model at the community college.',
      journal: "I'm feeling invigorated after posing in the nude for a painting class at the community college.",
    },
    {
      stat: 'happiness',
      title: '😆 Fruit Picking',
      body: `A group of friends invites you to go ${fruit} picking at a local orchard. You have been needing a fun outing with friends lately.\nWhat will you do?`,
      yes: "Let's bear fruit",
      no: 'Sounds like work',
      result: 'You went fruit picking at an orchard with a group of friends.',
      journal: `I'm feeling delighted after a day of ${fruit} picking with friends at a local orchard.`,
    },
    {
      stat: 'happiness',
      title: '😆 Dalai Lama',
      body: "A friend has a free ticket to see the Dalai Lama give a talk on happiness at the local college. You're feeling like you could use some enlightenment.\nWhat will you do?",
      yes: 'Om, sure',
      no: 'What does he know anyway?',
      result: 'You attended a talk on happiness given by the Dalai Lama.',
      journal: 'I feel much happier after incorporating what I learned about happiness from the Dalai Lama.',
    },
    {
      stat: 'happiness',
      title: '😆 Shelter',
      body: "A close friend asks you to join her in volunteering at a food/animal rescue shelter. You've been feeling the need to give back recently.\nWhat will you do?",
      yes: "I'd love to help",
      no: "I'm the one who needs help",
      result: 'You volunteered at a food/animal rescue shelter with a close friend.',
      journal: 'I feel joyful after volunteering and attempting to make the world a better place.',
    },
    {
      stat: 'happiness',
      title: '😆 Disney Theme Park',
      body: "You receive an all-expenses paid trip to the Disney theme park of your choice from an anonymous source. You've been feeling the need for a vacation.\nWhat will you do?",
      yes: 'Here I come, Mickey!',
      no: "I'm not interested",
      result: 'You enjoyed a free paid vacation to a Disney theme park.',
      journal: 'I feel more joyous after enjoying an all-expenses paid vacation to a Disney theme park.',
    },
    {
      stat: 'happiness',
      title: '😆 Nude Drumming Circle',
      body: "There is a nude drumming circle happening at a full moon party at the beach tonight. You've been looking for some excitement in your life.\nWhat will you do?",
      yes: "I'll bang that drum",
      no: "I'm not banging anything",
      result: 'You participated in a nude drumming circle at a full moon party.',
      journal: 'I feel much happier after pounding a drum in the nude at a full moon party.',
    },
    {
      stat: 'happiness',
      title: '😆 Staycation',
      body: "You win a raffle for a free weekend staycation at a 4-star resort including a city pass, so that you can explore the town as a tourist.\nWhat will you do?",
      yes: 'Where are my binoculars?',
      no: "I'd rather stay home",
      result: 'You enjoyed a staycation at a 4-star resort including a city pass.',
      journal: "I'm feeling delighted after spending a weekend relaxing at a 4-star resort and enjoying my city as a tourist.",
    },
    {
      stat: 'happiness',
      title: '😆 Stand-Up Comedy',
      body: "You receive a free ticket to see Adam Sandler do a stand-up comedy performance that will be used as a Netflix special. You're feeling the need to laugh really hard.\nWhat will you do?",
      yes: "Let's LOL",
      no: 'No, humor is overrated',
      result: 'You went to see Adam Sandler film a Netflix stand-up comedy special at a local concert hall.',
      journal: 'I feel much happier after seeing Adam Sandler perform a live comedy set.',
    },
    {
      stat: 'happiness',
      title: '😆 Neighborhood Cleanup',
      body: "A neighbor invites you to participate in a one-day neighborhood cleanup to build community for those living in your area.\nWhat will you do?",
      yes: 'What time do we start?',
      no: "That's garbage!",
      result: 'You participated in a neighborhood cleanup in your community.',
      journal: "I'm feeling grateful after participating in a community building cleanup in my neighborhood.",
    },
    {
      stat: 'happiness',
      title: '😆 Ice Cream',
      body: "You receive a coupon in the mail for a free 3-scoop ice cream sundae. You've really been craving some ice cream.\nWhat will you do?",
      yes: 'Load on the toppings',
      no: "I'm on a diet",
      result: 'You crushed an awesome ice cream sundae.',
      journal: "I'm feeling satisfied after having a fully-loaded 3-scoop ice cream sundae.",
    },
    {
      stat: 'happiness',
      title: '😆 Community Garden',
      body: "A friend invites you to come work in a community garden while the weather is nice. You've got the itch for a little fun in the sun.\nWhat will you do?",
      yes: "I'll bring the kneepads!",
      no: 'That sounds exhausting',
      result: 'You spent a day under the sun working in a community garden.',
      journal: 'I feel more joyful after soaking up some vitamin D from the sun while working in a community garden.',
    },
    {
      stat: 'happiness',
      title: '😆 Tattoo',
      body: "You receive an offer from a friend, who is a tattoo artist, to get a free tattoo that is symbolic and meaningful to you.\nWhat will you do?",
      yes: 'Ink me up!',
      no: "I'm scared of needles",
      result: 'You got a free tattoo from a friend who is a tattoo artist.',
      journal: "I'm feeling great after finally getting a tattoo that has deep meaning and significance to me.",
    },

    // --- ❤️ HEALTH BOOSTS (17) ---
    {
      stat: 'health',
      title: '❤️ Hip-Hop Dance',
      body: "You win a raffle ticket for free hip-hop dance lessons. You've really been wanting to find a fun way to get some exercise.\nWhat will you do?",
      yes: 'Sign me up!',
      no: "No, I'm a wallflower",
      result: 'You took a series of energetic hip-hop dance lessons.',
      journal: 'I feel much healthier after dancing my heart out in hip-hop lessons.',
    },
    {
      stat: 'health',
      title: '❤️ Paddle Boarding',
      body: "A friend is offering to take you paddle boarding with her and all of her friends at the lake.\nWhat will you do?",
      yes: 'Hell yeah!',
      no: 'Paddle yourself!',
      result: 'You went paddle boarding with a friend.',
      journal: 'I feel healthier after going paddle boarding with a friend at the lake.',
    },
    {
      stat: 'health',
      title: '❤️ Fitness Program',
      body:
        gender === 'F'
          ? 'Your friend buys you a Kegel weight exercise system for your birthday. You have been wanting to strengthen your core and pelvic floor.\nWhat will you do?'
          : 'Your friend buys you a Kegel fitness program including a private weight set for your birthday.\nWhat will you do?',
      yes: "Let's pump some iron",
      no: 'Maybe next year',
      result: 'You implemented the specialized Kegel fitness program into your routine.',
      journal: 'I feel much stronger and healthier after completing a specialized fitness routine.',
    },
    {
      stat: 'health',
      title: '❤️ Zumba Class',
      body: "You receive a flyer for a free Zumba class at a local gym. You're tempted to get moving.\nWhat will you do?",
      yes: 'Bounce it!',
      no: "I've got no bounce in me",
      result: 'You got your sweat on at a free Zumba class.',
      journal: 'I worked my butt off at a Zumba class and now feel stronger and more fit.',
    },
    {
      stat: 'health',
      title: '❤️ Negative Ion Therapy',
      body: 'You receive an offer from a med spa for a free negative ion therapy session. You feel like you could benefit from a change in energy.\nWhat will you do?',
      yes: "I'm charged!",
      no: 'Seems like a waste of time',
      result: 'You did a free negative ion therapy session.',
      journal: 'I did a free negative ion therapy session and now feel much healthier.',
    },
    {
      stat: 'health',
      title: '❤️ Goat Yoga Class',
      body: "A friend is offering to bring you to a goat yoga class on a local farm. Your body is craving some relaxation.\nWhat will you do?",
      yes: "I've goat this!",
      no: 'Nah, namaste in bed',
      result: 'You aligned your chakras in downward dog with a goat on your back.',
      journal: 'I feel much more robust after a goat yoga class on a local farm.',
    },
    {
      stat: 'health',
      title: '❤️ Plasma Treatment',
      body: "A new med spa is offering a free platelet-rich plasma treatment for its first 100 visitors. You feel like you could use an energy boost.\nWhat will you do?",
      yes: 'Gimme the PRP',
      no: "No, I don't like lines",
      result: 'You received a free platelet-rich plasma treatment.',
      journal: "I feel invigorated after attending a med spa's grand opening and getting a free PRP treatment.",
    },
    {
      stat: 'health',
      title: '❤️ Personal Trainer',
      body: "You get a mailer for a free session with a ripped personal trainer. You're feeling the urge to get in shape.\nWhat will you do?",
      yes: 'Pump me up!',
      no: 'Maybe another time',
      result: 'A personal trainer pumped you up.',
      journal: 'I feel much stronger after doing a free session with a ripped personal trainer.',
    },
    {
      stat: 'health',
      title: '❤️ Walk',
      body: "One of your best friends asks you if you'd like to go for a walk every night this month. You've been looking for someone to exercise with.\nWhat will you do?",
      yes: "Let's walk out",
      no: 'Sounds exhausting',
      result: 'You walked every night for a month with one of your best friends.',
      journal: 'I feel so much better after walking with a good friend every night for a month.',
    },
    {
      stat: 'health',
      title: '❤️ Hiking',
      body: "A guy you know invites you hiking on a challenging trail in a park. You've been feeling a need for some exercise.\nWhat will you do?",
      yes: "Let's go!",
      no: 'Take a hike buddy!',
      result: 'You went on a hike in a park.',
      journal: 'I am feeling physically invigorated after going on a hike in a park.',
    },
    {
      stat: 'health',
      title: '❤️ IV Therapy Session',
      body: 'You receive a voucher for a free IV therapy session at a local drip bar. You feel like you could really use an energy boost.\nWhat will you do?',
      yes: 'Hook me up!',
      no: 'No thanks',
      result: 'You went to a drip bar and had an IV infusion therapy session.',
      journal: 'I feel rejuvenated after going to a drip bar and receiving an IV infusion.',
    },
    {
      stat: 'health',
      title: '❤️ Bike Ride',
      body: "A good friend has a tandem bicycle and asks you if you want to go on a ride with her. You've been wanting to strengthen your leg muscles.\nWhat will you do?",
      yes: "Let's double the fun!",
      no: "I'd rather ride a motorcycle",
      result: 'You went on a tandem bicycle ride with a good friend.',
      journal: 'My legs feel stronger after going for a ride on a tandem bicycle.',
    },
    {
      stat: 'health',
      title: '❤️ Rowing',
      body: "A friend tells you his rowing team needs a replacement for the week. You've been looking for a way to tone up a bit.\nWhat will you do?",
      yes: "Where's my paddle?",
      no: 'I prefer speedboats',
      result: "You spent a week as a replacement on your friend's rowing team.",
      journal: "I am feeling much more fit after spending a week on my friend's rowing team.",
    },
    {
      stat: 'health',
      title: '❤️ Rugby',
      body: "Your friend invites you to play on his co-ed rugby team. You've been thinking about ways to be more active.\nWhat will you do?",
      yes: 'Sign me up!',
      no: "I'll watch",
      result: 'You played in a co-ed rugby league.',
      journal: 'I am feeling really fit after playing rugby in a co-ed league with my friend.',
    },
    {
      stat: 'health',
      title: '❤️ Pilates',
      body: "A fit friend recommends Pilates and tells you that is how she got in such good condition. You've been wanting to strengthen your core.\nWhat will you do?",
      yes: "Let's get hard cores!",
      no: 'Not gonna happen',
      result: 'You went to a Pilates class.',
      journal: 'My core feels stronger after taking a Pilates class.',
    },
    {
      stat: 'health',
      title: '❤️ Floatation Therapy',
      body: "You get a call from a spa with an offer for a free floatation therapy session in a zero-gravity, sensory-deprivation float pod.\nWhat will you do?",
      yes: "That'll float my boat",
      no: 'Sounds questionable',
      result: 'You did a relaxation session in a float pod.',
      journal: 'I feel rejuvenated after doing a floatation therapy session in a float pod.',
    },
    {
      stat: 'health',
      title: '❤️ 5K Running Race',
      body: "A friend invites you to train for and participate in a 5K running race. You've been feeling like you really need to do some cardio.\nWhat will you do?",
      yes: 'See you at the finish line',
      no: "No, I've got the runs",
      result: 'You completed a 5K race after some hard training.',
      journal: 'My cardiovascular health has improved so much after training for and completing a 5K race.',
    },

    // --- 💡 SMARTS BOOSTS (13) ---
    {
      stat: 'smarts',
      title: '💡 Jeopardy',
      body: 'A smart person you know tells you that she has become much smarter by watching "Jeopardy" every day.\nWhat will you do?',
      yes: "I'll take facts for $100",
      no: "Nah, I'll pass",
      result: 'You watched "Jeopardy" every day for a week.',
      journal: 'I\'m feeling more knowledgeable after watching "Jeopardy" every day for a week.',
    },
    {
      stat: 'smarts',
      title: '💡 Sudoku Puzzles',
      body: "You find a book of unsolved Sudoku puzzles on your bookshelf during the weekend. You've been feeling mentally dull lately.\nWhat will you do?",
      yes: "Where's my pen?",
      no: 'Sudoku sucks',
      result: 'You spent a weekend working through Sudoku puzzles.',
      journal: 'I feel more mentally sharp after spending a weekend doing Sudoku puzzles.',
    },
    {
      stat: 'smarts',
      title: '💡 Mensa Meeting',
      body: "A genius friend invites you to sit in on a Mensa meeting. You've been wanting to become inspired by smart people.\nWhat will you do?",
      yes: 'Bring on the geniuses',
      no: "I don't belong",
      result: 'You attended a Mensa meeting with a genius friend.',
      journal: 'I feel so much smarter after surrounding myself with geniuses and listening to them talk about a variety of subjects.',
    },
    {
      stat: 'smarts',
      title: '💡 Book',
      body: "A friend gives you a book about the beliefs and ideas of Martin Luther King Jr. for your birthday. You've been wanting to become wiser.\nWhat will you do?",
      yes: "I'll read that",
      no: 'Sounds too brainy',
      result: 'You read a book about the beliefs and ideas of Martin Luther King Jr.',
      journal: 'I feel much wiser after learning about the ideology of Martin Luther King Jr.',
    },
    {
      stat: 'smarts',
      title: '💡 Crossword Puzzles',
      body: "A relative gives you a book of crossword puzzles. You're feeling like your brain could be more challenged.\nWhat will you do?",
      yes: "Where's my pencil?",
      no: 'Not interested',
      result: 'You completed an entire book of crossword puzzles.',
      journal: "I'm feeling much smarter after doing an entire book of crossword puzzles.",
    },
    {
      stat: 'smarts',
      title: '💡 Hands-on Tech',
      body: 'A friend asks you to join her for an afternoon of hands-on tech sessions at the Apple Store.\nWhat will you do?',
      yes: "Let's get our tech on!",
      no: 'No need for that',
      result: 'You attended a number of hands-on tech sessions at the Apple Store.',
      journal: 'I feel much more tech savvy after learning about a variety of topics at the Apple Store.',
    },
    {
      stat: 'smarts',
      title: '💡 Zoo',
      body: "The library is offering free tickets to the local zoo. You've been wishing you were more worldly lately.\nWhat will you do?",
      yes: "I'll check that out",
      no: "I'll pass",
      result: 'You went to the local zoo.',
      journal: 'I feel a bit more brainy after learning new things at the zoo.',
    },
    {
      stat: 'smarts',
      title: '💡 Big Break',
      body: "Your friend tells you about how much wisdom he has gained by playing Big Break. You've been feeling unwise lately.\nWhat will you do?",
      yes: "Let's play!",
      no: "No, games aren't fun",
      result: 'You played Big Break and learned about the power of decision making.',
      journal: 'I feel much wiser after gaining a deeper understanding of life decisions.',
    },
    {
      stat: 'smarts',
      title: '💡 Bill Nye',
      body: 'You see that there is a "Bill Nye Saves the World" marathon on all weekend. You\'ve been wanting to better understand the scientific method.\nWhat will you do?',
      yes: "I'll lounge and learn",
      no: 'Nay for Nye',
      result: 'You watched a "Bill Nye Saves the World" marathon.',
      journal: 'I feel more educated about science after enjoying a Bill Nye marathon.',
    },
    {
      stat: 'smarts',
      title: '💡 Brain Games',
      body: "You receive a collection of brain games as a gift. You've been feeling a need to be more alert and clever.\nWhat will you do?",
      yes: 'Game time!',
      no: "I'm not really game",
      result: 'You played all of the brain games you received as a gift.',
      journal: 'I am feeling sharper and more alert after playing a collection of brain games that were given to me.',
    },
    {
      stat: 'smarts',
      title: '💡 Story',
      body: "While walking through the park, you encounter a homeless person who wants to share his story with you. You've been feeling ignorant lately.\nWhat will you do?",
      yes: "I'm all ears",
      no: "No, but here's some change",
      result: 'You listened as a homeless man shared his life story with you.',
      journal: 'I feel much wiser after hearing about the life experience of a homeless man.',
    },
    {
      stat: 'smarts',
      title: '💡 Math Skills',
      body: "A friend invites you to play games on coolmathgames.com. You've been wanting to sharpen up your math skills lately.\nWhat will you do?",
      yes: 'Cool',
      no: "No, games aren't fun.",
      result: 'You played games on coolmathgames.com.',
      journal: "I feel like I've honed my math skills by playing games on coolmathgames.com.",
    },
    {
      stat: 'smarts',
      title: '💡 Harvard Professor',
      body: `You learn that you can take a course in ${subject} virtually by watching lectures from a Harvard professor on YouTube.\nWhat will you do?`,
      yes: "I'll do that",
      no: 'Sounds hard',
      result: `You became an expert in ${subject} by watching all of a Harvard professor's lectures.`,
      journal: `I'm feeling much more intelligent after watching a Harvard professor teach ${subject} on YouTube.`,
    },

    // --- 🔥 LOOKS BOOSTS (18) ---
    {
      stat: 'looks',
      title: '🔥 New Shoes',
      body: "You are offered a free pair of shoes of your choice from a designer shoe store. You've been feeling inadequate about your footwear lately.\nWhat will you do?",
      yes: 'If the shoe fits...',
      no: 'Shoo off',
      result: 'You accepted a free pair of shoes from a designer shoe store.',
      journal: 'I feel so much more stylish now that I have a pair of designer shoes.',
    },
    {
      stat: 'looks',
      title: '🔥 Eyebrow Threading',
      body: 'You receive a coupon for a free eyebrow threading from a local salon. Your eyebrows have gotten embarrassingly bushy.\nWhat will you do?',
      yes: "Thread 'em",
      no: 'I like my bushy brows',
      result: 'You got an eyebrow threading at a local salon.',
      journal: "I'm feeling more attractive after getting a free eyebrow threading at a salon.",
    },
    {
      stat: 'looks',
      title: '🔥 Midsection Treatment',
      body: "You receive a call from a med spa with an offer for a complimentary CoolSculpting session for your midsection.\nWhat will you do?",
      yes: 'Sculpt me please',
      no: "What's wrong with my pooch?",
      result: 'You did a free CoolSculpting session for your midsection.',
      journal: 'I feel much more attractive after getting a CoolSculpting session at a med spa.',
    },
    {
      stat: 'looks',
      title: '🔥 Chemical Peel',
      body: "Your friend is going to get a chemical peel at a med spa and offers you a free spot with a 2-for-1 deal.\nWhat will you do?",
      yes: 'Peel it off!',
      no: "I'm okay with soap and water",
      result: 'You got a free chemical peel at a med spa with a friend.',
      journal: 'My skin is looking great after receiving a chemical peel at a med spa.',
    },
    {
      stat: 'looks',
      title: '🔥 Salon Bleaching Session',
      body: 'You receive a coupon for a free brightening treatment at a boutique salon in your neighborhood.\nWhat will you do?',
      yes: 'Treat myself',
      no: "Tempting, but I'll pass",
      result: 'You completed the complimentary salon brightening treatment.',
      journal: 'I feel so much more attractive after accepting a complimentary salon treatment.',
    },
    {
      stat: 'looks',
      title: '🔥 Beard Control',
      genderOnly: 'M',
      body: 'You receive an offer for a free beard consultation and shaping. Your beard has gotten out of control lately.\nWhat will you do?',
      yes: 'Shape me up',
      no: "I'm going for the rugged look",
      result: 'You took up an offer for a free beard consultation and shaping.',
      journal: "I'm feeling more attractive after getting a free beard shaping at a barber shop.",
    },
    {
      stat: 'looks',
      title: '🔥 Laser Hair Removal',
      body: "You receive a flyer for a free laser hair removal treatment at a local med spa.\nWhat will you do?",
      yes: 'Warm up the laser!',
      no: "I'll deal with the hair",
      result: 'You had a free laser hair removal treatment session.',
      journal: 'I feel and look much sharper after a laser hair removal treatment.',
    },
    {
      stat: 'looks',
      title: '🔥 Teeth Whitening Kit',
      body: "Your dentist is offering you a free teeth whitening kit after getting a basic cleaning. You've been feeling insecure about your smile.\nWhat will you do?",
      yes: "Let's brighten these chompers",
      no: "I don't need that!",
      result: 'You used a free teeth whitening kit given to you by your dentist.',
      journal: 'My smile looks much more attractive after whitening up my teeth with a kit the dentist gave me.',
    },
    {
      stat: 'looks',
      title: '🔥 Celebrity Makeover',
      body: 'You win a contest to be a guest participant on a makeover YouTube video with a famous makeup artist.\nWhat will you do?',
      yes: 'Make me fierce',
      no: 'No thanks',
      result: 'You were a guest participant on a viral makeover YouTube video.',
      journal: "I'm feeling much more attractive after a celebrity makeup artist gave me a full makeover.",
    },
    {
      stat: 'looks',
      title: '🔥 Calf Implant Procedure',
      body: 'A friend who is a plastic surgeon offers you a free calf implant procedure.\nWhat will you do?',
      yes: "Let's do it!",
      no: "No, maybe I'll try cycling",
      result: "You accepted a plastic surgeon's offer for free calf implants.",
      journal: 'My legs look much more muscular after getting a calf implant surgery.',
    },
    {
      stat: 'looks',
      title: '🔥 Cosmetic Clinic Offer',
      genderOnly: 'F',
      body: 'Your boutique wellness clinic offers a complimentary aesthetic refinement treatment after ten regular visits.\nWhat will you do?',
      yes: 'Accept the offer',
      no: "I'll pass",
      result: 'You received a complimentary clinic refinement treatment.',
      journal: "I'm feeling so much more confident after my complimentary clinic treatment.",
    },
    {
      stat: 'looks',
      title: '🔥 Makeovers',
      body: "They are giving away free makeovers at the mall. You're tempted to get one.\nWhat will you do?",
      yes: 'Sign me up',
      no: 'Nah',
      result: 'You got a free makeover at the mall.',
      journal: 'I feel more attractive after getting a free makeover at the mall.',
    },
    {
      stat: 'looks',
      title: '🔥 Lip Augmentation',
      body: 'A friend who owns a med spa offers for you to come in for a free lip augmentation.\nWhat will you do?',
      yes: 'Puff up my kisser',
      no: 'These suckers are fine',
      result: 'You got a free lip augmentation at a med spa.',
      journal: "I'm feeling much prettier after making my lips more plump.",
    },
    {
      stat: 'looks',
      title: '🔥 Spider Vein Removal',
      body: 'You receive a voucher for a complimentary spider vein removal procedure at a local med spa.\nWhat will you do?',
      yes: 'Please remove them',
      no: 'I like the look',
      result: 'You had a spider vein removal procedure done at a local med spa.',
      journal: "I'm feeling so much more attractive after having my spider veins removed at a local med spa.",
    },
    {
      stat: 'looks',
      title: '🔥 Stylish Outfit',
      body: "You receive a voucher for a free stylish outfit from a department store at the mall. You've been feeling out of fashion lately.\nWhat will you do?",
      yes: "I'll take that",
      no: 'That would cramp my style',
      result: 'You redeemed a voucher for a free outfit at the mall.',
      journal: "I'm feeling way more fashionable after getting a stylish new outfit at a department store.",
    },
    {
      stat: 'looks',
      title: '🔥 Sunglasses',
      body: "You receive a voucher for a pair of free sunglasses at a fashionable eyewear store. You've been feeling insecure about your puffy eyes.\nWhat will you do?",
      yes: "I'll take them!",
      no: "I don't like free things",
      result: 'You redeemed a voucher for a pair of very fashionable sunglasses.',
      journal: 'I look much more fashionable after getting a free pair of stylish sunglasses.',
    },
    {
      stat: 'looks',
      title: '🔥 Fashion Show',
      body: "You receive an offer to attend a fashion show and seminar hosted by some of the biggest names in the industry.\nWhat will you do?",
      yes: 'Sounds fab!',
      no: 'I prefer my frumpy look',
      result: 'You attended a fashion show and seminar where you learned how to be more stylish.',
      journal: 'I am dressing much more stylish after attending a fashion show and seminar hosted by top designers.',
    },
    {
      stat: 'looks',
      title: '🔥 Hat',
      body: "A relative gives you a gift certificate to a trendy hat store. You've been wanting to don a new lid lately.\nWhat will you do?",
      yes: 'Gimme that!',
      no: "I'm not really a hat person.",
      result: 'You got a new hat with a gift certificate from a relative.',
      journal: "I'm feeling good about the way I look now that I have a fashionable new hat.",
    },
  ];
}

const TAGLINE_BY_STAT: Record<StatKey, string> = {
  happiness: 'Much Happier',
  health: 'Much Healthier',
  smarts: 'Much Smarter',
  looks: 'Much Sexier',
};

/**
 * Adult Stat Boosts System (62 scenarios across Happiness, Health, Smarts & Looks).
 * Higher chance when any core bar drops below 65%.
 */
export function rollBoostEventPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 18 || s.jailYears > 0) return null;
  const stats: Array<[StatKey, number]> = [
    ['happiness', s.happiness],
    ['health', s.health],
    ['smarts', s.smarts],
    ['looks', s.looks],
  ];
  const lowest = [...stats].sort((a, b) => a[1] - b[1])[0];
  const odds = lowest[1] < 50 ? 0.24 : lowest[1] < 70 ? 0.16 : 0.08;
  if (Math.random() > odds) return null;

  const catalog = buildBoostCatalog(s.gender).filter(
    (b) => !b.genderOnly || b.genderOnly === s.gender,
  );
  const matching = catalog.filter((b) => b.stat === lowest[0]);
  const def = pick(matching.length ? matching : catalog);
  const gain = rand(18, 28);
  const tagline = TAGLINE_BY_STAT[def.stat];

  return {
    id: uid('boost'),
    kicker: tagline,
    title: def.title,
    body: def.body,
    buttons: [
      {
        label: def.yes,
        variant: 'primary',
        onClick: () =>
          onMutate(
            (d) => {
              d[def.stat] = clamp(d[def.stat] + gain);
              addLog(d, def.journal, 'milestone');
            },
            [
              {
                id: uid('boost_ok'),
                kicker: tagline,
                title: def.title,
                tone: 'good',
                body: `${def.result}\n\n(+${gain}% ${def.stat[0].toUpperCase()}${def.stat.slice(1)})`,
                dismissLabel: 'OK',
              },
            ],
            true,
          ),
      },
      {
        label: def.no,
        variant: 'secondary',
        onClick: () => {},
      },
    ],
  };
}

const FAMOUS_BUILDINGS = [
  'the Eiffel Tower',
  'the Empire State Building',
  'the Taj Mahal',
  'the Colosseum',
  'Big Ben',
  'the Sydney Opera House',
  'the Statue of Liberty',
];

const KIDS_SHOWS = [
  'SpongeBob SquarePants',
  'Sesame Street',
  'Paw Patrol',
  'Bluey',
  'Peppa Pig',
  'Dora the Explorer',
];

interface ChildBoostDef extends BoostDef {
  minAge?: number;
  maxAge?: number;
}

function buildChildhoodBoostCatalog(): ChildBoostDef[] {
  const building = pick(FAMOUS_BUILDINGS);
  const show = pick(KIDS_SHOWS);

  return [
    // --- 😆 HAPPINESS (4) ---
    {
      stat: 'happiness',
      title: '😆 Toy Store',
      minAge: 3,
      maxAge: 14,
      body: 'A distant relative, who is known to be very generous, offers to bring you to a toy store so that you can get the toy of your choice.\nYou have been uninterested in all of your old, boring toys lately.\n\nWhat will you do?',
      yes: 'Yasss!',
      no: "Playing with toys is child's play",
      result: 'Your distant relative brought you to the store to buy you the toy of your dreams.',
      journal: "I'm loving life now that I have the toy I've always wanted.",
    },
    {
      stat: 'happiness',
      title: '😆 Water Park',
      minAge: 5,
      maxAge: 17,
      body: "A girl in your neighborhood tells you she is going to a water park and says that she has an extra ticket that she would love for you to use.\nYou've been fixin' for a fun day in the sun.\n\nWhat will you do?",
      yes: 'Absolutely!',
      no: "I don't want to burn",
      result: 'You spent the day at the waterpark with a girl in your neighborhood.',
      journal: "I'm feeling exhaustedly elated after spending a day slip sliding away at a water park.",
    },
    {
      stat: 'happiness',
      title: '😆 Lollipop',
      minAge: 4,
      maxAge: 16,
      body: "A friend tells you that he was given a case of lollipops, but says that he doesn't like them and offers to give them to you.\nYou haven't had much candy lately and would love to go on a sugar bender.\n\nWhat will you do?",
      yes: 'Sweet!',
      no: 'Those suck!',
      result: 'You crushed a whole case of lollipops that you received from a friend in just one week.',
      journal: "I'm flying high after crushing a whole case of lollipops in just one week.",
    },
    {
      stat: 'happiness',
      title: '😆 Ice Skating',
      minAge: 5,
      maxAge: 17,
      body: 'A kid from your neighborhood asks if you want to go ice skating with him and his older brother.\nYou have been really feeling the need for a fun outing lately.\n\nWhat will you do?',
      yes: "I'm in!",
      no: 'Maybe next time',
      result: 'You went ice skating with a neighborhood kid and his brother.',
      journal: "I'm feeling chipper after going ice skating with a neighborhood kid and his brother.",
    },

    // --- ❤️ HEALTH (1) ---
    {
      stat: 'health',
      title: '❤️ Unicycle',
      minAge: 6,
      maxAge: 17,
      body: 'Your neighbors are cleaning out their garage when they offer you a unicycle they no longer have a need for.\nYou have really been feeling a need to get active outdoors lately.\n\nWhat will you do?',
      yes: 'Ride or die!',
      no: "I'd rather have a couch",
      result: "Your neighbors gave you a unicycle they didn't want anymore.",
      journal: "I'm feeling so much more invigorated now that I am using a unicycle as my primary mode of transportation.",
    },

    // --- 💡 SMARTS (5) ---
    {
      stat: 'smarts',
      title: '💡 Old Man',
      minAge: 6,
      maxAge: 17,
      body: "An old man invites you to come spend an afternoon talking with him and his friends at the retirement community.\nYou've been feeling very unwise lately.\n\nWhat will you do?",
      yes: 'Sure, I have a lot to learn',
      no: 'Sounds boring',
      result: 'You spent an afternoon talking with an old man and his friends at the retirement community.',
      journal: 'I feel much wiser after spending an afternoon talking with old people at the retirement community.',
    },
    {
      stat: 'smarts',
      title: '💡 Connect 4',
      minAge: 5,
      maxAge: 16,
      body: 'A kid from your neighborhood tells you that she received a board game called "Connect 4" as a birthday gift, but confesses that she doesn\'t really want it. She asks if you would like it.\nYou have been wanting to play a fun board game lately.\n\nWhat will you do?',
      yes: 'Heck yeah!',
      no: 'Sounds boring',
      result: 'A neighborhood kid gave you a board game called "Connect 4" that she didn\'t want.',
      journal: 'I\'m feeling much sharper after playing everyone I know at a board game called "Connect 4".',
    },
    {
      stat: 'smarts',
      title: '💡 3D Puzzle',
      minAge: 6,
      maxAge: 17,
      body: `A family friend offers you a 3D puzzle of ${building}.\nYou've been looking to challenge yourself lately.\n\nWhat will you do?`,
      yes: "I'd love it!",
      no: "I don't want to stay sharp",
      result: `A family friend gave you a 3D puzzle of ${building}.`,
      journal: `I'm feeling a lot sharper now that I've put together a 3D puzzle of ${building}.`,
    },
    {
      stat: 'smarts',
      title: '💡 Video Game',
      minAge: 6,
      maxAge: 17,
      body: 'A distant relative tells you that he would like to buy you a Minecraft video game for your birthday.\nYou have been wanting to tap into your creative side lately.\n\nWhat will you do?',
      yes: "Let's get creative!",
      no: "I'd rather play Angry Birds",
      result: 'You accepted a Minecraft video game you were offered for your birthday.',
      journal: "I'm feeling much more inventive after tapping into my creative side by building a new Minecraft world.",
    },
    {
      stat: 'smarts',
      title: '💡 Books About Writing',
      minAge: 7,
      maxAge: 17,
      body: "You are gifted a series of books about writing.\nYou're feeling like expanding your horizons.\n\nWhat will you do?",
      yes: "I'll read those",
      no: 'No, reading is boring',
      result: 'You read a series of books about writing.',
      journal: 'I feel more knowledgeable about writing because I read a series of books on the topic.',
    },

    // --- 🔥 LOOKS (2) ---
    {
      stat: 'looks',
      title: '🔥 Haircut',
      minAge: 4,
      maxAge: 17,
      body: "Your neighbor, who is a stylist, offers to give you a fashionable new haircut.\nYou've been thinking about changing up your hairstyle recently.\n\nWhat will you do?",
      yes: "Make me look fabulous darlin'",
      no: "I'd rather be shaggy",
      result: 'Your neighbor gave you a cool new hairstyle.',
      journal: "I'm feeling super confident now that I am rocking a stylish new hairdo.",
    },
    {
      stat: 'looks',
      title: `🔥 ${show} Bib`,
      minAge: 2,
      maxAge: 7,
      body: `The old lady next door offers you a cool new "${show}" bib.\nYou've been destroying all of your clothes lately when you eat.\n\nWhat will you do?`,
      yes: 'Feed me!',
      no: 'I prefer being a mess',
      result: `An old lady gave you a "${show}" bib.`,
      journal: `My clothes are looking much more clean now that I am using a "${show}" bib when I eat.`,
    },
  ];
}

/**
 * Childhood Exclusive Boost Events (12 scenarios across Happiness, Health, Smarts & Looks).
 * Age-gated to childhood/teens (ages 2–17). Higher odds when a core stat is below 70%.
 */
export function rollChildhoodBoostPopup(
  s: CharacterState,
  onMutate: MutateFn,
): PopupRequest | null {
  if (s.age < 2 || s.age > 17 || s.jailYears > 0) return null;
  const eligible = buildChildhoodBoostCatalog().filter(
    (b) => s.age >= (b.minAge ?? 2) && s.age <= (b.maxAge ?? 17),
  );
  if (!eligible.length) return null;

  const stats: Array<[StatKey, number]> = [
    ['happiness', s.happiness],
    ['health', s.health],
    ['smarts', s.smarts],
    ['looks', s.looks],
  ];
  const lowest = [...stats].sort((a, b) => a[1] - b[1])[0];
  const odds = lowest[1] < 50 ? 0.25 : lowest[1] < 70 ? 0.16 : 0.1;
  if (Math.random() > odds) return null;

  const matching = eligible.filter((b) => b.stat === lowest[0]);
  const def = pick(matching.length ? matching : eligible);
  const gain = rand(18, 28);
  const tagline = TAGLINE_BY_STAT[def.stat];

  return {
    id: uid('cboost'),
    kicker: tagline,
    title: def.title,
    body: def.body,
    buttons: [
      {
        label: def.yes,
        variant: 'primary',
        onClick: () =>
          onMutate(
            (d) => {
              d[def.stat] = clamp(d[def.stat] + gain);
              addLog(d, def.journal, 'milestone');
            },
            [
              {
                id: uid('cboost_ok'),
                kicker: tagline,
                title: def.title,
                tone: 'good',
                body: `${def.result}\n\n(+${gain}% ${def.stat[0].toUpperCase()}${def.stat.slice(1)})`,
                dismissLabel: 'OK',
              },
            ],
            true,
          ),
      },
      {
        label: def.no,
        variant: 'secondary',
        onClick: () => {},
      },
    ],
  };
}

