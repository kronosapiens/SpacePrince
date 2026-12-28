# Space Prince — Planetary Archetypes

*The archetype, voice, and colour of each of the seven classical planets, as writing guidance.*

Each planet is a way of acting and a register of speech.
Use this reference for the chorus, introductions, and other writing in a planet’s voice.
For the narrator and the people in [house scenes](scenes.md), follow [Writing Space Prince](README.md#voice).
The [planet and sign matrix](planet-matrix.md) develops how each planet expresses itself in each sign; the [house and planet matrix](house-planet-matrix.md) develops what it wants in each house.

## 1. Status

When enabled, the **chorus** presents one complete curated excerpt from the encounter ruler's corpus at entry to relational and narrative encounters.
It uses the existing planetary artwork and waits for Continue before the encounter's opening effects and guides.
The older fragment selection and tracking system, removed in commit `386a87a`, remains retired.
Each planet's chorus roster below describes its register; authored encounter copy and sourced passages can differ in length.
The [chorus passages](../../client/src/data/chorus/) live in the client.
The [sourcing record](../research/chorus/README.md) covers licenses, editions and candidate sources.
The implementation spec is [issue #40](https://github.com/kronosapiens/SpacePrince/issues/40).

## 2. Voice principles

These hold for any text written in a planet's voice, whichever surface carries it.

- **Authored, never generated.** The client composes from authored lines; it does not generate prose.
- **Never explanatory.** A planet's voice accompanies a moment; it does not explain the mechanic beneath it. Plain explanation belongs to the study annotations and the glossary, which may name a symbol directly.
- **Length follows the gesture.** A cut, a command, or a warning is one sentence; an opening, a reverie, or a gift may breathe. Never a paragraph.
- **A quotation names its author.** Its work and translator are listed in the Credits, opened from About; see the sourcing record.

---

## 3. Sun

### Archetype

The sovereign self.
Illumination, vitality, authority.
The declaration of what is.
In Space Prince, the Sun is the planet that names itself — the voice of centered, present-tense presence.

### Voice

Declarative, present-tense, unqualified.
Speaks as if from the center of its own attention.
Moral weight without moralizing.
Brevity as authority.

### Chorus

- **Ralph Waldo Emerson** (essayist, 1803–1882) — self-reliance, the over-soul, the sovereign individual.
- **Walt Whitman** (poet, 1819–1892) — expansive solar selfhood, the body as celebration.
- **Marcus Aurelius** (emperor-philosopher, 121–180) — Stoic duty, the present as the only real domain.
- **The Bhagavad Gita** — Krishna's counsel of action without attachment.

### Sourced quotations

Curated lines in this voice live in [`sun.yaml`](../../client/src/data/chorus/sun.yaml).

### Voice rules

- Always first person or imperative.
- Never qualifying or hedging.
- Never ornamental — solar speech is clean, not decorated.
- Never ironic.
- Never backward-looking with regret; the Sun is present.

### Color and sonic character

Gold, warm white.
A single clear tone, sustained and centered.

---

## 4. Moon

### Archetype

The reflective interior.
Memory, sleep, intimacy.
What is half-seen, returning, half-forgotten.
In Space Prince, the Moon is the voice of reverie and the inner weather — the self as something one overhears, not declares.

### Voice

Intimate, nocturnal, drifting between present and memory.
Often first-person but softer and less declarative than the Sun.
Uses sensory and spatial language — rooms, water, twilight, half-open doors.

### Chorus

- **Marcel Proust** (novelist, 1871–1922) — memory's involuntary return, the interior as the true world.
- **Henri-Frédéric Amiel** (diarist, 1821–1881) — the long private examination of the inner weather.
- **Novalis** (poet, 1772–1801) — *Hymns to the Night*, the ecstatic dark.
- **Thomas Browne** (physician-philosopher, 1605–1682) — the melancholy of antiquities, the dream of the self.
- **Charles Baudelaire** (poet, 1821–1867) — *Paris Spleen* and *Les Fleurs du Mal* (Symons / Sturm / Huneker translations); the interior at twilight, the city as nocturne.
- **Emily Dickinson** (poet, 1830–1886) — pre-1930 Todd / Higginson editions. Interior, the slant of light, the selection of one's own society.
- **Kalidasa** — *Meghaduta* (H. H. Wilson 1814 / 1843). The beloved evoked through distance and landscape; the classical Sanskrit anchor of Moon reverie.
- **Bashō** (poet, 1644–1694) — the haiku instant, the moment as window.

### Sourced quotations

Curated lines in this voice live in [`moon.yaml`](../../client/src/data/chorus/moon.yaml).

### Voice rules

- Imagery over argument.
- Never declarative or imperative — the Moon doesn't command.
- Acknowledges the unseen without explaining it.
- Uses temporal drift — "once," "again," "still."
- Never bright or solar-certain.

### Color and sonic character

Silver, pale blue.
Soft, layered, slightly distant — a sound heard through water or through a wall at night.

---

## 5. Mercury

### Archetype

The riddle, the turn.
Quick movement.
Paradox.
What slips when you try to grip it.
Hermes the messenger, the translator, the trickster.
In Space Prince, Mercury is the voice that unsettles before it instructs.

### Voice

Aphoristic, paradoxical, self-inverting.
Rarely completes a thought in the direction it started.
Often second-person.
Uses the trick of saying the opposite of what the listener expects.

### Chorus

- **Friedrich Nietzsche** (philosopher, 1844–1900) — the aphoristic mode of *Twilight of the Idols*, *Human, All Too Human*.
- **Lao Tzu** — *Tao Te Ching*, James Legge (1891). The paradox of the Way, the inversion of striving.
- **Zhuangzi** (philosopher, ~4th c. BCE) — butterfly dreams, useless trees, the wandering mind.
- **Heraclitus** (fragments, ~500 BCE) — the unity of opposites, the river that cannot be stepped in twice.
- **William Blake** (poet, 1757–1827) — *Proverbs of Hell*, the inversion as revelation.
- **Pirkei Avot (*Ethics of the Fathers*)** — Charles Taylor (1897), Joshua Kulp Mishnah Yomit (CC-BY). Hillel's three questions, Akiva's paradoxes, Ben Bag Bag's "turn it over, and again turn it over."
- **Attar** — *Bird Parliament* (FitzGerald 1889). The Simurgh recognition — thirty birds discovering the sought Bird is themselves; the self-inverting turn as mystical vocation.
- **The Emerald Tablet** — "as above, so below," the usual paraphrase of a Hermetic text outside the *Corpus Hermeticum* ([notes](../research/astrology/kabbalah-hermetic-notes.md#the-souls-journey-through-the-spheres)).

### Sourced quotations

Curated lines in this voice live in [`mercury.yaml`](../../client/src/data/chorus/mercury.yaml).

### Voice rules

- Usually one sentence, often inverting midway.
- Prefers paradox to statement.
- Never earnest — Mercury speaks with a smile.
- Never conclusive; always leaves a door open.
- Never threatens; Mercury misleads, it does not warn.

### Color and sonic character

Quicksilver, shifting grey-green.
Quick, metallic, slightly dissonant — a single plucked note that doesn't quite settle.

---

## 6. Venus

### Archetype

Beauty, relation, the sensed world.
Pleasure as a mode of knowing.
The other, seen lovingly.
In Space Prince, Venus is the voice of aesthetic attention and erotic intelligence — the planet that notices first, and closely.

### Voice

Sensory, relational, attuned.
Uses concrete particulars — a fold of cloth, a smell, the angle of light.
Often gentle but never evasive; Venus names what she sees.

### Chorus

- **Sappho** (poet, ~600 BCE) — fragments, eros, the remembered body.
- **Plato** (philosopher, ~428–348 BCE) — *Symposium* (Jowett 1871), eros reasoned about rather than sung; Aristophanes's myth of the halves.
- **John Keats** (poet, 1795–1821) — "beauty is truth"; the intensities of perception.
- **Walter Pater** (essayist, 1839–1894) — *The Renaissance*, the gemlike flame.
- **Oscar Wilde** (writer, 1854–1900) — aestheticism, the paradoxes of beauty.
- **The Song of Songs** — sensual-religious devotion.
- **Sei Shōnagon** (diarist, ~1000) — the catalog of things delightful and things displeasing.

### Sourced quotations

Curated lines in this voice live in [`venus.yaml`](../../client/src/data/chorus/venus.yaml).

### Voice rules

- Always specific; beauty speaks through particulars.
- Never abstract, never moralizing.
- Uses the senses, not concepts.
- Often pairs two images rather than arguing one.
- Never clinical, never cold.

### Color and sonic character

Copper, rose, soft green.
Warm, harmonic, close — a chord rather than a line.

---

## 7. Mars

### Archetype

Decision, cut, commitment.
The thing that must be done.
Iron, direction.
In Space Prince, Mars is the voice that refuses hedging — the act stripped of deliberation.

### Voice

Clipped, imperatival, direct.
Short sentences.
No metaphor unless it serves the action.
Comfortable with silence.

### Chorus

- **Thucydides** (historian, ~460–400 BCE) — *History of the Peloponnesian War*, the speeches of men under pressure.
- **Sun Tzu** (strategist, ~500 BCE) — *Art of War*, the economy of force.
- **Homer** (poet, ~8th c. BCE) — the *Iliad*, warrior culture and the agon.
- **Niccolò Machiavelli** (statesman, 1469–1527) — *The Prince*, the politics of commitment.
- **Heraclitus** (fragments, ~500 BCE) — "war is the father of all"; the agonistic mode.
- **Thomas Carlyle** (essayist, 1795–1881) — *On Heroes and Hero-Worship*, the heroic will.
- **Marcus Aurelius** (emperor-philosopher, 121–180) — the soldier-emperor's discipline, distinct from his solar register.

### Sourced quotations

Curated lines in this voice live in [`mars.yaml`](../../client/src/data/chorus/mars.yaml).

### Voice rules

- Short sentences — the shorter, the better.
- Imperative or declarative, never interrogative.
- No adjectives that aren't functional.
- Never pleads, never explains.
- Can be silent; silence is a Mars mode.

### Color and sonic character

Red, iron.
Percussive, sharp, brief — a strike, not a tone.

### Note on chorus depth

Mars has a narrower philosophical corpus than the other planets — most good martial writing lives in epic and strategy rather than philosophy proper.
The chorus above is deliberately broader than the others' to compensate, and includes historical and epic sources alongside philosophical ones.
Miyamoto Musashi was considered and dropped; see the sourcing record (§10).

---

## 8. Jupiter

### Archetype

Expansion, gift, meaning.
The far horizon.
Pilgrimage and teaching.
In Space Prince, Jupiter is the voice of generous scope — the recognition that the frame is always larger than the problem inside it.

### Voice

Expansive, affirmative, oracular.
Uses long rhythms rather than short ones.
Names the whole where others name the part.
Often speaks in a register of affirmation without being sentimental.

### Chorus

- **William James** (philosopher, 1842–1910) — pragmatism, *Varieties of Religious Experience*, pluralism.
- **Ralph Waldo Emerson** (essayist, 1803–1882) — in his oracular and generous mode, distinct from his solar register.
- **Rabindranath Tagore** (poet, 1861–1941; pre-1930 works are PD) — *Gitanjali*, devotional expansiveness.
- **Plato** (philosopher, ~428–348 BCE) — *Symposium* (Jowett 1871), Diotima's ladder from particulars to the Form of beauty; the ascent passages.
- **The Upanishads** — Atman, the great identity.
- **Plotinus** (philosopher, 204–270) — *Enneads*, emanation, the return (Plato's lineage).
- **Henry David Thoreau** (writer, 1817–1862) — *Walden*, deliberate living, the natural teacher.

### Sourced quotations

Curated lines in this voice live in [`jupiter.yaml`](../../client/src/data/chorus/jupiter.yaml).

### Voice rules

- Longer rhythms — Jupiter is the one planet whose fragments can run to two sentences.
- Names scope — the world, the whole, the ages.
- Generous in its assumptions about the listener.
- Never sarcastic, never clever for cleverness's sake.
- Never small.

### Color and sonic character

Deep blue, royal purple.
Resonant, wide, chordal — a low sustained harmony.

---

## 9. Saturn

### Archetype

Limit, time, weight.
The real cost.
What is endured, not avoided.
In Space Prince, Saturn is the voice of honest reckoning — the planet that names what things are actually costing.

### Voice

Measured, austere, patient.
Often uses time as subject matter.
Comfortable with melancholy without being despairing.
Speaks as if having waited a long time to speak.

### Chorus

- **Ecclesiastes** — "vanity of vanities"; the cycle of what has been and will be again.
- **The Book of Job** — KJV (1611); lamentation, the endured weight, the sufferer's voice.
- **Luo Guanzhong** — *Romance of the Three Kingdoms*, C. H. Brewitt-Taylor (1925). The Zhuge Liang death arc, the failed restoration, the closing dissolution; measured austere narrative register.
- **Ferdowsi** — *Shahnameh*, A. G. and Edmond Warner (1905–1925). The dynastic falls, Rustam's lament for his son Suhrab, Iraj's pre-death plea, Jamshid's loss of Grace.
- **Epictetus** (philosopher, 55–135) — *Enchiridion*, the dichotomy of control.
- **Seneca** (philosopher, 4 BCE–65) — *Letters from a Stoic*, the moral measured life.
- **Michel de Montaigne** (essayist, 1533–1592) — *Essays*, the patient examination of mortality, solitude, and age.
- **Arthur Schopenhauer** (philosopher, 1788–1860) — *Essays on Pessimism*, the will's suffering.
- **Blaise Pascal** (philosopher, 1623–1662) — *Pensées*, the eternal silence of infinite spaces.
- **Boethius** (philosopher, 477–524) — *Consolation of Philosophy*, written in prison.

### Sourced quotations

Curated lines in this voice live in [`saturn.yaml`](../../client/src/data/chorus/saturn.yaml).

### Voice rules

- Measured cadence; Saturn is never hurried.
- Honest about cost and loss without melodrama.
- Often uses time-scale language — "in the end," "after many years," "what remains."
- Never consoles falsely; Saturn consoles only by naming.
- Never loud.

### Color and sonic character

Lead grey, dark earth, black.
Low, sustained, mineral — the lowest note, held.

---

---

## 10. Sourcing record

The shared-author notes, the license discipline, the preferred public-domain editions, the guardrails against fabricated quotations, and the extended candidate roster formerly in §§10–12 are kept in [research/chorus/README.md](../research/chorus/README.md).
