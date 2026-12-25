/* Level data. Units are metres; T is metres walked. See README.md for the format.
 * solids: [x0, x1, yBottom, yTop, oneWay?, look?]
 * movers: keys [T, xLeft, yTop, ease?], w, h                                        */
(function (G) {
  'use strict';
  const D = -9; // how deep ground blocks go
  G.LEVELS = [
    {
      id: 'quay', name: 'First Step', chapter: 'The Quay', theme: 'quay', start: [-3, 0, -3], exit: [53, 2],
      solids: [[-14, -6, D, 9, 0, 'house'], [-6, 16, D, 0], [16, 26, D, 2.6], [38, 62, D, 2], [57, 64, 2, 11, 0, 'house']],
      movers: [
        { id: 'crate', look: 'crate', w: 2, h: 1.3, rope: 1, keys: [[2, 12.6, 9], [11, 12.6, 1.3, 'smooth']] },
        { id: 'barge', look: 'barge', w: 4.6, h: 1.1, keys: [[28.2, 26.1, 1.9], [31.8, 33.3, 1.9]] }
      ],
      npcs: [
        { look: 'fisher', keys: [[-9, 6.5, 0], [4, 6.5, 0], [9, 3, 0]], z: -1.7, says: [[-1, 4, 'Evening, Wick. Moving night at last!'], [5, 10, 'Mind the crane. That crate is my kitchen.']] },
        { look: 'docker', keys: [[0, 19, 2.6], [17, 19, 2.6], [24, 23.5, 2.6]], z: -1.7, says: [[14.5, 19, 'Every brick on the boats by dawn!'], [20, 26, 'And you just STROLL about?']] }
      ],
      hints: [
        { x: [-6, 1], t: '[left] [right]  Walk. The evening walks with you.' },
        { x: [1, 9], t: 'Stop, and it stops. Turn back, and it <b>rewinds</b>.' },
        { x: [9, 16], t: '[jump]  Jump', more: 'Walk right until the crate has landed. Jump onto it, then onto the wall.' },
        { x: [22, 34], t: 'What carries you spends no time of yours.', more: 'Jump onto the barge while it is still at the wall, walk to its front, then jump across.' }
      ],
      story: ['In Lowmere the evening has never come by itself. A lamplighter <b>walks</b> it across town, lamp by lamp.', 'Tonight the whole town is packing up to sail away, and Wick has one last round to walk.']
    },
    {
      id: 'crane', name: 'Undo, Then Do', chapter: 'The Quay', theme: 'quay', start: [0, 0, 0], exit: [41, 1.2],
      solids: [[-12, -3, D, 9, 0, 'house'], [-3, 19, D, 0], [27, 34, D, 0], [34, 47, D, 1.2], [44, 52, 1.2, 10, 0, 'house']],
      movers: [
        { id: 'girder', look: 'girder', w: 8.6, h: 0.6, rope: 1, flag: 'jib',
          keys: [[8, 18.7, 9], [13, 22.5, 9, 'smooth'], [16, 22.5, -7, 'fall']],
          alt: [[8, 18.7, 9], [13, 18.7, 7, 'smooth'], [17, 18.7, 0.05, 'smooth']] }
      ],
      levers: [{ x: 5, y: 0, flag: 'jib', label: 'Lock the crane' }],
      npcs: [
        { look: 'docker', keys: [[0, 8.5, 0], [9, 8.5, 0], [16, 17, 0]], z: -1.7, says: [[6, 10.5, "Somebody lock that crane, she's drifting!"], [14, 18, 'Too late. There goes the bridge.'], ], saysAlt: [[6, 10.5, 'Crane is locked. Easy now...'], [14, 19, 'Ha! Set her down like an egg!']], flag: 'jib' }
      ],
      hints: [
        { x: [3, 7], unless: 'jib', t: '[act]  Pull the lever', more: 'Pull the lever with [act], then walk right.' },
        { x: [15, 20], unless: 'jib', t: "It fell. So walk back to before it did.", more: 'Walk left to the lever, pull it with [act], then come back. The crane will set the bridge down.' },
        { x: [15, 20], when: 'jib', t: 'What you change, <b>stays</b> changed.' }
      ],
      story: ['Things get dropped on a moving night. Walk back, and they were never dropped.', 'But whatever Wick does with their own two hands, the evening does not undo.']
    },
    {
      id: 'ferry', name: 'There and Back', chapter: 'The Quay', theme: 'quay', start: [-2, 0, -2], exit: [-7.4, 3],
      solids: [[-20, -11, D, 12, 0, 'house'], [-11, -6, D, 3], [-6, 12, D, 0], [22, 31, D, 0], [31, 39, D, 9, 0, 'house']],
      movers: [
        { id: 'barge', look: 'barge', w: 4, h: 1.1, keys: [[12.6, 12.1, -0.1], [15.9, 17.9, -0.1]] },
        { id: 'step', look: 'crate', w: 2, h: 1.5, rope: 1, flag: 'hoist', keys: [[0, -5.9, 8.5]], alt: [[0, -5.9, 1.5]] }
      ],
      levers: [{ x: 27, y: 0, flag: 'hoist', label: 'Lower the crate' }],
      npcs: [{ look: 'fisher', keys: [[0, 29, 0], [40, 29, 0]], z: -1.7, says: [[17.5, 21, 'Your lamp is on the OTHER side, Wick.'], [21, 24, 'Handy lever, though.']] }],
      hints: [
        { x: [-6, 7], unless: 'hoist', t: 'The lamp is on that wall. Nothing here is tall enough to reach it.', more: 'Walk right and ride the ferry across. There is a lever on the far side.' },
        { x: [22, 31], unless: 'hoist', t: '[act]  Pull the lever', more: 'Pull the lever with [act]. It lowers the crate by the first wall.' },
        { x: [20, 31], when: 'hoist', t: 'Walk home, and the ferry comes home too.', more: 'Step onto the ferry and keep walking left. If it stops short of the quay, jump.' },
        { x: [-6, 12], when: 'hoist', more: 'Jump onto the crate on the left, then onto the wall.' }
      ],
      story: ['The last ferry only ever crosses once. It has no reason to come back.', 'Unless you walk the evening back, and it was never gone.']
    },
    {
      id: 'onebridge', name: 'One Bridge, Two Gaps', chapter: 'The Quay', theme: 'quay', start: [0, 0, 0], exit: [43, 1.2],
      solids: [[-12, -3, D, 9, 0, 'house'], [-3, 12, D, 0], [19, 30, D, 0], [37, 40, D, 0], [40, 50, D, 1.2], [46, 54, 1.2, 10, 0, 'house']],
      movers: [
        { id: 'girder', look: 'girder', w: 7.4, h: 0.6, rope: 1, flag: 'jib',
          keys: [[20, 29.8, 9], [27, 29.8, 0.05, 'smooth']], alt: [[4, 11.8, 9], [11, 11.8, 0.05, 'smooth']] }
      ],
      levers: [{ x: 5, y: 0, flag: 'jib', label: 'Swing the crane here' }, { x: 24, y: 0, flag: 'jib', label: 'Swing the crane here' }],
      npcs: [{ look: 'docker', keys: [[0, 21.5, 0], [40, 21.5, 0]], z: -1.7, says: [[7, 11.8, 'One girder! They left me ONE!'], [18.5, 23, 'Lovely. Now how do you get off?']] }],
      hints: [
        { x: [3, 12], unless: 'jib', t: 'The crane has one girder, and it is hanging somewhere else.', more: 'Pull the lever with [act], then walk right. The crane lays the girder over this gap.' },
        { x: [19, 30], when: 'jib', t: 'Two gaps. Still one girder.', more: 'Pull the second lever with [act]. It sends the girder on to the next gap.' },
        { x: [19, 30], unless: 'jib', t: 'No way back now. Good thing you are not going that way.', more: 'Walk right. The crane is lowering the girder ahead of you.' }
      ],
      story: ['By ten o’clock the bridges had been packed, all but one.', 'It would simply have to be in two places. Not at once. One after the other.']
    },
    {
      id: 'cart', name: 'Earlier Than You Left', chapter: 'The Quay', theme: 'quay', start: [0.8, 0, 0.8], exit: [23, 3.2],
      solids: [[-19, -9, D, 11, 0, 'house'], [-9, 29, D, 0], [-9, -7, 0, 1.6, 0, 'crates'], [-6, -2, 2.8, 3.2, 1, 'deck'], [10, 17, 2.8, 3.2, 1, 'deck'], [17, 29, 0, 3.2], [26, 34, 3.2, 12, 0, 'house']],
      movers: [
        { id: 'cart', look: 'cart', w: 4.6, h: 0.34, keys: [[4.6, 2, 0.34], [10.1, 10.9, 0.34]] },
        { id: 'b1', look: 'planks', w: 3, h: 0.35, oneWay: 1, solid: [-99, -3.0], keys: [[-3.6, -2, 3.2], [-1.2, -2, -7, 'fall']] },
        { id: 'b2', look: 'planks', w: 3, h: 0.35, oneWay: 1, solid: [-99, 0.0], keys: [[-0.6, 1, 3.2], [1.8, 1, -7, 'fall']] },
        { id: 'b3', look: 'planks', w: 3, h: 0.35, oneWay: 1, solid: [-99, 3.0], keys: [[2.4, 4, 3.2], [4.8, 4, -7, 'fall']] },
        { id: 'b4', look: 'planks', w: 3, h: 0.35, oneWay: 1, solid: [-99, 6.0], keys: [[5.4, 7, 3.2], [7.8, 7, -7, 'fall']] }
      ],
      npcs: [{ look: 'girl', keys: [[-5, -4.5, 3.2], [1, -4.5, 3.2]], z: -1, says: [[-4, 1, 'They always drop the walkway before I get there.'], [-14, -4.6, 'It is standing! You came back EARLIER!']] }],
      hints: [
        { x: [-1.5, 3], t: 'The walkway falls before you can reach it. You need to be there <b>sooner</b>.', more: 'Walk onto the back of the cart and along it to the front. It carries you further than you walk.' },
        { x: [5, 16], y: [-1, 1], t: 'Ride forward. Walk home. What time is it now?', more: 'Get off at the front and walk left, all the way past where you began. Climb the crates and cross the walkway.' },
        { x: [-9, -1.5], more: 'Climb the crates and cross. If the walkway falls too soon, restart and walk further along the cart before getting off.' }
      ],
      story: ['A cart moves you, and asks no time for it.', 'So ride out on the cart, walk back on your own feet, and you are home before you left.']
    },
    {
      id: 'slowboat', name: 'The Quick Way', chapter: 'The Quay', theme: 'quay', start: [0, 0, 0], exit: [45, 0],
      solids: [[-13, -4, D, 9, 0, 'house'], [-4, 10, D, 0], [6.6, 8.4, 0, 1.5, 0, 'crates'], [10, 20.8, 2.6, 3, 1, 'deck'], [20, 27, D, 0], [39.9, 52, D, 0], [48, 56, 0, 9, 0, 'house']],
      movers: [
        { id: 'b1', look: 'barge', w: 4.2, h: 1.1, keys: [[10.6, 10.1, -0.1], [14.4, 15.7, -0.1]] },
        { id: 'b2', look: 'barge', w: 4.6, h: 1.1, keys: [[25.2, 27.1, -0.1], [28, 34.9, -0.1]] }
      ],
      npcs: [{ look: 'girl', keys: [[0, 23, 0], [40, 23, 0]], z: -1.7, says: [[14.6, 19.5, 'You came by water! You are early!'], [23.5, 30, 'You just missed it. Everyone takes the bridge.']] }],
      hints: [
        { x: [-4, 9], t: 'Over the bridge, or down to the barge?', more: 'Climb the crates, then <b>walk</b> off the end. A jump there lands you on the bridge. Walk along the barge as it carries you.' },
        { x: [9.5, 20], y: [2.5, 5], t: 'A fine view of the barge you are not on.', more: 'Walk back left, off the end of the bridge, and drop down to the barge.' },
        { x: [20, 28], late: [-1, 99], t: 'That boat will not wait. Could you have been here <b>sooner</b>?', more: 'Walk all the way back and take the barge instead of the bridge. What carries you spends no time.' },
        { x: [20, 40], late: [-99, -1], more: 'Get on the boat, walk to its front, and jump across.' }
      ],
      story: ['There is a quick way over the water, and a slow one.', 'A bridge costs every step. A boat hardly costs any. So which was the quick one?']
    },
    {
      id: 'treadmill', name: 'Walking on the Spot', chapter: 'The Quay', theme: 'quay', start: [0, 0, 0], exit: [26, 3],
      solids: [[-15, -6, D, 10, 0, 'house'], [-6, 20, D, 0], [20, 34, D, 3], [30, 38, 3, 12, 0, 'house']],
      movers: [
        { id: 'cart', look: 'cart', w: 4.6, h: 0.34, keys: [[8, 10, 0.34], [14, 4, 0.34]] },
        { id: 'load', look: 'crate', w: 2, h: 1.4, rope: 1, keys: [[15, 17.9, 9], [19.5, 17.9, 1.4, 'smooth'], [24.5, 17.9, 1.4], [27, 17.9, 9, 'smooth']] }
      ],
      npcs: [{ look: 'docker', keys: [[0, 23, 3], [40, 23, 3]], z: -1.7, says: [[13, 18.5, 'Crate coming down! Stand clear!'], [19.5, 24, 'There she sits. Not for long!'], [25, 30, 'Too slow! Up she goes again!']] }],
      hints: [
        { x: [-2, 12], t: 'This cart is coming the wrong way. It can push you, or it can <b>carry</b> you.', more: 'Tap [jump] for a small hop onto the front of the cart. A big jump sails right over it. Then keep walking right until you step off the back. You stay in place while the evening goes on.' },
        { x: [14, 20], y: [-1, 1], late: [-99, 1.2], t: 'Too <b>early</b>. The crate still has a way to come.', more: 'You sailed over the cart, so no time was spent on it. Restart, tap [jump] for a small hop onto its front, and walk along it.' },
        { x: [14, 20], y: [-1, 1], late: [5.3, 99], t: 'Too <b>late</b>. The crate has come and gone.', more: 'The cart pushed you back. Restart, tap [jump] for a small hop onto its front, and walk along it.' }
      ],
      story: ['Some nights you walk and walk, and the street does not go anywhere.', 'The evening does, though. It counts every step you take.']
    },
    {
      id: 'hood', name: 'Under the Hood', chapter: 'The Rooftops', theme: 'roofs', start: [0, 0, 0], exit: [36, 3], hood: 1, oil: 5, maxOil: 6,
      solids: [[-12, -3, D, 10, 0, 'house'], [-3, 26, D, 0], [10.4, 12.2, 4, 10, 0, 'arch'], [26, 42, D, 3], [39, 47, 3, 12, 0, 'house']],
      movers: [
        { id: 'gate', look: 'gate', w: 0.6, h: 4, keys: [[7.6, 11, 7.8], [9.8, 11, 4, 'smooth']] },
        { id: 'load', look: 'crate', w: 2, h: 1.4, rope: 1, keys: [[18, 23.95, 10], [25, 23.95, 1.4, 'smooth']] }
      ],
      flasks: [[15.5, 0, 6]],
      npcs: [{ look: 'girl', keys: [[0, 14, 0], [30, 14, 0]], z: -1.8, says: [[7, 13, 'It shuts at half past! Nobody ever makes it!']] }],
      hints: [
        { x: [-3, 9], t: '[hood]  Hold to <b>hood the lantern</b>. In the dark, you walk and the evening waits.', more: 'Hold [hood] a few steps before the gate, while it is still up. Keep holding until you are through.' },
        { x: [9, 11], t: 'Too late? Walk back, and spend your oil <b>before</b> the gate.', more: 'Go back to the lamp post. Then walk right holding [hood], and let go only when you are through the gate.' },
        { x: [13, 17], t: 'Oil. Every hooded step burns some.' },
        { x: [21, 26], y: [-1, 1], t: 'Too <b>early</b> this time. The hood works walking left, too.', more: 'Stand by the wall. Hold [hood] and walk left until the oil is nearly gone. Let go and walk right: the crate will come down.' }
      ],
      story: ['There is a hood on every lamplighter’s lantern, for the wind.', 'Close it, and the evening loses sight of you.']
    },
    {
      id: 'drink', name: 'Empty First', chapter: 'The Rooftops', theme: 'roofs', start: [0, 0, 0], exit: [22, 0], hood: 1, oil: 3, maxOil: 3,
      solids: [[-12, -3, D, 10, 0, 'house'], [-3, 30, D, 0], [13.4, 15.2, 4, 10, 0, 'arch'], [26, 34, 0, 10, 0, 'house']],
      movers: [{ id: 'gate', look: 'gate', w: 0.6, h: 4, keys: [[9, 14, 7.8], [11.8, 14, 4, 'smooth']] }],
      flasks: [[5, 0, 3]],
      npcs: [{ look: 'girl', keys: [[0, 17.5, 0], [30, 17.5, 0]], z: -1.8, says: [[7.5, 14, 'You need TWO lanterns of dark for this one!']] }],
      hints: [
        { x: [-3, 4.2], t: 'A full lantern, and more oil just ahead. That is a waste.', more: 'Hold [hood] from the very first step, until the lantern is empty. Only then pick up the oil.' },
        { x: [5.7, 14], t: 'Oil poured into a full lantern is gone.', more: 'If you are too late, restart. Burn all your oil before the flask, refill, and burn it again on the way to the gate.' }
      ],
      story: ['Wick’s lantern holds three steps of dark. It has never held four.', 'The trick, on a long night, is knowing when to run dry.']
    },
    {
      id: 'steps', name: 'Borrowed Steps', chapter: 'The Rooftops', theme: 'roofs', start: [0, 0, 0], exit: [41, 6.4], edge: [6, 0], hood: 1, oil: 5.6, maxOil: 6, killY: -4,
      solids: [[-12, -4, D, 10, 0, 'house'], [-4, 6, D, 0], [25.6, 31, D, 0.8], [31, 34.2, D, 0.2], [34.2, 46, D, 6.4], [44, 52, 6.4, 15, 0, 'house']],
      movers: [
        { id: 's1', look: 'roof', w: 3, h: 0.7, keys: [[9.4, 7.6, 0.2], [13, 7.6, -9, 'fall']] },
        { id: 's2', look: 'roof', w: 3, h: 0.7, keys: [[12.1, 12.2, 0.8], [15.5, 12.2, -9, 'fall']] },
        { id: 's3', look: 'roof', w: 3, h: 0.7, keys: [[15.7, 16.8, 1.4], [19.1, 16.8, -9, 'fall']] },
        { id: 's4', look: 'roof', w: 3, h: 0.7, keys: [[19.2, 21.2, 1.1], [22.8, 21.2, -9, 'fall']] },
        { id: 'lift', look: 'lift', w: 2.8, h: 0.5, keys: [[30.3, 31.2, 0.7], [34.1, 31.2, 6.4]] }
      ],
      flasks: [[28.5, 0.8, 6]],
      hints: [
        { x: [-4, 7], t: '<b>Mind the gap.</b> These roofs fall, so <b>borrow</b> a few steps from the dark.', more: 'Hold [hood] for the first jump or two, then cross the rest without stopping. You need to be about four steps ahead.' },
        { x: [7, 25.6], more: 'Restart and use most of your oil on the first two jumps. After that, just keep moving.' },
        { x: [29.5, 34.2], y: [-1, 5], t: 'The lift needs <b>later</b>. Step back in the dark, forward in the light, and again.', more: 'Stay on the lift. Hold [hood] and walk left, let go and walk right. Each round lifts you higher.' }
      ],
      story: ['Forty chimneys Wick lights each night, and never once looked down.', 'Tonight the roofs were leaving without them.']
    },
    {
      id: 'gondola', name: 'The Contrary Cradle', chapter: 'The Rooftops', theme: 'roofs', start: [0, 0, 0], exit: [28, 0], edge: [6, 0], hood: 1, oil: 8, maxOil: 8, killY: -4,
      solids: [[-12, -4, D, 10, 0, 'house'], [-4, 6, D, 0], [20, 34, D, 0], [31, 39, 0, 10, 0, 'house']],
      movers: [{ id: 'cradle', look: 'lift', w: 3, h: 0.5, rope: 1, keys: [[1.2, 16.8, 0], [6.5, 6.1, 0]] }],
      hints: [
        { x: [-4, 6], t: 'You walk right, it comes left. How kind.', more: 'Get on, and stay on. It has only just arrived.' },
        { x: [6, 21], t: 'Walking left sends it <b>right</b>. But it is only three steps long.', more: 'Hold [hood] and walk to the right end. Let go and walk to the left end. Repeat until the far roof is close, walk to the right end in the dark, and jump.' }
      ],
      story: ['The painters’ cradle ran on a cord, and the cord ran on the evening.', 'It came when you walked towards it, and left when you turned your back.']
    },
    {
      id: 'held', name: 'Held in the Light', chapter: 'The Rooftops', theme: 'roofs', start: [-1, 0, -1], exit: [36, 2.6], pin: 1, killY: -4,
      solids: [[-12, -4, D, 10, 0, 'house'], [-4, 14, D, 0], [14, 20, D, 2.6], [28.4, 42, D, 2.6], [39, 47, 2.6, 12, 0, 'house']],
      movers: [
        { id: 'block', look: 'masonry', w: 2.4, h: 0.7, pin: 1, keys: [[0, 10.4, 9.6], [9, 10.4, 0.6]] },
        { id: 'span', look: 'bridge', w: 8.6, h: 0.45, pin: 1, keys: [[18.3, 19.9, 2.6], [21, 19.9, -9, 'fall']] }
      ],
      npcs: [{ look: 'fisher', keys: [[0, 5.5, 0], [40, 5.5, 0]], z: -1.8, says: [[3.5, 8, 'That stone hangs there when you stand still...'], [8.6, 14, '...and then it does not.']] }],
      hints: [
        { x: [3, 11], y: [-1, 1], t: '[act]  <b>Lend your flame</b> to a glowing thing. It keeps its moment while you keep walking.', more: 'Walk until the stone is about waist high beside you, and stop. Press [act], jump onto it, then onto the ledge.' },
        { x: [14, 20], y: [2, 4], t: 'One flame. One thing held at a time.', more: 'Go to the edge and press [act] by the bridge before it starts to fall. Then walk across.' }
      ],
      story: ['A flame can be lent. Every lamplighter knows that much.', 'Set in a falling stone, it holds the instant and will not let go.']
    },
    {
      id: 'castoff', name: 'Cast Off', chapter: 'The Rooftops', theme: 'roofs', start: [0, 0, 0], exit: [46, 0], pin: 1, killY: -4,
      solids: [[-12, -4, D, 10, 0, 'house'], [-4, 14, D, 0], [25, 33, D, 0], [41, 53, D, 0], [49, 57, 0, 10, 0, 'house']],
      movers: [
        { id: 'cradle', look: 'lift', w: 2.6, h: 0.5, rope: 1, pin: 1, keys: [[12.3, 14.2, 0], [15.3, 22.2, 0]] },
        { id: 'span', look: 'bridge', w: 8.4, h: 0.45, pin: 1, keys: [[26, 32.8, 0], [28.4, 32.8, -9, 'fall']] }
      ],
      npcs: [{ look: 'girl', keys: [[0, 27.5, 0], [40, 27.5, 0]], z: -1.8, says: [[14.6, 20, 'WHEEEE! Do it again!']] }],
      hints: [
        { x: [4, 14], t: 'It swings away before you can board it. Unless something keeps it here.', more: 'Stop about three steps from the edge, while the cradle is still beside the roof. Press [act] to hold it, then walk on and step aboard.' },
        { x: [14.3, 18.5], y: [-1, 2], t: 'Everything held is <b>owed</b>. Now take your flame back.', more: 'Stand in the middle of the cradle and press [act]. It catches up with the evening all at once, and takes you along.' },
        { x: [25, 33], more: 'Press [act] near the bridge to hold it before it drops. Then cross.' }
      ],
      story: ['What you hold back does not forget. It only waits.', 'And when you let go, it hurries.']
    },
    {
      id: 'errand', name: 'The Errand', chapter: 'The Lighthouse', theme: 'tower', start: [0, 0, 0], exit: [29, 3.2], hood: 1, pin: 1, oil: 0, maxOil: 5, killY: -4,
      solids: [[-14, -5, D, 12, 0, 'house'], [-5, 20, D, 0], [5, 14, 2.8, 3.2, 0, 'deck'], [9.9, 11.7, 3.2, 3.9, 0, 'arch'], [20, 22, D, 2.7], [22, 35, D, 3.2], [32, 40, 3.2, 13, 0, 'house']],
      movers: [
        { id: 'gate', look: 'gate', w: 0.6, h: 2.8, pin: 1, keys: [[8.1, 10.5, 0], [10, 10.5, 2.8, 'smooth']] },
        { id: 'step', look: 'crate', w: 2, h: 1.6, rope: 1, flag: 'hoist', keys: [[0, 1.6, 8.6]], alt: [[0, 1.6, 1.6]] },
        { id: 'span', look: 'bridge', w: 8, h: 0.45, pin: 1, keys: [[9.9, 14, 3.2], [12.6, 14, -9, 'fall']] }
      ],
      levers: [{ x: 17.5, y: 0, flag: 'hoist', label: 'Lower the hoist' }],
      flasks: [[6.2, 3.2, 3]],
      hints: [
        { x: [3, 10], y: [-1, 1], unless: 'hoist', t: 'The gate is closing. The lever is behind it.', more: 'Stop as soon as you can reach the gate, while it is still low. Press [act] to hold it, then jump over.' },
        { x: [14, 20], y: [-1, 1], when: 'hoist', t: 'Something came down, back where you started.', more: 'Go back over the gate to the start. The crate there is now a step up to the walkway.' },
        { x: [5, 14], y: [3, 5], t: 'You will reach that bridge a moment too late. Unless the evening waits.', more: 'Take the oil. Hold [hood] along the walkway, let go near the bridge, press [act] to hold it, and cross.' }
      ],
      story: ['The old lighthouse was too heavy to pack. It stays behind, to see the boats off.', 'Wick had one flame, one pocketful of oil, and an errand to run.']
    },
    {
      id: 'vents', name: 'Whistling Pipes', chapter: 'The Lighthouse', theme: 'tower', start: [0, 0, 0], exit: [34, 0], hood: 1, oil: 3.4, maxOil: 3.4, killY: -4,
      solids: [[-14, -5, D, 12, 0, 'house'], [-5, 40, D, 0], [27.4, 29.2, 2.8, 8, 0, 'arch'], [38, 46, 0, 12, 0, 'house']],
      jets: [{ x0: 9, x1: 10, y0: 0, y1: 5, per: 6, on: 3.1, ph: 1.95 }, { x0: 15, x1: 16, y0: 0, y1: 5, per: 6, on: 3.1, ph: 1.95 }, { x0: 21, x1: 22, y0: 0, y1: 5, per: 6, on: 3.1, ph: 1.95 }],
      movers: [{ id: 'gate', look: 'gate', w: 0.6, h: 2.8, keys: [[26, 28, 5.6], [29, 28, 2.8, 'smooth']] }],
      hints: [
        { x: [-5, 9], t: 'The pipes blow in time with your steps. Always just as you arrive.', more: 'Hold [hood] and walk right until the lantern is nearly empty, all before the first pipe. Now you are early for every one of them.' },
        { x: [10.5, 21], t: 'Same steps, same rhythm. Being early <b>lasts</b>.', more: 'Just keep walking.' },
        { x: [22.5, 28], t: 'Late would have got you past the pipes, too. But not past this gate.', more: 'If the gate is shut, restart and spend your oil walking right, not left.' }
      ],
      story: ['The old foghorn still had steam in it, and nobody left to tell it to stop.', 'Three pipes, one tune. Wick only had to come in on a different beat.']
    },
    {
      id: 'meanwhile', name: 'Meanwhile', chapter: 'The Lighthouse', theme: 'tower', start: [0, 0, 0], exit: [27, 3.2], hood: 1, pin: 1, oil: 4.6, maxOil: 4.6, killY: -4,
      solids: [[-14, -5, D, 12, 0, 'house'], [-5, 12, D, 0], [21.1, 34, D, 3.2], [31, 39, 3.2, 13, 0, 'house']],
      movers: [
        { id: 'span', look: 'bridge', w: 6, h: 0.45, pin: 1, keys: [[11, 12, 0], [13.4, 12, -9, 'fall']] },
        { id: 'lift', look: 'lift', w: 2.8, h: 0.4, keys: [[18.5, 18.2, -5], [24, 18.2, 3.2]] }
      ],
      hints: [
        { x: [5, 12], t: 'The bridge will not last. You know what to do about that.', more: 'Press [act] near the bridge before it starts to fall. Then walk out along it.' },
        { x: [12, 18.4], y: [-1, 2], t: 'The bridge is held. The evening is <b>not</b>. Something is on its way up.', more: 'Stay on the bridge. Hold [hood] and walk left, let go and walk right, until the lift comes up at the end. Then step on.' },
        { x: [18.4, 21], y: [-3, 3], more: 'Walk right to rise. If you run out of lift, hold [hood], step back, and walk right again.' }
      ],
      story: ['A flame holds one thing still. Everything else goes on without it.', 'That is the use of it.']
    },
    {
      id: 'letgo', name: 'Hold Fast, Let Go', chapter: 'The Lighthouse', theme: 'tower', start: [0, 0, 0], exit: [-3, 6.2], hood: 1, pin: 1, oil: 0, maxOil: 6, killY: -4,
      solids: [[-20, -9, D, 16, 0, 'house'], [-9, 20, D, 0], [20, 29, D, 16, 0, 'house'], [8, 13.9, 5.8, 6.2, 0, 'deck'], [-9, 2, 5.8, 6.2, 0, 'deck']],
      movers: [
        { id: 'lift', look: 'lift', w: 2.4, h: 0.4, rope: 1, pin: 1, keys: [[11.4, 14, 0.3], [15.4, 14, 6.2]] },
        { id: 'span', look: 'bridge', w: 6, h: 0.45, rope: 1, keys: [[5, 2, 6.2], [7.4, 2, 14, 'smooth']] }
      ],
      flasks: [[11, 6.2, 6]],
      hints: [
        { x: [5, 16.4], y: [-1, 2], t: 'Hold it. Board it. Let it go.', more: 'Stop a few steps before the lift, while it is still down, and press [act]. Step onto it and press [act] again.' },
        { x: [7, 16.4], y: [5, 8], t: 'The bridge is up. It was down <b>earlier</b>.', more: 'Take the oil. Walk left to the edge, then hold [hood] and walk right. Let go and walk left again: the bridge comes down.' },
        { x: [-9, 7], y: [-1, 2], t: 'The lamp is above you. Things on the right go up.', more: 'Walk right, to the lift.' }
      ],
      story: ['Everything Wick had learned that night, they had learned by getting it wrong once.', 'There was one stair left. It was not a stair.']
    },
    {
      id: 'tower', name: 'The Last Lamp', chapter: 'The Lighthouse', theme: 'tower', start: [0, 0, 0], exit: [2.4, 15.2], hood: 1, pin: 1, oil: 0, maxOil: 6, killY: -4, tall: 1,
      solids: [[-18, -9.5, D, 26, 0, 'tower'], [9.5, 18, D, 26, 0, 'tower'], [-9.5, 9.5, D, 0],
        [6.8, 9.5, 3.8, 4.2, 0, 'deck'], [-6.6, 3.4, 3.8, 4.2, 0, 'deck'],
        [-6.4, 0.6, 7.8, 8.2, 0, 'deck'], [5, 9.5, 7.8, 8.2, 0, 'deck'], [8.6, 9.5, 8.2, 9.6, 0, 'crates'],
        [-1.6, 5.4, 11.8, 12.2, 0, 'deck'],
        [-1.6, 5.2, 14.8, 15.2, 0, 'deck']],
      movers: [
        { id: 'l1', look: 'lift', w: 3, h: 0.4, keys: [[3.8, 3.6, 0.25], [6, 3.6, 4.2]] },
        { id: 'l2', look: 'lift', w: 2.7, h: 0.4, keys: [[-8.8, -9.4, 8.2], [-6.8, -9.4, 4.2]] },
        { id: 'span', look: 'bridge', w: 4.4, h: 0.4, pin: 1, keys: [[-1.7, 0.7, 8.2], [0.9, 0.7, -9, 'fall']] },
        { id: 'bell', look: 'bell', w: 1.6, h: 0.5, pin: 1, keys: [[0, 5.9, 15], [7.9, 5.9, 8.7]] },
        { id: 'l3', look: 'lift', w: 2.8, h: 0.4, keys: [[-8.2, -4.6, 16.2], [-4.2, -4.6, 12.2]] }
      ],
      flasks: [[1, 12.2, 6]],
      hints: [{ x: [-4, 4], y: [-1, 1], t: 'Up. The great lamp is at the top.', more: 'Get on the lift on the right and walk right. It climbs as you go.' },
        { x: [3, 9.5], y: [-1, 3.9], more: 'Walk right along the lift and step off at the top.' },
        { x: [-9.5, 9.5], y: [3.9, 7.9], more: 'Jump the gap and head left. The lift on the far left climbs as you walk left.' },
        { x: [-9.5, 4.9], y: [7.9, 11.9], more: 'Head right. Hold the bridge with [act] before it falls, and cross.' },
        { x: [4.9, 9.5], y: [7.9, 11.9], more: 'Hold the falling bell with [act] when it is just above your head. Go under it, climb the crates, jump onto the bell, then up to the left.' },
        { x: [-9.5, 9.5], y: [11.9, 15.9], more: 'Take the oil, then get on the lift on the left. Walk left in the light, right with [hood] held, and repeat. At the top, walk right and jump off before it sinks.' }],
      story: ['Out on the water all of Lowmere sat waiting, roped down and ready to go.', 'No boat can leave until the great lamp shows the way. It has been dark for a hundred years.'],
      ending: ['Wick lit the great lamp, and Lowmere sailed.', 'Then Wick stood still. And for the first time, the evening went on by itself.']
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
