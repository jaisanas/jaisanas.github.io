// Details shown when a visitor opens a game. Add a game here, a booth in world.js and a section in index.html.
const shots = (id, ...alts) => alts.map((alt, i) => ({ src: `story/games/${id}-${i + 1}.jpg`, alt }));

export const games = {
  Backstep: {
    made: 'Three.js and plain JavaScript. Plays in the browser and as an Android app.',
    play: 'play/backstep/',
    shots: shots('backstep', 'Backstep title screen', 'Wick the lamplighter walking along the quay', 'A later level of Backstep'),
    body: [
      'Your steps are the clock. Walk right and the world plays forward, walk left and it rewinds, stand still and everything hangs in the air.',
      'Eighteen levels follow Wick, a lamplighter, across a harbour town on the night it packs up to sail away. World time is measured in metres walked, and every moving object is a pure function of it.',
      'An automatic solver checks that every level can be finished and that each mechanic is really needed. The core idea is inspired by RECUR by kaleidoscube; characters, levels, art, music and code are original.',
    ],
  },
  Pipkin: {
    made: 'Unreal Engine 5.8, C++ and Blender. Packaged Mac app.',
    shots: shots('pipkin', 'Pipkin title screen on a tropical beach', 'The first floating island', 'The robot crab boss', 'The windy sky climb'),
    body: [
      'A colourful 3D platformer about a tiny robot on floating islands above a tropical sea.',
      'One polished level: run, hover, punch and use a spring glove, collect coins, rescue lost robots, and beat a big goofy robot crab.',
      'Gameplay is C++, meshes come from Blender scripts, and music and sound are generated from code. A test pilot can play the whole level from start to goal by itself.',
    ],
  },
  'No Stairs': {
    made: 'Unreal Engine 5.8 and C++.',
    shots: shots('no-stairs', 'A dim hallway seen over a pistol', 'A living room lit by one candle', 'The nursery window at night', 'No Stairs title screen'),
    body: [
      'A short first-person horror game set in one small house, with a start and more than one ending.',
      'The one from upstairs hears running, doors and shots, and sees you better when your flashlight is on. Hide in wardrobes, manage stamina, and try to get the power back.',
      'It began with JemGames’ Unreal horror tutorial series. The systems were rewritten in C++ and data tables, and the creature, its senses and the hiding places were added.',
    ],
  },
  'Pale Birch': {
    made: 'Unreal Engine 5.8, C++ and Blender.',
    shots: shots('pale-birch', 'Pale Birch title screen, a car stopped on a forest road', 'Something pale standing between the trees', 'A lit cabin at night'),
    body: [
      'Your car dies on a forest drive at night. Find a battery, fuel and a belt, get back, and leave. Something out there looks a lot like a birch.',
      'It moves while you are not looking and stands like a tree while you are. Running is loud, crouching is quiet, and torchlight holds it back at the cost of your battery.',
      'The creature, car, props, animations and sounds were made for this game. Plant and ground scans are from Poly Haven.',
    ],
  },
  'Forest Explorer': {
    made: 'Blender and Unreal Engine 5.8.',
    shots: shots('forest', 'The explorer in front of two cabins', 'Running along the gravel drive', 'Mossy rocks on the forest trail', 'The forest rendered in Blender'),
    body: [
      'A walkable birch forest with a gravel drive, two cabins and a foot trail past mossy rocks.',
      'The scene follows roe.num77’s Blender forest tutorial and was then turned into a playable world with its own rigged explorer. It later became the setting for Pale Birch.',
    ],
  },
  'Food Tower': {
    made: 'Roblox, Luau and Blender.',
    shots: shots('food-tower', 'Food Tower key art: climb 50 tasty stages', 'Halfway up the tower', 'The start of the climb'),
    body: [
      'A Roblox obstacle course: climb a spiral tower of 50 food-themed stages, from the Bakery Basement to Dessert Heaven.',
      'Twelve kinds of obstacle get reskinned and harder on the way up: pancake steps, noodle beams, bakso bowls, a sushi conveyor and a swinging sambal.',
      'Checkpoints, saved progress, a snack shop and four pieces of gear, including a noodle rope and a cream jetpack.',
    ],
  },
  'Night Shift: Ward 13': {
    made: 'Roblox and Luau. One to four players.',
    shots: shots('night-shift', 'The Orderly at the end of a corridor', 'The fuse box with power restored', 'The waiting room before a shift'),
    body: [
      'Co-op survival horror in a dark hospital. Find five fuses, restore the power and escape through the main exit before the shift ends.',
      'The Orderly patrols the corridors by sight and sound. Crouch, hide in lockers, and watch your flashlight battery.',
    ],
  },
};
