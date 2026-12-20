import { godForLevel, type GodId } from './game';

/**
 * One real Greek myth for every level (Casey, 19 Dec 2026: "not made up by yourself but taken from actual greek
 * stories about these gods"). Each is a short retelling in our own words of the ancient sources named under it.
 * Hermes 1 to 4, then five per god, then Zeus from 35: his own myths, and from 42 the myths of his children
 * ("after his stories are done talk about his kids all the way up to the 365 day mark").
 */
export interface Myth {
  level: number;
  god: GodId;
  title: string;
  /** Whose story it is, when it is not the band's god himself (Zeus's children). */
  about?: string;
  body: readonly string[];
  sources: readonly string[];
}

export const MYTHS: readonly Myth[] = [
  // Hermes, levels 1 to 4
  {
    level: 1,
    god: 'hermes',
    title: 'The cattle of Apollo',
    body: [
      `Hermes was born at dawn in a cave on Mount Cyllene, the son of Zeus and the nymph Maia. By noon he had climbed out of his cradle. At the mouth of the cave he found a tortoise, scooped out its shell, stretched seven strings of sheep gut across it, and made the first lyre.`,
      `That same evening he ran north to Pieria, where the cattle of the gods grazed, and cut fifty cows out of Apollo's herd. To hide the trail he drove them backwards, so their hoofprints pointed the wrong way, and wove sandals of brushwood for his own feet. By the river Alpheus he rubbed sticks together and made fire, the first ever made that way, and roasted two of the cows as an offering. Then he slipped back into the cave through the keyhole, like a mist, and lay in his cradle as if nothing had happened.`,
      `Apollo tracked him down anyway. The baby swore he was a day old and did not even know what a cow was. Zeus laughed at the lie and ordered him to give the cattle back. But when Hermes struck up the lyre, Apollo was so taken with the sound that he traded the whole herd for it. The two brothers became friends, and Hermes became keeper of herds and, in time, messenger of the gods.`,
    ],
    sources: ['Homeric Hymn 4, To Hermes'],
  },
  {
    level: 2,
    god: 'hermes',
    title: 'Argus of the hundred eyes',
    body: [
      `Zeus forced himself on Io, daughter of the river Inachus, and to hide her from Hera he turned her into a white heifer. Hera was not fooled. She asked for the heifer as a gift and set Argus to guard her. Argus had a hundred eyes, and only two of them ever slept at a time.`,
      `Zeus could not bear to watch Io suffer, so he sent Hermes. Hermes came down dressed as a shepherd, sat beside Argus and played to him on reed pipes. Argus asked how the pipes were invented, so Hermes told him: the nymph Syrinx had fled from the god Pan and, at the river's edge, had been turned into reeds, and Pan had cut the reeds and bound them into pipes. Before the story was over, every one of the hundred eyes had closed. Hermes drew his curved sword and cut off the giant's head.`,
      `Hera took the eyes of Argus and set them in the tail of her peacock, where they still shine. Io, driven across the world by a stinging gadfly, finally reached Egypt, where Zeus gave her back her human shape.`,
    ],
    sources: ['Ovid, Metamorphoses 1.583–747 (Argus, 668–723)', 'Apollodorus, Library 2.1.3 (in his telling Hermes kills Argus with a stone)'],
  },
  {
    level: 3,
    god: 'hermes',
    title: 'The herb against Circe',
    body: [
      `On their way home from Troy, Odysseus and his men landed on Aeaea, the island of the witch Circe. Half the crew went up to her house. She gave them wine mixed with drugs, touched them with her wand, and they became pigs, with human minds still inside, penned in her sties.`,
      `Odysseus set off alone to free them. On the path he met Hermes, looking like a young man with his first beard. Hermes gave him a plant the gods call moly, with a black root and a flower white as milk, hard for mortals to dig up. With it in his blood, he said, Circe's drug would do nothing. When she struck him with her wand he was to draw his sword as if to kill her, and then make her swear by the gods to plot nothing more against him.`,
      `It went exactly as Hermes said. Circe's potion failed, she fell at Odysseus's knees, swore the oath, and turned his men back into humans, younger and taller than before. They stayed with her a full year before sailing on.`,
    ],
    sources: ['Homer, Odyssey 10.274–399'],
  },
  {
    level: 4,
    god: 'hermes',
    title: "Priam's night journey",
    body: [
      `Achilles had killed Hector, the best of the Trojans, and for days he dragged the body behind his chariot around the tomb of his friend Patroclus. The gods kept the body from harm, and at last Zeus decided it must be given back. He told old King Priam to go to Achilles' hut with a ransom, and he sent Hermes to guide him.`,
      `In the dark Hermes met the old man's wagon on the plain, disguised as a young squire of Achilles. He took the reins himself, put the Greek sentries to sleep, drew back the great bolt of the gate and brought Priam to the door. Then he told him who he really was and left.`,
      `Priam went in, knelt and kissed the hands that had killed his sons. He asked Achilles to think of his own father. The two enemies wept together, one for his son and one for his father and his friend. Achilles gave back Hector's body and granted a truce for the funeral. Before dawn Hermes woke Priam, warned him of the danger of staying, and led him out of the camp unseen.`,
    ],
    sources: ['Homer, Iliad 24.333–469 and 24.677–694'],
  },

  // Apollo, levels 5 to 9
  {
    level: 5,
    god: 'apollo',
    title: 'Born on Delos',
    body: [
      `Leto was carrying the child of Zeus, and no land would take her in. Island after island and coast after coast refused, afraid of the great god she would bear. At last she came to Delos, a small, bare rock in the sea, and promised that if it sheltered her, her son would build his first temple there and bring it riches. Delos agreed.`,
      `For nine days and nine nights Leto was in labour, because jealous Hera kept Eileithyia, the goddess of childbirth, away on Olympus. The other goddesses sent Iris with a gold necklace nine cubits long to win Eileithyia over. When she came, Leto threw her arms around a palm tree and Apollo leapt out into the light. The goddesses cried out with joy, and the whole island bloomed with gold.`,
      `Themis fed the baby nectar and ambrosia. At once he burst his swaddling bands and spoke: "The lyre and the curved bow shall ever be dear to me, and I will declare to men the unfailing will of Zeus."`,
    ],
    sources: ['Homeric Hymn 3, To Apollo 1–139 (quoted in the translation of H. G. Evelyn-White, 1914)', 'Callimachus, Hymn 4, To Delos'],
  },
  {
    level: 6,
    god: 'apollo',
    title: 'The serpent of Delphi',
    body: [
      `Apollo went looking for a place to found his oracle. Below the cliffs of Mount Parnassus, at Crisa, he laid out a temple. But near a spring there lived a huge, savage she-dragon who preyed on people and their flocks. Apollo shot her with an arrow from his bow, and she writhed, gasped and died.`,
      `He left her body to rot in the sun, and the place took its name from that: Pytho, from the old word for rotting, and Apollo was called the Pythian. Ovid adds that he killed the Python with a thousand arrows and founded the Pythian Games so the deed would never be forgotten.`,
      `Now the temple needed priests. Apollo saw a ship of Cretan sailors heading for Pylos, leapt aboard in the shape of a great dolphin and steered it, against all their efforts, round the coast to Crisa. There he showed himself as a god and told them they would never sail home: they would keep his temple at Delphi and live on the gifts that people brought.`,
    ],
    sources: ['Homeric Hymn 3, To Apollo 285–544', 'Ovid, Metamorphoses 1.438–451'],
  },
  {
    level: 7,
    god: 'apollo',
    title: 'Daphne',
    body: [
      `Proud of killing the Python, Apollo mocked the boy Cupid for carrying a bow. Cupid answered with two arrows. One, tipped with gold, made Apollo burn with love for Daphne, the daughter of the river god Peneus. The other, tipped with lead, made Daphne run from love altogether.`,
      `Apollo chased her through the woods. He called out who he was, the son of Zeus, lord of Delphi, god of healing, as if that would make her stop. It did not. This was a chase she never agreed to, and as he gained on her, his breath on her hair, she cried out to her father to take away the beauty that had put her in danger.`,
      `Her limbs went heavy. Bark closed over her, her hair became leaves, her arms branches, her feet roots. Apollo put his hand on the trunk and felt her heart still beating under the bark, and the wood shrank from his kisses. Since she could not be his wife, he said, she would be his tree. The laurel became Apollo's own, worn as a crown by victors and poets ever since.`,
    ],
    sources: ['Ovid, Metamorphoses 1.452–567'],
  },
  {
    level: 8,
    god: 'apollo',
    title: 'The plague at Troy',
    body: [
      `In the tenth year of the war, Chryses, a priest of Apollo, came to the Greek camp with a rich ransom to free his daughter Chryseis, whom King Agamemnon had taken as a prize. The army wanted him to accept. Agamemnon refused and drove the old man away with threats.`,
      `Chryses walked along the shore and prayed to Apollo. The god heard him and came down from Olympus in a rage, dark as nightfall, the arrows rattling in the quiver on his back. He sat apart from the ships and began to shoot. First the mules and dogs died, then the men, and for nine days the funeral pyres burned.`,
      `On the tenth day Achilles called the army together. The seer Calchas named the cause, and Agamemnon was forced to send the girl home. In his anger he took Achilles' own prize, Briseis, in her place, and so began the quarrel that the whole Iliad tells. Odysseus sailed Chryseis back to her father, Chryses prayed again, and the Greeks spent the day singing hymns of healing to Apollo until he ended the plague.`,
    ],
    sources: ['Homer, Iliad 1.8–53 and 1.430–487'],
  },
  {
    level: 9,
    god: 'apollo',
    title: 'Marsyas',
    body: [
      `Athena invented the double pipe, but she threw it away because playing it puffed out her cheeks and spoiled her face. The satyr Marsyas found it, learned to play it beautifully, and grew so proud that he challenged Apollo to a contest of music. They agreed that the winner could do whatever he liked with the loser.`,
      `Apollo played his lyre. Then he turned it upside down, played it just as well, and told Marsyas to do the same with his pipe. Marsyas could not. Apollo was declared the winner.`,
      `He used his right in full. He hung Marsyas from a tall pine tree and flayed him alive. Ovid says the satyrs, nymphs and shepherds of the countryside wept for him, and their tears ran together into a stream, the river Marsyas, the clearest in Phrygia.`,
    ],
    sources: ['Apollodorus, Library 1.4.2', 'Ovid, Metamorphoses 6.382–400'],
  },

  // Ares, levels 10 to 14
  {
    level: 10,
    god: 'ares',
    title: 'The first murder trial',
    body: [
      `Ares had a daughter, Alcippe, by Aglaurus, a daughter of the first king of Athens. One day at a spring below the Acropolis, Halirrhothius, a son of Poseidon, raped her. Ares caught him and killed him on the spot.`,
      `Poseidon wanted justice for his son and charged Ares with murder. The case was heard on the rocky hill beside the Acropolis, with twelve gods sitting as judges, and Ares was acquitted.`,
      `It was the first trial for bloodshed ever held, and the hill was named after him: the Areopagus, the Hill of Ares. For centuries afterwards the court of Athens met there to judge murder cases, on the spot where the god of war had stood trial.`,
    ],
    sources: ['Apollodorus, Library 3.14.2', 'Pausanias, Description of Greece 1.21.4 and 1.28.5', 'Euripides, Electra 1258–1263'],
  },
  {
    level: 11,
    god: 'ares',
    title: 'Thirteen months in a jar',
    body: [
      `Otus and Ephialtes, the sons of Aloeus, were giants who grew a cubit wider and a fathom taller every year. By the age of nine they were nine cubits broad and nine fathoms tall, and they decided to make war on the gods. They planned to stack Mount Ossa on Olympus and Mount Pelion on Ossa and climb up to heaven.`,
      `Along the way they caught Ares, bound him in chains, and shut him up in a bronze jar. He lay there for thirteen months. The god of war would have died there, Homer says, if their stepmother Eeriboea had not told Hermes, who stole him away, worn out by the cruel bonds.`,
      `The giants came to a bad end. On the island of Naxos, Artemis darted between them in the shape of a deer. Both threw their spears at her at once, and each killed his brother.`,
    ],
    sources: ['Homer, Iliad 5.385–391', 'Apollodorus, Library 1.7.4'],
  },
  {
    level: 12,
    god: 'ares',
    title: 'The dragon of Thebes',
    body: [
      `Cadmus had searched the world for his sister Europa without finding her. The oracle at Delphi told him to stop looking, follow a cow, and found a city where she lay down. Where she lay down, he sent his men to a spring for water. The spring belonged to Ares, and it was guarded by a great serpent, the son of Ares, which killed most of them.`,
      `Cadmus killed the serpent. On Athena's advice he sowed its teeth in the ground, and armed men sprang up out of the furrows. He threw a stone among them, and they turned on each other until only five were left. Those five, the Spartoi or "sown men", helped him build Thebes.`,
      `But Ares wanted payment for his serpent. To atone, Cadmus served the god for an "eternal year", which was eight of our years. When his service was done, Athena made him king, and Zeus gave him a wife: Harmonia, the daughter of Ares and Aphrodite. All the gods came down to the wedding.`,
    ],
    sources: ['Apollodorus, Library 3.4.1–2', 'Ovid, Metamorphoses 3.1–130'],
  },
  {
    level: 13,
    god: 'ares',
    title: 'Caught in the net',
    body: [
      `Aphrodite was married to Hephaestus, the lame smith of the gods, but she loved Ares, and they slept together in Hephaestus's own house. The Sun, who sees everything, saw them and told him.`,
      `Hephaestus went to his forge and hammered out chains as fine as a spider's web, so fine that not even a god could see them, and hung them all around his bed. Then he pretended to leave for Lemnos. Ares came at once, and when the lovers lay down the chains closed on them, and they could not move a limb.`,
      `Hephaestus called the gods to come and see. The goddesses stayed home out of modesty, but the gods crowded in the doorway and laughed until they could not stop. Apollo asked Hermes if he would like to be caught like that, and Hermes said he would take three times the chains to lie beside golden Aphrodite. Only Poseidon did not laugh. He kept begging Hephaestus to let Ares go, and promised that Ares would pay the fine. Freed at last, Ares fled to Thrace and Aphrodite to Cyprus.`,
    ],
    sources: ['Homer, Odyssey 8.266–366 (the song of Demodocus)'],
  },
  {
    level: 14,
    god: 'ares',
    title: 'Wounded by a mortal',
    body: [
      `At Troy, Ares fought for the Trojans and cut down Greeks in the front line. Hera and Athena got Zeus's leave to stop him. Athena pushed the driver out of Diomedes' chariot, took the reins herself, and put on the helmet of Hades so Ares could not see her.`,
      `Ares saw only Diomedes coming and lunged at him with his spear. Athena caught it and turned it aside. Then Diomedes thrust, and Athena drove the spear home into the god's belly. Ares bellowed as loud as nine or ten thousand men shouting in battle, and both armies shook with fear.`,
      `He went up to Olympus in a dark cloud and complained to Zeus. Zeus had no sympathy. Of all the gods on Olympus, he told him, Ares was the one he hated most, always in love with strife and war, and only because he was his son would he have him healed. The healer Paeon spread herbs on the wound, and it closed as quickly as milk thickens with fig juice.`,
    ],
    sources: ['Homer, Iliad 5.825–909'],
  },

  // Hephaestus, levels 15 to 19
  {
    level: 15,
    god: 'hephaestus',
    title: 'The fall from heaven',
    body: [
      `Hephaestus was born lame, and his mother Hera was ashamed of him. She threw him out of heaven. He fell into the sea, and two sea goddesses, Thetis and Eurynome, took him in. For nine years he lived with them in a hollow cave with the ocean roaring around it, making brooches, bracelets, cups and necklaces, and no one in heaven or on earth knew where he was.`,
      `He fell a second time too. Once, when Zeus was punishing Hera, Hephaestus tried to help his mother. Zeus grabbed him by the foot and hurled him off the threshold of heaven. He fell for a whole day and landed at sunset on the island of Lemnos, with little life left in him, and the Sintian people there took care of him.`,
      `He told this story himself, to warn Hera not to cross Zeus again. Then he limped around the hall pouring nectar for the gods, and they laughed out loud to see him bustling about.`,
    ],
    sources: ['Homer, Iliad 18.394–405 and 1.586–600', 'Homeric Hymn 3, To Apollo 316–321'],
  },
  {
    level: 16,
    god: 'hephaestus',
    title: 'The golden throne',
    body: [
      `Hephaestus never forgot that his mother had thrown him away. From his forge he sent Hera a gift, a beautiful throne of gold. When she sat on it, invisible bonds held her fast, and no one could set her free.`,
      `The gods begged him to come back to Olympus and release her, but he would not listen to any of them, except Dionysus, the one god he trusted. Dionysus gave him wine until he was thoroughly drunk and brought him back up to heaven, and Hera was freed. The Greeks loved this scene. Vase painters often showed the drunken smith riding home to Olympus on a mule, led by Dionysus and his dancing followers.`,
      `Plato mentions the story too, as "Hera bound by her son", one of the tales he thought too shocking for children.`,
    ],
    sources: ['Pausanias, Description of Greece 1.20.3', 'Plato, Republic 378d'],
  },
  {
    level: 17,
    god: 'hephaestus',
    title: 'The birth of Athena',
    body: [
      `Zeus's first wife was Metis, the goddess of wisdom. It was foretold that she would bear a son who would overthrow him, so when she was pregnant Zeus swallowed her whole.`,
      `Some time later Zeus had a splitting headache. Hephaestus took his bronze axe and struck his father's head, and out of it, with a great war cry, sprang Athena, fully grown and fully armed. Heaven and Mother Earth shuddered at the sound.`,
      `Pindar tells it this way, and Apollodorus says it happened beside the river Triton, though he adds that some said it was Prometheus who swung the axe. Hesiod says only that Zeus gave birth to Athena from his own head. Either way, the smith of the gods was the midwife of the goddess of wisdom.`,
    ],
    sources: ['Pindar, Olympian 7.35–38', 'Apollodorus, Library 1.3.6', 'Hesiod, Theogony 886–900 and 924–926'],
  },
  {
    level: 18,
    god: 'hephaestus',
    title: 'Pandora',
    body: [
      `When Prometheus stole fire for humankind, Zeus promised them an evil they would welcome with open arms. He told Hephaestus to mix earth and water, give it a human voice and strength, and shape it into a lovely girl with the face of a goddess.`,
      `The other gods added their gifts. Athena taught her weaving, Aphrodite poured grace over her, the Graces and Persuasion hung gold necklaces on her, the Seasons crowned her with spring flowers, and Hermes gave her a shameless mind and a talent for lies. They called her Pandora, "all gifts". Hermes took her to Epimetheus, the brother of Prometheus, who had been warned never to accept a gift from Zeus. He forgot, and took her in.`,
      `Pandora lifted the great lid off a storage jar, and out flew all the sorrows, sickness and hard labour that had never troubled humankind before. Only Hope stayed inside, caught under the rim, because she put the lid back in time. In Hesiod it is a jar. The famous "box" came much later.`,
    ],
    sources: ['Hesiod, Works and Days 47–105', 'Hesiod, Theogony 570–612'],
  },
  {
    level: 19,
    god: 'hephaestus',
    title: 'The shield of Achilles',
    body: [
      `Patroclus went into battle wearing Achilles' armour, and Hector killed him and stripped it from his body. Achilles' mother, the sea goddess Thetis, went to the bronze house of Hephaestus and begged him for new armour for her son. Hephaestus had not forgotten that she had saved him when he fell from heaven. He went straight to his twenty bellows, which worked at his command, and threw bronze, tin, gold and silver into the fire.`,
      `First he made a great shield, and on it he worked the whole world. The earth, the sky and the sea, the sun, the moon and the stars. A city at peace, with a wedding procession and a lawsuit in the market place. A city at war, under siege. Men ploughing, reapers harvesting a king's field, a vineyard at grape harvest with a boy singing, lions attacking a herd of cattle, sheep in a valley, and young men and women dancing. Around the rim ran the great river Ocean.`,
      `Then he made a breastplate brighter than fire, a heavy helmet with a gold crest, and greaves of tin. At dawn Thetis carried it all to her son. The Myrmidons could not look at it, but Achilles' eyes blazed as he took it up.`,
    ],
    sources: ['Homer, Iliad 18.369–617 and 19.1–23'],
  },

  // Dionysus, levels 20 to 24
  {
    level: 20,
    god: 'dionysus',
    title: 'Born twice',
    body: [
      `Zeus loved Semele, a daughter of Cadmus of Thebes, and she became pregnant. Jealous Hera came to her disguised as her old nurse and planted a doubt: how could she be sure her lover was really Zeus? She should ask him to come to her in his full glory, as he came to Hera.`,
      `Semele made Zeus swear to grant her one wish, and he swore by the river Styx, an oath even a god cannot break. Then she asked. Zeus came in his chariot with thunder and lightning, and Semele, a mortal, was burned up. Zeus snatched the unborn child from the flames and sewed him into his own thigh. When the months were done he cut the stitches and gave birth to Dionysus, the god born twice.`,
      `Hermes carried the baby to Semele's sister Ino to be raised in secret, dressed as a girl. Hera found out and drove Ino and her husband mad. Zeus turned the child into a young goat to hide him, and Hermes took him to the nymphs of Mount Nysa, who raised him. Years later, Dionysus went down to the underworld himself, brought his mother up, and took her to heaven.`,
    ],
    sources: ['Apollodorus, Library 3.4.3 and 3.5.3', 'Ovid, Metamorphoses 3.253–315', 'Euripides, Bacchae 1–9 and 88–104'],
  },
  {
    level: 21,
    god: 'dionysus',
    title: 'The pirates',
    body: [
      `Dionysus once stood on a headland by the sea in the shape of a young man, his dark hair blowing, a purple cloak on his shoulders. A ship of Tyrrhenian pirates came by. They thought he was the son of a king and would fetch a fine ransom, so they seized him and tied him up.`,
      `The ropes would not hold him. They kept falling off his hands and feet while he sat there smiling. The helmsman saw what was happening and shouted that this was a god, and they must put him ashore before he brought storms on them. The captain laughed at him.`,
      `Then wonders began. Sweet, fragrant wine went gushing through the ship. A vine spread along the top of the sail with clusters of grapes hanging down, and ivy wound up the mast. Dionysus became a lion and roared on the deck, and he made a shaggy bear appear amidships. The lion leapt on the captain. The terrified sailors jumped overboard and were turned into dolphins. Only the helmsman was spared. The god told him to take heart, and told him his name: Dionysus.`,
    ],
    sources: ['Homeric Hymn 7, To Dionysus', 'Ovid, Metamorphoses 3.582–691'],
  },
  {
    level: 22,
    god: 'dionysus',
    title: 'Pentheus',
    body: [
      `Semele's sisters said she had lied about Zeus, and that Dionysus was no god. So Dionysus came back to Thebes, disguised as a mortal stranger from the East, and drove all the women of the city mad. They left their homes and ran wild on Mount Cithaeron as his worshippers, among them Agave, the king's mother.`,
      `The king was Pentheus, Dionysus's own cousin. He banned the god's rites and threw the stranger in chains. An earthquake shook the palace down, and the stranger walked out free. Then the stranger played on the king's curiosity. Wouldn't he like to see what the women were doing on the mountain? He would have to go disguised. Pentheus let himself be dressed as a woman and led out of the city.`,
      `On the mountain the stranger bent a tall pine down, set Pentheus at the top and let it spring up. Then a voice from the sky called to the women to punish the man spying on them. In their frenzy they saw a wild animal, tore down the tree, and tore Pentheus apart, his mother first. Agave carried his head back to Thebes, proud of the lion she thought she had killed, until her father Cadmus brought her back to her senses.`,
    ],
    sources: ['Euripides, Bacchae', 'Ovid, Metamorphoses 3.511–733'],
  },
  {
    level: 23,
    god: 'dionysus',
    title: 'Midas and the golden touch',
    body: [
      `Old Silenus, the tutor of Dionysus, wandered off drunk one day. Phrygian peasants found him and brought him to their king, Midas, who welcomed him with ten days and nights of feasting and then returned him safely to the god.`,
      `Dionysus was grateful and offered Midas anything he wished. Midas asked that whatever he touched should turn to gold. The god granted it, sorry that he had not asked for something better. At first Midas was delighted. A twig turned to gold in his hand, then a stone, a clod of earth, an apple from a tree.`,
      `Then he sat down to eat. The bread hardened into gold between his teeth, and the wine ran down his throat as molten gold. Rich and starving, he hated the gift and begged the god to take it back. Dionysus told him to go to the source of the river Pactolus, near Sardis, and wash his head and body in it. The golden touch passed into the water, and ever since, the river's sands have glittered with gold.`,
    ],
    sources: ['Ovid, Metamorphoses 11.85–145'],
  },
  {
    level: 24,
    god: 'dionysus',
    title: 'Ariadne',
    body: [
      `Ariadne, daughter of King Minos of Crete, fell in love with the Athenian hero Theseus. She gave him the thread that led him out of the Labyrinth after he killed the Minotaur, and she sailed away with him. On the island of Naxos he left her while she slept and sailed off without her.`,
      `She woke to an empty beach and a ship far out at sea. Catullus gives her a long lament on the shore, cursing the man who had abandoned her after everything she had given up for him.`,
      `Then Dionysus came, with his whole noisy company of satyrs and dancing women, and found her there. He loved her and made her his wife. Hesiod says Zeus made her immortal and ageless for his son's sake. Ovid says Dionysus took the crown from her head and threw it into the sky, where its jewels became stars: the Corona, the Crown of Ariadne, which you can still find between Hercules and Boötes.`,
    ],
    sources: ['Hesiod, Theogony 947–949', 'Catullus 64.52–264', 'Ovid, Metamorphoses 8.172–182'],
  },

  // Poseidon, levels 25 to 29
  {
    level: 25,
    god: 'poseidon',
    title: 'The contest for Athens',
    body: [
      `In the days of Cecrops, the first king of Attica, the gods began choosing cities where each would be honoured above all others. Poseidon reached Attica first. He struck the rock of the Acropolis with his trident, and a spring of sea water welled up.`,
      `Then Athena came. With Cecrops watching as her witness, she planted an olive tree. The two gods quarrelled over the land until Zeus separated them and appointed the twelve gods as judges. Because Cecrops testified that Athena had planted her olive first, they awarded the land to her, and she named the city Athens after herself.`,
      `Poseidon took it badly. He flooded the Thriasian plain and drowned Attica under the sea. Long afterwards the Athenians still showed visitors both tokens of the contest, the salt spring and the sacred olive, side by side on the Acropolis. Herodotus says that when the Persians burned the Acropolis, the olive sent up a new shoot a cubit long the very next day.`,
    ],
    sources: ['Apollodorus, Library 3.14.1', 'Herodotus, Histories 8.55'],
  },
  {
    level: 26,
    god: 'poseidon',
    title: 'The bull from the sea',
    body: [
      `When Minos claimed the throne of Crete, he told people the gods would give him anything he prayed for. While sacrificing to Poseidon he prayed for a bull to rise out of the sea, and promised to sacrifice it. Poseidon sent up a magnificent bull, and Minos became king.`,
      `But the bull was too fine to kill. Minos sent it to his own herds and sacrificed another in its place. Poseidon was furious. He made the bull savage, and he made Minos's wife, Pasiphae, burn with desire for it.`,
      `She went to Daedalus, the master craftsman, who built a hollow wooden cow on wheels, covered with a real cow's hide, and she hid inside it. The bull mated with her, and she gave birth to Asterius, called the Minotaur, who had the face of a bull and the body of a man. Minos shut him away in the Labyrinth that Daedalus built, and fed him on young men and women sent as tribute from Athens.`,
    ],
    sources: ['Apollodorus, Library 3.1.3–4 and 3.15.8'],
  },
  {
    level: 27,
    god: 'poseidon',
    title: 'The walls of Troy',
    body: [
      `Zeus once sentenced Poseidon and Apollo to serve a mortal for a year, and they went to work for Laomedon, king of Troy, for an agreed wage. Poseidon built the walls of Troy, wide and beautiful, so the city could never be taken. Apollo herded the king's cattle.`,
      `When the year was up, Laomedon refused to pay. He sent them away with threats: he would tie them hand and foot, sell them as slaves on faraway islands, and cut off their ears.`,
      `The gods took their revenge. Apollo sent a plague, and Poseidon sent a sea monster that came up onto the plain and carried people off. The oracles said the only cure was to feed the king's daughter Hesione to the monster, so Laomedon chained her to a rock by the sea. Heracles happened by, killed the monster and saved her, and Laomedon cheated him of his reward too. Poseidon never forgave Troy, and in the great war he fought for the Greeks.`,
    ],
    sources: ['Homer, Iliad 21.441–460 and 7.452–453', 'Apollodorus, Library 2.5.9'],
  },
  {
    level: 28,
    god: 'poseidon',
    title: 'Hippolytus',
    body: [
      `Poseidon had promised Theseus, king of Athens, that he would grant him three wishes. Theseus's son Hippolytus loved the hunt and honoured Artemis, but he scorned Aphrodite and love. Aphrodite punished him by making his stepmother Phaedra fall desperately in love with him.`,
      `Phaedra's nurse told Hippolytus, and he recoiled in disgust. Shamed and afraid, Phaedra hanged herself, leaving a letter that accused Hippolytus of raping her. Theseus believed it. He banished his son and used one of Poseidon's wishes to curse him.`,
      `As Hippolytus drove his chariot along the shore, the sea rose in a towering wave and threw up a monstrous bull. His horses bolted in terror, the chariot smashed against the rocks, and he was dragged along tangled in the reins. He was carried back to his father dying. Artemis appeared and told Theseus the truth, and father and son forgave each other before Hippolytus died.`,
    ],
    sources: ['Euripides, Hippolytus (the three wishes, 43–46; the bull, 1173–1254)', 'Ovid, Metamorphoses 15.497–546'],
  },
  {
    level: 29,
    god: 'poseidon',
    title: 'The wrath against Odysseus',
    body: [
      `Trapped in the cave of the Cyclops Polyphemus, Odysseus got the giant drunk and drove a burning stake into his one eye. As his ship pulled away he could not help shouting his real name back across the water. Polyphemus was Poseidon's son, and he prayed to his father: let Odysseus never reach home, or if he must, let him come late and broken, on a stranger's ship, with all his men lost, and find trouble in his house. Poseidon heard every word.`,
      `For ten years the sea god kept Odysseus from Ithaca. Every man of his crew died. When at last Odysseus set out alone on a raft from Calypso's island, Poseidon caught sight of him, gathered the clouds, stirred up every wind and smashed the raft apart. Odysseus survived only because the sea goddess Ino gave him her veil to keep him afloat.`,
      `The Phaeacians finally took him home asleep on one of their ships. Poseidon's anger then turned on them. As the ship sailed back into their harbour, he struck it with his hand and turned it to stone, and it took root on the sea floor in full view of the city.`,
    ],
    sources: ['Homer, Odyssey 1.68–79, 9.526–536, 5.282–381 and 13.125–187'],
  },

  // Hades, levels 30 to 34
  {
    level: 30,
    god: 'hades',
    title: 'The lot of the underworld',
    body: [
      `Cronus, king of the Titans, had been warned that one of his children would overthrow him. So as each child was born, he swallowed it whole: Hestia, Demeter, Hera, Hades and Poseidon. Only the youngest, Zeus, was saved, and when he was grown he forced his father to bring the others back up.`,
      `Then came ten years of war against the Titans. Zeus freed the Cyclopes from the depths of the earth, and they forged weapons for the three brothers: thunder and lightning for Zeus, the trident for Poseidon, and for Hades a helmet. Elsewhere in the stories it is a helmet that makes its wearer unseen. Even Athena wore it once, so that Ares could not see her.`,
      `When the Titans had been beaten, the three brothers cast lots for the world. Zeus drew the wide sky, Poseidon the grey sea, and Hades the misty darkness under the earth. The earth itself and high Olympus they kept in common. Hades went down to rule the dead, and his name came to be understood as "the Unseen".`,
    ],
    sources: ['Hesiod, Theogony 453–506', 'Apollodorus, Library 1.1.5–1.2.1', 'Homer, Iliad 15.187–193 and 5.844–845'],
  },
  {
    level: 31,
    god: 'hades',
    title: 'Persephone',
    body: [
      `Persephone, the daughter of Demeter, was picking flowers in a meadow with her friends. By the will of Zeus, the earth had grown a wonderful narcissus to lure her. As she reached for it the ground split open, and Hades rose in his golden chariot, seized her and carried her off screaming. Zeus had promised her to his brother without asking her or her mother.`,
      `Demeter searched the world for nine days with torches in her hands. When she learned the truth, she left Olympus in grief and anger, disguised herself as an old woman, and lived among mortals at Eleusis. Then she stopped the grain from growing. The fields lay bare for a year, and humankind would have starved, and the gods lost all their offerings, if Zeus had not given in.`,
      `He sent Hermes down to bring Persephone back. Hades let her go, but first he secretly gave her a pomegranate seed to eat. Because she had eaten food of the underworld, she could not leave it for good. She would spend a third of every year below with Hades, as queen of the dead, and the rest with her mother above, when the earth turns green again.`,
    ],
    sources: ['Homeric Hymn 2, To Demeter'],
  },
  {
    level: 32,
    god: 'hades',
    title: 'Orpheus and Eurydice',
    body: [
      `Orpheus, the greatest singer who ever lived, lost his wife Eurydice on their wedding day, when a snake bit her ankle. He mourned her on earth, and then he did what no living man does. He went down through the gates of Taenarus to the world of the dead.`,
      `Standing before Hades and Persephone, he sang. He asked for Eurydice only on loan, since everyone comes back to them in the end. The bloodless ghosts wept. Tantalus stopped reaching for the water, the wheel of Ixion stood still, Sisyphus sat down on his rock, and for the first time the cheeks of the Furies were wet with tears. The king and queen of the dead could not refuse him.`,
      `They called Eurydice, still limping from her wound, and gave her back on one condition: Orpheus must not look back at her until he was out of the valley of Avernus. He climbed the steep dark path with her behind him. Near the top, afraid she was falling behind and longing to see her, he turned. She slipped back at once, said a last farewell he could barely hear, and was gone.`,
    ],
    sources: ['Ovid, Metamorphoses 10.1–77', 'Virgil, Georgics 4.453–527'],
  },
  {
    level: 33,
    god: 'hades',
    title: 'The chair of forgetfulness',
    body: [
      `Theseus and his friend Pirithous had already carried off the young Helen from Sparta. Next Pirithous wanted a goddess. The two of them went down to the underworld to take Persephone, the wife of Hades, for him.`,
      `Hades welcomed them as if they were honoured guests and invited them to sit down. The seat was the Chair of Forgetfulness. They grew fast to it, held down by coils of serpents, and could not stand up again.`,
      `There they stayed until Heracles came down to the underworld on his last labour. He took Theseus by the hand and pulled him free. But when he reached for Pirithous, the earth shook, and he had to let go. Pirithous is held in the chair forever.`,
    ],
    sources: ['Apollodorus, Epitome 1.23–24', 'Apollodorus, Library 2.5.12'],
  },
  {
    level: 34,
    god: 'hades',
    title: 'Cerberus',
    body: [
      `The last of the twelve labours of Heracles was to bring up Cerberus, the hound of Hades, from the underworld. The dog had three heads, the tail of a dragon, and the heads of snakes all along its back.`,
      `Heracles went down at Taenarum. When the dead saw him, they fled. He drew his sword on the Gorgon Medusa, but Hermes told him she was only an empty phantom. He freed Theseus from the Chair of Forgetfulness. Then he asked Hades for the dog.`,
      `Hades said he could take Cerberus if he could master it without any weapons. Heracles found it at the gates of the river Acheron. In nothing but his breastplate and his lion skin, he threw his arms around its heads and choked it until it gave in, even though the dragon in its tail kept biting him. He carried Cerberus up to the light, showed it to King Eurystheus, who had set the labour, and then took it back down to Hades.`,
    ],
    sources: ['Apollodorus, Library 2.5.12'],
  },

  // Zeus, levels 35 to 41: his own myths
  {
    level: 35,
    god: 'zeus',
    title: 'The stone in swaddling clothes',
    body: [
      `Cronus swallowed each of his children as soon as they were born, because Earth and Heaven had told him a son would overthrow him. Five were already gone. When Rhea was about to give birth to her youngest, she begged her parents for help, and they sent her to Lyctus on Crete. Earth hid the newborn in a deep cave under Mount Aegaeum.`,
      `In his place Rhea gave Cronus a great stone wrapped in swaddling clothes, and he swallowed it without looking. Later writers say the baby was fed by the goat Amalthea, and that young warriors called the Curetes clashed their spears on their shields around the cave so Cronus would not hear him cry.`,
      `Zeus grew up quickly and strong. Tricked by Earth, Cronus vomited up the stone first and then the children he had swallowed. Zeus set the stone up at Delphi, as a wonder for people to see. He freed his father's brothers, the Cyclopes, from their chains, and in thanks they gave him thunder, and the lightning bolt.`,
    ],
    sources: ['Hesiod, Theogony 453–506', 'Apollodorus, Library 1.1.6–7'],
  },
  {
    level: 36,
    god: 'zeus',
    title: 'The war with the Titans',
    body: [
      `For ten full years the young gods on Olympus fought the Titans on Mount Othrys, and neither side could win. Then Zeus brought up from under the earth the three Hundred-Handers, Cottus, Briareus and Gyes, monsters of huge strength whom their father had imprisoned, and gave them nectar and ambrosia to revive their spirits. They joined his side.`,
      `Now Zeus held nothing back. He came down from Olympus hurling lightning, bolt after bolt, thick and fast. The earth burned, the forests roared with fire, the sea boiled, and a hot blast swept over the Titans. The Hundred-Handers threw three hundred rocks at once and buried them under a storm of stone.`,
      `The beaten Titans were thrown down into Tartarus, as far below the earth as the sky is above it: a bronze anvil dropped from heaven would fall for nine days and nights to reach the earth, and nine more to reach Tartarus. Poseidon fitted bronze gates on it, and the Hundred-Handers stand guard. Zeus was king.`,
    ],
    sources: ['Hesiod, Theogony 501–506 and 617–735'],
  },
  {
    level: 37,
    god: 'zeus',
    title: 'Prometheus',
    body: [
      `At Mecone, when gods and humans were settling their accounts, Prometheus divided an ox to decide which share the gods would get. In one pile he hid the meat inside the ox's stomach. In the other he wrapped the bare bones in shining fat. Zeus chose the fat, found the bones underneath, and was furious. That is why people burn bones for the gods to this day.`,
      `In his anger Zeus kept fire from humankind. Prometheus stole it back, hidden in a hollow fennel stalk. Zeus punished humans with Pandora, and he punished Prometheus by binding him with chains and sending an eagle every day to eat his liver, which grew back every night.`,
      `Aeschylus has Hephaestus pin him to a crag at the edge of the world. Prometheus suffered there for ages, until Heracles shot the eagle. Hesiod says Zeus allowed it, so that the fame of his son Heracles would grow, and Apollodorus says Heracles set Prometheus free.`,
    ],
    sources: ['Hesiod, Theogony 507–616', 'Hesiod, Works and Days 42–58', 'Aeschylus, Prometheus Bound 1–87', 'Apollodorus, Library 2.5.11'],
  },
  {
    level: 38,
    god: 'zeus',
    title: 'Typhon',
    body: [
      `After the Titans fell, Earth bore one last monster to challenge Zeus: Typhon. From his shoulders grew a hundred snake heads with flickering black tongues and eyes that flashed fire, and they spoke in every voice, now like a god, now like a bull, a lion, a pack of dogs, a hissing snake. Apollodorus says he was taller than the mountains, and that the gods fled to Egypt at the sight of him and hid in the shapes of animals.`,
      `Zeus stood and fought. In Apollodorus's telling, Typhon wrenched the sickle out of his hand, cut the sinews of his hands and feet, and left him helpless in a cave. Hermes and the goat god Aegipan stole the sinews back and fitted them into place, and Zeus returned to the fight in a chariot of winged horses.`,
      `Hesiod tells the battle as one great clash. The earth, the sky, the sea and even Tartarus shook, and Hades trembled among the dead. Zeus blasted every one of the hundred heads with his thunderbolts until the land melted like tin in a furnace, and he flung Typhon down into Tartarus. Apollodorus ends it differently: Zeus chased him to Sicily and threw Mount Etna on top of him, and the fires still bursting from it come from the thunderbolts.`,
    ],
    sources: ['Hesiod, Theogony 820–880', 'Apollodorus, Library 1.6.3'],
  },
  {
    level: 39,
    god: 'zeus',
    title: 'Europa',
    body: [
      `Zeus wanted Europa, the daughter of King Agenor of Phoenicia. He sent Hermes to drive the king's cattle down to the shore where she played with her friends, and he went among the herd in the shape of a bull, pure white, with small horns that shone like jewels.`,
      `The bull was so gentle that Europa lost her fear. She fed him flowers, hung garlands on his horns, and at last sat on his back. At once he walked into the sea and swam away from the land, while she held on to one horn and looked back at the shore, her robe streaming in the wind.`,
      `He carried her to Crete, and there Zeus took her as his own. She had no say in any of it. She bore him sons, among them Minos, the great king of Crete, and Rhadamanthys, who became judges of the dead. Her father sent her brothers to find her and told them not to come home without her. One of them was Cadmus, who never found her and founded Thebes instead.`,
    ],
    sources: ['Ovid, Metamorphoses 2.833–875', 'Moschus, Europa', 'Apollodorus, Library 3.1.1'],
  },
  {
    level: 40,
    god: 'zeus',
    title: 'The flood',
    body: [
      `Zeus heard that humankind had grown wicked, and went down to see for himself. In Arcadia, King Lycaon planned to murder his guest in his sleep and first served him human flesh. Zeus burned his house down, and Lycaon fled howling, turned into a wolf.`,
      `Zeus called the gods together and decided to wipe out the human race. He chose water, because fire might set heaven itself alight. The rain fell, the rivers broke their banks, and the sea covered everything. People and animals drowned, until only the twin peaks of Mount Parnassus stood above the water. There a small boat came to rest, carrying Deucalion, the son of Prometheus, and his wife Pyrrha, the only two good people left. Seeing them, Zeus let the waters go down.`,
      `Alone in an empty world, they asked the oracle what to do. "Throw the bones of your great mother behind you," it said. Pyrrha was horrified. Then Deucalion understood: Earth is the great mother, and her bones are stones. They threw stones over their shoulders, and the stones softened and became people. His became men, and hers became women.`,
    ],
    sources: ['Ovid, Metamorphoses 1.163–415', 'Apollodorus, Library 1.7.2 (where Deucalion builds a chest on Prometheus\'s advice and floats nine days)'],
  },
  {
    level: 41,
    god: 'zeus',
    title: 'Baucis and Philemon',
    body: [
      `Zeus and Hermes once wandered the hills of Phrygia disguised as mortals, asking for a place to rest. A thousand doors were shut in their faces. At last they came to a tiny cottage thatched with reeds, where an old couple, Baucis and Philemon, had lived poor and happy their whole lives. They took the strangers in.`,
      `Baucis fanned the fire and Philemon brought in vegetables from the garden and a side of bacon. They served what they had: olives, pickled cherries, radishes, eggs, nuts, figs, apples, honeycomb and wine. Then they noticed something. However much they poured, the wine bowl kept filling itself up. In fear they tried to catch their only goose to kill it for their guests, but the goose ran to the gods for safety.`,
      `The gods told them who they were. They led the couple up a hill and showed them their whole valley under water, every neighbour's house drowned and only their cottage standing, now turned into a marble temple with a golden roof. Zeus offered them any wish. They asked to be the temple's priests, and to die in the same hour so neither would have to see the other's grave. When they were very old, standing at the temple steps, they saw each other putting out leaves. Philemon became an oak and Baucis a linden, growing side by side.`,
    ],
    sources: ['Ovid, Metamorphoses 8.611–724'],
  },

  // Zeus, levels 42 to 50: the myths of his children
  {
    level: 42,
    god: 'zeus',
    about: 'Athena, daughter of Zeus',
    title: 'Arachne',
    body: [
      `Arachne, the daughter of a dyer in Lydia, was the finest weaver in the world, and she refused to admit that Athena had taught her. Let the goddess compete with her, she said. Athena came to her as an old woman and warned her to ask forgiveness. Arachne told her to save her advice. Athena threw off the disguise, and the contest began.`,
      `Athena wove the twelve gods on their thrones and her own victory over Poseidon at Athens, with scenes in the corners of mortals punished for challenging the gods. Arachne wove the gods' deceptions: Zeus as a bull carrying off Europa, as a swan with Leda, as a shower of gold for Danaë, and many more. Her work was flawless. Not even Athena, not even Envy, could find a fault in it.`,
      `The goddess tore the tapestry apart and struck Arachne on the head with her shuttle. Arachne could not bear it and hanged herself. Athena lifted her and said: live, but hang, you and all your descendants. She sprinkled her with the juice of a magic herb, and Arachne shrank into a spider, still spinning and weaving her threads.`,
    ],
    sources: ['Ovid, Metamorphoses 6.1–145'],
  },
  {
    level: 43,
    god: 'zeus',
    about: 'Artemis, daughter of Zeus',
    title: 'Actaeon',
    body: [
      `Actaeon, a grandson of Cadmus, was hunting on Mount Cithaeron. At midday he called off the hunt and went wandering alone, and by chance he came to a valley called Gargaphie, sacred to Artemis, where there was a grotto with a clear spring. The goddess was bathing there with her nymphs.`,
      `The nymphs screamed and crowded around to hide her. Artemis had no arrows within reach, so she scooped up water and threw it in his face. "Now go and tell people you saw me undressed, if you can," she said. Antlers sprouted from his head, his neck stretched, his hands became hooves, and he was covered in a spotted hide. He ran, and when he saw his reflection in a stream he tried to cry out, but only a groan came.`,
      `His own hounds caught his scent. He wanted to shout "I am Actaeon, your master!", but he had no words. They pulled him down and tore him apart, while his friends urged them on and called for Actaeon, sorry that he was missing the kill. Apollodorus gives another reason for his death: some said Zeus was angry because Actaeon had courted Semele.`,
    ],
    sources: ['Ovid, Metamorphoses 3.138–252', 'Apollodorus, Library 3.4.4'],
  },
  {
    level: 44,
    god: 'zeus',
    about: 'Perseus, son of Zeus',
    title: 'Perseus and Medusa',
    body: [
      `King Acrisius of Argos was told his daughter's son would kill him, so he locked his daughter Danaë in an underground bronze chamber. Zeus came to her as a stream of gold through the roof, and she bore a son, Perseus. Acrisius shut mother and baby in a chest and threw it into the sea. It washed up on the island of Seriphos.`,
      `Years later, King Polydectes of Seriphos wanted Danaë and wanted her son out of the way. At a feast, Perseus rashly promised to bring him the head of Medusa, the Gorgon whose gaze turned people to stone. Hermes and Athena guided him. He stole the single eye shared by the three Grey Sisters until they told him the way to the nymphs, who gave him winged sandals, a pouch, and the cap of Hades that made him invisible. Hermes gave him a sickle of adamant. Watching her reflection in his bronze shield, with Athena guiding his hand, Perseus cut off Medusa's head as she slept, and the winged horse Pegasus sprang from her neck.`,
      `On the way home he saved the princess Andromeda, chained to a rock as food for a sea monster, and married her. On Seriphos he held up the head and turned Polydectes and his friends to stone. Long after, throwing the discus at games, he accidentally struck and killed his grandfather Acrisius, just as foretold. Ovid adds a darker beginning: Medusa had once been a beautiful woman whom Poseidon raped in Athena's temple, and Athena punished her by turning her hair to snakes.`,
    ],
    sources: ['Apollodorus, Library 2.4.1–4', 'Hesiod, Theogony 274–281', 'Ovid, Metamorphoses 4.663–803 and 5.242–249'],
  },
  {
    level: 45,
    god: 'zeus',
    about: 'Heracles, son of Zeus',
    title: 'The lion and the Hydra',
    body: [
      `Heracles, the son of Zeus and the mortal Alcmena, was hated by Hera all his life. She drove him mad, and in his madness he killed his own children. To atone, the oracle at Delphi told him to serve King Eurystheus of Tiryns for twelve years and carry out the labours he set.`,
      `The first was the lion of Nemea, which no weapon could wound. Heracles' arrows bounced off it. He blocked one mouth of its two-mouthed den, went in by the other, wrestled the lion and choked it to death. Theocritus says he skinned it using its own claws, the only thing sharp enough to cut its hide, and wore the skin ever after.`,
      `The second was the Hydra of Lerna, a huge water snake with nine heads, the middle one immortal. Every time he smashed a head, two grew back, and a giant crab bit his foot. So his nephew Iolaus burned each neck with a torch as he cut it, to stop the heads regrowing. Heracles cut off the immortal head, buried it under a heavy rock by the road, and dipped his arrows in the Hydra's poison. Eurystheus refused to count the labour, because Heracles had had help.`,
    ],
    sources: ['Apollodorus, Library 2.4.12 and 2.5.1–2', 'Theocritus, Idyll 25.256–281', 'Hesiod, Theogony 313–332'],
  },
  {
    level: 46,
    god: 'zeus',
    about: 'Heracles, son of Zeus',
    title: 'Holding up the sky',
    body: [
      `Eurystheus ordered Heracles to bring him the golden apples of the Hesperides, which Earth had given Hera as a wedding gift and which were guarded by a deathless dragon at the end of the world. Heracles did not know the way.`,
      `On his journey he wrestled Antaeus in Libya, a son of Earth who grew stronger every time he touched the ground, so Heracles lifted him in the air and crushed him. In the Caucasus he shot the eagle that fed on Prometheus's liver and set him free. In return Prometheus gave him advice: don't fetch the apples yourself. Send Atlas, and hold up the sky for him while he goes.`,
      `Atlas agreed and came back with three golden apples. But having felt what it was like to put the sky down, he said he would take them to Eurystheus himself and leave Heracles holding it. Heracles pretended to agree, and only asked Atlas to take the sky back for a moment while he put a pad on his head. Atlas set the apples down and took the weight of the heavens again. Heracles picked up the apples and walked away.`,
    ],
    sources: ['Apollodorus, Library 2.5.11'],
  },
  {
    level: 47,
    god: 'zeus',
    about: 'Heracles, son of Zeus',
    title: 'The pyre on Mount Oeta',
    body: [
      `Years before, the centaur Nessus had offered to carry Heracles' wife Deianira across a river and tried to rape her on the way. Heracles shot him with an arrow poisoned by the Hydra. As he died, Nessus told Deianira to keep some of his blood as a love charm in case Heracles ever stopped loving her.`,
      `Much later Heracles brought home a captive princess, Iole. Afraid of losing him, Deianira smeared the charm on a fine robe and sent it to him for a sacrifice. When the robe warmed on his body, the poison began to eat into his flesh. He tore at the robe and his skin came away with it. When Deianira learned what she had done, she killed herself.`,
      `Heracles had himself carried to the top of Mount Oeta and ordered a pyre built. He climbed onto it and asked someone to light it. Only Philoctetes, or in some tellings his father Poeas, would do it, and Heracles gave him his bow. As the fire burned, a cloud came down with thunder and carried him up to heaven. There he became a god, made peace with Hera at last, and married her daughter Hebe, the goddess of youth.`,
    ],
    sources: ['Sophocles, Women of Trachis', 'Apollodorus, Library 2.7.6–7', 'Ovid, Metamorphoses 9.98–272', 'Homer, Odyssey 11.601–604'],
  },
  {
    level: 48,
    god: 'zeus',
    about: 'Tantalus, son of Zeus',
    title: 'Tantalus',
    body: [
      `Tantalus, a son of Zeus, was a rich king in Asia Minor and so favoured by the gods that he ate at their table. He threw it away, though the stories disagree on how. Pindar says he stole the gods' nectar and ambrosia, the food that kept them immortal, and shared it with his mortal drinking friends. Euripides says he could not hold his tongue. The most famous version, which Pindar refuses to believe, says he cut up his own son Pelops, cooked him and served him to the gods to test whether they would notice.`,
      `In that version the gods knew at once and would not touch the meal, all except Demeter, distracted by grief for her daughter, who ate a shoulder. The gods brought Pelops back to life and gave him a shoulder of ivory.`,
      `Odysseus saw Tantalus's punishment when he visited the dead. He stands in a pool up to his chin, burning with thirst, but whenever he bends to drink the water drains away and leaves black earth at his feet. Pears, pomegranates, apples, figs and olives hang just over his head, but whenever he reaches for them the wind tosses them up to the clouds. Pindar and Euripides add a huge rock hanging over him, always about to fall. From his name comes the word "tantalise".`,
    ],
    sources: ['Homer, Odyssey 11.582–592', 'Pindar, Olympian 1.35–64', 'Euripides, Orestes 4–10', 'Hyginus, Fabulae 83', 'Ovid, Metamorphoses 6.403–411'],
  },
  {
    level: 49,
    god: 'zeus',
    about: 'Sarpedon, son of Zeus',
    title: 'Sarpedon',
    body: [
      `Sarpedon, the son of Zeus and Laodameia, led the Lycians who fought for Troy. Before an assault on the Greek wall he told his friend Glaucus why men like them had to fight in the front line. If they could live forever by staying out of battle, he would never fight. But death waits for everyone in a thousand forms, so let them go forward, and win glory or give it to someone else.`,
      `When Patroclus charged in wearing Achilles' armour, Sarpedon went to meet him. Zeus saw it and grieved. He wondered aloud whether to snatch his son out of the fighting and set him down alive in Lycia. Hera told him that if he did, every god with a son at Troy would want the same, and he gave in. But he rained drops of blood on the earth in honour of the son he was about to lose.`,
      `Patroclus's spear struck Sarpedon under the heart. He fell like a tall pine cut down for a ship's timber, calling on Glaucus to defend his body. When Patroclus pulled out the spear, the life came with it. Then Zeus sent Apollo to carry Sarpedon out of the battle, wash him in the river and anoint him with ambrosia, and gave him to the twin brothers Sleep and Death, who carried him home to Lycia to be buried with honour.`,
    ],
    sources: ['Homer, Iliad 6.198–199, 12.310–328, 16.431–505 and 16.666–683'],
  },
  {
    level: 50,
    god: 'zeus',
    about: 'Polydeuces, son of Zeus',
    title: 'Castor and Polydeuces',
    body: [
      `Leda bore twin brothers. Polydeuces was the son of Zeus and immortal. Castor was the son of her mortal husband Tyndareus. They did everything together, Castor the great horseman and Polydeuces the great boxer.`,
      `They quarrelled with their cousins Idas and Lynceus over a herd of cattle. Lynceus, whose eyes could see through solid oak, spotted Castor hiding in a hollow tree, and Idas speared him. Polydeuces chased the cousins down and killed Lynceus, and Zeus struck Idas dead with a thunderbolt.`,
      `Polydeuces ran back to his brother and found him dying. Weeping, he begged his father to let him die too. Zeus came to him and offered a choice. As his son, Polydeuces could live forever on Olympus among the gods. Or he could share everything with his brother: half their days under the earth, and half in the golden houses of heaven. Polydeuces did not hesitate. He chose his brother. So the twins live on alternate days, and they became the stars of Gemini and the protectors of sailors in a storm.`,
    ],
    sources: ['Pindar, Nemean 10.49–90', 'Apollodorus, Library 3.11.2', 'Homer, Odyssey 11.298–304', 'Homeric Hymn 33, To the Dioscuri'],
  },
];

/** The last level with a story of its own. Above it, the Zeus stories (35 onwards) come round again. */
export const LAST_MYTH_LEVEL = MYTHS[MYTHS.length - 1]!.level;
const ZEUS_FROM = MYTHS.find((m) => m.god === 'zeus')!.level;

export function mythForLevel(level: number): Myth {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl <= LAST_MYTH_LEVEL) return MYTHS[lvl - 1]!;
  const span = LAST_MYTH_LEVEL - ZEUS_FROM + 1;
  return MYTHS[ZEUS_FROM - 1 + ((lvl - ZEUS_FROM) % span)]!;
}

/** The stories that belong to a god's band: one per level, Zeus's run to the last story. */
export function mythsForGod(god: GodId): Myth[] {
  return MYTHS.filter((m) => m.god === god && godForLevel(m.level).id === god);
}
