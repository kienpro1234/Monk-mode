import { TarotSpreadId, TarotTopicFocus, UtilityTarotDrawnCard } from '../types/models';
import { TarotCardData, TarotElement, TarotSuit, TarotYesNo } from './tarotTypes';
import { MAJOR_ARCANA_22 } from './tarotMajorArcana';
import { MINOR_WANDS_CUPS_28 } from './tarotMinorWandsCups';
import { MINOR_SWORDS_PENTACLES_28 } from './tarotMinorSwordsPentacles';

export type { TarotCardData, TarotElement, TarotSuit, TarotYesNo };

/** Complete authentic 78-card Rider-Waite Tarot deck (22 Major + 56 Minor Arcana) */
export const TAROT_DECK_78: TarotCardData[] = [
  ...MAJOR_ARCANA_22,
  ...MINOR_WANDS_CUPS_28,
  ...MINOR_SWORDS_PENTACLES_28,
];

export const TAROT_CARD_MAP: Record<string, TarotCardData> = Object.fromEntries(
  TAROT_DECK_78.map((c) => [c.id, c])
);

export const SUIT_META: Record<
  TarotSuit,
  { label: string; shortLabel: string; icon: string; elementVi: string; accent: string }
> = {
  MAJOR: {
    label: 'Ẩn Chính (Major Arcana)',
    shortLabel: 'Ẩn Chính',
    icon: '✦',
    elementVi: 'Nghiệp lực & Bước ngoặt lớn',
    accent: '#f0c878',
  },
  WANDS: {
    label: 'Bộ Gậy (Wands)',
    shortLabel: 'Gậy',
    icon: '🔥',
    elementVi: 'Lửa • Đam mê & Hành động',
    accent: '#ff8a65',
  },
  CUPS: {
    label: 'Bộ Cốc (Cups)',
    shortLabel: 'Cốc',
    icon: '💧',
    elementVi: 'Nước • Cảm xúc & Tình yêu',
    accent: '#4dd0e1',
  },
  SWORDS: {
    label: 'Bộ Kiếm (Swords)',
    shortLabel: 'Kiếm',
    icon: '⚔️',
    elementVi: 'Khí • Tư duy & Quyết định',
    accent: '#b0bec5',
  },
  PENTACLES: {
    label: 'Bộ Tiền / Xu (Pentacles)',
    shortLabel: 'Tiền',
    icon: '🪙',
    elementVi: 'Đất • Tài chính & Thực tế',
    accent: '#69f0ae',
  },
};

export const ELEMENT_META: Record<
  TarotElement,
  { label: string; icon: string; color: string; summary: string }
> = {
  FIRE: {
    label: 'Lửa',
    icon: '🔥',
    color: '#ff8a65',
    summary: 'năng lượng hành động mạnh, sáng tạo, đam mê và ý chí bứt phá',
  },
  WATER: {
    label: 'Nước',
    icon: '💧',
    color: '#4dd0e1',
    summary: 'chiều sâu cảm xúc, trực giác nhạy bén, kết nối và chữa lành',
  },
  AIR: {
    label: 'Khí',
    icon: '🌬️',
    color: '#90caf9',
    summary: 'tư duy logic, sự minh bạch, giao tiếp và những quyết định sáng suốt',
  },
  EARTH: {
    label: 'Đất',
    icon: '🌿',
    color: '#69f0ae',
    summary: 'tính thực tế, kỷ luật, nền tảng vật chất, sức khỏe và thành quả bền vững',
  },
};

export const TOPIC_META: Record<
  TarotTopicFocus,
  { label: string; icon: string; sampleQuestions: string[] }
> = {
  GENERAL: {
    label: 'Tổng quan & Định hướng',
    icon: '✨',
    sampleQuestions: [
      'Năng lượng nổi bật nhất của tôi hôm nay là gì?',
      'Điều quan trọng nhất tôi cần tập trung trong tuần này là gì?',
      'Vũ trụ đang muốn nhắc nhở tôi bài học nào ở giai đoạn hiện tại?',
    ],
  },
  CAREER: {
    label: 'Công việc & Học tập',
    icon: '💼',
    sampleQuestions: [
      'Con đường học tập / sự nghiệp hiện tại của tôi đang tiến triển ra sao?',
      'Tôi nên làm gì để tạo bước đột phá lớn trong công việc tháng này?',
      'Trở ngại lớn nhất trong mục tiêu của tôi là gì và cách vượt qua?',
    ],
  },
  LOVE: {
    label: 'Tình cảm & Kết nối',
    icon: '❤️',
    sampleQuestions: [
      'Năng lượng tình cảm giữa tôi và người ấy hiện tại như thế nào?',
      'Tôi cần điều chỉnh điều gì để thu hút một mối quan hệ lành mạnh hơn?',
      'Hướng phát triển tiếp theo của kết nối này sẽ ra sao?',
    ],
  },
  FINANCE: {
    label: 'Tài chính & Quyết định',
    icon: '💰',
    sampleQuestions: [
      'Tình hình tài chính và cơ hội gia tăng thu nhập sắp tới của tôi thế nào?',
      'Tôi có nên thực hiện kế hoạch / quyết định đầu tư này không?',
      'Đâu là điểm rò rỉ hoặc cơ hội vàng về tiền bạc tôi đang bỏ qua?',
    ],
  },
};

export interface TarotSpreadPosition {
  index: number;
  label: string;
  hint: string;
}

export interface TarotSpreadDefinition {
  id: TarotSpreadId;
  title: string;
  subtitle: string;
  icon: string;
  cardCount: number;
  defaultTopic?: TarotTopicFocus;
  positions: TarotSpreadPosition[];
}

export const TAROT_SPREADS: TarotSpreadDefinition[] = [
  {
    id: 'DAILY',
    title: 'Thông Điệp Hôm Nay',
    subtitle: '1 lá • Năng lượng chủ đạo & lời khuyên trong ngày',
    icon: '🌙',
    cardCount: 1,
    positions: [
      {
        index: 0,
        label: 'Thông điệp hôm nay',
        hint: 'Năng lượng cốt lõi, cơ hội và điều cần lưu tâm trong ngày của bạn.',
      },
    ],
  },
  {
    id: 'YES_NO',
    title: 'Bói Có hay Không?',
    subtitle: '1 lá • Phán đoán nhanh Có / Không / Chờ thời',
    icon: '⚖️',
    cardCount: 1,
    positions: [
      {
        index: 0,
        label: 'Phán quyết Oracle',
        hint: 'Xu hướng năng lượng Có / Không và lý do sâu xa phía sau câu hỏi.',
      },
    ],
  },
  {
    id: 'THREE_TIME',
    title: 'Quá Khứ — Hiện Tại — Tương Lai',
    subtitle: '3 lá • Trải bài kinh điển nhìn xuyên dòng thời gian',
    icon: '⏳',
    cardCount: 3,
    positions: [
      { index: 0, label: 'Quá khứ', hint: 'Nguyên nhân, nền tảng hoặc sự kiện đã dẫn tới hiện tại.' },
      { index: 1, label: 'Hiện tại', hint: 'Trạng thái năng lượng và trọng tâm đang diễn ra ngay lúc này.' },
      { index: 2, label: 'Tương lai gần', hint: 'Xu hướng kết quả nếu bạn tiếp tục giữ nhịp hiện tại.' },
    ],
  },
  {
    id: 'DECISION',
    title: 'Vấn Đề — Trở Ngại — Lời Khuyên',
    subtitle: '3 lá • Gỡ rối khi đang phân vân quyết định quan trọng',
    icon: '🧭',
    cardCount: 3,
    defaultTopic: 'CAREER',
    positions: [
      { index: 0, label: 'Bản chất vấn đề', hint: 'Sự thật cốt lõi đằng sau tình huống bạn đang đối mặt.' },
      { index: 1, label: 'Trở ngại ẩn', hint: 'Điểm nghẽn, nỗi sợ hoặc yếu tố cản trở bạn tiến nhanh hơn.' },
      { index: 2, label: 'Lời khuyên hành động', hint: 'Bước đi khôn ngoan nhất để xoay chuyển cục diện.' },
    ],
  },
  {
    id: 'LOVE',
    title: 'Tình Yêu & Kết Nối',
    subtitle: '3 lá • Năng lượng 2 phía & hướng đi mối quan hệ',
    icon: '❤️',
    cardCount: 3,
    defaultTopic: 'LOVE',
    positions: [
      { index: 0, label: 'Năng lượng của bạn', hint: 'Cảm xúc, kỳ vọng và tâm thế bạn đang mang vào mối quan hệ.' },
      { index: 1, label: 'Năng lượng đối phương', hint: 'Góc nhìn, trạng thái tâm lý hoặc điều đối phương đang hướng tới.' },
      { index: 2, label: 'Hướng đi kết nối', hint: 'Triển vọng phát triển và chìa khóa giữ sự hòa hợp giữa hai người.' },
    ],
  },
  {
    id: 'CROSS_FIVE',
    title: 'Chữ Thập Định Mệnh',
    subtitle: '5 lá • Trải bài chuyên sâu soi toàn cảnh 5 chiều',
    icon: '✨',
    cardCount: 5,
    positions: [
      { index: 0, label: '1. Tâm điểm hiện tại', hint: 'Trạng thái trung tâm của câu chuyện ngay lúc này.' },
      { index: 1, label: '2. Thử thách cắt ngang', hint: 'Lực cản hoặc bài kiểm tra trực diện bạn cần vượt qua.' },
      { index: 2, label: '3. Gốc rễ tiềm thức', hint: 'Động lực sâu xa hoặc nguyên nhân âm thầm bên dưới.' },
      { index: 3, label: '4. Lời khuyên vũ trụ', hint: 'Thái độ và hành động mang lại bước ngoặt tốt nhất.' },
      { index: 4, label: '5. Kết quả tiềm năng', hint: 'Viễn cảnh mở ra khi bạn đi đúng hướng lời khuyên.' },
    ],
  },
];

export function getSpreadById(id: TarotSpreadId): TarotSpreadDefinition {
  return TAROT_SPREADS.find((s) => s.id === id) || TAROT_SPREADS[0];
}

function getSecureRandomUnit(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  }
  return Math.random();
}

/** Cryptographic Fisher-Yates shuffle over the 78-card (or 22-Major) Tarot deck */
export function shuffleTarotDeck(options?: {
  majorOnly?: boolean;
  allowReversed?: boolean;
  reversedProbability?: number;
}): Array<{ card: TarotCardData; reversed: boolean }> {
  const { majorOnly = false, allowReversed = true, reversedProbability = 0.28 } = options || {};
  const pool = (majorOnly ? MAJOR_ARCANA_22 : TAROT_DECK_78).slice();

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(getSecureRandomUnit() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  return pool.map((card) => ({
    card,
    reversed: allowReversed ? getSecureRandomUnit() < reversedProbability : false,
  }));
}

export interface YesNoOracleResult {
  verdict: TarotYesNo;
  label: string;
  confidencePct: number;
  color: string;
  explanation: string;
}

export function evaluateYesNoOracle(card: TarotCardData, reversed: boolean): YesNoOracleResult {
  const verdict = reversed ? card.yesNoRev : card.yesNoUp;
  if (verdict === 'YES') {
    return {
      verdict: 'YES',
      label: 'CÓ — Năng lượng rất thuận lợi',
      confidencePct: card.arcana === 'MAJOR' && !reversed ? 90 : reversed ? 72 : 82,
      color: '#4bf070',
      explanation: `Lá ${card.nameEn} (${reversed ? 'Ngược' : 'Xuôi'}) mang luồng năng lượng ủng hộ rõ rệt. ${card.advice}`,
    };
  }
  if (verdict === 'NO') {
    return {
      verdict: 'NO',
      label: 'KHÔNG — Chưa nên hoặc cần đổi hướng',
      confidencePct: card.arcana === 'MAJOR' ? 84 : 76,
      color: '#ff8a80',
      explanation: `Lá ${card.nameEn} (${reversed ? 'Ngược' : 'Xuôi'}) cảnh báo rào cản hoặc thời điểm chưa thuận. ${card.advice}`,
    };
  }
  return {
    verdict: 'MAYBE',
    label: 'CHỜ THỜI / CÂN NHẮC THÊM',
    confidencePct: 58,
    color: '#f0c878',
    explanation: `Lá ${card.nameEn} (${reversed ? 'Ngược' : 'Xuôi'}) cho thấy kết quả còn phụ thuộc vào sự chuẩn bị và lựa chọn sắp tới của bạn. ${card.advice}`,
  };
}

export interface TarotReadingSynthesis {
  headline: string;
  narrative: string;
  dominantElement: TarotElement;
  majorCount: number;
  reversedCount: number;
  keyAdvice: string;
  yesNoSummary?: YesNoOracleResult;
}

/** Synthesizes an authentic holistic reading across all drawn cards */
export function synthesizeTarotReading(
  drawn: UtilityTarotDrawnCard[],
  spreadId: TarotSpreadId,
  topic: TarotTopicFocus
): TarotReadingSynthesis {
  const resolved = drawn
    .map((d) => ({ ...d, card: TAROT_CARD_MAP[d.cardId] }))
    .filter((d): d is UtilityTarotDrawnCard & { card: TarotCardData } => Boolean(d.card));

  if (resolved.length === 0) {
    return {
      headline: 'Chưa có lá bài nào được rút',
      narrative: '',
      dominantElement: 'FIRE',
      majorCount: 0,
      reversedCount: 0,
      keyAdvice: '',
    };
  }

  const elementCounts: Record<TarotElement, number> = { FIRE: 0, WATER: 0, AIR: 0, EARTH: 0 };
  let majorCount = 0;
  let reversedCount = 0;

  for (const item of resolved) {
    elementCounts[item.card.element]++;
    if (item.card.arcana === 'MAJOR') majorCount++;
    if (item.reversed) reversedCount++;
  }

  const dominantElement = (Object.entries(elementCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    'FIRE') as TarotElement;
  const domMeta = ELEMENT_META[dominantElement];
  const lastCard = resolved[resolved.length - 1];
  const firstCard = resolved[0];

  const yesNoSummary =
    spreadId === 'YES_NO' ? evaluateYesNoOracle(firstCard.card, firstCard.reversed) : undefined;

  if (resolved.length === 1) {
    const c = firstCard.card;
    const topicSlice =
      topic === 'LOVE'
        ? c.love
        : topic === 'CAREER'
        ? c.career
        : topic === 'FINANCE'
        ? c.finance
        : firstCard.reversed
        ? c.reversed
        : c.upright;

    return {
      headline: `${c.nameEn} (${firstCard.reversed ? 'Lá Ngược' : 'Lá Xuôi'}) • Nguyên tố ${domMeta.label} ${domMeta.icon}`,
      narrative: `${topicSlice} Nhìn tổng thể, nguyên tố ${domMeta.label} nhấn mạnh ${domMeta.summary}.`,
      dominantElement,
      majorCount,
      reversedCount,
      keyAdvice: c.advice,
      yesNoSummary,
    };
  }

  const arcanaNote =
    majorCount >= Math.ceil(resolved.length * 0.6)
      ? `Có tới ${majorCount}/${resolved.length} lá Ẩn Chính xuất hiện — đây là dấu hiệu cho thấy vấn đề bạn đang hỏi mang tầm quan trọng lớn và tạo bước ngoặt đáng nhớ trong giai đoạn này.`
      : majorCount > 0
      ? `Sự kết hợp giữa ${majorCount} lá Ẩn Chính và ${resolved.length - majorCount} lá Ẩn Phụ cho thấy bức tranh vừa có bài học lớn vừa nằm gọn trong tầm chủ động xử lý hằng ngày của bạn.`
      : `Toàn bộ đều là lá Ẩn Phụ — kết quả hoàn toàn nằm trong bàn tay hành động và thói quen thực tế mỗi ngày của bạn, hoàn toàn có thể xoay chuyển linh hoạt!`;

  const reverseNote =
    reversedCount === 0
      ? 'Các lá đều hiện lên ở chiều Xuôi, cho thấy luồng năng lượng đang khá thông suốt và dễ nắm bắt.'
      : reversedCount >= Math.ceil(resolved.length / 2)
      ? `Có ${reversedCount}/${resolved.length} lá Ngược — năng lượng đang hướng vào bên trong, nhắc bạn tháo gỡ nút thắt tâm lý hoặc chuẩn bị kỹ hơn trước khi đẩy nhanh tốc độ.`
      : `Có ${reversedCount} lá Ngược đan xen đóng vai trò "đèn báo" tinh tế chỉ ra đúng điểm cần chỉnh nhẹ để tổng thể mượt mà hơn.`;

  const outcomeTone =
    lastCard.card.yesNoUp === 'YES' && !lastCard.reversed
      ? `Điểm sáng lớn nằm ở lá kết "${lastCard.card.nameEn}" (${lastCard.positionLabel}), mở ra triển vọng tích cực rõ ràng.`
      : `Lá kết "${lastCard.card.nameEn}" (${lastCard.positionLabel}) nhắn nhủ bạn cần giữ sự tỉnh táo và đi đúng nhịp khuyên răn để tối ưu kết quả.`;

  return {
    headline: `Trội nguyên tố ${domMeta.label} ${domMeta.icon} • ${majorCount} Ẩn Chính / ${resolved.length - majorCount} Ẩn Phụ`,
    narrative: `Trải bài nổi bật năng lượng nguyên tố ${domMeta.label} (${domMeta.summary}). ${arcanaNote} ${reverseNote} ${outcomeTone}`,
    dominantElement,
    majorCount,
    reversedCount,
    keyAdvice: lastCard.card.advice,
    yesNoSummary,
  };
}

export function formatReadingForClipboard(
  spreadTitle: string,
  question: string,
  drawn: UtilityTarotDrawnCard[],
  synthesis: TarotReadingSynthesis
): string {
  const lines: string[] = [
    `🔮 TRẢI BÀI TAROT — ${spreadTitle.toUpperCase()}`,
    `📅 Thời điểm: ${new Date().toLocaleString('vi-VN')}`,
  ];
  if (question.trim()) {
    lines.push(`❓ Câu hỏi: ${question.trim()}`);
  }
  lines.push('');
  drawn.forEach((d, idx) => {
    const card = TAROT_CARD_MAP[d.cardId];
    if (!card) return;
    lines.push(
      `${idx + 1}. [${d.positionLabel}] ${card.nameEn} — ${card.nameVi} (${
        d.reversed ? 'Lá Ngược ↻' : 'Lá Xuôi'
      })`
    );
    lines.push(`   • Ý nghĩa: ${d.reversed ? card.reversed : card.upright}`);
    lines.push(`   • Lời khuyên: ${card.advice}`);
  });
  lines.push('');
  lines.push(`✨ TỔNG HỢP: ${synthesis.headline}`);
  lines.push(synthesis.narrative);
  if (synthesis.yesNoSummary) {
    lines.push(`⚖️ PHÁN QUYẾT: ${synthesis.yesNoSummary.label}`);
  }
  lines.push(`🧭 LỜI KHUYÊN CỐT LÕI: ${synthesis.keyAdvice}`);
  return lines.join('\n');
}
