import { Vector3 } from 'three';
import type { ThemeId } from './courses';

export interface Theme {
  fog: [string, number, number];
  /** 地平線から天頂への4色 */
  sky: [string, string, string, string]; band: string; halo: string;
  sunDir: Vector3; /** 太陽の大きさ（角度のcos。1より大きいと描かない） */ disc: number;
  hemi: [string, string, number]; sun: [string, number]; /** 光が来る方向 */ light: Vector3;
  road: string; shoulder: string; skirt: string; rail: [string, string, string]; hills: [string, string];
}

export const THEMES: Record<ThemeId, Theme> = {
  shotengai: {
    fog: ['#e59a78', 120, 430], sky: ['#ffa86b', '#ed6b66', '#6b4285', '#292157'], band: '#ffbd8f', halo: '#ff8c40',
    sunDir: new Vector3(-0.42, 0.2, 0.88), disc: 0.9865, hemi: ['#ffd9c4', '#6a4a5c', 1.75], sun: ['#ffc58a', 2.7], light: new Vector3(-55, 62, 78),
    road: '#726a78', shoulder: '#97a24e', skirt: '#8d9a4c', rail: ['#f4ece0', '#e4452f', '#fff6e8'], hills: ['#74486a', '#8a5570'],
  },
  tanada: {
    fog: ['#cfe6dc', 110, 420], sky: ['#fff0c9', '#bfe3df', '#6fb3cf', '#3f7fb5'], band: '#ffffff', halo: '#7a6a45',
    sunDir: new Vector3(0.5, 0.34, 0.8), disc: 0.996, hemi: ['#f2fbff', '#6f8a56', 1.9], sun: ['#fff0c4', 2.6], light: new Vector3(58, 74, 60),
    road: '#8d8578', shoulder: '#6fa644', skirt: '#5f8f3f', rail: ['#c9b66a', '#b7a552', '#d8c67c'], hills: ['#5f9a86', '#7fb39a'],
  },
  okujo: {
    fog: ['#2b2f63', 130, 480], sky: ['#7a4f8f', '#3f3a78', '#1f2558', '#0d1236'], band: '#8a6fb0', halo: '#8f9be0',
    sunDir: new Vector3(-0.3, 0.3, 0.9), disc: 2, hemi: ['#b9c4ff', '#4a3f70', 2.1], sun: ['#cfd8ff', 2.1], light: new Vector3(-36, 74, 70),
    road: '#8f7f9c', shoulder: '#4f8a68', skirt: '#6a6688', rail: ['#ece6f5', '#ffcf6b', '#ece6f5'], hills: ['#2c2f66', '#3a3872'],
  },
};
