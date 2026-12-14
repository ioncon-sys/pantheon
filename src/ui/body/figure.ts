import type { Region } from './regions';
import backCold from '../../assets/body/back-cold.webp';
import backHeat1 from '../../assets/body/back-heat1.webp';
import backHeat2 from '../../assets/body/back-heat2.webp';
import backHeat3 from '../../assets/body/back-heat3.webp';
import backHeat4 from '../../assets/body/back-heat4.webp';
import frontCold from '../../assets/body/front-cold.webp';
import frontHeat1 from '../../assets/body/front-heat1.webp';
import frontHeat2 from '../../assets/body/front-heat2.webp';
import frontHeat3 from '../../assets/body/front-heat3.webp';
import frontHeat4 from '../../assets/body/front-heat4.webp';

/**
 * Casey's statue artwork (design/body-figures.jpg, cut by scripts/body-figures.py) and the outline of
 * each muscle on it, in the images' own 280 x 708 pixel grid. `heat` holds the same statue in the four
 * steps of the volume ramp, dimmest first. An outline may run past the statue's
 * edge: the map only ever shows the statue itself inside it.
 */
export type Outline = readonly [Region, string];
export const FIGURE_W = 280;
export const FIGURE_H = 708;

export const FRONT_OUTLINES: readonly Outline[] = [
  ['chest', '92,138 134,150 139,160 139,205 120,212 100,212 80,200 72,190 72,182 80,160'],
  ['chest', '202,160 210,182 210,190 202,200 182,212 162,212 143,205 143,160 148,150 190,138'],
  ['frontDelt', '72,133 92,137 80,160 72,182 62,198 57,197 63,165'],
  ['frontDelt', '219,165 225,197 220,198 210,182 202,160 190,137 210,133'],
  ['sideDelt', '72,133 52,145 40,165 42,192 52,199 57,197 63,165'],
  ['sideDelt', '219,165 225,197 230,199 240,192 242,165 230,145 210,133'],
  ['biceps', '44,200 52,199 62,198 72,205 73,240 62,268 48,272 36,262 36,225'],
  ['biceps', '246,225 246,262 234,272 220,268 209,240 210,205 220,198 230,199 238,200'],
  ['forearms', '36,262 48,272 62,268 60,300 52,340 44,378 18,378 18,330 26,290'],
  ['forearms', '256,290 264,330 264,378 238,378 230,340 222,300 220,268 234,272 246,262'],
  ['abs', '108,212 174,212 176,290 166,318 141,326 116,318 106,290'],
  ['obliques', '80,202 100,213 107,213 105,290 114,318 100,324 84,318 80,290 78,240'],
  ['obliques', '204,240 202,290 198,318 182,324 168,318 177,290 175,213 182,213 202,202'],
  ['quads', '66,402 112,402 113,440 120,480 126,505 124,520 110,528 86,528 78,500 66,450'],
  ['quads', '216,450 204,500 196,528 172,528 158,520 156,505 162,480 169,440 170,402 216,402'],
  ['adductors', '113,438 137,440 133,475 126,505 120,480'],
  ['adductors', '162,480 156,505 149,475 145,440 169,438'],
  ['calves', '76,548 118,548 120,600 110,650 104,672 88,672 80,640 72,590'],
  ['calves', '210,590 202,640 194,672 178,672 172,650 162,600 164,548 206,548'],
];

export const BACK_OUTLINES: readonly Outline[] = [
  ['upperBack', '120,95 137,90 137,245 128,215 112,170 100,140 72,128 100,115'],
  ['upperBack', '100,140 112,170 108,202 72,202 60,192 70,172 84,152'],
  ['upperBack', '174,115 202,128 174,140 162,170 146,215 137,245 137,90 154,95'],
  ['upperBack', '190,152 204,172 214,192 202,202 166,202 162,170 174,140'],
  ['rearDelt', '72,128 100,140 84,152 70,172 60,192 40,196 34,165 46,140'],
  ['rearDelt', '228,140 240,165 234,196 214,192 204,172 190,152 174,140 202,128'],
  ['triceps', '40,196 60,192 72,202 73,225 66,262 54,285 30,285 28,240 32,210'],
  ['triceps', '242,210 246,240 244,285 220,285 208,262 201,225 202,202 214,192 234,196'],
  ['forearms', '30,285 54,285 63,300 56,340 46,378 16,378 16,330 22,295'],
  ['forearms', '252,295 258,330 258,378 228,378 218,340 211,300 220,285 244,285'],
  ['lats', '72,202 122,202 137,246 106,300 82,300 76,260 70,230'],
  ['lats', '204,230 198,260 192,300 168,300 137,246 152,202 202,202'],
  ['lowerBack', '137,246 106,300 98,326 176,326 168,300'],
  ['glutes', '76,342 137,342 137,410 110,418 84,412 72,385'],
  ['glutes', '202,385 190,412 164,418 137,410 137,342 198,342'],
  ['hamstrings', '68,415 84,412 110,418 118,420 116,470 120,520 84,524 74,480'],
  ['hamstrings', '200,480 190,524 154,520 158,470 156,420 164,418 190,412 206,415'],
  ['adductors', '118,420 132,422 129,470 122,512 116,470'],
  ['adductors', '158,470 152,512 145,470 142,422 156,420'],
  ['calves', '72,528 120,528 120,575 112,615 96,626 80,614 68,575'],
  ['calves', '206,575 194,614 178,626 162,615 154,575 154,528 202,528'],
];

export const FRONT = { cold: frontCold, heat: [frontHeat1, frontHeat2, frontHeat3, frontHeat4], outlines: FRONT_OUTLINES } as const;
export const BACK = { cold: backCold, heat: [backHeat1, backHeat2, backHeat3, backHeat4], outlines: BACK_OUTLINES } as const;
