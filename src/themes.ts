import { Vector3 } from 'three';
import type { ThemeId } from './courses';

export interface Theme {
  fog: [string, number, number];
  /** 地平線から天頂への4色 */
  sky: [string, string, string, string]; band: string; halo: string;
  sunDir: Vector3; /** 太陽の大きさ（角度のcos。1より大きいと描かない） */ disc: number;
  hemi: [string, string, number]; sun: [string, number]; /** 光が来る方向 */ light: Vector3;
  road: string; shoulder: string; skirt: string; rail: [string, string, string]; hills: [string, string];
  /** 地面の色。道の近く、遠く */ ground: [string, string];
}

export const THEMES: Record<ThemeId, Theme> = {
  shotengai: {
    fog: ['#e59a78', 120, 430], sky: ['#ffa86b', '#ed6b66', '#6b4285', '#292157'], band: '#ffbd8f', halo: '#ff8c40',
    sunDir: new Vector3(-0.42, 0.2, 0.88), disc: 0.9865, hemi: ['#ffd9c4', '#6a4a5c', 1.75], sun: ['#ffc58a', 2.7], light: new Vector3(-55, 62, 78),
    road: '#726a78', shoulder: '#97a24e', skirt: '#8d9a4c', rail: ['#f4ece0', '#e4452f', '#fff6e8'], hills: ['#74486a', '#8a5570'], ground: ['#8d9a4c', '#a8763f'],
  },
  tanada: {
    fog: ['#cfe6dc', 110, 420], sky: ['#fff0c9', '#bfe3df', '#6fb3cf', '#3f7fb5'], band: '#ffffff', halo: '#7a6a45',
    sunDir: new Vector3(0.5, 0.34, 0.8), disc: 0.996, hemi: ['#f2fbff', '#6f8a56', 1.9], sun: ['#fff0c4', 2.6], light: new Vector3(58, 74, 60),
    road: '#8d8578', shoulder: '#6fa644', skirt: '#5f8f3f', rail: ['#c9b66a', '#b7a552', '#d8c67c'], hills: ['#5f9a86', '#7fb39a'], ground: ['#8d9a4c', '#a8763f'],
  },
  okujo: {
    fog: ['#2b2f63', 130, 480], sky: ['#7a4f8f', '#3f3a78', '#1f2558', '#0d1236'], band: '#8a6fb0', halo: '#8f9be0',
    sunDir: new Vector3(-0.3, 0.3, 0.9), disc: 2, hemi: ['#b9c4ff', '#4a3f70', 2.1], sun: ['#cfd8ff', 2.1], light: new Vector3(-36, 74, 70),
    road: '#8f7f9c', shoulder: '#4f8a68', skirt: '#6a6688', rail: ['#ece6f5', '#ffcf6b', '#ece6f5'], hills: ['#2c2f66', '#3a3872'], ground: ['#141a33', '#141a33'],
  },
  norihama: {
    fog: ['#f3d9c0', 130, 460], sky: ['#ffe2b8', '#ffc3a6', '#8fc4dc', '#4d93c8'], band: '#fff4e0', halo: '#ff9a55',
    sunDir: new Vector3(0.75, 0.16, 0.55), disc: 0.9905, hemi: ['#fff1de', '#6d8a94', 1.85], sun: ['#ffdfae', 2.6], light: new Vector3(72, 60, 52),
    road: '#a39a92', shoulder: '#dcc596', skirt: '#b7a68a', rail: ['#f7f2e6', '#2f7fa8', '#f7f2e6'], hills: ['#8fb0bf', '#a5becb'], ground: ['#d8c08e', '#7e9a58'],
  },
  onsen: {
    fog: ['#c3cbe6', 80, 360], sky: ['#f1d7dc', '#b9b7dc', '#7f8fc6', '#4f62a3'], band: '#ffffff', halo: '#c98a8a',
    sunDir: new Vector3(-0.5, 0.2, 0.8), disc: 2, hemi: ['#eaf0ff', '#8c90b4', 1.95], sun: ['#ffe0c8', 2.0], light: new Vector3(-58, 70, 56),
    road: '#8d92a8', shoulder: '#eef3fb', skirt: '#e2e9f6', rail: ['#5b3d33', '#a4392d', '#7d4c3a'], hills: ['#a9b4d8', '#c4cce6'], ground: ['#f2f6fd', '#d5deef'],
  },
  kaseki: {
    fog: ['#f0c39a', 130, 460], sky: ['#ffe0ae', '#a9dccb', '#4fb3bd', '#22768f'], band: '#fff1d2', halo: '#8a6a3a',
    sunDir: new Vector3(0.4, 0.5, -0.75), disc: 0.996, hemi: ['#fff3df', '#a65f45', 1.8], sun: ['#fff0cf', 2.8], light: new Vector3(48, 76, -56),
    road: '#b98f76', shoulder: '#d98a58', skirt: '#c06f45', rail: ['#fff3dc', '#e9d9b8', '#fff3dc'], hills: ['#b5654a', '#cc7d57'], ground: ['#cf7a4c', '#a94f3a'],
  },
  momiji: {
    fog: ['#f0cfa6', 110, 420], sky: ['#ffe9c2', '#f5c9a0', '#9fc3d6', '#5b8fbd'], band: '#fff6e6', halo: '#d9893f',
    sunDir: new Vector3(-0.6, 0.32, 0.7), disc: 0.994, hemi: ['#fff0da', '#8a5a45', 1.85], sun: ['#ffdca6', 2.6], light: new Vector3(-62, 70, 58),
    road: '#a59a90', shoulder: '#d8c7a4', skirt: '#a8894f', rail: ['#8e2f28', '#c23a2c', '#a83228'], hills: ['#c0694a', '#d58a52'], ground: ['#b59a55', '#b8693c'],
  },
  kojo: {
    fog: ['#d3ecec', 130, 460], sky: ['#fff1d6', '#c9ecec', '#83cbdc', '#4aa3c9'], band: '#ffffff', halo: '#7a6a45',
    sunDir: new Vector3(0.55, 0.5, 0.65), disc: 0.996, hemi: ['#ffffff', '#b99a86', 1.9], sun: ['#fff1cf', 2.5], light: new Vector3(56, 78, 58),
    road: '#8b8a99', shoulder: '#f4d9a8', skirt: '#e2b77e', rail: ['#fffaf0', '#ff9a4d', '#fffaf0'], hills: ['#a5d6d2', '#bfe3da'], ground: ['#f7e6c8', '#eccfa2'],
  },
  getsumen: {
    fog: ['#39345c', 150, 520], sky: ['#2f2a55', '#1b1840', '#0f0d2b', '#080718'], band: '#6d5fb0', halo: '#4b4a80',
    sunDir: new Vector3(0.6, 0.5, -0.6), disc: 2, hemi: ['#d5d4ff', '#5d5580', 1.9], sun: ['#fff6e0', 2.7], light: new Vector3(56, 72, -54),
    road: '#8d88a8', shoulder: '#d3cde0', skirt: '#b9b2cb', rail: ['#f2effa', '#5fd3e6', '#f2effa'], hills: ['#8c86a8', '#a29cbb'], ground: ['#c9c3d8', '#a7a0bd'],
  },
  hotaru: {
    fog: ['#1d3f4a', 70, 330], sky: ['#3f7d78', '#1f4f66', '#122f55', '#0a1838'], band: '#5fa59a', halo: '#5f9a9a',
    sunDir: new Vector3(-0.4, 0.4, 0.8), disc: 0.9945, hemi: ['#a9d6e6', '#2f5a48', 1.75], sun: ['#d6ecff', 1.9], light: new Vector3(-46, 74, 62),
    road: '#8a7f78', shoulder: '#4f8a55', skirt: '#3a7048', rail: ['#7a5a3f', '#94704c', '#7a5a3f'], hills: ['#1f5054', '#286260'], ground: ['#3f7a4c', '#23554a'],
  },
  kaitei: {
    fog: ['#3fa3bf', 60, 300], sky: ['#3fa3bf', '#54bcd0', '#8fe0e2', '#e2fff4'], band: '#c4fbf2', halo: '#5fb0a0',
    sunDir: new Vector3(0.1, 1, 0.1), disc: 2, hemi: ['#d9fbff', '#4f8f9a', 1.95], sun: ['#e6fff4', 2.3], light: new Vector3(30, 84, 36),
    road: '#a8a08f', shoulder: '#f0dcae', skirt: '#dcc594', rail: ['#fff3e2', '#ff8f8a', '#fff3e2'], hills: ['#2f8fae', '#3a9cb6'], ground: ['#e9d6a6', '#8fc0a8'],
  },
  raiun: {
    fog: ['#b7a8d8', 120, 460], sky: ['#ffd9b0', '#d79ac0', '#7467b4', '#2f2f78'], band: '#ffe6d6', halo: '#e08a5a',
    sunDir: new Vector3(0.45, 0.16, 0.85), disc: 0.991, hemi: ['#f3e6ff', '#8f7fb0', 1.95], sun: ['#ffe2b4', 2.4], light: new Vector3(48, 66, 70),
    road: '#9a90b0', shoulder: '#f2ecfa', skirt: '#e0d6f0', rail: ['#f2c14e', '#e4452f', '#f2c14e'], hills: ['#c9b8e0', '#dccbea'], ground: ['#fbf7ff', '#d3c5e8'],
  },
  mochi: {
    fog: ['#f4cfa8', 120, 450], sky: ['#ffd98f', '#ff9f7a', '#8fa6d8', '#4a6fb8'], band: '#fff0cf', halo: '#ffb050',
    sunDir: new Vector3(0.35, 0.13, 0.93), disc: 0.984, hemi: ['#eef2ff', '#9a9cc0', 2.0], sun: ['#ffe6c4', 2.4], light: new Vector3(40, 64, 78),
    road: '#9a8f88', shoulder: '#e8eefc', skirt: '#d4dcf0', rail: ['#e4452f', '#fff6e8', '#e4452f'], hills: ['#a9a4c4', '#c4b8cc'], ground: ['#e4ebfa', '#ccd6ee'],
  },
  hitsuji: {
    fog: ['#cdeaf2', 140, 480], sky: ['#e6f7f4', '#a8dcf0', '#62b4e6', '#3a86d0'], band: '#ffffff', halo: '#fff0b0',
    sunDir: new Vector3(-0.5, 0.6, 0.6), disc: 0.995, hemi: ['#f2fbff', '#7fa860', 1.95], sun: ['#fff4d0', 2.7], light: new Vector3(-50, 80, 52),
    road: '#b39a7c', shoulder: '#86c456', skirt: '#74b04a', rail: ['#fffaf0', '#f0e8d8', '#fffaf0'], hills: ['#7cc06a', '#94d07c'], ground: ['#84c652', '#a4d868'],
  },
  hanabi: {
    fog: ['#232a5c', 110, 440], sky: ['#5a4a90', '#2f3278', '#171c50', '#090c2c'], band: '#7a5fa8', halo: '#5f6fc0',
    sunDir: new Vector3(-0.3, 0.3, 0.9), disc: 2, hemi: ['#c4c8ff', '#5a4a70', 2.1], sun: ['#ffd9b0', 2.0], light: new Vector3(-40, 74, 56),
    road: '#8a6a5c', shoulder: '#b0483c', skirt: '#4a5a58', rail: ['#d8402f', '#ffcf6b', '#d8402f'], hills: ['#1f2656', '#2a3168'], ground: ['#4a6a58', '#2a4450'],
  },
  sakura: {
    fog: ['#f6dfe4', 130, 460], sky: ['#fff0ee', '#f8d2de', '#9fcdee', '#5fa4dc'], band: '#ffffff', halo: '#ffd9c0',
    sunDir: new Vector3(-0.4, 0.5, 0.75), disc: 0.995, hemi: ['#fff4f6', '#9ab07a', 1.95], sun: ['#fff0d8', 2.5], light: new Vector3(-46, 78, 60),
    road: '#a59a98', shoulder: '#9cc866', skirt: '#8aba5a', rail: ['#c98a5a', '#e0a878', '#c98a5a'], hills: ['#9cc490', '#f0b8cc'], ground: ['#96c862', '#b4d880'],
  },
  obake: {
    fog: ['#3a2f5c', 60, 330], sky: ['#7a5a94', '#4a3a78', '#2a2358', '#120e30'], band: '#9a7ab4', halo: '#c8b0f0',
    sunDir: new Vector3(0.3, 0.36, 0.88), disc: 0.9925, hemi: ['#cbbcf4', '#4a4a60', 1.9], sun: ['#d6d0ff', 1.9], light: new Vector3(40, 72, 66),
    road: '#7d7488', shoulder: '#566a58', skirt: '#46584c', rail: ['#6a5648', '#8a7260', '#6a5648'], hills: ['#2c2550', '#382e62'], ground: ['#4c6452', '#34404e'],
  },
  kazan: {
    fog: ['#8a4a44', 110, 430], sky: ['#ff9a4a', '#d8503c', '#6a2f48', '#2a1a38'], band: '#ffb870', halo: '#ff7a30',
    sunDir: new Vector3(0.2, 0.3, 0.9), disc: 2, hemi: ['#ffd0b0', '#7a4038', 1.95], sun: ['#ffd0a0', 2.4], light: new Vector3(44, 70, 60),
    road: '#6e6468', shoulder: '#8a5c4a', skirt: '#6a4840', rail: ['#d8c8a8', '#b8a488', '#d8c8a8'], hills: ['#5a2f3c', '#703a40'], ground: ['#6a4a44', '#4a343a'],
  },
  himawari: {
    fog: ['#cfe8f4', 170, 560], sky: ['#fff6dc', '#c2e6f6', '#6cbcec', '#2f86d4'], band: '#ffffff', halo: '#fff0b0',
    sunDir: new Vector3(0.35, 0.62, 0.7), disc: 0.995, hemi: ['#f4fbff', '#a0b060', 1.95], sun: ['#fff4d0', 2.7], light: new Vector3(46, 82, 56),
    road: '#b09a80', shoulder: '#a8c858', skirt: '#94b84c', rail: ['#fffaf0', '#e8dcc4', '#fffaf0'], hills: ['#86bc6a', '#a4cc74'], ground: ['#8cbc50', '#b4d068'],
  },
  aurora: {
    fog: ['#2c4a7c', 110, 480], sky: ['#4a7aa8', '#2a4a88', '#16265c', '#0a1034'], band: '#5a8ab8', halo: '#c8e8ff',
    sunDir: new Vector3(-0.3, 0.5, 0.8), disc: 0.9945, hemi: ['#c4e0ff', '#5a6e98', 2], sun: ['#d8e6ff', 2], light: new Vector3(-42, 74, 62),
    road: '#7a8cac', shoulder: '#c8dcf4', skirt: '#a8c4e4', rail: ['#8ac8f0', '#c8ecff', '#8ac8f0'], hills: ['#5a7cb0', '#7a9ccc'], ground: ['#b4cdec', '#90b0d8'],
  },
  neon: {
    fog: ['#3a2466', 120, 440], sky: ['#8a3a8a', '#4a2a80', '#221a58', '#0e0c30'], band: '#a04a9a', halo: '#ff9ad8',
    sunDir: new Vector3(0.25, 0.4, 0.88), disc: 0.9945, hemi: ['#d0c0ff', '#4a4078', 2], sun: ['#e8d8ff', 2], light: new Vector3(42, 74, 60),
    road: '#56507a', shoulder: '#3a3466', skirt: '#2c2854', rail: ['#5a4a9a', '#7a6ac0', '#5a4a9a'], hills: ['#241c50', '#2e2462'], ground: ['#26224c', '#1c1a40'],
  },
  station: {
    fog: ['#1a2350', 220, 700], sky: ['#101a48', '#141a50', '#0e1238', '#070922'], band: '#3a4a9a', halo: '#8ab8ff',
    sunDir: new Vector3(0.6, 0.45, 0.6), disc: 0.996, hemi: ['#dce6ff', '#6a78b8', 2], sun: ['#fff6e4', 2.6], light: new Vector3(56, 74, 50),
    road: '#a4a8c0', shoulder: '#e4e6f2', skirt: '#ff9a5a', rail: ['#f4f4fb', '#ff8f5a', '#f4f4fb'], hills: ['#000000', '#000000'], ground: ['#000000', '#000000'],
  },
  dosei: {
    fog: ['#33204a', 220, 700], sky: ['#3a2450', '#2c1c4c', '#1a1238', '#0c0820'], band: '#8a5a7a', halo: '#ffc88a',
    sunDir: new Vector3(-0.5, 0.5, 0.7), disc: 0.996, hemi: ['#ffecd8', '#8a6a88', 2], sun: ['#ffe6c0', 2.5], light: new Vector3(-50, 74, 56),
    road: '#a88e8a', shoulder: '#ecd8b0', skirt: '#cfa878', rail: ['#e8f6ff', '#8ac8f0', '#e8f6ff'], hills: ['#000000', '#000000'], ground: ['#000000', '#000000'],
  },
  hole: {
    fog: ['#241048', 220, 700], sky: ['#3a1460', '#28104e', '#160a36', '#08041a'], band: '#9a3aa8', halo: '#c86aff',
    sunDir: new Vector3(0.3, 0.5, -0.8), disc: 2, hemi: ['#ecd8ff', '#6a4aa0', 2], sun: ['#f0e0ff', 2.3], light: new Vector3(44, 76, -52),
    road: '#5e4f8a', shoulder: '#3e3270', skirt: '#2e2458', rail: ['#c08aff', '#5ff0e0', '#c08aff'], hills: ['#000000', '#000000'], ground: ['#000000', '#000000'],
  },
  roden: {
    fog: ['#d4e8ee', 170, 560], sky: ['#fff0d4', '#c4e4ee', '#7cc0e4', '#4a94d0'], band: '#ffffff', halo: '#ffe2a8',
    sunDir: new Vector3(-0.5, 0.5, 0.7), disc: 0.995, hemi: ['#f6fbff', '#b8a888', 1.95], sun: ['#fff0cc', 2.7], light: new Vector3(-48, 80, 56),
    road: '#a89a90', shoulder: '#dcccb4', skirt: '#b8a888', rail: ['#3f6b5c', '#fff3dc', '#e4b23a'], hills: ['#7cae9a', '#98c4a4'], ground: ['#8fbc6c', '#7cae7a'],
  },
  metro: {
    fog: ['#c9b592', 90, 380], sky: ['#c9b592', '#c9b592', '#c9b592', '#c9b592'], band: '#c9b592', halo: '#c9b592',
    sunDir: new Vector3(0, 1, 0), disc: 2, hemi: ['#fff4dc', '#b8a080', 2.1], sun: ['#fff0d0', 1.9], light: new Vector3(26, 90, 30),
    road: '#8a8494', shoulder: '#e8d8b0', skirt: '#c9b592', rail: ['#ff8a3d', '#fffaf0', '#3fb8a8'], hills: ['#c9b592', '#c9b592'], ground: ['#f4ead2', '#f4ead2'],
  },
  yako: {
    fog: ['#2a3266', 140, 520], sky: ['#6a5a9a', '#3a4488', '#1e2a62', '#0e1540'], band: '#7a7ac0', halo: '#ffe6b0',
    sunDir: new Vector3(-0.35, 0.36, 0.86), disc: 0.994, hemi: ['#ccd4ff', '#4a4a7a', 2], sun: ['#dfe4ff', 2.1], light: new Vector3(-44, 76, 58),
    road: '#6e6a88', shoulder: '#8a7284', skirt: '#a03c34', rail: ['#c85a48', '#e0785a', '#c85a48'], hills: ['#28356e', '#334280'], ground: ['#3a5a62', '#2f4a5c'],
  },
  furo: {
    fog: ['#e2f2f0', 150, 620], sky: ['#e2f2f0', '#e2f2f0', '#e2f2f0', '#e2f2f0'], band: '#ffffff', halo: '#ffffff',
    sunDir: new Vector3(0, 1, 0), disc: 2, hemi: ['#ffffff', '#a8c8cc', 2.1], sun: ['#fff6e0', 2], light: new Vector3(34, 88, 40),
    road: '#5f97ac', shoulder: '#f4e2c0', skirt: '#d8e8e6', rail: ['#fffaf0', '#ff9a8a', '#fffaf0'], hills: ['#e2f2f0', '#e2f2f0'], ground: ['#ffffff', '#ffffff'],
  },
  washitsu: {
    fog: ['#f0dcaa', 170, 660], sky: ['#f0dcaa', '#f0dcaa', '#f0dcaa', '#f0dcaa'], band: '#fff3d0', halo: '#ffe0a0',
    sunDir: new Vector3(0, 1, 0), disc: 2, hemi: ['#fff2d4', '#b8a070', 1.95], sun: ['#ffe2ac', 2.4], light: new Vector3(66, 72, 30),
    road: '#a8534a', shoulder: '#ecd9a8', skirt: '#b89a5c', rail: ['#5a3a24', '#8a5a34', '#a87444'], hills: ['#f0dcaa', '#f0dcaa'], ground: ['#ffffff', '#ffffff'],
  },
  daidokoro: {
    fog: ['#ffe4c0', 170, 660], sky: ['#ffe4c0', '#ffe4c0', '#ffe4c0', '#ffe4c0'], band: '#fff3dc', halo: '#ffd8a0',
    sunDir: new Vector3(0, 1, 0), disc: 2, hemi: ['#fff4e0', '#c09a78', 1.95], sun: ['#ffe8c8', 2.3], light: new Vector3(-40, 84, 46),
    road: '#5d8a8e', shoulder: '#fff0d4', skirt: '#e8c48c', rail: ['#fffaf0', '#e4452f', '#fffaf0'], hills: ['#ffe4c0', '#ffe4c0'], ground: ['#ffffff', '#ffffff'],
  },
};
