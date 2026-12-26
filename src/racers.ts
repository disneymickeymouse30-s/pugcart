export type EarType = 'fold' | 'bat' | 'prick' | 'rose' | 'drop';
export type Accessory = 'scarf' | 'beret' | 'bowtie' | 'hachimaki' | 'ribbon' | 'topknot' | 'hat' | 'headband';

export interface Look {
  coat: string; mask: string; chest: string; ear: EarType; earColor: string;
  headW: number; headH: number; jowl: number; eye: number;
  /** 目がどれだけ外を向いているか（ブサかわ度） */
  derp: number;
  /** まぶたの重さ 0〜1 */
  lid: number;
  blaze?: boolean; underbite?: boolean; tongue?: boolean; fluff?: string; beard?: string;
  wrinkles: number; bodyW: number; accessory: Accessory;
  /** 首に巻くスカーフの色。なければ首輪になる */
  scarf?: string;
}

export interface Racer {
  id: string; name: string; breed: string; line: string;
  /** 1〜5 */
  speed: number; accel: number; handling: number; weight: number;
  color: string; accent: string; look: Look;
  /** 味付けのりの効果が続く秒数。省略時は NORI_TIME */
  noriTime?: number;
}

export const RACERS: Racer[] = [
  {
    id: 'sakichi', name: 'さきち', breed: 'パグ', line: 'いびきは世界一。走りも世界一をめざす、食いしんぼうの主人公。大好物は味付けのり。',
    speed: 3, accel: 4, handling: 4, weight: 3, color: '#e4452f', accent: '#ffd45c', noriTime: 7.5,
    look: { coat: '#e2b77d', mask: '#33251f', chest: '#edcb98', ear: 'fold', earColor: '#2b201c', headW: 1.12, headH: 1, jowl: 1, eye: 1.15, derp: 0.2, lid: 0.12, tongue: true, wrinkles: 3, bodyW: 1.1, accessory: 'scarf', scarf: '#ffd21f' },
  },
  {
    id: 'bubu', name: 'ブブ', breed: 'フレンチブルドッグ', line: '大きな耳で風を読む。ただしお尻の重さは読めていない。',
    speed: 3, accel: 5, handling: 3, weight: 3, color: '#2f7fbf', accent: '#f6f1e4',
    look: { coat: '#6d6a72', mask: '#4b4850', chest: '#e9e4dc', ear: 'bat', earColor: '#6d6a72', headW: 1.1, headH: 1, jowl: 1.08, eye: 1, derp: 0.1, lid: 0.2, wrinkles: 2, bodyW: 1.12, accessory: 'beret' },
  },
  {
    id: 'tuxe', name: 'タキシ', breed: 'ボストンテリア', line: '生まれつきの正装。紳士的に追い抜き、紳士的にドヤ顔する。',
    speed: 4, accel: 3, handling: 5, weight: 1, color: '#2c2a38', accent: '#e8b23a',
    look: { coat: '#2a2528', mask: '#f3eee6', chest: '#f7f3ec', ear: 'prick', earColor: '#2a2528', headW: 1, headH: 1.03, jowl: 0.86, eye: 1.22, derp: 0.32, lid: 0, blaze: true, wrinkles: 0, bodyW: 0.92, accessory: 'bowtie' },
  },
  {
    id: 'dosukoi', name: 'ドスコイ', breed: 'ブルドッグ', line: '出足は遅いが、ぶつかったら負けない。よだれの量も負けない。',
    speed: 5, accel: 1, handling: 2, weight: 5, color: '#6a4a9c', accent: '#f2c14e',
    look: { coat: '#c98a55', mask: '#f5ece0', chest: '#f7efe4', ear: 'rose', earColor: '#b87845', headW: 1.26, headH: 0.98, jowl: 1.42, eye: 0.84, derp: 0.06, lid: 0.4, blaze: true, underbite: true, wrinkles: 3, bodyW: 1.32, accessory: 'hachimaki' },
  },
  {
    id: 'sakichiko', name: 'さきちこ', breed: '黒パグ', line: 'さきちの恋人。おそろいのスカーフがお気に入り。でも勝負では手かげんしない。',
    speed: 2, accel: 4, handling: 5, weight: 2, color: '#d8588a', accent: '#fff0d6',
    look: { coat: '#3b363d', mask: '#211d22', chest: '#4a444c', ear: 'fold', earColor: '#1d191e', headW: 1.1, headH: 0.98, jowl: 0.98, eye: 1.18, derp: 0.24, lid: 0.1, tongue: true, wrinkles: 3, bodyW: 1.06, accessory: 'ribbon', scarf: '#e4281f' },
  },
  {
    id: 'monaka', name: 'もなか', breed: 'シーズー', line: '前髪で前が見えていないのに、なぜかコースを外れない。',
    speed: 3, accel: 3, handling: 4, weight: 2, color: '#3c9d78', accent: '#ffe08a',
    look: { coat: '#f4eadb', mask: '#fbf5ea', chest: '#ffffff', ear: 'drop', earColor: '#8a5b3c', headW: 1.06, headH: 1, jowl: 0.95, eye: 1.02, derp: 0.16, lid: 0.1, fluff: '#fff8ec', beard: '#fffaf0', tongue: true, wrinkles: 0, bodyW: 1.02, accessory: 'topknot' },
  },
  {
    id: 'higejii', name: 'ヒゲ爺', breed: 'ブリュッセル・グリフォン', line: '商店街の最古参。その眉間のシワには近道が刻まれている。',
    speed: 4, accel: 4, handling: 3, weight: 1, color: '#8a5a32', accent: '#9fd0c4',
    look: { coat: '#a65a2c', mask: '#6f3a1e', chest: '#bd7440', ear: 'prick', earColor: '#7d421f', headW: 0.98, headH: 1, jowl: 0.9, eye: 1.12, derp: 0.12, lid: 0.3, beard: '#8c4a24', underbite: true, wrinkles: 1, bodyW: 0.9, accessory: 'hat' },
  },
  {
    id: 'jabu', name: 'ジャブ', breed: 'ボクサー', line: '顔はこわいが、雷が鳴るとカートの下に隠れる。',
    speed: 5, accel: 2, handling: 3, weight: 4, color: '#e07b28', accent: '#2d3a5a',
    look: { coat: '#b9713a', mask: '#2c211d', chest: '#f3eadf', ear: 'rose', earColor: '#99592c', headW: 1.04, headH: 1.1, jowl: 1.22, eye: 0.92, derp: 0.04, lid: 0.26, underbite: true, blaze: true, wrinkles: 2, bodyW: 1.12, accessory: 'headband' },
  },
];
