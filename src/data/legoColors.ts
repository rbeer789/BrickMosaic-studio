import type { BuildStepInfo, ColorId, LegoColor } from '../types/mosaic';

export const LEGO_COLORS: LegoColor[] = [
  {
    id: 'red',
    name: 'Red',
    hex: '#D01012',
    bricklinkId: 5,
    bricklinkName: 'Red',
    shortcut: '1',
  },
  {
    id: 'orange',
    name: 'Orange',
    hex: '#FE8A18',
    bricklinkId: 4,
    bricklinkName: 'Orange',
    shortcut: '2',
  },
  {
    id: 'yellow',
    name: 'Bright Yellow',
    hex: '#F2CD37',
    bricklinkId: 3,
    bricklinkName: 'Yellow',
    shortcut: '3',
  },
  {
    id: 'lime',
    name: 'Lime',
    hex: '#A8D418',
    bricklinkId: 34,
    bricklinkName: 'Lime',
    shortcut: '4',
  },
  {
    id: 'green',
    name: 'Dark Green',
    hex: '#237841',
    bricklinkId: 6,
    bricklinkName: 'Green',
    shortcut: '5',
  },
  {
    id: 'azure',
    name: 'Medium Azure',
    hex: '#36AEBF',
    bricklinkId: 156,
    bricklinkName: 'Medium Azure',
    shortcut: '6',
  },
  {
    id: 'blue',
    name: 'Blue',
    hex: '#0055BF',
    bricklinkId: 7,
    bricklinkName: 'Blue',
    shortcut: '7',
  },
  {
    id: 'purple',
    name: 'Dark Purple',
    hex: '#6C2E8D',
    bricklinkId: 89,
    bricklinkName: 'Dark Purple',
    shortcut: '8',
  },
  {
    id: 'violet',
    name: 'Lavender',
    hex: '#A06EC6',
    bricklinkId: 154,
    bricklinkName: 'Lavender',
    shortcut: '9',
  },
  {
    id: 'pink',
    name: 'Bright Pink',
    hex: '#F06BA0',
    bricklinkId: 104,
    bricklinkName: 'Bright Pink',
    shortcut: '0',
  },
];

export const COLOR_MAP: Record<ColorId, LegoColor> = LEGO_COLORS.reduce(
  (acc, color) => {
    acc[color.id] = color;
    return acc;
  },
  {} as Record<ColorId, LegoColor>
);

export const BUILD_STEPS: BuildStepInfo[] = [
  {
    id: 1,
    title: 'Upper Ring Arc',
    shortLabel: 'Step 1',
    description: 'Anchor the top perimeter arc using Red and Orange studs.',
    colors: ['red', 'orange'],
  },
  {
    id: 2,
    title: 'Right Ring Arc',
    shortLabel: 'Step 2',
    description: 'Continue the outer ring clockwise with Bright Yellow and Dark Green.',
    colors: ['yellow', 'green'],
  },
  {
    id: 3,
    title: 'Lower Ring Arc',
    shortLabel: 'Step 3',
    description: 'Build the bottom foundation curve with Medium Azure and Blue.',
    colors: ['azure', 'blue'],
  },
  {
    id: 4,
    title: 'Left Ring Arc',
    shortLabel: 'Step 4',
    description: 'Close the full perimeter circle using Dark Purple and Bright Pink.',
    colors: ['purple', 'pink'],
  },
  {
    id: 5,
    title: 'Left Arrow — Upper Wing',
    shortLabel: 'Step 5',
    description: 'Assemble the upper left-pointing blade from Lavender through Bright Pink to Red.',
    colors: ['violet', 'pink', 'red'],
  },
  {
    id: 6,
    title: 'Left Arrow — Lower Wing',
    shortLabel: 'Step 6',
    description: 'Complete the left chevron lower blade with Lavender, Dark Purple, and Blue.',
    colors: ['violet', 'purple', 'blue'],
  },
  {
    id: 7,
    title: 'Right Arrow — Upper Wing',
    shortLabel: 'Step 7',
    description: 'Construct the opposing right chevron upper blade in Lime and Bright Yellow.',
    colors: ['lime', 'yellow'],
  },
  {
    id: 8,
    title: 'Right Arrow — Lower Wing',
    shortLabel: 'Step 8',
    description: 'Finish the final gradient wing from Blue and Azure through Green and Lime to Yellow.',
    colors: ['blue', 'azure', 'green', 'lime', 'yellow'],
  },
];
