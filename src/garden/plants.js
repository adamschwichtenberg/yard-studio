/* ============================================================ plant catalog
   Every plant that can go in a planting bed. Data only: each entry is a
   preset on one of the growth forms in models.js, so adding a variety is a
   new row here and nothing else.

   Rows are written in groups that share a model and defaults:

     group({model, cat, sci, sun, zone, bloom, foliage, …}, [
       [name, height ft, spread ft, flower colour, {overrides}], …
     ])

   The fields of a finished entry:

     k        stable key, saved in plan files (a slug of the name)
     n        common name with variety, as on a nursery tag
     sci      botanical name
     cat      "perennial" | "grass" | "groundcover" | "shrub"
     model    a key of MODELS in models.js: the growth form
     h, w     mature height and spread in feet. `w` is the circle on the plan.
     foliage  leaf colour. foliage2: the second leaf colour of a variegated
              or silvered leaf.
     flower   bloom colour, or a list the bloom ages through over its season
              (panicle hydrangeas: lime, then white, then pink). null for a
              foliage plant.
     flower2  the bloom's second colour: a daisy's cone, a daylily's throat,
              the older base of a panicle (a list ages like `flower`).
     mix      other colours individual flowers may take (a seed mix)
     stem     stem colour: what a shrub shows in winter
     bloom    {from, to} as "MM-DD", northern hemisphere; the app shifts them
              six months south of the equator. bloomLabel overrides the
              wording (berries, plumes).
     sun      exposures it tolerates: any of "full" | "part" | "shade"
     zone     [coldest, warmest] USDA zones
     winter   out of season: "dormant" (cut back), "standing" (dry stems and
              seedheads), "heads" (bare stems holding dried blooms), "bare"
              (twigs), "evergreen"
     fall     autumn leaf colour. winterFoliage: the colour an evergreen
              turns in the cold (a juniper going plum).
     opt      options for the growth form (see its build() in models.js);
              `trunk` (ft) raises a shrub's canopy into a patio tree
     note     a line for the library card

   Sizes are mature sizes from the grower or the garden centre catalogue,
   rounded; check the tag of the plant you buy. */

export const CATEGORIES = [
  {k:"perennial",   label:"Perennials"},
  {k:"grass",       label:"Grasses"},
  {k:"groundcover", label:"Groundcovers"},
  {k:"shrub",       label:"Shrubs"},
  {k:"evergreen",   label:"Evergreens"}
];

const FULL = ["full"], FP = ["full","part"], PS = ["part","shade"], ANY = ["full","part","shade"];
const WHITE = 0xF5F4EC, CREAM = 0xF2EAC8, GREEN = 0x4f6f36, DARK = 0x3a5f2e;
const slug = s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const PLANTS = [];
function group(def, rows){
  for(const [n, h, w, flower, over = {}] of rows){
    const p = {...def, ...over, n, h, w, flower, k:over.k || slug(n)};
    p.opt = {...(def.opt || {}), ...(over.opt || {})};
    if(Array.isArray(p.bloom)) p.bloom = {from:p.bloom[0], to:p.bloom[1]};
    if(p.flower == null) delete p.bloom;
    PLANTS.push(p);
  }
}

/* ================================================================ PERENNIALS */
/* P1 — coneflowers and daisies */
const ECH = {model:"coneflower", cat:"perennial", sci:"Echinacea", sun:FP, zone:[4,8], bloom:["07-01","09-10"], foliage:0x4f6b34,
             flower2:0x8a4a1c, winter:"standing", opt:{droop:.45}, note:"Drooping petals round a raised cone, midsummer to fall. Seedheads stand through winter."};
group(ECH, [
  ["Coneflower 'Magnus'", 2.5, 1.5, 0xD0588F, {sci:"Echinacea purpurea 'Magnus'", zone:[3,8], opt:{droop:.3}}],
  ["Coneflower 'PowWow Wild Berry'", 1.4, 1.2, 0xB0408A],
  ["Coneflower 'Kismet Raspberry'", 1.75, 1.5, 0xC2275E],
  ["Coneflower 'Artisan Red Ombre'", 1.9, 1.5, 0xB8202A],
  ["Coneflower 'Sombrero Fiesta Orange'", 1.6, 1.5, 0xE86A1C, {flower2:0x9a5a2a}],
  ["Coneflower 'Artisan Soft Orange'", 2, 1.5, 0xF0A060],
  ["Coneflower 'SunSeekers Mineola'", 1.3, 1.2, 0xEE8A2A, {opt:{droop:.2, rings:2}, note:"Semi-double orange flowers on a compact plant."}],
  ["Coneflower 'Cheyenne Spirit'", 1.75, 1.5, 0xE2562A, {mix:[0xD7301F, 0xF2C230, 0xE86AA0], note:"A seed mix: each plant flowers in its own shade from scarlet through orange to yellow."}],
  ["Coneflower 'SunMagic Yellow'", 1.5, 1.3, 0xF2C230],
  ["Coneflower 'Prairie Splendor'", 2, 1.5, 0xC8508C, {sci:"Echinacea purpurea 'Prairie Splendor'", zone:[3,8], bloom:["06-20","09-15"], opt:{droop:.2}, note:"Rose-magenta flowers that start two weeks ahead of most coneflowers and carry on to fall."}],
  ["Coneflower 'Sombrero Salsa Red'", 2, 1.8, 0xC8321E, {k:"coneflower-salsa-red", flower2:0x7a3a1c, note:"Glowing red-orange flowers on sturdy, well-branched stems."}],
  ["Coneflower 'SunSeekers Rainbow'", 1.6, 1.5, [0xE0507A, 0xF08A4A, 0xF2C860], {mix:[0xE0507A, 0xF08A4A, 0xF2C860], opt:{droop:.15}, note:"Each flower opens rose-pink and ages through orange to soft yellow, so one plant carries every shade at once."}],
  ["Coneflower 'Kismet Red'", 1.5, 1.5, 0xC8201E, {note:"True red flowers in great numbers on a compact, long-blooming plant."}]
]);
group({...ECH, sci:"Rudbeckia", zone:[3,9], bloom:["07-15","09-25"], foliage:0x47652f, flower2:0x2a1a10, opt:{droop:.12, tall:.8, eye:.28, rays:13},
       note:"Flat gold daisies with a dark eye, late summer into fall."}, [
  ["Black-eyed Susan 'Goldsturm'", 2, 2, 0xF2B705, {sci:"Rudbeckia fulgida 'Goldsturm'", k:"rudbeckia-goldsturm"}],
  ["Black-eyed Susan 'Little Goldstar'", 1.25, 1.25, 0xF2B705, {sci:"Rudbeckia fulgida 'Little Goldstar'"}],
  ["Rudbeckia 'Prairie Glow'", 3.5, 2.5, 0xA8421C, {sci:"Rudbeckia triloba 'Prairie Glow'", flower2:0xF2C230, opt:{petal:"petal:ray-tip"}, note:"Burnt-red daisies tipped in yellow on a tall, airy plant."}]
]);
group({...ECH, sci:"Leucanthemum × superbum", zone:[4,9], bloom:["06-20","08-15"], foliage:0x2f5a2e, flower2:0xE8C23A, winter:"dormant",
       opt:{droop:0, leaf:"daisy", rays:22, eye:.34, tall:.45}, note:"Clean white daisies with a yellow eye in early summer."}, [
  ["Shasta Daisy 'Snowcap'", 1, 1.25, 0xF7F7F2],
  ["Shasta Daisy 'Mt. Hood'", 1.7, 1.5, 0xF7F7F2, {opt:{rings:3, eye:.16}, note:"Fully double white flowers."}],
  ["Shasta Daisy 'Real Neat'", 1.3, 1.5, 0xF7F7F2, {sci:"Leucanthemum × superbum 'Real Neat'", zone:[5,9], opt:{petal:"petal:quill", rays:18, pw:.8}, note:"White petals rolled into flutes that flare at the tip, round a gold eye."}],
  ["Shasta Daisy 'Real Sunbeam'", 1.7, 1.7, [0xF2DC6A, 0xF4E8A0, 0xF6F2DC], {sci:"Leucanthemum × superbum 'Real Sunbeam'", zone:[5,9], flower2:0xE0B020, opt:{rings:2, eye:.24}, note:"Semi-double flowers open sunny yellow and soften to cream as they age."}]
]);
group({...ECH, opt:{droop:.08, leaf:"lance", tall:.5}}, [
  ["False Sunflower 'Tuscan Sun'", 2.5, 2, 0xF0B414, {sci:"Heliopsis helianthoides 'Tuscan Sun'", zone:[3,9], flower2:0xC98A10, bloom:["06-25","09-10"], note:"Golden daisies for most of the summer on a compact plant."}],
  ["Sneezeweed 'Mardi Gras'", 1.75, 1.5, 0xD8481E, {sci:"Helenium 'Mardi Gras'", flower2:0xF2C230, bloom:["07-10","09-01"], opt:{droop:.3, petal:"petal:ray-tip", tall:.9, dark:true}, note:"Yellow petals splashed orange-red round a brown button."}],
  ["Blanket Flower 'Arizona Sun'", 1.4, 1.2, 0xC8281E, {sci:"Gaillardia × grandiflora 'Arizona Sun'", zone:[3,9], flower2:0xF2C230, bloom:["06-10","09-25"], winter:"dormant", opt:{petal:"petal:ray-tip", dark:true, pw:1.4}, note:"Red daisies tipped in yellow from June to frost on a low mound."}],
  ["Blanket Flower 'Barbican Yellow Red Ring'", 1.2, 1.2, 0xB8281E, {sci:"Gaillardia × grandiflora 'Barbican Yellow Red Ring'", zone:[3,9], flower2:0xF2C830, bloom:["06-10","09-25"], winter:"dormant", opt:{petal:"petal:ray-ring", dark:true, pw:1.5}, note:"Broad yellow petals with a red ring round the eye, June to frost, on a tidy mound."}],
  ["Blanket Flower 'SpinTop Mariachi Copper Sun'", 1, 1.2, 0xD0602A, {sci:"Gaillardia aristata 'SpinTop Mariachi Copper Sun'", zone:[3,9], flower2:0xF0B840, bloom:["06-10","09-25"], winter:"dormant", opt:{petal:"petal:ray-tip", dark:true, pw:1.1}, note:"Fluted copper-orange petals tipped in gold on a low, uniform plant."}]
]);

/* P2 — hostas and bold foliage */
group({model:"hosta", cat:"perennial", sci:"Hosta", sun:PS, zone:[3,8], bloom:["07-05","08-05"], foliage:0x3f6b3a, fall:0xc7a646,
       symbol:"foliage", note:"A mound of broad, ribbed leaves for shade, with flower scapes above in summer."}, [
  ["Hosta 'Halcyon'", 2.2, 3, 0xC9B8E6, {foliage:0x6F8FA0, opt:{mound:.62, leaf:.62, wide:.68, fold:.3}, note:"Powder-blue, heavily ribbed leaves that hold their colour all season."}],
  ["Hosta 'Sum and Substance'", 4, 5.5, 0xD8CCE8, {foliage:0xB4BE46, sun:ANY, opt:{mound:.72, leaf:1.35, wide:.8, bend:.8}, note:"A giant: chartreuse-gold leaves two feet across. Takes more sun than most."}],
  ["Hosta 'Royal Standard'", 3.4, 4, WHITE, {foliage:0x4f8a3c, sun:ANY, bloom:["08-10","09-10"], opt:{mound:.6, leaf:.8, wide:.62}, note:"Glossy green mound with fragrant white flowers in late summer."}],
  ["Hosta 'Francee'", 2.6, 3.5, 0xC9B8E6, {foliage:0x2f5a34, foliage2:0xF2F0E2, opt:{mound:.62, leaf:.66, wide:.66, variegation:"edge"}, note:"Dark green leaves with a crisp white edge."}],
  ["Hosta 'Aureomarginata'", 2.8, 3.5, 0x8A6AC0, {sci:"Hosta ventricosa 'Aureomarginata'", foliage:0x356434, foliage2:0xD8C85A, opt:{mound:.6, leaf:.74, wide:.72, variegation:"edge"}, note:"Glossy green leaves with a wide gold margin."}],
  ["Hosta 'Fire and Ice'", 1.6, 1.6, 0xC9B8E6, {foliage:0x2f5a34, foliage2:0xF4F2E6, opt:{mound:.6, leaf:.5, wide:.56, variegation:"centre"}, note:"White-centred leaves edged in dark green."}],
  ["Hosta 'Blue Mouse Ears'", .9, 1, 0xB8A0DC, {foliage:0x6F8FA0, opt:{mound:.55, leaf:.17, wide:.9, fold:.4, bend:.5}, note:"A miniature: thick, round blue-green leaves."}]
]);

/* P3 — spikes */
const SAL = {model:"spikes", cat:"perennial", sci:"Salvia nemorosa", sun:FULL, zone:[4,8], bloom:["05-28","07-10"], foliage:0x55703c,
             opt:{density:"tight"}, note:"Dense flower spikes in early summer; shear for a second flush."};
group(SAL, [
  ["Salvia 'May Night'", 1.6, 1.5, 0x4B3FA0, {sci:"Salvia × sylvestris 'Mainacht'", k:"salvia-may-night"}],
  ["Salvia 'Caradonna'", 2, 1.5, 0x4A2D8F, {stem:0x2a1c3a, note:"Deep purple spikes on near-black stems."}],
  ["Salvia 'Sensation Deep Rose'", 1, 1, 0xC2478A],
  ["Salvia 'Lyrical White'", 1.6, 1.4, 0xF4F2EC],
  ["Salvia 'Rose Marvel'", 1, 1, 0xC23A78, {sci:"Salvia nemorosa 'Rose Marvel'", bloom:["05-28","08-15"], note:"The largest flowers of any rose salvia, on a compact plant that reblooms without cutting back."}],
  ["Blazing Star 'Kobold'", 2, 1.25, 0xB07CC8, {sci:"Liatris spicata 'Kobold'", zone:[3,9], bloom:["07-10","08-25"], foliage:0x4f7a3a, opt:{density:"tight", leafTex:"leaf:blades", spike:.95}, note:"Fuzzy lavender wands above grassy foliage; a butterfly magnet."}],
  ["Cardinal Flower 'Queen Victoria'", 3, 1.25, 0xD21F2B, {sci:"Lobelia cardinalis 'Queen Victoria'", sun:FP, bloom:["07-15","09-15"], foliage:0x5a2430, stem:0x4a1c28, opt:{density:"tight", spike:1.2}, note:"Scarlet spikes over burgundy foliage. Wants moist soil."}],
  ["Catmint 'Walker's Low'", 2.5, 3, 0x9C8FD6, {sci:"Nepeta × faassenii 'Walker's Low'", k:"catmint-walkers-low", sun:FP, zone:[3,8], bloom:["05-25","09-05"], foliage:0x8e9c7c, opt:{density:"loose"}, note:"Grey-green mound under a long haze of lavender-blue."}],
  ["Russian Sage 'Denim 'n Lace'", 2.7, 3, 0x8F86D8, {sci:"Salvia yangii 'Denim 'n Lace'", zone:[4,9], bloom:["07-10","09-30"], foliage:0xa3ae9c, stem:0xc8ccc0, winter:"standing", opt:{density:"loose", spike:1.3}, note:"Airy silver stems and a lavender-purple cloud from July to frost."}]
]);

/* P4 — daylilies */
group({model:"daylily", cat:"perennial", sci:"Hemerocallis", sun:FP, zone:[3,9], bloom:["06-25","08-10"], foliage:0x5c8238, flower2:0xD8D23A,
       note:"Arching strap leaves and trumpet flowers on wiry scapes through midsummer."}, [
  ["Daylily 'Stella de Oro'", 1.1, 1.5, 0xF0B91E, {k:"daylily-stella", bloom:["06-10","08-25"], flower2:0xE6A81E, note:"Low and golden, reblooming all summer."}],
  ["Daylily 'Chicago Apache'", 2.3, 2, 0xB3201E],
  ["Daylily 'Night Beacon'", 2.3, 2, 0x4A1F4F, {note:"Near-black purple with a chartreuse throat."}],
  ["Daylily 'Rosy Returns'", 1.2, 1.5, 0xE0708A, {bloom:["06-15","08-25"], flower2:0xE6C83C, note:"Rose-pink rebloomer with a yellow throat."}],
  ["Daylily 'Rocket City'", 3, 2, 0xF08A1C, {flower2:0xE2561C}],
  ["Daylily 'Sunday Gloves'", 2.25, 2, 0xF5F0E0, {flower2:0xE6D66A, note:"Near-white, fragrant flowers."}],
  ["Daylily 'Blazing Glory'", 2, 2, 0xF2C230, {flower2:0xB3201E, note:"Yellow with a red eye."}]
]);

/* P5 — tall clumps with flowers on top */
const TALL = {model:"tallclump", cat:"perennial", sun:FP, zone:[4,8], foliage:0x4a6a34};
group({...TALL, sci:"Monarda didyma", bloom:["07-01","08-20"], opt:{head:"shag"}, note:"Shaggy whorled flowers that hummingbirds work all day. Spreads into a colony."}, [
  ["Bee Balm 'Jacob Cline'", 4, 2.5, 0xD21F2B],
  ["Bee Balm 'Bubblegum Blast'", 2, 2.3, 0xE0468F],
  ["Bee Balm 'Grand Parade'", 1.25, 1.5, 0xB070C0],
  ["Bee Balm 'Sugar Buzz Grape Gumball'", 1.8, 2, 0xA8388A, {sci:"Monarda 'Grape Gumball'", note:"Vibrant magenta-purple flowers on a mid-height plant with good mildew resistance."}]
]);
group({...TALL, sci:"Phlox paniculata", bloom:["07-15","09-10"], opt:{head:"dome"}, note:"Big domed flower heads, fragrant in the evening, at the back of the border."}, [
  ["Garden Phlox 'David'", 3.5, 2.5, 0xF7F7F2],
  ["Garden Phlox 'Pink Lightning'", 2.3, 1.6, 0xE8609A, {flower2:0xF8ECF0, note:"Bright pink flowers, each with a white star at its centre."}],
  ["Garden Phlox 'Flame Purple'", 1.5, 1.25, 0x8A3AA8, {flower2:0xE6D0F0, bloom:["07-05","09-05"], note:"A dwarf that needs no staking: fragrant purple flowers with a pale eye."}],
  ["Garden Phlox 'Early Start Pink'", 1.4, 1.3, 0xE0508C, {bloom:["06-15","08-20"], note:"Flowers weeks ahead of other garden phlox: deep pink on a short, bushy plant."}],
  ["Garden Phlox 'Coral Creme Drop'", 1.8, 1.5, 0xF07868, {sci:"Phlox paniculata 'Ditomdre'", note:"Candy Store series. Coral-pink flowers on a compact, mildew-resistant plant."}],
  ["Garden Phlox 'Cotton Candy'", 1.8, 1.5, 0xF2B4CC, {sci:"Phlox paniculata 'Ditomfra'", note:"Candy Store series. Soft, clear pink flowers."}],
  ["Garden Phlox 'Grape Lollipop'", 1.8, 1.5, 0x9A3A96, {sci:"Phlox paniculata 'Ditomsur'", note:"Candy Store series. Purple-magenta flowers."}],
  ["Garden Phlox 'Olympus'", 2, 2, 0xC987B0, {foliage:0x4f7a3a, foliage2:0xF0ECD0, opt:{head:"dome", leaf:"lance"}, note:"Rosy-mauve flowers over cream-edged leaves."}]
]);
group(TALL, [
  ["Joe Pye Weed 'Baby Joe'", 2.5, 2.5, 0xB98AA8, {sci:"Eutrochium dubium 'Baby Joe'", zone:[4,9], bloom:["07-25","09-15"], winter:"standing", stem:0x6a3a4a, opt:{head:"corymb", headSize:.72, headDome:.3, sprays:7}, note:"Mauve-pink domes on purple stems; a compact Joe Pye."}],
  ["Sedum 'Autumn Joy'", 2, 2, [0xE8B4A8, 0xC0596B, 0x8F3F2E], {sci:"Hylotelephium 'Herbstfreude'", k:"sedum-autumn-joy", sun:FULL, zone:[3,9], bloom:["08-20","10-15"], foliage:0x7c9a6c, winter:"standing", opt:{head:"corymb", headSize:.58, headDome:.2, sprays:6, leaf:"fleshy"}, note:"Succulent clump; flat heads go from pale pink to rust and stand through winter."}],
  ["Showy Goldenrod", 3, 2, 0xE6B81E, {sci:"Solidago speciosa", sun:FULL, zone:[3,8], bloom:["08-10","09-30"], winter:"standing", opt:{head:"plume"}, note:"Dense golden plumes in late summer. A native that stays in a clump."}],
  ["Lily 'Tiny Heroes'", 1.3, 1, 0xEE7A1C, {sci:"Lilium (Asiatic)", sun:FULL, zone:[3,8], bloom:["06-20","07-15"], flower2:0xC8501C, opt:{head:"trumpet", headSize:.38, truss:3, lift:1, recurve:.6}, note:"A dwarf Asiatic lily with up-facing orange flowers."}],
  ["Lily 'Pink Stargazer'", 3, 1.25, 0xE0508A, {sci:"Lilium (Oriental)", sun:FULL, bloom:["07-20","08-15"], flower2:0xF6E0E8, opt:{head:"trumpet", headSize:.62, truss:4, lift:.95, recurve:1.3}, note:"Big, fragrant, pink Oriental lily."}],
  ["Lily 'Red Velvet'", 3.5, 1.25, 0x8F1420, {sci:"Lilium (Asiatic)", sun:FULL, zone:[3,8], bloom:["07-01","07-25"], flower2:0x5a0c14, opt:{head:"trumpet", headSize:.55, truss:5, recurve:1.2}, note:"Deep velvet red on tall stems."}]
]);

/* P6 — globes on stalks */
const ALL = {model:"allium", cat:"perennial", sci:"Allium", sun:FULL, zone:[4,8], bloom:["07-15","08-25"], foliage:0x5a8a45, flower2:0x6a8a4a,
             winter:"standing", note:"Globes of tiny flowers on bare stalks over a tidy clump of strap leaves."};
group(ALL, [
  ["Allium 'Millenium'", 1.5, 1.25, 0xB565B0],
  ["Allium 'Summer Beauty'", 1.6, 1.5, 0xD8A0CC],
  ["Allium 'Serendipity'", 1.5, 1.25, 0x8A3F9A, {foliage:0x6a8f80, note:"Deep purple globes over blue-green leaves."}],
  ["Nodding Pink Onion", 1.25, 1, 0xE6B4CE, {sci:"Allium cernuum", zone:[3,8], bloom:["06-25","07-30"], opt:{form:"nod"}, note:"A prairie native whose pink globes hang from a crook in the stalk."}],
  ["Gas Plant", 3, 2.5, 0xF4F2EC, {sci:"Dictamnus albus", zone:[3,8], bloom:["06-01","06-28"], foliage:0x3f6a34, opt:{form:"spire"}, note:"Glossy, lemon-scented foliage and white spires in June. Slow, then lives for decades."}],
  ["Masterwort 'Star of Fire'", 2, 1.5, 0x8F1F2E, {sci:"Astrantia major 'Star of Fire'", sun:PS, bloom:["06-10","08-10"], foliage:0x3f6a34, flower2:0xD88A94, winter:"dormant", opt:{form:"pincushion", headSize:.15}, note:"Dark red pincushion flowers on wiry stems for part shade."}]
]);

/* P7 — peonies and bushy perennials */
const PEO = {model:"peony", cat:"perennial", sci:"Paeonia lactiflora", sun:FULL, zone:[3,8], bloom:["06-01","06-22"], foliage:0x3c5f2e, fall:0x8a3b2c,
             stem:0x5a6a3a, note:"Big, fragrant flowers in June on a shrub-sized mound that lives for decades."};
group(PEO, [
  ["Peony 'Sarah Bernhardt'", 3, 3, 0xF0A9C2, {k:"peony-sarah-bernhardt"}],
  ["Peony 'Karl Rosenfield'", 3, 3, 0xB01E3A],
  ["Peony 'Coral Charm'", 3, 3, 0xF47C6A, {flower2:0xE8B83A, opt:{semi:true}, bloom:["05-25","06-15"]}],
  ["Itoh Peony 'Scrumdiddlyumptious'", 2.5, 3, 0xF2E0A0, {sci:"Paeonia (Itoh hybrid)", zone:[4,9], flower2:0xD8A030, opt:{semi:true}, note:"Cream-yellow flowers blushed pink on a sturdy, self-supporting plant."}]
]);
group({...PEO, sci:"Baptisia", zone:[4,9], bloom:["05-28","06-25"], foliage:0x6f8f7a, fall:null, winter:"standing",
       opt:{head:"spike", leafTex:"leaf:small"}, note:"Lupine-like spikes over a blue-green, shrub-like clump that never needs staking."}, [
  ["False Indigo 'Blueberry Sundae'", 3, 3, 0x5A5FC0],
  ["False Indigo 'Lemon Meringue'", 3, 3, 0xF0DC5A, {stem:0x4a4a44}],
  ["False Indigo 'Vanilla Cream'", 2.75, 3, CREAM]
]);

/* P8 — astilbes and ferns */
group({model:"astilbe", cat:"perennial", sci:"Astilbe", sun:PS, zone:[4,8], bloom:["06-25","07-30"], foliage:0x3f6a34, winter:"standing",
       note:"Feathery plumes over ferny foliage. Needs steady moisture."}, [
  ["Astilbe 'Fanal'", 1.75, 1.5, 0xB01E2E, {foliage:0x4a4a2e, note:"Blood-red plumes over bronze foliage."}],
  ["Astilbe 'Deutschland'", 1.75, 1.5, 0xF6F6F0, {k:"astilbe-deutschland-white"}],
  ["Astilbe 'Visions in Pink'", 1.5, 1.5, 0xF0A9C8, {sci:"Astilbe chinensis 'Visions in Pink'"}],
  ["Astilbe 'Visions'", 1.25, 1.5, 0xC2378A, {sci:"Astilbe chinensis 'Visions'"}],
  ["Astilbe 'Younique Salmon'", 1.5, 1.5, 0xF4957A],
  ["Ostrich Fern", 3.5, 3, null, {sci:"Matteuccia struthiopteris", k:"ostrich-fern", zone:[3,7], foliage:0x4f8a3c, winter:"dormant", opt:{plumes:false}, note:"Tall shuttlecocks of fresh green fronds. Spreads by runners in moist shade."}]
]);

/* P9 — ruffled mounds with wiry flower stems */
group({model:"heuchera", cat:"perennial", sci:"Heuchera", sun:PS, zone:[4,9], bloom:["06-05","07-20"], foliage:0x4a2530, stem:0x6a4038, winter:"evergreen",
       symbol:"foliage", note:"Grown for its foliage: a low mound of ruffled leaves with airy flower wands above."}, [
  ["Coral Bells 'Palace Purple'", 1.7, 1.5, 0xF0E6DC, {foliage:0x4a2530}],
  ["Coral Bells 'Obsidian'", 1.6, 1.3, 0xF0E6DC, {foliage:0x1e1418, note:"The darkest: glossy, near-black leaves."}],
  ["Coral Bells 'Lime Marmalade'", 1.3, 1.5, 0xF4F4EA, {foliage:0xB6D24A}],
  ["Coral Bells 'Caramel'", 1.4, 1.6, 0xF2E0D0, {sci:"Heuchera villosa 'Caramel'", foliage:0xD49A4A}],
  ["Coral Bells 'Forever Red'", 1.2, 1.2, 0xF4F0E8, {foliage:0x9a1f28}],
  ["Coral Bells 'Black Forest Cake'", 1.2, 1.2, 0xC82840, {foliage:0x2a1a1c, note:"Dark chocolate leaves with cherry-red flowers above them."}],
  ["Coral Bells 'Primo Black Pearl'", 1, 1.7, 0xF0E0E4, {foliage:0x161014, sun:ANY, note:"Jet-black, scalloped leaves with rosy undersides that hold their colour in full sun."}],
  ["Coral Bells 'Sugar Plum'", 1.5, 1.3, 0xE88AB0, {foliage:0x6a3a5a, foliage2:0xB8B0C0, opt:{silver:true}, note:"Plum leaves frosted with silver; pink flowers."}]
]);
group({model:"columbine", cat:"perennial", sci:"Aquilegia", sun:FP, zone:[3,9], bloom:["05-15","06-20"], foliage:0x6f8f6a,
       opt:{mound:.55}, note:"Spurred, two-tone flowers nodding over lacy blue-green foliage in late spring."}, [
  ["Columbine 'Earlybird Blue White'", 1, 1, 0x4A63C8, {flower2:0xF4F4F0}],
  ["Columbine 'Earlybird Red White'", 1, 1, 0xB8202A, {flower2:0xF4F4F0}],
  ["Columbine 'Earlybird Yellow'", 1, 1, 0xF2D23A, {flower2:0xF6E680}],
  ["Bleeding Heart 'Amore Titanium'", 1, 1.25, 0xF4F2EE, {sci:"Dicentra 'Amore Titanium'", sun:PS, bloom:["05-10","07-30"], foliage:0x7f9a94, flower2:0xE8E0E0, opt:{wand:"hearts", mound:.62}, note:"White hearts on arching stems over blue-grey ferny leaves."}]
]);

/* P10 — cushions dotted with flowers */
const CUSH = {model:"cushion", cat:"perennial", sun:FP, zone:[4,8], foliage:0x4f7a3a};
group(CUSH, [
  ["Geranium 'Rozanne'", 1.5, 2.5, 0x6F6AD8, {sci:"Geranium 'Gerwat'", zone:[5,8], bloom:["06-01","09-30"], flower2:0xF4F2F6, opt:{whorl:"-lobed", leaf:.15, mound:.85, flowerSize:.19, cover:.3, flowerTex:"flower:cranesbill", stand:.12, cup:-.15}, note:"Violet-blue flowers with a white eye from June to frost."}],
  ["Aster 'Purple Dome'", 1.5, 2.5, 0x6A3FB0, {sci:"Symphyotrichum novae-angliae 'Purple Dome'", sun:FULL, bloom:["08-25","10-10"], flower2:0xE8C23A, opt:{flower:"daisy", flowerTex:"flower:daisy-fine", flowerSize:.16, cover:1.6, whorl:"-fine", leaf:.13}, note:"A tight dome that disappears under purple daisies in September."}],
  ["Mum 'Clara Curtis'", 2, 2.5, 0xEE8FB4, {sci:"Chrysanthemum × rubellum 'Clara Curtis'", sun:FULL, bloom:["08-20","10-05"], flower2:0xE8C23A, opt:{flower:"daisy", flowerSize:.21, cover:.6, whorl:"-lobed", leaf:.14, stand:.08}, note:"A hardy garden mum with single pink daisies."}],
  ["Dianthus 'Electric Red'", .8, 1, 0xD21F2B, {sci:"Dianthus 'Electric Red'", sun:FULL, bloom:["05-25","07-15"], foliage:0x7f9a94, flower2:0xB01828, winter:"evergreen", opt:{tuft:true, mound:.72, flowerSize:.13, cover:.5, stand:.12, flowerTex:"flower:pink"}, note:"Clove-scented red flowers over a blue-grey cushion."}],
  ["Coreopsis 'Moonbeam'", 1.5, 1.75, 0xF2E68A, {sci:"Coreopsis verticillata 'Moonbeam'", sun:FULL, zone:[3,9], bloom:["06-15","09-10"], flower2:0xE8C84A, opt:{whorl:"-fine", leaf:.12, flowerSize:.12, cover:.45, stand:.07, flower:"daisy", flowerTex:"flower:daisy8"}, note:"Pale yellow stars all summer over thread-fine foliage."}],
  ["Baby's Breath 'Summer Sparkles'", 2.5, 3, 0xF7F7F2, {sci:"Gypsophila paniculata 'Summer Sparkles'", sun:FULL, zone:[3,9], bloom:["06-20","08-15"], foliage:0x7f9a8a, flower2:0xF7F7F2, opt:{cloud:true, mound:.55, whorl:"-fine", leaf:.2}, note:"A cloud of tiny white flowers."}],
  ["Bellflower 'Rapido Blue'", .5, 1, 0x5A5AC8, {sci:"Campanula carpatica 'Rapido Blue'", zone:[3,8], bloom:["06-01","08-10"], flower2:0x7a7ad8, opt:{whorl:"-round", leaf:.09, mound:.8, flowerSize:.13, cover:.6, stand:.06, cup:-.5, flowerTex:"flower:cup"}, note:"Up-facing violet-blue bells on a low mound."}],
  ["Balloon Flower 'Astra Blue'", .7, .8, 0x5A5AC8, {sci:"Platycodon grandiflorus 'Astra Blue'", zone:[3,8], bloom:["06-20","08-20"], flower2:0x7a7ad8, opt:{leaf:.12, mound:.75, flowerSize:.21, cover:.4, stand:.1, cup:-.15, flowerTex:"flower:balloon", buds:true}, note:"Puffed buds pop open into wide, starry violet-blue flowers on a dwarf plant. Late to emerge in spring."}]
]);

/* P11 — groundcover mats */
const MAT = {model:"mat", cat:"groundcover", sun:FULL, zone:[3,9], foliage:0x4d7a4a, winter:"evergreen"};
group({...MAT, sci:"Sedum", opt:{whorl:"-spoon", leaf:.075}, symbol:"foliage", note:"A succulent carpet for hot, dry edges and between stones."}, [
  ["Sedum 'Angelina'", .4, 1.75, null, {sci:"Sedum rupestre 'Angelina'", zone:[5,8], opt:{needle:true, whorl:"-fine", leaf:.09}, foliage:0xD8C83A, fall:0xD88A2A, note:"Needle-like gold foliage that turns orange in fall."}],
  ["Sedum 'Bronze Carpet'", .3, 1.5, 0xE0708A, {sci:"Sedum spurium 'Bronze Carpet'", bloom:["06-25","08-05"], foliage:0x6a2a30, opt:{whorl:"-round", leaf:.07, cover:.22, flowerTex:"flower:star", flowerSize:.075}}],
  ["Sedum 'Blue Spruce'", .5, 1.5, 0xE6C83A, {sci:"Sedum reflexum 'Blue Spruce'", bloom:["06-20","07-25"], foliage:0x7fa3a8, opt:{needle:true, whorl:"-fine", leaf:.1, cover:.06, flowerTex:"flower:star", flowerSize:.075}}],
  ["Sedum kamtschaticum 'Variegatum'", .4, 1.25, 0xE6B81E, {bloom:["06-10","07-20"], foliage:0x7f9a5a, foliage2:0xF0E8C0, opt:{whorl:"-spoon+edge", leaf:.1, cover:.16, flowerTex:"flower:star", flowerSize:.08}, note:"Green leaves edged in cream, with yellow stars in early summer."}]
]);
group({...MAT, sci:"Phlox subulata", opt:{whorl:"-fine", leaf:.075, cover:1.35, flowerSize:.09, mound:.85}, sun:FP, bloom:["05-01","05-28"], flower2:0x6a4a8a, note:"A needle-leaved mat that disappears under flowers in May."}, [
  ["Creeping Phlox 'Emerald Blue'", .5, 2, 0x8FA2E6, {k:"creeping-phlox"}],
  ["Creeping Phlox 'Scarlet Flame'", .5, 2, 0xD21F4A, {flower2:0x8a1430}],
  ["Creeping Phlox 'White Delight'", .5, 2, 0xF6F6F2, {flower2:0xE8E0B0}],
  ["Creeping Phlox 'Candy Stripe'", .5, 2, 0xF6E6EE, {flower2:0xE0508A, note:"White flowers striped in pink."}]
]);
group(MAT, [
  ["Bugleweed 'Black Scallop'", .4, 1.5, 0x4A4FC0, {sci:"Ajuga reptans 'Black Scallop'", sun:PS, zone:[4,9], bloom:["05-10","06-10"], foliage:0x2a1c24, symbol:"foliage", opt:{whorl:"-round", leaf:.16, mound:.45, spikes:true}, note:"Glossy near-black leaves with short blue spikes in spring. For shade."}],
  ["Dead Nettle 'Purple Dragon'", .6, 1.75, 0xB050B0, {sci:"Lamium maculatum 'Purple Dragon'", sun:PS, zone:[4,8], bloom:["05-15","07-15"], foliage:0xB8C4B8, foliage2:0x4f7a4a, symbol:"foliage", winter:"dormant", opt:{whorl:"+edge", leaf:.13, cover:.14, flowerTex:"flower:lips", flowerSize:.16}, note:"Silver leaves edged in green; purple flowers. Lights up dry shade."}],
  ["Periwinkle 'Bowles'", .5, 2, 0x6F6AD8, {sci:"Vinca minor 'Bowles'", sun:PS, zone:[4,8], bloom:["05-01","06-01"], foliage:0x2f5a2e, flower2:0xF0F0F6, opt:{leaf:.12, cover:.13, flowerTex:"flower:funnel", flowerSize:.11}, note:"Glossy evergreen trailer with violet-blue flowers in spring."}],
  ["Creeping Thyme", .25, 1.5, 0xC77FC0, {sci:"Thymus serpyllum", k:"creeping-thyme", zone:[4,9], bloom:["06-05","07-15"], foliage:0x5d7a4a, flower2:0xC77FC0, opt:{whorl:"-box", leaf:.055, cover:1.3, flowerTex:"flower:phlox", flowerSize:.1}, note:"A flat, fragrant carpet for bed edges and between stones."}]
]);

/* P12, P13 — grasses */
group({model:"grass", cat:"grass", sun:FULL, zone:[4,9], foliage:0x6f8f45, winter:"standing", bloomLabel:"Plumes"}, [
  ["Feather Reed Grass 'Karl Foerster'", 5, 2, 0xD9C08A, {sci:"Calamagrostis × acutiflora 'Karl Foerster'", k:"karl-foerster", sun:FP, bloom:["06-20","10-15"], fall:0xcfae6a, opt:{form:"reed", foliage:.58, plume:.24}, note:"A narrow vertical accent. Wheat-coloured plumes from June that stand all winter."}],
  ["Feather Reed Grass 'Overdam'", 3.5, 1.75, 0xD9B8A0, {sci:"Calamagrostis × acutiflora 'Overdam'", sun:FP, bloom:["06-20","10-15"], foliage2:0xE8E6C0, opt:{form:"reed", stripe:true, foliage:.6, plume:.24}, note:"Cream-striped blades under pinkish plumes."}],
  ["Switchgrass 'Heavy Metal'", 4.5, 2, 0xC8B8A0, {sci:"Panicum virgatum 'Heavy Metal'", bloom:["08-01","10-15"], foliage:0x7f9aa0, fall:0xD8B84A, opt:{form:"panic", foliage:.74, plume:.34}, note:"Stiffly upright, metallic-blue blades with an airy haze of seedheads."}],
  ["Switchgrass 'Shenandoah'", 3.5, 2, 0xC88A8A, {sci:"Panicum virgatum 'Shenandoah'", bloom:["08-01","10-15"], foliage:0x6f7f4a, fall:0xA8282E, opt:{form:"panic", foliage:.74, plume:.34}, note:"Green blades that turn wine-red from the tips by midsummer."}],
  ["Little Bluestem 'Blue Heaven'", 3.5, 1.75, 0xD8C8B4, {sci:"Schizachyrium scoparium 'Blue Heaven'", k:"little-bluestem", zone:[3,9], bloom:["08-15","10-15"], foliage:0x7fa0a8, fall:0xB5562F, opt:{form:"stem", foliage:.76, plume:.2}, note:"Native prairie grass: blue in summer, copper and burgundy from fall through winter."}]
]);
group({model:"fountain", cat:"grass", sun:FULL, zone:[5,9], foliage:0x5f8a45, winter:"standing", bloomLabel:"Plumes", opt:{form:"fan", foliage:.74, plume:.2}}, [
  ["Maiden Grass 'Graziella'", 5.5, 3.5, 0xE6DCCB, {sci:"Miscanthus sinensis 'Graziella'", bloom:["08-20","10-20"], fall:0xC88A3A, note:"A fine-textured fountain with silvery plumes held well above the leaves."}],
  ["Maiden Grass 'Morning Light'", 5, 3.5, 0xD8C0B0, {sci:"Miscanthus sinensis 'Morning Light'", bloom:["09-10","10-20"], foliage:0x7f9a6a, foliage2:0xE6EAD8, opt:{stripe:true}, note:"Narrow, white-edged blades that shimmer silver."}],
  ["Maiden Grass 'Flame'", 4.5, 3, 0xE6DCCB, {sci:"Miscanthus 'Purpurascens'", zone:[4,9], bloom:["08-10","10-20"], fall:0xC8401E, note:"The hardiest maiden grass; flaming orange-red in fall."}],
  ["Golden Hakone Grass", 1.25, 2, null, {sci:"Hakonechloa macra 'Aureola'", sun:PS, foliage:0xC8C83A, foliage2:0x6f9a3a, winter:"dormant", opt:{form:"sweep", foliage:1, stripe:true}, note:"A cascading gold-striped grass for shade."}],
  ["Blue Fescue 'Elijah Blue'", .9, .9, 0xC8B88A, {sci:"Festuca glauca 'Elijah Blue'", zone:[4,8], bloom:["06-10","07-20"], foliage:0x8fb0c0, winter:"evergreen", opt:{form:"tuft", foliage:.72, plume:.22}, note:"A tidy, silver-blue tuft."}]
]);

/* P14 — irises */
group({model:"iris", cat:"perennial", sci:"Iris", sun:FP, zone:[3,8], bloom:["05-25","06-20"], foliage:0x4d7740, flower2:0xE6D66A, fall:0xb9923c,
       note:"Upright sword leaves with flag flowers for three weeks in early summer."}, [
  ["Siberian Iris 'Caesar's Brother'", 3, 2, 0x3D2F8F, {sci:"Iris sibirica 'Caesar's Brother'", k:"iris-caesars-brother"}],
  ["Blue Flag Iris", 2.5, 2, 0x5A63C8, {sci:"Iris versicolor", zone:[3,9], note:"A native iris for wet ground and pond edges."}],
  ["Bearded Iris", 2.5, 1.5, 0x8A6AC8, {sci:"Iris × germanica", sun:FULL, zone:[3,9], foliage:0x7f9a8a, opt:{bearded:true, flowerSize:.42, foliage:.6}, note:"Broad grey-green fans and big ruffled flowers. Comes in every colour; this one stands in for them."}]
]);

/* ------------------------------------------------------- more coneflowers and daisies */
group(ECH, [
  ["Coneflower 'PowWow White'", 1.75, 1.5, 0xF7F5EE, {sci:"Echinacea purpurea 'PowWow White'", zone:[4,9], flower2:0xD8A030, opt:{droop:.2}, note:"Broad white petals round a golden cone, on a compact plant that branches well and blooms long."}],
  ["Coneflower 'Sombrero Lemon Yellow'", 1.75, 1.75, 0xF6DC3A, {zone:[4,9], sci:"Echinacea 'Balsomemyim'", flower2:0xB07A2A, opt:{droop:.2}, note:"Clear lemon yellow flowers in quantity on sturdy, well-branched stems."}],
  ["Coneflower 'Sombrero Adobe Orange'", 1.6, 1.75, 0xF0641E, {zone:[4,9], sci:"Echinacea 'Balsomador'", flower2:0x8a3a14, opt:{droop:.2}, note:"Bright, unfading orange on sturdy stems."}],
  ["Coneflower 'Sombrero Sangrita'", 2, 1.75, 0xC8281E, {zone:[4,9], sci:"Echinacea 'Balsomanita'", flower2:0x6a2010, opt:{droop:.2}, note:"Deep red with a hint of orange, on sturdy stems."}],
  ["Coneflower 'Color Coded Frankly Scarlet'", 2.25, 1.7, 0xD82A20, {sci:"Echinacea 'Frankly Scarlet'", flower2:0x8a3214, opt:{droop:.12}, note:"Vivid scarlet-orange flowers that hold their colour, on a full, basal-branching plant."}]
]);
group({...ECH, sci:"Rudbeckia", zone:[5,9], bloom:["07-10","10-01"], foliage:0x5f7a4a, flower2:0x2a1a10, opt:{droop:.12, tall:.8, eye:.24, rays:13}}, [
  ["Black-eyed Susan 'American Gold Rush'", 2.1, 3.3, 0xF6BC10, {sci:"Rudbeckia 'American Gold Rush'", zone:[4,9], opt:{leaf:"lance", droop:.08, flowerSize:.26}, note:"Perennial Plant of the Year 2023. Gold daisies for months over narrow, hairy leaves that shrug off leaf spot."}]
]);
group({...ECH, sci:"Leucanthemum × superbum", zone:[5,9], bloom:["06-20","09-01"], foliage:0x2f5a2e, flower2:0xE0B428, winter:"dormant"}, [
  ["Shasta Daisy 'Banana Cream II'", 1.75, 1.75, [0xF6E45A, 0xF6EEA0, 0xF8F6E6], {sci:"Leucanthemum × superbum 'Banana Cream II'", opt:{droop:0, leaf:"daisy", rays:20, rings:2, eye:.3, tall:.45}, note:"Lemon buds open butter yellow and age to creamy white, all on the plant at once."}]
]);
group({...ECH, opt:{droop:.08, leaf:"lance", tall:.5}}, [
  ["False Sunflower 'Tuscan Gold'", 2.75, 2, 0xF2AE10, {sci:"Heliopsis helianthoides 'Inhelsodor'", sun:FULL, zone:[4,9], flower2:0xB87A10, bloom:["06-25","09-10"], note:"Golden yellow daisies all summer on a sturdy native that needs no staking."}]
]);

/* -------------------------------------------------- hardy hibiscus, anemones, spires */
const HIB = {model:"hibiscus", cat:"perennial", sci:"Hibiscus", sun:FULL, zone:[4,9], bloom:["07-25","09-25"], foliage:0x3a5a30, stem:0x5a5a34, flower2:0xB0102E, winter:"dormant",
             note:"Dinner-plate flowers from midsummer into fall. Dies to the ground in winter and comes up late, then grows to the size of a shrub."};
group(HIB, [
  ["Hardy Hibiscus 'Berry Awesome'", 4, 4.5, 0xC878C0, {note:"Seven-inch ruffled lavender-pink flowers with a cherry red eye. Dies back in winter and comes up late."}],
  ["Hardy Hibiscus 'Cherry Choco Latte'", 4, 4.2, 0xF2BCCE, {foliage:0x46402c, flower2:0xC01440, note:"White flowers veined and edged in pink round a deep red eye, eight or nine inches across, over bronze-green leaves."}],
  ["Hardy Hibiscus 'Evening Rose'", 4, 4.5, 0xD8287A, {foliage:0x2e1f24, flower2:0x9a0a3a, note:"Hot pink flowers up to eight inches across on near-black foliage."}],
  ["Hardy Hibiscus 'Holy Grail'", 4.25, 4.75, 0xB01222, {foliage:0x2a1a20, flower2:0x6a0814, note:"Deep red, nine-inch flowers on near-black foliage."}],
  ["Hardy Hibiscus 'French Vanilla'", 4, 4, 0xF6ECC4, {foliage:0x46633a, flower2:0xC01A30, note:"Custard yellow buds open to creamy, ruffled eight-inch flowers with a red eye."}],
  ["Hardy Hibiscus 'Perfect Storm'", 3, 4.5, 0xF6E4E6, {foliage:0x2e1c28, flower2:0xB81038, note:"A compact one: white to pale pink flowers with a red eye that rays outward, over dark maple-shaped leaves."}],
  ["Hardy Hibiscus 'Valentine's Crush'", 5, 3.7, 0xD0102A, {foliage:0x3c4a30, flower2:0x8a0a1c, note:"True red, overlapping petals in flowers seven or eight inches wide."}]
]);
const ANE = {model:"anemone", cat:"perennial", sci:"Anemone × hybrida", sun:FP, zone:[4,8], bloom:["08-15","10-10"], foliage:0x3f6a38, flower2:0xE8B428, winter:"dormant",
             note:"Flowers dance on wiry stems in late summer and fall, over a mound of lobed leaves. Likes moist soil and afternoon shade."};
group(ANE, [
  ["Japanese Anemone 'Honorine Jobert'", 3.5, 2.5, 0xF8F7F2, {sci:"Anemone × hybrida 'Honorine Jobert'", opt:{flowerSize:.24, mound:.42}, note:"The heirloom white, in gardens since 1858: pure, rounded flowers with gold stamens, high above the leaves."}],
  ["Japanese Anemone 'Curtain Call Deep Rose'", 1.6, 1.75, 0xDA4A98, {sci:"Anemone 'Curtain Call Deep Rose'", opt:{double:true, flowerSize:.2}, note:"Semi-double deep rose flowers on a compact plant that needs no staking."}],
  ["Japanese Anemone 'Fall in Love Sweetly'", 2, 2.2, 0xD66CA4, {sci:"Anemone 'Fall in Love Sweetly'", opt:{double:true, flowerSize:.22}, note:"Large, semi-double rose-pink flowers in late summer and fall."}]
]);
const SPR = {model:"spires", cat:"perennial", sun:FP, zone:[4,8], bloom:["06-05","07-10"], foliage:0x4a7436, winter:"dormant"};
group(SPR, [
  ["Foxglove 'Candy Mountain'", 3.8, 1.75, 0xD85A94, {zone:[4,9], sci:"Digitalis purpurea 'Candy Mountain'", flower2:0xF4D8E0, opt:{form:"bells"}, note:"Thick spires of rosy pink bells that face up and out, so the freckles inside show. Poisonous if eaten."}],
  ["Foxglove 'Dalmatian Purple'", 2.4, 1.35, 0xA048A8, {zone:[4,9], sci:"Digitalis purpurea 'Dalmatian Purple'", flower2:0xF0DCEE, opt:{form:"bells"}, note:"Lavender-purple bells with a freckled white throat, on a short plant that flowers in its first year. Poisonous if eaten."}],
  ["Lupine 'Westcountry Red Rum'", 2.75, 2, 0xC81C3E, {zone:[3,9], sci:"Lupinus polyphyllus 'Red Rum'", flower2:0xE04058, foliage:0x4f8038, opt:{form:"peas"}, note:"Dense, deep red spires over leaves like open hands. Likes cool summers and soil that drains."}]
]);
group({...SPR, model:"thistle", sun:FULL, zone:[3,8], bloom:["07-01","08-25"], winter:"standing"}, [
  ["Globe Thistle 'Blue Glow'", 3.75, 2.25, 0x6878CC, {sci:"Echinops bannaticus 'Blue Glow'", foliage:0x6f8a6c, stem:0x9aa898, opt:{head:"burr", headSize:.2}, note:"Steel blue balls on silver stems above thistle leaves. Bees love them, deer do not, and they dry well."}],
  ["Sea Holly 'Blue Glitter'", 2.9, 1.75, 0x6a84c0, {sci:"Eryngium planum 'Blue Glitter'", zone:[4,8], foliage:0x5f8068, stem:0x6a78b8, opt:{head:"ruff", headSize:.17}, note:"Swarms of small, spiny blue cones on steel blue stems. Thrives in heat and poor, dry soil."}]
]);
group({model:"lavender", cat:"perennial", sci:"Lavandula", sun:FULL, zone:[4,8], foliage:0x7a9678, winter:"evergreen", winterFoliage:0x8a9488}, [
  ["Lavender 'Phenomenal'", 2.1, 2.9, 0x7A68C4, {zone:[4,9], sci:"Lavandula × intermedia 'Niko'", bloom:["06-25","08-20"], opt:{spike:.28}, note:"The one to try in the cold: proven through harsh winters and humid summers, with tall lavender-purple wands. Needs sharp drainage."}],
  ["Lavender 'Sweet Romance'", 1.25, 1.35, 0x6250BC, {sci:"Lavandula angustifolia 'Kerlavangem'", zone:[5,9], bloom:["06-15","08-25"], foliage:0x6f9070, note:"A compact English lavender with a long season of rich purple flowers. Needs sharp drainage."}]
]);

/* --------------------------------------------------------------- more spikes */
group(SAL, [
  ["Salvia 'Pink Profusion'", 1.25, 1.5, 0xE07AA8, {sci:"Salvia nemorosa 'Pink Profusion'", zone:[3,8], bloom:["05-28","08-01"], note:"Rose pink spikes in such numbers that they hide the leaves, and again after a trim."}],
  ["Salvia 'Violet Profusion'", 1.25, 1.5, 0x5A3EB0, {sci:"Salvia nemorosa 'Violet Profusion'", zone:[3,8], bloom:["05-28","08-01"], note:"Violet-blue spikes packed onto a low, wide plant."}],
  ["Salvia 'Color Spires Pink Dawn'", 1.9, 1.9, 0xD890C4, {sci:"Salvia 'Pink Dawn'", zone:[3,8], note:"Soft pink spikes that open from darker calyces; bushy, and quick to rebloom when cut back."}],
  ["Salvia 'Color Spires Crystal Blue'", 1.75, 1.9, 0x8AACE4, {sci:"Salvia nemorosa 'Crystal Blue'", zone:[3,8], note:"The first perennial salvia in true sky blue."}],
  ["Salvia 'Color Spires Violet Riot'", 1.9, 1.9, 0x5238A8, {sci:"Salvia nemorosa 'Violet Riot'", zone:[3,8], note:"Thick, violet-blue spikes on a full, wide mound."}],
  ["Speedwell 'Magic Show Pink Potion'", 1.4, 1.5, 0xDC6CB0, {sci:"Veronica 'Pink Potion'", bloom:["06-10","08-01"], foliage:0x4a7436, opt:{density:"tight", spike:.62}, note:"Slim, baby pink candles from early summer over a tidy mat of glossy leaves."}],
  ["Hummingbird Mint 'Mango Tango'", 1.4, 1.6, 0xEE8460, {sci:"Agastache 'Mango Tango'", zone:[6,9], bloom:["06-25","10-01"], foliage:0x7f9a78, stem:0xa06a5a, opt:{density:"loose"}, note:"Bright orange tubes with rosy calyces on airy stems, all summer. Hummingbirds work it constantly. Needs good drainage."}],
  ["Catmint 'Cat's Pajamas'", 1.15, 1.6, 0x6A64C8, {sci:"Nepeta 'Cat's Pajamas'", sun:FP, zone:[3,8], bloom:["05-20","08-25"], foliage:0x7f9878, stem:0x6a5a80, opt:{density:"loose"}, note:"Flowers from the ground to the tips two or three weeks before other catmints, and never splits open."}],
  ["Catmint 'Cat's Meow'", 1.6, 2.5, 0x7C74D0, {sci:"Nepeta × faassenii 'Cat's Meow'", sun:FP, zone:[3,8], bloom:["05-28","09-05"], foliage:0x8a9c80, opt:{density:"loose"}, note:"A dense, upright mound that stays tidy, hidden in violet-blue for months."}]
]);

/* ------------------------------------------------------------ more tall clumps */
group({...TALL, sci:"Monarda didyma", zone:[4,9], bloom:["07-01","08-20"], opt:{head:"shag"}, note:"A dwarf bee balm, no taller than a foot, with good mildew resistance."}, [
  ["Bee Balm 'Pardon My Lavender'", 1.35, 1.2, 0xB088D8, {zone:[4,8], sci:"Monarda 'Pardon My Lavender'", note:"Lavender, shaggy flowers on a foot-high plant with good mildew resistance."}],
  ["Bee Balm 'Pardon My Pink'", .95, 1.2, 0xE0589A, {zone:[4,8], sci:"Monarda 'Pardon My Pink'", note:"Fuchsia pink, shaggy flowers on a foot-high plant with good mildew resistance."}],
  ["Bee Balm 'Pardon My Purple'", .95, 1.2, 0xA02C90, {zone:[4,8], sci:"Monarda 'Pardon My Purple'", note:"Fuchsia purple, shaggy flowers on a foot-high plant with good mildew resistance."}]
]);
group({...TALL, sci:"Phlox paniculata", zone:[3,8], bloom:["07-15","09-10"], opt:{head:"dome"}}, [
  ["Garden Phlox 'Luminary Ultraviolet'", 2.6, 2.75, 0xA0389A, {sci:"Phlox paniculata 'Ultraviolet'", foliage:0x35582c, note:"Dark magenta-purple domes over very dark, mildew-resistant leaves."}],
  ["Garden Phlox 'Luminary Backlight'", 2.6, 2, 0xF8F8F4, {sci:"Phlox paniculata 'Backlight'", foliage:0x35582c, note:"Pure white domes over very dark, mildew-resistant leaves."}],
  ["Garden Phlox 'Luminary Opalescence'", 2.6, 2.2, 0xE8A0D0, {sci:"Phlox paniculata 'Opalescence'", flower2:0xE07AA4, foliage:0x35582c, note:"Light pink domes, each flower with a darker pink eye, over mildew-resistant leaves."}]
]);
group({...TALL, sci:"Phlox", zone:[4,8], bloom:["06-10","08-25"], foliage:0x3f6e34, opt:{head:"dome", headSize:.46}}, [
  ["Phlox 'Opening Act White'", 1.9, 1.7, 0xF8F8F4, {note:"Flowers a month before garden phlox and again through summer, on glossy leaves that stay clean."}],
  ["Phlox 'Opening Act Pink-a-Dot'", 1.75, 2.5, 0xE8D0E6, {flower2:0xC83A8A, note:"Light pink with a dark pink eye, a month before garden phlox, on glossy leaves that stay clean."}],
  ["Phlox 'Cloudburst'", 2.3, 3.3, 0xC440BC, {flower2:0x8A1E84, note:"A cloud of light lavender-purple flowers with pink eyes that covers the plant for weeks."}]
]);
group(TALL, [
  ["Joe Pye Weed 'Little Joe'", 3.75, 2.75, 0xC08AAE, {sci:"Eutrochium dubium 'Little Joe'", zone:[3,9], bloom:["08-01","09-20"], winter:"standing", stem:0x6a3a4a, opt:{head:"corymb", headSize:.72, headDome:.3, sprays:7}, note:"The knee-to-chest-high Joe Pye: dusky lavender-pink domes covered in butterflies."}],
  ["Blue Star 'Storm Cloud'", 2.25, 3.25, 0xB4C6EC, {sci:"Amsonia tabernaemontana 'Storm Cloud'", zone:[4,9], bloom:["05-15","06-12"], foliage:0x3a5c38, stem:0x22201e, fall:0xd8b83a, winter:"dormant", opt:{head:"dome", headTex:"flower:stars", headSize:.5}, note:"Clusters of periwinkle-blue stars on near-black spring stems. A wide, long-lived native clump, gold in fall."}],
  ["Jacob's Ladder 'Heaven Scent'", 1.75, 1.6, 0x8684DA, {sci:"Polemonium 'Heaven Scent'", sun:PS, zone:[3,7], bloom:["05-15","06-20"], foliage:0x46643a, flower2:0xF0E0A0, winter:"dormant", opt:{head:"dome", headSize:.34, headTex:"flower:cups", leaf:"ferny"}, note:"Clusters of blue cups, scented like grapes, over ferny leaves that open dark purple. For shade."}],
  ["Yarrow 'Firefly Peach Sky'", 2.8, 2.4, [0xEE7C50, 0xF0A06E, 0xF2CC9C], {sci:"Achillea 'Peach Sky'", sun:FULL, zone:[3,8], bloom:["06-10","08-10"], foliage:0x6a8a5c, winter:"standing", opt:{head:"corymb", headSize:.42, headDome:.06, sprays:5, leaf:"ferny"}, note:"Flat heads open apricot and fade to soft yellow, over ferny leaves. Loves sun and poor soil."}],
  ["Yarrow 'Firefly Diamond'", 2.25, 2.75, 0xF8F7F0, {sci:"Achillea 'Diamond'", sun:FULL, zone:[3,8], bloom:["06-10","08-10"], foliage:0x6a8a5c, winter:"standing", opt:{head:"corymb", headSize:.42, headDome:.06, sprays:5, leaf:"ferny"}, note:"Pure white flat heads over ferny leaves, on stems that stand up. Loves sun and poor soil."}],
  ["Sedum 'Rock 'N Grow Back in Black'", 2, 2.5, [0xE0C0B0, 0xB04A58, 0x7a2a30], {sci:"Hylotelephium 'Back in Black'", sun:FULL, zone:[3,9], bloom:["08-15","10-05"], foliage:0x30181f, stem:0x3a1a24, winter:"standing", opt:{head:"corymb", headSize:.44, headDome:.18, sprays:6, leaf:"fleshy"}, note:"Near-black succulent leaves under cream and red flower heads."}],
  ["Sedum 'Rock 'N Round Pure Joy'", 1, 1.9, [0xE6C4CC, 0xD89AB0, 0xB0606A], {sci:"Hylotelephium 'Pure Joy'", sun:FULL, zone:[3,9], bloom:["08-15","09-25"], foliage:0x86a47c, winter:"standing", opt:{head:"corymb", headSize:.62, headDome:.2, sprays:5, leaf:"fleshy"}, note:"A low, perfectly round mound that disappears under soft pink flowers."}],
  ["Sedum 'Rock 'N Grow Coraljade'", 1.45, 2.3, [0xE8C4A4, 0xE08A88, 0xB05a4a], {sci:"Hylotelephium 'Coraljade'", sun:FULL, zone:[3,9], bloom:["08-25","10-10"], foliage:0x5f8a5a, winter:"standing", opt:{head:"corymb", headSize:.46, headDome:.18, sprays:6, leaf:"fleshy"}, note:"Coral-peach flower heads over jade green leaves, late in the season."}]
]);

/* ------------------------------------------------- more daylilies and false indigos */
group({model:"daylily", cat:"perennial", sci:"Hemerocallis", sun:FP, zone:[3,9], bloom:["06-28","08-12"], foliage:0x5c8238, flower2:0xD8D23A}, [
  ["Daylily 'Ruby Spider'", 2.9, 2, 0xA81624, {sci:"Hemerocallis 'Ruby Spider'", flower2:0xF2B81E, opt:{flowerSize:.66}, note:"Huge ruby red flowers, nine inches across, with a sunburst of gold in the throat."}],
  ["Daylily 'Going Bananas'", 1.75, 2, 0xF6E25A, {sci:"Hemerocallis 'Going Bananas'", bloom:["06-15","08-25"], flower2:0xD8D84A, note:"Lemon yellow, lightly scented and always in flower: the improved Happy Returns."}],
  ["Daylily 'Primal Scream'", 2.75, 2, 0xF06A14, {sci:"Hemerocallis 'Primal Scream'", flower2:0xE0B01E, opt:{flowerSize:.6}, note:"Glittering tangerine flowers up to eight inches across, twisted and ruffled."}],
  ["Daylily 'Lake of Fire'", 2, 2, 0xE04030, {sci:"Hemerocallis 'Lake of Fire'", flower2:0xF2C22E, note:"Ruffled, glowing orange-red flowers with a darker eye and a gold throat."}],
  ["Daylily 'Storm Shelter'", 2, 2, 0x6E2A56, {mix:[0x8E3A62, 0xB8587E], sci:"Hemerocallis 'Storm Shelter'", flower2:0xE8C850, note:"Dark plum flowers with a ruffled pink edge and a gold throat."}]
]);
group({...PEO, sci:"Baptisia", zone:[4,9], bloom:["05-28","06-25"], foliage:0x6f8f7a, fall:null, winter:"standing",
       opt:{head:"spike", leafTex:"leaf:small"}, note:"Lupine-like spikes over a blue-green, shrub-like clump that never needs staking."}, [
  ["False Indigo 'Sparkling Sapphires'", 2.75, 3, 0x5A46B0, {sci:"Baptisia 'Sparkling Sapphires'", note:"Vivid violet-blue spikes on a compact clump."}],
  ["False Indigo 'Pink Lemonade'", 3.75, 4.25, [0xF2DC7A, 0xE8B0A0, 0xC07AA0], {sci:"Baptisia 'Pink Lemonade'", stem:0x4a4048, note:"Soft yellow flowers age to raspberry pink on charcoal stems, both colours at once."}],
  ["False Indigo 'Pink Truffles'", 4.1, 3.75, 0xCC9ACC, {sci:"Baptisia 'Pink Truffles'", flower2:0xF2E0A8, note:"Clear light pink flowers with a pale yellow keel, lightening to lavender."}],
  ["False Indigo 'Cherries Jubilee'", 2.75, 3, [0x7A2A24, 0xC07A2A, 0xDCA034], {sci:"Baptisia 'Cherries Jubilee'", flower2:0xE8B43A, note:"Maroon and yellow flowers that age to gold, with ornamental seed pods after."}]
]);

/* ------------------------------------------------------ shade: hostas and their company */
group({model:"hosta", cat:"perennial", sci:"Hosta", sun:PS, zone:[3,9], bloom:["07-05","08-05"], foliage:0x3f6b3a, fall:0xc7a646, symbol:"foliage"}, [
  ["Hosta 'Empress Wu'", 4, 5.5, 0xC9B8E6, {foliage:0x3f6e46, opt:{mound:.78, leaf:1.5, wide:.8, bend:.8}, note:"The giant of giants: a blue-green mound four feet tall with leaves over two feet long."}],
  ["Hosta 'Autumn Frost'", 1, 2, 0xC9B8E6, {foliage:0x5c8478, foliage2:0xE8CC4E, opt:{mound:.72, leaf:.48, wide:.72, variegation:"edge"}, note:"Frosty blue leaves with wide, bright yellow margins that fade to cream."}],
  ["Hosta 'Waterslide'", 1.25, 2.65, 0xB8A0DC, {foliage:0x7393a0, opt:{mound:.7, leaf:.56, wide:.42, fold:.42, bend:1.1}, note:"Long, ruffled, dusty blue leaves that ripple at the edges."}],
  ["Hosta 'Coast to Coast'", 2.75, 3.2, 0xC9B8E6, {foliage:0xB0BC3C, sun:ANY, opt:{mound:.74, leaf:.95, wide:.82, fold:.34}, note:"Big, puckered gold leaves that glow in shade."}],
  ["Hosta 'Wheee!'", 1.5, 2.3, 0xB8A0DC, {foliage:0x4f7f3c, foliage2:0xF2ECC8, opt:{mound:.68, leaf:.5, wide:.46, variegation:"edge", fold:.4}, note:"Extremely ruffled green leaves with cream edges that ruffle all the way down the stalk."}],
  ["Hosta 'Diamond Lake'", 2.1, 4, 0xC9B8E6, {foliage:0x64868e, opt:{mound:.76, leaf:.74, wide:.8, fold:.34}, note:"Thick, heart-shaped, wavy-edged blue leaves."}],
  ["Hosta 'Hudson Bay'", 3.1, 5.2, 0xC9B8E6, {foliage:0x4f7f78, foliage2:0xEFEBC8, opt:{mound:.72, leaf:.95, wide:.78, variegation:"flame"}, note:"Cream centres, apple green streaks and wide blue edges on big, thick leaves."}],
  ["Hosta 'Seducer'", 2.1, 3, 0xC9B8E6, {foliage:0x3f6e36, foliage2:0xE0CE4A, opt:{mound:.74, leaf:.68, wide:.72, variegation:"edge"}, note:"Shiny green leaves with wide gold edges that fade to cream, and red-speckled stalks."}],
  ["Brunnera 'Jack of Diamonds'", 1.3, 2.3, 0x7AA8E8, {sci:"Brunnera macrophylla 'Jack of Diamonds'", zone:[3,8], bloom:["04-25","05-28"], foliage:0xB4C4B8, foliage2:0x3f6a40, flower2:0xF4F0D0, winter:"dormant", fall:null, opt:{leafTex:"leaf:heart+frost", mound:.7, leaf:.56, wide:.94, wand:"forget", fold:.16}, note:"Huge, overlapping silver hearts netted in green, with sky blue forget-me-nots in spring. Deer and rabbits pass it by."}],
  ["Brunnera 'Queen of Hearts'", 1.4, 2.8, 0x7AA8E8, {sci:"Brunnera macrophylla 'Queen of Hearts'", zone:[3,8], bloom:["04-25","05-28"], foliage:0xA6B2A8, foliage2:0x3f6a40, flower2:0xF4F0D0, winter:"dormant", fall:null, opt:{leafTex:"leaf:heart+frost", mound:.7, leaf:.62, wide:.86, wand:"forget", fold:.16}, note:"The widest of the silver brunneras: large frosted hearts edged in green, blue flowers in spring."}]
]);
group({model:"heuchera", cat:"perennial", sci:"Heuchera", sun:PS, zone:[4,9], bloom:["06-15","08-10"], foliage:0x4a2530, stem:0x6a4038, winter:"evergreen", symbol:"foliage"}, [
  ["Coral Bells 'Silver Gumdrop'", 1, 1.35, 0xE0646C, {sci:"Heuchera 'Silver Gumdrop'", foliage:0x585850, foliage2:0xA8A89E, opt:{silver:true}, note:"Small, shiny silver leaves over rose-purple, with plenty of hot pink flowers."}],
  ["Coral Bells 'Wildberry'", 1.1, 1.75, 0xF0B0C0, {sci:"Heuchera 'Wildberry'", foliage:0x4a1c4a, foliage2:0x6a346e, opt:{silver:true}, note:"Vivid, glossy purple leaves and rosy pink flowers on dark stems."}],
  ["Coral Bells 'Wild Rose'", 1.2, 1.75, 0xE0708E, {sci:"Heuchera 'Wild Rose'", foliage:0x54304a, foliage2:0x9a5a7c, opt:{silver:true}, note:"Bright rosy purple leaves with charcoal veins and rose-pink flowers, on a big, tough plant."}],
  ["Coral Bells 'Apple Twist'", 1, 1.75, 0xF4F0E0, {sci:"Heuchera 'Apple Twist'", foliage:0xA8BE4A, foliage2:0xD8C45A, opt:{silver:true}, note:"Ruffled apple green and yellow leaves with silver shading and red veins."}],
  ["Coral Bells 'Cherry Truffles'", .9, 2.2, 0xF2C8D0, {sci:"Heuchera 'Cherry Truffles'", foliage:0x6a1c2a, note:"Ruffled cherry red leaves that darken to mahogany, showing off their bright undersides."}],
  ["Coral Bells 'Spearmint'", 1, 2.2, 0xE0587A, {sci:"Heuchera 'Spearmint'", foliage:0x4f7f5c, foliage2:0xB4CCB8, opt:{silver:true}, note:"Mint green leaves frosted silver, with light pink flowers in quantity."}],
  ["Coral Bells 'Peachberry Ice'", 1.1, 2.5, 0xF4E8DC, {sci:"Heuchera 'Peachberry Ice'", foliage:0xC46A4A, foliage2:0xD07A5A, opt:{silver:true}, note:"Apricot-orange, ruffled leaves with hot pink undersides and a silver overlay."}],
  ["Foamy Bells 'Eye Spy'", .9, 1.6, 0xE6A4CC, {sci:"× Heucherella 'Eye Spy'", bloom:["05-25","07-10"], foliage:0xB4C844, foliage2:0x8a2430, opt:{leafTex:"leaf:maple+heart", mound:.6}, note:"Chartreuse, maple-shaped leaves with a dark red heart along the veins, and light pink flowers."}],
  ["Foamy Bells 'Red Rover'", .9, 1.9, 0xF4F0E6, {sci:"× Heucherella 'Red Rover'", bloom:["05-25","07-10"], foliage:0x743a38, foliage2:0x4c161c, opt:{leafTex:"leaf:maple+heart", mound:.6}, note:"Deeply cut leaves in coppery red with darker veins, olive-green by late summer."}]
]);
group({model:"columbine", cat:"perennial", sci:"Dicentra", sun:PS, zone:[3,9], bloom:["05-08","06-20"], foliage:0x6f8f6a, opt:{wand:"hearts", mound:.62}}, [
  ["Bleeding Heart 'Gold Heart'", 2, 2.75, 0xE0568A, {sci:"Lamprocapnos spectabilis 'Gold Heart'", flower2:0xF8EEF0, foliage:0xCBCE48, opt:{wand:"hearts", mound:.72}, note:"The old-fashioned bleeding heart with gold leaves on peach stems. Goes dormant in summer heat."}],
  ["Bleeding Heart 'Pink Diamonds'", 1.25, 1.5, 0xE88AA8, {sci:"Dicentra 'Pink Diamonds'", bloom:["05-15","08-15"], foliage:0x7f9f9a, flower2:0xF6E6EC, note:"Fringed, glowing pink hearts over ferny blue-grey leaves from spring through summer. Takes more sun than most."}]
]);
group({model:"astilbe", cat:"perennial", sci:"Astilbe", sun:PS, zone:[4,9], bloom:["06-15","07-15"], foliage:0x3f6a34, winter:"standing"}, [
  ["Astilbe 'Bridal Veil'", 2.3, 2, 0xF6F4EA, {sci:"Astilbe × arendsii 'Brautschleier'", opt:{arching:true}, note:"Airy, arching white plumes that age to cream, over glossy leaves."}],
  ["Astilbe 'Peach Blossom'", 1.9, 1.5, 0xF2B4B4, {sci:"Astilbe × japonica 'Peach Blossom'", note:"Full, soft salmon-pink plumes, early in the astilbe season."}],
  ["Astilbe 'Dark Side of the Moon'", 1.8, 2.3, 0xB04A90, {sci:"Astilbe 'Dark Side of the Moon'", bloom:["07-01","08-05"], foliage:0x3a2420, stem:0x4a2428, note:"Chocolate-brown, deeply veined leaves and rosy purple plumes."}],
  ["Goatsbeard 'Chantilly Lace'", 2.6, 3.4, 0xEEE4C2, {sci:"Aruncus 'Chantilly Lace'", zone:[3,7], bloom:["06-10","07-10"], foliage:0x4a7a3a, opt:{arching:true}, note:"Masses of lacy cream plumes over a broad, ferny mound. A sturdier, more sun-tolerant stand-in for astilbe."}],
  ["Painted Fern 'Crested Surf'", 1.6, 2.5, null, {sci:"Athyrium niponicum 'Crested Surf'", zone:[3,8], foliage:0x6c8272, foliage2:0x5a2438, stem:0x5a2438, winter:"dormant", opt:{plumes:false, low:true}, note:"Silver-green fronds with forked, crested tips on burgundy stems. Spreads slowly in moist shade."}]
]);

/* --------------------------------------------------------------- more cushions */
group(CUSH, [
  ["Artemisia 'Silver Mound'", 1, 1.5, null, {sci:"Artemisia schmidtiana 'Silver Mound'", sun:FULL, zone:[4,10], foliage:0x9AAE9E, symbol:"foliage", winter:"dormant", opt:{whorl:"-silk", leaf:.1, mound:1}, note:"A silky, silver cushion of thread-fine leaves for hot, dry spots. Shear it if it opens in the middle."}],
  ["Coreopsis 'Zagreb'", 1.35, 1.5, 0xF4C81C, {sci:"Coreopsis verticillata 'Zagreb'", sun:FULL, zone:[3,9], bloom:["06-10","08-31"], flower2:0xD8981A, opt:{whorl:"-fine", leaf:.12, flowerSize:.13, cover:.6, stand:.07, flower:"daisy", flowerTex:"flower:daisy8"}, note:"Bright gold stars all summer over thread-fine leaves. Tougher and more upright than Moonbeam."}],
  ["Coreopsis 'Uptick Yellow & Red'", 1.1, 1.2, 0xF6D42A, {sci:"Coreopsis 'Baluptowed'", sun:FULL, zone:[4,9], bloom:["06-05","09-25"], flower2:0x7E1212, opt:{leaf:.13, whorl:"-lance", flowerSize:.2, cover:.5, stand:.1, flower:"daisy", flowerTex:"flower:tickseed"}, note:"Large yellow flowers with a red ring round the eye, for months, on a mildew-resistant plant."}],
  ["Coreopsis 'Uptick Gold & Bronze'", 1.1, 1.2, 0xF2B418, {sci:"Coreopsis 'Baluptgonz'", sun:FULL, zone:[4,9], bloom:["06-05","09-25"], flower2:0x9a3a1a, opt:{leaf:.13, whorl:"-lance", flowerSize:.2, cover:.5, stand:.1, flower:"daisy", flowerTex:"flower:tickseed"}, note:"Large gold flowers with a bronze-red ring, for months, on a mildew-resistant plant."}],
  ["Coreopsis 'Li'l Bang Daybreak'", .95, 1.35, 0xE8961E, {sci:"Coreopsis 'Daybreak'", sun:FULL, zone:[5,9], bloom:["06-10","09-25"], flower2:0xA82A14, opt:{whorl:"-fine", leaf:.12, flowerSize:.15, cover:.55, stand:.06, flower:"daisy", flowerTex:"flower:daisy8-tip"}, note:"Golden orange petals with red bases on a dwarf mound that blooms until fall."}],
  ["Geranium 'Boom Chocolatta'", 2, 2.5, 0x8A78CC, {sci:"Geranium pratense 'Boom Chocolatta'", zone:[4,8], bloom:["06-01","07-20"], foliage:0x4a3430, flower2:0xD8D0F0, opt:{whorl:"-lobed", leaf:.17, mound:.7, flowerSize:.18, cover:.85, flowerTex:"flower:cranesbill", stand:.26, cup:-.3}, note:"Violet-blue saucers over dissected, bronze-chocolate leaves that keep their colour."}]
]);
group({...CUSH, sci:"Dianthus", sun:FULL, zone:[4,9], bloom:["06-01","07-20"], foliage:0x7f9f9c, winter:"evergreen", opt:{tuft:true, mound:.68, flowerSize:.16, cover:.42, stand:.13, flowerTex:"flower:pink"}}, [
  ["Dianthus 'Paint the Town Fuchsia'", .6, 1.4, 0xE0308A, {sci:"Dianthus 'Paint the Town Fuchsia'", flower2:0xC01A6A, note:"Single, fringed fuchsia flowers over a dense glaucous blue mat; reblooms in fall."}],
  ["Dianthus 'Paint the Town Magenta'", .6, 1.15, 0xD0207A, {sci:"Dianthus 'Paint the Town Magenta'", flower2:0xA01058, note:"Single, vivid magenta flowers over a blue mat that stands up to heat."}],
  ["Dianthus 'Paint the Town Red'", .6, 1.35, 0xC81A32, {sci:"Dianthus 'Paint the Town Red'", flower2:0x8a0e20, note:"Single, bright red flowers over a dense blue-green mat."}],
  ["Dianthus 'Paint the Town Fancy'", .6, 1.35, 0xF0A0C0, {sci:"Dianthus 'Paint the Town Fancy'", flower2:0xB01248, note:"Light pink flowers with a magenta eye and fringed edge over a blue-green mat."}],
  ["Dianthus 'Fruit Punch Black Cherry Frost'", .65, 1.1, 0x9A1038, {sci:"Dianthus 'Black Cherry Frost'", flower2:0xF0B0BC, opt:{flowerTex:"flower:rosette"}, note:"Semi-double, velvety black cherry flowers edged in pale pink, over steely blue leaves."}]
]);

/* --------------------------------------------------------------- more grasses */
group({model:"grass", cat:"grass", sci:"Panicum virgatum", sun:FULL, zone:[4,9], foliage:0x6f8f45, winter:"standing", bloomLabel:"Plumes", bloom:["08-01","10-15"], opt:{form:"panic", foliage:.74, plume:.34}}, [
  ["Switchgrass 'Cheyenne Sky'", 3, 1.6, 0xA05a5a, {sci:"Panicum virgatum 'Cheyenne Sky'", foliage:0x6a6a48, fall:0x8a1f2c, note:"A compact, narrow vase of blue-green that turns wine red from early summer, with purple seedheads."}],
  ["Switchgrass 'Apache Rose'", 3.9, 2.4, 0xB8988E, {sci:"Panicum virgatum 'Apache Rose'", foliage:0x7c9382, fall:0xC07a5a, note:"Stiff grey-green blades blushed rose at the tips by late summer, under rosy flowers."}],
  ["Switchgrass 'Totem Pole'", 6, 2.5, 0xB0A888, {sci:"Panicum virgatum 'Totem Pole'", foliage:0x6f8f84, fall:0xD8B84A, note:"A rigid, steel blue column, six feet tall, that doesn't flop, even in rich soil."}]
]);
group({model:"fountain", cat:"grass", sci:"Pennisetum setaceum", sun:FULL, zone:[9,11], winter:"dormant", bloomLabel:"Plumes"}, [
  ["Purple Fountain Grass", 3.25, 2.75, 0xBE8A92, {sci:"Pennisetum setaceum 'Rubrum'", k:"purple-fountain-grass", bloom:["07-01","10-20"], foliage:0x4a1c28, stem:0x8a5a58, opt:{form:"fox", foliage:.7, plume:.27}, note:"Burgundy blades under arching, rosy purple foxtails that fade to tan. Perennial only in zones 9 to 11; plant it each spring as an annual elsewhere."}]
]);

/* ==================================================================== SHRUBS */
/* S1 — panicle hydrangeas. `flower` is what the cones age through. */
const W0 = 0xF4F4EA;
const PAN = {model:"panicle", cat:"shrub", sci:"Hydrangea paniculata", sun:FP, zone:[3,8], bloom:["07-10","10-05"], foliage:0x486f35, fall:0x9a8a3a,
             stem:0x7a5a40, winter:"heads", note:"Cone-shaped flower heads from midsummer that change colour as they age and dry on the plant for winter."};
group(PAN, [
  ["Hydrangea 'Limelight'", 7, 7, [0xC8DC8A, 0xF4F4E6, 0xE8A9B8], {note:"The classic: big lime cones that go white, then pink and burgundy in fall."}],
  ["Hydrangea 'Little Lime'", 4.5, 4.5, [0xCFE0A0, 0xEEF0DC, 0xE6A8B6], {sci:"Hydrangea paniculata 'Jane'", k:"hydrangea-little-lime", note:"Limelight at half the size."}],
  ["Hydrangea 'Little Hottie'", 4, 4, [0xD2E2A8, 0xF6F6EC, 0xF0C8CE], {note:"Compact and heat-tolerant; green buds open white and blush soft pink."}],
  ["Hydrangea 'Fire Light'", 5.5, 5.5, [W0, 0xE4708A, 0xB02848], {note:"Upright white cones that turn pomegranate red."}],
  ["Hydrangea 'Berry White'", 6, 4.5, [W0, 0xE890A8, 0xB02A5A], {note:"Strong upright stems; white cones darken to deep berry pink from the base up."}],
  ["Hydrangea 'Vanilla Strawberry'", 6.5, 4.5, [0xF6F0DC, 0xF0A0B4, 0xC82A48], {stem:0x8a2a34, note:"Vanilla cones turn pink, then strawberry red, on red stems."}],
  ["Hydrangea 'Strawberry Sundae'", 4.5, 3.5, [0xF6F0DC, 0xF0A0B4, 0xC83A4E], {stem:0x8a2a34, note:"A compact Vanilla Strawberry."}],
  ["Hydrangea 'Quick Fire Fab'", 6, 5.5, [W0, 0xF0B4C4, 0xD0486A], {bloom:["06-25","10-05"], opt:{fat:.42}, note:"Blooms a month early; full, mophead-like cones turn from white to pink to red."}],
  ["Hydrangea 'Diamond Rouge'", 4.5, 3.5, [W0, 0xE86A88, 0xA01830], {note:"The reddest: white cones go pink, then deep wine red."}],
  ["Hydrangea 'Spring Sizzle'", 4.5, 4.5, [W0, 0xD8587A, 0x9A1830], {bloom:["06-20","10-05"], note:"Very early; white turning deep red."}],
  ["Hydrangea 'Limelight Prime'", 5.5, 4.5, [0xC8E08A, 0xF4F4E6, 0xD04A78], {bloom:["07-01","10-05"], note:"Earlier and stronger-stemmed than Limelight, with deeper pink fall colour."}],
  ["Hydrangea 'Little Lime Punch'", 4, 4, [0xC8E08A, 0xF0A0B8, 0xC02848], {flower2:[0xD8E8A0, 0xE0507A, 0xB02040], note:"Lime cones that turn pink and punch red from the bottom up, several colours at once."}],
  ["Hydrangea 'Pinky Winky'", 7, 6.5, [W0, W0, 0xF2DCE2], {flower2:[W0, 0xE0507A, 0xB8284A], opt:{bloom:1.05}, note:"Two-tone cones: white tips keep opening above a base that has already turned pink."}],
  ["Hydrangea 'Bobo'", 3, 3.5, [W0, W0, 0xF0C0CC], {opt:{dense:true}, note:"A dwarf covered to the ground in white cones that blush pink."}],
  ["Hydrangea 'Fire Light Tidbit'", 2.5, 3, [W0, 0xE4708A, 0xB02848], {opt:{dense:true}, note:"The smallest panicle hydrangea; white to pomegranate pink."}],
  ["Hydrangea 'Puffer Fish'", 4, 4, [0xF6F6EE, 0xF6F6EE, 0xCFE0A0], {opt:{dense:true, fat:.4}, note:"A larger Bobo. Fluffy white cones age to lime, with a fresh burst of white at the tips late in the season."}],
  ["Hydrangea 'Sweet Starlight'", 4, 3.5, [W0, 0xF0B0C0, 0xD0507A], {zone:[4,8], note:"Compact, with white cones that start turning pink earlier than most."}],
  ["Hydrangea 'Limelight' tree", 8, 6, [0xC8DC8A, 0xF4F4E6, 0xE8A9B8], {opt:{trunk:3.4}, note:"Limelight grown on a single trunk. The same plant is in the tree library."}],
  ["Hydrangea 'Pinky Winky' tree", 8, 6, [0xEEEEDC, 0xF2E6E2, 0xD0607E], {opt:{trunk:3.4}, note:"Pinky Winky grown on a single trunk: white cones that turn pink from the base up."}],
  ["Hydrangea 'Berry White' tree", 7, 4.5, [W0, 0xE890A8, 0xB02A5A], {opt:{trunk:3}, note:"Berry White grown on a single trunk."}],
  ["Hydrangea 'Little Lime' tree", 6.5, 4, [0xCFE0A0, 0xEEF0DC, 0xE6A8B6], {opt:{trunk:3}, note:"Little Lime grown on a single trunk."}],
  ["Hydrangea 'Vanilla Strawberry' patio tree", 7.5, 4.5, [0xF6F0DC, 0xF0A0B4, 0xC82A48], {opt:{trunk:3.2}, note:"Vanilla Strawberry grown on a single trunk."}]
]);

/* S2 — mophead and smooth hydrangeas */
const MOP = {model:"mophead", cat:"shrub", sci:"Hydrangea arborescens", sun:FP, zone:[3,8], bloom:["06-25","09-15"], foliage:0x4a7436, fall:0x9a9a3a,
             stem:0x8a7a5a, winter:"heads", note:"Ball-shaped flower heads through summer. Blooms on new wood, so it flowers after any winter."};
group(MOP, [
  ["Hydrangea 'Annabelle'", 5, 5, [0xD8E6B0, 0xF6F6EE, 0xD8E0B8], {note:"The old favourite: big white snowballs that fade back to green."}],
  ["Hydrangea 'Incrediball'", 4.5, 4.5, [0xC8E08A, 0xF6F6EE, 0xD0DCA8], {opt:{bloom:1.05}, note:"Annabelle with stronger stems and heads up to a foot across."}],
  ["Hydrangea 'Flowerfull'", 4.5, 4.5, [0xE0E8C0, 0xF6F6EE, 0xDDE2C0], {opt:{bloom:.6}, note:"Two to three times as many white heads as other smooth hydrangeas, held upright."}],
  ["Hydrangea 'Bubble Bath'", 4.5, 4.5, [0xF4EEDC, 0xF4E0DC, 0xF2C8D2], {note:"Cream heads that blush soft pink."}],
  ["Hydrangea 'DreamScape'", 4.5, 4.5, [0xD04A78, 0xE090A8, 0xE6C0C4], {note:"Ruby-pink heads that soften to parchment pink."}],
  ["Hydrangea 'Summer Crush'", 2.5, 2.5, [0xD82A5A, 0xC82A70, 0xA83A8A], {sci:"Hydrangea macrophylla 'Bailmacfive'", zone:[4,9], sun:["part"], foliage:0x2f5a2e, opt:{bloom:.5}, note:"A compact bigleaf hydrangea: raspberry-red to neon-purple mopheads over glossy leaves. Wants afternoon shade and winter protection in zone 4."}],
  ["Hydrangea 'Invincibelle Sublime'", 4.2, 4.2, [0xB8D86A, 0xC8E08A, 0xD8E0B0], {zone:[3,9], note:"A green-flowered smooth hydrangea: rich lime heads with a pink eye in each floret."}],
  ["Snowball Viburnum", 11, 11, [0xC8E08A, 0xF6F6F2, 0xF6F6F2], {sci:"Viburnum opulus 'Roseum'", sun:FP, bloom:["05-20","06-12"], foliage:0x4a7436, fall:0x9a3a2a, winter:"bare", opt:{bloom:.68, snowball:true}, note:"A big old-fashioned shrub hung with white snowballs in late spring."}]
]);

/* S3 — arching shrubs */
const WEI = {model:"weigela", cat:"shrub", sci:"Weigela florida", sun:FULL, zone:[4,8], bloom:["05-25","06-25"], foliage:0x4a7436, stem:0x6a5a44,
             winter:"bare", note:"Arching branches lined with trumpet flowers in late spring; hummingbirds come for them."};
group(WEI, [
  ["Weigela 'Spilled Wine'", 2.5, 3, 0xC8327A, {foliage:0x4a1f2a, note:"Dark red, wavy foliage and magenta flowers on a low, spreading plant."}],
  ["Weigela 'Shining Sensation'", 5.5, 4, 0xE86A9A, {foliage:0x5a2530, note:"Glossy burgundy leaves with pink flowers."}],
  ["Weigela 'Red Prince'", 5.5, 5, 0xC81E2E],
  ["Weigela 'Minuet'", 2.5, 3, 0xD03A6A, {zone:[3,7], foliage:0x4a5a34, note:"A very hardy dwarf: ruby-red flowers with a lilac throat over purple-tinged leaves."}],
  ["Weigela 'Rainbow Sensation'", 3.5, 3.5, 0xF0A0BC, {sci:"Weigela florida 'Kolmagira'", foliage:0x5f8a4a, foliage2:0xE8E0A0, opt:{leafTex:"leaf:ovate+edge"}, note:"Green leaves edged in creamy yellow, with soft pink flowers in late spring."}],
  ["Weigela 'My Monet'", 1.5, 2, 0xE88AB0, {foliage:0x6f9a5a, foliage2:0xF2E6DC, opt:{leafTex:"leaf:ovate+edge"}, note:"A dwarf with green, cream and pink variegated leaves."}],
  ["Weigela 'Midnight Sun'", 1.25, 1.5, 0xE06A8A, {foliage:0xC8642A, fall:0xB8281E, opt:{sparse:true}, note:"A tiny mound of orange and red foliage."}],
  ["Forsythia 'Northern Gold'", 6, 6, 0xF2D21E, {sci:"Forsythia 'Northern Gold'", zone:[3,8], bloom:["04-25","05-12"], fall:0x8a7a3a, opt:{droop:.4, flowerSize:.21, flowerTex:"flower:four", cover:3.5, bareBloom:true}, note:"Golden-yellow flowers on bare branches, the first big show of spring. Bud-hardy in the north."}],
  ["Azalea 'Fireflare Orange'", 4, 5, 0xF0641E, {model:"azalea", flower2:0xC03A10, sci:"Rhododendron × kosteranum 'FireDak'", zone:[3,8], sun:ANY, bloom:["05-15","06-01"], foliage:0x548238, fall:0xB8502A, opt:{open:true, cover:.95}, note:"NDSU's hardy deciduous azalea. Clusters of fire-orange flowers cover it in late May; yellow-orange to reddish-purple in fall. Wants acid soil."}],
  ["Bridalwreath Spirea 'Renaissance'", 6, 6, 0xF7F7F2, {sci:"Spiraea × vanhouttei 'Renaissance'", zone:[3,8], bloom:["05-15","06-05"], foliage:0x5a8a5a, fall:0xC8642A, opt:{droop:.85, leafTex:"leaf:small", flowerSize:.25, flowerTex:"flower:umbel", cover:4.6}, note:"A fountain of branches smothered in white in late May."}],
  ["Diervilla 'Dark Mode'", 3.5, 3.5, 0xE6C83A, {sci:"Diervilla", zone:[4,7], sun:ANY, bloom:["06-15","08-15"], foliage:0x2a1c20, fall:0x8a1c2a, opt:{flowerSize:.15, cover:.9}, note:"Near-black foliage with small yellow flowers. Tough, and takes shade."}]
]);

/* S4 — upright, vase-shaped shrubs */
const VASE = {model:"vase", cat:"shrub", sun:FP, zone:[3,7], foliage:0x4a7436, stem:0x6a5a44, winter:"bare"};
group({...VASE, sci:"Cornus sericea", bloom:["05-25","06-15"], fall:0x8a2a3a, opt:{head:"corymb", canes:.95, cover:.13}, note:"Grown for its winter stems, brightest on young wood. White flower clusters in spring."}, [
  ["Dogwood 'Cardinal'", 8, 8, 0xF4F4EA, {stem:0xC8202A}],
  ["Dogwood 'Bud's Yellow'", 7, 6, 0xF4F4EA, {sci:"Cornus alba 'Bud's Yellow'", stem:0xD8C83A}],
  ["Dogwood 'Sgt. Pepper'", 5.5, 5, 0xF4F4EA, {foliage:0x5a8a5a, foliage2:0xF0ECD8, stem:0xB8202A, note:"Cream-edged leaves, pink in fall, on red stems."}]
]);
group({...VASE, model:"ninebark", sci:"Physocarpus opulifolius", sun:FULL, bloom:["06-01","06-25"], stem:0x6a4a3a, opt:{},
       note:"Coloured foliage all season with pinkish-white flower buttons in June and peeling bark in winter."}, [
  ["Ninebark 'Summer Wine'", 5.5, 5.5, 0xF0DCE0, {foliage:0x50242e}],
  ["Ninebark 'Summer Wine Black'", 5.5, 5.5, 0xF0DCE0, {foliage:0x241418}],
  ["Ninebark 'Honeycomb'", 5, 5, 0xF4F4EA, {foliage:0xC8C83A}],
  ["Ninebark 'Amber Jubilee'", 5.5, 4, 0xF4F4EA, {foliage:0xD08A3A, fall:0x8a2a3a, note:"New growth in orange, yellow and gold."}],
  ["Ninebark 'Summer Wine' tree", 7, 5, 0xF0DCE0, {k:"ninebark-summer-wine-tree", foliage:0x5a2530, opt:{trunk:3.2}, note:"Summer Wine grown on a standard: a rounded head of wine-red leaves on a single trunk."}],
  ["Ninebark 'Amber Jubilee' tree", 7, 4.5, 0xF4F4EA, {k:"ninebark-amber-jubilee-tree", foliage:0xD08A3A, fall:0x8a2a3a, opt:{trunk:3.2}, note:"Amber Jubilee grown on a standard: orange, yellow and gold new growth on a single trunk."}],
  ["Ninebark 'Fireside'", 6, 5, 0xF2D8DE, {sci:"Physocarpus opulifolius 'UMNHarpell'", k:"ninebark-fireside", foliage:0x4a1c2a, fall:0x3a1630, bloom:["05-28","06-20"],
    note:"Reddish new growth deepens to red-purple and holds through summer, turning deep purple in fall. Rounded and upright, tidier than most ninebarks, with pinkish-white flowers in late spring."}]
]);
group(VASE, [
  ["Smokebush 'Lilla'", 4, 4, 0xE8A0B0, {sci:"Cotinus coggygria 'Lilla'", sun:FULL, zone:[4,8], bloom:["06-15","08-20"], bloomLabel:"Smoke", foliage:0x5a2030, fall:0xB8281E, opt:{head:"smoke", leaf:"round", cover:.07, from:.4, leafSize:.42}, note:"A dwarf smokebush that stays a four-foot shrub: wine-red leaves under pink smoke. The full-size smoke trees are in the tree library."}],
  ["Viburnum 'Blue Muffin'", 6, 5, 0x3A4FB0, {sci:"Viburnum dentatum 'Christom'", bloom:["08-05","10-10"], bloomLabel:"Blue berries", fall:0x8a2a3a, opt:{head:"berries", leaf:"round", cover:.2}, note:"White flower clusters in June, then bright blue berries the birds strip in fall."}],
  ["Cranberrybush 'Bailey Compact'", 5.5, 5.5, 0xC8202A, {sci:"Viburnum trilobum 'Bailey Compact'", zone:[2,7], bloom:["08-15","10-30"], bloomLabel:"Red berries", fall:0xA8202A, opt:{head:"berries", leaf:"lobed", cover:.2}, note:"A dense native viburnum: red berries and deep red fall colour."}],
  ["Summersweet 'Ruby Spice'", 5, 4, 0xE06A9A, {sci:"Clethra alnifolia 'Ruby Spice'", zone:[4,9], sun:ANY, bloom:["07-15","08-25"], fall:0xD8B83A, opt:{head:"spike", cover:.4, headSize:.46, from:.25}, note:"Fragrant rose-pink bottlebrushes in late summer, even in shade."}],
  ["Mock Orange 'Snow White Fantasy'", 5.5, 4.5, 0xF7F7F2, {sci:"Philadelphus 'Snow White Fantasy'", sun:FULL, zone:[4,8], bloom:["06-05","06-30"], flower2:0xE8D880, opt:{head:"single", headSize:.26, headTex:"flower:rosette", cover:.8, leafSize:.38, from:.15}, note:"Double, orange-blossom-scented white flowers in June, with some rebloom."}]
]);

/* S5 — cut-leaf shrubs */
group({model:"sumac", cat:"shrub", sun:FP, zone:[4,8], foliage:0x4a7436, stem:0x6a5a44, winter:"bare", symbol:"foliage"}, [
  ["Sumac 'Tiger Eyes'", 6, 6, null, {sci:"Rhus typhina 'Bailtiger'", sun:FULL, foliage:0xC8D83A, stem:0xC88A8A, fall:0xE0642A, opt:{open:1, frond:1.25, leafTex:"leaf:cutleaf"}, note:"Chartreuse cut leaves on fuzzy pink stems, orange and scarlet in fall. Suckers slowly."}],
  ["Elderberry 'Black Lace'", 7, 7, 0xF0B4C8, {sci:"Sambucus nigra 'Eva'", bloom:["06-10","07-05"], foliage:0x35202a, opt:{head:"corymb", headSize:.62, frond:.85, cover:.34}, note:"Lacy near-black foliage like a Japanese maple, with flat pink flower heads in June."}],
  ["Elderberry 'Lemony Lace'", 4, 4.5, 0xF4F4EA, {sci:"Sambucus racemosa 'SMNSRD4'", zone:[3,7], bloom:["05-10","06-01"], foliage:0xD0D83A, opt:{head:"corymb", headSize:.34, frond:.75, cover:.2}, note:"Finely cut gold foliage, red-tinged when new."}],
  ["Ash Leaf Spirea 'Matcha Ball'", 2.75, 2.75, 0xF2EAC8, {sci:"Sorbaria sorbifolia 'Levgreen'", zone:[3,7], bloom:["07-01","07-30"], foliage:0x9ab83a, opt:{leafTex:"leaf:pinnate-one", head:"corymb", headSize:.36, frond:.68, cover:.16}, note:"A tidy ball of ferny, tea-green leaves flushed peach in spring."}]
]);

/* S6 — mounding shrubs */
const SPI = {model:"spirea", cat:"shrub", sci:"Spiraea japonica", sun:FULL, zone:[4,8], bloom:["06-10","07-25"], foliage:0x5a8a45, stem:0x6a5040, winter:"bare",
             note:"A fine-textured mound topped with flat flower clusters in early summer; shear for more."};
group(SPI, [
  ["Spirea 'Superstar'", 2.5, 3.5, 0xC8327A, {sci:"Spiraea × bumalda 'Denistar'", k:"spirea-superstar", zone:[3,8], foliage:0x3f6a34, foliage2:0x8a3a2a, fall:0x9a4a2a, bloom:["06-05","07-10"],
    note:"A compact, rounded spirea. New growth comes scarlet, then deep green under dark pink flowers in June; bronze-red in fall. Shear after bloom for a second flush in August."}],
  ["Spirea 'Goldflame'", 3, 3.5, 0xD8588F, {k:"spirea-goldflame", foliage:0xA7B24A, foliage2:0xD06A30, fall:0xC8642C, note:"New growth in burnt orange, then gold; rosy flowers; coppery in fall."}],
  ["Spirea 'Glow Girl'", 3.5, 3.5, 0xF7F7F2, {sci:"Spiraea betulifolia 'Tor Gold'", zone:[3,9], bloom:["05-28","06-25"], foliage:0xC8D83A, foliage2:0xE0C848, fall:0xD8782A, opt:{leaf:"birch"}}],
  ["Spirea 'Dakota Goldcharm'", 1.25, 2, 0xE08AB0, {sci:"Spiraea japonica 'Mertyann'", zone:[3,8], bloom:["06-10","07-20"], foliage:0xC2C23C, foliage2:0xC88A3C, fall:0xB8502C, opt:{low:true}, note:"NDSU's dwarf gold spirea: bronze-tipped golden leaves on a tight low mound, with pink flowers in early summer."}],
  ["Spirea 'Double Play Blue Kazoo'", 2.5, 2.5, 0xF7F7F2, {sci:"Spiraea media 'SMSMBK'", zone:[3,8], foliage:0x5f8378, foliage2:0x8a5a5a, fall:0xA83A3A, opt:{leaf:"birch", cover:.4}, note:"Blue-green leaves with burgundy new growth and white flowers."}],
  ["Spirea 'Magic Carpet'", 1.75, 2.25, 0xC8327A, {foliage:0xC8B83A, foliage2:0xD0562E, fall:0xB8442A, opt:{low:true}}],
  ["Spirea 'Double Play Doozie'", 2.5, 2.5, 0xC8284A, {zone:[3,8], bloom:["06-01","09-20"], foliage:0x5f8438, foliage2:0xA83A2E, note:"Red new growth and red-pink flowers that keep coming without deadheading."}],
  ["Birchleaf Spirea 'Tor'", 2.75, 2.75, 0xF7F7F2, {sci:"Spiraea betulifolia 'Tor'", zone:[3,9], bloom:["05-28","06-25"], foliage:0x3f6a34, fall:0xC8402A, opt:{leaf:"birch", cover:.42}, note:"A dense green ball with white flowers and orange-red-purple fall colour."}],
  ["Potentilla 'Dakota Sunspot'", 2.5, 2.75, 0xF2D21E, {sci:"Dasiphora fruticosa 'Fargo'", zone:[2,7], bloom:["06-01","09-25"], foliage:0x5a8a4a, flower2:0xE8B81E, opt:{head:"single", leaf:"fine", headTex:"flower:buttercup", cover:.5}, note:"Bright yellow flowers from June to frost. Bred by NDSU in Fargo."}],
  ["Potentilla 'Dakota Goldrush'", 3, 3.5, 0xF6CE1A, {sci:"Dasiphora fruticosa 'Absaraka'", zone:[2,7], bloom:["06-01","09-30"], foliage:0x548446, flower2:0xE8B414, opt:{head:"single", leaf:"fine", headTex:"flower:buttercup", headSize:.13, cover:.7}, note:"NDSU's bigger sister to Dakota Sunspot, with larger golden flowers and more of them late in the season."}],
  ["Potentilla 'Mandarin Tango'", 2, 2.5, 0xE0642A, {sci:"Dasiphora fruticosa 'Jefman'", zone:[2,7], bloom:["06-01","09-25"], foliage:0x5a8a4a, flower2:0xF2C230, opt:{head:"single", leaf:"fine", headTex:"flower:buttercup", cover:.5}, note:"Orange flowers with a red centre, best colour in cool weather."}],
  ["Sumac 'Gro-Low'", 1.75, 7, null, {sci:"Rhus aromatica 'Gro-Low'", zone:[3,9], sun:FP, foliage:0x2f6a2e, fall:0xC8402A, symbol:"foliage", opt:{low:true, leaf:"three", head:null}, note:"A wide, glossy-leaved groundcover shrub for banks; orange-red in fall."}]
]);

/* S7 — lilacs */
group({model:"lilac", cat:"shrub", sci:"Syringa", sun:FULL, zone:[3,7], bloom:["05-20","06-10"], foliage:0x436a34, stem:0x6a5a48, winter:"bare",
       note:"Fragrant flower cones in late spring on a dense, upright shrub."}, [
  ["Lilac 'Miss Kim'", 6, 5.5, 0xC8A0E0, {sci:"Syringa pubescens subsp. patula 'Miss Kim'", bloom:["05-28","06-15"], fall:0x7a2a44, note:"Late, icy-lavender flowers and burgundy fall colour."}],
  ["Lilac 'Bloomerang Dark Purple'", 5, 5, 0x6A3A9A, {sci:"Syringa 'SMSJBP7'", bloom:["05-18","06-08"], note:"Blooms in spring, rests, then again from midsummer to frost."}],
  ["Lilac 'Pinktini'", 4.5, 3.5, 0xE0559A, {sci:"Syringa × prestoniae 'Jeftini'", k:"lilac-pinktini", zone:[2,7], bloom:["05-25","06-12"], foliage:0x4f8a3a,
    note:"A small, upright Preston lilac for tight spaces: rich pink flowers in late May and early June over clean bright green leaves. Very cold hardy."}],
  ["Lilac 'Dream Cloud'", 5.5, 5, 0xE8B0D0, {note:"Soft pink flowers."}],
  ["Dwarf Korean Lilac patio tree", 6.5, 4.5, 0xD8B8E6, {sci:"Syringa meyeri 'Palibin'", k:"lilac-dwarf-korean", opt:{trunk:3}, note:"The dense dwarf Korean lilac grafted on a single trunk."}]
]);

/* S8, S9 — small-leaved mounds and columns */
const BAR = {model:"dense", cat:"shrub", sci:"Berberis thunbergii", sun:FULL, zone:[4,8], foliage:0x8a1f30, stem:0x5a3a34, winter:"bare", symbol:"foliage",
             note:"A dense, thorny mound grown for its foliage colour. Deer leave it alone."};
group(BAR, [
  ["Barberry 'Crimson Pygmy'", 1.75, 2.75, null, {foliage:0x54202a, foliage2:0x86303a, fall:0xC8281E, opt:{low:true}}],
  ["Barberry 'Concorde'", 1.5, 2, null, {foliage:0x4a1f3a, fall:0xA8202A}],
  ["Barberry 'Golden Nugget'", 1, 1.5, null, {foliage:0xCDBE3C, foliage2:0xE0D060, fall:0xE0782A, opt:{low:true}}],
  ["Barberry 'Sunjoy Tangelo'", 3.5, 3.5, null, {foliage:0xE0782A, foliage2:0xC8D83A, opt:{edge:true}, note:"Orange leaves that develop a chartreuse edge."}],
  ["Boxwood 'Green Velvet'", 3, 3.5, null, {sci:"Buxus 'Green Velvet'", sun:FP, zone:[4,9], foliage:0x3a6a2e, winter:"evergreen", stem:0x5a4a3a, foliage2:0x6a9440, opt:{leaf:"box"}, k:"boxwood-green-velvet", note:"A hardy evergreen ball that holds its green through winter. Shelter it from winter wind."}]
]);
group({...BAR, model:"columnar", note:"A narrow exclamation point of coloured foliage."}, [
  ["Barberry 'Golden Rocket'", 4.5, 1.75, null, {foliage:0xD0C83A, fall:0xE0782A}],
  ["Barberry 'Orange Rocket'", 4.5, 2, null, {foliage:0xC8553A, foliage2:0xE8805A, fall:0xC8281E, note:"Coral-orange new growth that turns ruby red in fall."}],
  ["Barberry 'Toscana'", 4, 2.25, null, {foliage:0x8a2030, foliage2:0xD8C83A, fall:0xC8281E, opt:{edge:true}, note:"Red leaves with a thin gold edge."}],
  ["Buckthorn 'Fine Line'", 6, 2.5, null, {sci:"Frangula alnus 'Ron Williams'", sun:FP, zone:[2,7], foliage:0x4a7a3a, fall:0xD8B83A, opt:{fern:true}, note:"A feathery column of narrow leaves for hedges and tight corners."}]
]);

/* ---------------------------------------------------------------- azaleas */
/* Deciduous azaleas bred for cold (the University of Minnesota's Lights), an
   early rhododendron or three, and the low evergreen azaleas of milder zones. */
const AZA = {model:"azalea", cat:"shrub", sci:"Rhododendron", sun:FP, zone:[4,7], bloom:["05-18","06-05"], foliage:0x4f7d3a, stem:0x7a6550, winter:"bare",
             opt:{open:true, cover:.95}, note:"A University of Minnesota azalea whose flower buds live through -30°F. Wants acid soil."};
group(AZA, [
  ["Azalea 'Mandarin Lights'", 5, 5, 0xF2601E, {sci:"Rhododendron 'Mandarin Lights'", flower2:0xC83A12, fall:0x8a3a3a, note:"Ball-shaped clusters of ruffled mandarin orange flowers, lightly scented. From the University of Minnesota; wants acid soil."}],
  ["Azalea 'Rosy Lights'", 5, 6, 0xE8507C, {sci:"Rhododendron 'Rosy Lights'", flower2:0xC02A58, fall:0x8a3a4a, note:"Deep rose-pink, fragrant flowers that hide the whole bush in late May. From the University of Minnesota; wants acid soil."}],
  ["Azalea 'Lemon Lights'", 5, 4, 0xF6D63A, {sci:"Rhododendron 'Lemon Lights'", flower2:0xE8A81E, fall:0x8a4a4a, note:"Clear lemon yellow with a deeper blotch, lightly scented. Wants acid soil."}],
  ["Azalea 'Northern Hi-Lights'", 4, 5, 0xF6F0D8, {sci:"Rhododendron 'Northern Hi-Lights'", flower2:0xF2C22E, fall:0x7a3a4a, note:"Creamy white flowers, each with a bright yellow upper petal. Wants acid soil."}],
  ["Azalea 'Candy Lights'", 4, 4, 0xF2A8BC, {sci:"Rhododendron 'Candy Lights'", flower2:0xF0C860, note:"Soft candy pink with a buttery blotch, and fragrant. Wants acid soil."}],
  ["Azalea 'Orchid Lights'", 3, 3, 0xD88AC8, {sci:"Rhododendron 'Orchid Lights'", flower2:0xB84A98, fall:0xc8a83a, bloom:["05-12","05-30"], note:"The smallest and toughest of the Lights, hardy past zone 4: orchid pink, a week ahead of the rest. Wants acid soil."}],
  ["Azalea 'Lilac Lights'", 4, 4, 0xC862B8, {sci:"Rhododendron 'Lilac Lights'", flower2:0x98307e, fall:0xc8a83a, bloom:["05-12","05-30"], note:"Vivid lilac-purple flowers spotted in fuchsia. Wants acid soil."}],
  ["Azalea 'Electric Lights Red'", 5, 4, 0xE0281E, {sci:"Rhododendron 'Electric Lights Red'", flower2:0xB01818, foliage:0x48763a, opt:{plain:true}, note:"The first true red of the Lights azaleas, on an upright bush. Wants acid soil."}]
]);
group({...AZA, foliage:0x35582e, winter:"evergreen", winterFoliage:0x5a4038, opt:{open:false, big:true, cover:.62}, note:"An evergreen rhododendron. Wants acid soil and shelter from winter wind."}, [
  ["Rhododendron 'PJM'", 5, 4, 0xC070C8, {sci:"Rhododendron 'PJM'", zone:[4,8], bloom:["04-28","05-15"], winterFoliage:0x4a2c34, opt:{truss:.38, cover:1, leafSize:.24, plain:true}, note:"The classic hardy rhododendron: lavender-pink in early spring over small leathery leaves that go mahogany for winter."}],
  ["Rhododendron 'Black Hat'", 3, 3.1, 0xB85AB0, {sci:"Rhododendron 'NCRX2'", zone:[4,8], bloom:["05-01","05-20"], winterFoliage:0x2c1a24, opt:{truss:.34, cover:.9, leafSize:.26, plain:true}, note:"A PJM type whose leaves turn nearly black for winter, then set off purple-pink flowers in early spring."}],
  ["Rhododendron 'Dandy Man Purple'", 6, 5, 0xAA50C0, {sci:"Rhododendron 'RhodAy'", zone:[4,8], bloom:["05-15","06-05"], foliage:0x3a6a30, winterFoliage:0x3a5a30, flower2:0x4a2a6a, note:"Big trusses of purple flowers on a broad, heat- and cold-tolerant rhododendron."}]
]);
group({...AZA, zone:[7,9], foliage:0x3f6a34, winter:"evergreen", winterFoliage:0x4a4a34, opt:{open:false, cover:.72}, note:"A low evergreen azalea that flowers in spring and again from midsummer to fall. Not hardy in the north."}, [
  ["Azalea 'Bloom-A-Thon Red'", 3.5, 3.5, 0xD0202E, {sci:"Rhododendron 'Bloom-A-Thon Red'", opt:{ruffle:true}, note:"Semi-double red flowers for weeks in spring, then again from midsummer to frost. Not hardy in the north."}],
  ["Azalea 'Bloom-A-Thon White'", 2.75, 3, 0xF8F7F4, {sci:"Rhododendron 'Bloom-A-Thon White'", opt:{plain:true}, note:"Large white flowers in spring and again from midsummer to frost. Not hardy in the north."}],
  ["Azalea 'Bloom-A-Thon Pink Double'", 3.5, 3.5, 0xF08AB0, {sci:"Rhododendron 'Bloom-A-Thon Pink Double'", opt:{ruffle:true}, note:"Ruffled, double pink flowers in spring and again from midsummer to frost. Not hardy in the north."}],
  ["Azalea 'Bloom-A-Thon Lavender'", 4, 4, 0xC068CC, {sci:"Rhododendron 'Bloom-A-Thon Lavender'", note:"Large lavender flowers in spring and again from midsummer to frost. Not hardy in the north."}],
  ["Azalea 'Perfecto Mundo Double Pink'", 2.75, 2.75, 0xF0A0BC, {sci:"Rhododendron 'Perfecto Mundo Double Pink'", opt:{ruffle:true}, note:"Ruffled, double soft pink flowers in spring and again from midsummer to frost, on a neat mound. Not hardy in the north."}]
]);

/* ---------------------------------------------------------------- roses */
const ROSE = {model:"rose", cat:"shrub", sci:"Rosa", sun:FULL, zone:[4,9], bloom:["06-05","10-10"], foliage:0x3f6a34, stem:0x6a6a3a, winter:"bare", flower2:0xE8C040,
              note:"A tough landscape rose that blooms until frost with no spraying or deadheading."};
group(ROSE, [
  ["Rose 'Oso Easy Double Red'", 4, 4, 0xC8142A, {sci:"Rosa 'Meipeporia'", opt:{petals:5, cover:.28}, note:"Full, true red roses all season on a tidy, disease-resistant shrub."}],
  ["Rose 'Oso Easy Hot Paprika'", 2, 2, [0xF0402C, 0xF05A44, 0xF08A80], {sci:"Rosa 'FARROWRSP'", zone:[3,9], opt:{petals:1, headSize:.21, leafSize:.22, cover:.5}, note:"Glowing orange single roses that soften to coral and pink as they age. One of the hardiest roses there is."}],
  ["Rose 'Oso Easy Italian Ice'", 2.5, 2.5, [0xF6DC72, 0xF4D2A0, 0xF2B4BC], {mix:[0xF2A4AC, 0xF4C890], sci:"Rosa 'Chewnicebell'", opt:{petals:3, headSize:.22, leafSize:.24, cover:.42}, note:"Soft yellow roses whose edges melt into pink."}],
  ["Rose 'At Last'", 3, 3, [0xF28C44, 0xF2A468, 0xF2BC94], {sci:"Rosa 'Horcogjil'", foliage:0x35602e, opt:{petals:6, headSize:.3, cover:.26}, note:"Large, full, sweetly scented apricot-orange roses on a shrub as easy as any landscape rose."}],
  ["Rose 'Oso Easy Lemon Zest'", 2.5, 2.5, 0xF6D63E, {sci:"Rosa 'CHEWHOCAN'", opt:{petals:3, headSize:.22, leafSize:.24, cover:.42}, note:"Canary yellow flowers that hold their colour instead of bleaching white."}],
  ["Rose 'Oso Easy Mango Salsa'", 2.5, 2.5, [0xF05038, 0xF06650, 0xF08C80], {sci:"Rosa 'CHEWPERADVENTURE'", opt:{petals:4, headSize:.22, leafSize:.24, cover:.42}, note:"Salmon and mango pink, freely and all summer."}]
]);

/* ------------------------------------------------- rose of Sharon, butterfly bush */
const ALT = {model:"althea", cat:"shrub", sci:"Hibiscus syriacus", sun:FULL, zone:[5,9], bloom:["07-05","09-25"], foliage:0x4a7436, stem:0x8a7a64, winter:"bare", flower2:0xB01E4A,
             note:"Hibiscus flowers from midsummer into fall on an upright shrub that leafs out late."};
group(ALT, [
  ["Rose of Sharon 'Blue Chiffon'", 10, 8, 0x8E8AD8, {sci:"Hibiscus syriacus 'Notwoodthree'", opt:{ruffle:true}, note:"Sky-to-lavender blue flowers with a lacy centre."}],
  ["Rose of Sharon 'White Chiffon'", 10, 8, 0xF7F7F4, {flower2:0xF2F0DC, opt:{ruffle:true}, note:"Pure white flowers with a fluffy centre that catches the evening light."}],
  ["Rose of Sharon 'Pink Chiffon'", 10, 6, 0xF2B4CC, {zone:[5,8], sci:"Hibiscus syriacus 'JWNWOOD4'", opt:{ruffle:true}, note:"Clear light pink with a lacy, anemone-like centre."}],
  ["Rose of Sharon 'Magenta Chiffon'", 10, 8, 0xB83498, {sci:"Hibiscus syriacus 'Rwoods5'", flower2:0x8a1458, opt:{ruffle:true}, note:"Semi-double magenta flowers, the strongest colour of the Chiffons."}],
  ["Rose of Sharon 'Azurri Blue Satin'", 10, 8, 0x7C7CD6, {sci:"Hibiscus syriacus 'DVPazurri'", flower2:0x8a1e5a, note:"Large, single blue flowers with a red-violet eye, and hardly any seed."}],
  ["Rose of Sharon 'Sugar Tip'", 6, 5, 0xF4C2D0, {zone:[5,8], sci:"Hibiscus syriacus 'America Irene Scott'", foliage:0x6f9468, foliage2:0xF0ECD0, opt:{ruffle:true, cover:.24}, note:"Blue-green leaves edged in cream, with double light pink flowers. Seedless."}],
  ["Rose of Sharon 'Purple Pillar'", 13, 4.5, 0xB070C0, {sci:"Hibiscus syriacus 'Gandini Santiago'", opt:{canes:1, slim:true, cover:.34}, note:"A flowering column: semi-double purple flowers with a red eye from the ground to the top."}],
  ["Rose of Sharon 'White Pillar'", 13, 4.5, 0xF7F7F4, {sci:"Hibiscus syriacus 'Gandini van Aart'", flower2:0xF2F0DC, opt:{canes:1, ruffle:true, cover:.32}, note:"The same narrow column in ruffled, pure white."}],
  ["Rose of Sharon 'Red Pillar'", 13, 4.5, 0xC83460, {sci:"Hibiscus syriacus 'GFNHSRP'", flower2:0x7a1030, opt:{canes:1, slim:true, cover:.34}, note:"The same narrow column in semi-double red."}],
  ["Rose of Sharon 'Lil' Kim'", 4, 4, 0xF7F6F2, {sci:"Hibiscus syriacus 'Antong Two'", flower2:0xC01840, opt:{headSize:.32, cover:.26}, note:"Half the usual size: white flowers with a red eye that each last three days instead of one."}],
  ["Rose of Sharon 'Lil' Kim Red'", 4, 4, 0xC8305E, {sci:"Hibiscus syriacus 'SHIMRR38'", flower2:0x7a0e2c, opt:{headSize:.32, cover:.26}, note:"A dwarf with long-lasting red flowers."}],
  ["Rose of Sharon 'Lil' Kim Violet'", 4, 4, 0xC048C4, {sci:"Hibiscus syriacus 'SHIMRV24'", flower2:0xB01840, opt:{headSize:.32, cover:.26}, note:"A dwarf with violet flowers and a red eye."}]
]);
const BUD = {model:"butterflybush", cat:"shrub", sci:"Buddleia", sun:FULL, zone:[5,9], bloom:["07-01","10-05"], foliage:0x5c7f56, stem:0x8a7a60, winter:"bare", flower2:0xE89A3A,
             note:"Long, honey-scented flower cones that butterflies crowd onto from midsummer to frost."};
group(BUD, [
  ["Butterfly Bush 'Pugster Blue'", 2, 2.75, 0x5C44C2, {sci:"Buddleia 'SMNBDBT'", opt:{low:true, headSize:.5, fat:.16}, note:"Full-sized, true blue flowers on a plant two feet tall."}],
  ["Butterfly Bush 'Pugster Amethyst'", 2, 2.5, 0x9A5CC8, {sci:"Buddleia 'SMNBDL'", opt:{low:true, headSize:.5, fat:.16}, note:"Full-sized amethyst purple flowers on a dwarf plant."}],
  ["Butterfly Bush 'Pugster White'", 2, 2.5, 0xF6F6F2, {sci:"Buddleia 'SMNBDW'", opt:{low:true, headSize:.5, fat:.16}, note:"Full-sized white flowers on a dwarf plant."}],
  ["Butterfly Bush 'Pugster Periwinkle'", 2, 2.5, 0x8A86E0, {sci:"Buddleia 'SMNBDO'", opt:{low:true, headSize:.5, fat:.16}, note:"Full-sized periwinkle flowers on a dwarf plant."}],
  ["Butterfly Bush 'Pugster Pinker'", 2, 2.5, 0xE0489A, {sci:"Buddleia 'SMNBDB'", opt:{low:true, headSize:.5, fat:.16}, note:"Full-sized bright pink flowers on a dwarf plant."}],
  ["Butterfly Bush 'Miss Molly'", 4.5, 4.5, 0xC81E6A, {note:"The nearest thing to a red butterfly bush: rich sangria pink. Seedless."}],
  ["Butterfly Bush 'Miss Ruby'", 4.5, 4.5, 0xC42094, {note:"Brilliant, rich pink flowers over silvery leaves. Seedless."}],
  ["Butterfly Bush 'Miss Violet'", 4.5, 4.5, 0x6A2E9E, {note:"Dark purple-violet cones on a compact bush. Seedless."}],
  ["Butterfly Bush 'Blue Chip'", 2.5, 2.75, 0x6E62CC, {sci:"Buddleia 'Blue Chip'", opt:{low:true, headSize:.48, cover:.24}, note:"The first dwarf butterfly bush: slim purple-blue cones on a low mound. Seedless."}],
  ["Butterfly Bush 'Blue Chip Jr.'", 2, 2.25, 0x7264D0, {sci:"Buddleia 'Blue Chip Jr.'", opt:{low:true, headSize:.44, cover:.26}, note:"Blue Chip, smaller still and more silvery."}],
  ["Butterfly Bush 'Pink Micro Chip'", 1.75, 1.75, 0xC080C4, {sci:"Buddleia 'Pink Micro Chip'", opt:{low:true, headSize:.34, cover:.3}, note:"The smallest of all, with little orchid pink cones."}],
  ["Butterfly Bush 'Purple Haze'", 2.5, 3.5, 0x6A4AB8, {sci:"Buddleia 'Purple Haze'", opt:{low:true, headSize:.5, nod:.5}, note:"A wide, low pinwheel: dark purple-blue cones that arch out and down."}]
]);

/* -------------------------------------------------------- berries and spring bloom */
group(VASE, [
  ["Chokeberry 'Low Scape Mound'", 2, 2.5, 0xF6F4F0, {sci:"Aronia melanocarpa 'UCONNAM165'", sun:ANY, zone:[3,9], bloom:["05-10","05-30"], foliage:0x35602e, fall:0xC02A1E, opt:{low:true, head:"corymb", headSize:.2, cover:.4, leafSize:.27}, note:"A tough, glossy native mound for any soil: white flowers in spring, black berries in summer and hot red fall colour."}],
  ["Chokeberry 'Ground Hug'", 1.1, 3, 0xF6F4F0, {sci:"Aronia melanocarpa 'UCONNAM012'", sun:ANY, zone:[3,9], bloom:["05-10","05-30"], foliage:0x35602e, fall:0xC02A1E, symbol:"foliage", opt:{low:true, head:"corymb", headSize:.18, cover:.3, leafSize:.24}, note:"The same native as a weed-proof groundcover: white flowers, black berries and red fall colour."}],
  ["Sweetspire 'Little Henry'", 2.75, 3, 0xF6F6EE, {sci:"Itea virginica 'Sprich'", sun:ANY, zone:[5,8], bloom:["06-05","07-05"], foliage:0x4f8038, fall:0xB0242A, opt:{low:true, head:"spike", leaf:"lance", headSize:.42, headWide:.26, up:.05, cover:.38, leafSize:.34, weep:.2}, note:"Arching shoots end in fragrant white bottlebrushes that droop like fireworks. Long-lasting orange and garnet in fall."}],
  ["Winterberry 'Berry Poppins'", 4, 4, 0xD81E1A, {sci:"Ilex verticillata 'FarrowBPop'", zone:[3,9], bloom:["09-10","12-31"], bloomLabel:"Red berries", spent:0xC81A18, winter:"heads", foliage:0x3a642e, fall:0xb8a03a, stem:0x6a5c50, opt:{head:"beads", headSize:.5, bead:.14, n2:16, cover:.95, from:.12, up:.16, leafSize:.36}, note:"A dwarf native holly that drops its leaves and stands all winter strung with red berries. Needs a male (Mr. Poppins) nearby to fruit."}],
  ["Beautyberry 'Pearl Glam'", 4.5, 4, 0xA02ED0, {sci:"Callicarpa 'NCCX2'", zone:[5,8], bloom:["08-25","11-10"], bloomLabel:"Violet berries", foliage:0x4a2a44, fall:0x6a4a3a, opt:{head:"beads", headSize:.46, bead:.11, n2:18, cover:.5, from:.2, up:.2, leafSize:.4, canes:.6}, note:"Upright purple-black foliage strung with violet-purple berries in late summer and fall."}],
  ["Sweetshrub 'Aphrodite'", 6, 6, 0x8A1428, {sci:"Calycanthus 'Aphrodite'", sun:FP, zone:[5,9], bloom:["05-25","08-10"], flower2:0xF0D878, foliage:0x5a8a3e, fall:0xd0b03a, opt:{head:"rose", petals:2, headSize:.36, cover:.16, leafSize:.62}, note:"Big, waxy, wine-red flowers like small magnolias, with a fruity scent, over large glossy leaves."}],
  ["Viburnum 'Spice Baby'", 4.5, 4.5, [0xF0B8C4, 0xF8F0EE, 0xF7F6F2], {sci:"Viburnum carlesii 'SMVCB'", zone:[4,8], bloom:["05-05","05-25"], foliage:0x53784a, fall:0x9a3a3a, opt:{head:"pom", leaf:"round", headSize:.32, cover:.24, up:.4}, note:"Pink buds open to white snowball clusters with a strong clove and vanilla scent, on a half-sized Koreanspice viburnum."}],
  ["Viburnum 'Brandywine'", 5.5, 5.5, 0xE07AA0, {sci:"Viburnum nudum 'Bulk'", zone:[5,9], bloom:["08-25","10-30"], bloomLabel:"Pink and blue berries", mix:[0x4a62c0, 0xE896B4, 0x3a4aa0], foliage:0x3a6a30, fall:0x8a1c2c, opt:{head:"berries", cover:.26, headSize:.42}, note:"Glossy leaves and clusters of berries that turn pink, then blue, often both at once. Maroon fall colour."}],
  ["Viburnum 'Lil' Ditty'", 2, 2, 0xF6F4EA, {sci:"Viburnum cassinoides 'SMNVCDD'", zone:[3,8], bloom:["05-25","06-15"], foliage:0x4f8036, fall:0xA83A3A, opt:{low:true, head:"corymb", headSize:.26, cover:.3, leafSize:.27}, note:"A puffball of a native viburnum, covered in creamy, scented flowers in late spring."}],
  ["Smokebush 'Winecraft Black'", 9, 7, 0xC88A8A, {sci:"Cotinus coggygria 'NCCO1'", sun:FULL, zone:[4,8], bloom:["06-15","08-20"], bloomLabel:"Smoke", foliage:0x2c1622, fall:0xC8402A, opt:{head:"smoke", leaf:"round", cover:.05, from:.4}, note:"Near-black, rounded leaves all summer under a red haze, then orange and red in fall. Naturally bushy."}],
  ["Smokebush 'Winecraft Gold'", 5.5, 5.5, 0xD0C478, {sci:"Cotinus coggygria 'MINCOJAU3'", sun:FULL, zone:[5,8], bloom:["06-15","08-20"], bloomLabel:"Smoke", foliage:0xC6CC3A, fall:0xE08A2A, opt:{head:"smoke", leaf:"round", cover:.05, from:.4}, note:"Orange new growth turns bright gold, then lime, under pale green smoke."}]
]);
group({...WEI, sci:"Deutzia", sun:FP, zone:[5,8], bloom:["05-10","06-01"], foliage:0x4f7a3a, fall:0x7a3a44}, [
  ["Deutzia 'Yuki Cherry Blossom'", 1.75, 2, 0xF4B8CC, {sci:"Deutzia 'NCDX2'", fall:0x6a2a4a, opt:{droop:.5, leafTex:"leaf:small", flowerTex:"flower:star", flowerSize:.11, cover:4.5}, note:"A low mound wrapped in soft pink bells in May; burgundy-purple in fall."}],
  ["Deutzia 'Yuki Snowflake'", 1.75, 2, 0xF7F7F4, {sci:"Deutzia 'NCDX1'", opt:{droop:.5, leafTex:"leaf:small", flowerTex:"flower:star", flowerSize:.11, cover:4.5}, note:"A low mound wrapped in white bells in May."}],
  ["Deutzia 'Chardonnay Pearls'", 2.5, 2.75, 0xF7F7F2, {sci:"Deutzia gracilis 'Duncan'", foliage:0xC6D24A, fall:0xd0b848, opt:{droop:.6, leafTex:"leaf:small", flowerTex:"flower:star", flowerSize:.1, cover:3.2}, note:"Lime yellow leaves with strings of pearl-like buds that open to white stars."}]
]);
group({...SPI, sci:"Caryopteris × clandonensis", zone:[5,9], bloom:["08-05","10-01"], foliage:0x6c8a62, flower:0x4A50C0, note:"A low mound of scented grey-green leaves, topped in true blue when most shrubs are done. Cut it back in spring."}, [
  ["Bluebeard 'Beyond Midnight'", 2.25, 2.25, 0x3A3AA8, {sci:"Caryopteris × clandonensis 'CT-9-12'", foliage:0x3c6234, opt:{head:"pom", headSize:.17, cover:.42, leafSize:.27}, note:"Deep blue flowers over very dark, glossy leaves, from August until frost."}],
  ["Bluebeard 'Sunshine Blue II'", 2.75, 2.75, 0x5E4CC6, {sci:"Caryopteris incana 'SMNCVH'", foliage:0xBEB83A, opt:{head:"pom", headSize:.18, cover:.34, leafSize:.28}, note:"Bright gold leaves all summer, then a layer of rich blue flowers on top."}]
]);

/* ----------------------------------------------------------- hydrangeas, more kinds */
group(PAN, [
  ["Hydrangea 'Quick Fire'", 7.5, 7, [W0, 0xF0A0B4, 0xC83A5E], {zone:[3,9], sci:"Hydrangea paniculata 'Bulk'", bloom:["06-22","10-05"], note:"Flowers a month before other panicle hydrangeas, opening white and turning rich pink to red."}],
  ["Hydrangea 'Little Quick Fire'", 4.5, 4.5, [W0, 0xF0A0B4, 0xC83A5E], {zone:[3,9], sci:"Hydrangea paniculata 'SMHPLQF'", bloom:["06-22","10-05"], note:"Quick Fire at half the size, and just as early."}],
  ["Hydrangea 'Tiny Quick Fire'", 2.75, 3, [W0, 0xF0A0B4, 0xC83A5E], {zone:[3,9], sci:"Hydrangea paniculata 'SMNHPSB'", bloom:["06-22","10-05"], opt:{dense:true}, note:"The smallest Quick Fire, for the front of a bed: early white lacy cones that turn pink-red."}],
  ["Oakleaf Hydrangea 'Gatsby Pink'", 7, 7, [0xF6F4EC, 0xE88CAC, 0xC8567A], {sci:"Hydrangea quercifolia 'JoAnn'", zone:[5,9], bloom:["06-15","09-10"], foliage:0x3f6a34, fall:0x8a2030, stem:0x8a5a40, opt:{leafTex:"leaf:one-oak", leafWide:.92, leaf:.72, bloom:1, nod:.3}, note:"Big oak-shaped leaves and long, showy cones that open white and turn deep pink. Burgundy fall colour and peeling cinnamon bark."}]
]);
group(MOP, [
  ["Hydrangea 'Incrediball Blush'", 5, 5, [0xE8C0CC, 0xF0B8C8, 0xDCC0B8], {sci:"Hydrangea arborescens 'NCHA4'", opt:{bloom:.95}, note:"Incrediball in pink: huge, silvery blush heads on stout stems."}],
  ["Hydrangea 'Invincibelle Limetta'", 3.5, 3.5, [0xB4D868, 0xE6EECC, 0xA8C870], {sci:"Hydrangea arborescens 'NCHA8'", note:"Flowers open lime, lighten to soft green-white and go back to jade. Compact and sturdy."}],
  ["Hydrangea 'Invincibelle Ruby'", 3.5, 3, [0xB01E50, 0xD04A7C, 0xD8A0B4], {sci:"Hydrangea arborescens 'NCHA3'", foliage:0x35602e, note:"Dark burgundy buds open to ruby red and silvery pink over dark leaves."}],
  ["Hydrangea 'Invincibelle Wee White'", 2.25, 2.25, [0xEED8D8, 0xF7F6F2, 0xDCE4C0], {sci:"Hydrangea arborescens 'NCHA5'", opt:{bloom:.48, leaf:.29, heads:7}, note:"A dwarf Annabelle one to two and a half feet tall: blush buds open to white heads, again and again."}],
  ["Hydrangea 'Invincibelle Mini Mauvette'", 3, 3, [0xBC4A88, 0xC86098, 0xCCA4B4], {zone:[4,8], sci:"Hydrangea arborescens 'NCHA7'", opt:{bloom:.5}, note:"Deep mauve-pink heads on a dwarf plant with strong stems."}],
  ["Hydrangea 'Invincibelle Spirit II'", 4, 4, [0xD03C74, 0xE0689A, 0xD8A8B4], {sci:"Hydrangea arborescens 'NCHA2'", opt:{bloom:.6}, note:"Hot pink buds, lighter pink flowers and green seedheads. Part of each sale goes to breast cancer research."}]
]);
group({...MOP, sci:"Hydrangea macrophylla", sun:["part"], zone:[5,9], bloom:["06-25","09-25"], foliage:0x3f7034, winter:"heads"}, [
  ["Hydrangea 'Let's Dance Rhythmic Blue'", 3.5, 3.5, [0x8FA0E0, 0x5A6AD0, 0x6A78B8], {sci:"Hydrangea macrophylla 'SMHMES14'", opt:{bloom:.58}, note:"A reblooming mophead in rich blue on acid soil, bright pink on alkaline. Wants afternoon shade."}],
  ["Hydrangea 'Let's Dance Sky View'", 2.75, 3, [0xB4C8E0, 0x7C98E8, 0x7A8CCC], {sci:"Hydrangea 'SMNHSME'", zone:[4,9], opt:{bloom:.52}, note:"Extra-hardy buds and an early start: large sky blue florets with a lime eye, soft pink on alkaline soil."}],
  ["Hydrangea 'Tiny Tuff Stuff'", 2, 2, [0xC0BCEC, 0xA8A0E0, 0xB09CCC], {sci:"Hydrangea serrata 'MAKD'", zone:[4,9], bloom:["06-15","09-25"], opt:{bloom:.42, lace:true, leaf:.25, heads:12}, note:"A dwarf mountain hydrangea with delicate lacecaps, blue on acid soil and pink on alkaline. Very hardy buds."}]
]);

/* -------------------------------------------------------------- more of the old kinds */
group(SPI, [
  ["Spirea 'Double Play Red'", 2.75, 2.75, 0xB8203E, {sci:"Spiraea japonica 'SMNSJMFR'", zone:[3,8], foliage:0x3f6a34, foliage2:0x6a2230, fall:0x8a3a2a, note:"The nearest to red of any spirea, after dark burgundy spring leaves."}],
  ["Spirea 'Double Play Big Bang'", 2.75, 2.75, 0xE070A4, {sci:"Spiraea 'Tracy'", zone:[3,8], foliage:0xC2BE3E, foliage2:0xD86A2E, fall:0xC8742A, opt:{headSize:.34, cover:.24}, note:"Glowing orange new growth matures to gold, with the largest pink flowers of any spirea."}],
  ["Spirea 'Double Play Candy Corn'", 2, 2.25, 0xB82C74, {sci:"Spiraea japonica 'NCSX1'", foliage:0xD8C83A, foliage2:0xE04A22, fall:0xC8502A, opt:{cover:.2}, note:"Candy red new leaves turn pineapple yellow while bright orange ones keep coming; dark purple flowers."}],
  ["Spirea 'Double Play Gold'", 2, 2.25, 0xE0609A, {sci:"Spiraea japonica 'Yan'", zone:[3,8], foliage:0xC8CC3A, foliage2:0xD8B23A, fall:0xD08A3A, note:"Gold leaves from spring to fall under hot pink flowers."}],
  ["Spirea 'Double Play Artisan'", 2.5, 2.5, 0xC23A86, {sci:"Spiraea japonica 'Galen'", zone:[3,8], foliage:0x55785c, foliage2:0x7a3048, fall:0x9a4a2a, note:"Red-purple new growth, blue-green summer leaves and purple-pink flowers."}],
  ["Potentilla 'Happy Face Pink Paradise'", 2.75, 2.75, 0xF0A0B8, {sci:"Dasiphora fruticosa 'Kupinpa'", zone:[2,7], bloom:["06-01","09-25"], foliage:0x5f8a50, flower2:0xF0D060, opt:{head:"single", leaf:"fine", headTex:"flower:buttercup", headSize:.15, cover:.5}, note:"Large, semi-double clear pink flowers all summer. Very hardy."}],
  ["Potentilla 'Happy Face White'", 2.75, 2.75, 0xF8F6EE, {sci:"Dasiphora fruticosa 'White Lady'", zone:[2,7], bloom:["06-01","09-25"], foliage:0x4f7f46, flower2:0xF0CC4A, opt:{head:"single", leaf:"fine", headTex:"flower:buttercup", headSize:.16, cover:.5}, note:"Large white flowers with a gold eye from early summer to frost."}]
]);
group(WEI, [
  ["Weigela 'Sonic Bloom Pink'", 4.5, 4.5, 0xE8588E, {sci:"Weigela florida 'Bokrasopin'", bloom:["05-25","09-30"], note:"Hot pink trumpets in May, then wave after wave until frost."}],
  ["Weigela 'Sonic Bloom Red'", 4.5, 4.5, 0xC81E34, {sci:"Weigela florida 'Verweig 6'", zone:[4,7], bloom:["05-25","09-30"], note:"Lipstick red trumpets in May, repeating until frost without deadheading."}],
  ["Weigela 'Sonic Bloom Pearl'", 4.5, 4.5, [0xF6F4F0, 0xF4E0E6, 0xF0B4CA], {sci:"Weigela florida 'Bokrasopea'", bloom:["05-25","09-30"], note:"Pearly white flowers that turn pink, repeating until frost."}],
  ["Weigela 'Wine & Roses'", 4.75, 4.75, 0xE0508C, {sci:"Weigela florida 'Alexandra'", foliage:0x3e1c2c, note:"The original dark-leaved weigela: rosy pink trumpets on deep purple foliage that darkens into fall."}],
  ["Weigela 'Czechmark Trilogy'", 3.5, 3.5, [0xF6F2EE, 0xF0A0BC, 0xC82C4E], {sci:"Weigela florida 'VUKOZGemini'", mix:[0xF6F2EE, 0xF090B0, 0xC82C4E], opt:{flowerSize:.2, cover:1.5}, note:"Large flowers open white, turn pink and finish red, all three at once."}],
  ["Weigela 'My Monet Purple Effect'", 2.25, 2.25, 0xC8508E, {zone:[4,6], sci:"Weigela florida 'Verweig8'", foliage:0x6a7662, foliage2:0xE6D2D4, opt:{leafTex:"leaf:ovate+edge"}, note:"My Monet in purple: green and purple leaves edged in pink-cream, with pink flowers."}],
  ["Diervilla 'Kodiak Orange'", 3.75, 3.75, 0xF0D23A, {sci:"Diervilla 'G2X88544'", zone:[4,7], sun:ANY, bloom:["06-15","08-15"], foliage:0x8c8a3a, fall:0xE0621E, opt:{flowerSize:.15, cover:.9}, note:"Glowing orange new growth, yellow flowers and brilliant orange fall colour, even in dry shade. A native cross."}],
  ["Diervilla 'Kodiak Black'", 3.75, 3.75, 0xF0D23A, {sci:"Diervilla rivularis 'SMNDRSF'", zone:[4,7], sun:ANY, bloom:["06-15","08-15"], foliage:0x3a2026, fall:0x7a1c28, opt:{flowerSize:.15, cover:.9}, note:"Burgundy-black leaves all season with yellow flowers. Takes dry shade."}],
  ["Diervilla 'Kodiak Red'", 3.75, 4, 0xF0D23A, {sci:"Diervilla 'G2X885411'", zone:[4,7], sun:ANY, bloom:["06-15","08-15"], foliage:0x6a4a34, fall:0xC8281E, opt:{flowerSize:.15, cover:.9}, note:"Red new growth, yellow flowers and burning red fall colour. Takes dry shade."}],
  ["Forsythia 'Show Off'", 5.5, 5.5, 0xF6D41C, {sci:"Forsythia × intermedia 'Mindor'", zone:[5,8], bloom:["04-22","05-10"], fall:0x8a6a4a, opt:{droop:.2, flowerSize:.22, flowerTex:"flower:four", cover:4.4, bareBloom:true}, note:"Packed with large gold flowers from the base to the tip of every stem."}],
  ["Forsythia 'Show Off Sugar Baby'", 2.25, 2.75, 0xF6DA2E, {sci:"Forsythia × intermedia 'NIMBUS'", zone:[5,8], bloom:["04-22","05-10"], opt:{droop:.15, flowerSize:.17, flowerTex:"flower:four", cover:3.2, bareBloom:true}, note:"A true dwarf: a foot and a half to two and a half feet tall, wrapped in yellow in early spring."}]
]);
group({...VASE, sci:"Cornus stolonifera", bloom:["05-25","06-15"], fall:0x8a2a3a, zone:[2,7], sun:ANY, opt:{head:"corymb", canes:.95, cover:.13}}, [
  ["Dogwood 'Arctic Fire Red'", 4.5, 4.5, 0xF4F4EA, {sci:"Cornus stolonifera 'Farrow'", stem:0xC01A22, note:"A compact redtwig dogwood, half the usual size, with bright red winter stems."}]
]);
group({...VASE, model:"ninebark", sci:"Physocarpus opulifolius", sun:FULL, bloom:["06-01","06-25"], stem:0x6a4a3a, opt:{}}, [
  ["Ninebark 'Ginger Wine'", 5.5, 5.5, 0xF4E6E4, {sci:"Physocarpus opulifolius 'SMNPOBLR'", foliage:0x7c3a30, fall:0x5a1c28, note:"Sunny orange new leaves mature to sparkling burgundy. White flowers are followed by red seedheads."}],
  ["Ninebark 'Tiny Wine'", 4.25, 3.75, 0xF4DEE2, {sci:"Physocarpus opulifolius 'SMNPOTW'", foliage:0x4a2028, opt:{leafSize:.28}, note:"Small bronze-maroon leaves on a dwarf plant, wrapped in white-pink flowers in late spring."}]
]);
group({model:"sumac", cat:"shrub", sun:FP, zone:[4,7], stem:0x6a5a44, winter:"bare", symbol:"foliage"}, [
  ["Elderberry 'Laced Up'", 8.5, 4, 0xF0A8C0, {sci:"Sambucus nigra 'SNR1292'", bloom:["06-10","07-05"], foliage:0x2a1a24, opt:{head:"corymb", headSize:.5, frond:.75, cover:.3}, note:"Black Lace as a narrow column: fine, near-black foliage with flat pink flower heads."}]
]);
group({model:"lilac", cat:"shrub", sci:"Syringa", sun:FULL, zone:[3,7], bloom:["05-20","06-10"], foliage:0x436a34, stem:0x6a5a48, winter:"bare"}, [
  ["Lilac 'Bloomerang Dwarf Purple'", 3, 3, 0x9A62C0, {sci:"Syringa 'SMNJRPU'", bloom:["05-18","06-08"], note:"The smallest reblooming lilac: purple in May, then again from midsummer to frost."}],
  ["Lilac 'Scentara Double Blue'", 7.5, 7, 0x9A84CC, {sci:"Syringa × hyacinthiflora 'SMNSHBBL'", zone:[2,8], bloom:["05-10","05-28"], note:"Full-sized double flowers in purple-blue, intensely fragrant and early."}],
  ["Lilac 'Baby Kim'", 2.75, 3, 0xC898C8, {sci:"Syringa 'SMNSDTP'", zone:[3,8], bloom:["05-28","06-15"], fall:0x6a2a44, note:"Miss Kim as a round two to three foot ball, covered in purple, scented flowers."}]
]);
group(BAR, [
  ["Barberry 'Sunjoy Mini Maroon'", 2, 2.25, null, {sci:"Berberis thunbergii 'NCBT1'", foliage:0x4a1a28, foliage2:0x7a2634, fall:0xA8242A, note:"Deep maroon leaves on a neat dwarf that sets almost no seed."}],
  ["Barberry 'Sunjoy Mini Saffron'", 2, 2.25, null, {sci:"Berberis thunbergii 'Kasia'", foliage:0xD6C038, foliage2:0xE08A32, fall:0xD04A22, note:"Bright yellow foliage with orange new growth on a dwarf that sets almost no seed."}],
  ["Barberry 'Sunjoy Mini Salsa'", 2, 2.25, null, {sci:"Berberis thunbergii 'Mimi'", foliage:0x9a2430, foliage2:0xC8403A, fall:0xC8281E, note:"Bright red foliage on a dwarf that sets almost no seed."}],
  ["Barberry 'Sunjoy Citrus'", 2.5, 3, null, {sci:"Berberis thunbergii 'Koren'", foliage:0xB8C83A, foliage2:0xD0DA5A, fall:0xE08A2A, note:"Lemon yellow foliage that resists sunburn, on a rounded plant."}],
  ["Boxwood 'Sprinter'", 3.5, 3.5, null, {sci:"Buxus microphylla 'Bulthouse'", sun:ANY, zone:[5,9], foliage:0x3f7030, winter:"evergreen", stem:0x5a4a3a, foliage2:0x6f9c44, opt:{leaf:"box"}, note:"A fast-growing, glossy evergreen for low hedges."}],
  ["Wintercreeper 'Gold Splash'", 1.75, 2.25, null, {sci:"Euonymus fortunei 'Roemertwo'", sun:FP, zone:[5,8], foliage:0x35642a, foliage2:0xE8D24A, winter:"evergreen", stem:0x5a5a34, opt:{low:true, edge:true, leafSize:.27}, note:"Large, round evergreen leaves with wide gold edges on a low spreader."}]
]);
group({...BAR, model:"columnar"}, [
  ["Barberry 'Sunjoy Gold Pillar'", 4, 2, null, {sci:"Berberis thunbergii 'Maria'", foliage:0xCCCC3C, foliage2:0xE08A3A, fall:0xE0601E, note:"Orange-red new growth on a gold column that stands up to full sun. Orange-red in fall."}]
]);
group({model:"vine", cat:"shrub", sun:FP, stem:0x7a6a50, winter:"bare", note:"A climber, drawn on an obelisk."}, [
  ["Honeysuckle 'Kintzley's Ghost'", 10, 5, 0xDCE2D4, {sci:"Lonicera reticulata 'Kintzley's Ghost'", zone:[4,8], bloom:["06-05","10-10"], flower2:0xE8D24A, foliage:0x6e9676, opt:{leaf:"round", leafSize:.27, head:"bract", headSize:.27, cover:.42}, note:"A climber grown for its silver-dollar bracts, like eucalyptus, each round a cluster of yellow flowers in June. Drawn on an obelisk."}],
  ["Honeysuckle 'Scentsation'", 9, 4, 0xF2E4A0, {sci:"Lonicera periclymenum 'Scentsation'", zone:[4,9], bloom:["06-01","09-10"], flower2:0xF0C23A, foliage:0x4a7a3c, opt:{leaf:"oval", leafSize:.3, head:"tubes", headSize:.32, cover:.24}, note:"Very fragrant yellow and cream flowers from spring to late summer, then red berries. A climber that isn't invasive; drawn on an obelisk."}],
  ["Clematis 'Sweet Summer Love'", 11, 5.5, [0xA82A62, 0x8A3A96, 0x8048A0], {sci:"Clematis 'Bokratwo'", zone:[4,9], bloom:["07-05","09-20"], flower2:0xF0E8C8, foliage:0x3f6e38, opt:{leaf:"heart", leafSize:.24, head:"single", headTex:"flower:clematis", headSize:.36, cover:1, from:.35}, note:"Hundreds of small, scented flowers that open cranberry and age to violet, for two months from July. A climber, drawn on an obelisk."}]
]);

/* ================================================================ EVERGREENS */
/* Evergreen shrubs. winterFoliage: the colour the needles turn in the cold. */
const EVG = {model:"conifer", cat:"evergreen", sun:FULL, zone:[3,7], foliage:0x3d6a2c, stem:0x5a4636, winter:"evergreen", symbol:"foliage"};
group({...EVG, sci:"Thuja occidentalis", opt:{form:"globe", leafTex:"leaf:arborvitae"}}, [
  ["Globe Arborvitae 'Hetz Midget'", 2, 2, null, {sci:"Thuja occidentalis 'Hetz Midget'", k:"arborvitae-hetz-midget", winterFoliage:0x4a6230, note:"A dense little globe of rich green, flat-sprayed foliage that needs no shearing."}],
  ["Globe Arborvitae 'Planet Earth'", 4, 4, null, {sci:"Thuja occidentalis 'RutThu4'", sun:FP, zone:[4,8], foliage:0x3f7030, note:"Perfectly round without pruning, and resistant to needle blight."}]
]);
group({...EVG, sci:"Juniperus horizontalis", opt:{form:"spreading", leafTex:"leaf:juniper"}, note:"A low, spreading carpet for banks, edges and the front of a bed."}, [
  ["Creeping Juniper 'Andorra Compact'", 1.5, 4, null, {sci:"Juniperus horizontalis 'Plumosa Compacta'", foliage:0x5f8a54, winterFoliage:0x6a4a5a, note:"Feathery light green foliage that turns plum-purple for fall and winter."}],
  ["Creeping Juniper 'Blue Chip'", .8, 4, null, {sci:"Juniperus horizontalis 'Blue Chip'", sun:FP, foliage:0x587c94, winterFoliage:0x5f6488, note:"Very low, with outstanding steel-blue colour all season."}]
]);
group({...EVG, sci:"Pinus mugo", zone:[2,7], foliage:0x3a6a2a, opt:{form:"mound", leafTex:"leaf:pine"}}, [
  ["Mugo Pine", 4, 4.5, null, {note:"A rugged, bright green mound. Stays dwarf if the spring candles are pinched."}],
  ["Mugo Pine 'Slowmound'", 2.5, 3.5, null, {sci:"Pinus mugo 'Slowmound'", foliage:0x34602a, note:"A dense, slow mound that rarely needs pruning; about two feet in ten years. Salt tolerant."}]
]);
group({...EVG, sci:"Picea pungens", foliage:0x5c839c, opt:{form:"flat", leafTex:"leaf:spruce"}}, [
  ["Dwarf Globe Blue Spruce", 4, 5.5, null, {sci:"Picea pungens 'Glauca Globosa'", note:"A flat-topped, densely branched bun of bright blue needles. Very slow."}],
  ["Dwarf Globe Blue Spruce tree form", 6, 5.5, null, {sci:"Picea pungens 'Glauca Globosa'", opt:{form:"flat", leafTex:"leaf:spruce", trunk:2.6}, note:"The blue globe grafted on a standard: a blue ball on a stem."}],
  ["Dwarf Blue Spruce 'Sester Dwarf'", 7, 4.5, null, {sci:"Picea pungens 'Sester Dwarf'", zone:[2,7], opt:{form:"cone", leafTex:"leaf:spruce"}, note:"A perfect, slow, miniature Colorado spruce: classic cone, stunning blue."}],
  ["Dwarf Norway Spruce 'Pumila'", 3.5, 3.5, null, {sci:"Picea abies 'Pumila'", sun:FP, foliage:0x2f5228, opt:{form:"mound", leafTex:"leaf:spruce"}, note:"A nest-type spruce: rounded when young, spreading with age, with short dark needles."}]
]);
group({...EVG, opt:{form:"globe", leafTex:"leaf:spruce"}}, [
  ["Blue Spruce 'Roundabout'", 2, 2.5, null, {sci:"Picea pungens 'Roundabout'", zone:[2,7], foliage:0x6a94ae, k:"spruce-roundabout", note:"An Iseli introduction: a tight, round ball of bright blue needles that stays small without shearing."}],
  ["Korean Fir 'Ice Breaker'", 1.5, 2.5, null, {sci:"Abies koreana 'Ice Breaker'", zone:[5,7], sun:FP, foliage:0xb4c6c2, k:"fir-ice-breaker", note:"A miniature bun. Each needle curls back to show its white underside, so the whole plant looks frosted."}],
  ["Dahurian Larch 'Romberg Park'", 2.5, 3, null, {sci:"Larix gmelinii 'Romberg Park'", cat:"shrub", zone:[2,6], foliage:0x6f9a4a, fall:0xd8b030, winter:"bare", k:"larch-romberg-park", note:"A dwarf globe larch: soft, bright green needles that turn gold in fall and drop, leaving a twiggy ball for winter."}]
]);
group({...EVG, sci:"Thuja occidentalis", opt:{form:"cone", leafTex:"leaf:arborvitae"}}, [
  ["Arborvitae 'Primo'", 4, 1.25, null, {sci:"Thuja occidentalis 'IslPrim'", zone:[3,8], foliage:0x2f5a2a, winterFoliage:0x4a5a30, k:"arborvitae-primo", note:"A slow, narrow, sculptural little column of dark green, tightly layered foliage. About four feet in ten years."}]
]);
group({...EVG, sci:"Taxus × media", sun:ANY, zone:[4,7], foliage:0x24481f, opt:{form:"mound", leafTex:"leaf:yew", reach:true}}, [
  ["Yew 'Dark Green'", 4, 6.5, null, {sci:"Taxus × media 'Dark Green'", note:"For hedges and foundations, in sun or shade, as long as the soil drains. Red berries in summer."}],
  ["Yew 'Taunton'", 3.5, 5, null, {sci:"Taxus × media 'Tauntonii'", note:"A slow, spreading yew that takes shade and resists winter burn. Easy to prune."}]
]);

group({...EVG, sci:"Thuja occidentalis", sun:FP, zone:[3,8], opt:{form:"globe", leafTex:"leaf:arborvitae"}}, [
  ["Globe Arborvitae 'Anna's Magic Ball'", 2.5, 3, null, {sci:"Thuja occidentalis 'Anna van Vloten'", foliage:0x93a83a, winterFoliage:0x9a9438, note:"A bright gold ball, under three feet, that keeps its shape and colour all year."}],
  ["Globe Arborvitae 'Tater Tot'", 2.25, 2.75, null, {sci:"Thuja occidentalis 'SMNTOBAB'", foliage:0x4a7a38, winterFoliage:0x56683a, note:"A dense little potato of an arborvitae for the front of a bed or a low hedge."}]
]);
group({...EVG, sci:"Thuja occidentalis", sun:FP, opt:{form:"cone", leafTex:"leaf:arborvitae"}}, [
  ["Arborvitae 'Sting'", 18, 1.5, null, {sci:"Thuja occidentalis 'SMNTOO'", zone:[3,8], foliage:0x34602c, winterFoliage:0x4a5a32, note:"An evergreen exclamation point: fifteen to twenty feet tall and only a foot and a half across."}],
  ["Arborvitae 'Spring Grove'", 25, 10, null, {sci:"Thuja plicata 'Grovepli'", zone:[5,8], foliage:0x3a6a2e, winterFoliage:0x3f6230, note:"A hardy western arborvitae for tall, fast screens, and one that deer tend to leave alone."}],
  ["False Cypress 'Soft Serve'", 15, 6, null, {sci:"Chamaecyparis pisifera 'Dow Whiting'", zone:[4,8], foliage:0x4f7f46, winterFoliage:0x4f7448, note:"A soft, dense cone of ferny green with blue undersides that never needs shearing."}]
]);
group({...EVG, sci:"Microbiota decussata", sun:ANY, opt:{form:"spreading", leafTex:"leaf:arborvitae"}}, [
  ["Siberian Cypress 'Celtic Pride'", 1.5, 5, null, {zone:[2,7], sci:"Microbiota decussata 'Prides'", foliage:0x4f8038, winterFoliage:0x6a4f3a, note:"Feathery evergreen carpet like a soft juniper, but one that grows in shade. Bronze in winter."}]
]);

/* ---------------------------------------------------------------- lookups */
const BY_KEY = new Map(PLANTS.map(p=>[p.k, p]));
/* keys used by plans saved before the full catalogue */
const ALIASES = {"russian-sage":"russian-sage-denim-n-lace", "hosta-patriot":"hosta-francee", "ninebark-little-devil":"ninebark-summer-wine",
  "smokebush-golden-spirit":"smokebush-lilla", "smoke-tree-royal-purple":"smokebush-lilla"};
/* Plans can outlive the catalog: an unknown key still draws, as a grey mound. */
const UNKNOWN = {k:"?", n:"Unknown plant", sci:"", cat:"perennial", model:"cushion", h:1.5, w:1.5, flower:null,
                 foliage:0x7a8274, sun:ANY, zone:[1,13], opt:{}, note:"This plant is not in the catalog."};
/* A plan's own varieties. No catalogue holds every plant, so a plan can carry
   copies of catalogue entries with their own name, size, colours and bloom
   time:  {k:"my-…", base:<catalogue key>, n, h, w, foliage?, flower?, bloom?}
   They draw on the base entry's growth form at the new size. */
const CUSTOM = new Map();
function customEntry(c){
  const base = BY_KEY.get(c?.base) || BY_KEY.get(ALIASES[c?.base]);
  if(!base || typeof c.k !== "string") return null;
  const h = Math.max(.2, Math.min(30, +c.h || base.h)), w = Math.max(.3, Math.min(30, +c.w || base.w));
  const p = {...base, k:c.k, n:String(c.n || base.n).slice(0, 80), h, w, custom:true, base:base.k,
             note:"Your own variety, drawn on the form of "+base.n+"."};
  p.opt = {...base.opt};
  if(p.opt.trunk) p.opt.trunk *= h/base.h;
  if(Number.isFinite(c.foliage)){ p.foliage = c.foliage; delete p.foliage2; }
  if(base.flower != null && Number.isFinite(c.flower)){ p.flower = c.flower; delete p.mix; }
  if(base.bloom && c.bloom && /^\d\d-\d\d$/.test(c.bloom.from) && /^\d\d-\d\d$/.test(c.bloom.to) && c.bloom.from < c.bloom.to) p.bloom = {from:c.bloom.from, to:c.bloom.to};
  return p;
}
export function setCustomPlants(list){
  CUSTOM.clear();
  for(const c of Array.isArray(list) ? list : []){ const p = customEntry(c); if(p) CUSTOM.set(p.k, p); }
}
export function customPlants(){ return [...CUSTOM.values()]; }
export function plantByKey(k){ return CUSTOM.get(k) || BY_KEY.get(k) || BY_KEY.get(ALIASES[k]) || UNKNOWN; }

export function winterHabit(p){
  return p.winter || (p.cat === "evergreen" ? "evergreen" : p.cat === "shrub" ? "bare" : p.cat === "grass" ? "standing" : "dormant");
}
const seqAt = (c, t)=>{
  if(!Array.isArray(c)) return c;
  const f = Math.max(0, Math.min(1, t))*(c.length - 1), i = Math.min(c.length - 2, Math.floor(f)), k = f - i;
  const ch = s=>Math.round(((c[i] >> s) & 255)*(1 - k) + ((c[i+1] >> s) & 255)*k);
  return ch(16) << 16 | ch(8) << 8 | ch(0);
};
/* a bloom's colours part-way through its season: [main, second] */
export function flowerColors(p, phase){
  if(p.flower == null) return null;
  const aging = Array.isArray(p.flower);
  const a = seqAt(p.flower, aging ? phase - .08 : 0);
  const b = p.flower2 != null ? seqAt(p.flower2, phase + .1) : aging ? seqAt(p.flower, phase + .22) : a;
  return [a, b];
}
/* The colour of a plant on the plan: its flowers at their peak, else its leaves. */
export function symbolColor(p){
  if(p.flower == null || p.symbol === "foliage") return p.foliage;
  return seqAt(p.flower, .5);
}

export function sunClass(hours, fullSunHours){
  return hours >= fullSunHours ? "full" : hours >= 4 ? "part" : "shade";
}
export const SUN_LABEL = {full:"Full sun", part:"Part sun", shade:"Shade"};
export function sunNeeds(p){
  const has = k=>p.sun.includes(k);
  return has("full") && has("shade") ? "Sun or shade" : has("full") && has("part") ? "Full to part sun"
       : has("part") && has("shade") ? "Part sun to shade" : SUN_LABEL[p.sun[0]] || "Any exposure";
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const part = md=>{ const d = +md.slice(3); return (d <= 10 ? "early " : d <= 20 ? "mid " : "late ") + MONTHS[+md.slice(0,2)-1]; };
export function bloomText(p){
  if(!p.bloom) return "Foliage plant";
  const a = MONTHS[+p.bloom.from.slice(0,2)-1], b = MONTHS[+p.bloom.to.slice(0,2)-1], what = p.bloomLabel || "Blooms";
  return a === b ? what+" in "+a : what+" "+part(p.bloom.from)+" to "+part(p.bloom.to);
}
const mdDay = md=>{ const [m, d] = md.split("-").map(Number); return Date.UTC(2001, m-1, d)/86400000; };

/* What a plant looks like on a given day.
   md       "MM-DD", already shifted for the hemisphere
   growing  whether the plan's leaf season is on
   fall     0…1 through the last weeks before leaf drop
   Returns {state, bloom, spent, phase, fall}:
     state  "growing" | "evergreen" | "dormant" | "standing" | "heads" | "bare"
     bloom  inside the flowering window; phase runs 0…1 through it
     spent  flowering is over but the dried heads are still on the plant */
export function plantPhase(p, {md, growing, fall}){
  const wh = winterHabit(p), keeps = wh === "standing" || wh === "heads";
  if(!growing && wh !== "evergreen") return {state:wh, bloom:false, spent:keeps && !!p.bloom, phase:1, fall:0};
  let bloom = false, spent = false, phase = 0;
  if(p.bloom && growing){
    bloom = md >= p.bloom.from && md <= p.bloom.to;
    if(bloom) phase = (mdDay(md) - mdDay(p.bloom.from))/Math.max(1, mdDay(p.bloom.to) - mdDay(p.bloom.from));
    else if(md > p.bloom.to && keeps){ spent = true; phase = 1; }
  }
  return {state: wh === "evergreen" ? "evergreen" : "growing", bloom, spent, phase, fall: p.fall != null ? fall : 0};
}
export function phaseKey(p, ph){
  return ph.state + (ph.bloom ? "+b"+(Array.isArray(p.flower) || Array.isArray(p.flower2) ? Math.round(ph.phase*10) : "") : "")
       + (ph.spent ? "+s" : "") + (ph.fall > 0 ? "+f"+Math.round(ph.fall*4) : "");
}

/* The numbered key for one bed: each kind of plant once, in the order it was
   first planted, with how many there are. Repeated plants share a number. */
export function bedLegend(bed){
  const rows = [], at = new Map();
  for(const pl of bed.plants || []){
    let r = at.get(pl.k);
    if(!r){ r = {k:pl.k, plant:plantByKey(pl.k), no:rows.length+1, count:0}; at.set(pl.k, r); rows.push(r); }
    r.count++;
  }
  return rows;
}
