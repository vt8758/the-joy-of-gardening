'use strict';
/* Everything you would tweak to rebalance the game lives in this file. */

const TILE = 64, COLS = 26, ROWS = 17, W = COLS * TILE, H = ROWS * TILE;
const BELOW = 260;              // scenery painted below the garden, so the tray never hides a bed
const SEASON_SECONDS = 180;     // one season
const DAYS = 4;                 // days in a season
const SAVE_KEY = 'joy-of-gardening-v1';

const POINTS = { water: 5, weed: 10, bloom: 20, treat: 15, drink: 15, cuddle: 10, happy: 25, friend: 100, goal: 50 };

/* grass: base, light, dark. leaf: trees and hedges. */
const SEASONS = [
  { id: 'spring', name: 'Spring', grass: ['#93d16b', '#aade80', '#79bd57'], hedge: '#4f9f55', accent: '#ff9dbd',
    dry: 1.0, weedEvery: 9, animalEvery: 21, rain: 2, mess: ['weed'], chore: 'Pull weeds' },
  { id: 'summer', name: 'Summer', grass: ['#6fbd50', '#88cd62', '#57a642'], hedge: '#347f4a', accent: '#ffd447',
    dry: 1.25, weedEvery: 8, animalEvery: 21, rain: 1, mess: ['weed'], chore: 'Pull weeds' },
  { id: 'autumn', name: 'Autumn', grass: ['#b7c257', '#cbd26c', '#9ca947'], hedge: '#8d9a3c', accent: '#ff8b3d',
    dry: .9, weedEvery: 8, animalEvery: 20, rain: 1, mess: ['leaves', 'leaves', 'weed'], chore: 'Clear leaves and weeds' },
  { id: 'winter', name: 'Winter', grass: ['#e6f0f7', '#f7fbff', '#cddfec'], hedge: '#4b7f6c', accent: '#9fd4f2',
    dry: .6, weedEvery: 10, animalEvery: 16, rain: 0, mess: ['snow'], chore: 'Clear snowdrifts' },
];

/* bloom: seasons it flowers in. grow: seconds from seed to flower when kept watered. */
const PLANTS = [
  { id: 'tulip',     name: 'Tulip',         bloom: [0],    rank: 1, grow: 48, packet: '#e8476d' },
  { id: 'daffodil',  name: 'Daffodil',      bloom: [0],    rank: 1, grow: 52, packet: '#3f9d7a' },
  { id: 'sunflower', name: 'Sunflower',     bloom: [1],    rank: 1, grow: 60, packet: '#2f8fc4' },
  { id: 'mum',       name: 'Chrysanth',     bloom: [2],    rank: 1, grow: 52, packet: '#8a3f7d' },
  { id: 'snowdrop',  name: 'Snowdrop',      bloom: [3],    rank: 1, grow: 46, packet: '#3c6fae' },
  { id: 'hyacinth',  name: 'Hyacinth',      bloom: [0],    rank: 2, grow: 56, packet: '#f2b632' },
  { id: 'lavender',  name: 'Lavender',      bloom: [1],    rank: 2, grow: 56, packet: '#d9d36a' },
  { id: 'dahlia',    name: 'Dahlia',        bloom: [1, 2], rank: 3, grow: 66, packet: '#20786f' },
  { id: 'hellebore', name: 'Hellebore',     bloom: [3, 0], rank: 3, grow: 62, packet: '#5d7f4a' },
  { id: 'rose',      name: 'Rose',          bloom: [1, 2], rank: 4, grow: 74, packet: '#f3a3b8' },
  { id: 'pumpkin',   name: 'Pumpkin',       bloom: [2],    rank: 4, grow: 70, packet: '#4b5fa8' },
  { id: 'holly',     name: 'Holly',         bloom: [2, 3], rank: 5, grow: 74, packet: '#e9dcc0' },
];

const DECOR = [
  { id: 'paving',    name: 'Paving',        rank: 1, solid: false, note: 'Lay your own path' },
  { id: 'fence',     name: 'Picket fence',  rank: 1, solid: true,  note: 'Pieces join up' },
  { id: 'birdbath',  name: 'Bird bath',     rank: 2, solid: true,  note: 'Brings more birds' },
  { id: 'bench',     name: 'Bench',         rank: 3, solid: true,  note: 'A place to sit' },
  { id: 'lantern',   name: 'Lantern',       rank: 4, solid: true,  note: 'Glows after dark' },
  { id: 'arch',      name: 'Rose arch',     rank: 4, solid: false, note: 'Walk right through' },
  { id: 'hive',      name: 'Beehive',       rank: 5, solid: true,  note: 'Plants beside it grow faster' },
  { id: 'sprinkler', name: 'Sprinkler',     rank: 6, solid: true,  note: 'Waters the 8 plots around it' },
  { id: 'fountain',  name: 'Fountain',      rank: 7, solid: true,  note: 'Adds lots of beauty' },
  { id: 'hare',      name: 'Golden hare',   rank: 8, solid: true,  note: 'For a master gardener' },
];

const ANIMALS = [
  { id: 'rabbit',   name: 'Rabbit',     season: 0, food: 'carrot',     foodName: 'a carrot',       speed: 62, came: 'hopped in', size: 1.15 },
  { id: 'duck',     name: 'Duck',       season: 0, food: 'seeds',      foodName: 'some seeds',     speed: 40, came: 'waddled in with two ducklings', size: 1.1 },
  { id: 'bluebird', name: 'Bluebird',   season: 0, food: 'berries',    foodName: 'some berries',   speed: 110, came: 'fluttered in', size: 1.15, bird: true },
  { id: 'frog',     name: 'Frog',       season: 1, food: 'worm',       foodName: 'a wriggly worm', speed: 60, came: 'leapt in', size: 1.15 },
  { id: 'tortoise', name: 'Tortoise',   season: 1, food: 'strawberry', foodName: 'a strawberry',   speed: 24, came: 'plodded in', size: 1.15 },
  { id: 'cat',      name: 'Cat',        season: 1, food: 'fish',       foodName: 'a little fish',  speed: 66, came: 'strolled in', size: 1.1 },
  { id: 'squirrel', name: 'Squirrel',   season: 2, food: 'acorn',      foodName: 'an acorn',       speed: 88, came: 'scampered in', size: 1.15 },
  { id: 'hedgehog', name: 'Hedgehog',   season: 2, food: 'worm',       foodName: 'a wriggly worm', speed: 34, came: 'snuffled in', size: 1.15 },
  { id: 'fox',      name: 'Fox',        season: 2, food: 'berries',    foodName: 'some berries',   speed: 72, came: 'trotted in', size: 1.15 },
  { id: 'robin',    name: 'Robin',      season: 3, food: 'seeds',      foodName: 'some seeds',     speed: 110, came: 'fluttered in', size: 1.1, bird: true },
  { id: 'deer',     name: 'Deer',       season: 3, food: 'apple',      foodName: 'an apple',       speed: 58, came: 'stepped in softly', size: 1.15 },
  { id: 'hare',     name: 'Snow hare',  season: 3, food: 'carrot',     foodName: 'a carrot',       speed: 80, came: 'bounded in', size: 1.2 },
];
const FRIEND_AT = 3;            // happy visits before an animal becomes a best friend

const RANKS = [
  { at: 0,    name: 'New gardener' },
  { at: 120,  name: 'Green thumb' },
  { at: 350,  name: 'Keen gardener',   perk: 'Bigger can and treat bag' },
  { at: 750,  name: 'Flower friend' },
  { at: 1500, name: 'Head gardener',   perk: 'Your can now showers neighbouring plants too' },
  { at: 2600, name: 'Animal whisperer' },
  { at: 4200, name: 'Garden wizard' },
  { at: 6500, name: 'Master of seasons' },
];

const plantById = Object.fromEntries(PLANTS.map(p => [p.id, p]));
const decorById = Object.fromEntries(DECOR.map(d => [d.id, d]));
const animalById = Object.fromEntries(ANIMALS.map(a => [a.id, a]));
