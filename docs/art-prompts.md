# Art prompt sheet

Torchkeeper draws every image slot in CSS/SVG until a real image exists. This sheet has one
prompt per slot for an external image generator, plus the steps to get the result into the app.

All art made from this sheet must be **original**. The prompts describe each character only by
its fantasy archetype. They do not name the board game, its publisher, its artists or its
characters, and they never ask to copy official card art. Keep it that way when you edit a
prompt: don't add names, don't upload photos of the cards as a reference, and don't ask for
"the style of" a real artist.

## How to add a picture

1. **Generate.** Paste the [shared style](#shared-style) followed by the slot's prompt into your
   image tool. Set the aspect ratio from the table. Most tools render 1024 px or more; that is
   fine, you scale it down in the next step. Generate a few and pick the one that still reads
   well when it is small (portraits are shown at 48–96 px on the game screen).
2. **Convert** to WebP at the target size, under 200 KB. Any of these work:
   - [Squoosh](https://squoosh.app) in the browser: resize, choose WebP, quality about 75.
   - ImageMagick in PowerShell (crops the centre to a square):

     ```powershell
     magick .\my-render.png -resize 512x512^ -gravity center -extent 512x512 -quality 78 .\public\art\hero-wyn.webp
     ```

   - For the background, use `-resize 1920x1080^ -gravity center -extent 1920x1080 -quality 70`.
   - Check the size: `(Get-Item .\public\art\hero-wyn.webp).Length / 1KB` should be below 200.
     If it is not, lower the quality a little.
3. **Drop the file** into `public/art/` (create the folder the first time) with the exact file
   name from the table. Names are lower case and must end in `.webp`.
4. **Done.** The slot picks the file up by itself:
   - In `pnpm dev` the page reloads and the slot shows the picture straight away.
   - `pnpm build` lists the files in `public/art/` at build time, so the next build (and the
     GitHub Pages deploy after a push) includes them. The offline PWA caches them too.
   - Remove a file and the slot goes back to its CSS/SVG look. A missing file never causes an
     error or a 404.

The Styleguide screen (only in `pnpm dev`) shows a sample of the slots side by side. Every slot
is also visible in a game: heroes on the setup screen and hero panels, minions in the minion
picker and minion area, bosses in the boss picker and panel, goblins in the goblin panel.

## Slots at a glance

Every portrait is cropped to fill a rounded square (`object-fit: cover`), so keep the subject
centred with some room around it. The background fills the whole window and is cropped at the
sides on a phone in portrait, so keep its centre interesting and its edges quiet.

| Slot / file name                         | Shape | Size        | Shown in                              |
| ---------------------------------------- | ----- | ----------- | ------------------------------------- |
| `background.webp`                        | 16:9  | 1920 × 1080 | Behind every screen                   |
| `panel-frame.webp`                       | 1:1   | 512 × 512   | The wooden frame around framed panels |
| `hero-<id>.webp` (8 + `hero-custom`)     | 1:1   | 512 × 512   | Setup hero cards, hero panels         |
| `minion-<id>.webp` (8 + `minion-custom`) | 1:1   | 512 × 512   | Minion picker, minion area            |
| `boss-<id>.webp` (6)                     | 1:1   | 512 × 512   | Boss picker, boss panel               |
| `goblin-1.webp` … `goblin-4.webp`        | 1:1   | 512 × 512   | Goblin panel                          |

Every file goes into `public/art/`, in WebP format, under 200 KB.

## Shared style

Paste this in front of every prompt below:

> Original fantasy illustration, bright and saturated painterly cartoon style with visible soft
> brushwork, chunky readable shapes and slightly exaggerated proportions, like a classic
> dungeon-crawler adventure. Torchlit underground mood: warm orange and golden torchlight as the
> key light, cool teal and deep green shadows, rich crimson accents, a dark vignette at the
> edges. Strong rim light so the silhouette reads at small sizes. Single subject, no text.

Negative prompt (or add "without …" if your tool has no negative prompt):

> text, letters, numbers, logo, watermark, signature, card frame, border, user interface, icons,
> game board, photo, 3D render, blurry, extra limbs, cropped head

Portrait slots also get this ending:

> Square composition, head-and-shoulders to waist-up, subject centred and facing slightly to
> the side, simple dark stone background with a soft glow behind the subject.

## Scenery

### `background`

- **File:** `public/art/background.webp` · 16:9 · 1920 × 1080 · WebP under 200 KB

> Wide view down a dark dungeon corridor built from big, rough, staggered stone blocks in warm
> sandstone and grey tones. A single wall torch at the top centre casts a warm orange glow that
> fades into teal and deep green shadow at the corners. Faint dust in the air, a few loose
> stones on the floor, no characters. Low contrast and slightly blurred so text and buttons on
> top stay readable; the brightest area is the top centre, the edges fall off into darkness.

### `panel-frame`

- **File:** `public/art/panel-frame.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Seamless texture of dark, weathered oak planks seen straight on, warm brown with deep grain,
> small dents and scratches, a couple of black iron nail heads, lit evenly by warm torchlight.
> No perspective, no objects, flat and even so it can be stretched behind a panel.

Only the outer edge of this image is visible (about 10 px around a panel), and it is stretched
to the panel's shape, so an even texture works better than a drawn frame.

## Heroes

The eight heroes plus a generic picture for a custom hero. Each prompt is one archetype; the
look is ours to invent.

### `hero-ethairna`

- **File:** `public/art/hero-ethairna.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Young elf sorceress with long silver hair and pointed ears, flowing violet and teal robes with
> embroidered runes, holding up one hand with a crackling orb of pale blue arcane light that
> lights her face, a slender crystal wand in the other hand, calm and focused expression.

### `hero-gerrund`

- **File:** `public/art/hero-gerrund.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Ancient human wizard with a very long white beard and bushy eyebrows, deep blue hooded robe
> with silver trim, leaning on a gnarled wooden staff topped with a glowing blue gem, a small
> spark of magic between his fingers, wise and a little mischievous expression.

### `hero-grok`

- **File:** `public/art/hero-grok.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Muscular half-orc barbarian with grey-green skin and small tusks, a shaved head with a top
> knot, red war paint across his eyes, a shaggy fur mantle over bare shoulders and leather
> straps, gripping a heavy double-bladed axe, fierce battle grin.

### `hero-moonblade`

- **File:** `public/art/hero-moonblade.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Agile wood elf rogue in a dark green hooded leather coat, a cloth mask over the lower face,
> sharp eyes catching the light, two short curved daggers held low, a ring of lockpicks on the
> belt, half hidden in shadow with a cool silver rim light like moonlight.

### `hero-sir-lanon`

- **File:** `public/art/hero-sir-lanon.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Noble human paladin in polished steel plate armour with a white and gold tabard, short brown
> hair and a determined face, a warhammer resting on his shoulder and a round shield with a
> simple sun emblem, a soft golden holy glow around him.

### `hero-thordin`

- **File:** `public/art/hero-thordin.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Stout dwarf warrior with a thick fiery red beard woven into braids with copper rings, a dented
> steel helmet, chainmail and leather, a big round wooden shield with an iron rim held in front
> of him and a short axe, planted firmly like a rock, stubborn grin.

### `hero-uliessa`

- **File:** `public/art/hero-uliessa.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Kind but tough dwarf cleric woman with braided auburn hair, a sturdy leather and mail
> vestment in warm ochre and cream, a holy pendant on her chest, a small hammer at her belt, one
> open hand glowing with warm golden healing light.

### `hero-wyn`

- **File:** `public/art/hero-wyn.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Lean elf ranger with long dark hair tied back and pointed ears, a moss-green cloak and light
> leather armour, drawing an arrow on a carved longbow, a quiver of fletched arrows over the
> shoulder, alert eyes focused past the viewer.

### `hero-custom`

- **File:** `public/art/hero-custom.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Anonymous adventurer in a deep hooded travelling cloak, face hidden in shadow, holding up a
> burning torch that lights the edge of the hood, a pack and a coil of rope on the back. No
> visible race or gender, so it can stand in for any hero.

## Minions

The eight minions plus a generic picture for a custom minion. Monsters, so the faces can be
scary, but keep the playful painterly look.

### `minion-dire-serpent`

- **File:** `public/art/minion-dire-serpent.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Giant serpent coiled and rearing up to strike, dark green scales with a yellow banded belly,
> a hooded head, glowing amber eyes, fangs bared and a forked tongue, dripping venom.

### `minion-dungeon-crawler`

- **File:** `public/art/minion-dungeon-crawler.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Huge armoured cave crawler, a long many-legged insect like a giant centipede with plated
> purple-brown segments, twitching feelers and snapping mandibles, crawling out of a crack in
> the stone wall.

### `minion-minotaur`

- **File:** `public/art/minion-minotaur.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Hulking minotaur with a bull's head and long curved horns, a brass ring through the nose,
> shaggy brown fur, steam from the nostrils, a huge double axe raised, charging forward.

### `minion-ogre`

- **File:** `public/art/minion-ogre.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Big dim-witted ogre with a round belly, warty tan skin and a tiny head, a single tooth
> sticking up, crude hide clothes, dragging a massive wooden club studded with nails.

### `minion-ooze`

- **File:** `public/art/minion-ooze.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Wobbling blob of translucent acid-green slime filling the corridor, bubbles inside, a
> half-dissolved helmet, a sword and a few coins floating in it, glistening highlights from the
> torchlight.

### `minion-skeleton`

- **File:** `public/art/minion-skeleton.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Skeleton warrior in a rusty helmet and torn chainmail, cold blue light glowing in the empty
> eye sockets, a notched sword in one bony hand and a cracked round shield in the other.

### `minion-troglodyte`

- **File:** `public/art/minion-troglodyte.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Hunched reptilian cave dweller with grey-green scaly skin, big pale eyes adapted to the dark,
> a spiny crest down its back, crude bone jewellery, gripping a stone-tipped spear.

### `minion-troll`

- **File:** `public/art/minion-troll.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Tall lanky cave troll with mossy blue-grey skin, very long arms with clawed hands, a big
> hooked nose and a mane of tangled hair, a small goblin riding on its shoulder.

### `minion-custom`

- **File:** `public/art/minion-custom.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> A pair of glowing red eyes and a hint of claws in a pitch-dark dungeon doorway, the shape of
> the creature only suggested by the torchlight on its outline. No clear species, so it can
> stand in for any monster.

## Bosses

The six bosses of the Lair. Make them bigger and more dramatic than the minions.

### `boss-dragon`

- **File:** `public/art/boss-dragon.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Enormous crimson dragon coiled in a cavern, wings half spread, glowing yellow eyes, rows of
> horns along the head, opening its jaws with a roaring stream of fire that fills the dark with
> orange light.

### `boss-goblin-king`

- **File:** `public/art/boss-goblin-king.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Fat, smug goblin king with green skin and huge pointed ears, a crooked oversized gold crown
> and a ragged red cape, sitting on a throne of junk and loot, waving a big knobbly stick like a
> sceptre, a gap-toothed grin.

### `boss-gorgon`

- **File:** `public/art/boss-gorgon.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Gorgon queen with a living crown of hissing green snakes for hair, scaled emerald skin, a
> serpent's tail instead of legs, golden jewellery, eyes glowing a sickly bright green, a
> half-turned-to-stone shield at her side.

### `boss-hydra`

- **File:** `public/art/boss-hydra.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Many-headed hydra rising from a dark pool, five long necks with snarling reptile heads in
> teal and deep blue scales, one freshly cut neck growing two new heads, water dripping from
> the jaws.

### `boss-pharaoh`

- **File:** `public/art/boss-pharaoh.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Undead mummy pharaoh in loose ancient bandages, a tall striped gold and blue royal headdress
> and a gold collar, glowing green eyes in a withered face, a crook in one hand, a swarm of
> beetles and green plague mist swirling around him.

### `boss-seer`

- **File:** `public/art/boss-seer.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Floating cosmic seer with a hooded robe made of a starry night sky, no visible face except a
> single large glowing third eye, several thin arms holding crystal shards, rings of arcane
> symbols orbiting in purple and teal light.

## Goblins

The four goblin spaces have fixed colours in the app (1 yellow-green, 2 blue, 3 purple,
4 gold). Use each colour for the goblin's clothes and the glow behind it so the four are easy to
tell apart, and keep the skin a classic goblin green.

### `goblin-1`

- **File:** `public/art/goblin-1.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Small gleeful goblin bomber with big ears and a wide grin, a yellow-green bandana and patched
> vest, holding a round black bomb with a sizzling lit fuse, more bombs on a bandolier, a
> yellow-green glow behind it.

### `goblin-2`

- **File:** `public/art/goblin-2.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Wiry goblin spearman with big ears and a mischievous squint, a blue hood and scraps of
> leather armour, jabbing forward with a long crooked spear, a blue glow behind it.

### `goblin-3`

- **File:** `public/art/goblin-3.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Sneaky goblin archer with big ears and one eye shut while aiming, a purple cloak and a small
> quiver, drawing a short crude bow, a purple glow behind it.

### `goblin-4`

- **File:** `public/art/goblin-4.webp` · 1:1 · 512 × 512 · WebP under 200 KB

> Vicious little goblin cutthroat with big ears and sharp teeth, a gold-coloured headscarf and
> a gold earring, a jagged dagger in each hand, crouching ready to pounce, a golden glow behind
> it.
