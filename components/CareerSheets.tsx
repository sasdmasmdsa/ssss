import {
  FILMS,
  FRANCHISES,
  FREELANCE_GIGS,
  GRAD_PROGRAMS,
  INTERVIEW_QUESTIONS,
  PART_TIME_JOBS,
  SCHOOL_CLUBS,
  SET_SCENES,
  TV_SHOWS,
  UNI_MAJORS,
} from '../game/data';
import {
  addLog,
  auditionFit,
  ensurePeers,
  estimateRoleFee,
  getOrGenerateMovieOffers,
  hasBeenUsed,
  makeJobListings,
  markUsed,
  pickSetScenePopup,
} from '../game/engine';
import { CharacterState, FilmRoleType, PopupRequest, RoleOffer, SheetRoute } from '../game/types';
import { clamp, formatMoney, pick, rand, uid } from '../game/utils';
import { SheetRow, SheetSection } from './SheetShell';
import { StatBar } from './StatBar';

export interface SheetContext {
  state: CharacterState;
  push: (route: SheetRoute) => void;
  pop: () => void;
  closeAll: () => void;
  mutate: (fn: (draft: CharacterState) => void, popups?: PopupRequest[], confetti?: boolean) => void;
  notify: (p: PopupRequest) => void;
  toastInfo: (title: string, body: string, tone?: 'default' | 'good' | 'bad' | 'award', kicker?: string) => void;
  triggerConfetti: () => void;
  onStartNewLife: (custom?: boolean) => void;
  onContinueAsChild: (childId: string) => void;
  onToggleDark: () => void;
  darkMode: boolean;
}

export function renderCareerSheet(route: SheetRoute, ctx: SheetContext): { title: string; body: React.ReactNode } | null {
  const { state: s, push, closeAll, mutate, notify, toastInfo } = ctx;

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

  if (route.type === 'job') {
    if (s.jailYears > 0) {
      return {
        title: 'Job',
        body: (
          <div className="p-6 text-center">
            <p className="text-4xl">🔒</p>
            <h3 className="font-display mt-3 text-xl font-bold">In Prison</h3>
            <p className="mt-1 text-sm text-[var(--bb-soft)]">
              {s.jailYears} year{s.jailYears === 1 ? '' : 's'} remaining on my sentence.
            </p>
            <button
              type="button"
              onClick={() => push({ type: 'prison' })}
              className="mt-5 rounded-xl bg-[var(--bb-brand)] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Open Prison Yard
            </button>
          </div>
        ),
      };
    }

    if (s.age < 5) {
      return {
        title: 'Job',
        body: (
          <div className="p-6 text-center">
            <p className="text-4xl">🧸</p>
            <h3 className="font-display mt-3 text-xl font-bold">Too young</h3>
            <p className="mt-1 text-sm text-[var(--bb-soft)]">
              School starts at age 5 and acting auditions begin at age 6.
            </p>
          </div>
        ),
      };
    }

    return {
      title: 'Job',
      body: (
        <div>
          {(s.education || s.work || s.activeFilm || s.partTime) && (
            <>
              <SheetSection title="Current" />
              {s.education && (
                <SheetRow
                  icon="🎓"
                  title={
                    s.education.stage === 'university' || s.education.stage === 'grad'
                      ? `${s.education.major}`
                      : s.education.isPrivate
                        ? 'Private School'
                        : 'Public School'
                  }
                  subtitle={<StatBar label="Grades" value={s.grades} compact />}
                  onClick={() => push({ type: 'school' })}
                />
              )}
              {s.activeFilm && (
                <SheetRow
                  icon="🎬"
                  title={s.activeFilm.title}
                  subtitle={`Filming now · ${s.activeFilm.role} role`}
                  onClick={() => push({ type: 'myRole' })}
                />
              )}
              {s.work && (
                <SheetRow
                  icon="💼"
                  title={s.work.title}
                  subtitle={<StatBar label="Performance" value={s.work.performance} compact />}
                  rightText={`${formatMoney(s.work.salary)}/yr`}
                  onClick={() => push({ type: 'myJob' })}
                />
              )}
              {s.partTime && (
                <SheetRow
                  icon={s.partTime.icon}
                  title={s.partTime.title}
                  subtitle="Part-time · tap to quit"
                  rightText={`${formatMoney(s.partTime.salary)}/yr`}
                  onClick={() =>
                    notify({
                      id: uid('pop'),
                      title: 'Quit part-time job?',
                      body: `Leave my role as ${s.partTime?.title}?`,
                      buttons: [
                        { label: 'Keep it', variant: 'secondary' },
                        {
                          label: 'Quit',
                          variant: 'danger',
                          onClick: () =>
                            mutate((d) => {
                              addLog(d, `I quit my part-time job as ${d.partTime?.title}.`);
                              d.partTime = null;
                            }),
                        },
                      ],
                    })
                  }
                />
              )}
            </>
          )}
          <SheetSection title="Special Career" />
          <SheetRow
            icon="🎬"
            title="Actor"
            subtitle={
              s.activeFilm
                ? `Filming ${s.activeFilm.title}`
                : `${s.filmCredits.length} credits · Talent ${s.talent}%`
            }
            locked={s.age < 6}
            onClick={() =>
              s.age < 6
                ? toastInfo('Too young', 'Auditions open at age 6.')
                : push(s.activeFilm ? { type: 'myRole' } : { type: 'actor' })
            }
          />
          <SheetRow
            icon="🎭"
            title="Acting Training"
            subtitle="Lessons, drama club, and drama school"
            onClick={() => push({ type: 'train' })}
          />
          <SheetSection title="Careers & Education" />
          <SheetRow
            icon="🧢"
            title="Freelance Gigs"
            subtitle={s.age < 12 ? 'From age 12' : 'Quick cash on the side'}
            locked={s.age < 12}
            onClick={() =>
              s.age < 12 ? toastInfo('Locked', 'Freelance gigs start at age 12.') : push({ type: 'gigs' })
            }
          />
          <SheetRow
            icon="🕒"
            title="Part-Time Jobs"
            subtitle={s.age < 16 ? 'From age 16' : 'Flexible hourly work'}
            locked={s.age < 16}
            onClick={() =>
              s.age < 16 ? toastInfo('Locked', 'Part-time jobs start at age 16.') : push({ type: 'parts' })
            }
          />
          <SheetRow
            icon="📋"
            title="Full-Time Jobs"
            subtitle={s.age < 18 ? 'From age 18' : s.work ? 'Manage current job' : 'Browse job listings'}
            locked={s.age < 18}
            onClick={() => {
              if (s.age < 18) {
                toastInfo('Locked', 'Full-time jobs start at age 18.');
                return;
              }
              if (!s.work && (s.jobListingsAge !== s.age || s.jobListings.length === 0)) {
                mutate((d) => {
                  d.jobListings = makeJobListings(d.age);
                  d.jobListingsAge = d.age;
                });
              }
              push(s.work ? { type: 'myJob' } : { type: 'board' });
            }}
          />
          {!s.education && s.age >= 18 && (
            <SheetRow
              icon="🏛️"
              title={s.degrees.length > 0 ? 'Graduate School' : 'University'}
              subtitle={
                s.degrees.length > 0
                  ? 'Law, Medical, or Business school'
                  : 'Earn a degree for higher-paying careers'
              }
              onClick={() => push({ type: 'uni' })}
            />
          )}
        </div>
      ),
    };
  }

  if (route.type === 'actor') {
    return {
      title: 'Actor',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <StatBar label="Talent" value={s.talent} />
            <div className="mt-2 flex gap-4 text-xs text-[var(--bb-soft)]">
              <span>Credits: {s.filmCredits.length}</span>
              <span>·</span>
              <span>Oscars: {s.oscars}</span>
              <span>·</span>
              <span>Golden Globes: {s.goldenGlobes}</span>
            </div>
          </div>
          <SheetSection title="Acting" />
          <SheetRow
            icon="🎬"
            title="Movie Roles"
            subtitle={s.workedThisYear ? 'Already booked this year' : 'Browse film & franchise auditions'}
            locked={s.workedThisYear}
            onClick={() => {
              if (s.workedThisYear) {
                toastInfo('Booked', 'I already took an acting job this year. Age up to audition again.');
                return;
              }
              if (s.roleOffersAge !== s.age || s.roleOffers.length === 0) {
                mutate((d) => {
                  getOrGenerateMovieOffers(d);
                });
              }
              push({ type: 'movies' });
            }}
          />
          <SheetRow
            icon="📺"
            title="Television Roles"
            subtitle={s.workedThisYear ? 'Already booked this year' : 'Audition for acclaimed series'}
            locked={s.workedThisYear}
            onClick={() =>
              s.workedThisYear
                ? toastInfo('Booked', 'I already took an acting job this year. Age up to audition again.')
                : push({ type: 'shows' })
            }
          />
          <SheetRow
            icon="👥"
            title="Work as an Extra"
            subtitle="Quick on-set experience (+2–4 Talent)"
            onClick={() => {
              guardOnce('extra', (d) => {
                const gain = rand(2, 4);
                d.talent = clamp(d.talent + gain);
                d.cash += d.age < 18 ? 80 : 180;
                addLog(d, `I spent a day as a background extra. (+${gain} Talent)`);
                toastInfo('Extra Work', `I looked busy at the back of a scene and earned ${formatMoney(d.age < 18 ? 80 : 180)}.`, 'good');
              });
            }}
          />
          <SheetRow
            icon="🕶️"
            title={s.agent ? 'Talent Agent (Signed)' : 'Find a Talent Agent'}
            subtitle="Takes 10% commission · unlocks more auditions & +10% fit"
            onClick={() => {
              if (s.agent) {
                toastInfo('My Agent', 'My agent is actively pitching me for better roles (+10% audition odds, more movie listings, 10% commission).');
                return;
              }
              mutate((d) => {
                d.agent = true;
                d.roleOffers = [];
                d.roleOffersAge = -1;
                addLog(d, 'I signed with a talent agent.', 'milestone');
              });
              toastInfo('Signed!', 'My new agent takes 10% and opens doors to bigger roles.', 'good');
            }}
          />
          <SheetRow
            icon="🎞️"
            title="Filmography"
            subtitle={`${s.filmCredits.length} completed credits`}
            onClick={() => push({ type: 'filmography' })}
          />
        </div>
      ),
    };
  }

  if (route.type === 'movies') {
    const offers: RoleOffer[] = s.roleOffers;

    const openRole = (offer: RoleOffer) => {
      const fr = offer.franchiseId != null ? FRANCHISES[offer.franchiseId] : undefined;
      const film = offer.filmId != null ? FILMS[offer.filmId] : undefined;
      const title = fr ? fr.name : film!.title;
      const director = fr ? fr.films[0].director : film!.director;
      const budgetM = fr ? fr.films[0].budgetM : film!.budgetM;
      const quality = fr ? 82 : film!.quality;
      const fameNeed = fr ? fr.fameNeeded : film!.fameNeeded - (offer.role === 'Lead' ? 0 : offer.role === 'Bit' ? 30 : 15);
      const fit = auditionFit(s, fameNeed);

      const showOfferCard = (payMult: number, canNegotiate: boolean) => {
        const fee = estimateRoleFee(s, budgetM, offer.role, payMult);
        notify({
          id: uid('pop'),
          kicker: 'Contract Offer',
          title,
          tone: 'good',
          body: `Role: ${offer.role}\nDirector: ${director}\nBudget: ${formatMoney(budgetM * 1_000_000)}\nEstimated pay: ${formatMoney(fee)}`,
          buttons: [
            {
              label: 'Accept Contract',
              variant: 'primary',
              onClick: () => {
                mutate((d) => {
                  if (fr) {
                    const first = fr.films[0];
                    d.contracts[fr.id] = { franchiseId: fr.id, nextIndex: 0, payMult, waitYears: 0 };
                    d.activeFilm = {
                      title: first.title,
                      director: first.director,
                      budgetM: first.budgetM,
                      quality: rand(72, 90),
                      role: 'Lead',
                      payMult,
                      franchiseId: fr.id,
                      prep: 32,
                      castRel: 52,
                      used: {},
                    };
                    addLog(d, `📝 I signed a ${fr.length}-film contract to star in ${fr.name}!`, 'film');
                  } else if (film) {
                    d.doneFilms[film.id] = true;
                    d.activeFilm = {
                      title: film.title,
                      director: film.director,
                      budgetM: film.budgetM,
                      quality: film.quality,
                      role: offer.role,
                      payMult,
                      prep: 30,
                      castRel: 50,
                      used: {},
                    };
                    addLog(d, `📝 I signed to play a ${offer.role} role in ${film.title}.`, 'film');
                  }
                  d.workedThisYear = true;
                });
                push({ type: 'myRole' });
              },
            },
            ...(canNegotiate
              ? [
                  {
                    label: s.age < 18 ? 'Let parents negotiate (+30%)' : 'Negotiate higher pay (+30%)',
                    variant: 'secondary' as const,
                    onClick: () => {
                      const roll = Math.random();
                      if (roll < 0.32 + s.fame / 200) {
                        toastInfo('Raise Approved', 'The studio agreed to a 30% pay bump!', 'good');
                        showOfferCard(Number((payMult * 1.3).toFixed(2)), false);
                      } else if (roll < 0.85) {
                        toastInfo('Firm Offer', 'They held firm at the original fee.');
                        showOfferCard(payMult, false);
                      } else {
                        mutate((d) => {
                          addLog(d, `The studio withdrew my offer for ${title} after negotiations stalled.`, 'bad');
                        });
                        toastInfo('Offer Withdrawn', 'They moved on to another actor.', 'bad');
                      }
                    },
                  },
                ]
              : []),
            {
              label: 'Turn it down',
              variant: 'danger',
              onClick: () => mutate((d) => addLog(d, `I turned down ${title}.`)),
            },
          ],
        });
      };

      notify({
        id: uid('pop'),
        kicker: fr ? `Franchise · ${fr.length} films` : 'Feature Film',
        title,
        body: `Role: ${offer.role}${film?.oneOffVillain ? ' (one-off villain)' : ''}\nDirector: ${director}\n${fr ? `Contract: ${fr.length} films` : `Co-star: ${film!.costar}`}\nBudget: ${formatMoney(budgetM * 1_000_000)}`,
        meters: [
          { label: 'Script Quality', value: quality },
          { label: 'My Fit', value: fit },
        ],
        buttons: [
          {
            label: 'Audition',
            variant: 'primary',
            onClick: () => {
              mutate((d) => {
                d.workedThisYear = true;
              });
              if (Math.random() * 100 > fit) {
                mutate((d) => {
                  d.happiness = clamp(d.happiness - 5);
                  addLog(d, `I auditioned for ${title} but did not get the callback.`, 'bad');
                });
                toastInfo('No Callback', `${title} went to someone else.`, 'bad');
                return;
              }
              showOfferCard(1, true);
            },
          },
          { label: 'Back', variant: 'secondary' },
        ],
      });
    };

    return {
      title: 'Movie Roles',
      body: offers.length ? (
        <div>
          {offers.map((o, i) => {
            const fr = o.franchiseId != null ? FRANCHISES[o.franchiseId] : undefined;
            const film = o.filmId != null ? FILMS[o.filmId] : undefined;
            const name = fr ? `${fr.name} franchise` : film!.title;
            const q = fr ? 82 : film!.quality;
            return (
              <SheetRow
                key={`${name}-${i}`}
                icon={fr ? '⭐' : '🎬'}
                title={`${name} (${o.role})`}
                subtitle={<StatBar label="Script" value={q} compact />}
                onClick={() => openRole(o)}
              />
            );
          })}
        </div>
      ) : (
        <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
          No open auditions match my age and fame right now. Train up and age forward.
        </div>
      ),
    };
  }

  if (route.type === 'shows') {
    const list = TV_SHOWS.filter((v) => s.age >= v.minAge && s.age <= v.maxAge && s.fame >= v.fameNeeded - 15);
    return {
      title: 'Television Roles',
      body: list.length ? (
        <div>
          {list.map((v) => (
            <SheetRow
              key={v.id}
              icon="📺"
              title={v.title}
              subtitle={<StatBar label="Script" value={v.quality} compact />}
              rightText={v.creator}
              onClick={() => {
                const fit = auditionFit(s, v.fameNeeded);
                notify({
                  id: uid('pop'),
                  kicker: 'Television Series',
                  title: v.title,
                  body: `Creator: ${v.creator}\nEpisode budget: ${formatMoney(v.budgetM * 1_000_000)}`,
                  meters: [
                    { label: 'Script', value: v.quality },
                    { label: 'My Fit', value: fit },
                  ],
                  buttons: [
                    {
                      label: 'Audition',
                      variant: 'primary',
                      onClick: () => {
                        if (Math.random() * 100 > fit) {
                          mutate((d) => {
                            d.workedThisYear = true;
                            addLog(d, `I auditioned for ${v.title} (TV) but lost the part.`, 'bad');
                          });
                          toastInfo('No Callback', `${v.title} went to another actor.`, 'bad');
                          return;
                        }
                        const score = clamp(v.quality * 0.65 + s.talent * 0.35 + rand(-7, 7));
                        const viewers = Number((((score / 10) ** 2) * (0.06 + Math.random() * 0.2) + s.fame / 20).toFixed(1));
                        const fee = Math.round(v.budgetM * 8_000 * (s.age < 18 ? 0.5 : 1) * (s.agent ? 0.9 : 1));
                        mutate((d) => {
                          d.workedThisYear = true;
                          d.cash += fee;
                          d.currentActingEarnings += fee;
                          d.fame = clamp(d.fame + score / 10);
                          d.talent = clamp(d.talent + 3);
                          d.filmCredits.unshift({
                            id: uid('cr'),
                            title: v.title,
                            kind: 'TV',
                            role: 'Series Regular',
                            director: v.creator,
                            age: d.age,
                            fee,
                            critics: score,
                            viewersM: viewers,
                            verdict: score >= 82 ? 'Hit Series' : 'Solid Run',
                            awards: [],
                          });
                          addLog(d, `📺 I starred in ${v.title} (${viewers}m viewers, Critics ${score}%). Fee: ${formatMoney(fee)}.`, 'film');
                        }, undefined, score >= 82);
                        toastInfo(
                          v.title,
                          `Viewers: ${viewers}m\nCritics: ${score}%\nMy fee: ${formatMoney(fee)}`,
                          score >= 82 ? 'good' : 'default',
                          'TV Premiere',
                        );
                        closeAll();
                      },
                    },
                    { label: 'Back', variant: 'secondary' },
                  ],
                });
              }}
            />
          ))}
        </div>
      ) : (
        <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
          No TV roles open for my current age and fame.
        </div>
      ),
    };
  }

  if (route.type === 'myRole') {
    const job = s.activeFilm;
    if (!job) {
      return {
        title: 'Your Role',
        body: (
          <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
            No active filming project right now.
          </div>
        ),
      };
    }

    const doPrep = (key: string, prepBoost: number, relBoost: number, title: string, lines: string[]) => {
      if (job.used[key]) {
        toastInfo('Already done', 'I already completed that preparation this year.');
        return;
      }
      const line = pick(lines);
      const gainP = prepBoost + rand(0, 9);
      const shouldScene = Object.keys(job.used).length + 1 === 2;
      mutate((d) => {
        if (!d.activeFilm) return;
        d.activeFilm.used[key] = true;
        d.activeFilm.prep = clamp(d.activeFilm.prep + gainP);
        d.activeFilm.castRel = clamp(d.activeFilm.castRel + relBoost);
      });
      const afterPop = shouldScene
        ? (() => {
            const temp = structuredClone(s);
            if (!temp.activeFilm) return null;
            const scene = pickSetScenePopup(temp, () => {});
            if (!scene) return null;
            const titleSnap = temp.activeFilm.title;
            return {
              ...scene,
              buttons: scene.buttons?.map((b) => ({
                ...b,
                onClick: () => {
                  const found = pick(
                    SET_SCENES.filter((sc) => sc.title === scene.title),
                  );
                  const choice = found?.choices.find((c) => c.label === b.label);
                  if (!choice) return;
                  mutate((d) => {
                    if (!d.activeFilm) return;
                    d.activeFilm.prep = clamp(d.activeFilm.prep + choice.prep);
                    d.activeFilm.castRel = clamp(d.activeFilm.castRel + choice.castRel);
                    addLog(d, `On set of ${titleSnap}: ${choice.outcome}`, 'film');
                  });
                  toastInfo(scene.title, choice.outcome, choice.prep >= 0 && choice.castRel >= 0 ? 'good' : 'bad');
                },
              })),
            };
          })()
        : null;
      notify({
        id: uid('pop'),
        kicker: job.title,
        title,
        tone: 'good',
        body: line,
        meters: [
          { label: 'Preparation', value: clamp(job.prep + gainP) },
          { label: 'Cast & Crew', value: clamp(job.castRel + relBoost) },
        ],
        buttons: [
          {
            label: afterPop ? 'Next: On-set Event' : 'OK',
            variant: 'primary',
            onClick: () => {
              if (afterPop) notify(afterPop);
            },
          },
        ],
      });
    };

    return {
      title: 'Your Role',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <h3 className="font-display text-lg font-bold">{job.title}</h3>
            <p className="mb-3 text-xs text-[var(--bb-soft)]">
              {job.role} role · Directed by {job.director} · Releases when I age up
            </p>
            <div className="space-y-2">
              <StatBar label="Preparation" value={job.prep} />
              <StatBar label="Cast & Crew" value={job.castRel} />
            </div>
          </div>
          <SheetSection title="Prepare Before Release" />
          <SheetRow
            icon="📖"
            title="Practise lines"
            subtitle={job.used.lines ? 'Done this year' : 'Sharpen dialogue & timing'}
            locked={!!job.used.lines}
            onClick={() =>
              doPrep('lines', 14, 0, 'Line Practice', [
                'I ran my scenes until the neighbours memorized them too.',
                'I drilled the toughest monologue with a patient friend.',
              ])
            }
          />
          <SheetRow
            icon="🧠"
            title="Develop character"
            subtitle={job.used.dev ? 'Done this year' : 'Deepen voice, posture, and backstory'}
            locked={!!job.used.dev}
            onClick={() =>
              doPrep('dev', 16, 0, 'Building the Character', [
                'I kept a journal written entirely as my character.',
                'I spent a week testing out their walk and cadence.',
              ])
            }
          />
          <SheetRow
            icon="🎟️"
            title="Table read"
            subtitle={job.used.read ? 'Done this year' : 'Build chemistry with cast & crew'}
            locked={!!job.used.read}
            onClick={() =>
              doPrep('read', 5, 14, 'Table Read', [
                'I landed laughs in all the right places and clicked with the cast.',
                'I swapped stories with the lead over lunch.',
              ])
            }
          />
          <SheetRow
            icon="📸"
            title="Press & Publicity"
            subtitle={job.used.pub ? 'Done this year' : 'Build buzz (+4 Fame)'}
            locked={!!job.used.pub}
            onClick={() => {
              if (job.used.pub) {
                toastInfo('Already done', 'I already did press rounds this year.');
                return;
              }
              mutate((d) => {
                if (!d.activeFilm) return;
                d.activeFilm.used.pub = true;
                d.fame = clamp(d.fame + 4);
                addLog(d, `I did a publicity tour for ${job.title}. (+4 Fame)`);
              });
              toastInfo('Interviews Done', 'I only spoiled one minor plot detail. (+4 Fame)', 'good');
            }}
          />
          <SheetSection title="Other" />
          <SheetRow
            icon="🎞️"
            title="Filmography"
            subtitle={`${s.filmCredits.length} credits`}
            onClick={() => push({ type: 'filmography' })}
          />
          <SheetRow
            icon="👋"
            title="Walk Off the Film"
            subtitle="Breaks contract and hurts fame"
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: `Quit ${job.title}?`,
                body: 'Walking away costs 10 Fame and cancels any franchise contract.',
                buttons: [
                  { label: 'Stay on set', variant: 'secondary' },
                  {
                    label: 'Quit film',
                    variant: 'danger',
                    onClick: () => {
                      mutate((d) => {
                        if (d.activeFilm?.franchiseId != null) {
                          delete d.contracts[d.activeFilm.franchiseId];
                          d.doneFranchises[d.activeFilm.franchiseId] = true;
                        }
                        d.activeFilm = null;
                        d.fame = clamp(d.fame - 10);
                        addLog(d, `I walked off ${job.title}. (-10 Fame)`, 'bad');
                      });
                      closeAll();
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

  if (route.type === 'filmography') {
    const totalBox = s.filmCredits.reduce((acc, c) => acc + (c.boxOffice ?? 0), 0);
    return {
      title: 'Filmography',
      body: (
        <div>
          <div className="grid grid-cols-3 gap-2 border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4 text-center">
            <div>
              <div className="font-display text-xl font-bold tabular-nums">{s.oscars}</div>
              <div className="text-[11px] text-[var(--bb-soft)]">Oscars</div>
            </div>
            <div>
              <div className="font-display text-xl font-bold tabular-nums">{s.goldenGlobes}</div>
              <div className="text-[11px] text-[var(--bb-soft)]">Globes</div>
            </div>
            <div>
              <div className="font-display text-xl font-bold tabular-nums">{formatMoney(totalBox)}</div>
              <div className="text-[11px] text-[var(--bb-soft)]">Box Office</div>
            </div>
          </div>
          {Object.keys(s.contracts).length > 0 && (
            <>
              <SheetSection title="Active Contracts" />
              {Object.values(s.contracts).map((c) => {
                const fr = FRANCHISES[c.franchiseId];
                const left = fr.length - c.nextIndex;
                return (
                  <SheetRow
                    key={c.franchiseId}
                    icon="⭐"
                    title={fr.name}
                    subtitle={`${left} film${left === 1 ? '' : 's'} remaining · tap to exit`}
                    danger
                    onClick={() =>
                      notify({
                        id: uid('pop'),
                        title: `Quit ${fr.name}?`,
                        body: 'Breaking a franchise contract costs 12 Fame.',
                        buttons: [
                          { label: 'Keep contract', variant: 'secondary' },
                          {
                            label: 'Quit franchise',
                            variant: 'danger',
                            onClick: () =>
                              mutate((d) => {
                                delete d.contracts[fr.id];
                                d.doneFranchises[fr.id] = true;
                                d.fame = clamp(d.fame - 12);
                                addLog(d, `I walked away from the ${fr.name} franchise. (-12 Fame)`, 'bad');
                              }),
                          },
                        ],
                      })
                    }
                  />
                );
              })}
            </>
          )}
          <SheetSection title="Credits" />
          {s.filmCredits.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--bb-soft)]">
              No screen credits yet. Open Movie or TV Roles to audition.
            </div>
          ) : (
            <div className="divide-y divide-[var(--bb-line)] bg-[var(--bb-surface)]">
              {s.filmCredits.map((c) => (
                <div key={c.id} className="px-4 py-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--bb-ink)]">{c.title}</div>
                      <div className="text-xs text-[var(--bb-soft)]">
                        {c.kind} · {c.role} · Age {c.age} · {c.director}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-xs font-semibold tabular-nums">
                      <div className={c.critics >= 80 ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--bb-ink)]'}>
                        {c.critics}% Critics
                      </div>
                      <div className="text-[var(--bb-soft)]">{formatMoney(c.fee)}</div>
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--bb-soft)]">
                    <span>{c.verdict}</span>
                    {c.boxOffice != null && <span>· {formatMoney(c.boxOffice)} gross</span>}
                    {c.viewersM != null && <span>· {c.viewersM}m viewers</span>}
                    {c.awards.length > 0 && (
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        · 🏆 {c.awards.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'train') {
    const minor = s.age < 18;
    return {
      title: 'Acting Training',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <StatBar label="Talent" value={s.talent} />
          </div>
          <SheetRow
            icon="🎭"
            title="Acting Lessons"
            subtitle={minor ? 'Parents pay · +3–7 Talent' : '$10,000 · +3–7 Talent'}
            onClick={() => {
              if (!minor && s.cash < 10_000) {
                toastInfo('Not enough cash', 'Acting lessons cost $10,000.', 'bad');
                return;
              }
              guardOnce('actingLessons', (d) => {
                if (!minor) d.cash -= 10_000;
                const gain = rand(3, 7);
                d.talent = clamp(d.talent + gain);
                addLog(d, `I took acting lessons. (+${gain} Talent)`);
                toastInfo('Acting Lessons', `My craft improved noticeably. (+${gain} Talent)`, 'good');
              });
            }}
          />
          {minor ? (
            <SheetRow
              icon="🎪"
              title="Youth Drama Club"
              subtitle="Free after school · +2–5 Talent, +4 Happiness"
              onClick={() => {
                guardOnce('youthDrama', (d) => {
                  const gain = rand(2, 5);
                  d.talent = clamp(d.talent + gain);
                  d.happiness = clamp(d.happiness + 4);
                  addLog(d, `I threw myself into drama club. (+${gain} Talent)`);
                  toastInfo('Drama Club', `Great rehearsal! (+${gain} Talent, +4 Happiness)`, 'good');
                });
              }}
            />
          ) : (
            <SheetRow
              icon="🏛️"
              title="Drama School Intensive"
              subtitle="$50,000 · +8–14 Talent"
              onClick={() => {
                if (s.cash < 50_000) {
                  toastInfo('Not enough cash', 'Drama school costs $50,000.', 'bad');
                  return;
                }
                guardOnce('dramaSchool', (d) => {
                  d.cash -= 50_000;
                  const gain = rand(8, 14);
                  d.talent = clamp(d.talent + gain);
                  addLog(d, `I completed a tough, brilliant year of drama school. (+${gain} Talent)`, 'milestone');
                  toastInfo('Drama School', `Big breakthrough year! (+${gain} Talent)`, 'good');
                });
              }}
            />
          )}
        </div>
      ),
    };
  }

  if (route.type === 'school') {
    const edu = s.education;
    if (!edu) {
      return {
        title: 'Education',
        body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Not currently enrolled.</div>,
      };
    }
    const isHigher = edu.stage === 'university' || edu.stage === 'grad';
    const classmates = s.people.filter((p) => p.role === 'Classmate');
    const faculty = s.people.filter((p) => p.role === 'Faculty');

    return {
      title: isHigher ? edu.major ?? 'University' : edu.isPrivate ? 'Private School' : 'Public School',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <StatBar label="Grades" value={s.grades} />
            <div className="mt-2 text-xs text-[var(--bb-soft)]">
              {edu.yearsLeft} year{edu.yearsLeft === 1 ? '' : 's'} remaining
              {edu.clubs.length > 0 && ` · Clubs: ${edu.clubs.join(', ')}`}
            </div>
          </div>
          <SheetSection title="Academics" />
          <SheetRow
            icon="📚"
            title="Study Harder"
            subtitle="Boost smarts and grades"
            onClick={() =>
              guardOnce('study', (d) => {
                const sm = rand(3, 6);
                const gr = rand(6, 11);
                d.smarts = clamp(d.smarts + sm);
                d.grades = clamp(d.grades + gr);
                addLog(d, `I studied hard. (+${sm} Smarts, Grades now ${d.grades}%)`);
                toastInfo('Study', `Grades rose to ${d.grades}% (+${sm} Smarts).`, 'good');
              })
            }
          />
          <SheetRow
            icon="🏃"
            title="Skip Class"
            subtitle="Fun today, risky for grades"
            onClick={() =>
              guardOnce('skip', (d) => {
                d.happiness = clamp(d.happiness + 8);
                d.grades = clamp(d.grades - 12);
                const caught = Math.random() < 0.35;
                if (caught) {
                  d.people.filter((p) => p.role === 'Mother' || p.role === 'Father').forEach((p) => {
                    p.rel = clamp(p.rel - 10);
                  });
                }
                addLog(d, caught ? 'I skipped class and got caught. My parents were furious.' : 'I skipped class and got away with it.', caught ? 'bad' : 'normal');
                toastInfo(caught ? 'Caught!' : 'Skipped', caught ? 'My parents found out.' : 'Nobody noticed.', caught ? 'bad' : 'default');
              })
            }
          />
          {!isHigher && !edu.isPrivate && (
            <SheetRow
              icon="📒"
              title="Ask for Private School"
              subtitle="Stronger academics if parents agree"
              onClick={() =>
                guardOnce('privateReq', (d) => {
                  if (Math.random() < 0.35 && d.education) {
                    d.education.isPrivate = true;
                    d.smarts = clamp(d.smarts + 5);
                    addLog(d, 'My parents moved me to a private school. (+5 Smarts)', 'milestone');
                    toastInfo('Accepted!', 'I transferred to a private school.', 'good');
                  } else {
                    addLog(d, 'My parents said private school costs too much.');
                    toastInfo('Not This Year', 'They said it is too expensive.');
                  }
                })
              }
            />
          )}
          <SheetRow
            icon="🏅"
            title="Join a Club"
            subtitle="Meet peers and boost stats"
            onClick={() =>
              notify({
                id: uid('pop'),
                title: 'Choose a Club',
                body: 'Pick an extracurricular activity.',
                select: {
                  label: 'Club',
                  options: SCHOOL_CLUBS.map((c) => ({ label: c, value: c })),
                  defaultValue: SCHOOL_CLUBS[0],
                  actionLabel: 'Join',
                  onConfirm: (club) => {
                    mutate((d) => {
                      if (!d.education) return;
                      if (!d.education.clubs.includes(club)) {
                        d.education.clubs.push(club);
                        if (club === 'Drama Club') d.talent = clamp(d.talent + 5);
                        else if (club === 'Track & Field') d.health = clamp(d.health + 5);
                        else d.smarts = clamp(d.smarts + 4);
                        d.happiness = clamp(d.happiness + 6);
                        addLog(d, `I joined ${club}!`);
                      }
                    });
                    toastInfo('Joined!', `I am now part of ${club}.`, 'good');
                  },
                },
              })
            }
          />
          {!isHigher && (
            <SheetRow
              icon="🩹"
              title="School Nurse"
              subtitle="Treat minor illnesses for free"
              onClick={() =>
                guardOnce('nurse', (d) => {
                  const had = d.illnesses.length > 0;
                  d.illnesses = [];
                  d.health = clamp(d.health + 5);
                  addLog(d, had ? 'The school nurse patched me up.' : 'The nurse gave me a bandage and a sticker.');
                  toastInfo('School Nurse', had ? 'Feeling much better already.' : 'Clean bill of health!', 'good');
                })
              }
            />
          )}
          <SheetSection title="People at School" />
          <SheetRow
            icon="🧑‍🤝‍🧑"
            title="Classmates"
            subtitle={`${classmates.length} peers`}
            onClick={() => {
              if (classmates.length === 0) mutate((d) => ensurePeers(d, 'Classmate', 4));
              push({ type: 'relationships' });
            }}
          />
          {!isHigher && (
            <SheetRow
              icon="🧑‍🏫"
              title="Faculty"
              subtitle={`${faculty.length} teachers`}
              onClick={() => {
                if (faculty.length === 0) mutate((d) => ensurePeers(d, 'Faculty', 4));
                push({ type: 'relationships' });
              }}
            />
          )}
          <SheetSection title="Leave" />
          <SheetRow
            icon="👋"
            title="Drop Out"
            subtitle={s.age < 16 && !isHigher ? 'From age 16' : 'Leave school now'}
            danger
            locked={s.age < 16 && !isHigher}
            onClick={() => {
              if (s.age < 16 && !isHigher) {
                toastInfo('Too young', 'I cannot drop out before age 16.');
                return;
              }
              notify({
                id: uid('pop'),
                title: 'Drop out?',
                body: 'Leaving early may limit future career options.',
                buttons: [
                  { label: 'Stay enrolled', variant: 'secondary' },
                  {
                    label: 'Drop out',
                    variant: 'danger',
                    onClick: () => {
                      mutate((d) => {
                        d.education = null;
                        if (!isHigher) d.droppedOut = true;
                        d.people = d.people.filter((p) => p.role !== 'Classmate' && p.role !== 'Faculty');
                        addLog(d, 'I dropped out of school.', 'bad');
                      });
                      closeAll();
                    },
                  },
                ],
              });
            }}
          />
        </div>
      ),
    };
  }

  if (route.type === 'uni') {
    const isGrad = s.degrees.length > 0;
    const enroll = (name: string, stage: 'university' | 'grad', years: number, cost: number) => {
      const parent = s.people.find(
        (p) => (p.role === 'Mother' || p.role === 'Father') && p.stats.Generosity >= 50 && p.money >= cost * 0.7,
      );
      notify({
        id: uid('pop'),
        kicker: stage === 'grad' ? 'Graduate Program' : 'University',
        title: `Pay Tuition · ${formatMoney(cost)}`,
        body: `How should I fund ${years} years of ${name}?`,
        buttons: [
          ...(s.smarts >= 78 && s.grades >= 82
            ? [
                {
                  label: 'Scholarship (Free)',
                  variant: 'primary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I won a scholarship and enrolled in ${name}!`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(parent
            ? [
                {
                  label: `Parents pay (${parent.name})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      const p = d.people.find((x) => x.id === parent.id);
                      if (p) p.money = Math.max(0, p.money - cost);
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `My parents paid my tuition for ${name}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          ...(s.cash >= cost
            ? [
                {
                  label: `Pay cash (${formatMoney(cost)})`,
                  variant: 'secondary' as const,
                  onClick: () => {
                    mutate((d) => {
                      d.cash -= cost;
                      d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                      d.work = null;
                      ensurePeers(d, 'Classmate', 4);
                      addLog(d, `I paid cash and enrolled in ${name}.`, 'milestone');
                    });
                    closeAll();
                  },
                },
              ]
            : []),
          {
            label: 'Student Loan (repaid from salary)',
            variant: 'secondary',
            onClick: () => {
              mutate((d) => {
                d.studentLoan += cost;
                d.education = { stage, major: name, yearsLeft: years, clubs: [] };
                d.work = null;
                ensurePeers(d, 'Classmate', 4);
                addLog(d, `I took out a ${formatMoney(cost)} student loan to study ${name}.`, 'milestone');
              });
              closeAll();
            },
          },
          { label: 'Cancel', variant: 'danger' },
        ],
      });
    };

    return {
      title: isGrad ? 'Graduate School' : 'University',
      body: (
        <div>
          {!isGrad ? (
            <>
              <SheetSection title="Choose a Major (4 years · $40,000)" />
              {UNI_MAJORS.map((m) => (
                <SheetRow
                  key={m}
                  icon="🎓"
                  title={m}
                  subtitle="4-year degree"
                  rightText="$40,000"
                  onClick={() => enroll(m, 'university', 4, 40_000)}
                />
              ))}
            </>
          ) : (
            <>
              <SheetSection title="Completed Degrees" />
              <div className="bg-[var(--bb-surface)] px-4 py-3 text-sm text-[var(--bb-soft)]">
                {s.degrees.join(' · ')}
              </div>
              <SheetSection title="Graduate Programs" />
              {GRAD_PROGRAMS.map((g) => {
                const locked = !!(g.requires && !s.degrees.includes(g.requires));
                return (
                  <SheetRow
                    key={g.name}
                    icon="🏛️"
                    title={g.name}
                    subtitle={
                      locked
                        ? `Requires ${g.requires} degree`
                        : `${g.years} years · earns ${g.degree}`
                    }
                    rightText={formatMoney(g.cost)}
                    locked={locked}
                    onClick={() =>
                      locked
                        ? toastInfo('Locked', `I need a ${g.requires} degree first.`)
                        : enroll(g.degree, 'grad', g.years, g.cost)
                    }
                  />
                );
              })}
            </>
          )}
        </div>
      ),
    };
  }

  if (route.type === 'board') {
    const listings = s.jobListings;

    return {
      title: 'Job Listings',
      body: (
        <div>
          {listings.map((item, idx) => (
            <SheetRow
              key={`${item.title}-${item.company}-${idx}`}
              icon="💼"
              title={item.title}
              subtitle={`${item.company} · ${item.reqDegree ? `Degree, Smarts ${item.reqSmarts}+` : item.reqSmarts ? `Smarts ${item.reqSmarts}+` : 'No degree required'}`}
              rightText={`${formatMoney(item.salary)}/yr`}
              onClick={() => {
                if (item.reqDegree && s.degrees.length === 0) {
                  toastInfo('Not Qualified', 'This role requires a university degree.', 'bad');
                  return;
                }
                if (s.smarts < item.reqSmarts) {
                  toastInfo('Not Qualified', `I need at least ${item.reqSmarts}% Smarts for this role.`, 'bad');
                  return;
                }
                const q = pick(INTERVIEW_QUESTIONS);
                const opts = [
                  { text: q.good, good: true },
                  ...q.bad.map((t) => ({ text: t, good: false })),
                ].sort(() => Math.random() - 0.5);

                notify({
                  id: uid('pop'),
                  kicker: `Interview · ${item.company}`,
                  title: item.title,
                  body: q.q,
                  buttons: opts.map((o) => ({
                    label: o.text,
                    variant: 'primary' as const,
                    onClick: () => {
                      if (!o.good) {
                        mutate((d) => addLog(d, `I bombed the interview for ${item.title} at ${item.company}.`, 'bad'));
                        toastInfo('No Offer', `${item.company} passed on my application.`, 'bad');
                        return;
                      }
                      mutate((d) => {
                        d.work = {
                          title: item.title,
                          company: item.company,
                          salary: item.salary,
                          performance: 55,
                          level: 1,
                          yearsWorked: 0,
                        };
                        d.retired = false;
                        if (!d.peakJob || item.salary > d.peakJob.salary) {
                          d.peakJob = { title: item.title, salary: item.salary };
                        }
                        d.people = d.people.filter((p) => p.role !== 'Coworker');
                        ensurePeers(d, 'Coworker', 3);
                        addLog(d, `I was hired as a ${item.title} at ${item.company} (${formatMoney(item.salary)}/yr)!`, 'milestone');
                      }, undefined, true);
                      toastInfo('Hired!', `Welcome aboard as ${item.title} at ${item.company}.`, 'good');
                      closeAll();
                    },
                  })),
                });
              }}
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'myJob') {
    const w = s.work;
    if (!w) return { title: 'My Job', body: <div className="p-6 text-center text-sm text-[var(--bb-soft)]">Unemployed.</div> };
    return {
      title: 'My Job',
      body: (
        <div>
          <div className="border-b border-[var(--bb-line)] bg-[var(--bb-surface)] p-4">
            <h3 className="font-display text-lg font-bold">{w.title}</h3>
            <p className="mb-3 text-xs text-[var(--bb-soft)]">
              {w.company} · {formatMoney(w.salary)}/yr · {w.yearsWorked} yr{w.yearsWorked === 1 ? '' : 's'}
            </p>
            <StatBar label="Performance" value={w.performance} />
          </div>
          <SheetRow
            icon="💪"
            title="Work Harder"
            subtitle="Boost performance (+10–18%, -3 Happiness)"
            onClick={() =>
              guardOnce('workHard', (d) => {
                if (!d.work) return;
                d.work.performance = clamp(d.work.performance + rand(10, 18));
                d.happiness = clamp(d.happiness - 3);
                addLog(d, `I worked extra hard at ${d.work.company}. (Performance ${d.work.performance}%)`);
                toastInfo('Hard Work', `Performance is now ${d.work.performance}%.`, 'good');
              })
            }
          />
          <SheetRow
            icon="💰"
            title="Ask for a Raise"
            subtitle="Better odds with high performance"
            onClick={() =>
              guardOnce('raise', (d) => {
                if (!d.work) return;
                if (Math.random() * 125 < d.work.performance) {
                  d.work.salary = Math.round(d.work.salary * 1.1);
                  if (!d.peakJob || d.work.salary > d.peakJob.salary) {
                    d.peakJob = { title: d.work.title, salary: d.work.salary };
                  }
                  addLog(d, `I got a 10% raise to ${formatMoney(d.work.salary)}/yr!`, 'milestone');
                  toastInfo('Raise Approved!', `New salary: ${formatMoney(d.work.salary)}/yr.`, 'good');
                } else {
                  addLog(d, 'My boss turned down my raise request.');
                  toastInfo('No Raise', 'My boss said maybe next year.', 'bad');
                }
              })
            }
          />
          <SheetRow
            icon="🧑‍🤝‍🧑"
            title="Co-workers"
            subtitle="Interact with my team"
            onClick={() => {
              if (!s.people.some((p) => p.role === 'Coworker')) mutate((d) => ensurePeers(d, 'Coworker', 3));
              push({ type: 'relationships' });
            }}
          />
          {s.age >= 60 && (
            <SheetRow
              icon="🌴"
              title="Retire with Pension"
              subtitle={`Est. ${formatMoney(Math.round(w.salary * 0.45))}/yr pension`}
              onClick={() => {
                mutate((d) => {
                  if (!d.work) return;
                  d.pension = Math.round(d.work.salary * 0.45);
                  addLog(d, `I retired from ${d.work.title} with a ${formatMoney(d.pension)}/yr pension.`, 'milestone');
                  d.work = null;
                  d.retired = true;
                  d.people = d.people.filter((p) => p.role !== 'Coworker');
                });
                closeAll();
              }}
            />
          )}
          <SheetRow
            icon="🚪"
            title="Resign"
            subtitle="Leave this job"
            danger
            onClick={() =>
              notify({
                id: uid('pop'),
                title: 'Resign?',
                body: `Quit my position as ${w.title}?`,
                buttons: [
                  { label: 'Stay', variant: 'secondary' },
                  {
                    label: 'Resign',
                    variant: 'danger',
                    onClick: () => {
                      mutate((d) => {
                        addLog(d, `I resigned as ${d.work?.title}.`);
                        d.work = null;
                        d.people = d.people.filter((p) => p.role !== 'Coworker');
                      });
                      closeAll();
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

  if (route.type === 'gigs') {
    return {
      title: 'Freelance Gigs',
      body: (
        <div>
          {FREELANCE_GIGS.map((g) => (
            <SheetRow
              key={g.label}
              icon={g.icon}
              title={g.label}
              rightText={`${formatMoney(g.min)}–${formatMoney(g.max)}`}
              onClick={() =>
                guardOnce(`gig_${g.label}`, (d) => {
                  const earned = rand(g.min, g.max);
                  d.cash += earned;
                  addLog(d, `I did a freelance gig (${g.label.toLowerCase()}) and earned ${formatMoney(earned)}.`);
                  toastInfo(g.label, `I earned ${formatMoney(earned)}.`, 'good');
                })
              }
            />
          ))}
        </div>
      ),
    };
  }

  if (route.type === 'parts') {
    return {
      title: 'Part-Time Jobs',
      body: (
        <div>
          {PART_TIME_JOBS.map((pt) => (
            <SheetRow
              key={pt.title}
              icon={pt.icon}
              title={pt.title}
              rightText={`${formatMoney(pt.salary)}/yr`}
              onClick={() => {
                mutate((d) => {
                  d.partTime = pt;
                  addLog(d, `I started a part-time job as a ${pt.title}.`, 'milestone');
                });
                toastInfo('Hired!', `I am now working part-time as a ${pt.title}.`, 'good');
                closeAll();
              }}
            />
          ))}
        </div>
      ),
    };
  }

  return null;
}
