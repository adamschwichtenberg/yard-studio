# Yard Shade Studio

Plan a yard and see where the shade falls, at any time of day, on any date, anywhere on Earth.

## v2: the living diorama (this branch)

Inspired by three pieces of web work: Lusion's *Of the Oak* (a procedurally grown oak as a living system), Shader's *eHealth Arena* (a scene presented as a diorama on a studio plinth), and Gavin Shapiro's *Firewood* (scanned materials, soft light). v1 is kept unchanged on the `claude/yard-shade-simulator-threejs-q8uehi` branch.

- **Botanical trees.** Every tree is grown, not modelled:
  - **Broadleaves** grow by space colonization (branches reach toward light points filling the species' crown), then fan into fine twigs, and taper by the pipe model.
  - **Conifers** are built from five branch frames (mound, tiers, upright arms, draping, weeping) and a handful of kinds of shoot, drawn needle by needle at life size; big trees wear whole forked branch ends. The everyday spruces, firs, pines, arborvitae, junipers and weeping Alaska cedars are in `src/botany/coniferSpecies.js`.

    ![The spruces, firs, pines, arborvitae, junipers and weeping Alaska cedars](docs/trees-conifers.jpg)
  - **Spruces, firs and upright junipers** carry modelled branch ends: round, needled shoots forking off a leader, packed close enough that only glimpses of the trunk show. Young trees branch finer than old ones, so a five-foot spruce is as full as a fifty-foot one. Upright mugo pines grow as a full teardrop.

    ![Spruces, junipers and a mugo pine before and after, newly planted and grown](docs/trees-spruces-junipers.jpg)
  - **Training.** Weeping conifers have a Training section in the inspector. Turn on "Shape it myself" to stake one straight, wind it up in a serpentine, arch it over or let it run as a ground cover, and set its bend, limb spread, weep and direction. Arches and ground covers change the tree's height and width, so the shade follows, and turning the switch off puts it back.

    ![Four weeping conifers, each trained in different ways](docs/trees-weeping-training.jpg)
  - **Named conifers** (MrMaple's top 25 of 2026) use the same parts. Each has its own colors through the year: Chief Joseph turns gold in winter, Mac's Gold flushes yellow in spring, Pusch carries red cones, and the dawn redwoods, bald cypresses and larch drop their needles. Each variety is a block of settings in `src/botany/conifers.js`. Sizes and growth follow Iseli Nursery's figures where Iseli grows the plant ([sources](docs/botany.md)).

    ![The 25 named conifers](docs/trees-named-conifers.jpg)
  - **Sester Farms' conifers.** Every named conifer the nursery sells is in the library, from six-inch carpet junipers to a 100 ft dawn redwood. Search "Sester" to list all 138. Their settings are in `src/botany/coniferCatalog.js`. Plants under 2 ft stay that low, and spreading junipers grow by width.

    ![The 112 conifers added from Sester Farms' catalogue](docs/trees-sester-conifers.jpg)
  - **Iseli Nursery's conifers.** Every pine, spruce, juniper, fir, false cypress and true cedar on Iseli's site is in the library, with Iseli's garden sizes and inches a year. Search "Iseli" to list all 298, plus six more from its other pages (Sester's Iseli Foxtail spruce comes up too). Their settings are in `src/botany/iseliConifers.js`, where a variety is one line: a foliage kit, a habit at its size, and its colors.

    ![Firs, cedars, false cypresses and junipers added from Iseli's catalogue](docs/trees-iseli-conifers-1.jpg)
    ![Spruces and pines added from Iseli's catalogue](docs/trees-iseli-conifers-2.jpg)
    ![Mugo and Oregon Green pines before and after the bushier foliage, beside a spruce](docs/trees-bushy-pines.jpg)
  - **Conifer Kingdom's 25 most popular conifers.** Search "Conifer Kingdom" to list them. The eight no other list had, among them Whipcord cedar, Compressa juniper and the weeping giant sequoia, are in `src/botany/kingdomConifers.js`.

    ![The eight conifers added from Conifer Kingdom's list, in July and January](docs/trees-conifer-kingdom.jpg)
  - **Garden-center staples.** The 18 pines, spruces and junipers that turned up on at least 4 of 12 garden-center, online and wholesale lists and were missing here, such as Mint Julep juniper, Mops mugo and plain Oriental spruce. Search "garden center" to list them. Their settings are in `src/botany/commonConifers.js`.

    ![The 18 garden-center conifers](docs/trees-common-conifers.jpg)
  - **NDSU's introductions.** Every tree and shrub on North Dakota State University's NDSU Select list except the three ashes: 19 trees and 3 bed shrubs are new, such as Hyland Guard mountain pine, Copper Curls Pekin lilac and Fireflare Orange azalea. Three barks, and leaves for sycamore, katsura, pear and Japanese elm, were made for them. Search "NDSU" to list them.

    ![NDSU's new trees and shrubs, with four that were already here](docs/trees-ndsu.jpg)
  - **The next most common deciduous trees.** 46 zone 4 and 5 trees seen most in city tree records and on garden-center lists: crabapples (Pink Spires, Ruby Tears, Louisa), magnolias, redbuds, flowering cherries, beeches, oaks, honeylocusts, black walnut, yellowwood, goldenrain tree, pawpaw and more. Small grafted weepers now arch over and hang from the top of their stem, and there are new leaves (walnut, chinkapin oak, paperbark maple, pink-edged tricolor beech), flowers (goblet and star magnolias, double cherry, kousa bracts, silver pussy willow catkins) and barks (cinnamon curls, smooth beech gray).

    ![The 46 deciduous trees](docs/trees-next-46.jpg)
  - **Leaves** are individual instances in the species' true shape and arrangement: opposite pairs on maples, alternate on lindens, a fiddle outline on bur oak, pinnae on honeylocust. They're lit from both sides, with pale undersides and sun glowing through.
  - **647 trees.** 591 are tagged with their USDA hardiness range (zones 2–9): sugar, red, silver and Japanese maples, boxelder, northern pin and red oaks, Kentucky coffeetree, buckeyes, Japanese tree lilac, serviceberry, Canada Red chokecherry, plums, hawthorns, mountain ash, pagoda and flowering dogwoods, ironwood, blue beech, ginkgo, tamarack, magnolia, redbud, sweetgum, tulip tree, black gum, firs, white and Scotch pines, weeping white spruce, and the trees already in many older yards (green ash, cottonwood, Siberian elm).
  - 56 more come from northern garden-centre lists (Freeman, sugar and Amur maples, lindens, disease-resistant elms, oaks, a dozen crabapples, Amur chokecherries, smoke trees, tree lilacs, catalpa, and more arborvitae, junipers and spruces). These grow from the closest species profile and have no zone tag yet.
  - Japanese maples also carry winged seeds where the variety is known for them (pink on North Wind, red on Bloodgood, a brief red flush on Wabi Sabi) and their own young-twig color, which shows most in winter. Each variety is a block of settings in `src/botany/maples.js`.
  - Special growth where the species needs it: pagoda dogwood in flat tiers, weeping white spruce with limbs hanging against the trunk, tamarack needles that turn gold and drop, compound leaves (ash, coffeetree, buckeye, mountain ash), a fan for ginkgo, square-tipped tulip tree leaves, braided scale-leaf sprays for junipers (distinct from arborvitae's flat fans).
  - **Research.** Species data comes from arboretum and extension fact sheets; see [docs/botany.md](docs/botany.md).
- **Seasons in the trees.** Everything is timed from the leaf-out and leaf-drop dates, shifted per species (buckeyes leaf out a week early and are bare by mid-September; Kentucky coffeetree is two weeks late and drops early; willows hold on late). The shade maps follow the same calendar.
  - Leaves expand over the fortnight after leaf-out.
  - Fall colour starts on the outer leaves; then leaves drop a few at a time, and litter builds under the tree and is gone three weeks later.
  - Crabapples (Prairifire, Snowdrift) and Honeycrisp apple blossom for two weeks at leaf-out; Honeycrisp's apples ripen red in September. Redbud, magnolia, plums and serviceberry flower on bare wood. Lilac plumes open in June. Hydrangea panicles go lime, then white, then pink.
  - Prairifire's maroon spring leaves settle to a dark red-bronzed green, and Canada Red chokecherry turns deep red through June; ginkgo turns gold and drops nearly all at once.
  - Lindens carry their June bracts; acorns, pods, crabapple fruit and alder cones hang into winter; spruces carry their cones.
- **Trees grow over time.** Give a tree the year it was planted, its height at planting and (optionally) your own growth rate; new trees go in this year at nursery size, then use **Trees in** on the sun card to see the yard 5, 10 or 20 years on.
  - Each species grows at its own rate, from the Arbor Day Foundation's classes (slow ≤ 12 in a year, medium 13–24 in, fast ≥ 25 in) and extension fact sheets; cultivars can differ (Autumn Blaze ~3 ft a year, Black Hills spruce ~1 ft).
  - Height and width at planting both fill in from the species and can be changed to match the tree as it stands. Narrow trees (columnar birch, Spartan juniper) fill out to their mature width earlier, on their own clock: a Parkland Pillar birch is about 3 ft wide at 7 years and 5 ft by 10.
  - The planting year is a settling-in year; the first growing season is the next spring. Change the growth rate per tree if yours runs faster or slower than the species typical ("Use typical" puts it back).
  - Newly planted trees spend about a growing season per inch of trunk caliper establishing ("sleep, creep, leap"), then grow at full speed, slowing as they near mature height.
  - Broadleaves grow up before they grow out and fill in last, so young trees cast lighter shade; conifers keep their shape.
  - The tree's panel charts height and crown width over the years and lists its size at +5, +10 and +20 years.
- **Fences anywhere.** **Add to yard → Fence** draws a fence you reshape like a driveway: drag posts, add bends, extend past the end. **Make sides reshapeable** (Lot) turns the property-line fence into such fences. Property-line sides can also run part way.
- **Build and Observe.** **Observe** (rail, or **O**) locks the layout and lets you look around, **Walk** the yard at eye height (W A S D, Shift to run, drag to look), or fly a **Drone** from the ground up to 200 ft (Space/E up, Q/C down, scroll for speed). Buildings, decks, fences and tree trunks are solid, and walkers stay inside the property line. In Build, the lock button (**L**) keeps items from being dragged or reshaped by accident.
- **Tutorial.** First launch offers a two-minute, hands-on tutorial in a practice yard: look around, move the sun, read the sun map, plant a tree, jump 10 years ahead and walk the yard. Each step asks for one thing, then says what you're looking at; **Do it for me** helps anyone stuck. A plan you already have open is set aside and comes back at the end. A second guide then walks through your own yard, after **Set up my own yard** or from an empty lot. **Tutorial** in the rail (`src/tour.js`, steps in `src/app.js`) brings both back.
- **Schematic view** marks every tree's centre with a dot.
- **Diorama stage** (Display → Stage).
- **Set up from an address** (welcome card or Lot panel): finds the house and, in North Dakota, its property line; snaps the house outline to the roof in the aerial photo; lets you give each part of the house its own roof; then walks a checklist for tracing the deck, patio, driveway, walks, fences, beds, sheds and trees. Everything runs in the browser from free map services (`src/setup/`). Elsewhere the lot line starts as a stand-in to drag into place.
- **Aerial photo** (layer bar, once a plan is on the map): the photo under the plan, with shadow brightening and a slider to lay it over the yard in plan view.
- **Match a photo of this wall** (Edit this house): mark a wall's corners on your own photo and it is pulled square behind the drawing, to place windows and doors, set the height from a door and pick colours. Photos are not saved in the plan.
- **Find on a map** (Lot panel): search an address with OpenStreetMap's free Nominatim search, line the outline up on Esri aerial imagery (or USGS / street map), drag corners, add or remove them, and bring the shape in to scale. It also sets the plan's location and time zone. Needs the app on its own site; pages shown inside claude.ai can't load outside maps.
- **Plans save themselves.** New plan asks for a name and where to keep it: a .json file on your computer (Chrome and Edge, where the page can write files) or this browser. Changes autosave every 10 minutes, a recovery copy is kept each minute, and the last plan reopens on your next visit. File → Recent plans switches between them.
- **Crabapples** leaf out with the other deciduous trees and bloom on calendar dates: 27 April, fading from 22 May. Deciduous trees leaf out on 21 April by default (plans on the old 5 May default move with it).
- **Opens on a real lot**: a Fargo, ND yard with its house, two sheds, deck, driveway, 30 young trees and a fenced back yard that slopes gently. Start a blank yard from the welcome screen.
  - **Diorama:** the lot is cut from the earth, its edge showing turf over a scanned soil profile, on a plinth in a studio. The sky still lights it. Tilt-shift grows as you pull back.
  - **Landscape:** keeps the open-country view.
- **Sun path.** Today's sun path arcs over the yard with hour beads and the sun riding it.
- **Scanned materials.** CC0 bark, soil, mulch, lawn detail and leaf litter from Poly Haven. Birch bark is painted.
- **Light.** AgX filmic tone mapping, HDR bloom for the sun, softer ambient occlusion.
- **Photo mode** (camera button or **P**). A path-traced still of the current view (three-gpu-pathtracer). It refines while you wait; **Save image** downloads a PNG.


![The planner with the tree inspector open](docs/screenshot.png)

**Just want to run it?** Download the ZIP (or clone) and double-click `yard-shade-studio.html`. It's the whole app in one file and works straight from disk, no install or server needed. Opening `index.html` from disk forwards you to it. An internet connection only adds the web fonts and a sharper sky photo; without one it falls back to the bundled sky.

To work on the code:

```bash
npm install
npm run dev            # http://localhost:5173
npm run fetch-assets   # optional: 4k Poly Haven sky HDRI (~25 MB) into public/hdri
npm run build:standalone   # rebuild yard-shade-studio.html after changing the code
```

`index.html` is the development page: it loads the source modules, so it needs `npm run dev` (browsers block module scripts on `file://` pages).

The original single-file app is kept for reference at `legacy/yard-shade-studio-original.html`.

## What it does

All of the original planner's features are here, in a quieter "field notebook" interface: deep green panels, ivory type, brass accents, Instrument Serif for names and Geist Mono for every number.

- **Layout:**
  - A left icon rail (Lot, Plants, Sun, Items, Display, File). Each opens a flyout panel beside it; click the same icon again to close it.
  - A project card (plan name, place, lot size, save state) and the toolbar along the top.
  - The sun card bottom-left, map layers along the bottom, and the inspector on the right while something is selected.
  - On phones the rail becomes a bottom tab bar, and panels and the inspector open as bottom sheets.
- **Toolbar:**
  - Select, pan and measure.
  - **Add to yard**: a tree from the species library, or a raised bed, planting bed, building, deck, driveway or sidewalk.
  - Plan / 3D / Eye level, frame the lot, centre on the selection, schematic view, undo and redo. Keyboard: 1 / 2 / 3 / 0 / F / G, Esc to cancel or deselect.
- **Map layers:** shadows now, the sun-hours heat map, grid, schematic, and plant symbols for planting beds.
- **Sun card:**
  - Drag the sun arc to set the time, or play the day.
  - Pick a date, click the day-length ribbon to move through the year, or jump to a solstice or equinox.
  - Readouts show sun height, bearing, the shadow cast by a 10 ft object, daylight and solar noon.
- **Species library:** every tree drawn to the same scale.
  - Browse by folder, like a file explorer: Conifers → Spruces → Blue spruces, with a count on each and a trail back. Folders are filed by genus and botanical name in `src/plantFolders.js`.
  - Drag the size slider from a list to extra large cards, or switch to **Details** and click a column to sort by size, growth, zone or flowering.
  - Turn on **Real pictures** to swap the outlines for each tree's 3D model. They are small stored pictures (`src/botany/treePictures.json`); after adding a tree or changing a model, run `npm run tree-pictures` to redraw them.
  - Filter by height, spread, shade, leaf and flower color, flowering month, shape and evergreen or not. Each choice shows how many trees it leaves. **Fits my yard** keeps to your hardiness zone (from the yard's location, or pick one). Sort by name, size, flowering or growth, or search.
  - At the top: **Favorites** (the star on any plant), **Recently used**, **In my yard**, and folders of your own. They are kept in this browser (`src/plantShelf.js`), not in the plan file.
  - **Quick look:** click a picture, or the eye on a small icon, for a large picture of the plant in any month, its details, similar plants and your folders. The large picture is drawn from the 3D model when you ask for it.
  - **Compare** two to four plants side by side at one scale, with their details underneath.
  - Tags flag invasive species and emerald ash borer risk.
  - Place one, or use it to change the species of the selected tree.
- **Build your own tree**, for a species or variety the library doesn't have. Open it from the species library, or press **Save as my own tree** at the end of a tree's panel to start from that tree and the changes you made to it.
  - Name it, choose its species (or type one that isn't listed), and pick the tree it looks most like. That look-alike supplies the leaves, branches, bark and the flowering and leaf calendar, and fills in the rest: crown shape, mature size, where the canopy starts, growth rate, leaf density, colors and hardiness zones. Change what's different.
  - Colors go by season: spring, summer and fall, plus winter for evergreens, or one color all year. Trees that flower or fruit have those colors too. The picture beside the form shows the tree in each season.
  - Your trees sit in **My trees** in the library and work with its search, filters, favorites and compare. They are kept in the browser for every yard and copied into the plan file, so a plan opens whole on another computer. Where the two differ, the later change wins.
  - Editing one changes every tree planted from it, except for its place, planting year and planting size, and any name you gave a single tree. Deleting one takes it out of the menu and leaves the planted ones standing.
  - Named weeping conifers keep their own shape, and other named conifers and Japanese maples offer the crown shapes their branches can fill.
  - ![The tree builder](docs/tree-builder.jpg)
- **Names and looks are separate.** A planted tree remembers which library tree it is drawn as, so renaming it changes only its name.
- **Tree inspector:**
  - A to-scale elevation (height, crown width, a 6 ft figure). Drag its brass line to set **canopy starts at** (ft, 0.5 ft steps). The shade engine uses it too.
  - Crown shape tiles; height, width, canopy and leaf-density sliders; evergreen.
  - A mini plan of the tree's clearance to the property lines.
- **Bed inspector:**
  - A ring gauge of sun hours against daylight.
  - Hour-by-hour sun through the day and average sun for each month of the season.
  - Plants that suit that much sun.
- **Lot & fence:**
  - A plan of the lot with side lengths and fenced sides, lot stats and size.
  - Fence style tiles showing the share of sun each blocks, fence height, density and sides.
  - House angle vs. north with a dial.
- **Yard slope (advanced; on in the sample yard, off in a blank one):** see [Yard slope](#yard-slope).
- **Also:** location and clock (see below), the heat map threshold and bare branches in the off-season, render settings, every object in the yard with its size and distance to the property line, and JSON plan files. Undo and redo keep 60 steps. You can import a property image to trace and scale the lot.

### Planting beds

A planting bed is an in-ground bed of perennials, grasses, groundcovers and shrubs. It sits in the yard like any other object, so it gets the same sun-hours reading and shows up in the 3D views.

![Designing a bed from above](docs/planting-design.png)
![The same bed in 3D](docs/planting-3d.png)

- **Plant library:** 449 perennials, grasses, groundcovers, shrubs and evergreen shrubs, each pictured in bloom from its own 3D model. They are built from single leaves, petals and florets on real branching, so they hold up at eye level and shrubs show their twigs in winter. Open it from **Add to yard → Perennial or shrub**, from **Plants** in the rail, or from the designer. Browse it in folders, sizes and details like the species library; with the same filters plus sun, and **Fits this spot**, which matches your zone and the sun the bed gets.
- **Plants beside the bed:** the designer's panel holds a small version of the library, as a list or icons. It shares the library's folders, search, filters, sorting, favorites and compare. Notes about sun go by the growing season (May to September), whatever date the plan shows.
- **Shape:** any outline. Reshape it corner by corner like a driveway; **Curved edge** runs a smooth curve through the corners. Surface is bark, soil, gravel or lawn.
- **Edging:** optional, for beds and for tree mulch rings. Pick a style in the panel, then its color, sizes and how much the stones vary.
  - Natural edge or a spade-cut edge.
  - Stone: limestone butter sticks with any block length, depth and height, tumbled limestone, Chilton, granite cobbles, fieldstone, stacked flagstone and boulders. Every stone has its own shape and color. Boulders and fieldstone come in eleven varieties, with a slider for how much the stones differ in size.
  - Concrete curb (rounded or slanted), brick (flat, upright or sawtooth), pavers and wall block, and metal.
  - Edging stops where a building, deck or paving already forms the edge.
- **Fullness:** how much soil and mulch is in the bed, from level with the lawn (0%) to brim full (100%). Past that, up to 200%, the bed is mounded and slopes down to its edges. Plants and trees in the bed ride on it. Raised garden beds have the same slider.

![Bed edging in stone](docs/bed-edging.png)
![Boulder varieties, size variation and bed fullness](docs/bed-stone-and-fill.png)
- **Edit this bed** (or double-click the bed) opens the designer:
  - The view drops to Plan and frames the bed. Trees whose canopy would cover it step aside while you work.
  - Pick a plant in the palette, then click in the bed once for each one. Esc stops placing.
  - Plants go exactly where you click. There is no grid, and circles may overlap or reach past the edge.
  - Drag to move, Alt-drag to copy, Delete to remove. Delete never removes the bed while the designer is open.
- **Symbols or plants:** symbols are the planting-plan view (a circle the width of the mature plant, coloured by its flowers, with an edge that says what kind of plant it is). Plants are the 3D models. The switch is in the designer, and under **Plant symbols** in the map layers for the whole yard. Plan / 3D / Eye level work in both.
- **Numbers:** every plant of a kind carries the same number, listed in the planting key with a count.
- **Sun check:** select a plant to see the hours of sun at that spot and whether it suits the plant. The palette flags plants that want different light from the bed's average.
- **Seasons:** flowers appear inside each plant's bloom dates, and panicle and smooth hydrangeas change colour through theirs (lime, then white, then pink). Leaves take their fall colour before leaf drop. Coneflowers drop their petals and keep their cones. Out of season, perennials are cut back, grasses and seedheads stand tan, hydrangeas keep their dried heads on bare stems, dogwoods show their coloured canes and evergreens stay.
- **Shade:** shrubs and perennials 2.5 ft and taller cast shade in the sun-hours maths, on the lawn, on other beds and on the heat map. A bed's own reading ignores its own plants, so a spot is not called shady because of the plant meant to grow there.

- **Proven Winners shrubs and perennials:** 100 shrubs and vines and 100 perennials from their catalogue, the ones garden-center and online lists carry most, with sizes, zones and bloom times from each plant's own page. Purple Fountain Grass and 16 azaleas and rhododendrons came in with them: the University of Minnesota's Lights azaleas and PJM rhododendrons for cold yards, and five reblooming evergreen azaleas for zone 7 and warmer.

![Azaleas and rhododendrons](docs/plant-azaleas.jpg)
![Some of the shrubs added from Proven Winners' catalogue](docs/plant-new-shrubs.jpg)
![Some of the perennials, and Purple Fountain Grass](docs/plant-new-perennials.jpg)
![The plant library](docs/plant-library.png)
![Hydrangea presets from the QA gallery](docs/plant-models.png)
![Evergreen shrubs](docs/plant-evergreens.png)

#### Plant models

Every variety is a preset on one of 36 parametric growth forms, built like the trees: alpha-tested cards with procedural leaf and flower textures, tubes for stems and a dark inner mass.

| Group | Growth forms |
| --- | --- |
| Perennials | Coneflowers & daisies, hostas, spikes, daylilies, tall clumps (bee balm, phlox, sedum, lilies), globes on stalks, peonies & bushy perennials, astilbes & ferns, ruffled mounds (coral bells), columbines & bleeding hearts, cushions, groundcover mats, upright grasses, fountain grasses, irises, hardy hibiscus, Japanese anemones, foxgloves & lupines, globe thistles & sea hollies, lavender |
| Shrubs | Panicle hydrangeas, mophead hydrangeas, arching shrubs (weigela, forsythia), upright shrubs (dogwood, ninebark, viburnum, smokebush), cut-leaf shrubs (sumac, elderberry), mounding shrubs (spirea, potentilla), lilacs, small-leaved mounds (barberry, boxwood), columnar shrubs, azaleas & rhododendrons, shrub roses, rose of Sharon, butterfly bushes, vines on an obelisk |
| Evergreen shrubs | One conifer model with five structures: globe (arborvitae, mugo pine, nest spruce), flat-topped globe (dwarf blue spruce), cone (dwarf Colorado spruce), spreading (creeping junipers, which turn plum in winter) and mounded yews; spruce, pine, arborvitae, juniper and yew foliage |
| Add-on | A standard trunk (`opt.trunk`, in feet) turns any shrub canopy into a patio tree |

`gallery.html` (with `npm run dev`, at `/gallery.html`) renders every preset in bloom, in June, in August, in fall and in winter, plus the texture sheet. It is a development page for checking models and is not part of the standalone build.

Sizes, zones and bloom dates are typical mature figures; check the tag of the plant you buy.

#### Adding plants and models

| To change | Edit | Notes |
| --- | --- | --- |
| The plant list | `src/garden/plants.js` | One row per variety in a `group()` that shares a model and defaults: name, size, flower colour, overrides. The header documents every field. |
| Growth forms and plan symbols | `src/garden/models.js` | `MODELS` registers each form. The forms are short functions in `shrubs.js`, `perennials.js`, `carpets.js`, `border.js`, `showy.js` and `evergreens.js`, built on the shared generators and flower heads in `models.js`. |
| Leaf and flower textures | `src/garden/plantTextures.js` | Painted on a canvas: brightness in red, which of the plant's two colours in green, shape in alpha. One texture serves every colour. |
| How a bed is drawn | `src/garden/beds.js` | Outline, mulch, materials for the date, instancing. |
| Bed edging | `src/garden/edging.js` | `EDGINGS` lists the styles, colors and size ranges, and the panel is drawn from it. Heights come from a `ground(x, y)` function, so edging follows slopes. Grain is painted in `edgingTextures.js`. |
| Bed fill | `src/garden/fill.js` | How high the surface stands at a point in the bed. The surface, plants, trees and sun-hours overlay all ask it. |
| Library pictures | `src/garden/thumbs.js`, `src/botany/treeThumbs.js` | Studio renders of single plants and trees. |

In plan files a bed is `{type:"planting", x, y, rot, poly, smooth, mulch, edging, fill, plants:[{id, k, x, y}]}`: `edging` is `{style, color, form, vary, sizeVary, length, depth, height, courses}` in feet, left out for a natural edge, `fill` runs from 0 to 2, `k` is the catalog key and `x, y` are feet in the bed's own axes.

### Yard slope

Turn on **Advanced: yard slope** in the Lot panel. Turning it off shows the yard level and keeps the slope.

![A back yard that falls 5 ft, with its slope line and settings](docs/yard-slope.jpg)

- **Slope line:** draw it the way the ground runs, set how far it falls or rises, and how much steeper it gets along the way. The land past its far end stays at that height.
- **Height pin:** sets the ground's height at one spot and blends out around it.
- Each has a dot on the yard that moves it and a label you pull up or down. Level lines show the shape of the lawn while you work.
- Buildings and low decks and patios keep level ground under them, and the lawn blends out to meet it. Everything else follows the lawn.
- Shadows, sun hours and the heat map account for it: a shadow reaches further down a slope and less far up it, and a hill can shade what is behind it.

`src/terrain.js` turns the lines and pins into one grid of heights. The lawn is drawn from that grid and `groundHeight(x, y)` reads it, so what stands on the lawn meets it exactly. A level yard has no grid and takes none of these steps. In plan files the slope is `slope:{on, lines:[{id, x0, y0, x1, y1, rise, curve}], pins:[{id, x, y, h, reach}]}`, in feet, with `curve` from 0 (even) to 1.

### Trees

| Group | Species |
| --- | --- |
| Maples | Autumn Blaze, Sienna Glen, Matador, Celebration, Silver, Sugar, Fall Fiesta, Inferno, Apollo (columnar), Emerald Lustre, Crimson King, Crimson Sunset, Royal Red, Flame and Ruby Slippers Amur, North Wind, Alpenglow, Arctic Gold and Arctic Jade (zone 4 Japanese hybrids), Final Fire, First Flame, dwarf Origami, cascading Winter Queen, Ice Dragon, Cascadia and Wabi Sabi, Hot Wings Tatarian (red winged seeds in summer) |
| Lindens | Redmond, Greenspire, Boulevard, Front Yard, Harvest Gold |
| Birches | Parkland Pillar and Dakota Pinnacle (columnar, white bark), River Birch and Northern Tribute (peeling cinnamon bark), Prairie Dream paper birch, single stem or clump |
| Oaks | Bur Oak, Swamp white oak, Prairie Stature, Crimson Spire and Regal Prince (columnar) |
| Elms | Prairie Expedition, Accolade, Cathedral, Princeton, Triumph, Valley Forge |
| Hackberries, honeylocusts, alders | Common Hackberry, Prairie Sentinel (columnar), Thornless and Northern Acclaim Honeylocust (fine leaflets, dappled shade), Prairie Horizon Alder |
| Poplars & aspens | Quaking Aspen, Prairie Gold, Summer Shimmer, Swedish Columnar Aspen, Hybrid Poplar, Robusta, Siouxland, Tower Poplar |
| Willows | Weeping Willow (hanging streamers), Prairie Reflection laurel willow |
| Crabapples | Prairifire, Adams, Courageous, Red Splendor, Rejoice, Royal Raindrops (single stem or clump), Starlite, Sparkling Sprite, Green Wall and Ivory Spear (columnar), and a generic flowering crab. Each blooms in its own colour for about two weeks from leaf-out |
| Cherries & pears | Amur Chokecherry, Klondike, Ming (coppery peeling bark, white flowers), Prairie Gem Pear |
| Small flowering trees | Winter King Hawthorn, Northern Redbud (single stem or clump), European Mountain Ash, Summerfrost Amur Maackia, Royal Purple and Golden Spirit smoke trees (a round head on a short trunk, with a haze of smoke through summer) |
| Tree lilacs | Japanese Tree Lilac clump, Ivory Silk, Snowdance: creamy plumes in early summer |
| Other shade trees | Early Glow Buckeye, Northern Catalpa, Rising Fire Hornbeam, Ironwood, KoolKat Katsura, Espresso Kentucky Coffeetree |
| Hydrangeas | Limelight, Pinky Winky tree forms: panicles from midsummer that go lime → white → pink into fall |
| Spruces | Norway (pendulous branchlets), Columnar Norway, Colorado Blue, Fat Albert, Black Hills, Meyer, Weeping White, Gold Drift |
| Weeping Alaska cedars | Weeping Alaska Cedar ('Pendula'), Jubilee, Strict Weeping, Green Arrow, Sparkling Arrow |
| Pines | Tannenbaum and Hyland Splendor Mugo, Columnar Mugo, Columnar Norway Pine |
| Junipers & arborvitae | Techny, Technito, Emerald Green, Holmstrup, North Pole, Pyramidal and Rushmore arborvitae; Spartan, Moonglow, Medora and Skyrocket junipers. Built as a tight skin of upright sprays on spire and teardrop crowns, with foliage to the ground |

A species can borrow another's foliage, carry its own flower form and bloom window, have its own bark, and grow as a three-stem clump (`lk`, `bk`, `bw`, `bark`, `clump` on its entry in `PRESETS`).

Flowering follows the leaf-out date and the hemisphere, so blossoms appear and drop with the season you pick.

![Species library](docs/species-library.png)
![New species in July: Parkland Pillar birch, quaking aspen, weeping willow, bur oak, Crimson Spire oak, honeylocust, Norway spruce, Techny arborvitae](docs/trees-new-species.png)
![Mid-May: Prairifire and flowering crabapples in bloom, hydrangeas not yet](docs/trees-spring-blooms.png)
![August: crabapple blossoms gone, hydrangea panicles out](docs/trees-summer-hydrangea.png)
![Arborvitae and junipers](docs/trees-arborvitae-juniper.png)
![Bed insights](docs/bed-insights.png)

Plans are stored in feet. Display → Units switches everything on screen to metres (and growth rates to cm a year); the choice is saved in this browser.

## Location, clock and sun angles

The sun position comes from the original's NOAA-based solar maths. It matches suncalc to within 0.2° from Fargo to Sydney to Tromsø; the remaining difference is atmospheric refraction.

- **Location:**
  - Pick a preset, or type any latitude (−90 to 90) and longitude (−180 to 180). North and east are positive.
  - **Use my location** fills them in where the browser allows it.
- **Clock:**
  - **Time zone** (the default) uses the zone's own daylight-saving rules through the browser's time-zone data. That covers Phoenix (no DST), Europe and the southern hemisphere.
  - **Fixed UTC offset** keeps the original manual offset and its US daylight-saving switch. **Offset from longitude** suggests one.
  - If the clock is more than about 2.5 hours from what the longitude implies, the Clock section warns you, because every sun time would look wrong.
- **Edge cases:**
  - Inside the polar circles, the panel reports "Sun up all day" or "Sun below horizon all day" instead of inventing a sunrise.
  - South of the equator, leaf-out and leaf-drop dates shift six months, and the sun arcs through the north.

## Rendering

| Piece | Where |
| --- | --- |
| HDRI sky photo (the physical sky only as a fallback if no photo loads). The HDRI's sun is detected, clamped out of the lighting, and rotated to the solar-maths sun, with house angle vs. north applied. | `src/scene/environment.js` |
| RenderPass → N8AO → ACES → SMAA, half-float buffers, with no tone mapping on the renderer. It switches cleanly between the perspective and plan (orthographic) cameras. | `src/post.js` |
| Procedural trees built in feet from each tree's crown shape (the same profile the shade engine uses), height, spread and density. Broadleaves fill the crown with leaf clumps on a golden-angle spiral, then grow a symmetric skeleton (trunk, scaffold limbs or central leader, branches, winter twigs) to reach them. Conifers grow in whorls with their own habits: spruce (drooping layered sprays), juniper (dense upright scale foliage with berries), pine and mugo (needle tufts, mugo multi-stemmed). Each variety grows consistently, with small per-tree variation in limbs, clump placement and crown outline so plantings don't look cloned. Foliage is a mix of small and medium leaf sprays. Interior leaves are shaded darker; fall colour starts on the sun-facing outer leaves. EZ-Tree supplies only the bark textures. | `src/trees/trees.js` |
| Buildings: foundation, corner boards, fascia and soffit, windows and a door on the wall facing the patio, generated for any outline and merged into a few draw calls | `src/app.js` (`buildingDetails`) |
| Procedural foliage per species. Broadleaf clusters: maple, linden, alder, birch, aspen, poplar, hackberry, elm, bur oak, white oak, swamp white oak, crabapple, hydrangea and general broadleaf. Also honeylocust fronds and willow streamers. Conifer sprays: spruce, juniper, arborvitae and mugo pine. Flower textures: crabapple blossoms and hydrangea panicles. Standard 1024 px, or 2048 px with High tree detail. | `src/trees/leafTextures.js` |
| Procedural lawn (blade strokes plus normal map, mowing stripes along the grid), concrete, pavers, siding and shingles | `src/scene/textures.js` |

- **Sun-hours numbers:** the original's analytic shade engine calculates them. The 3D shadows are for looking; the numbers don't depend on them.
- **Heat-map colours:** they're pre-compensated for the tone curve, so the colour ramp reads the same in the realistic and simple views.
- **Display settings** (render quality, sky and exposure) are saved per browser, not in plan files.

## Performance

- **Renders on demand.** Nothing draws unless something changes: the camera, the sun, the plan or a setting. When idle, the GPU does no work.
- **Shadows only when needed.** The shadow map re-renders only when the sun or the yard changes, never for camera moves.
- **Lighter while moving.** While you orbit, drag or play the day, frames render at 1× resolution without ambient occlusion. One full-quality frame follows when the view settles.
- **No wind and no grass geometry.** The lawn is a texture, not millions of blades.
- **Tree detail** is separate from render quality: Standard, or High (2048 px foliage and about twice the leaf sprays).
- **Render quality presets** in the Display section:

| Preset | Resolution | Ambient occlusion | Shadow map |
| --- | --- | --- | --- |
| Performance | 1× | off | 2048 |
| Balanced (default) | up to 1.5× | half resolution | 4096 |
| Quality | display resolution | full | 4096 |
