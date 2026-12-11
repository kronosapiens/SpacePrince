# House matrix

A reference for writing Space Prince's narrative encounters across all twelve houses.
Topical sources consulted on 2026-09-07; house geometry added on 2026-10-07.
Use alongside the [planet and sign matrix](PLANET_MATRIX.md), the [scene guide](SCENES.md), and the [house rules](../mechanics/ENCOUNTERS.md).
The [house and planet matrix](HOUSE_PLANET_MATRIX.md) develops all 84 placements into wants and possible expressions.

## Using this reference

**Source notes** summarize the linked readings; **editorial direction, stakes, and game fit** are original writing material.
The current scenes live in the [house modules](../../client/src/data/narrative).
Choose a house's human situation first, then use the planetary reference to shape the voice of a joy line.
The house should remain recognizable when its heading is removed.
The [houses reference](../mechanics/HOUSES.md) groups what each house fixes, what the chart supplies, and what the run supplies.

Houses, signs, and planets have distinct jobs in this reference: situation, manner, and agency.
This is our authoring convention, informed by the distinction discussed in [The Astrology Podcast, episode 231, opening discussion of houses and signs](https://theastrologypodcast.com/transcripts/ep-231-transcript-significations-of-the-twelve-houses-part-1-houses-1-6/).
Do not construct a house by simply transferring the corresponding sign's personality traits.

## Sources used

- **Wikipedia contributors:** [House (astrology)](https://en.wikipedia.org/wiki/House_(astrology)), especially the twelve individual house sections.
  A core reference for the breadth of each house's contemporary meanings, with a direct section link in every entry below.
  At consultation, the article carried an AI-generated-text notice; the themes used here are checked against the other readings, and its book attributions are not treated as verified quotations.
- **Deborah Houlding, Skyscript:** twelve individually linked house essays, under “Main Rulerships” and “Associated Planets.”
  These accessible extracts from the first edition of *The Houses: Temples of the Sky* supply traditional topics, concrete associations, and planetary joys.
  Her [Angular, Succedent and Cadent](https://www.skyscript.co.uk/horary1d.html) explains the separate question of potency.
- **Firmicus Maternus:** [*Mathesis* II.15–19](https://penelope.uchicago.edu/Thayer/L/Roman/Texts/Firmicus_Maternus/Mathesis/2%2A.html).
  Direct historical basis for the house groups and their relationship to the Ascendant; see the qualifications in [ASTROLOGY.md](../research/ASTROLOGY.md#favorable-and-unfavorable-houses).
- **Cafe Astrology:** [The Houses of the Horoscope](https://cafeastrology.com/houses.html), under the corresponding ordinal house headings.
  Used for contemporary psychological interpretations and differences in emphasis.
  Attribution is to the publisher.
- **Chris Brennan, Kelly Surtees, and Austin Coppock, The Astrology Podcast:** [episode 231 transcript, houses 1–6](https://theastrologypodcast.com/transcripts/ep-231-transcript-significations-of-the-twelve-houses-part-1-houses-1-6/) and [episode 233 transcript, houses 7–12](https://theastrologypodcast.com/transcripts/ep-233-transcript-significations-of-the-twelve-houses-part-2-houses-7-12/).
  Used for the opening house/sign distinction and the Fifth and Twelfth discussions, including differences among the speakers.

The relevant passages above were accessible and read.
Other books and historical authors cited by these pages were not independently consulted.
Wikipedia's citations sometimes overlap with our other sources; agreement here does not establish independent consensus.
These are astrological interpretations used as literary material, not claims about what causes a person's circumstances.

## House structure

This reference is indexed by **House number**.
Topics, diurnal position, angularity, relationship to the Ascendant, favorability, joy assignment, and fixed game ruler are all attributes of that House.
Selecting VI therefore selects its cadency, aversion, Mars joy, and Mercury game ruler together; those attributes do not vary independently across charts.
The chart determines which Sign and Planets are associated with VI, and run state determines their current condition.

**Historical basis:** angularity distinguishes angular, succedent, and cadent houses by their position relative to the four angles.
It concerns potency, separately from favorability.
Firmicus distinguishes the angles, the other favorable places III/V/IX/XI, and the averse places II/VI/VIII/XII; his treatment also allows qualifications and exceptions.
The table below records the fixed whole-sign relationships, not aspects from planets elsewhere in an individual chart.

**Game interpretation:** distinguish the uses of these House attributes when composing its situation:

- **Angularity:** where authority lies, what the Prince can directly affect, and what conditions the Prince's agency.
  It supplies narrative emphasis, with no automatic economic multiplier.
- **Favorability:** the house's place among the angles, the favorable places, and the averse places, which decides its exchange ([house rules](../mechanics/ENCOUNTERS.md#1-places-and-exchanges)).
  It does not assign an emotional mood.

The applications below are revisable writing directions, not further historical claims.
Every scene in a house is a version of one situation, set by its exchange ([scene guide](SCENES.md#the-house-fixes-the-situation)); the entries below inform how it is written.
Dignity comes from the Planet–Sign pairing; joy availability combines the House's joy assignment with that Planet's current condition, as the [house rules](../mechanics/ENCOUNTERS.md#4-the-joy-option) describe.
Additional aspects from planets elsewhere and precise distance from an angle are deferred.

## Game correspondences

Names, joy assignments, and fixed game rulers below match [the house data](../../client/src/data/houses.ts).
The joy assignments are also documented in the linked Skyscript entries.
The fixed game ruler column follows the game's natural-zodiac convention; it is separate from the chart's occupants, the joyful planet, and the natal sign ruler.
The geometry columns record traditional classifications; names, fixed rulers, and questions serve the game.
The First contains the Ascendant and is the origin of these relationships, rather than an aspect to itself.

| House | Game name | Angularity | Relation to Ascendant | Joy | Fixed game ruler | Authoring question |
| --- | --- | --- | --- | --- | --- | --- |
| [I](#i--self) | Self | Angular | Origin | Mercury | Mars | How do I arrive as myself? |
| [II](#ii--livelihood) | Livelihood | Succedent | Aversion | — | Venus | What do I need to keep going? |
| [III](#iii--communication) | Communication | Cadent | Sextile | Moon | Mercury | What passes between people who know each other? |
| [IV](#iv--home) | Home | Angular | Square | — | Moon | Where can I set down what I carry? |
| [V](#v--creativity) | Creativity | Succedent | Trine | Venus | Sun | What would I make or enjoy for its own sake? |
| [VI](#vi--labor) | Labor | Cadent | Aversion | Mars | Mercury | Whose body pays for the necessary work? |
| [VII](#vii--relationships) | Relationships | Angular | Opposition | — | Venus | What terms can two people live with? |
| [VIII](#viii--transformation) | Transformation | Succedent | Aversion | — | Mars | What becomes mine when someone else is gone? |
| [IX](#ix--pilgrimage) | Pilgrimage | Cadent | Trine | Sun | Jupiter | What changes when the familiar world is no longer the measure? |
| [X](#x--achievement) | Achievement | Angular | Square | — | Saturn | What am I willing to answer for in public? |
| [XI](#xi--friendship) | Friendship | Succedent | Sextile | Jupiter | Saturn | What becomes possible because others want it too? |
| [XII](#xii--the-hidden) | The Hidden | Cadent | Aversion | Saturn | Jupiter | What remains of a life that others cannot see? |

A joy planet's option applying its house's exchange to every planet is the game's adaptation, not a claim that all traditions interpret joy this way.
Its conditions are in the [house rules](../mechanics/ENCOUNTERS.md#4-the-joy-option).

## I — Self

**Source notes**

- [Wikipedia, First House](https://en.wikipedia.org/wiki/House_(astrology)#First_House_(House_of_Self)): identity, appearance, outward presence.
- [Houlding, First House](https://www.skyscript.co.uk/1.html): bodily life and vitality, personal expression, and the person initiating an encounter; Mercury's joy.
- [Cafe Astrology, First House](https://cafeastrology.com/houses.html): self-image and the first response to experience.

**Editorial direction:** make the Prince present as a particular person, with a body and a manner of self-introduction.
Let the Prince's own gesture establish the terms on which the Prince is met.
**Stakes:** being recognized; choosing how to appear; admitting that a once-familiar image no longer fits.

**Game fit:** An angle: a planet comes back, or is restored in full, by giving up max Health; with Mercury present, every planet that needs it can.
Keep the attention on embodied identity; the Tenth concerns what an audience makes of it.

## II — Livelihood

**Source notes**

- [Wikipedia, Second House](https://en.wikipedia.org/wiki/House_(astrology)#Second_House_(House_of_Value)): possessions, resources, self-worth.
- [Houlding, Second House](https://www.skyscript.co.uk/2.html): income, goods, material support, and losses; movable possessions are distinguished from Fourth-house land and buildings.
- [Cafe Astrology, Second House](https://cafeastrology.com/houses.html): security and value expressed through resources.

**Editorial direction:** put a usable resource within reach and make the effort of securing it tangible.
A seller's terms can constrain acquisition while leaving a meaningful choice about what to keep available.
**Stakes:** enough for today; reserves for scarcity; accepting a smaller return that leaves strength intact.

**Game fit:** An averse place: a planet takes tension and gains Healing, or Light is expended to be spared.
The central question is sufficiency, not whether wanting money reveals a moral flaw.

## III — Communication

**Source notes**

- [Wikipedia, Third House](https://en.wikipedia.org/wiki/House_(astrology)#Third_House_(House_of_Sharing)): siblings, communication, nearby life.
- [Houlding, Third House](https://www.skyscript.co.uk/3.html): relatives and neighbors, repeated short journeys, letters, messengers, and reports; the Moon's joy.
- [Cafe Astrology, Third House](https://cafeastrology.com/houses.html): everyday learning and exchanges with nearby people.

**Editorial direction:** give a familiar connection a small interruption that can be resolved here.
Help can arrive through an exchange whose completion depends on another person.
**Stakes:** being understood by someone close; preserving an ordinary exchange; discovering how much was carried by a daily habit.

**Game fit:** A favorable place: Light is expended to restore a planet, or the Prince leaves; with the Moon present, every lit planet can be restored.
Keep journeys close and relationships specific; the Ninth asks what distance changes.

## IV — Home

**Source notes**

- [Wikipedia, Fourth House](https://en.wikipedia.org/wiki/House_(astrology)#Fourth_House_(House_of_Home_and_Family)): family, roots, home, emotional security.
- [Houlding, Fourth House](https://www.skyscript.co.uk/4.html): ancestry, land, buildings, and the beginning or ending of a matter, with a traditional paternal association.
- [Cafe Astrology, Fourth House](https://cafeastrology.com/houses.html): private security, nurturing, and familial conditioning.

**Difference to preserve:** Cafe Astrology associates the Fourth with the maternal parent, unlike Houlding's paternal emphasis.
Write the actual household relationship without treating either assignment as universal.

**Editorial direction:** make shelter carry a history, including histories the Prince did not choose.
Establish who can set the household terms; the authority can be intimate and private.
**Stakes:** belonging without explanation; accepting inherited care; deciding what remains when a household ends.

**Game fit:** An angle: a planet comes back, or is restored in full, by giving up Healing.
Coming back here is the game's fantasy of being welcomed home, not a sourced promise about this house.

## V — Creativity

**Source notes**

- [Wikipedia, Fifth House](https://en.wikipedia.org/wiki/House_(astrology)#Fifth_House_(House_of_Pleasure)): children, romance, creativity, recreation.
- [Houlding, Fifth House](https://www.skyscript.co.uk/5.html): pleasure, courtship, gifts, children, celebrations, performance, and games; Venus's joy.
- [Cafe Astrology, Fifth House](https://cafeastrology.com/houses.html): individual expression and the enjoyment of creating.

**Difference to preserve:** in [episode 231's Fifth-house discussion](https://theastrologypodcast.com/transcripts/ep-231-transcript-significations-of-the-twelve-houses-part-1-houses-1-6/), Brennan distinguishes older associations with children from later emphases on pleasure and creativity.
Coppock's discussion extends creative activity beyond making art.
Our scenes should leave room for play, affection, and participation alongside craft.

**Editorial direction:** let making or enjoying something matter before it becomes useful or impressive.
Give the Prince room to sustain an occasion, join in, or enjoy what others have made.
**Stakes:** showing an imperfect creation; making someone delighted; joining in without needing to excel.

**Game fit:** A favorable place: Light is expended to restore a planet, or the Prince leaves; with Venus present, every lit planet can be restored.
Keep public rank for the Tenth and shared civic aims for the Eleventh.

## VI — Labor

**Source notes**

- [Wikipedia, Sixth House](https://en.wikipedia.org/wiki/House_(astrology)#Sixth_House_(House_of_Health_and_Service)): health, routine, work, service.
- [Houlding, Sixth House](https://www.skyscript.co.uk/6.html): illness, those providing care, subordinate labor, and small animals; Mars's joy.
- [Cafe Astrology, Sixth House](https://cafeastrology.com/houses.html): habits and service as daily practice.

**Difference to preserve:** Houlding emphasizes hardship and dependency; Cafe Astrology also allows satisfaction in useful daily work.
Service need not be humiliating, and illness need not become a lesson about character.

**Editorial direction:** show the conditions of necessary work and who has the power to change them.
A limited say over the task can still leave meaningful choices about method, effort, or care.
**Stakes:** finishing without exhaustion; receiving care while work remains; refusing an unreasonable demand.

**Game fit:** An averse place: a planet takes tension and gains Damage, or Light is expended to be spared; with Mars present, every lit planet can take on the work.

## VII — Relationships

**Source notes**

- [Wikipedia, Seventh House](https://en.wikipedia.org/wiki/House_(astrology)#Seventh_House_(House_of_Balance)): partnership, agreements, known opponents.
- [Houlding, Seventh House](https://www.skyscript.co.uk/7.html): spouses, business partners, contracts, negotiations, and openly opposed parties.
- [Cafe Astrology, Seventh House](https://cafeastrology.com/houses.html): compromise and interdependence in one-to-one relationships.

**Editorial direction:** place another person's stated needs across from the Prince's own.
Make each party capable of changing the immediate agreement.
**Stakes:** accepting help without surrendering agency; negotiating a fair share; remaining in relation through disagreement.

**Game fit:** An angle: a planet comes back, or is restored in full, by giving up Damage.
The other person's position should be intelligible even when it inconveniences the player.

## VIII — Transformation

**Source notes**

- [Wikipedia, Eighth House](https://en.wikipedia.org/wiki/House_(astrology)#Eighth_House_(House_of_Transformation)): shared resources, death, intimacy, transformation.
- [Houlding, Eighth House](https://www.skyscript.co.uk/8.html): death, fear, bereavement, inheritance, and other people's money, including financial obligations.
- [Cafe Astrology, Eighth House](https://cafeastrology.com/houses.html): shared power and resources; change through intimacy.

**Difference to preserve:** Houlding cautions against making death and loss automatically signify beneficial growth.
Our title “Transformation” should leave space for a loss that remains a loss.

**Editorial direction:** make the transfer or ending concrete before giving it a symbolic meaning.
An ending can leave the Prince a choice about what to accept or relinquish even when the Prince cannot reverse it.
**Stakes:** accepting what a death leaves behind; separating an inheritance from its burden; wanting a particular presence returned.

**Game fit:** An averse place: a planet takes tension and gains Fortune, or Light is expended to be spared.
Keep debts inside an immediate settlement; later obligations require mechanics the game does not have.

## IX — Pilgrimage

**Source notes**

- [Wikipedia, Ninth House](https://en.wikipedia.org/wiki/House_(astrology)#Ninth_House_(House_of_Purpose)): distant travel, philosophy, higher learning.
- [Houlding, Ninth House](https://www.skyscript.co.uk/9.html): pilgrimage, foreign places, religious practice, study, books, dreams, and divination; the Sun's joy.
- [Cafe Astrology, Ninth House](https://cafeastrology.com/houses.html): belief and meaning sought beyond familiar experience.

**Editorial direction:** let a distant place or practice resist the Prince's existing account of the world.
Guidance can be readily available while authority over the unfamiliar setting belongs to others.
**Stakes:** being willing to learn; testing a conviction; taking part before fully understanding.

**Game fit:** A favorable place: Light is expended to restore a planet, or the Prince leaves; with the Sun present, every lit planet can be restored.
Give a teacher a subject and an observance an action; avoid interchangeable pronouncements of wisdom.

## X — Achievement

**Source notes**

- [Wikipedia, Tenth House](https://en.wikipedia.org/wiki/House_(astrology)#Tenth_House_(House_of_Enterprise)): career, reputation, public standing.
- [Houlding, Tenth House](https://www.skyscript.co.uk/10.html): profession, recognition, command, public authority, and those who enforce decisions.
- [Cafe Astrology, Tenth House](https://cafeastrology.com/houses.html): responsibility, contribution, and one's position in society.

**Difference to preserve:** Houlding associates the Tenth with the mother; Cafe Astrology gives it a paternal emphasis.
Neither assignment is needed to write public responsibility.

**Editorial direction:** show what becomes visible when work acquires a name, a title, or an audience.
Establish whose decision has public force and how the Prince can exercise or answer it.
**Stakes:** receiving deserved recognition; accepting scrutiny; choosing the scale of an undertaking.

**Game fit:** An angle: a planet comes back, or is restored in full, by giving up Fortune.
Honor can be welcome and deserved without requiring a warning about vanity.

## XI — Friendship

**Source notes**

- [Wikipedia, Eleventh House](https://en.wikipedia.org/wiki/House_(astrology)#Eleventh_House_(House_of_Blessings)): friendship, community, collective hopes.
- [Houlding, Eleventh House](https://www.skyscript.co.uk/11.html): friends, supporters, benefactors, encouragement, and hopes; Jupiter's joy.
- [Cafe Astrology, Eleventh House](https://cafeastrology.com/houses.html): groups and the aims people hold in common.

**Editorial direction:** allow support to arrive because someone remembers, welcomes, or shares a purpose with the Prince.
Give that backing a concrete use in the present undertaking.
**Stakes:** accepting generosity; having a place in an undertaking; discovering that help need not be purchased.

**Game fit:** A favorable place: Light is expended to restore a planet, or the Prince leaves; with Jupiter present, every lit planet can be restored.
Do not conceal a future debt inside generosity when the game records none.

## XII — The Hidden

**Source notes**

- [Wikipedia, Twelfth House](https://en.wikipedia.org/wiki/House_(astrology)#Twelfth_House_(House_of_Sacrifice)): seclusion, private life, unconscious experience.
- [Houlding, Twelfth House](https://www.skyscript.co.uk/12.html): confinement, banishment, persecution, secret hostility, and places of isolation; Saturn's joy.
- [Cafe Astrology, Twelfth House](https://cafeastrology.com/houses.html): retreat, release, and what remains out of view.

**Difference to preserve:** [episode 233's Twelfth-house discussion](https://theastrologypodcast.com/transcripts/ep-233-transcript-significations-of-the-twelve-houses-part-2-houses-7-12/) distinguishes imposed isolation from chosen withdrawal.
Surtees includes attending to others' suffering; Coppock compares monastic and prison cells and discusses useful solitude.
Brennan includes hidden enemies, while Coppock prefers locating enemies in the Sixth and emphasizing self-undoing here.
These are attributed differences, not a combined universal definition.

**Editorial direction:** put a particular life behind the concealment, and establish who controls access to it.
The Prince can change a bounded part of the situation without acquiring power over the whole confinement.
**Stakes:** being remembered after exclusion; keeping company with an absence; limiting how much sorrow one takes on.

**Game fit:** An averse place: a planet takes tension and gains max Health, or Light is expended to be spared; with Saturn present, every lit planet can do the same.
Tie burdens to the specific action or obstacle, leaving room for wanted solitude and relief.

## Applying the matrix to a scene

The [scene guide](SCENES.md) gives the format and the situation every scene in a house shares.
A scene supplies only words; its options and amounts come from its house's row in the [house rules](../mechanics/ENCOUNTERS.md#2-the-twelve-houses).

1. Read the house's source notes and choose one specific human stake that fits its situation.
2. Establish it through a person, place, or object the player can picture.
3. For a joy line, use [HOUSE_PLANET_MATRIX.md](HOUSE_PLANET_MATRIX.md) for the joy planet's want in the house and [PLANET_MATRIX.md](PLANET_MATRIX.md) for its voice.
4. Read the setting without its house heading and check that its situation still carries the intended meaning.

Avoid promises of future rewards, tracked relationships, persistent possessions, or random wagers.
An encounter can end in delight, irritation, relief, or an unresolved feeling; it does not need to announce a lesson.
