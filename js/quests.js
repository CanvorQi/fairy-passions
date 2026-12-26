// Quests: their texts and steps, and the Journey that keeps track of them, the bag and everything already found.
// No drawing here. `events` tells the rest of the game what happened.
import { DROPS, GRADES, ITEMS, KNOWN, RECIPES } from './items.js';
import { CHESTS, GEARS, HENS, LAMPS, LETTERS, REGROW, SEALS, STONES, TOWN, WISPS } from './places.js';
import { BEHIND, BRAZIERS, COAST_CHESTS, EYE, GATE, HARBOUR, SHARDS, SPIRES, TABLETS } from './coast.js';

// A step is finished by one of: goto [x, z, r, least height], talk (with lines, and `give` to hand things over), kill [kind, n], have { item: n },
// cook [item], friends n, lights n, shrine, read (number of a tablet), words (the name spoken at the door), or a number of seals, lamps, hens, letters, stones,
// braziers, spires, shards or tablets. land: 'main' for places across the strait.
// A line is what the person says, or ['liora', text] for an answer.
export const QUESTS = {
  breath: {
    main: true, name: 'A Town Holding Its Breath', text: 'The wind stopped nine days ago, and twelve lights drifted away from the shrine of Aurel Isle. The people of Weathervale live by the wind. Someone there may know more.',
    steps: [
      { text: 'Follow the road west to Weathervale', goto: [TOWN.x, TOWN.z, 17] },
      { text: 'Speak to Hesper Vane, the Weatherwarden', talk: 'hesper', lines: ['The lighthouse girl. Good. Stand here a moment and tell me what you hear.', ['liora', 'Nothing. A hen, maybe.'], 'Nothing. Nine days of it. The mill has stopped, the washing will not dry, and the hedges have started walking.', ['liora', 'I met the hedges.'], 'Then you know where to start. They sit on the road south of the crossing. Thin them out so that people dare to leave town, and I will tell you what I know.'] },
      { text: 'Drive off bramblekin', kill: ['bramble', 3] },
      { text: 'Tell Hesper that the road is open', talk: 'hesper', lines: ['Quick work. Your grandmother needed two days for that, and complained for a week.', 'Here is what I know. The wind has a home, and that home is the shrine on Windrest Heights. Twelve lights are its breath. Something breathed out.', ['liora', 'Then I bring the lights back.'], 'All twelve, yes. But I have kept weather for forty years, and wind does not leave by itself. Help me find out why before you hand it back.'] },
    ],
    reward: { coins: 150, xp: 80, items: { skewer: 3 } },
  },
  mill: {
    main: true, after: 'breath', name: 'The Stopped Mill', text: 'The mill of Weathervale was built to run in the faintest breeze. Hesper wants it ready for the day the wind returns, and Corin the miller has a problem.',
    steps: [
      { text: 'Talk to Corin at the mill', talk: 'corin', lines: ['Mind the ladder. No, the other ladder.', 'When the wind died, the sails stopped dead and the works did not. Three gears went straight through the wall. One nearly took my hat.', ['liora', 'Which way did they go?'], 'North, all of them, towards the meadow. Brass, big as a dinner plate. You will see them shine.'] },
      { text: 'Find the brass gears', gears: 3 },
      { text: 'Bring the gears to Corin', talk: 'corin', give: { gear: 3 }, lines: ['All three! And hardly bent.', 'Listen. There is something odd about how it stopped. A mill winds down. This one was held, as if a hand had closed around it.', ['liora', 'Does the mill know whose hand?'], 'Mills know flour. But the scholar out at the ruins, Quill, she reads old stones. Tell Hesper, and then go and bother Quill.'] },
      { text: 'Report to Hesper', talk: 'hesper', lines: ['Held. I was afraid of that word.', 'There is an old story that the wind was shut out once before, and that Vesper Hall was where they argued it back in. I thought it was only a story.', 'Go to the ruins in the west. The road leaves between my hall and the forge. Take company if you find any.'] },
    ],
    reward: { coins: 200, xp: 110, items: { ore: 2, tart: 2 } },
  },
  voices: {
    main: true, after: 'mill', name: 'Four Voices', text: 'Four stones stand around the dais of Vesper Ruins. According to Quill they are a lock, and it opens to four elements.',
    steps: [
      { text: 'Find Quill at Vesper Ruins', talk: 'quill', lines: ['Do not step on that slab. Or that one. You may stand on me if you must, I am less important.', ['liora', 'Hesper sent me. She says the wind was held.'], 'Held! Yes. "One voice closed it." I have been staring at that line since spring.', 'These four stones open the hall\'s memory. Breath, coal, tide, seed. I have none of those. I have a pencil.', 'You are breath, plainly. Bring me the other three.'] },
      { text: 'Find companions with other elements', friends: 3 },
      { text: 'Wake the four stones, each with its own element', seals: 4 },
      { text: 'Hear what Quill has read', talk: 'quill', lines: ['It is lit. It is all lit! Wait. Wait, I need a longer pencil.', '"The wind left because it was called by name. It will come home when it is given its breath, and it must not be called again."', ['liora', 'Called by whom?'], 'The name is scratched out. From the inside of the stone, which is not possible, so I am going to have some tea.', 'Take the lights home, Warden. All twelve. I will keep reading.'] },
    ],
    reward: { coins: 260, xp: 180, items: { ore: 3, cordial: 1 } },
  },
  lights: {
    main: true, after: 'voices', name: 'The Twelve Lights', text: 'Twelve lights carry the breath of the first wind. They drifted all over the island, onto rocks, over the lake and into the updrafts. Once they are together, the shrine on Windrest Heights can take them back.',
    steps: [
      { text: 'Find the drifting lights', lights: 12 },
      { text: 'A Cairn guards the heights. Defeat one', kill: ['cairn', 1] },
      { text: 'Give the lights back at the shrine on Windrest Heights', shrine: true },
      { text: 'Tell Hesper', talk: 'hesper', lines: ['You need not say it. My hat is in the fountain.', ['liora', 'The mill is turning.'], 'It is. Corin has been crying into the flour since noon. Do not mention it to him.', 'Quill sent word. The scratched-out name is on a second stone, she says, on the mainland, where it snows out of season. And there is thunder over the strait without any cloud.', ['liora', 'Then that is where I am going.'], 'Not today. Today you eat something. Bram has been cooking since the first gust.'] },
    ],
    reward: { coins: 600, xp: 400, items: { heart: 1, stew: 3 } },
  },
  crossing: {
    main: true, after: 'lights', name: 'Across the Strait', text: 'The wind is home, but the one who called it away is not found. The second stone lies on the mainland, where it snows out of season. A ferry goes from the landing stage south of the lighthouse meadow.',
    steps: [
      { text: 'Find the ferry south of the lighthouse meadow', talk: 'ferry', lines: ['There you are. Twelve lights and a shrine, was it?', ['liora', 'Who told you?'], 'The wind did. It is very talkative, now that it is back.', 'I sail to Saltmere and home again. I take no coin. People forget to pay me anyway. People forget me in general.', ['liora', 'What is your name?'], 'It does not stay. Say "ferry" loudly, and I will turn round. Come aboard whenever you like.'] },
      { text: 'Cross the strait with the ferrywoman and enter Saltmere', goto: [HARBOUR.x, HARBOUR.z, 15], land: 'main' },
      { text: 'Speak to Maud Tarrant, the harbourmaster', talk: 'maud', lines: ['A boat! With somebody in it! Do you know how long I have been harbourmaster of an empty harbour?', ['liora', 'Since the wind stopped?'], 'Before that. Nine days before that it began to snow in the west. In high summer. On my washing.', 'The White Court up there does not answer. The beacons on the pass went out one after the other. And in the east the Storm Gate thunders all night, and there is not one cloud.', ['liora', 'I am looking for a stone. With a name on it.'], 'Stones are up at the Court. Everything worth writing down is. If you go, light those beacons, so that somebody finds you again.'] },
    ],
    reward: { coins: 300, xp: 260, items: { jam: 1, tart: 2 } },
  },
  court: {
    main: true, after: 'crossing', name: 'Snow in Summer', text: 'Winter has come down from the mountain in the wrong season. The people of the White Court blame the lady who left. The stone that Liora is looking for stands in their courtyard.',
    steps: [
      { text: 'Light the three beacons on the road to the White Court', braziers: 3, land: 'main' },
      { text: 'Something huge stands on the Glass Mere. Defeat the Hoarhart', kill: ['hart', 1], land: 'main' },
      { text: 'Speak to the steward of the White Court', talk: 'lucan', lines: ['You have fought the Hoarhart. And it let you go, I see. It always was a fair animal.', 'It brings the snow down in autumn and carries it up in spring. Our keepers call it, by voice. This summer it was called. It came, and none of us had said a word.', ['liora', 'Then who did?'], 'We decided that Lady Yselle had. She had just left, which was convenient. We were wrong. I am drafting an apology. It is not easy, there is no form for it.', 'The stone you want is by the gate, behind the waystone. Read it. Then tell me that I am not losing my mind.'] },
      { text: 'Read the second stone', read: 2, land: 'main' },
      { text: 'Speak to Quill, who has followed you across the sea', talk: 'quill', lines: ['I was seasick the entire way and I would do it again. Look at it! Nothing! It is the best stone I have ever seen!', ['liora', 'There is no name on it.'], 'No. But it was not scratched out. No dust, no groove. The letters have been... taken.', 'I copied this line from an old book in spring. I have the page here. The name is gone from that as well. In my own handwriting!', ['liora', 'Somebody took a name out of everything at once.'], 'And whoever holds a name can call with it. The wind came. The stag came. What else on this coast does as it is told?', ['liora', 'A guard.'], 'The Storm Gate. Oh dear. I shall stay here, if you do not mind, and be brave from a distance.'] },
    ],
    reward: { coins: 500, xp: 420, items: { ore: 4, cordial: 1 } },
  },
  gate: {
    main: true, after: 'court', name: 'The Gate That Opened Inward', text: 'The Storm Gate was built to keep one door shut. It stands open, and it was opened from the inside. The guard in front of it has not been relieved, and lets nobody pass.',
    steps: [
      { text: 'Speak to Petra on her watch before the Storm Gate', talk: 'petra', lines: ['Far enough. Do you see that? That is the Unrelieved. It has stood there longer than the Gate has had a roof.', 'It is a good suit of armour. It used to nod at me. Since the night the Gate opened it nods at nobody.', ['liora', 'Who opened the Gate?'], 'That is the bad part. It opened from inside. There were footprints. Small ones, barefoot, burnt at the edges, because lightning follows anything that leaves.', 'The three rods around the plateau feed it. Turn them away and it will be only as strong as eight hundred years of armour. That is still a lot.'] },
      { text: 'Turn the three lightning rods away from the Gate', spires: 3, land: 'main' },
      { text: 'Defeat the Unrelieved', kill: ['warden', 1], land: 'main' },
      { text: 'Look behind the Gate', goto: [BEHIND.x, BEHIND.z, 4], land: 'main' },
      { text: 'Tell Petra what is behind the Gate', talk: 'petra', lines: [['liora', 'There is one room. A chair, a lamp, and a wall covered in tally marks.'], 'How many?', ['liora', 'Eight hundred and eleven years. Somebody sat there and held another door shut. Alone.'], '...We were guarding the wrong side. We thought we were keeping something in.', ['liora', 'The last line on the wall is not a mark. It says: "Somebody is drowning within my sight. I will be quick."'], 'The night the wind stopped. A stranger was pulled out of the sea that night, they say, and nobody saw by whom.', 'So she left her chair for one hour, to save a life. And what she had been holding shut came open.', ['liora', 'Where do the footprints go?'], 'Down to the water. To where one would keep a boat.', ['liora', '...The ferry.']] },
    ],
    reward: { coins: 700, xp: 520, items: { ore: 5, plate: 3 } },
  },
  name: {
    main: true, after: 'gate', name: 'The Name of the Wind', text: 'A woman without a name carries people over the strait, and nobody remembers her for longer than a day. She held a door shut for eight hundred and eleven years. What came through it has taken her name and her voice.',
    steps: [
      { text: 'Ask the ferrywoman about the chair', talk: 'ferry', lines: ['You have sand on your boots, and you have been counting. You found my chair.', ['liora', 'You are the tenth keeper.'], 'Am I? That sounds right. I shut the door in the north with my own name, the way one ties a knot. It is the strongest thing a person has.', 'What lives behind it is called the Hush. It is not cruel. It would only like everything to be quiet, and for a very long time.', ['liora', 'And then you saw someone drowning.'], 'One hour. I was gone for one hour. It slipped the knot and took the name with it. Now it calls in my voice, and everything that ever trusted me comes.', 'I cannot call it back. I do not know what to call it with. And nobody can tell me, because everyone has forgotten.', ['liora', 'A name is not only in books. People name things after each other.'], '...Do they? Then go north, Liora, to the Still Eye. And keep your ears open on the way. I will follow, if I remember to.'] },
      { text: 'Go north to the Still Eye', goto: [EYE.x, EYE.z + 24, 9], land: 'main' },
      { text: 'Defeat the Hush', kill: ['hush', 1], land: 'main' },
      { text: 'Speak the name at the door in the north', words: 1, land: 'main' },
      { text: 'Turn round', talk: 'ferry', lines: ['Say it again.', ['liora', 'Aurel. It is the name of our island. Aurel Isle. We have been saying it every day.'], 'They named the island after me? I only stepped out for the afternoon.', ['liora', 'Eight hundred and eleven years.'], '...It was a long afternoon.', 'Do you hear? It is shutting. And I am not holding it. A name that a whole island says every morning is a better knot than one that a single person keeps to herself.', ['liora', 'Then you do not have to go back to the chair.'], 'No. I have a boat. I have become fond of the boat.', 'Go home, Liora. Tell the old woman with the weather book that Aurel says thank you. And that I am sorry about her hat.'] },
      { text: 'Bring the greeting to Hesper in Weathervale', talk: 'hesper', lines: ['Aurel says... Sit down. No, let me sit down.', 'I have written that name at the top of every page for forty years. "Weather on Aurel Isle." I never once asked who she was.', ['liora', 'She says she is sorry about your hat.'], 'It was a terrible hat.', 'South-westerly, light, with voices in it. That is what I shall write today. Your grandmother would have complained that you took so long. She would have told everybody, too.', 'Stay for supper, Warden. All of you. Bram has pushed the tables together.'] },
    ],
    reward: { coins: 1500, xp: 900, items: { heart: 2, dumplings: 2 } },
  },

  hens: {
    giver: 'juniper', name: 'Hens at Large', text: 'Five hens have left the coop of Weathervale. Juniper says it was not her fault, before anyone asked.',
    offer: ['I did not leave the gate open.', ['liora', 'I did not say you did.'], 'There are five of them, and they are fast. They only run if you run. If you go slowly they think you are a tree.', 'Can you get them? Please? Before Mum counts?'],
    steps: [{ text: 'Catch the hens around town. Walk slowly', hens: 5 }, { text: 'Tell Juniper', talk: 'juniper', lines: ['Five! You did it! That one is called Admiral.', 'Here. I was saving these, but you can have them.'] }],
    reward: { coins: 90, xp: 60, items: { tart: 2 } },
  },
  lamps: {
    giver: 'wick', name: "The Lamplighter's Round", text: 'Old Wick lights the lamps on both roads out of Weathervale, and has done so for fifty-one years. His knees have resigned.',
    offer: ['Fifty-one years I have walked this round. Never missed a night. Then the wind stops, the lamps go out one by one, and my knees say: no, Wick.', 'Six of them. Three on the way to the lighthouse, three on the road to the ruins. Would you?'],
    steps: [{ text: 'Light the lamps on the two roads', lamps: 6 }, { text: 'Return to Old Wick', talk: 'wick', lines: ['I saw them come on, one after the other, from the bench. You know, I had never seen them from here.', 'It is a good street, this. Thank you.'] }],
    reward: { coins: 140, xp: 80, items: { cordial: 1 } },
  },
  soup: {
    giver: 'bram', name: 'Soup for the Whole Street', text: 'Without wind nobody dries fish, and without fish Bram has had to think. He has thought of a stew.', learn: 'stew',
    offer: ['Nine days without dried fish. Nine! Do you know what people say to a cook after nine days?', 'So: a stew. Three sunroots, they grow under the old trees. Two sprigs of lakemint, from anywhere wet. I will teach you how, and you make it here, in my pot.', 'I would go myself, but then who would be here to be shouted at?'],
    steps: [{ text: 'Gather sunroot under trees and lakemint near water', have: { sunroot: 3, lakemint: 2 } }, { text: 'Cook a Stillwater Stew at the pot by the inn', cook: ['stew'] }, { text: 'Let Bram taste it', talk: 'bram', give: { stew: 1 }, lines: ['Hm. Hm! Oh, that is unfair. That is better than mine.', 'I will tell them it is mine. You understand. Use the pot whenever you like.'] }],
    reward: { coins: 120, xp: 80, items: { skewer: 2, lakemint: 3 } },
  },
  forge: {
    giver: 'tamsin', name: 'The Cold Forge', text: 'A forge needs a draught. Tamsin has found another way to get hers hot, if someone brings her what cindermoths leave behind.',
    offer: ['No wind, no draught. No draught, no fire. No fire, and I am a woman with a hammer and nothing to say.', 'Cindermoths shed a dust that burns without air. Three pinches would wake this up. They hover above the lake road and the ruins, and they do not share.', 'Get me that, and I will put an edge on anything you carry.'],
    steps: [{ text: 'Collect cinder dust from cindermoths', have: { cinder: 3 } }, { text: 'Bring the dust to Tamsin', talk: 'tamsin', give: { cinder: 3 }, lines: ['Stand back. Further. I like your eyebrows.', '...There. Look at that. Hello, old thing.', 'The forge is open. Bring sky iron, coin, and whatever you pulled off the last thing that tried to kill you.'] }],
    reward: { coins: 80, xp: 100, items: { ore: 3 } },
  },
  letters: {
    giver: 'pell', name: 'Letters That Never Flew', text: 'Weathervale sends its post by kite. When the wind stopped, five letters came down wherever they happened to be.',
    offer: ['Post goes by kite here. It is quicker than boots, and the kites never ask for a rise.', 'Five letters were in the air when it stopped. I am the postmaster, so those are five promises I dropped.', 'Two were high up over the updrafts, I should think. You have wings. I have a counter.'],
    steps: [{ text: 'Recover the letters', letters: 5 }, { text: 'Bring the letters to Pell', talk: 'pell', give: { letter: 5 }, lines: ['One, two... all five. This one is for me! From my sister. She says the weather is lovely.', 'You have saved my good name, which was mostly on credit.'] }],
    reward: { coins: 220, xp: 130, items: { ore: 2, windbell: 3 } },
  },
  stones: {
    giver: 'quill', needs: 'voices', name: 'What the Stones Remember', text: 'Six inscribed stones stand around the island. Quill cannot leave the ruins until she has finished this line, and she has been on this line for two days.', learn: 'broth',
    offer: ['There are six more. Stones, with writing. All over the island, in weather, unattended!', 'Read them for me. You need not write it down, only remember. I will make a face, and you tell me if I guessed right.'],
    steps: [{ text: 'Read the inscribed stones', stones: 6 }, { text: 'Tell Quill what they say', talk: 'quill', lines: ['"Ask who closed the door." Oh, I do not like that at all. I love it.', 'So the masons\' Cairns were listening too. To the same voice, I would bet my pencil.', 'Here, for your trouble: a page I use as a bookmark. It is a recipe, I believe.'] }],
    reward: { coins: 260, xp: 200, items: { heart: 1 } },
  },
  picnic: {
    giver: 'brisa', name: 'Provisions for an Explosion', text: 'Brisa has come over the strait with a sword like an anvil and nothing to eat. She says these two facts are related.',
    offer: ['Hello! Is that lighthouse still standing? Good. Then the third one went wide.', ['liora', 'The third what?'], 'Festival rocket. No wind to carry them, so they come down where they like. I want a word with whoever turned it off, and I will not do it hungry.', 'Two amberberry tarts and my sword is yours. The pot by the inn will do. I would bake them myself, but, well. You saw the third one.'],
    steps: [{ text: 'Get two amberberry tarts. The pot by the inn in Weathervale can make them', have: { tart: 2 } }, { text: 'Bring the tarts to Brisa', talk: 'brisa', give: { tart: 2 }, lines: ['Oh, look at them. They are holding hands.', '...Right. Fed. Where is the wind? Which of these hills do I hit?', ['liora', 'None of the hills.'], 'We will see how the day goes. Lead on!'] }],
    reward: { join: 'brisa', coins: 60, xp: 60 },
  },
  soundings: {
    giver: 'nerys', name: 'Soundings', text: 'Nerys has listened to Mirror Lake for two days. She needs somebody to swim out to the middle and be quiet there.',
    offer: ['Stand still. There. Did you hear it?', ['liora', 'No.'], 'Neither did I. A lake ought to answer when you drop a stone into it. This one only listens.', 'Swim out to the middle and wait a moment. I will hear from here whether the bottom has moved.'],
    steps: [{ text: 'Swim out to the middle of Mirror Lake', goto: [60, 34, 5] }, { text: 'Ask Nerys what she heard', talk: 'nerys', lines: ['It held its breath when you came. Water does not do that for just anyone.', 'My home lies under a tide that has forgotten to turn. You are going to remind it, I think.', 'I will come along. I do not take up much room.'] }],
    reward: { join: 'nerys', coins: 80, xp: 80 },
  },
  instrument: {
    giver: 'odile', name: 'A Properly Calibrated Hat', text: 'Odile measures thunder that has no clouds. Her instrument needs sky iron and windbells. Her instrument is a hat.',
    offer: ['Do not move! You are standing in my experiment. No, stay. Now you are part of it.', 'Thunder over the strait, and not one cloud. Impossible! I have nine pages on why. I need better readings, and the hat is out of tune.', ['liora', 'The hat.'], 'Three pieces of sky iron for the brim. Three windbells for the point. Both like high ground. I will hold the hypothesis.'],
    steps: [{ text: 'Gather sky iron and windbells on high ground', have: { ore: 3, windbell: 3 } }, { text: 'Bring them to Odile', talk: 'odile', give: { ore: 3, windbell: 3 }, lines: ['There. Hear that? It hums in a minor key. That is north-north-dreadful.', 'The readings all bend towards one person, and she is standing in front of me with sand on her boots.', 'You are the most interesting anomaly on this island. I am coming with you. For science, and because you know where the food is.'] }],
    reward: { join: 'odile', coins: 120, xp: 110 },
  },
  duel: {
    giver: 'yselle', name: 'Terms of a Duel', text: 'Yselle of the White Court will not travel with a stranger whose hand she has not judged. Hollow Guards will do as opponents.',
    offer: ['Halt. You hold your sword like a broom.', ['liora', 'I use it like one, too.'], 'I crossed the strait because it is snowing in my city, in summer, and they say I am the reason. I intend to find a better one.', 'I do not travel with people I have to rescue. Two of those hollow suits of armour. Bring them down, and I will take back the remark about the broom.'],
    steps: [{ text: 'Defeat Hollow Guards', kill: ['guard', 2] }, { text: 'Return to Yselle', talk: 'yselle', lines: ['Eleven steps for the first, fourteen for the second. I was not counting.', 'The remark is withdrawn. You hold it like an oar. That is an improvement.', 'I would be honoured to walk beside you. Slightly ahead, if possible.'] }],
    reward: { join: 'yselle', coins: 150, xp: 130 },
  },
  vigil: {
    giver: 'raika', name: 'The View from the Needle', text: 'Raika follows footprints that end at the foot of the Lone Needle. She wants to know whether they go on at the top.',
    offer: ['Stop there. Show me your boots.', '...Too small. You may pass.', ['liora', 'Whose boots are you looking for?'], 'I kept a gate. Something walked out through it, and its trail ends at this rock. Either it flew, or it climbed.', 'I do not leave a post without relief. Go up and look. I will hold the ground.'],
    steps: [{ text: 'Climb to the top of the Lone Needle', goto: [88, -45, 9, 40] }, { text: 'Tell Raika what is up there', talk: 'raika', lines: ['One light, and bare rock. Hm.', ['liora', 'And the edge was scorched. On the side of the strait.'], 'So it crossed. Then my post is no longer here.', 'You climb well and you answer what you are asked. I will stand guard over you instead. Do you have any jam?'] }],
    reward: { join: 'raika', coins: 150, xp: 130 },
  },
  debt: {
    giver: 'isolde', name: 'One Line Left', text: 'Isolde owes her life to a stranger from this coast. Until she finds them, she would like to be useful, beginning with the largest thing in sight.',
    offer: ['Good day. Is this your island? Then I owe you for two nights of standing on it.', ['liora', 'You do not.'], 'It is already in the book.', 'I was pulled from the sea the night the wind stopped. They left no name. I pay what I owe, so I shall serve this coast until I learn it.', 'One of those walking stones troubles the people here. Fell a Cairn with your own hand, so I know whose side I am standing on.'],
    steps: [{ text: 'Defeat a Cairn', kill: ['cairn', 1] }, { text: 'Return to Isolde', talk: 'isolde', lines: ['I felt it fall from here. Thank you. That is one line for you, on the good side.', 'Someone who does that for strangers might also pull one out of the sea.', ['liora', 'It was not me.'], 'So you say. I shall come along in any case, and keep the book open.'] }],
    reward: { join: 'isolde', coins: 200, xp: 160 },
  },
  dumplings: {
    giver: 'odo', name: 'Clockwise', text: 'Odo of the Dry Anchor has invented a dumpling. It needs frostcaps, which grow in the snow, where Odo does not go.', learn: 'dumplings',
    offer: ['Look at this harbour. Snow in the hills, and not one of these long faces thinks: mushrooms!', 'Frostcaps grow where it is white. Three of them, and one amberberry for the middle. My own recipe. I dreamed it.', 'You pick, you cook, I eat. That is called a guild.'],
    steps: [{ text: 'Gather frostcaps in the snow, and an amberberry', have: { frostcap: 3, amberberry: 1 }, land: 'main' }, { text: 'Cook Frostcap Dumplings at the pot by the inn', cook: ['dumplings'] }, { text: 'Let Odo taste them', talk: 'odo', give: { dumplings: 1 }, lines: ['...You stirred clockwise. I can tell.', 'I must sit down. Take this. Take the recipe. Take a dumpling. No, that one is mine.'] }],
    reward: { coins: 260, xp: 180, items: { dumplings: 1, frostcap: 3 } },
  },
  glass: {
    giver: 'sela', name: 'Where Lightning Walked', text: 'Every bolt that hits the east coast leaves a piece of glass in the ground. Sela wants five of them, and would rather not be there when the sixth is made.',
    offer: ['See this? Lightning went through the sand, once, and left its footprint. Storm glass. You cannot make it, you can only be nearby.', 'Five good pieces are lying about below the Gate. I would go myself, but I am mostly made of copper buckles.'],
    steps: [{ text: 'Collect storm glass in the east', shards: 5, land: 'main' }, { text: 'Bring the storm glass to Sela', talk: 'sela', give: { glass: 5 }, lines: ['Oh, these are lovely. This one is still warm. Is it supposed to hum?', 'I will make lenses for the beacons. One day somebody will see a light through the snow and not know that it was you. Here, that ought to be worth something.'] }],
    reward: { coins: 420, xp: 240, items: { ore: 6, quillfork: 2 } },
  },
  jam: {
    giver: 'petra', needs: 'gate', name: 'Relief', text: 'There has been a jam jar on the outer watch for as long as anybody can remember. It is empty. This is bad for discipline.', learn: 'jam',
    offer: ['With the big one gone I have the whole plateau to myself. Do you know what is missing?', ['liora', 'A second guard?'], 'Jam. The one before me left an empty jar and a note: "Four amberberries. Do not let it boil over." I have no pot up here.'],
    steps: [{ text: 'Cook Amberberry Jam at a pot', cook: ['jam'] }, { text: 'Bring the jam to Petra', talk: 'petra', give: { jam: 1 }, lines: ['Hm.', '...Hm.', 'Right. The Gate may fall over now, for all I care. Thank you. That is the first time that anyone has relieved this post.'] }],
    reward: { coins: 240, xp: 200, items: { rivet: 1 } },
  },
  tablets: {
    giver: 'lucan', needs: 'court', name: 'An Inventory of Silence', text: 'If one name can vanish from every page, Lucan would like to know what else is written on the coast, before it goes missing too.',
    offer: ['I am making a list of everything that is written on stone between here and the sea. I have not slept well.', 'There are five. One you know. Read the others and tell me what they say. If a line is empty, tell me that as well. Especially that.'],
    steps: [{ text: 'Read the inscribed stones of the mainland', tablets: 5, land: 'main' }, { text: 'Report to Lucan', talk: 'lucan', lines: ['"The people of her island gave it her own name." Read that to me again.', '...I see. No. I shall say nothing. It is not my name to find.', 'You have the thanks of the White Court, in writing, in three copies, kept in three different rooms.'] }],
    reward: { coins: 480, xp: 300, items: { heart: 1, windbell: 4 } },
  },
  bounty4: { giver: 'coastboard', name: 'Notice: Teeth in the Snow', text: 'White wolves on the pass. They are polite, they howl first. Reward per howl. Maud Tarrant.', steps: [{ text: 'Defeat Rimefangs', kill: ['wolf', 6], land: 'main' }], reward: { coins: 380, xp: 200, items: { frostcap: 2 } } },
  bounty5: { giver: 'coastboard', needs: 'bounty4', name: 'Notice: Do Not Fly Kites', text: 'Because the kites fly back. Beware of Stormkites on the east road.', steps: [{ text: 'Defeat Stormkites', kill: ['kite', 6], land: 'main' }], reward: { coins: 460, xp: 240, items: { ore: 4 } } },
  bounty6: { giver: 'coastboard', needs: 'bounty5', name: 'Notice: Quiet Visitors', text: 'Figures in felt are walking about and wrapping things up. They have done my door bell. Please make them stop.', steps: [{ text: 'Defeat Muffled Ones', kill: ['muffle', 5], land: 'main' }], reward: { coins: 560, xp: 300, items: { felt: 2, tonic: 2 } } },
  bounty1: { giver: 'board', name: 'Notice: Walking Hedges', text: 'Wanted: fewer bramblekin. Paid per hedge. Signed, the whole street.', steps: [{ text: 'Defeat bramblekin', kill: ['bramble', 8] }], reward: { coins: 160, xp: 90 } },
  bounty2: { giver: 'board', needs: 'bounty1', name: 'Notice: Lights Over the Lake Road', text: 'Cindermoths have eaten two scarves and a sail. Please.', steps: [{ text: 'Defeat cindermoths', kill: ['moth', 5] }], reward: { coins: 220, xp: 120, items: { windbell: 2 } } },
  bounty3: { giver: 'board', needs: 'bounty2', name: 'Notice: Armour, No Owner', text: 'Empty armour is standing about with a halberd. It is upsetting the goats.', steps: [{ text: 'Defeat Hollow Guards', kill: ['guard', 4] }], reward: { coins: 320, xp: 180, items: { ore: 4 } } },
};
export const FIRST = 'breath';
const COUNTED = { seals: SEALS.length, lamps: LAMPS.length, hens: HENS.length, letters: LETTERS.length, stones: STONES.length, gears: GEARS.length, braziers: BRAZIERS.length, spires: SPIRES.length, shards: SHARDS.length, tablets: TABLETS.length, words: 1 };
const LISTS = [...Object.keys(COUNTED), 'chests', 'wisps'], ALL = { ...COUNTED, chests: CHESTS.length + COAST_CHESTS.length, wisps: WISPS.length };
const BOSSES = ['hart', 'warden', 'hush'];
const whole = v => Math.max(0, Math.floor(Number(v) || 0));

export class Journey {
  // facts(): { lights, friends, done } come from the rest of the game
  constructor(save = {}, facts = () => ({ lights: 0, friends: 0, done: false })) {
    this.facts = facts; this.events = [];
    this.coins = whole(save.coins); this.clock = Math.max(0, Number(save.clock) || 0);
    this.bag = {}; for (const id in ITEMS) if (whole(save.bag?.[id])) this.bag[id] = whole(save.bag[id]);
    this.recipes = Object.keys(RECIPES).filter(r => KNOWN.includes(r) || save.recipes?.includes(r));
    for (const k of LISTS) this[k] = [...new Set((save[k] || []).filter(i => Number.isInteger(i) && i >= 0 && i < ALL[k]))];
    this.picked = { ...save.picked }; this.foes = { ...save.foes };
    this.quests = {}; for (const id in QUESTS) { const q = save.quests?.[id]; if (q) this.quests[id] = { step: Math.min(whole(q.step), QUESTS[id].steps.length - 1), n: whole(q.n), done: !!q.done }; }
    this.tracked = QUESTS[save.tracked] ? save.tracked : null;
    if (!this.quests[FIRST]) this.begin(FIRST);
    for (const id in QUESTS) if (QUESTS[id].main && this.isDone(QUESTS[id].after) && !this.quests[id]) this.begin(id); // chapters that were written later
    this.check(); if (!this.isActive(this.tracked)) this.tracked = this.nextTracked();
  }
  saved() {
    for (const k in this.picked) if (this.clock - this.picked[k] >= REGROW) delete this.picked[k];
    return Object.fromEntries(['coins', 'clock', 'bag', 'recipes', ...LISTS, 'picked', 'foes', 'quests', 'tracked'].map(k => [k, this[k]]));
  }
  emit(type, o = {}) { this.events.push({ type, ...o }); }

  // ---------- Bag ----------

  count(id) { return id === 'coins' ? this.coins : this.bag[id] || 0; }
  add(id, n = 1, quiet = false) { if (id === 'coins') this.coins += n; else this.bag[id] = this.count(id) + n; if (!quiet) this.emit('gain', { id, n }); this.check(); }
  has(cost) { return Object.entries(cost).every(([id, n]) => this.count(id) >= n); }
  spend(cost) { if (!this.has(cost)) return false; for (const [id, n] of Object.entries(cost)) if (id === 'coins') this.coins -= n; else if (!(this.bag[id] -= n)) delete this.bag[id]; return true; }
  reward(r) { if (r.coins) this.add('coins', r.coins); for (const [id, n] of Object.entries(r.items || {})) this.add(id, n); if (r.xp) this.emit('xp', { n: r.xp }); if (r.join) this.emit('join', { id: r.join }); }

  cook(id, n = 1) {
    if (!this.recipes.includes(id) || !this.spend(Object.fromEntries(Object.entries(RECIPES[id]).map(([k, v]) => [k, v * n])))) return false;
    this.add(id, n); this.each('cook', s => (s.cook[0] === id ? 1 : 0)); return true;
  }
  learn(id) { if (this.recipes.includes(id)) return false; this.recipes.push(id); this.emit('learn', { id }); return true; }
  buy({ id, price, recipe }) { if ((recipe && this.recipes.includes(id)) || !this.spend({ coins: price })) return false; if (recipe) this.learn(id); else this.add(id); return true; }
  sell(id, n = 1) { if (ITEMS[id].kind === 'quest' || !this.spend({ [id]: n })) return false; this.add('coins', ITEMS[id].price * n); return true; }
  // Pays for the next grade of a weapon
  forge(grade) { return !!GRADES[grade] && this.spend(GRADES[grade]); }

  // ---------- Out in the world ----------

  // Marks one of a kind as found; false if it already was
  find(kind, id) {
    if (this[kind].includes(id)) return false;
    this[kind].push(id);
    if (kind === 'gears') this.add('gear'); if (kind === 'letters') this.add('letter'); if (kind === 'shards') this.add('glass');
    this.check(); return true;
  }
  open(chest, rand = Math.random) { // a chest
    if (!this.find('chests', chest.id)) return null;
    const rich = chest.tier > 1, one = list => list[Math.floor(rand() * list.length)], items = {};
    for (const id of rich ? ['ore', one(['plate', 'cinder']), one(['tart', 'cordial', 'tonic'])] : [one(['ore', 'sunroot', 'amberberry']), one(['skewer', 'thorn'])]) items[id] = (items[id] || 0) + (id === 'ore' ? 2 : 1);
    const r = { coins: rich ? 140 + chest.id * 5 : 60 + chest.id * 3, xp: rich ? 60 : 30, items };
    this.reward(r); return r;
  }
  grown(herb) { return !(herb.id in this.picked) || this.clock - this.picked[herb.id] >= REGROW; }
  pick(herb, rand = Math.random) { if (!this.grown(herb)) return false; this.picked[herb.id] = this.clock; this.add(herb.kind, rand() < 0.25 ? 2 : 1); return true; }
  slain(kind, rand = Math.random) {
    const [coins, item, chance] = DROPS[kind];
    this.foes[kind] = (this.foes[kind] || 0) + 1;
    if (BOSSES.includes(kind)) this.picked[`boss-${kind}`] = this.clock; // they come back like plants do
    this.add('coins', Math.round(coins * (0.8 + rand() * 0.4)));
    if (rand() < chance || (item === 'cinder' && this.isActive('forge'))) this.add(item);
    this.each('kill', s => (s.kill[0] === kind ? 1 : 0));
  }

  // A boss waits for its step of the story. Once the chapter is over it returns, a day after it fell
  dares({ kinds, when: [quest, step] }) { return this.isActive(quest) ? this.quests[quest].step === step : this.isDone(quest) && this.grown({ id: `boss-${kinds[0]}` }); }

  // ---------- Quests ----------

  isActive(id) { return !!this.quests[id] && !this.quests[id].done; }
  isDone(id) { return !!this.quests[id]?.done; }
  active() { return Object.keys(QUESTS).filter(id => this.isActive(id)); }
  step(id) { return this.isActive(id) ? QUESTS[id].steps[this.quests[id].step] : null; }
  nextTracked() { const a = this.active(); return a.find(id => QUESTS[id].main) || a[0] || null; }
  begin(id) {
    if (this.quests[id]) return;
    this.quests[id] = { step: 0, n: 0, done: false }; this.emit('quest', { what: 'new', id });
    if (QUESTS[id].steps.some(s => s.cook?.[0] === QUESTS[id].learn && s.cook)) this.learn(QUESTS[id].learn); // no one can cook what they do not know
    if (QUESTS[id].main || !this.isActive(this.tracked)) this.tracked = id;
    this.check();
  }
  // How far the current step is: [now, needed], or null if there is nothing to count
  progress(id) {
    const s = this.step(id); if (!s) return null;
    const f = this.facts();
    if (s.kill) return [Math.min(this.quests[id].n, s.kill[1]), s.kill[1]];
    if (s.lights) return [f.lights, s.lights]; if (s.friends) return [Math.min(f.friends, s.friends), s.friends];
    if (s.have) { const e = Object.entries(s.have); return [e.reduce((a, [k, n]) => a + Math.min(n, this.count(k)), 0), e.reduce((a, [, n]) => a + n, 0)]; }
    for (const k in COUNTED) if (s[k]) return [this[k].length, s[k]];
    return null;
  }
  met(id) {
    const s = this.step(id), p = this.progress(id);
    if (p) return p[0] >= p[1];
    return s.read != null ? this.tablets.includes(s.read) : s.shrine ? this.facts().done : s.cook ? this.quests[id].n > 0 : false; // places and people report themselves
  }
  check() { // moves every quest on as far as it goes
    if (this.busy) return;
    this.busy = true;
    for (let again = true; again;) { again = false; for (const id of this.active()) if (this.met(id)) { this.advance(id); again = true; } }
    this.busy = false;
  }
  advance(id) {
    const q = this.quests[id], Q = QUESTS[id];
    q.n = 0;
    if (q.step < Q.steps.length - 1) { q.step++; this.emit('quest', { what: 'step', id }); return; }
    q.done = true; this.emit('quest', { what: 'done', id });
    if (Q.learn) this.learn(Q.learn);
    this.reward(Q.reward);
    for (const n in QUESTS) if (QUESTS[n].main && QUESTS[n].after === id) this.begin(n);
    if (this.tracked === id) this.tracked = this.nextTracked();
  }
  each(kind, amount) { for (const id of this.active()) if (this.step(id)?.[kind]) this.quests[id].n += amount(this.step(id)); this.check(); }
  arrive(x, z, y = Infinity, land = null) { for (const id of this.active()) { const s = this.step(id), g = s.goto; if (g && (!land || land === (s.land || 'isle')) && Math.hypot(x - g[0], z - g[1]) < g[2] && y >= (g[3] ?? -Infinity)) { this.advance(id); this.check(); } } }

  // What a person or the notice board has to say about quests: a finished step first, then something new
  business(who) {
    const talk = this.active().filter(id => this.step(id).talk === who && this.has(this.step(id).give || {})).sort((a, b) => !!QUESTS[b].main - !!QUESTS[a].main)[0];
    if (talk) return { id: talk, kind: 'step', lines: this.step(talk).lines };
    const offer = Object.keys(QUESTS).find(id => QUESTS[id].giver === who && !this.quests[id] && (!QUESTS[id].needs || this.isDone(QUESTS[id].needs)));
    return offer ? { id: offer, kind: 'offer', lines: QUESTS[offer].offer || [QUESTS[offer].text] } : null;
  }
  heard(id) { const s = this.step(id); if (!s?.talk || !this.spend(s.give || {})) return false; this.advance(id); this.check(); return true; }
}
