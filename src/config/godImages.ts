import type { GodId } from './game';
import hermes from '../assets/gods/hermes.jpg';
import apollo from '../assets/gods/apollo.jpg';
import ares from '../assets/gods/ares.jpg';
import hephaestus from '../assets/gods/hephaestus.jpg';
import dionysus from '../assets/gods/dionysus.jpg';
import poseidon from '../assets/gods/poseidon.jpg';
import hades from '../assets/gods/hades.jpg';
import zeus from '../assets/gods/zeus.jpg';

/** Each god's struck coin (Casey's artwork; originals in design/gods). Square, shown round. */
export const GOD_IMAGE: Record<GodId, string> = { hermes, apollo, ares, hephaestus, dionysus, poseidon, hades, zeus };
