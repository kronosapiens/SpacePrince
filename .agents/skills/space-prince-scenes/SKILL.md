---
name: space-prince-scenes
description: Draft, revise and review Space Prince house encounters, including sign variations, ordinary responses and planetary Joy.
---

# Space Prince house scenes

Let the player glimpse a life in a gesture and decide how to answer it.
Keep three questions separate when drafting and reading with the numbers hidden.

- **Appeal.** Would I want to visit this moment even if I could do nothing?
- **Agency.** Which actions pull me in different directions, and what would I miss?
- **Contrivance.** Does anything feel arranged solely to manufacture the choice?

Make room for mischief, tenderness and the occasional impossible thing.
Let the reader see exactly what happens and wonder what it means.
Would you whisper goodnight if you heard a yawn deep inside your pillow just as your love was going to bed on the other side of the world?
Whether they can hear you back is part of the pleasure of trying.

Keep one author through revision.
Give every complete scene a [separate revision pass](#revise-the-decision) after the first readings.
Save the first draft so fresh readers can compare it with the revision.
Use a fresh subagent for each reading of the opening, the human consequences and the mechanics.
Start each reader without inherited conversation.
Use Sol (`gpt-6.2-sol`) as a second independent reader alongside the current model for openings and comparisons when available.
Give both the same anonymous passages and questions.
Keep readers away from repository research and other readers’ work.
For a large batch, they can read their own prepared passages and save their answers separately.
Send only the text and questions for that pass, omitting house, sign, offer IDs, intended effects and earlier readings.
For the first readings, give each reader only one version or draw per scene.
Ask for first impressions in the reader's own words, without critique or rewrites.
If working alone, do the same checks without claiming an independent reading.
For a small edit, repeat only the affected passes.

## Find a situation

In the Space Prince checkout, read `docs/writing/README.md` and `docs/writing/scenes.md`.
Consult the relevant sections of `docs/writing/house-matrix.md`, `docs/writing/house-planet-matrix.md` and, as useful, `docs/research/astrology/sign-notes.md`.
Read the house’s offers in `client/src/data/house-offers.ts`.
Check the scenes for the chosen sign in `client/src/data/narrative/house-NN.ts` for overlap once you have your own ideas.
All twelve signs share the house’s offers.
Check eligibility, costs and gains in `docs/mechanics/encounters.md`.

Start with something people might do even if there were no choice to offer the player.
Use the house for the human situation and one aspect of the sign’s temperament for the circumstances.
Leave the Prince’s temperament open.

Try different situations in a few words each.
For each, imagine what someone was doing a moment ago, what they want now and what the Prince might want for quite a different reason.
Which small thing gives it away?

> You’ve moved the bed three times tonight.
> Your husband opens one eye in a stripe of moonlight and says, “Just a little farther.”

“Three times” lets us catch the couple in a familiar arrangement.
“One eye” tells us who’s moving the bed.
Take those details out and the room is just as bright, but “Give him your side” becomes an easier offer.
“Lie side by side and wait for the moon to move” lets the player make the joke.

Try taking the striking detail out of your own opening.
What would the reader lose about these people or the pleasure of choosing?
Even a solitary moment can hold a surprise.
With just enough food for a day in the hills, the first glimpse of mountains can change how far you want to go.
Use whatever the scene offers, including appetite, mischief or simple delight.
Leave the reader free to discover it without a sentence explaining what it means.

## Try the decision before writing six responses

Try two tempting ordinary responses to each promising opening.
Finish “I want to … but then …” in the player’s voice, with the numbers hidden.
What would you miss by choosing one over the other?

> Your oldest friend calls to you from across the river.
> “Why am I always the one who gets wet?”

You could meet in the middle or wade all the way across.
Meeting halfway sounds fair until you hear “always.”
Now you might want your friend to stay dry for once.
Try changing that one word.
Does it change which action you want to take?

Favor the situation where the same detail gives you good reasons to go either way.
Let a small pleasure be reason enough.

When you love the visit but could take either action, ask what the other person has already started.
What could they finish if you let them?
What might you want to do for them that gets in the way?

> Your daughter says the grownups ought to have a bedtime too.
> At eight sharp she takes the book out of your hands and starts sounding out the words.

- Fall asleep halfway through a very long word.
- Stay up after she’s gone and write her a book she can read by herself.

Falling asleep lets her put you to bed.
Writing the book means breaking her rule for her sake.
Both are ways of taking her seriously.
Try playing each action through to the next moment.
Whose turn is it now?
What might you never get to hear or see if you act first?
Leave that discovery to the player.
Sometimes the whole pleasure is finding out how long someone can keep a straight face.

Check that the moment can also carry the largest sacrifice and the hardest pair of offers to distinguish.
If the appealing idea runs out after one good line, try another situation before polishing it.

Draft the opening in plain contemporary English, second person and present tense, within two sentences and 172 characters.
Name a relationship when it changes how we read a gesture.
Leave gender open by default.
Where someone wants something from you, try letting them ask in their own words.
Cut dialogue that explains what a gesture has already given away.
Choose details that could belong to many centuries.
Read aloud to the pause before the choices.
Listen for the word you want to leave in the air.

## Choose variants together

Choose the situations for a house and sign together before filling out the actions.
If authors work separately, bring their openings together here.
Include the scenes already in the game.

Ask a fresh reader which two openings feel most alike and why.
A storm on a ship and a shark on a raft might both be “the one where my child turns the bed into a boat.”
Then put the setting aside and describe what each person wants.
Cutting a hole in the ice for a swimmer and catching a partner on the trapeze can lead to the same request after years of doing it.
“My turn.”

Listen for openings that give away their surprise in the same rhythm.
Try letting the sign shape a different part of each situation.
A taste for comfort might explain why someone is still in bed or why they walked all that way to find the softest wool.
Keep a shared setting if the discoveries and decisions differ enough to make a return worthwhile.

## Read the opening cold

Give the reader the opening alone.
Ask for their first impulse before asking them to explain the scene.

- What do you feel like doing or saying first?
  What, if anything, might stop you?
- Would you stay here a while?
  What draws you in or puts you off?
- Who is where, doing what, and what do you expect to decide?
- What do you imagine happened before this, and what does each person want?
  What gave you that impression?
- What caught your attention?
  What, if anything, doesn’t make sense?
  Where are you guessing?

Compare the answers with the intended situation.
Distinguish what readers enjoy imagining from what they have to invent to follow the action.
If your sister is reading your old letters to your father, a reader might wonder what you told him about her.
Let the player ask for the letters back without deciding what’s in them.

When a reader pauses, find out whether they lost track of the scene or started playing.
Try changing just the words they stumbled over.
Ask what became clearer and what the reader stopped imagining.

> You’ve laced your father into the hind legs of the dragon costume since you were tall enough to reach.
> Today he asks, “What does it look like when we fly?”

Without “costume,” one reader pictured a performance and another couldn’t tell what was being laced into what.
One word lets them see the same dance.
Take his place and he can finally see the dragon fly, though he’ll still never see his own feet in the air.

> You and your lover float on your backs in the shallows, making islands of your knees.
> A tiny boat sets out from theirs.

Try “From theirs they launch a tiny boat of folded leaves.”
Two readers missed the boat setting out on its own.

Notice any job, custom or obligation the reader had to invent to make the circumstances plausible.
A reader can picture a sister prompting an actor for thirty years and still wonder why she spent her career doing it.
Try playing a repeated gesture through twice.
Two people can walk each other home three times just to make the evening last.
If a dog brings your missing brother’s shoe to your bed every night, who puts it back each morning?
Try giving that part to the Prince.

> Since the search for your brother ended, you’ve put his shoe by the front door every morning.
> Every night his dog noses your door open and drops it beside your bed.

One reader wanted to pull on their boots and follow her tonight just to break the habit.
Another wondered if they could bear to leave the shoe upstairs tomorrow.

Before filling a gap, ask which choice the gap makes tempting.
Your friend counts cranes all night, but where the tally should be, they’ve drawn a sleeping bird.
Did your friend fall asleep?
Adding a count of one beside the drawing cleared up the tally.
Both readers felt more inclined to take over the night watch when the count was missing.

Keep uncertainty about feelings when the physical action and the circumstances make sense.
If the people seem arranged to make the choices work, change the premise.
If a relationship, time or place is missing, try a few words that do several jobs.

> Your sister wrote the song that made you famous.
> Before your show, you catch her bowing to an empty theater.

“Before your show” makes the empty room plausible and leaves time to act.
The song gives her a reason to imagine the applause.
Preserve the user's chosen language through later passes.

## Write the choices

Write one brief action for each of the six ordinary responses, keyed A through F.
The player sees up to two of them in draw order, so each needs to make sense with the opening alone.
Write what the Prince does and leave the motive open.
Check the ordinary responses against the reader’s first impulse.
If they already see a way to act on it, trust the gesture.
If the move is missing, try giving it to them.
Look for a second move in what made them hesitate.

> You’ve told just one friend what you see when you close your eyes.
> At dusk they deal you a hand of cards and ask, “How long till sunrise?”

- Sink back in your chair and let them do all the shuffling.
- Pour tea for two and ask, “You’ll really stay that long?”

Two readers wanted to hear the friend say yes.
Both could also imagine picking up the cards without asking.
One feared they’d misunderstood the offer.
The other thought they might cry.
The actions leave both reasons open.

Leave room for an answer the reader didn’t think of.

> Your pen pal turns up at your door with a sack of letters.
> “I’ve been trying to work out which of us proposed.”

- Read every letter aloud and let them stop you at the spot.
- Write a fresh proposal and dare them to sign it.

One choice tries to settle a question about the past.
The other risks asking it now.
Even putting the kettle on matters when someone is waiting at the door.
If you could move several actions unchanged to another encounter, look again at what someone just did or said.
For a wonder, follow the person who made it matter.
If your date paints you with wings, what becomes of the date when you fly away?

Let the action suggest the size of a sacrifice, who benefits, and whether they get relief now or learn something for later.
What else were you counting on doing with what you give up?

> Halfway across the desert, you go to wake your friend.
> They’re dreaming of the sea, and you feel a wave break across your toes.
>
> Lie down beside them and let the cool hours slip away.

Try dropping “Halfway across the desert.”
Two readers were happy to lose a pleasant morning for another wave.
With the desert, both worried about walking in the heat and still wanted to stay.
The same hours have two uses.
Before making a costly action longer or harder, try giving the player a reason to need what it costs.
Keep the action fixed and ask fresh readers of each opening what they would miss and why they might do it anyway.

Give even a response that leaves the chart unchanged a gesture of its own.
The screen supplies Leave only when the visit offers no responses.
Keep numbers and eligibility in the interface.

Where the house offers Joy, write a separate `joy` line.
It can appear alongside any draw when the house’s joy planet is unlocked and at full Health and the offer has eligible recipients.
Find something already in the opening that the ordinary responses overlook.

> The best dancer in town is teaching you a dance.
> She keeps the step you got wrong.
>
> Get another step wrong on purpose.

Joy lets you discover what she might do a second time.
In the empty theater above, the sister has already taken her bow.

> ♄ Applaud from the darkness.

## Try a draw without your favorite lines

Set aside Joy and your two favorite ordinary responses.
Deal the other four into two pairs and read each with the opening.
What would make you hesitate?

If two actions seem alike, ask who gets to do what.
Shield a friend's kindling from the rain and they get to finish what they started.
Teach them to coax a spark to life and they can do it again tomorrow.

If one action feels automatic, give the other a pleasure of its own.
In a cherry orchard, try giving the player a reason to hang from a branch.

- Stretch out in the fork of the tree and eat every cherry within reach.
- Hang by your knees and see how many cherries you can pick with your teeth.

If both sound fun but you could toss a coin, keep the actions fixed and try changing what brought you here.

> You’ve walked all day to show your daughter the cherry tree you used to sleep in.
> She’s already hanging upside down from your old branch.

Now you can rest where you used to sleep or join your daughter in her game.
The walk makes you tired.
“Already” gives her a head start on a childhood of her own.
Look for the smallest change that gives both actions a reason to matter here.
Check every other response against the new circumstances before keeping the change.

## Read the human consequences

Give the reader the opening and one action at a time, without game terminology.
Ask what happens next, what each person gives up or gains, and which words suggest it.
Ask what, if anything, makes them want to take that action.
Ask whether anything seems arranged just to make that choice possible.
Allow no issue, magic and unfamiliar customs.
For a concern, ask for the exact words and what the reader had to invent or ignore.
After testing each action alone, give a fresh reader the opening with the closest pair, without Joy.
Ask what difference the choice makes for each person, which they would choose and what they would miss.
Notice when they care about the same detail for two different reasons.

Check what the reader had to supply.
“Keep filling the moat as your cousin digs it” works even when the player never sees a choice about a sandcastle.
For a wonder, check what the opening lets the player imagine doing.
A little wave from a dream can wet your toes.
Swimming home across the desert asks the reader to supply a whole ocean.

## Predict the mechanics

Give a different reader the same opening and action with this glossary.

> Health is current vitality.
> Stamina is maximum Health.
> Healing is the ability to relieve tension and Damage the ability to create it.
> Fortune is the chance of a bonus.
> Light is spendable score.

Ask who pays or benefits, which stats rise or fall, and how large the change feels, if discernible.
Ask which words suggested the prediction and how confident the reader is.
Allow uncertainty and no change.

## Revise the decision

Return to the first draft with the readers’ answers in hand.
Choose the ordinary pair that gave readers the least reason to hesitate.
Look for two gestures that did the same thing, a tempting action with no rival or a draw that fell flat without Joy.
If the readings leave you unsure, try the closest pair and the draws you dealt without your favorite lines.
What would you hate to lose from this visit?

Read just the opening and that pair.
Keep the offers fixed and try a second version of one or both actions.
Start with the same opening and leave the other responses alone.

> Your friend has painted a tiny eye on a pebble for you.
> Turn it over and the eye is closed.

You can scare away the flies so it can sleep or teach it a glare that can split a mountain.
What else could you do with the two sides of a gift from this friend?

- Close its eye and whisper what you can’t tell your friend.
- Leave it wide awake on your pillow to stare down bad dreams.

One reader wanted to tell the secret because it felt so close to telling the friend.
They’d miss having a tiny guard on the pillow.

### Check the revision

Compare the readings with the opening, all choices and actual effects.
If the user requested a separate editor, give them that full context and keep revisions with the author.
Give the most weight to whether the reader understood the situation, then the human consequences, then the stats.
Keep an unexpected reading when the words support it and it makes a choice more interesting.
A confident prediction of the opposite effect deserves a closer look.
If the reader sees who shoulders the effort and who shares it, a missed stat alone is little reason to rewrite.

Check the opening and each response separately for contrivance.
Look for an easier move that the scene itself makes available.

> Your twins have begged for rooms of their own all year.
> Tonight you find them asleep in the hall between the two doors, holding hands.

“Give them your bed for the night and take the floor” made a reader wonder about the two empty beds.
“Tuck them into your bed and fold yourself into one of theirs” lets you feel the cost in your knees.

Flag duplicate gestures, an unearned gain or sacrifice, or a lesson the recipient hardly needs.
Revisit the premise if several lines need the same excuse or the pair still gives you little reason to choose.
Keep the details and gestures readers would miss through mechanical revisions.
Padding a strap with your scarf tells us something about you that easing the strap alone loses.
Avoid adding a last coin or an extra hardship just to explain a cost.

When a better line of dialogue suggests a promise, check what the speaker has agreed to do and who else has a say.
A parent growling “Wherever you go” can reassure a child tonight.
Taking over the bedtime game in both homes asks something of both parents tomorrow.
If readers love the answer but doubt the arrangement, revisit what the parents can offer.

Read each replacement alongside the remaining actions to catch a new overlap.
Have fresh readers repeat the human and mechanics readings for each changed line and try the closest pair again.
If the opening changes, read it cold again and retest every response, including Joy where available.

## Compare the versions blind

Compare the revision with the first draft, even for a new scene.
Show fresh readers both full scenes without labels, effects or rationale.
Give separate readers just the openings and the exact ordinary pair you set out to improve, without Joy.
For each comparison, test both orders with fresh readers and show corresponding actions in the same order.
Record preferences for a draw separately from preferences for the full scene.
Check whether a favorite line or Joy carried the full scene and what remained when it was absent.
Ask which they’d rather visit, which detail they expect to remember and which offers the more interesting decision.
For each version, ask which action they would take and what, if anything, tempted them away from it.
Let them say the choice was easy or neither action appealed.
Allow ties and ask what each version would lose.
Ask about contrivance in either passage using the same request for evidence as in the separate readings.
Avoid ranking scenes by believability.
A familiar situation can win that comparison even when readers follow every gesture in the stranger one and prefer to visit it.

Weigh the reasons behind the answers.
Someone can prefer a pair for the sake of a single irresistible line.
Check whether they wanted the other action too, and what they would miss about it.
If only one gesture draws them in, keep it and try giving the other person a different part to play in the second.
An easy choice can still be a delight.
Record that separately from a decision that pulled the reader both ways.
Check whether readers who paused at the same scene actually stumbled over the same words.
If people would rather visit one scene but would rather choose in the other, look for what made them hesitate.
If they remember one clever move, try changing the circumstances so another move becomes equally tempting.

Take a bowl made of bread with a bite missing from the rim.
When the ladle comes back, you can tilt the bowl to get seconds.
What else would you want to do?
Try changing who sees you do it.

> The baker serves soup in hollow loaves.
> Your little sister copies the bite you take out of the rim of yours, and here comes the ladle again.

- Tilt your bowl so the bite is at the top and wait for her to catch on.
- Look her in the eye and eat the bottom.

One reader wanted both to save her soup and to make her laugh.
The useful change is that a single fact, “copies,” makes both actions more tempting.
Try the same test with a place, a habit or a promise before adding a character.
Check the new consequences too.
Another reader pictured the sister spilling hot soup on herself.

Keep the original, take the draft or combine the strongest parts and check the result again.
When replacing a scene in the game, also compare the preferred version with the existing text.

## Work in batches

Take a few contrasting scenes through the whole process before drafting the rest.
Check whether a lesson from one scene helps a scene with a different mood.
Vary mood, relationships, setting, who acts first and what the player gets to discover.
Read across a house and down a sign for repeated situations, sentence rhythms, gestures and details that add up to one historical period.
If two variants invite the same response for the same reason, change the situation in one.

Read the same offer across a house, with each opening.
Ask a fresh reader what they can predict before they see the next action.
After enough nights spent keeping watch, “till dawn” can start to sound cheap.
Even the choice that costs nothing can become a habit if the Prince always asks a clever question.
Keep the lines people would miss.
For the rest, go back to what the Prince was about to do when the scene began.

Track readings for every opening, each ordinary action and Joy, each closest pair and each blind comparison.
For each revision, record the pair, what readers would miss and which version you kept.
Count a line as reviewed only after its current wording has had the relevant readings.
Report any gaps explicitly.

Present the scene before explaining it.
For discussion, start with one encounter and keep the rest available.
Keep exploratory writing separate from game data until asked to apply it.
