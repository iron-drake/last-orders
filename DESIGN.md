# Last orders before midnight

A game of about five minutes for an iPhone, played in Safari. It is New Year's Eve at the inn "The Crooked Lantern". The bell in the tower has to ring at midnight, or the old year stays. The bell ringer has a cold, and the snow is up to the roof. On the counter stands a wishing doll: whatever the player writes on one of its paper strips appears.

The player types anything ("a giant penguin", "my old boss", "42 pancakes"). The thing drops into the picture as an emoji with its name on a paper tag, and it stays with the player. A small language model on the phone (Ternary Bonsai 2 2B) understands words that are not in the list, answers when the player talks to somebody, and writes what somebody says about a thing.

## Rules

- One order costs one strip and five minutes on the clock: 23:30 with six strips, 00:00 with none. The first evening has **six strips**. Every evening that is won takes one away from the next (down to three), every lost one gives one back.
- Talking costs nothing. Whoever is there answers: the ghost, the wind, the Old Year, the wolf in its own way, Mira in her inn, and the cat everywhere else.
- A thing that did not help comes along. It can be tried again for free at the next place, once per place.
- The doll delivers nothing twice, no gods, no genies, no second doll, no end of the world, and nobody who really lives.
- When no strip is left and nothing in the bag helps, the evening is lost, except when only a need of the heart is open: then there are three tries to find the right words. Where the evening is lost decides how it ends.
- Whoever insults somebody has to say sorry before kind words count again.

## The map: what you order decides the way

1. **The inn.** The door is snowed in. How does the thing bring you out?
   - `over`: over or through the snow on the ground (shovel, sledge, horse, fire, snow plough) -> the field
   - `under`: digging (mole, drill, spoon) -> the tunnel
   - `air`: flying with you (dragon, balloon, jetpack) -> the sky
   - `door`: a door, a portal, a time machine -> straight to the foot of the tower
2. On each way somebody is in the way: a **wolf** in the field, the **ghost** of the first bell ringer in the tunnel, the **North Wind** in the sky. Won over (`likes`), they take you straight up into the belfry. Driven away (`fears`), you have to get into the tower by yourself:
3. **The foot of the tower.** The door is frozen shut, the window is high up. The thing gets you `up` (ladder, wings, beanstalk) or `through` (key, axe, fire, elephant).
4. **The belfry: the Old Year.** 2026 is an old man who sits on the bell rope and does not want to go. Won over, he gives you the rope. Driven away, he takes the rope and the clapper with him:
5. **The bell.** It hangs there without rope and clapper. The thing has to make it ring: hit it, shake it, or be very loud.

At the end the player rings the bell, twelve times, with their own finger.

## One thing for the body and one for the heart

Everybody on the way needs two things, drawn anew every evening: one of the body and one of the heart. They say it themselves, one after the other, but both count from the beginning.

| | body: only a thing helps | heart: a thing or kind words |
|---|---|---|
| the wolf | hungry, cold | lonely, bored |
| the ghost | the smell of good food, cold | bored, lonely, curious about everything since 1743, proud |
| the North Wind | cold, hoarse | bored, lonely |
| the Old Year | hungry, tired feet, longing for the sea | afraid of being forgotten, never thanked, lonely |

- A present helps if one of its purposes fits a need (`data/kinds.txt`), by its nature, by how it looks ("golden"), or by what the player says about it ("my grandma, she knits").
- For a need of the heart, saying something kind is as good as a present, and it costs no strip: "I won't forget you", "wanna play tag?", "people went to the moon". Kind words for somebody who is hungry get a friendly answer, but one cannot eat them.
- Scaring somebody away takes one thing, but the way becomes one place longer.
- A real need is stronger than fear: a wolf that is cold comes closer to a fire. Weapons, monsters and angry things still frighten.

So every way needs five things that fit, and kind words save up to two of them. If 85 of 100 orders fit, this is the chance to win:

| strips | never talks | half of the time the right words | mostly the right words |
|---|---|---|---|
| 6 | 78 % | 92 % | 98 % |
| 5 | 44 % | 77 % | 93 % |
| 4 | 0 % | 49 % | 78 % |
| 3 | 0 % | 16 % | 44 % |

## Who writes the words

1. What a thing does when it appears stands in the list (about 750 things and 7,200 names).
2. For well-known pairs (the wolf and the three little pigs, the North Wind and the sun, the Old Year and a clock that is fast) there are written lines in `data/pairs.txt`.
3. For everything else Bonsai writes one sentence. Asked for an opinion, it always wrote "I love it because …"; asked what somebody *will do* with the thing, it has ideas ("I will put the toaster in my mouth and toast my loneliness").
4. How things stand after that is always told by a written line (`src/lines.json`), so the model can never contradict the rules. Its sentences are thrown away if they tell an outcome.
5. What everybody asks ("how did you die?", "what was your best day?") has written answers. For the rest Bonsai has two roles: one answers questions, one reacts to what the player tells and asks something back.

Of an order that the list does not know, Bonsai is asked: is this an order or just talk, what is it, and does it help against one of these two needs?

## Fairness

The first version of this game was criticised for one thing: it seemed to expect fire everywhere, and the player's own idea barely fitted. So: **be generous.** If a child could explain in one sentence how the thing helps, it helps. Every place must have solutions of very different kinds.

How that is tested: simulated players (language models in the role of different people) who do not know the list write down what they would order and say (`data/guesses/`, `data/targeted/`). Of 513 orders by players who had read what somebody needs, 97 of 100 have to help; of orders without reading about 60 of 100. So whoever listens is rewarded, and nobody has to guess a password. Of 160 sentences by players the rules were not tuned on, 158 were recognised as talk, and of 200 orders 197 worked without the model.
