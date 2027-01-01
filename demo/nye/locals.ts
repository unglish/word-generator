// The crowd in each city: local animals in party clothes, and what stands on its
// streets. Every drawing faces right, with its feet near y = 30.
import { dot, group, loop, oval, type Easel, type Pen } from "../yule/illustrations.ts";

const W = "#fff";
const K = "#080808";
const RED = "#d92b20";
const GOLD = "#f2b632";

type Wear = (p: Pen) => string;
const bare: Wear = () => "";

/** A paper cone, with its brim at the origin. */
export const partyHat: Wear = (p) =>
  p("M-9 0L-2-24L9-2Q0 3-9 0Z", 2, RED, K) + p("M-7-8L6-10M-5-15L4-17", 1.8, "none", W) + oval(-2, -26, 3.4, 3.4, K, 1.4, GOLD);
export const corkHat: Wear = (p) =>
  p("M-22 0Q0-8 22 0Q0 7-22 0ZM-11-2Q-9-15 0-14Q10-15 11-2", 2, W, K) +
  loop(4, (i) => p(`M${-18 + i * 12} 2V9`, 1.2, "none", K) + dot(-18 + i * 12, 11, 2.2, GOLD));
export const crown: Wear = (p) => p("M-10 1L-13-13L-5-6L0-16L5-6L13-13L10 1Z", 1.9, GOLD, K) + dot(0, -16, 2.2, RED);
export const tam: Wear = (p) =>
  p("M-15 0Q-20-10 0-12Q19-11 15 0Q0-4-15 0Z", 2, RED, K) + p("M-10-7L-7-1M0-11V-3M10-8L7-1", 1.4, "none", W) + oval(0, -13, 3.6, 3.6, K, 1.4, W);
export const straw: Wear = (p) => p("M-20 0Q0-7 20 0Q0 7-20 0ZM-10-2Q-8-14 0-13Q9-14 10-2", 2, W, K) + p("M-9-3H9", 2.6, "none", RED);

export const pigeon = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M4 18V29M-1 30H10M14 16V28M10 29H20", 2, "none", RED) +
  p("M-22 6Q-8-14 8-8Q10-28 22-28Q34-26 32-10Q30 12 8 20Q-10 22-22 10L-46 16L-42 5Z", 2.4, W, K) +
  p("M33-20L42-16L33-13Z", 1.8, GOLD, K) + dot(25, -19, 2.4, K) +
  p("M10-10Q20-4 31-9M9-5Q20 1 31-5", 1.6, "none", K) + p("M-16 4Q-2-6 12 4Q0 16-16 8M-10 7H4", 1.8, "none", K)) +
  group(21, -26, e.cartoon(hat), 0.9, 6);

export const taxi = (e: Easel) => e.cartoon((p) =>
  p("M-12-30V-37H14V-30", 2, W, K) +
  p("M-66 20V-2Q-66-9-52-11L-38-13L-22-30H24L42-12L60-8Q68-5 68 6V20Z", 2.8, GOLD, K) +
  p("M-31-12L-18-25H-2V-12ZM4-12V-25H21L34-12Z", 2, K, K) +
  loop(14, (i) => p(`M${-60 + i * 9} ${i % 2 ? -5 : -1}h7`, 3.4, "none", K)) +
  p("M56 2H66M-65 4H-58", 3, "none", W) +
  oval(-38, 21, 10, 10, W, 3, K) + oval(40, 21, 10, 10, W, 3, K) + dot(-38, 21, 3, W) + dot(40, 21, 3, W));

export const barricade = (e: Easel) => e.cartoon((p) =>
  p("M-46 30L-38-8L-30 30M30 30L38-8L46 30", 3, "none", W) +
  p("M-58-14H58V2H-58Z", 2.4, W, K) + loop(9, (i) => p(`M${-54 + i * 13} 1L${-46 + i * 13}-13`, 4.6, "none", RED)));

export const camel = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M-34 30L-31-2Q-26-20-14-6Q-8-34 6-10Q18-36 26-6Q36-6 36-28Q34-44 46-44Q62-42 62-32L48-28Q50-2 30 12L32 30H26L20 14H-20L-24 30Z", 2.6, W, K) +
  p("M-34-2L-44 12", 2.2, "none", K) + dot(50, -37, 2.2, K) + p("M55-31L61-32M40-42L38-50", 1.6, "none", K) +
  p("M-16-2Q4-10 24-2L22 8H-14Z", 2, RED, K) + p("M-10 3H18", 1.8, "none", GOLD)) + group(47, -43, e.cartoon(hat), 0.95, 4);

export const palm = (e: Easel) => e.cartoon((p) =>
  p("M-5 30Q-14-20 2-66L9-64Q-1-16 7 30Z", 2.4, W, K) + p("M-6 14L5 11M-8-2L1-5M-7-20L1-23M-4-38L4-41", 1.6, "none", K) +
  loop(6, (i) => {
    const [x, y, dip] = [[-44, -58, -92], [-34, -36, -76], [-18, -92, -96], [52, -62, -94], [44, -38, -78], [26, -94, -98]][i];
    return p(`M5-65Q${x * 0.5} ${dip} ${x} ${y}Q${x * 0.4} ${dip + 18} 5-65Z`, 2, W, K);
  }) + dot(1, -60, 4, GOLD) + dot(9, -58, 4, GOLD));

export const kangaroo = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M-4 4Q-26 34-50 26Q-28 24-14-4Z", 2.4, W, K) +
  p("M-12 30Q-20 6-6-10Q4-20 8-34Q8-44 14-48L12-64L21-52L28-65L28-48Q44-44 45-37Q38-31 28-32Q22-16 22-4Q24 14 12 24L24 26V31H-8Z", 2.6, W, K) +
  p("M18-16L32-10L30-4M4 6Q14 0 20 6Q18 18 8 17Q2 14 4 6", 2.2, "none", K) + dot(30, -42, 2.2, K) + dot(44, -38, 2, K) +
  // A joey in the pouch.
  oval(13, 3, 5.4, 5, K, 1.8, W) + dot(15, 2, 1.3, K) + p("M9-1L7-8M14-2L15-9", 1.8, "none", K)) + group(22, -50, e.cartoon(hat), 0.95);

export const gull = (e: Easel) => e.cartoon((p) =>
  p("M4 14V29M0 30H9M12 13V28M8 29H17", 1.8, "none", RED) +
  p("M-38 2Q-12-10 8-6Q8-24 20-24Q32-22 28-8Q24 12 2 15Q-16 14-38 2Z", 2.3, W, K) + p("M29-17L39-13L29-11Z", 1.6, RED, K) +
  dot(22, -16, 2, K) + p("M-34 1Q-12 0 8 4Q-8 12-22 7", 1.8, K, K));

export const sailboat = (e: Easel) => e.cartoon((p) =>
  p("M0-52V8M3-48Q26-22 24 4H3ZM-3-38L-20 4H-3Z", 2, W, W) + p("M-26 9H30L22 20H-18Z", 2, RED, W));

export const operaHouse = (e: Easel) => e.cartoon((p) =>
  p("M-84 26L-76 8H78L86 26Z", 2.4, K, W) +
  p("M-68 8Q-64-24-34-38Q-38-10-24 8ZM-40 8Q-32-46 6-60Q-4-18 12 8ZM-2 8Q8-36 42-46Q32-14 46 8ZM38 8Q46-14 68-22Q62-4 72 8Z", 2.6, W, K) +
  p("M-48-6Q-38-22-34-38M-18-10Q-8-36 6-60M18-8Q28-30 42-46", 1.4, "none", K));

export const corgi = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M-32 28V8Q-42 2-40-8Q-34-14-26-10H10Q8-24 14-30L12-46L25-36L38-46L38-28L50-19Q50-10 38-10Q32-6 32 4V28H22V14H-20V28Z", 2.6, W, K) +
  p("M-26-10H8Q8 2-4 4Q-22 4-26-10ZM14-30L12-46L25-36Q17-30 18-18Q12-22 14-30Z", 1.8, GOLD, K) +
  dot(31, -25, 2.3, K) + dot(48, -19, 2.8, K) + p("M36-12Q42-8 45-13", 1.6, "none", K) + p("M16-4Q24 2 33-4", 3, "none", RED)) +
  group(26, -40, e.cartoon(hat), 0.85, 5);

export const phoneBox = (e: Easel) => e.cartoon((p) =>
  p("M-22 30V-64Q0-80 22-64V30Z", 2.6, RED, K) + p("M-17-56H17V-49H-17Z", 1.6, W, K) +
  p("M-15-43H15V22H-15Z", 2, K, W) + p("M-5-43V22M5-43V22M-15-30H15M-15-17H15M-15-4H15M-15 9H15", 1.5, "none", W));

export const bus = (e: Easel) => e.cartoon((p) =>
  p("M-58 24V-50Q-58-58-50-58H50Q58-58 58-50V24Z", 2.8, RED, K) +
  p("M-50-49H50V-31H-50ZM-50-14H26V3H-50Z", 2, K, W) + p("M36 23V-14H50V23Z", 1.8, K, W) +
  p("M-25-49V-31M0-49V-31M25-49V-31M-25-14V3M0-14V3", 2.4, "none", W) + p("M-54-22H54", 2.6, "none", W) +
  oval(-32, 25, 10, 10, W, 3, K) + oval(26, 25, 10, 10, W, 3, K));

export const toucan = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M-8 16L-34 40L-22 14Z", 2.2, K, W) +
  p("M-22 12Q-26-22 4-32Q26-34 24-12Q20 18-2 24Q-18 26-22 12Z", 2.4, K, W) +
  p("M8-20Q22-16 23-6Q14 4 4-4Q0-16 8-20Z", 1.6, W, K) +
  p("M20-30Q58-36 62-6Q40-14 22-12Z", 2.2, GOLD, K) + p("M52-24Q60-18 62-6L51-9Z", 1.4, K, K) + p("M22-20Q40-24 56-18", 1.6, "none", K) +
  oval(12, -21, 4, 4, K, 1.4, W) + dot(13, -21, 2, K) + p("M-6 24V30M4 22V30", 2.4, "none", GOLD)) + group(8, -31, e.cartoon(hat), 0.9, -4);

export const capybara = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M-46 6Q-50-22-22-24H8Q12-38 30-38Q52-38 54-24V-10Q50-2 32-2Q30 12 24 16V30H12V18H-22V30H-34V16Q-44 14-46 6Z", 2.6, W, K) +
  p("M20-26H50V-20Q48-14 42-16L38-22L32-15Q24-14 22-20Z", 1.8, K, K) + dot(51, -9, 2, K) + p("M14-36Q10-44 18-42", 2, W, K) +
  p("M-34-10L-28-8M-22-14L-16-12M-30 2L-24 4M-12 2L-6 4M-8-12L-2-10", 1.5, "none", K)) + group(28, -36, e.cartoon(hat), 1);

export const coconut = (e: Easel) => e.cartoon((p) =>
  oval(0, 16, 14, 13, K, 2.4, W) + p("M-11 9Q0 2 11 9M3 8L9-12L18-15", 2.2, "none", K) + p("M4-8Q-16-24-20-6ZM4-8Q14-26 24-8Z", 1.8, RED, K));

export const highlandCow = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M20-30Q0-36-4-54Q8-42 24-38M48-30Q68-36 72-54Q60-42 44-38", 2.4, W, K) +
  p("M-46-12Q-44-28-22-28H16Q20-40 34-40Q52-40 52-20Q52-2 38 0Q32 4 30 10V30H18V16H-24V30H-38V12Q-50 6-46-12Z", 2.6, W, K) +
  loop(11, (i) => p(`M${-42 + i * 6.4} 6l${-3 + (i % 3) * 2} 11`, 2, "none", K)) +
  loop(8, (i) => p(`M${-36 + i * 7}-20l-3 9`, 1.6, "none", K)) +
  loop(6, (i) => p(`M34-40Q${22 + i * 5}-32 ${21 + i * 5.2}-17`, 2.2, "none", K)) +
  p("M28-8Q38-14 47-8Q46 0 37 0Q29 0 28-8Z", 1.8, "#f0b8a8", K) + dot(34, -6, 1.6, K) + dot(41, -6, 1.6, K)) + group(35, -39, e.cartoon(hat), 1);

export const scottie = (e: Easel, hat = bare) => e.cartoon((p) =>
  p("M-30 29V8L-36-4L-40-24L-28-10H8L10-28L14-42L21-32L29-41L31-28L48-18V-6L34-4L30 6V29H18V16H-18V29Z", 2.4, K, W) +
  p("M36-6L34 6M42-5L41 5M-26 12V18M-14 14V20M-2 14V20M10 14V20", 1.6, "none", W) + dot(29, -23, 2.4, W) + dot(47, -16, 2.4, W) +
  p("M10-8Q20-2 32-8", 3.4, "none", RED)) + group(20, -34, e.cartoon(hat), 0.9, 4);

export const piper = (e: Easel) => e.cartoon((p) =>
  p("M-6 14V28M6 14V28M-10 30H-3M6 30H13", 3, "none", W) +
  p("M-12-14H12L17 14H-17Z", 2.2, RED, W) + p("M-14 0H15M-15 7H16M-6-12L-9 13M4-12L6 13", 1.4, "none", W) +
  p("M-11-14Q-12-34 0-34Q12-34 11-14Z", 2.2, K, W) + oval(0, -44, 9, 10, K, 2, W) + dot(4, -45, 1.7, K) +
  p("M6-22Q20-32 30-20Q34-6 20-6Q8-8 6-22Z", 2.2, W, K) + p("M12-26L6-62M18-27L18-66M24-25L30-60", 2.6, "none", W) +
  p("M8-40L16-28M24-7L30 10", 2.2, "none", W) + p("M36-52Q42-58 44-50M34-38Q42-44 44-36", 1.6, "none", W)) + group(0, -52, e.cartoon(tam), 0.72);

export const torch = (e: Easel) => e.cartoon((p) =>
  p("M-3 30L-5-24H5L3 30Z", 2, K, W) + `<g class="flame">${p("M0-24Q-14-38 0-60Q3-48 11-52Q18-36 0-24Z", 2, GOLD, W)}</g>`);

