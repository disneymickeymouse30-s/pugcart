import type { RaceEvent } from './race';

/** 効果音も曲もすべてその場で合成する。曲はこのゲームのための自作フレーズ */
const note = (n: number) => 440 * 2 ** ((n - 69) / 12);
interface Song { bpm: number; swing: number; wave: OscillatorType; lead: number[][]; roots: number[][] }
// 8分音符×16が4小節ぶん。0は休符
const SONGS: Song[] = [
  { // 商店街：祭ばやし風
    bpm: 152, swing: 0.08, wave: 'square',
    lead: [
      [74, 0, 76, 79, 81, 0, 79, 76, 74, 76, 0, 71, 69, 0, 71, 0],
      [74, 0, 76, 79, 83, 81, 0, 79, 81, 0, 86, 0, 83, 81, 79, 0],
      [86, 0, 83, 81, 0, 79, 81, 0, 76, 79, 0, 76, 74, 0, 71, 0],
      [69, 71, 74, 0, 76, 74, 0, 79, 76, 0, 74, 71, 74, 0, 0, 0],
    ],
    roots: [[43, 40], [43, 45], [48, 43], [45, 38]],
  },
  { // 棚田：笛がのびやかに歌う、はずむ田植え唄風
    bpm: 140, swing: 0.24, wave: 'triangle',
    lead: [
      [77, 0, 0, 79, 81, 0, 84, 0, 81, 79, 77, 0, 74, 0, 0, 0],
      [72, 0, 74, 77, 0, 79, 77, 0, 81, 0, 0, 79, 79, 0, 0, 0],
      [84, 0, 0, 86, 84, 0, 81, 0, 79, 81, 84, 0, 81, 0, 77, 0],
      [74, 77, 79, 0, 81, 0, 79, 74, 77, 0, 0, 0, 77, 0, 0, 0],
    ],
    roots: [[41, 46], [41, 48], [45, 46], [43, 41]],
  },
  { // 屋上：短調の夜遊びファンク風
    bpm: 162, swing: 0.02, wave: 'square',
    lead: [
      [69, 0, 0, 72, 0, 71, 0, 67, 69, 0, 76, 0, 74, 72, 0, 0],
      [77, 0, 76, 0, 72, 0, 69, 0, 71, 0, 0, 74, 0, 76, 0, 0],
      [81, 0, 0, 79, 0, 76, 0, 77, 76, 0, 72, 0, 74, 0, 76, 0],
      [72, 71, 69, 0, 68, 0, 71, 0, 69, 0, 0, 0, 64, 0, 68, 0],
    ],
    roots: [[45, 45], [41, 43], [38, 45], [40, 45]],
  },
  { // のり浜：波に揺られる、明るい舟唄風
    bpm: 148, swing: 0.16, wave: 'triangle',
    lead: [
      [79, 0, 76, 0, 72, 74, 76, 0, 79, 0, 81, 79, 0, 76, 0, 0],
      [77, 0, 76, 74, 0, 72, 74, 0, 69, 0, 72, 0, 74, 0, 0, 0],
      [84, 0, 81, 0, 79, 81, 0, 76, 77, 0, 81, 0, 79, 0, 76, 0],
      [74, 76, 77, 0, 79, 0, 74, 71, 72, 0, 0, 79, 72, 0, 0, 0],
    ],
    roots: [[36, 45], [41, 43], [45, 41], [43, 36]],
  },
  { // 雪見温泉：鈴の似合う、軽やかな三味線風
    bpm: 156, swing: 0.1, wave: 'square',
    lead: [
      [76, 0, 77, 76, 0, 72, 71, 0, 69, 0, 71, 72, 76, 0, 0, 0],
      [81, 0, 0, 77, 76, 0, 77, 0, 76, 72, 71, 0, 69, 0, 0, 0],
      [69, 71, 72, 0, 76, 0, 77, 0, 81, 0, 83, 81, 0, 77, 76, 0],
      [77, 76, 0, 72, 71, 0, 76, 0, 69, 0, 0, 76, 69, 0, 0, 0],
    ],
    roots: [[45, 40], [41, 45], [45, 41], [40, 45]],
  },
  { // 化石の谷：太鼓が押してくる冒険の行進
    bpm: 166, swing: 0, wave: 'square',
    lead: [
      [62, 0, 62, 69, 0, 67, 69, 0, 72, 0, 69, 67, 0, 65, 67, 0],
      [65, 0, 65, 70, 0, 69, 70, 0, 74, 0, 72, 0, 69, 0, 0, 0],
      [74, 0, 77, 0, 76, 74, 0, 72, 74, 0, 69, 0, 72, 70, 69, 0],
      [67, 0, 70, 69, 0, 67, 65, 0, 64, 0, 67, 0, 62, 0, 62, 0],
    ],
    roots: [[38, 45], [46, 41], [38, 46], [43, 38]],
  },
  { // もみじの古都：お囃子がすべる、雅な小走り
    bpm: 150, swing: 0.12, wave: 'triangle',
    lead: [
      [81, 0, 79, 0, 76, 79, 81, 0, 74, 0, 76, 0, 74, 71, 69, 0],
      [71, 0, 74, 76, 0, 79, 0, 76, 74, 0, 0, 71, 74, 0, 0, 0],
      [86, 0, 83, 0, 81, 83, 0, 79, 81, 0, 76, 79, 0, 81, 0, 0],
      [79, 76, 74, 0, 76, 0, 71, 0, 69, 71, 74, 0, 69, 0, 0, 0],
    ],
    roots: [[45, 38], [43, 40], [38, 43], [40, 45]],
  },
  { // おやつ工場：機械がはずむ、ころころした行進
    bpm: 158, swing: 0, wave: 'square',
    lead: [
      [72, 0, 72, 0, 76, 0, 72, 0, 79, 77, 76, 0, 74, 0, 0, 0],
      [74, 0, 74, 0, 77, 0, 74, 0, 81, 79, 77, 0, 76, 0, 0, 0],
      [84, 0, 79, 0, 81, 0, 76, 0, 77, 0, 81, 79, 0, 77, 74, 0],
      [76, 0, 79, 0, 74, 77, 0, 71, 72, 0, 67, 0, 72, 0, 0, 0],
    ],
    roots: [[36, 43], [38, 43], [45, 41], [43, 36]],
  },
  { // 月面：ふわりと浮かんで駆けぬける、最後の一曲
    bpm: 168, swing: 0.04, wave: 'triangle',
    lead: [
      [76, 0, 0, 83, 0, 0, 81, 0, 78, 0, 79, 81, 0, 0, 76, 0],
      [74, 0, 0, 81, 0, 0, 79, 0, 78, 0, 74, 76, 0, 0, 0, 0],
      [88, 0, 0, 86, 83, 0, 81, 0, 83, 0, 79, 0, 78, 79, 81, 0],
      [83, 0, 81, 79, 0, 78, 0, 74, 76, 0, 0, 0, 76, 0, 83, 0],
    ],
    roots: [[40, 48], [38, 43], [48, 45], [47, 40]],
  },
  { // ほたるの森：木琴がささやく、夜の散歩
    bpm: 144, swing: 0.2, wave: 'triangle',
    lead: [
      [74, 0, 78, 0, 81, 0, 78, 76, 0, 74, 0, 71, 73, 0, 0, 0],
      [71, 0, 74, 0, 79, 0, 78, 0, 76, 0, 73, 76, 0, 0, 69, 0],
      [86, 0, 85, 81, 0, 78, 0, 81, 83, 0, 79, 0, 81, 0, 78, 0],
      [79, 78, 76, 0, 73, 0, 76, 0, 74, 0, 0, 81, 74, 0, 0, 0],
    ],
    roots: [[38, 47], [43, 45], [47, 43], [45, 38]],
  },
  { // さんごの海底：泡のようにゆれる、のんびりした踊り
    bpm: 138, swing: 0.22, wave: 'triangle',
    lead: [
      [77, 0, 0, 81, 0, 79, 0, 77, 74, 0, 0, 77, 72, 0, 0, 0],
      [70, 0, 74, 0, 77, 0, 0, 81, 79, 0, 76, 0, 72, 0, 74, 76],
      [81, 0, 84, 0, 0, 82, 81, 0, 79, 0, 82, 0, 81, 79, 77, 0],
      [74, 0, 77, 79, 0, 76, 0, 72, 77, 0, 0, 0, 77, 0, 72, 0],
    ],
    roots: [[41, 38], [46, 48], [45, 46], [48, 41]],
  },
  { // 雷さまの雲海：太鼓が乱れ打つ、最後の大一番
    bpm: 172, swing: 0, wave: 'square',
    lead: [
      [64, 64, 0, 67, 0, 69, 71, 0, 74, 0, 71, 69, 0, 67, 69, 0],
      [67, 67, 0, 71, 0, 74, 76, 0, 78, 76, 0, 74, 71, 0, 0, 0],
      [83, 0, 79, 81, 0, 78, 79, 0, 76, 0, 74, 76, 0, 71, 74, 0],
      [72, 0, 74, 72, 71, 0, 69, 0, 71, 0, 66, 0, 64, 0, 64, 64],
    ],
    roots: [[40, 43], [43, 47], [40, 48], [45, 40]],
  },
  { // もちつき横丁：もちをつく掛け合いのような、お正月のおはやし
    bpm: 150, swing: 0.16, wave: 'triangle',
    lead: [
      [74, 0, 74, 76, 79, 0, 0, 81, 83, 0, 81, 79, 76, 0, 0, 0],
      [79, 0, 0, 76, 74, 0, 71, 0, 74, 76, 0, 71, 69, 0, 0, 0],
      [83, 83, 0, 86, 0, 83, 81, 0, 79, 0, 81, 83, 0, 79, 76, 0],
      [74, 0, 76, 0, 79, 76, 0, 74, 71, 0, 74, 0, 67, 0, 0, 0],
    ],
    roots: [[43, 40], [43, 45], [47, 40], [45, 43]],
  },
  { // ひつじが丘：口笛で羊を呼ぶ、のびのびした三拍子ふう
    bpm: 140, swing: 0.24, wave: 'triangle',
    lead: [
      [72, 0, 0, 76, 0, 0, 79, 0, 0, 81, 79, 0, 76, 0, 0, 0],
      [77, 0, 0, 81, 0, 0, 84, 0, 0, 83, 81, 0, 79, 0, 0, 0],
      [88, 0, 86, 84, 0, 0, 81, 0, 79, 0, 0, 76, 77, 0, 81, 0],
      [79, 0, 0, 74, 0, 77, 0, 76, 0, 74, 0, 0, 72, 0, 0, 0],
    ],
    roots: [[48, 45], [41, 43], [48, 41], [43, 48]],
  },
  { // 花火大橋：夜空へ駆け上がる、祭りの山場
    bpm: 164, swing: 0.06, wave: 'square',
    lead: [
      [69, 0, 72, 74, 0, 76, 0, 79, 81, 0, 0, 79, 76, 0, 74, 0],
      [72, 0, 74, 0, 76, 74, 72, 0, 69, 0, 67, 0, 69, 0, 0, 0],
      [81, 84, 0, 86, 0, 84, 81, 0, 88, 0, 86, 84, 0, 81, 79, 0],
      [77, 0, 76, 74, 0, 72, 74, 0, 76, 0, 71, 0, 69, 0, 69, 0],
    ],
    roots: [[45, 41], [48, 45], [41, 43], [38, 45]],
  },
  { // さくら鉄道：車輪のはずむリズムにのせた、春の遠足
    bpm: 148, swing: 0.12, wave: 'triangle',
    lead: [
      [69, 0, 73, 0, 76, 0, 78, 76, 0, 73, 0, 76, 71, 0, 0, 0],
      [73, 71, 69, 0, 66, 0, 69, 0, 71, 0, 73, 0, 71, 0, 64, 0],
      [81, 0, 78, 0, 76, 78, 0, 81, 83, 0, 81, 0, 78, 76, 73, 0],
      [74, 0, 78, 0, 76, 0, 73, 0, 71, 73, 71, 0, 69, 0, 0, 0],
    ],
    roots: [[45, 42], [38, 40], [45, 42], [38, 40]],
  },
  { // おばけ屋敷の夜：しのび足と、おどけた半音
    bpm: 134, swing: 0.3, wave: 'square',
    lead: [
      [67, 0, 0, 70, 0, 74, 0, 73, 0, 0, 70, 0, 67, 0, 66, 0],
      [67, 0, 63, 0, 62, 0, 0, 0, 65, 66, 67, 0, 0, 0, 0, 0],
      [79, 0, 78, 0, 74, 0, 70, 0, 75, 0, 74, 0, 70, 0, 67, 0],
      [68, 0, 67, 0, 63, 0, 60, 0, 62, 0, 66, 0, 67, 0, 0, 0],
    ],
    roots: [[43, 43], [39, 38], [43, 48], [44, 38]],
  },
  { // まっかっか火山：煮えたぎる低音と、逃げまわる旋律
    bpm: 170, swing: 0, wave: 'square',
    lead: [
      [62, 0, 65, 62, 0, 68, 67, 0, 62, 0, 65, 0, 70, 69, 65, 0],
      [74, 0, 72, 69, 0, 65, 67, 0, 69, 0, 0, 65, 62, 0, 0, 0],
      [77, 77, 0, 74, 0, 77, 81, 0, 79, 77, 0, 74, 76, 0, 73, 0],
      [70, 0, 74, 0, 69, 0, 73, 0, 74, 0, 69, 0, 62, 0, 62, 0],
    ],
    roots: [[38, 38], [46, 45], [38, 43], [46, 45]],
  },
  { // ひまわり台地：風に乗ってのびる、青空の旋律
    bpm: 150, swing: 0.06, wave: 'triangle',
    lead: [
      [67, 0, 0, 71, 0, 0, 74, 0, 79, 0, 0, 78, 76, 0, 74, 0],
      [72, 0, 0, 76, 0, 0, 79, 0, 78, 0, 74, 0, 69, 0, 0, 0],
      [83, 0, 81, 79, 0, 76, 0, 79, 81, 0, 79, 76, 0, 74, 0, 0],
      [72, 0, 74, 76, 0, 79, 0, 78, 79, 0, 0, 0, 67, 0, 74, 0],
    ],
    roots: [[43, 40], [48, 50], [40, 48], [45, 43]],
  },
  { // オーロラ氷河：澄んだ空にこだまする鈴の音
    bpm: 138, swing: 0, wave: 'sine',
    lead: [
      [76, 0, 83, 0, 80, 0, 88, 0, 87, 0, 83, 0, 80, 0, 0, 0],
      [73, 0, 80, 0, 76, 0, 85, 0, 83, 0, 80, 0, 78, 0, 0, 0],
      [81, 0, 85, 0, 88, 0, 85, 81, 80, 0, 83, 0, 76, 0, 0, 0],
      [78, 0, 81, 0, 85, 0, 83, 0, 80, 78, 76, 0, 75, 0, 76, 0],
    ],
    roots: [[40, 44], [49, 47], [45, 40], [42, 47]],
  },
  { // ネオン摩天楼：眠らない街をかける、刻みの電子音
    bpm: 160, swing: 0, wave: 'square',
    lead: [
      [65, 65, 0, 72, 0, 68, 0, 65, 75, 0, 72, 0, 68, 70, 0, 0],
      [61, 61, 0, 68, 0, 65, 0, 61, 73, 0, 72, 0, 68, 0, 63, 0],
      [77, 0, 75, 72, 0, 77, 0, 80, 79, 0, 75, 0, 72, 0, 70, 0],
      [73, 72, 0, 68, 0, 70, 72, 0, 65, 0, 0, 65, 0, 63, 65, 0],
    ],
    roots: [[41, 41], [37, 39], [44, 39], [37, 41]],
  },
  { // わんわん宇宙ステーション：ふわりと浮かぶ、のんびりした鼻歌
    bpm: 142, swing: 0.16, wave: 'triangle',
    lead: [
      [72, 0, 79, 0, 0, 76, 0, 0, 77, 0, 76, 0, 74, 0, 0, 0],
      [71, 0, 77, 0, 0, 74, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0],
      [81, 0, 0, 79, 0, 77, 76, 0, 77, 0, 0, 74, 0, 72, 71, 0],
      [69, 0, 72, 0, 77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0],
    ],
    roots: [[48, 41], [43, 48], [41, 43], [41, 43]],
  },
  { // 土星の輪っか：くるくる回るワルツ気分の追いかけっこ
    bpm: 156, swing: 0, wave: 'square',
    lead: [
      [70, 0, 74, 77, 0, 74, 70, 0, 82, 0, 77, 0, 74, 0, 72, 0],
      [67, 0, 70, 74, 0, 70, 67, 0, 79, 0, 75, 0, 72, 0, 70, 0],
      [75, 0, 79, 82, 0, 79, 75, 0, 81, 0, 77, 0, 72, 0, 69, 0],
      [74, 74, 0, 72, 0, 70, 0, 69, 70, 0, 0, 65, 70, 0, 0, 0],
    ],
    roots: [[46, 46], [43, 48], [39, 41], [41, 46]],
  },
  { // ブラックホール銀河：ひきこむ低音と、抜けだす高音
    bpm: 164, swing: 0, wave: 'square',
    lead: [
      [64, 0, 71, 0, 70, 0, 71, 76, 0, 71, 0, 67, 0, 66, 64, 0],
      [60, 0, 67, 0, 66, 0, 67, 72, 0, 71, 0, 67, 0, 64, 0, 0],
      [76, 0, 79, 78, 0, 76, 0, 83, 0, 81, 79, 0, 78, 0, 74, 0],
      [72, 0, 76, 0, 71, 0, 75, 0, 76, 0, 71, 0, 64, 0, 64, 0],
    ],
    roots: [[40, 40], [36, 43], [45, 38], [36, 47]],
  },
  { // ガタゴト路面電車：はずむ港町の行進曲
    bpm: 138, swing: 0.2, wave: 'square',
    lead: [
      [67, 0, 71, 74, 0, 71, 67, 0, 69, 0, 72, 0, 76, 0, 74, 0],
      [74, 0, 72, 71, 0, 69, 71, 0, 67, 0, 64, 0, 67, 0, 0, 0],
      [76, 0, 74, 76, 0, 79, 76, 0, 74, 0, 71, 0, 67, 0, 71, 0],
      [72, 0, 71, 69, 0, 66, 69, 0, 67, 67, 0, 62, 67, 0, 0, 0],
    ],
    roots: [[43, 45], [38, 43], [48, 43], [38, 43]],
  },
  { // わんこ地下鉄：朝の混雑をすりぬける、低くうねるリズム
    bpm: 152, swing: 0.1, wave: 'triangle',
    lead: [
      [62, 0, 65, 0, 69, 68, 0, 65, 62, 0, 0, 60, 62, 0, 65, 0],
      [67, 0, 70, 0, 74, 72, 0, 70, 67, 0, 0, 65, 67, 0, 69, 0],
      [77, 0, 76, 74, 0, 72, 0, 69, 70, 0, 72, 0, 74, 0, 70, 0],
      [69, 0, 73, 0, 76, 0, 73, 69, 74, 0, 74, 0, 62, 0, 0, 0],
    ],
    roots: [[38, 38], [43, 43], [41, 46], [45, 38]],
  },
  { // 夜行列車の大鉄橋：汽車のリズムで駆ける、夜の短調
    bpm: 168, swing: 0, wave: 'square',
    lead: [
      [66, 66, 0, 66, 69, 0, 73, 0, 71, 0, 69, 71, 0, 73, 69, 0],
      [62, 62, 0, 62, 66, 0, 69, 0, 68, 0, 66, 68, 0, 64, 0, 0],
      [78, 0, 76, 0, 73, 0, 74, 76, 0, 74, 73, 0, 71, 0, 69, 0],
      [71, 0, 69, 0, 68, 0, 65, 0, 66, 0, 73, 0, 66, 0, 66, 0],
    ],
    roots: [[42, 45], [38, 40], [42, 38], [35, 42]],
  },
  { // ざぶざぶお風呂場：湯けむりにひびく、のんびり三拍子ふうの鼻歌
    bpm: 132, swing: 0.24, wave: 'triangle',
    lead: [
      [72, 0, 0, 76, 0, 79, 77, 0, 0, 76, 0, 74, 72, 0, 0, 0],
      [74, 0, 0, 77, 0, 81, 79, 0, 0, 77, 0, 76, 74, 0, 67, 0],
      [84, 0, 0, 83, 0, 81, 79, 0, 0, 76, 0, 77, 79, 0, 0, 72],
      [77, 0, 0, 76, 0, 74, 71, 0, 0, 74, 0, 67, 72, 0, 0, 0],
    ],
    roots: [[36, 41], [38, 43], [45, 40], [41, 43]],
  },
  { // ぬくぬく和室：琴の音階で、すべるように
    bpm: 146, swing: 0.08, wave: 'triangle',
    lead: [
      [69, 70, 0, 74, 0, 76, 74, 0, 70, 69, 0, 65, 64, 0, 0, 0],
      [62, 64, 0, 65, 0, 69, 70, 0, 69, 0, 65, 64, 62, 0, 0, 57],
      [74, 0, 76, 77, 0, 81, 0, 77, 76, 0, 74, 0, 70, 0, 69, 0],
      [70, 0, 69, 65, 0, 64, 0, 65, 69, 0, 64, 0, 62, 0, 0, 0],
    ],
    roots: [[38, 43], [38, 45], [46, 41], [43, 38]],
  },
  { // ぐつぐつ台所：おたまと包丁がはずむ、はらぺこのスイング
    bpm: 162, swing: 0.26, wave: 'square',
    lead: [
      [65, 0, 69, 72, 0, 0, 74, 72, 0, 69, 0, 72, 65, 0, 0, 0],
      [70, 0, 74, 77, 0, 0, 79, 77, 0, 74, 0, 70, 72, 0, 0, 0],
      [77, 77, 0, 75, 0, 74, 72, 0, 70, 70, 0, 69, 0, 67, 65, 0],
      [67, 0, 69, 70, 0, 72, 0, 76, 77, 0, 72, 0, 65, 0, 65, 0],
    ],
    roots: [[41, 38], [46, 48], [41, 46], [43, 48]],
  },
];

export class Sound {
  muted = false;
  private ac?: AudioContext; private out!: GainNode; private noise!: AudioBuffer;
  private eng?: { o: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode };
  private step = 0; private next = 0; private playing = false; private fast = false; private song = 0;

  /** ブラウザの制限により、最初の操作で呼ぶ */
  unlock() {
    if (this.ac) { void this.ac.resume(); return; }
    try {
      const ac = (this.ac = new AudioContext());
      this.out = ac.createGain(); this.out.gain.value = this.muted ? 0 : 0.5;
      const comp = ac.createDynamicsCompressor(); this.out.connect(comp).connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.schedule(), 60);
    } catch { /* 音が使えない環境では無音で続行 */ }
  }
  setMuted(m: boolean) { this.muted = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 0.5, this.ac.currentTime, 0.03); }
  suspend(on: boolean) { if (this.ac) void (on ? this.ac.suspend() : this.ac.resume()); }
  music(on: boolean, fast = false) { this.fast = fast; if (on && !this.playing) { this.step = 0; this.next = 0; } this.playing = on; }

  setSong(i: number) { if (i !== this.song) { this.song = i; this.step = 0; } }

  private tone(f0: number, f1: number, t: number, len: number, vol: number, type: OscillatorType = 'square') {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  private hiss(t: number, len: number, vol: number, freq: number, type: BiquadFilterType = 'bandpass') {
    const ac = this.ac!, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }

  private schedule() {
    const ac = this.ac!; if (!this.playing || ac.state !== 'running') return;
    if (this.next < ac.currentTime) this.next = ac.currentTime + 0.05;
    const dur = 60 / (SONGS[this.song].bpm * (this.fast ? 1.16 : 1)) / 2;
    while (this.next < ac.currentTime + 0.2) {
      const t = this.next, bar = Math.floor(this.step / 16) % 4, i = this.step % 16, root = SONGS[this.song].roots[bar][i >> 3];
      const l = SONGS[this.song].lead[bar][i];
      if (l) { this.tone(note(l), note(l), t, dur * 1.7, SONGS[this.song].wave === 'square' ? 0.075 : 0.15, SONGS[this.song].wave); this.tone(note(l + 12), note(l + 12), t, dur, 0.03, 'triangle'); }
      if (i % 2 === 0) this.tone(note(root), note(root), t, dur * 1.5, 0.2, 'triangle');
      else for (const c of [12, 19, 24]) this.tone(note(root + c), note(root + c), t, dur * 0.6, 0.026, 'sawtooth');
      if (i % 4 === 0) this.tone(150, 45, t, 0.14, 0.38, 'sine');
      if (i % 8 === 4 || (bar === 3 && i > 12)) this.hiss(t, 0.11, 0.16, 1900);
      this.hiss(t, 0.03, i % 2 ? 0.05 : 0.025, 8000, 'highpass');
      this.next += dur * (i % 2 ? 1 - SONGS[this.song].swing : 1 + SONGS[this.song].swing); this.step++;
    }
  }

  engine(speed: number, on: boolean, boost: boolean) {
    if (!this.ac) return;
    const ac = this.ac;
    if (!this.eng) {
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g).connect(this.out); o.start(); o2.start(); this.eng = { o, o2, f, g };
    }
    const t = ac.currentTime, v = 48 + Math.abs(speed) * 3.1 + (boost ? 26 : 0), e = this.eng;
    e.o.frequency.setTargetAtTime(v, t, 0.05); e.o2.frequency.setTargetAtTime(v * 0.502, t, 0.05);
    e.f.frequency.setTargetAtTime(260 + Math.abs(speed) * 22, t, 0.05); e.g.gain.setTargetAtTime(on ? 0.085 : 0, t, 0.08);
  }

  bark(pitch = 1, delay = 0) {
    if (!this.ac) return; const t = this.ac.currentTime + delay;
    this.tone(520 * pitch, 190 * pitch, t, 0.13, 0.22, 'sawtooth'); this.hiss(t, 0.09, 0.2, 1100 * pitch);
  }
  /** 表彰式の短いファンファーレ */
  fanfare() {
    if (!this.ac) return; const t = this.ac.currentTime + 0.1;
    ([[67, 0, 0.16], [71, 0.17, 0.16], [74, 0.34, 0.3], [71, 0.68, 0.14], [76, 0.85, 0.3], [79, 1.19, 0.9]] as number[][]).forEach(([n, d, len]) => {
      this.tone(note(n), note(n), t + d, len, 0.13); this.tone(note(n - 12), note(n - 12), t + d, len, 0.16, 'triangle'); this.tone(note(n - 5), note(n - 5), t + d, len, 0.05);
    });
    for (const d of [1.25, 1.5, 1.62]) this.bark(1 + d * 0.1, d);
  }
  click() { if (this.ac) this.tone(620, 880, this.ac.currentTime, 0.07, 0.12); }

  play(e: RaceEvent) {
    if (!this.ac) return; const t = this.ac.currentTime;
    switch (e.type) {
      case 'count': if (e.n > 0) this.tone(440, 440, t, 0.22, 0.2); else { this.tone(880, 880, t, 0.55, 0.22); this.bark(1, 0.05); this.bark(1.15, 0.25); } break;
      case 'hop': this.tone(260, 480, t, 0.08, 0.08); break;
      case 'driftBoost': case 'pad': case 'bone': this.hiss(t, 0.55, 0.32, 900); this.tone(220, 760, t, 0.35, 0.1, 'sawtooth'); break;
      case 'puddle': this.hiss(t, 0.35, 0.3, 1500); this.tone(500, 160, t, 0.2, 0.06, 'sine'); break;
      case 'ice': [1760, 2093, 2637].forEach((f, i) => this.tone(f, f, t + i * 0.05, 0.12, 0.05, 'triangle')); break;
      case 'wind': this.hiss(t, 1.1, 0.3, 700); this.hiss(t + 0.15, 0.9, 0.16, 1300); break;
      case 'belt': for (let i = 0; i < 4; i++) this.tone(180 + i * 40, 150 + i * 40, t + i * 0.06, 0.05, 0.09); break;
      case 'alarm': this.tone(740, 735, t, 0.3, 0.09, 'triangle'); this.tone(932, 928, t, 0.3, 0.07, 'triangle'); break;
      case 'warp': this.tone(300, 1800, t, 0.3, 0.12, 'sine'); this.tone(1500, 500, t + 0.16, 0.35, 0.08, 'triangle'); this.hiss(t, 0.4, 0.14, 3000); break;
      case 'burn': this.hiss(t, 0.7, 0.34, 1200); this.bark(1.6, 0.05); this.bark(1.8, 0.25); this.bark(1.7, 0.45); break;
      case 'glide': this.hiss(t, 0.7, 0.3, 900); [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f * 1.02, t + i * 0.06, 0.2, 0.1, 'triangle')); this.bark(1.3, 0.15); break;
      case 'updraft': this.hiss(t, 0.6, 0.18, 2200); this.tone(420, 1260, t, 0.55, 0.09, 'sine'); break;
      case 'ring': [988, 1319, 1760].forEach((f, i) => this.tone(f, f, t + i * 0.05, 0.22, 0.09, 'triangle')); this.hiss(t, 0.3, 0.12, 1800); break;
      case 'swoop': this.hiss(t, 0.45, 0.32, 700); this.tone(220, 880, t, 0.3, 0.13, 'triangle'); break;
      case 'draft': this.hiss(t, 0.7, 0.3, 1400); this.tone(330, 880, t, 0.4, 0.09, 'triangle'); break;
      case 'tram': this.tone(150, 90, t, 0.14, 0.2, 'square'); [0.08, 0.26].forEach((d) => this.tone(1480, 1470, t + d, 0.3, 0.09, 'triangle')); break;
      case 'ticket': this.tone(988, 988, t, 0.08, 0.1, 'triangle'); this.tone(1319, 1319, t + 0.07, 0.14, 0.1, 'triangle'); break;
      case 'pass': this.tone(1760, 1760, t, 0.09, 0.12, 'square'); this.hiss(t + 0.05, 0.5, 0.26, 1000); this.tone(260, 820, t + 0.05, 0.35, 0.1, 'sawtooth'); break;
      case 'stopped': this.tone(740, 740, t, 0.2, 0.14, 'triangle'); this.tone(587, 587, t + 0.2, 0.34, 0.14, 'triangle'); break;
      case 'grind': this.hiss(t, 0.4, 0.2, 4200); this.tone(700, 1250, t, 0.3, 0.07, 'sawtooth'); break;
      case 'bubble': [392, 523, 659, 880].forEach((f, i) => this.tone(f, f * 1.3, t + i * 0.07, 0.16, 0.09, 'sine')); break;
      case 'pop': this.tone(1100, 300, t, 0.07, 0.16, 'sine'); this.hiss(t, 0.09, 0.2, 3600); break;
      case 'rip': this.hiss(t, 0.09, 0.4, 2600); this.hiss(t + 0.08, 0.22, 0.34, 1500); this.tone(240, 760, t + 0.05, 0.3, 0.1, 'sawtooth'); break;
      case 'food': { const n = note([72, 76, 79][[1, 2, 4].filter((v) => e.kart.food & v).length - 1] ?? 72); this.tone(n, n, t, 0.12, 0.12, 'triangle'); this.tone(n * 2, n * 2, t + 0.05, 0.12, 0.06, 'triangle'); break; }
      case 'onigiri': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, t + i * 0.06, 0.22, 0.1, 'square')); this.hiss(t + 0.1, 0.5, 0.28, 1000); this.bark(1.3, 0.2); break;
      case 'float': this.tone(260, 780, t, 0.6, 0.1, 'sine'); this.tone(390, 1170, t + 0.12, 0.6, 0.06, 'sine'); break;
      case 'comet': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, f, t + i * 0.045, 0.24, 0.07, 'triangle')); this.hiss(t, 0.5, 0.18, 3200); break;
      case 'swing': this.tone(200, 1200, t, 0.38, 0.12, 'triangle'); this.hiss(t, 0.35, 0.2, 1500); break;
      case 'swallow': this.tone(900, 60, t, 0.55, 0.18, 'sine'); this.tone(120, 900, t + 0.5, 0.25, 0.12, 'triangle'); this.bark(1.6, 0.75); break;
      case 'mochi': { const u = 1 + Math.min(3, e.kart.mochi) * 0.2; this.tone(170 * u, 520 * u, t, 0.22, 0.2, 'sine'); this.tone(520 * u, 300 * u, t + 0.12, 0.14, 0.08, 'triangle'); break; }
      case 'sheep': for (let i = 0; i < 6; i++) this.tone(i % 2 ? 430 : 500, i % 2 ? 480 : 420, t + i * 0.065, 0.075, 0.09, 'sawtooth'); this.hiss(t, 0.16, 0.2, 500, 'lowpass'); break;
      case 'flash': this.tone(500, 1900, t, 0.24, 0.1, 'triangle'); this.hiss(t + 0.2, 0.4, 0.26, 1800); this.tone(120, 50, t + 0.2, 0.25, 0.2, 'sine'); break;
      case 'light': { const n = note(76 + [0, 3, 5, 7, 10][e.kart.lights - 1]); this.tone(n, n, t, 0.18, 0.12, 'triangle'); this.tone(n * 2, n * 2, t + 0.03, 0.12, 0.05, 'triangle'); break; }
      case 'shine': [988, 1319, 1568, 1976].forEach((f, i) => this.tone(f, f, t + i * 0.05, 0.2, 0.09, 'triangle')); this.hiss(t, 0.5, 0.26, 1100); break;
      case 'whirl': this.hiss(t, 0.6, 0.25, 600); this.tone(300, 110, t, 0.5, 0.1, 'sine'); break;
      case 'thunder': this.hiss(t, 0.09, 0.4, 3200); this.hiss(t + 0.04, 0.9, 0.42, 160, 'lowpass'); this.tone(110, 34, t, 0.6, 0.26, 'sine'); break;
      case 'vent': this.hiss(t, 0.6, 0.3, 2400); this.tone(240, 1100, t, 0.45, 0.1, 'triangle'); break;
      case 'jump': this.tone(300, 800, t, 0.25, 0.09, 'triangle'); break;
      case 'trick': this.bark(1.35); break;
      case 'land': case 'wall': case 'bump': this.tone(150, 50, t, 0.14, 0.28, 'sine'); this.hiss(t, 0.08, 0.14, 500); break;
      case 'bag': [660, 830, 990].forEach((f, i) => this.tone(f, f, t + i * 0.05, 0.09, 0.08)); break;
      case 'gotItem': [780, 1170].forEach((f, i) => this.tone(f, f, t + i * 0.08, 0.16, 0.1)); break;
      case 'mud': case 'ball': this.tone(700, 240, t, 0.16, 0.13); break;
      case 'bounce': this.tone(320, 620, t, 0.07, 0.12, 'triangle'); break;
      case 'splat': this.hiss(t, 0.2, 0.25, 420); break;
      case 'hit': this.bark(1.7); this.bark(1.5, 0.14); this.tone(500, 90, t, 0.6, 0.12); break;
      case 'blanket': case 'blocked': this.hiss(t, 0.3, 0.14, 2600); this.tone(400, 640, t, 0.25, 0.08, 'triangle'); break;
      case 'nori': for (const d of [0, 0.09, 0.19]) this.hiss(t + d, 0.05, 0.3, 4200); [784, 988, 1319].forEach((f, i) => this.tone(f, f, t + 0.26 + i * 0.07, 0.13, 0.1)); break;
      case 'howl': this.tone(330, 700, t, 0.4, 0.2, 'sawtooth'); this.tone(700, 420, t + 0.4, 0.9, 0.18, 'sawtooth'); break;
      case 'lap': [660, 880, 1100].forEach((f, i) => this.tone(f, f, t + i * 0.09, 0.16, 0.12)); break;
      case 'finish': [587, 740, 880, 1175, 880, 1175].forEach((f, i) => this.tone(f, f, t + i * 0.13, 0.28, 0.14)); this.bark(1, 0.9); this.bark(1, 1.15); break;
    }
  }
}
