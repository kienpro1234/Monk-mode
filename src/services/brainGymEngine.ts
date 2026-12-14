// Mini-App #7: Brain Gym — MindSharp (Luyện Não Khoa Học)
// Pure cognitive training engine: procedural generators, adaptive difficulty,
// Switch Cost analytics, 5-Pillar Radar scores & neuroscience curriculum.

import type {
  BrainDifficultyTier,
  BrainDrillId,
  BrainDrillProgress,
  BrainHubData,
  BrainPillarId,
  BrainTrainingSessionRecord,
} from '../types/models';
import { shiftDateStr } from './mountainLaws';
export {
  DETECTIVE_CATEGORY_META,
  HANDCRAFTED_DETECTIVE_CASES,
  generateDetectiveCaseDeck,
  type DetectiveCaseCategory,
  type DetectiveCaseQuestion,
  type DetectiveClueCard,
} from '../data/detectiveCasesData';

/* =========================================================================
   1. METADATA: 7 BÀI TẬP KHOA HỌC & 5 TRỤ CỘT NÃO BỘ
   ========================================================================= */

export interface BrainDrillMeta {
  id: BrainDrillId;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: string;
  accentHex: string;
  pillar: BrainPillarId;
  secondaryPillar?: BrainPillarId;
  defaultDurationSecs: number;
  maxLevel: number;
  levelLabelPrefix: string;
  scienceRef: string;
  benefit: string;
  controlsHint: string;
}

export const BRAIN_DRILL_IDS: BrainDrillId[] = [
  'DETECTIVE_CASE',
  'SPEED_MATH',
  'DUAL_N_BACK',
  'STROOP_SWITCH',
  'TASK_SWITCH',
  'LOGIC_MATRIX',
  'MEMORY_SPAN',
];

export const BRAIN_DRILLS_META: Record<BrainDrillId, BrainDrillMeta> = {
  DETECTIVE_CASE: {
    id: 'DETECTIVE_CASE',
    title: 'Thám Tử Conan — Phá Án & Suy Luận',
    shortTitle: 'Phá Án Conan',
    subtitle: 'Soi kẽ hở lời khai, phá bằng chứng ngoại phạm, giải mật mã hấp hối & hiện trường kín',
    icon: '🕵️',
    accentHex: '#fbbf24',
    pillar: 'LOGIC',
    secondaryPillar: 'AGILITY',
    defaultDurationSecs: 180,
    maxLevel: 10,
    levelLabelPrefix: 'Cấp ',
    scienceRef: 'Abductive & Deductive Investigative Reasoning (Conan Method)',
    benefit: 'Rèn mắt quan sát chi tiết nhỏ, phát hiện mâu thuẫn cực nhanh và lập luận sắc bén như thám tử',
    controlsHint: 'Đọc hồ sơ & 4 thẻ manh mối • Phím 1-4 chọn đáp án • Bấm Kính Lúp 🔍 nếu cần gợi ý',
  },
  SPEED_MATH: {
    id: 'SPEED_MATH',
    title: 'Tính Nhẩm Siêu Tốc',
    shortTitle: 'Tính Nhẩm',
    subtitle: 'Nảy số nhanh qua cộng trừ tách số, nhân chia, phần trăm & tìm ẩn',
    icon: '⚡',
    accentHex: '#38bdf8',
    pillar: 'ARITHMETIC',
    defaultDurationSecs: 60,
    maxLevel: 10,
    levelLabelPrefix: 'Lv.',
    scienceRef: 'Parietal-Frontal Fluency & Mental Chunking',
    benefit: 'Phản xạ số cực nhanh, bớt ỳ khi tính toán công việc & tài chính hằng ngày',
    controlsHint: 'Phím 1-4 (trắc nghiệm) hoặc gõ trực tiếp số + Enter',
  },
  DUAL_N_BACK: {
    id: 'DUAL_N_BACK',
    title: 'Dual N-Back (IQ Lỏng)',
    shortTitle: 'Dual N-Back',
    subtitle: 'Ghi nhớ đồng thời Vị trí 3×3 & Âm/Chữ cách N bước — chuẩn vàng khoa học',
    icon: '🧠',
    accentHex: '#a78bfa',
    pillar: 'WORKING_MEMORY',
    secondaryPillar: 'INHIBITION',
    defaultDurationSecs: 75,
    maxLevel: 5,
    levelLabelPrefix: 'N=',
    scienceRef: 'Jaeggi et al. (2008, PNAS) • Au et al. (2015 Meta-Analysis)',
    benefit: 'Mở rộng RAM não bộ (Working Memory) để giữ nhiều biến số cùng lúc khi suy nghĩ',
    controlsHint: 'Phím A = Trùng Vị trí • Phím L = Trùng Âm/Chữ (có thể bấm cả 2)',
  },
  STROOP_SWITCH: {
    id: 'STROOP_SWITCH',
    title: 'Stroop Xung Đột & Ức Chế',
    shortTitle: 'Stroop Ức Chế',
    subtitle: 'Vượt nhiễu màu-chữ và đổi luật liên tục để rèn sự tỉnh táo tức thì',
    icon: '🎨',
    accentHex: '#f43f5e',
    pillar: 'INHIBITION',
    secondaryPillar: 'AGILITY',
    defaultDurationSecs: 60,
    maxLevel: 10,
    levelLabelPrefix: 'Lv.',
    scienceRef: 'Stroop Interference (1935) + ACC/DLPFC Executive Control',
    benefit: 'Dập phản xạ bốc đồng, lọc nhiễu nhanh và giữ đầu óc sắc lạnh dưới áp lực',
    controlsHint: 'Phím 1-4 (hoặc A / S / D / F) chọn màu chuẩn theo luật hiện trên màn',
  },
  TASK_SWITCH: {
    id: 'TASK_SWITCH',
    title: 'Chuyển Ngữ Cảnh Siêu Nhanh',
    shortTitle: 'Đổi Ngữ Cảnh',
    subtitle: 'Đảo trục tư duy giữa Luật Số và Luật Chữ — đo trực tiếp Switch Cost (ms)',
    icon: '🔀',
    accentHex: '#f59e0b',
    pillar: 'AGILITY',
    secondaryPillar: 'INHIBITION',
    defaultDurationSecs: 60,
    maxLevel: 10,
    levelLabelPrefix: 'Lv.',
    scienceRef: 'Monsell (2003) Task-Switching & Cognitive Flexibility',
    benefit: 'Giảm độ trễ chuyển mạch não — gặp tình huống bất ngờ là xoay trục ứng biến ngay',
    controlsHint: 'Phím ← / → (hoặc A / L) để phân loại cực tốc',
  },
  LOGIC_MATRIX: {
    id: 'LOGIC_MATRIX',
    title: 'Suy Luận Logic & Mẫu Hình',
    shortTitle: 'Logic & Quy Luật',
    subtitle: 'Dãy số đa tầng, ma trận Raven, tam đoạn luận & bài toán chống bẫy trực giác',
    icon: '🧩',
    accentHex: '#10b981',
    pillar: 'LOGIC',
    defaultDurationSecs: 90,
    maxLevel: 10,
    levelLabelPrefix: 'Lv.',
    scienceRef: 'Inductive/Deductive Fluid Reasoning (Raven Progressive Principles)',
    benefit: 'Tư duy hệ thống, nhìn ra quy luật ẩn và phá giải bài toán phức tạp có giải thích chi tiết',
    controlsHint: 'Phím 1-4 chọn đáp án đúng • Có giải thích từng bước khi sai',
  },
  MEMORY_SPAN: {
    id: 'MEMORY_SPAN',
    title: 'Trí Nhớ Không Gian & Đảo Chuỗi',
    shortTitle: 'Không Gian & Ngược',
    subtitle: 'Xen kẽ ghi nhớ Ma trận ô sáng (Corsi) & nhập ngược dãy số (Reverse Span)',
    icon: '🎯',
    accentHex: '#2dd4bf',
    pillar: 'WORKING_MEMORY',
    secondaryPillar: 'AGILITY',
    defaultDurationSecs: 90,
    maxLevel: 10,
    levelLabelPrefix: 'Lv.',
    scienceRef: 'Corsi Block-Tapping + Wechsler Reverse Digit Span',
    benefit: 'Rèn khả năng vừa giữ dữ liệu trong đầu vừa thao tác ngược — nền tảng tư duy chiến lược',
    controlsHint: 'Click lưới ô nhớ (Corsi) hoặc gõ dãy số ngược + Enter',
  },
};

export interface BrainPillarMeta {
  id: BrainPillarId;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}

export const BRAIN_PILLARS_ORDER: BrainPillarId[] = [
  'ARITHMETIC',
  'WORKING_MEMORY',
  'INHIBITION',
  'LOGIC',
  'AGILITY',
];

export const BRAIN_PILLARS_META: Record<BrainPillarId, BrainPillarMeta> = {
  ARITHMETIC: {
    id: 'ARITHMETIC',
    label: 'Tính Nhẩm & Tốc Độ Số',
    shortLabel: 'Tính Nhẩm',
    color: '#38bdf8',
    description: 'Khả năng nảy số nhanh, tách phép tính và ước lượng chính xác không cần máy tính.',
  },
  WORKING_MEMORY: {
    id: 'WORKING_MEMORY',
    label: 'Trí Nhớ Làm Việc (RAM)',
    shortLabel: 'Trí Nhớ RAM',
    color: '#a78bfa',
    description: 'Dung lượng bộ nhớ tạm để giữ & xoay chuyển nhiều thông tin cùng lúc trong đầu.',
  },
  INHIBITION: {
    id: 'INHIBITION',
    label: 'Tập Trung & Ức Chế Nhiễu',
    shortLabel: 'Ức Chế Nhiễu',
    color: '#f43f5e',
    description: 'Khả năng chặn phản xạ sai theo thói quen, giữ tâm trí tỉnh táo sắc nét.',
  },
  LOGIC: {
    id: 'LOGIC',
    label: 'Suy Luận & Hệ Thống',
    shortLabel: 'Suy Luận',
    color: '#10b981',
    description: 'Nhìn thấu quy luật, tránh ngụy biện và kết nối dữ kiện nhanh gọn.',
  },
  AGILITY: {
    id: 'AGILITY',
    label: 'Phản Xạ & Ứng Biến',
    shortLabel: 'Ứng Biến',
    color: '#f59e0b',
    description: 'Tốc độ đổi góc nhìn và xử lý tình huống bất ngờ với độ trễ chuyển mạch thấp.',
  },
};

export const DAILY_CIRCUIT_STAGES: Array<{
  drillId: BrainDrillId;
  durationSecs: number;
  stageTitle: string;
}> = [
  { drillId: 'SPEED_MATH', durationSecs: 60, stageTitle: 'Chặng 1/3 • Đánh Thức Tốc Độ Số' },
  { drillId: 'TASK_SWITCH', durationSecs: 60, stageTitle: 'Chặng 2/3 • Phản Xạ Đổi Ngữ Cảnh' },
  { drillId: 'LOGIC_MATRIX', durationSecs: 60, stageTitle: 'Chặng 3/3 • Suy Luận & Quy Luật' },
];

/* =========================================================================
   1B. PHÂN CẤP ĐỘ KHÓ & TỐC ĐỘ (DỄ • VỪA • KHÓ) CHO MỌI TRÒ CHƠI
   ========================================================================= */

export interface BrainDifficultyTierMeta {
  id: BrainDifficultyTier;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  tagline: string;
}

export const BRAIN_DIFFICULTY_TIERS: BrainDifficultyTierMeta[] = [
  {
    id: 'EASY',
    label: 'Dễ — Làm quen',
    shortLabel: 'Dễ',
    icon: '🟢',
    color: '#22c55e',
    tagline: 'Tốc độ chậm rãi, ít bẫy đổi luật — lý tưởng cho người mới bắt nhịp',
  },
  {
    id: 'MEDIUM',
    label: 'Vừa — Tiêu chuẩn',
    shortLabel: 'Vừa',
    icon: '🟡',
    color: '#f59e0b',
    tagline: 'Nhịp độ chuẩn khoa học, cân bằng giữa tốc độ và độ chính xác',
  },
  {
    id: 'HARD',
    label: 'Khó — Cao thủ',
    shortLabel: 'Khó',
    icon: '🔴',
    color: '#f43f5e',
    tagline: 'Tốc độ cực nhanh, đổi luật liên tục & bài toán đa tầng thử thách tối đa',
  },
];

export const BRAIN_DIFFICULTY_META_MAP: Record<BrainDifficultyTier, BrainDifficultyTierMeta> = {
  EASY: BRAIN_DIFFICULTY_TIERS[0],
  MEDIUM: BRAIN_DIFFICULTY_TIERS[1],
  HARD: BRAIN_DIFFICULTY_TIERS[2],
};

export interface BrainDrillTuning {
  tier: BrainDifficultyTier;
  effectiveLevel: number;
  durationSecs: number;
  nBackLevel: number;
  nBackStepMs: number;
  nBackLitMs: number;
  nBackTotalTrials: number;
  stroopForceSingleRule: boolean;
  taskSwitchProb: number;
  memoryFlashScale: number;
  memorySpanOffset: number;
  scoreMultiplier: number;
  summaryLine: string;
}

export function getBrainDrillTuning(
  drillId: BrainDrillId,
  tier: BrainDifficultyTier,
  storedLevel: number
): BrainDrillTuning {
  const maxLvl = BRAIN_DRILLS_META[drillId].maxLevel;
  const clamped = Math.max(1, Math.min(maxLvl, Math.round(storedLevel || 1)));

  if (drillId === 'DUAL_N_BACK') {
    if (tier === 'EASY') {
      return {
        tier,
        effectiveLevel: 1,
        durationSecs: 60,
        nBackLevel: 1,
        nBackStepMs: 4200,
        nBackLitMs: 1500,
        nBackTotalTrials: 14,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.3,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 0.9,
        summaryLine: 'N = 1 • 4.2 giây/lượt • 14 lượt (Chậm rãi dễ làm quen)',
      };
    }
    if (tier === 'HARD') {
      const nHard = Math.min(5, Math.max(3, clamped));
      return {
        tier,
        effectiveLevel: nHard,
        durationSecs: 65,
        nBackLevel: nHard,
        nBackStepMs: 2150,
        nBackLitMs: 720,
        nBackTotalTrials: 20 + nHard,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.65,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 1.35,
        summaryLine: `N = ${nHard} • 2.1 giây/lượt • ${20 + nHard} lượt (Tốc độ cao)`,
      };
    }
    const nMed = Math.min(5, Math.max(2, clamped));
    return {
      tier,
      effectiveLevel: nMed,
      durationSecs: 75,
      nBackLevel: nMed,
      nBackStepMs: 3000,
      nBackLitMs: 1050,
      nBackTotalTrials: 16 + nMed,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.5,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 1.0,
      summaryLine: `N = ${nMed} • 3.0 giây/lượt • ${16 + nMed} lượt (Chuẩn khoa học)`,
    };
  }

  if (drillId === 'SPEED_MATH') {
    if (tier === 'EASY') {
      return {
        tier,
        effectiveLevel: Math.min(2, clamped),
        durationSecs: 90,
        nBackLevel: 1,
        nBackStepMs: 4200,
        nBackLitMs: 1500,
        nBackTotalTrials: 14,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.3,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 0.9,
        summaryLine: '90 giây • Phép cộng/trừ & nhân cơ bản (Không áp lực)',
      };
    }
    if (tier === 'HARD') {
      const lvl = Math.min(10, Math.max(6, clamped + 3));
      return {
        tier,
        effectiveLevel: lvl,
        durationSecs: 60,
        nBackLevel: 3,
        nBackStepMs: 2150,
        nBackLitMs: 720,
        nBackTotalTrials: 22,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.65,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 1.35,
        summaryLine: `60 giây • Lv.${lvl} (Nhân 2×2, phần trăm, chiết khấu & tìm ẩn)`,
      };
    }
    const lvl = Math.min(10, Math.max(2, clamped));
    return {
      tier,
      effectiveLevel: lvl,
      durationSecs: 60,
      nBackLevel: 2,
      nBackStepMs: 3000,
      nBackLitMs: 1050,
      nBackTotalTrials: 18,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.5,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 1.0,
      summaryLine: `60 giây • Lv.${lvl} (Cân bằng tốc độ & độ khó thích nghi)`,
    };
  }

  if (drillId === 'STROOP_SWITCH') {
    if (tier === 'EASY') {
      return {
        tier,
        effectiveLevel: 1,
        durationSecs: 90,
        nBackLevel: 1,
        nBackStepMs: 4200,
        nBackLitMs: 1500,
        nBackTotalTrials: 14,
        stroopForceSingleRule: true,
        taskSwitchProb: 0.25,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 0.9,
        summaryLine: '90 giây • Chỉ 1 luật CHỌN MÀU MỰC (Không đột ngột đổi luật)',
      };
    }
    if (tier === 'HARD') {
      return {
        tier,
        effectiveLevel: Math.min(10, Math.max(7, clamped + 3)),
        durationSecs: 60,
        nBackLevel: 3,
        nBackStepMs: 2150,
        nBackLitMs: 720,
        nBackTotalTrials: 22,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.68,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 1.35,
        summaryLine: '60 giây • Đổi luật Màu Mực ↔ Nghĩa Từ liên tục (68% đảo luật)',
      };
    }
    return {
      tier,
      effectiveLevel: Math.min(10, Math.max(3, clamped)),
      durationSecs: 60,
      nBackLevel: 2,
      nBackStepMs: 3000,
      nBackLitMs: 1050,
      nBackTotalTrials: 18,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.5,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 1.0,
      summaryLine: '60 giây • Xen kẽ luật Màu Mực & Nghĩa Từ mức vừa phải',
    };
  }

  if (drillId === 'TASK_SWITCH') {
    if (tier === 'EASY') {
      return {
        tier,
        effectiveLevel: 1,
        durationSecs: 90,
        nBackLevel: 1,
        nBackStepMs: 4200,
        nBackLitMs: 1500,
        nBackTotalTrials: 14,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.25,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 0.9,
        summaryLine: '90 giây • 2 luật đơn giản (So với 5 / Nguyên âm), giữ nhịp 3-4 lượt mới đổi khung',
      };
    }
    if (tier === 'HARD') {
      return {
        tier,
        effectiveLevel: Math.min(10, Math.max(7, clamped + 3)),
        durationSecs: 60,
        nBackLevel: 3,
        nBackStepMs: 2150,
        nBackLitMs: 720,
        nBackTotalTrials: 22,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.68,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 1.35,
        summaryLine: '60 giây • Trộn cả 3 luật (So 5 • Chẵn/Lẻ • Nguyên âm), đổi khung liên tục!',
      };
    }
    return {
      tier,
      effectiveLevel: Math.min(10, Math.max(3, clamped)),
      durationSecs: 60,
      nBackLevel: 2,
      nBackStepMs: 3000,
      nBackLitMs: 1050,
      nBackTotalTrials: 18,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.5,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 1.0,
      summaryLine: '60 giây • 2 khung Số & Chữ đổi trục cân bằng (~50% mỗi lượt)',
    };
  }

  if (drillId === 'MEMORY_SPAN') {
    if (tier === 'EASY') {
      return {
        tier,
        effectiveLevel: 1,
        durationSecs: 120,
        nBackLevel: 1,
        nBackStepMs: 4200,
        nBackLitMs: 1500,
        nBackTotalTrials: 14,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.25,
        memoryFlashScale: 1.55,
        memorySpanOffset: -1,
        scoreMultiplier: 0.9,
        summaryLine: '6 vòng • Lưới 3×3 (3 ô, sáng lâu 2.6s) & Đảo ngược 3–4 chữ số (hiện 3.2s)',
      };
    }
    if (tier === 'HARD') {
      const lvl = Math.min(10, Math.max(6, clamped + 3));
      return {
        tier,
        effectiveLevel: lvl,
        durationSecs: 90,
        nBackLevel: 3,
        nBackStepMs: 2150,
        nBackLitMs: 720,
        nBackTotalTrials: 22,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.68,
        memoryFlashScale: 0.8,
        memorySpanOffset: 1,
        scoreMultiplier: 1.35,
        summaryLine: '6 vòng • Lưới 4×4–5×5 (chớp nhanh 1.0s) & Đảo ngược 6–8 chữ số!',
      };
    }
    return {
      tier,
      effectiveLevel: Math.min(10, Math.max(2, clamped)),
      durationSecs: 90,
      nBackLevel: 2,
      nBackStepMs: 3000,
      nBackLitMs: 1050,
      nBackTotalTrials: 18,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.5,
      memoryFlashScale: 1.05,
      memorySpanOffset: 0,
      scoreMultiplier: 1.0,
      summaryLine: '6 vòng • Lưới 3×3–4×4 (sáng 1.7s) & Đảo ngược 4–6 chữ số (hiện 2.6s)',
    };
  }

  if (drillId === 'DETECTIVE_CASE') {
    if (tier === 'EASY') {
      return {
        tier,
        effectiveLevel: 1,
        durationSecs: 180,
        nBackLevel: 1,
        nBackStepMs: 4200,
        nBackLitMs: 1500,
        nBackTotalTrials: 14,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.25,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 0.9,
        summaryLine: '5 vụ án • Ưu tiên vụ ★ Cơ bản dễ bắt kẽ hở • Không giới hạn giờ đọc',
      };
    }
    if (tier === 'HARD') {
      return {
        tier,
        effectiveLevel: Math.min(10, Math.max(6, clamped + 2)),
        durationSecs: 180,
        nBackLevel: 3,
        nBackStepMs: 2150,
        nBackLitMs: 720,
        nBackTotalTrials: 22,
        stroopForceSingleRule: false,
        taskSwitchProb: 0.68,
        memoryFlashScale: 1,
        memorySpanOffset: 0,
        scoreMultiplier: 1.35,
        summaryLine: '5 vụ án • Ưu tiên vụ ★★★ Đẳng cấp Conan & mật mã nâng cao!',
      };
    }
    return {
      tier,
      effectiveLevel: clamped,
      durationSecs: 180,
      nBackLevel: 2,
      nBackStepMs: 3000,
      nBackLitMs: 1050,
      nBackTotalTrials: 18,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.5,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 1.0,
      summaryLine: '5 vụ án • Trộn đều đủ 5 thể loại trinh thám (★ đến ★★★)',
    };
  }

  // LOGIC_MATRIX
  if (tier === 'EASY') {
    return {
      tier,
      effectiveLevel: 1,
      durationSecs: 120,
      nBackLevel: 1,
      nBackStepMs: 4200,
      nBackLitMs: 1500,
      nBackTotalTrials: 14,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.25,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 0.9,
      summaryLine: '120 giây • Dãy số, ma trận 3×3 & xếp thứ tự cơ bản, dư dả thời gian nghĩ',
    };
  }
  if (tier === 'HARD') {
    return {
      tier,
      effectiveLevel: Math.min(10, Math.max(6, clamped + 3)),
      durationSecs: 75,
      nBackLevel: 3,
      nBackStepMs: 2150,
      nBackLitMs: 720,
      nBackTotalTrials: 22,
      stroopForceSingleRule: false,
      taskSwitchProb: 0.68,
      memoryFlashScale: 1,
      memorySpanOffset: 0,
      scoreMultiplier: 1.35,
      summaryLine: '75 giây • Dãy đan xen, bẫy tỷ lệ & suy luận tốc độ cao!',
    };
  }
  return {
    tier,
    effectiveLevel: Math.min(10, Math.max(2, clamped)),
    durationSecs: 90,
    nBackLevel: 2,
    nBackStepMs: 3000,
    nBackLitMs: 1050,
    nBackTotalTrials: 18,
    stroopForceSingleRule: false,
    taskSwitchProb: 0.5,
    memoryFlashScale: 1,
    memorySpanOffset: 0,
    scoreMultiplier: 1.0,
    summaryLine: '90 giây • Đủ 5 họ câu hỏi Logic chuẩn + dừng giờ khi xem giải thích',
  };
}

/* =========================================================================
   2. DEFAULT & NORMALIZATION
   ========================================================================= */

export function createDefaultDrillProgress(drillId: BrainDrillId): BrainDrillProgress {
  return {
    level: drillId === 'DUAL_N_BACK' ? 2 : 1,
    xp: 0,
    bestScore: 0,
    bestAccuracyPct: 0,
    bestAvgReactionMs: null,
    bestSwitchCostMs: null,
    sessionsCount: 0,
    lastPlayedDate: null,
  };
}

export function createDefaultBrainHubData(): BrainHubData {
  return {
    drillProgress: {
      DETECTIVE_CASE: createDefaultDrillProgress('DETECTIVE_CASE'),
      SPEED_MATH: createDefaultDrillProgress('SPEED_MATH'),
      DUAL_N_BACK: createDefaultDrillProgress('DUAL_N_BACK'),
      STROOP_SWITCH: createDefaultDrillProgress('STROOP_SWITCH'),
      TASK_SWITCH: createDefaultDrillProgress('TASK_SWITCH'),
      LOGIC_MATRIX: createDefaultDrillProgress('LOGIC_MATRIX'),
      MEMORY_SPAN: createDefaultDrillProgress('MEMORY_SPAN'),
    },
    sessions: [],
    dailyGoalMins: 10,
    dailyCircuitCompletedDates: [],
    soundEnabled: true,
    mathInputMode: 'CHOICE',
    difficultyTier: 'EASY',
    autoSyncToMonkAudit: true,
    skippedBriefingDrills: [],
    solvedDetectiveCaseIds: [],
  };
}

export function normalizeBrainHubData(raw?: Partial<BrainHubData> | null): BrainHubData {
  const base = createDefaultBrainHubData();
  if (!raw || typeof raw !== 'object') return base;

  const normalizedProgress = { ...base.drillProgress };
  for (const id of BRAIN_DRILL_IDS) {
    const p = raw.drillProgress?.[id];
    const maxLvl = BRAIN_DRILLS_META[id].maxLevel;
    if (p && typeof p === 'object') {
      normalizedProgress[id] = {
        level: Math.max(1, Math.min(maxLvl, Math.round(Number(p.level) || (id === 'DUAL_N_BACK' ? 2 : 1)))),
        xp: Math.max(0, Math.round(Number(p.xp) || 0)),
        bestScore: Math.max(0, Math.round(Number(p.bestScore) || 0)),
        bestAccuracyPct: Math.max(0, Math.min(100, Math.round(Number(p.bestAccuracyPct) || 0))),
        bestAvgReactionMs:
          typeof p.bestAvgReactionMs === 'number' && Number.isFinite(p.bestAvgReactionMs) && p.bestAvgReactionMs > 0
            ? Math.round(p.bestAvgReactionMs)
            : null,
        bestSwitchCostMs:
          typeof p.bestSwitchCostMs === 'number' && Number.isFinite(p.bestSwitchCostMs)
            ? Math.round(p.bestSwitchCostMs)
            : null,
        sessionsCount: Math.max(0, Math.round(Number(p.sessionsCount) || 0)),
        lastPlayedDate: typeof p.lastPlayedDate === 'string' ? p.lastPlayedDate : null,
      };
    }
  }

  const sessions: BrainTrainingSessionRecord[] = Array.isArray(raw.sessions)
    ? raw.sessions
        .filter((s): s is BrainTrainingSessionRecord => Boolean(s && typeof s === 'object' && s.drillId))
        .slice(0, 600)
    : [];

  return {
    drillProgress: normalizedProgress,
    sessions,
    dailyGoalMins: Math.max(3, Math.min(60, Math.round(Number(raw.dailyGoalMins) || 10))),
    dailyCircuitCompletedDates: Array.isArray(raw.dailyCircuitCompletedDates)
      ? Array.from(new Set(raw.dailyCircuitCompletedDates.filter((d) => typeof d === 'string')))
      : [],
    soundEnabled: raw.soundEnabled !== false,
    mathInputMode: raw.mathInputMode === 'TYPING' ? 'TYPING' : 'CHOICE',
    difficultyTier:
      raw.difficultyTier === 'EASY' || raw.difficultyTier === 'MEDIUM' || raw.difficultyTier === 'HARD'
        ? raw.difficultyTier
        : sessions.length === 0
        ? 'EASY'
        : 'MEDIUM',
    autoSyncToMonkAudit: raw.autoSyncToMonkAudit !== false,
    skippedBriefingDrills: Array.isArray(raw.skippedBriefingDrills)
      ? raw.skippedBriefingDrills.filter((id): id is BrainDrillId => BRAIN_DRILL_IDS.includes(id as BrainDrillId))
      : [],
    solvedDetectiveCaseIds: Array.isArray(raw.solvedDetectiveCaseIds)
      ? Array.from(new Set(raw.solvedDetectiveCaseIds.filter((s) => typeof s === 'string'))).slice(0, 300)
      : [],
  };
}

/* =========================================================================
   3. HELPERS (RANDOM & SHUFFLE)
   ========================================================================= */

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildNumericDistractors(answer: number, count = 3): number[] {
  const set = new Set<number>([answer]);
  const absA = Math.abs(answer);
  const candidateOffsets =
    absA >= 100
      ? [-20, -10, -12, -2, -1, 1, 2, 10, 12, 20, -30, 30]
      : absA >= 20
      ? [-10, -3, -2, -1, 1, 2, 3, 10, -4, 4, -8, 8]
      : [-3, -2, -1, 1, 2, 3, 4, -4, 5, 6];

  const shuffledOffsets = shuffleArray(candidateOffsets);
  for (const off of shuffledOffsets) {
    if (set.size >= count + 1) break;
    const cand = answer + off;
    if (answer >= 0 && cand < 0) continue;
    if (cand !== answer) set.add(cand);
  }
  let fallback = 1;
  while (set.size < count + 1) {
    const cand = answer + fallback;
    if (!set.has(cand)) set.add(cand);
    fallback = fallback > 0 ? -fallback : -fallback + 1;
  }
  return shuffleArray(Array.from(set));
}

/* =========================================================================
   4. GENERATOR #1: SPEED MATH (TÍNH NHẨM SIÊU TỐC — ADAPTIVE LV 1..10)
   ========================================================================= */

export interface SpeedMathQuestion {
  id: string;
  prompt: string;
  answer: number;
  choices: number[];
  mentalTip: string;
  category: string;
}

export function generateSpeedMathQuestion(levelInput: number): SpeedMathQuestion {
  const level = Math.max(1, Math.min(10, Math.round(levelInput || 1)));
  const id = `sm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  let prompt = '';
  let answer = 0;
  let mentalTip = '';
  let category = 'Cộng / Trừ';

  const roll = Math.random();

  if (level === 1) {
    if (roll < 0.45) {
      const a = randInt(12, 48);
      const b = randInt(5, 19);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      mentalTip = `Tách tròn chục: ${a} + ${Math.floor(b / 10) * 10 || b} rồi cộng phần dư → ${answer}`;
      category = 'Cộng nhanh';
    } else if (roll < 0.8) {
      const a = randInt(25, 68);
      const b = randInt(6, 19);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      mentalTip = `Trừ hàng chục trước rồi trừ hàng đơn vị: ${a} − ${b} = ${answer}`;
      category = 'Trừ nhanh';
    } else {
      const a = randInt(3, 9);
      const b = randInt(4, 9);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      mentalTip = `Bảng cửu chương phản xạ: ${a} × ${b} = ${answer}`;
      category = 'Nhân cơ bản';
    }
  } else if (level === 2) {
    if (roll < 0.4) {
      const a = randInt(26, 89);
      const b = randInt(16, 68);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      const tens = Math.floor(b / 10) * 10;
      const ones = b % 10;
      mentalTip = `Từ trái sang phải: (${a} + ${tens}) + ${ones} = ${a + tens} + ${ones} = ${answer}`;
      category = 'Cộng 2 chữ số';
    } else if (roll < 0.75) {
      const a = randInt(45, 98);
      const b = randInt(17, a - 12);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      const roundUp = Math.ceil(b / 10) * 10;
      const diff = roundUp - b;
      mentalTip =
        diff > 0
          ? `Làm tròn bù: ${a} − ${roundUp} + ${diff} = ${a - roundUp} + ${diff} = ${answer}`
          : `${a} − ${b} = ${answer}`;
      category = 'Trừ 2 chữ số';
    } else {
      const a = randInt(6, 12);
      const b = randInt(4, 9);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      mentalTip = a > 10 ? `Tách (10 × ${b}) + (${a - 10} × ${b}) = ${10 * b} + ${(a - 10) * b} = ${answer}` : `${a} × ${b} = ${answer}`;
      category = 'Nhân nhanh';
    }
  } else if (level === 3) {
    if (roll < 0.4) {
      const a = randInt(14, 49);
      const b = randInt(3, 8);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      const tens = Math.floor(a / 10) * 10;
      const ones = a % 10;
      mentalTip = `Phân phối: (${tens}×${b}) + (${ones}×${b}) = ${tens * b} + ${ones * b} = ${answer}`;
      category = 'Nhân 2×1 chữ số';
    } else if (roll < 0.7) {
      const b = randInt(3, 9);
      const q = randInt(11, 29);
      const a = b * q;
      answer = q;
      prompt = `${a} ÷ ${b} = ?`;
      mentalTip = `Tách bội của ${b * 10}: ${a} = ${Math.floor(q / 10) * 10 * b} + ${(q % 10) * b} → thương = ${q}`;
      category = 'Chia hết nhanh';
    } else {
      const a = randInt(48, 139);
      const b = randInt(27, 89);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      mentalTip = `Cộng hàng chục trước: (${a} + ${Math.floor(b / 10) * 10}) + ${b % 10} = ${answer}`;
      category = 'Cộng tốc độ';
    }
  } else if (level === 4) {
    if (roll < 0.35) {
      const a = randInt(18, 65);
      const b = randInt(14, 49);
      const c = randInt(11, 35);
      answer = a + b - c;
      prompt = `${a} + ${b} − ${c} = ?`;
      mentalTip = `Gom 2 số dễ trước: ${a} + (${b} − ${c}) = ${a} + ${b - c} = ${answer}`;
      category = 'Chuỗi 3 số';
    } else if (roll < 0.7) {
      const x = randInt(19, 68);
      const b = randInt(18, 57);
      const sum = x + b;
      answer = x;
      prompt = `? + ${b} = ${sum}`;
      mentalTip = `Tìm ẩn bằng hiệu: ${sum} − ${b} = ${answer}`;
      category = 'Tìm ẩn X';
    } else {
      const a = randInt(23, 68);
      const b = randInt(4, 9);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      const tens = Math.floor(a / 10) * 10;
      const ones = a % 10;
      mentalTip = `Tách trái-phải: ${tens}×${b} (${tens * b}) + ${ones}×${b} (${ones * b}) = ${answer}`;
      category = 'Nhân phân phối';
    }
  } else if (level === 5) {
    if (roll < 0.45) {
      const pct = pickOne([5, 10, 15, 20, 25, 30, 40]);
      const baseUnit = pct % 10 === 5 ? 20 : 10;
      const n = randInt(4, 24) * baseUnit;
      answer = Math.round((n * pct) / 100);
      prompt = `${pct}% của ${n} = ?`;
      mentalTip =
        pct === 15
          ? `15% = 10% (${n / 10}) + 5% (${n / 20}) = ${answer}`
          : pct === 25
          ? `25% = chia 4: ${n} ÷ 4 = ${answer}`
          : `10% của ${n} là ${n / 10} → nhân ${pct / 10} = ${answer}`;
      category = 'Phần trăm đời thực';
    } else if (roll < 0.75) {
      const a = randInt(34, 89);
      const b = randInt(4, 9);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      mentalTip = `Tách (${Math.floor(a / 10) * 10}×${b}) + (${a % 10}×${b}) = ${answer}`;
      category = 'Nhân tốc độ cao';
    } else {
      const a = randInt(125, 290);
      const b = randInt(48, 118);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      mentalTip = `Trừ tròn trăm/chục rồi bù: ${a} − ${b} = ${answer}`;
      category = 'Trừ 3 chữ số';
    }
  } else if (level === 6) {
    if (roll < 0.4) {
      // Clever 2-digit x 2-digit (e.g., x11, x12, x15, or teens)
      const pattern = randInt(0, 2);
      if (pattern === 0) {
        const a = randInt(13, 62);
        answer = a * 11;
        prompt = `${a} × 11 = ?`;
        mentalTip = `Mẹo ×11: ${a}×10 (${a * 10}) + ${a} = ${answer}`;
      } else if (pattern === 1) {
        const a = randInt(12, 38) * 2;
        answer = (a * 15) / 1;
        prompt = `${a} × 15 = ?`;
        mentalTip = `Mẹo ×15: (${a} + nửa của nó là ${a / 2}) × 10 = ${a + a / 2} × 10 = ${answer}`;
      } else {
        const a = randInt(12, 19);
        const b = randInt(12, 19);
        answer = a * b;
        prompt = `${a} × ${b} = ?`;
        mentalTip = `Nhân đôi thiếu niên: (${a} + ${b - 10})×10 + ${(a - 10) * (b - 10)} = ${(a + b - 10) * 10} + ${(a - 10) * (b - 10)} = ${answer}`;
      }
      category = 'Mẹo nhân 2×2';
    } else if (roll < 0.72) {
      const b = randInt(4, 12);
      const q = randInt(14, 36);
      answer = q;
      prompt = `${b * q} ÷ ${b} = ?`;
      mentalTip = `Chia nhẩm tách phần chục: ${b * q} ÷ ${b} = ${q}`;
      category = 'Chia nâng cao';
    } else {
      const a = randInt(160, 480);
      const b = randInt(67, 189);
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      mentalTip = `Làm tròn số trừ rồi cộng bù lại → ${answer}`;
      category = 'Trừ số lớn';
    }
  } else if (level === 7) {
    if (roll < 0.4) {
      const a = randInt(11, 24);
      const b = randInt(4, 9);
      const c = randInt(15, 58);
      const plus = Math.random() < 0.6;
      answer = plus ? a * b + c : a * b - c;
      prompt = `${a} × ${b} ${plus ? '+' : '−'} ${c} = ?`;
      mentalTip = `Ưu tiên nhân trước: ${a}×${b} = ${a * b}, rồi ${plus ? '+' : '−'} ${c} = ${answer}`;
      category = 'Hỗn hợp ưu tiên';
    } else if (roll < 0.72) {
      const pct = pickOne([15, 25, 35, 45, 60, 75]);
      const n = randInt(6, 26) * 20;
      answer = Math.round((n * pct) / 100);
      prompt = `${pct}% của ${n} = ?`;
      mentalTip =
        pct === 75
          ? `75% = lấy ${n} trừ đi 1/4 (${n / 4}) = ${answer}`
          : `Tính 10% = ${n / 10}, 5% = ${n / 20}, rồi ghép thành ${pct}% = ${answer}`;
      category = 'Phần trăm nâng cao';
    } else {
      const b = randInt(6, 12);
      const q = randInt(12, 28);
      const c = randInt(14, 49);
      answer = q + c;
      prompt = `${b * q} ÷ ${b} + ${c} = ?`;
      mentalTip = `Chia trước: ${b * q} ÷ ${b} = ${q}, sau đó + ${c} = ${answer}`;
      category = 'Chia + Cộng';
    }
  } else {
    // Levels 8..10: Elite rapid real-world & multi-step calculation
    if (roll < 0.34) {
      const pct = pickOne([10, 15, 20, 25, 30]);
      const base = randInt(8, 36) * 20;
      const isDiscount = Math.random() < 0.55;
      const delta = Math.round((base * pct) / 100);
      answer = isDiscount ? base - delta : base + delta;
      prompt = `${isDiscount ? 'Giảm' : 'Tăng'} ${pct}% của ${base} = ?`;
      mentalTip = `${pct}% của ${base} là ${delta} → ${base} ${isDiscount ? '−' : '+'} ${delta} = ${answer}`;
      category = 'Chiết khấu & Tăng trưởng';
    } else if (roll < 0.67) {
      const b = randInt(6, 14);
      const x = randInt(14, 34 + (level - 8) * 6);
      answer = x;
      prompt = `? × ${b} = ${x * b}`;
      mentalTip = `Chia ngược ${x * b} ÷ ${b}: nhẩm ${Math.floor(x / 10) * 10}×${b} = ${Math.floor(x / 10) * 10 * b}, dư ${(x % 10) * b} → ${x}`;
      category = 'Tìm ẩn nhân';
    } else {
      const a = randInt(16, 34 + (level - 8) * 5);
      const b = randInt(12, 23);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      const tens = Math.floor(b / 10) * 10;
      const ones = b % 10;
      mentalTip = `Tách thừa số nhỏ: (${a}×${tens}) + (${a}×${ones}) = ${a * tens} + ${a * ones} = ${answer}`;
      category = 'Nhân 2×2 Cao Cấp';
    }
  }

  return {
    id,
    prompt,
    answer,
    choices: buildNumericDistractors(answer, 3),
    mentalTip,
    category,
  };
}

/* =========================================================================
   5. GENERATOR #2: DUAL N-BACK (JAEGGI 2008 FLUID INTELLIGENCE STANDARD)
   ========================================================================= */

export const DUAL_N_BACK_LETTERS = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'] as const;

export const DUAL_N_BACK_LETTER_FREQ: Record<string, number> = {
  C: 261.63, // C4
  H: 293.66, // D4
  K: 329.63, // E4
  L: 392.0,  // G4
  Q: 440.0,  // A4
  R: 523.25, // C5
  S: 587.33, // D5
  T: 659.25, // E5
};

export interface DualNBackTrial {
  index: number;
  position: number; // 0..8 on 3x3 grid
  letter: string;
  freq: number;
  isPosMatch: boolean;
  isAudioMatch: boolean;
}

export function generateDualNBackSequence(nLevelInput: number, totalTrialsInput?: number): DualNBackTrial[] {
  const n = Math.max(1, Math.min(5, Math.round(nLevelInput || 2)));
  const totalTrials = Math.max(n + 10, totalTrialsInput || 18 + n);
  const trials: DualNBackTrial[] = [];

  for (let i = 0; i < totalTrials; i++) {
    let position = randInt(0, 8);
    let letter: string = pickOne(DUAL_N_BACK_LETTERS);

    if (i >= n) {
      const targetPos = trials[i - n].position;
      const targetLetter = trials[i - n].letter;
      const r = Math.random();

      // Balanced targets: ~12% dual match, ~22% pos only, ~22% audio only, ~44% non-match
      if (r < 0.12) {
        position = targetPos;
        letter = targetLetter;
      } else if (r < 0.34) {
        position = targetPos;
        while (letter === targetLetter) letter = pickOne(DUAL_N_BACK_LETTERS);
      } else if (r < 0.56) {
        letter = targetLetter;
        while (position === targetPos) position = randInt(0, 8);
      } else {
        if (position === targetPos) position = (targetPos + randInt(1, 8)) % 9;
        if (letter === targetLetter) {
          const others = DUAL_N_BACK_LETTERS.filter((c) => c !== targetLetter);
          letter = pickOne(others);
        }
      }
    }

    const isPosMatch = i >= n && position === trials[i - n].position;
    const isAudioMatch = i >= n && letter === trials[i - n].letter;

    trials.push({
      index: i,
      position,
      letter,
      freq: DUAL_N_BACK_LETTER_FREQ[letter] || 440,
      isPosMatch,
      isAudioMatch,
    });
  }

  // Guarantee at least 3 pos matches and 3 audio matches in playable window
  const playableStart = n;
  const ensureMinMatches = (kind: 'pos' | 'audio', minCount: number) => {
    let current = trials.filter((t, idx) => idx >= playableStart && (kind === 'pos' ? t.isPosMatch : t.isAudioMatch)).length;
    for (let i = playableStart; i < trials.length && current < minCount; i++) {
      const already = kind === 'pos' ? trials[i].isPosMatch : trials[i].isAudioMatch;
      if (!already && (i - playableStart) % 3 === 1) {
        if (kind === 'pos') {
          trials[i].position = trials[i - n].position;
          trials[i].isPosMatch = true;
        } else {
          trials[i].letter = trials[i - n].letter;
          trials[i].freq = DUAL_N_BACK_LETTER_FREQ[trials[i].letter] || 440;
          trials[i].isAudioMatch = true;
        }
        current++;
      }
    }
  };
  ensureMinMatches('pos', 3);
  ensureMinMatches('audio', 3);

  // Re-verify exact flags after any adjustment (in case changing i affected i+n)
  for (let i = 0; i < trials.length; i++) {
    trials[i].isPosMatch = i >= n && trials[i].position === trials[i - n].position;
    trials[i].isAudioMatch = i >= n && trials[i].letter === trials[i - n].letter;
  }

  return trials;
}

/* =========================================================================
   6. GENERATOR #3: STROOP SWITCH (XUNG ĐỘT MÀU-CHỮ & ỨC CHẾ)
   ========================================================================= */

export type StroopColorId = 'RED' | 'BLUE' | 'GREEN' | 'YELLOW';
export type StroopRule = 'INK_COLOR' | 'WORD_MEANING';

export const STROOP_COLORS: Array<{
  id: StroopColorId;
  label: string;
  hex: string;
  keyHint: string;
}> = [
  { id: 'RED', label: 'ĐỎ', hex: '#ef4444', keyHint: '1' },
  { id: 'BLUE', label: 'XANH DƯƠNG', hex: '#38bdf8', keyHint: '2' },
  { id: 'GREEN', label: 'XANH LÁ', hex: '#22c55e', keyHint: '3' },
  { id: 'YELLOW', label: 'VÀNG', hex: '#facc15', keyHint: '4' },
];

export interface StroopSwitchQuestion {
  id: string;
  rule: StroopRule;
  isSwitch: boolean;
  wordColorId: StroopColorId;
  wordText: string;
  inkColorId: StroopColorId;
  inkHex: string;
  correctColorId: StroopColorId;
}

export function generateStroopSwitchQuestion(
  levelInput: number,
  prevRule?: StroopRule,
  options?: { forceSingleRule?: boolean; switchProbOverride?: number }
): StroopSwitchQuestion {
  const level = Math.max(1, Math.min(10, Math.round(levelInput || 1)));
  let rule: StroopRule = 'INK_COLOR';

  if (options?.forceSingleRule) {
    rule = 'INK_COLOR';
  } else if (level <= 2) {
    rule = Math.random() < 0.85 ? 'INK_COLOR' : 'WORD_MEANING';
  } else {
    const switchProb = options?.switchProbOverride ?? (level >= 6 ? 0.62 : 0.5);
    if (prevRule) {
      rule = Math.random() < switchProb ? (prevRule === 'INK_COLOR' ? 'WORD_MEANING' : 'INK_COLOR') : prevRule;
    } else {
      rule = Math.random() < 0.5 ? 'INK_COLOR' : 'WORD_MEANING';
    }
  }

  const wordObj = pickOne(STROOP_COLORS);
  const incongruent = Math.random() < 0.85;
  const inkObj = incongruent
    ? pickOne(STROOP_COLORS.filter((c) => c.id !== wordObj.id))
    : wordObj;

  return {
    id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    rule,
    isSwitch: Boolean(prevRule && prevRule !== rule),
    wordColorId: wordObj.id,
    wordText: wordObj.label,
    inkColorId: inkObj.id,
    inkHex: inkObj.hex,
    correctColorId: rule === 'INK_COLOR' ? inkObj.id : wordObj.id,
  };
}

/* =========================================================================
   7. GENERATOR #4: TASK SWITCH (PHẢN XẠ CHUYỂN NGỮ CẢNH & SWITCH COST)
   ========================================================================= */

export type TaskSwitchRule = 'NUMBER_SIZE' | 'NUMBER_PARITY' | 'LETTER_VOWEL';

export interface TaskSwitchTrial {
  id: string;
  rule: TaskSwitchRule;
  zone: 'TOP' | 'BOTTOM';
  isSwitch: boolean;
  letter: string;
  number: number;
  ruleTitle: string;
  leftLabel: string;
  rightLabel: string;
  correctSide: 'LEFT' | 'RIGHT';
}

const TS_VOWELS = ['A', 'E', 'I', 'O', 'U'] as const;
const TS_CONSONANTS = ['B', 'C', 'D', 'K', 'M', 'R', 'T'] as const;
const TS_NUMBERS = [1, 2, 3, 4, 6, 7, 8, 9] as const;

export function generateTaskSwitchTrial(
  levelInput: number,
  prevRule?: TaskSwitchRule,
  options?: { switchProbOverride?: number }
): TaskSwitchTrial {
  const level = Math.max(1, Math.min(10, Math.round(levelInput || 1)));
  const pool: TaskSwitchRule[] =
    level >= 5
      ? ['NUMBER_SIZE', 'NUMBER_PARITY', 'LETTER_VOWEL']
      : level >= 3
      ? ['NUMBER_PARITY', 'LETTER_VOWEL']
      : ['NUMBER_SIZE', 'LETTER_VOWEL'];

  let rule: TaskSwitchRule;
  const switchProb = options?.switchProbOverride ?? (level >= 6 ? 0.62 : 0.52);
  if (prevRule && pool.includes(prevRule)) {
    if (Math.random() < switchProb) {
      rule = pickOne(pool.filter((r) => r !== prevRule));
    } else {
      rule = prevRule;
    }
  } else {
    rule = pickOne(pool);
  }

  const isVowel = Math.random() < 0.5;
  const letter = isVowel ? pickOne(TS_VOWELS) : pickOne(TS_CONSONANTS);
  const num = pickOne(TS_NUMBERS);

  let zone: 'TOP' | 'BOTTOM' = 'TOP';
  let ruleTitle = '';
  let leftLabel = '';
  let rightLabel = '';
  let correctSide: 'LEFT' | 'RIGHT' = 'LEFT';

  if (rule === 'NUMBER_SIZE') {
    zone = 'TOP';
    ruleTitle = 'LUẬT SỐ • SO VỚI 5';
    leftLabel = 'Nhỏ hơn 5';
    rightLabel = 'Lớn hơn 5';
    correctSide = num < 5 ? 'LEFT' : 'RIGHT';
  } else if (rule === 'NUMBER_PARITY') {
    zone = 'TOP';
    ruleTitle = 'LUẬT SỐ • CHẴN / LẺ';
    leftLabel = 'Số Chẵn';
    rightLabel = 'Số Lẻ';
    correctSide = num % 2 === 0 ? 'LEFT' : 'RIGHT';
  } else {
    zone = 'BOTTOM';
    ruleTitle = 'LUẬT CHỮ • NGUYÊN / PHỤ ÂM';
    leftLabel = 'Nguyên âm (A,E,I,O,U)';
    rightLabel = 'Phụ âm';
    correctSide = isVowel ? 'LEFT' : 'RIGHT';
  }

  return {
    id: `ts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    rule,
    zone,
    isSwitch: Boolean(prevRule && prevRule !== rule),
    letter,
    number: num,
    ruleTitle,
    leftLabel,
    rightLabel,
    correctSide,
  };
}

/* =========================================================================
   8. GENERATOR #5: LOGIC MATRIX & DEDUCTION (SUY LUẬN LOGIC & MẪU HÌNH)
   ========================================================================= */

export interface LogicPuzzleQuestion {
  id: string;
  familyLabel: string;
  prompt: string;
  matrixGrid?: Array<Array<string | number>>;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const VN_NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Huy', 'Linh', 'Minh', 'Nam', 'Phương', 'Tuấn'] as const;

function packStringChoices(correct: string, distractors: string[]): { options: string[]; correctIndex: number } {
  const unique = [correct];
  for (const d of distractors) {
    if (!unique.includes(d) && unique.length < 4) unique.push(d);
  }
  const shuffled = shuffleArray(unique);
  return {
    options: shuffled,
    correctIndex: shuffled.indexOf(correct),
  };
}

export function generateLogicPuzzle(levelInput: number): LogicPuzzleQuestion {
  const level = Math.max(1, Math.min(10, Math.round(levelInput || 1)));
  const id = `lg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const familyPool =
    level <= 2
      ? ['SEQUENCE', 'ORDERING', 'MATRIX', 'SYLLOGISM']
      : ['SEQUENCE', 'ORDERING', 'MATRIX', 'SYLLOGISM', 'RATIO_TRAP'];
  const family = pickOne(familyPool);

  // FAMILY 1: Number Sequence Patterns
  if (family === 'SEQUENCE') {
    const sub = level <= 2 ? randInt(0, 1) : randInt(0, 3);
    if (sub === 0) {
      // 2nd-order increasing step: +d, +(d+k), +(d+2k)...
      const start = randInt(2, 14);
      const d0 = randInt(2, 6);
      const dk = randInt(2, 4);
      const seq = [start];
      for (let i = 0; i < 4; i++) {
        seq.push(seq[i] + d0 + i * dk);
      }
      const next = seq[4] + d0 + 4 * dk;
      const choices = buildNumericDistractors(next, 3).map(String);
      return {
        id,
        familyLabel: 'Quy Luật Dãy Số',
        prompt: `Tìm số tiếp theo trong dãy:  ${seq.join(' ,  ')} ,  ?`,
        options: choices,
        correctIndex: choices.indexOf(String(next)),
        explanation: `Khoảng cách tăng dần đều +${dk}: +${d0}, +${d0 + dk}, +${d0 + 2 * dk}, +${d0 + 3 * dk} → bước tiếp là +${d0 + 4 * dk}, nên ${seq[4]} + ${d0 + 4 * dk} = ${next}.`,
      };
    }
    if (sub === 1) {
      // Multiply + offset: x2 + k
      const a0 = randInt(2, 6);
      const k = pickOne([-1, 1, 2, 3]);
      const seq = [a0];
      for (let i = 0; i < 3; i++) {
        seq.push(seq[i] * 2 + k);
      }
      const next = seq[3] * 2 + k;
      const choices = buildNumericDistractors(next, 3).map(String);
      return {
        id,
        familyLabel: 'Quy Luật Dãy Số',
        prompt: `Tìm số tiếp theo:  ${seq.join(' ,  ')} ,  ?`,
        options: choices,
        correctIndex: choices.indexOf(String(next)),
        explanation: `Mỗi số bằng số trước × 2 ${k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`} → ${seq[3]} × 2 ${k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`} = ${next}.`,
      };
    }
    if (sub === 2) {
      // Interleaved 2 streams
      const a0 = randInt(4, 15);
      const da = randInt(3, 7);
      const b0 = randInt(30, 60);
      const db = randInt(3, 6);
      const seq = [a0, b0, a0 + da, b0 - db, a0 + 2 * da, b0 - 2 * db];
      const next = a0 + 3 * da;
      const choices = buildNumericDistractors(next, 3).map(String);
      return {
        id,
        familyLabel: 'Dãy Đan Xen 2 Luồng',
        prompt: `Tìm số tiếp theo:  ${seq.join(' ,  ')} ,  ?`,
        options: choices,
        correctIndex: choices.indexOf(String(next)),
        explanation: `Dãy gồm 2 luồng xen kẽ: vị trí lẻ (${a0}, ${a0 + da}, ${a0 + 2 * da} → +${da}) và vị trí chẵn (${b0}, ${b0 - db}, ${b0 - 2 * db} → −${db}). Số thứ 7 thuộc luồng lẻ = ${a0 + 2 * da} + ${da} = ${next}.`,
      };
    }
    // Sub 3: Fibonacci-like sum of previous 2
    const f0 = randInt(2, 8);
    const f1 = randInt(3, 11);
    const seq = [f0, f1, f0 + f1, f0 + 2 * f1, 2 * f0 + 3 * f1];
    const next = seq[3] + seq[4];
    const choices = buildNumericDistractors(next, 3).map(String);
    return {
      id,
      familyLabel: 'Dãy Cộng Dồn',
      prompt: `Tìm số tiếp theo:  ${seq.join(' ,  ')} ,  ?`,
      options: choices,
      correctIndex: choices.indexOf(String(next)),
      explanation: `Mỗi số từ vị trí thứ 3 bằng tổng 2 số ngay trước nó: ${seq[3]} + ${seq[4]} = ${next}.`,
    };
  }

  // FAMILY 2: Constraint Ordering
  if (family === 'ORDERING') {
    const people = shuffleArray(VN_NAMES).slice(0, 4); // ordered highest -> lowest: [0] > [1] > [2] > [3]
    const attr = pickOne([
      { higher: 'cao hơn', lower: 'thấp hơn', askTop: 'cao nhất', askSecond: 'cao thứ 2', askThird: 'cao thứ 3', askBottom: 'thấp nhất' },
      { higher: 'chạy nhanh hơn', lower: 'chạy chậm hơn', askTop: 'nhanh nhất', askSecond: 'nhanh thứ 2', askThird: 'nhanh thứ 3', askBottom: 'chậm nhất' },
      { higher: 'điểm cao hơn', lower: 'điểm thấp hơn', askTop: 'điểm cao nhất', askSecond: 'điểm cao thứ 2', askThird: 'điểm cao thứ 3', askBottom: 'điểm thấp nhất' },
    ]);
    const clues = shuffleArray([
      `${people[1]} ${attr.lower} ${people[0]}`,
      `${people[2]} ${attr.higher} ${people[3]}`,
      `${people[1]} ${attr.higher} ${people[2]}`,
    ]);
    const targetIdx = pickOne([0, 1, 2, 3]);
    const askLabel = [attr.askTop, attr.askSecond, attr.askThird, attr.askBottom][targetIdx];
    const { options, correctIndex } = packStringChoices(
      people[targetIdx],
      people.filter((_, i) => i !== targetIdx)
    );
    return {
      id,
      familyLabel: 'Xếp Thứ Tự Ràng Buộc',
      prompt: `Biết: ${clues[0]}; ${clues[1]}; ${clues[2]}. Hỏi ai là người ${askLabel}?`,
      options,
      correctIndex,
      explanation: `Ghép chuỗi thứ tự từ lớn đến nhỏ: ${people[0]} > ${people[1]} > ${people[2]} > ${people[3]} → người ${askLabel} là ${people[targetIdx]}.`,
    };
  }

  // FAMILY 3: Raven Number Matrix (3x3)
  if (family === 'MATRIX') {
    const mode = randInt(0, 2);
    if (mode === 0) {
      // Row sum: col1 + col2 = col3
      const rows = [0, 1, 2].map(() => {
        const a = randInt(5, 18 + level * 2);
        const b = randInt(4, 16 + level * 2);
        return [a, b, a + b];
      });
      const ans = rows[2][2];
      const grid: Array<Array<string | number>> = [
        [rows[0][0], rows[0][1], rows[0][2]],
        [rows[1][0], rows[1][1], rows[1][2]],
        [rows[2][0], rows[2][1], '?'],
      ];
      const choices = buildNumericDistractors(ans, 3).map(String);
      return {
        id,
        familyLabel: 'Ma Trận Số 3×3',
        prompt: 'Tìm quy luật theo từng hàng và điền số vào ô "?"',
        matrixGrid: grid,
        options: choices,
        correctIndex: choices.indexOf(String(ans)),
        explanation: `Mỗi hàng có Cột 1 + Cột 2 = Cột 3. Hàng cuối: ${rows[2][0]} + ${rows[2][1]} = ${ans}.`,
      };
    }
    if (mode === 1) {
      // Row formula: col1 * col2 + k = col3
      const k = randInt(1, 5);
      const rows = [0, 1, 2].map(() => {
        const a = randInt(2, 7);
        const b = randInt(2, 6);
        return [a, b, a * b + k];
      });
      const ans = rows[2][2];
      const grid: Array<Array<string | number>> = [
        [rows[0][0], rows[0][1], rows[0][2]],
        [rows[1][0], rows[1][1], rows[1][2]],
        [rows[2][0], rows[2][1], '?'],
      ];
      const choices = buildNumericDistractors(ans, 3).map(String);
      return {
        id,
        familyLabel: 'Ma Trận Số 3×3',
        prompt: 'Phát hiện quy luật ẩn trong bảng 3×3 để tìm ô "?"',
        matrixGrid: grid,
        options: choices,
        correctIndex: choices.indexOf(String(ans)),
        explanation: `Mỗi hàng: (Cột 1 × Cột 2) + ${k} = Cột 3. Hàng cuối: (${rows[2][0]} × ${rows[2][1]}) + ${k} = ${ans}.`,
      };
    }
    // Mode 2: Column arithmetic progression
    const c1 = randInt(3, 10);
    const c2 = randInt(6, 15);
    const c3 = randInt(10, 22);
    const d1 = randInt(2, 5);
    const d2 = randInt(3, 6);
    const d3 = randInt(4, 7);
    const ans = c3 + 2 * d3;
    const grid: Array<Array<string | number>> = [
      [c1, c2, c3],
      [c1 + d1, c2 + d2, c3 + d3],
      [c1 + 2 * d1, c2 + 2 * d2, '?'],
    ];
    const choices = buildNumericDistractors(ans, 3).map(String);
    return {
      id,
      familyLabel: 'Ma Trận Số 3×3',
      prompt: 'Quan sát quy luật theo cột dọc và tìm giá trị ô "?"',
      matrixGrid: grid,
      options: choices,
      correctIndex: choices.indexOf(String(ans)),
      explanation: `Mỗi cột tăng đều từ trên xuống: Cột 3 tăng +${d3} mỗi hàng (${c3} → ${c3 + d3} → ${ans}).`,
    };
  }

  // FAMILY 4: Conditional Logic & Syllogisms (Anti-Fallacy Training)
  if (family === 'SYLLOGISM') {
    const scenarios = [
      () => {
        const { options, correctIndex } = packStringChoices(
          'Hôm nay chắc chắn KHÔNG mưa',
          [
            'Hôm nay chắc chắn có mưa',
            'Sân ướt nên chắc chắn trời mưa',
            'Không thể kết luận gì về trời mưa',
          ]
        );
        return {
          prompt: 'Giả thiết đúng: "Nếu trời mưa thì sân ướt." Thực tế quan sát thấy: "Sân KHÔNG ướt." Kết luận nào CHẮC CHẮN đúng?',
          options,
          correctIndex,
          explanation: 'Áp dụng luật Phản đảo (Modus Tollens): Nếu A → B mà không có B, thì chắc chắn không có A (trời không mưa).',
        };
      },
      () => {
        const { options, correctIndex } = packStringChoices(
          'Chưa chắc hệ thống đã mất điện (có thể nguyên nhân khác)',
          [
            'Hệ thống chắc chắn đã mất điện',
            'Hệ thống chắc chắn không mất điện',
            'Đèn báo không liên quan đến nguồn điện',
          ]
        );
        return {
          prompt: 'Giả thiết đúng: "Nếu mất điện thì đèn báo đỏ sẽ bật." Thực tế thấy: "Đèn báo đỏ đang bật." Kết luận chuẩn xác nhất là gì?',
          options,
          correctIndex,
          explanation: 'Cẩn thận bẫy khẳng định hệ quả! A → B và thấy B KHÔNG suy ngược ra chắc chắn A (đèn đỏ có thể bật vì lỗi quá nhiệt hoặc cảm biến).',
        };
      },
      () => {
        const { options, correctIndex } = packStringChoices(
          'Không có Alpha nào là Gamma',
          [
            'Một số Alpha là Gamma',
            'Mọi Beta đều là Alpha',
            'Mọi Gamma đều là Alpha',
          ]
        );
        return {
          prompt: 'Cho 2 tiền đề: (1) Mọi Alpha đều là Beta. (2) Không có Beta nào là Gamma. Suy luận nào CHẮC CHẮN đúng?',
          options,
          correctIndex,
          explanation: 'Vì tập Alpha nằm hoàn toàn trong Beta, mà Beta hoàn toàn tách rời Gamma, nên Alpha và Gamma không có bất kỳ phần tử chung nào.',
        };
      },
      () => {
        const { options, correctIndex } = packStringChoices(
          'Chưa chắc người đó ở nhóm B (có thể không trùng phần giao)',
          [
            'Người đó chắc chắn thuộc nhóm B',
            'Người đó chắc chắn không thuộc nhóm B',
            'Mọi người nhóm A đều thuộc nhóm B',
          ]
        );
        return {
          prompt: 'Cho biết: "Một số thành viên nhóm A thuộc nhóm B." Minh là thành viên nhóm A. Hỏi có kết luận được Minh thuộc nhóm B không?',
          options,
          correctIndex,
          explanation: '"Một số" chỉ đảm bảo tồn tại ít nhất 1 phần tử giao nhau, không đồng nghĩa mọi phần tử nhóm A (như Minh) đều nằm trong B.',
        };
      },
      () => {
        const { options, correctIndex } = packStringChoices(
          'Hồ sơ đó chắc chắn KHÔNG phải bản đã duyệt',
          [
            'Hồ sơ đó đã được duyệt một nửa',
            'Mọi hồ sơ có dấu đỏ đều đã duyệt',
            'Không đủ dữ kiện để kết luận',
          ]
        );
        return {
          prompt: 'Quy định: "Mọi hồ sơ đã duyệt đều có con dấu đỏ." Bạn cầm một hồ sơ KHÔNG có con dấu đỏ. Suy ra điều gì?',
          options,
          correctIndex,
          explanation: 'Phản đảo của "Đã duyệt → Có dấu đỏ" là "Không có dấu đỏ → Chưa duyệt". Kết luận chắc chắn 100%.',
        };
      },
    ];
    const picked = pickOne(scenarios)();
    return {
      id,
      familyLabel: 'Logic & Chống Ngụy Biện',
      ...picked,
    };
  }

  // FAMILY 5: Ratio & Real-World Intuition Traps
  const trapType = randInt(0, 2);
  if (trapType === 0) {
    // Classic machine-rate scaling
    const machines1 = pickOne([3, 4, 5]);
    const mins1 = pickOne([4, 5, 6]);
    const itemsPerMachineMin = pickOne([1, 2]);
    const items1 = machines1 * mins1 * itemsPerMachineMin;
    const machines2 = machines1 * 2;
    const mins2 = mins1 * 2;
    const ans = machines2 * mins2 * itemsPerMachineMin;
    const choices = buildNumericDistractors(ans, 3).map((n) => `${n} sản phẩm`);
    return {
      id,
      familyLabel: 'Tư Duy Tỷ Lệ Thực Chiến',
      prompt: `${machines1} máy chạy cùng lúc tạo ra ${items1} sản phẩm trong ${mins1} phút. Hỏi ${machines2} máy chạy trong ${mins2} phút tạo ra bao nhiêu sản phẩm?`,
      options: choices,
      correctIndex: choices.indexOf(`${ans} sản phẩm`),
      explanation: `Tăng gấp 2 số máy (×2) VÀ tăng gấp 2 thời gian (×2) → tổng sản lượng tăng ×4 lần: ${items1} × 4 = ${ans} sản phẩm!`,
    };
  }
  if (trapType === 1) {
    // Asymmetric percentage up then down
    const pct = pickOne([10, 20, 25, 50]);
    const base = 100;
    const afterUp = base * (1 + pct / 100);
    const afterDown = Math.round(afterUp * (1 - pct / 100) * 100) / 100;
    const lossPct = Math.round((100 - afterDown) * 100) / 100;
    const correct = `Giảm ${lossPct}% so với ban đầu`;
    const { options, correctIndex } = packStringChoices(correct, [
      'Bằng đúng giá ban đầu (0% thay đổi)',
      `Tăng ${lossPct}% so với ban đầu`,
      `Giảm ${pct}% so với ban đầu`,
    ]);
    return {
      id,
      familyLabel: 'Bẫy Phần Trăm',
      prompt: `Một món hàng tăng giá ${pct}%, sau đó giảm giá ${pct}% trên mức giá mới. Giá cuối cùng so với ban đầu thế nào?`,
      options,
      correctIndex,
      explanation: `Lấy gốc 100: tăng ${pct}% thành ${afterUp}, sau đó giảm ${pct}% của ${afterUp} còn ${afterDown} → thực tế giảm ${lossPct}% (luôn bị lỗ theo công thức −p²/100)!`,
    };
  }
  // Trap 2: Classic speed / distance / meeting time
  const v1 = pickOne([30, 40, 50]);
  const v2 = pickOne([40, 50, 60]);
  const hours = pickOne([2, 3, 4]);
  const dist = (v1 + v2) * hours;
  const choices = buildNumericDistractors(hours, 3).map((n) => `${n} giờ`);
  return {
    id,
    familyLabel: 'Suy Luận Chuyển Động',
    prompt: `Hai xe cách nhau ${dist} km đi ngược chiều gặp nhau với vận tốc ${v1} km/h và ${v2} km/h. Sau bao lâu 2 xe gặp nhau?`,
    options: choices,
    correctIndex: choices.indexOf(`${hours} giờ`),
    explanation: `Tổng vận tốc tiếp cận = ${v1} + ${v2} = ${v1 + v2} km/h → thời gian gặp nhau = ${dist} ÷ ${v1 + v2} = ${hours} giờ.`,
  };
}

/* =========================================================================
   9. GENERATOR #6: MEMORY SPAN (CORSI SPATIAL MATRIX + REVERSE DIGIT SPAN)
   ========================================================================= */

export type MemoryChallengeMode = 'SPATIAL' | 'REVERSE_DIGITS';

export interface SpatialMemoryChallenge {
  id: string;
  mode: 'SPATIAL';
  gridSize: number; // 3, 4, or 5
  targets: number[]; // unique cell indices
  flashMs: number;
}

export interface ReverseDigitChallenge {
  id: string;
  mode: 'REVERSE_DIGITS';
  digits: string; // e.g. "4829"
  reversedAnswer: string; // e.g. "9284"
  showMs: number;
}

export type MemorySpanChallenge = SpatialMemoryChallenge | ReverseDigitChallenge;

export function generateMemorySpanChallenge(
  levelInput: number,
  forcedMode?: MemoryChallengeMode,
  options?: { flashScale?: number; spanOffset?: number }
): MemorySpanChallenge {
  const level = Math.max(1, Math.min(10, Math.round(levelInput || 1)));
  const flashScale = options?.flashScale ?? 1;
  const spanOffset = options?.spanOffset ?? 0;
  const mode: MemoryChallengeMode = forcedMode || (Math.random() < 0.55 ? 'SPATIAL' : 'REVERSE_DIGITS');
  const id = `ms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (mode === 'SPATIAL') {
    const gridSize = level <= 2 ? 3 : level <= 6 ? 4 : 5;
    const totalCells = gridSize * gridSize;
    const targetCount = Math.max(
      3,
      Math.min(
        Math.floor(totalCells * 0.52),
        (level <= 2 ? 3 + (level - 1) : level <= 6 ? 4 + (level - 2) : 6 + (level - 6)) + spanOffset
      )
    );
    const allCells = Array.from({ length: totalCells }, (_, i) => i);
    const targets = shuffleArray(allCells).slice(0, targetCount).sort((a, b) => a - b);
    const baseFlashMs = Math.max(1100, 1750 - level * 55);
    const flashMs = Math.round(Math.max(950, baseFlashMs * flashScale));
    return {
      id,
      mode: 'SPATIAL',
      gridSize,
      targets,
      flashMs,
    };
  }

  // Reverse Digit Span: 3..8 digits (starts gentler at 3-4 digits on EASY!)
  const spanLen = Math.min(8, Math.max(3, 3 + Math.ceil(level * 0.55) + spanOffset));
  const digitsArr: number[] = [];
  for (let i = 0; i < spanLen; i++) {
    let d = randInt(0, 9);
    // Avoid 3 identical consecutive digits
    if (i >= 2 && digitsArr[i - 1] === d && digitsArr[i - 2] === d) {
      d = (d + randInt(1, 9)) % 10;
    }
    digitsArr.push(d);
  }
  const digits = digitsArr.join('');
  const baseShowMs = Math.max(1800, spanLen * 580);
  return {
    id,
    mode: 'REVERSE_DIGITS',
    digits,
    reversedAnswer: digitsArr.slice().reverse().join(''),
    showMs: Math.round(Math.max(1600, baseShowMs * flashScale)),
  };
}

/* =========================================================================
   10. ADAPTIVE LEVELING, SESSION RECORDING & 5-PILLAR BRAIN ANALYTICS
   ========================================================================= */

export function evaluateAdaptiveLevelChange(
  drillId: BrainDrillId,
  currentLevel: number,
  accuracyPct: number,
  avgReactionMs: number,
  totalCount: number
): { nextLevel: number; delta: -1 | 0 | 1; reason: string } {
  const maxLvl = BRAIN_DRILLS_META[drillId].maxLevel;

  if (drillId === 'DUAL_N_BACK') {
    if (totalCount < 8) {
      return { nextLevel: currentLevel, delta: 0, reason: 'Chưa đủ số lượt tối thiểu để đổi mức N.' };
    }
    if (accuracyPct >= 80 && currentLevel < maxLvl) {
      return {
        nextLevel: currentLevel + 1,
        delta: 1,
        reason: `Đạt ${accuracyPct}% (≥80%) — Não đã làm chủ ${currentLevel}-Back, thăng cấp lên ${currentLevel + 1}-Back!`,
      };
    }
    if (accuracyPct < 50 && currentLevel > 1) {
      return {
        nextLevel: currentLevel - 1,
        delta: -1,
        reason: `Độ chính xác ${accuracyPct}% (<50%) — Hạ nhẹ về ${currentLevel - 1}-Back để vào vùng Flow tối ưu.`,
      };
    }
    return {
      nextLevel: currentLevel,
      delta: 0,
      reason: `Giữ mức ${currentLevel}-Back — đang đúng vùng rèn luyện tối ưu (50–79%).`,
    };
  }

  const minTrials =
    drillId === 'MEMORY_SPAN'
      ? 3
      : drillId === 'DETECTIVE_CASE'
      ? 3
      : drillId === 'LOGIC_MATRIX'
      ? 4
      : 8;
  if (totalCount < minTrials) {
    return { nextLevel: currentLevel, delta: 0, reason: 'Hoàn thành thêm câu để hệ thống đánh giá thăng cấp.' };
  }

  const speedCeilingMs =
    drillId === 'SPEED_MATH'
      ? 5200
      : drillId === 'STROOP_SWITCH' || drillId === 'TASK_SWITCH'
      ? 1850
      : drillId === 'DETECTIVE_CASE'
      ? 45000
      : 16000;

  if (
    accuracyPct >= (drillId === 'DETECTIVE_CASE' ? 80 : 85) &&
    (avgReactionMs <= speedCeilingMs || drillId === 'MEMORY_SPAN' || drillId === 'DETECTIVE_CASE') &&
    currentLevel < maxLvl
  ) {
    return {
      nextLevel: currentLevel + 1,
      delta: 1,
      reason: `Xuất sắc (${accuracyPct}%${avgReactionMs > 0 ? ` • ${Math.round(avgReactionMs / (drillId === 'DETECTIVE_CASE' ? 1000 : 1))}${drillId === 'DETECTIVE_CASE' ? 's/vụ' : 'ms'}` : ''}) — Mở khóa ${BRAIN_DRILLS_META[drillId].levelLabelPrefix}${currentLevel + 1}!`,
    };
  }
  if (accuracyPct < 55 && currentLevel > 1) {
    return {
      nextLevel: currentLevel - 1,
      delta: -1,
      reason: `Độ chính xác ${accuracyPct}% — Tự động điều chỉnh về Lv.${currentLevel - 1} để củng cố nền tảng.`,
    };
  }
  return {
    nextLevel: currentLevel,
    delta: 0,
    reason: `Giữ vững Lv.${currentLevel} — tiếp tục rèn tốc độ để vượt mốc 85% & thăng cấp!`,
  };
}

export interface RecordBrainSessionInput {
  date: string;
  drillId: BrainDrillId;
  difficultyTier?: BrainDifficultyTier;
  isDailyCircuit?: boolean;
  durationSecs: number;
  score: number;
  accuracyPct: number;
  avgReactionMs: number;
  switchCostMs?: number | null;
  correctCount: number;
  totalCount: number;
  maxCombo: number;
  markDailyCircuitComplete?: boolean;
  newlySolvedCaseIds?: string[];
}

export function recordBrainSession(
  prevData: BrainHubData,
  input: RecordBrainSessionInput
): {
  nextData: BrainHubData;
  sessionRecord: BrainTrainingSessionRecord;
  levelDelta: -1 | 0 | 1;
  levelReason: string;
} {
  const prevProgress = prevData.drillProgress[input.drillId] || createDefaultDrillProgress(input.drillId);
  const acc = Math.max(0, Math.min(100, Math.round(input.accuracyPct)));
  const avgMs = Math.max(0, Math.round(input.avgReactionMs));
  const { nextLevel, delta, reason } = evaluateAdaptiveLevelChange(
    input.drillId,
    prevProgress.level,
    acc,
    avgMs,
    input.totalCount
  );

  const now = Date.now();
  const sessionRecord: BrainTrainingSessionRecord = {
    id: `br-${now}-${Math.random().toString(36).slice(2, 6)}`,
    date: input.date,
    drillId: input.drillId,
    difficultyTier: input.difficultyTier,
    isDailyCircuit: input.isDailyCircuit,
    durationSecs: Math.max(1, Math.round(input.durationSecs)),
    score: Math.max(0, Math.round(input.score)),
    accuracyPct: acc,
    avgReactionMs: avgMs,
    switchCostMs:
      typeof input.switchCostMs === 'number' && Number.isFinite(input.switchCostMs)
        ? Math.round(input.switchCostMs)
        : null,
    levelBefore: prevProgress.level,
    levelAfter: nextLevel,
    correctCount: Math.max(0, Math.round(input.correctCount)),
    totalCount: Math.max(0, Math.round(input.totalCount)),
    maxCombo: Math.max(0, Math.round(input.maxCombo)),
    nBackLevel: input.drillId === 'DUAL_N_BACK' ? prevProgress.level : undefined,
    loggedAt: now,
  };

  const xpGain = Math.max(10, Math.round(input.score * 0.25 + acc * 0.5 + input.correctCount * 4));

  const nextBestReaction =
    avgMs > 0 && input.correctCount >= 3
      ? prevProgress.bestAvgReactionMs === null
        ? avgMs
        : Math.min(prevProgress.bestAvgReactionMs, avgMs)
      : prevProgress.bestAvgReactionMs;

  const nextBestSwitchCost =
    typeof sessionRecord.switchCostMs === 'number' && input.totalCount >= 8
      ? prevProgress.bestSwitchCostMs == null
        ? sessionRecord.switchCostMs
        : Math.min(prevProgress.bestSwitchCostMs, sessionRecord.switchCostMs)
      : prevProgress.bestSwitchCostMs ?? null;

  const nextProgress: BrainDrillProgress = {
    level: nextLevel,
    xp: prevProgress.xp + xpGain,
    bestScore: Math.max(prevProgress.bestScore, sessionRecord.score),
    bestAccuracyPct: Math.max(prevProgress.bestAccuracyPct, acc),
    bestAvgReactionMs: nextBestReaction,
    bestSwitchCostMs: nextBestSwitchCost,
    sessionsCount: prevProgress.sessionsCount + 1,
    lastPlayedDate: input.date,
  };

  const nextCircuitDates =
    input.markDailyCircuitComplete && !prevData.dailyCircuitCompletedDates.includes(input.date)
      ? [input.date, ...prevData.dailyCircuitCompletedDates]
      : prevData.dailyCircuitCompletedDates;

  const nextSolvedCases =
    Array.isArray(input.newlySolvedCaseIds) && input.newlySolvedCaseIds.length > 0
      ? Array.from(new Set([...(prevData.solvedDetectiveCaseIds || []), ...input.newlySolvedCaseIds])).slice(0, 300)
      : prevData.solvedDetectiveCaseIds || [];

  const nextData: BrainHubData = {
    ...prevData,
    drillProgress: {
      ...prevData.drillProgress,
      [input.drillId]: nextProgress,
    },
    sessions: [sessionRecord, ...prevData.sessions].slice(0, 600),
    dailyCircuitCompletedDates: nextCircuitDates,
    solvedDetectiveCaseIds: nextSolvedCases,
  };

  return {
    nextData,
    sessionRecord,
    levelDelta: delta,
    levelReason: reason,
  };
}

export interface BrainProfileStats {
  brainIndex: number; // 0..1000
  rankTitle: string;
  rankBadge: string;
  rankColor: string;
  pillarScores: Record<BrainPillarId, number>; // 0..100
  streakDays: number;
  todaySessionsCount: number;
  todayMinutes: number;
  dailyCircuitDoneToday: boolean;
  totalSessions: number;
  totalMinutesAllTime: number;
  recentAvgReactionMs: number | null;
  recentAvgSwitchCostMs: number | null;
  weakestPillar: BrainPillarId;
  recommendedDrillId: BrainDrillId;
  recommendationText: string;
}

function computeDrillMasteryScore(drillId: BrainDrillId, data: BrainHubData): number {
  const prog = data.drillProgress[drillId];
  if (!prog || prog.sessionsCount === 0) return 15; // Baseline untrained floor

  const maxLvl = BRAIN_DRILLS_META[drillId].maxLevel;
  const levelFactor = (prog.level / maxLvl) * 52; // up to 52 pts from adaptive tier

  const recentSessions = data.sessions.filter((s) => s.drillId === drillId).slice(0, 8);
  const avgAcc =
    recentSessions.length > 0
      ? recentSessions.reduce((sum, s) => sum + s.accuracyPct, 0) / recentSessions.length
      : prog.bestAccuracyPct;
  const accFactor = (avgAcc / 100) * 33; // up to 33 pts from accuracy

  const volumeBonus = Math.min(15, prog.sessionsCount * 2.5); // up to 15 pts from consistency
  return Math.max(15, Math.min(100, Math.round(levelFactor + accFactor + volumeBonus)));
}

export function computeBrainProfileStats(data: BrainHubData, todayStr: string): BrainProfileStats {
  const detectiveScore = computeDrillMasteryScore('DETECTIVE_CASE', data);
  const mathScore = computeDrillMasteryScore('SPEED_MATH', data);
  const nbackScore = computeDrillMasteryScore('DUAL_N_BACK', data);
  const stroopScore = computeDrillMasteryScore('STROOP_SWITCH', data);
  const switchScore = computeDrillMasteryScore('TASK_SWITCH', data);
  const logicScore = computeDrillMasteryScore('LOGIC_MATRIX', data);
  const memoryScore = computeDrillMasteryScore('MEMORY_SPAN', data);

  const pillarScores: Record<BrainPillarId, number> = {
    ARITHMETIC: mathScore,
    WORKING_MEMORY: Math.round(nbackScore * 0.65 + memoryScore * 0.35),
    INHIBITION: stroopScore,
    LOGIC: Math.round(logicScore * 0.5 + detectiveScore * 0.5),
    AGILITY: Math.round(switchScore * 0.58 + memoryScore * 0.22 + detectiveScore * 0.2),
  };

  const avgPillar =
    (pillarScores.ARITHMETIC +
      pillarScores.WORKING_MEMORY +
      pillarScores.INHIBITION +
      pillarScores.LOGIC +
      pillarScores.AGILITY) /
    5;

  const brainIndex = Math.round(avgPillar * 10);

  let rankTitle = 'Khởi Động Não Bộ';
  let rankBadge = '🌱';
  let rankColor = '#94a3b8';
  if (brainIndex >= 850) {
    rankTitle = 'Bậc Thầy Tư Duy Siêu Tốc';
    rankBadge = '👑';
    rankColor = '#facc15';
  } else if (brainIndex >= 720) {
    rankTitle = 'Não Bộ Siêu Phản Xạ';
    rankBadge = '⚡';
    rankColor = '#38bdf8';
  } else if (brainIndex >= 580) {
    rankTitle = 'Tư Duy Sắc Bén';
    rankBadge = '🔥';
    rankColor = '#10b981';
  } else if (brainIndex >= 420) {
    rankTitle = 'Nhạy Bén & Chủ Động';
    rankBadge = '🧭';
    rankColor = '#a78bfa';
  } else if (brainIndex >= 260) {
    rankTitle = 'Đang Đánh Thức Não';
    rankBadge = '✨';
    rankColor = '#2dd4bf';
  }

  // Training streak (consecutive days with >= 1 session, counting from today or yesterday)
  const activeDates = new Set(data.sessions.map((s) => s.date));
  data.dailyCircuitCompletedDates.forEach((d) => activeDates.add(d));

  let streakDays = 0;
  let cursor = activeDates.has(todayStr) ? todayStr : shiftDateStr(todayStr, -1);
  while (activeDates.has(cursor)) {
    streakDays++;
    cursor = shiftDateStr(cursor, -1);
    if (streakDays > 3650) break;
  }

  const todaySessions = data.sessions.filter((s) => s.date === todayStr);
  const todaySecs = todaySessions.reduce((sum, s) => sum + s.durationSecs, 0);
  const totalSecsAll = data.sessions.reduce((sum, s) => sum + s.durationSecs, 0);

  // Recent avg reaction ms (fast reaction drills: MATH, STROOP, TASK_SWITCH)
  const reactionSamples = data.sessions
    .filter(
      (s) =>
        (s.drillId === 'SPEED_MATH' || s.drillId === 'STROOP_SWITCH' || s.drillId === 'TASK_SWITCH') &&
        s.avgReactionMs > 0
    )
    .slice(0, 12);
  const recentAvgReactionMs =
    reactionSamples.length > 0
      ? Math.round(reactionSamples.reduce((s, r) => s + r.avgReactionMs, 0) / reactionSamples.length)
      : null;

  const switchSamples = data.sessions
    .filter((s) => typeof s.switchCostMs === 'number' && Number.isFinite(s.switchCostMs))
    .slice(0, 12);
  const recentAvgSwitchCostMs =
    switchSamples.length > 0
      ? Math.round(switchSamples.reduce((s, r) => s + (r.switchCostMs || 0), 0) / switchSamples.length)
      : null;

  // Find weakest pillar & recommended drill
  let weakestPillar: BrainPillarId = 'ARITHMETIC';
  let minPillarVal = Infinity;
  for (const pid of BRAIN_PILLARS_ORDER) {
    if (pillarScores[pid] < minPillarVal) {
      minPillarVal = pillarScores[pid];
      weakestPillar = pid;
    }
  }

  const pillarToDrill: Record<BrainPillarId, BrainDrillId> = {
    ARITHMETIC: 'SPEED_MATH',
    WORKING_MEMORY:
      data.drillProgress.DUAL_N_BACK.sessionsCount <= data.drillProgress.MEMORY_SPAN.sessionsCount
        ? 'DUAL_N_BACK'
        : 'MEMORY_SPAN',
    INHIBITION: 'STROOP_SWITCH',
    LOGIC:
      data.drillProgress.DETECTIVE_CASE.sessionsCount <= data.drillProgress.LOGIC_MATRIX.sessionsCount
        ? 'DETECTIVE_CASE'
        : 'LOGIC_MATRIX',
    AGILITY: 'TASK_SWITCH',
  };

  // Prefer any drill never played today if user has 0 sessions today
  const unplayedDrill = BRAIN_DRILL_IDS.find((id) => data.drillProgress[id].sessionsCount === 0);
  const recommendedDrillId = unplayedDrill || pillarToDrill[weakestPillar];
  const recMeta = BRAIN_DRILLS_META[recommendedDrillId];

  const recommendationText =
    data.sessions.length === 0
      ? 'Bắt đầu với bài Khởi Động Não 3 Phút hoặc Tính Nhẩm Siêu Tốc để đo tốc độ nảy số ban đầu!'
      : unplayedDrill
      ? `Bạn chưa thử "${recMeta.title}" — tập 1 phiên 60s để mở khóa đầy đủ biểu đồ Radar 5 trụ cột!`
      : `Trụ cột cần kéo mạnh nhất là "${BRAIN_PILLARS_META[weakestPillar].label}" (${pillarScores[weakestPillar]}/100) → nên tập "${recMeta.title}" hôm nay.`;

  return {
    brainIndex,
    rankTitle,
    rankBadge,
    rankColor,
    pillarScores,
    streakDays,
    todaySessionsCount: todaySessions.length,
    todayMinutes: Math.round((todaySecs / 60) * 10) / 10,
    dailyCircuitDoneToday: data.dailyCircuitCompletedDates.includes(todayStr),
    totalSessions: data.sessions.length,
    totalMinutesAllTime: Math.round(totalSecsAll / 60),
    recentAvgReactionMs,
    recentAvgSwitchCostMs,
    weakestPillar,
    recommendedDrillId,
    recommendationText,
  };
}

/* =========================================================================
   11. KHOA HỌC NÃO BỘ & BÍ KÍP NẢY SỐ NHANH (SCIENCE LAB CONTENT)
   ========================================================================= */

export interface MentalMathTrick {
  id: string;
  title: string;
  formula: string;
  example: string;
  whyFast: string;
}

export const MENTAL_MATH_TRICKS: MentalMathTrick[] = [
  {
    id: 'left-to-right',
    title: '1. Tính Từ Trái Sang Phải (Bỏ thói quen trường học)',
    formula: 'Cộng hàng chục trước → rồi cộng hàng đơn vị',
    example: '48 + 37 = (48 + 30) + 7 = 78 + 7 = 85',
    whyFast: 'Giảm một nửa gánh nặng bộ nhớ tạm (không phải nhớ số "viết 5 nhớ 1" từ phải sang trái).',
  },
  {
    id: 'compensation',
    title: '2. Làm Tròn Bù (Compensation)',
    formula: 'Biến số lẻ thành tròn chục rồi cộng/trừ bù phần dư',
    example: '83 − 29 = 83 − 30 + 1 = 54  |  67 + 49 = 67 + 50 − 1 = 116',
    whyFast: 'Não xử lý phép trừ bội số của 10 nhanh gấp 4 lần trừ có mượn thông thường.',
  },
  {
    id: 'distributive-mult',
    title: '3. Nhân Phân Phối Tách Chục',
    formula: 'ab × c = (a0 × c) + (b × c)',
    example: '37 × 6 = (30×6) + (7×6) = 180 + 42 = 222',
    whyFast: 'Đọc ra ngay giá trị ước lượng lớn (180) trong 0.5 giây rồi tinh chỉnh phần đuôi.',
  },
  {
    id: 'pct-lego',
    title: '4. Ghép Lego Phần Trăm (10% • 5% • 1%)',
    formula: '10% = lùi 1 dấu phẩy • 5% = nửa của 10% • 25% = chia 4',
    example: '15% của 240 = 24 + 12 = 36  |  35% của 200 = 60 + 10 = 70',
    whyFast: 'Áp dụng tức thì khi tính chiết khấu, lương tăng ca, lãi suất và KPI công việc.',
  },
  {
    id: 'double-halve',
    title: '5. Nhân Đôi – Chia Đôi & Mẹo ×5 / ×15',
    formula: '×5 = chia 2 rồi ×10  •  ×15 = (số + nửa số đó) × 10',
    example: '48 × 5 = 24 × 10 = 240  |  36 × 15 = (36 + 18) × 10 = 540',
    whyFast: 'Biến phép nhân phức tạp thành phép chia 2 siêu dễ.',
  },
  {
    id: 'times-11',
    title: '6. Mẹo Nhân 11 & Bình Phương Đuôi 5',
    formula: 'ab × 11 = chèn (a+b) vào giữa  •  (a5)² = a×(a+1) ghép 25',
    example: '43 × 11 = 4(4+3)3 = 473  |  35² = (3×4)25 = 1225',
    whyFast: 'Tạo phản xạ nhận diện mẫu hình số cực kỳ nhạy bén.',
  },
];

export interface BrainScienceProtocol {
  id: string;
  icon: string;
  title: string;
  evidenceTag: string;
  summary: string;
  howToApply: string;
}

export const BRAIN_SCIENCE_PROTOCOLS: BrainScienceProtocol[] = [
  {
    id: 'dual-n-back-science',
    icon: '🧠',
    title: 'Dual N-Back & Trí Thông Minh Lỏng (Fluid Intelligence)',
    evidenceTag: 'Jaeggi et al. (PNAS 2008) • Au et al. (2015)',
    summary:
      'Dual N-Back là giao thức hiếm hoi được chứng minh qua hàng chục nghiên cứu có khả năng mở rộng dung lượng Trí Nhớ Làm Việc (Working Memory) — chính là "RAM sinh học" quyết định tốc độ suy luận và giải quyết vấn đề mới.',
    howToApply:
      'Chỉ cần 2–3 ván (3–5 phút)/ngày ở ngưỡng hơi căng não (độ chính xác 65–80%). Đừng ngại sai — cảm giác "căng đầu nhẹ" là tín hiệu não đang tạo khớp thần kinh mới (Neuroplasticity).',
  },
  {
    id: 'switch-cost-science',
    icon: '🔀',
    title: 'Giảm Switch Cost để "Nảy Số & Ứng Biến Cực Nhanh"',
    evidenceTag: 'Monsell (2003) • Cognitive Flexibility',
    summary:
      'Khi đang nghĩ việc A mà tình huống đột ngột chuyển sang B, não tốn một độ trễ gọi là Switch Cost (thường 150–400ms). Luyện bài Chuyển Ngữ Cảnh & Stroop giúp mạng lưới trán-đỉnh (Frontoparietal) chuyển trục mượt hơn hẳn.',
    howToApply:
      'Theo dõi chỉ số Switch Cost (ms) trong tab Hồ Sơ. Mục tiêu tốt: đưa Switch Cost xuống dưới 180ms và duy trì độ chính xác ≥90%.',
  },
  {
    id: 'micro-bursts',
    icon: '⚡',
    title: 'Quy Tắc Vi-Phiên 3–10 Phút (Spaced Micro-Bursts)',
    evidenceTag: 'Neuroplasticity & Spacing Effect',
    summary:
      'Luyện 5–10 phút mỗi ngày hiệu quả gấp 3 lần cày 1 tiếng rồi bỏ cả tuần. Não bộ củng cố đường dẫn thần kinh trong lúc nghỉ và ngủ sau các đợt kích thích ngắn cường độ cao.',
    howToApply:
      'Dùng nút "🔥 Khởi Động Não 3 Phút" vào đầu ngày, sau giờ ăn trưa (chống buồn ngủ/úng não) hoặc trước khi vào phiên Deep Work!',
  },
  {
    id: 'brain-biology',
    icon: '🩸',
    title: 'Nhiên Liệu Sinh Học Để Hết "Úng Não" (Brain Fog)',
    evidenceTag: 'Huberman Lab & Cognitive Neuroscience',
    summary:
      'Não úng thường đến từ 4 thủ phạm: (1) thiếu ngủ sâu <7h, (2) lướt short-video/TikTok gây phân mảnh chú ý, (3) ngồi lì thiếu oxy máu lên não, (4) ăn quá nhiều tinh bột nhanh buổi trưa.',
    howToApply:
      'Kết hợp Mini-App #6 (tập thể dục bơm BDNF tăng sinh tế bào thần kinh) + Mini-App #1 (ngủ đúng giờ) + 1 ván Luyện Não 3 phút thay cho lướt điện thoại lúc rảnh!',
  },
];

/* =========================================================================
   12. HƯỚNG DẪN LUẬT CHƠI & VÍ DỤ TRỰC QUAN CHI TIẾT CHO CẢ 7 TRÒ CHƠI
   ========================================================================= */

export interface BrainDrillGuide {
  headline: string;
  formatTag: string;
  steps: string[];
  exampleTitle: string;
  exampleLines: string[];
  exampleVerdict: string;
  proTip: string;
  keys: Array<{ key: string; action: string }>;
}

export const BRAIN_DRILL_GUIDES: Record<BrainDrillId, BrainDrillGuide> = {
  DETECTIVE_CASE: {
    headline: 'Nhập vai thám tử như Conan: đọc hồ sơ ngắn, soi ra đúng 1 kẽ hở mâu thuẫn để phá án!',
    formatTag: '5 Vụ Án / Phiên • Không cắt ngang khi đang đọc • Tính tốc độ phá án TB',
    steps: [
      'Đọc kỹ bối cảnh hiện trường (chú ý mốc giờ, thời tiết, địa điểm, vật chứng).',
      'Soi từng thẻ Lời Khai & Vật Chứng — bạn có thể bấm 📌 đánh dấu thẻ nghi ngờ hoặc bấm 🔍 Kính Lúp Conan để xem gợi ý nếu bí.',
      'Chọn kết luận phá án (phím 1–4). Sau mỗi vụ, màn "Sự thật chỉ có một!" sẽ giải thích từng bước lập luận để não bạn ngày càng nhạy bén.',
    ],
    exampleTitle: 'Ví dụ kiểu Conan (3 giây nhận ra ngay):',
    exampleLines: [
      '• Bối cảnh: Trời mưa lớn suốt từ 19:00 đến 21:30.',
      '• Nghi phạm Lan khai: "21:20 tôi vừa đi bộ ngoài đường về, chiếc ô của tôi ở ngoài sảnh."',
      '• Vật chứng: Chiếc ô của Lan khô ráo hoàn toàn, nền gạch không 1 giọt nước.',
    ],
    exampleVerdict: '⇒ Mâu thuẫn vật lý: Nếu vừa đi mưa về thì ô không thể khô → Lan nói dối!',
    proTip: 'Luôn soi 4 bẫy kinh điển của Conan: (1) Lỡ miệng biết chi tiết cảnh sát chưa công bố, (2) Vật lý/nhiệt độ/đá tan, (3) Mốc giờ & quãng đường, (4) Mật mã bàn phím/chữ cái.',
    keys: [
      { key: '1 - 4', action: 'Chọn đáp án phá án' },
      { key: 'H', action: 'Bật Kính Lúp gợi ý' },
      { key: 'Space / Enter', action: 'Sang vụ án tiếp theo' },
      { key: 'P', action: 'Tạm dừng' },
    ],
  },
  SPEED_MATH: {
    headline: 'Nảy số cực nhanh trong 60 giây — chọn đáp án hoặc gõ trực tiếp con số kết quả!',
    formatTag: '60 Giây / Phiên • Tự tăng cấp Lv.1 → Lv.10 • Có 2 chế độ nhập',
    steps: [
      'Một phép tính hiện ra giữa màn hình (cộng/trừ, nhân/chia, tìm ẩn X hoặc phần trăm thực tế).',
      'Ở chế độ "4 đáp án": bấm phím 1, 2, 3, 4 thật nhanh. Ở chế độ "Gõ trực tiếp (Hardcore)": gõ thẳng kết quả — vừa gõ đúng là tự động chấm điểm ngay!',
      'Trả lời đúng liên tiếp để nhân điểm Combo 🔥. Câu nào sai sẽ hiện ngay công thức tách số để bạn học mẹo tính nhẩm.',
    ],
    exampleTitle: 'Ví dụ mẹo tính nhẩm từ trái sang phải:',
    exampleLines: [
      '• Đề bài: 48 + 37 = ?',
      '• Đừng đặt tính ngược từ phải! Tách nhẩm: (48 + 30) = 78, rồi + 7 = 85.',
    ],
    exampleVerdict: '⇒ Bấm phím tương ứng với 85 (hoặc gõ thẳng 85) trong chưa đầy 1.5 giây!',
    proTip: 'Đừng đoán bừa! Thà chậm hơn 0.3 giây để đạt ≥85% chính xác, hệ thống sẽ mở khóa cấp cao hơn và giúp não hình thành phản xạ đúng.',
    keys: [
      { key: '1 - 4', action: 'Chọn nhanh 1 trong 4 đáp án' },
      { key: '0 - 9', action: 'Gõ số trực tiếp (chế độ Hardcore)' },
      { key: 'P', action: 'Tạm dừng / Xem lại luật' },
      { key: 'Esc', action: 'Thoát về Phòng Tập' },
    ],
  },
  DUAL_N_BACK: {
    headline: 'Bài tập "khó nhưng cực đỉnh" để tăng RAM não bộ: nhớ đồng thời Vị trí ô sáng VÀ Chữ cái cách đây N lượt!',
    formatTag: '20 Lượt / Phiên • Chuẩn khoa học Jaeggi (PNAS) • Tự chỉnh N=1..5',
    steps: [
      'Mỗi 2.7 giây, 1 ô trên lưới 3×3 sáng lên ĐỒNG THỜI 1 chữ cái (kèm nốt nhạc riêng) hiện ra bên phải.',
      'Ở N lượt ĐẦU TIÊN (VD: 2 lượt đầu nếu đang ở N=2): bạn CHỈ CẦN NHÌN & NHỚ, chưa cần bấm gì cả.',
      'Từ lượt tiếp theo trở đi, so sánh lượt HIỆN TẠI với đúng lượt cách đây N bước: trùng VỊ TRÍ ô thì bấm A, trùng CHỮ CÁI thì bấm L, trùng cả 2 thì bấm CẢ A VÀ L!',
    ],
    exampleTitle: 'Ví dụ dễ hiểu cho mức N = 2 (so với 2 bước trước):',
    exampleLines: [
      '• Lượt 1: Ô Góc Trái Trên sáng + Chữ "K"  (Chỉ nhớ)',
      '• Lượt 2: Ô Giữa sáng + Chữ "R"  (Chỉ nhớ)',
      '• Lượt 3: Ô Góc Trái Trên sáng + Chữ "T" → So với Lượt 1: TRÙNG VỊ TRÍ Góc Trái Trên!',
    ],
    exampleVerdict: '⇒ Ở Lượt 3: Bấm phím A (Trùng Vị Trí). Không bấm L vì "T" ≠ "K"!',
    proTip: 'Nếu mới chơi lần đầu thấy căng đầu là HOÀN TOÀN BÌNH THƯỜNG — đó chính là tín hiệu RAM não bộ đang giãn nở! Bạn có thể chọn bắt đầu từ N=1 ngay bên dưới để làm quen trước.',
    keys: [
      { key: 'A', action: 'Báo TRÙNG VỊ TRÍ cách N bước' },
      { key: 'L', action: 'Báo TRÙNG ÂM / CHỮ cách N bước' },
      { key: 'P', action: 'Tạm dừng đồng hồ' },
      { key: 'Esc', action: 'Thoát' },
    ],
  },
  STROOP_SWITCH: {
    headline: 'Đừng để mắt bị lừa! Chống lại phản xạ đọc chữ tự động và thích ứng khi luật đổi đột ngột!',
    formatTag: '60 Giây / Phiên • Đo tốc độ ức chế nhiễu (ms)',
    steps: [
      'NHÌN THANH LUẬT TRÊN CÙNG TRƯỚC: nó sẽ báo "🎨 CHỌN MÀU MỰC" hoặc "📝 CHỌN NGHĨA TỪ".',
      'Khi thấy nhãn đỏ "⚡ ĐỔI LUẬT!", hãy lập tức chuyển cách nhìn — đây là lúc não dễ bấm nhầm theo quán tính nhất!',
      'Bấm phím 1-4 (hoặc A/S/D/F) tương ứng với màu đúng theo luật đang bật.',
    ],
    exampleTitle: 'Ví dụ minh họa bẫy Stroop:',
    exampleLines: [
      '• Màn hình hiện chữ "ĐỎ" nhưng được tô bằng MÀU XANH DƯƠNG.',
      '• Nếu thanh luật là "🎨 CHỌN MÀU MỰC" → Đáp án đúng là XANH DƯƠNG (phím 2).',
      '• Nếu thanh luật là "📝 CHỌN NGHĨA TỪ" → Đáp án đúng là ĐỎ (phím 1).',
    ],
    exampleVerdict: '⇒ Luôn liếc thanh luật trước 0.2 giây rồi mới bấm phím màu!',
    proTip: 'Đặt sẵn 4 ngón tay lên A-S-D-F (hoặc 1-2-3-4): 1/A = Đỏ, 2/S = Xanh Dương, 3/D = Xanh Lá, 4/F = Vàng để phản xạ dưới 650ms!',
    keys: [
      { key: '1 / A', action: 'Màu ĐỎ' },
      { key: '2 / S', action: 'Màu XANH DƯƠNG' },
      { key: '3 / D', action: 'Màu XANH LÁ' },
      { key: '4 / F', action: 'Màu VÀNG' },
    ],
  },
  TASK_SWITCH: {
    headline: 'Luyện phản xạ xoay trục siêu tốc (ứng biến tình huống) bằng cách đổi qua lại giữa 2 khung luật!',
    formatTag: '60 Giây / Phiên • Đo trực tiếp Switch Cost (ms)',
    steps: [
      'Trên màn hình có 2 khung xếp chồng: KHUNG TRÊN (Xanh Dương = Luật SỐ) và KHUNG DƯỚI (Vàng = Luật CHỮ).',
      'Mỗi lượt chỉ có 1 khung sáng lên với 1 cặp chữ + số (VD: "E 7"). Hãy CHỈ XÉT ký tự in trắng đậm theo khung đang sáng!',
      'Phân loại cực nhanh bằng nút Trái (← hoặc A) và nút Phải (→ hoặc L).',
    ],
    exampleTitle: 'Ví dụ với cặp "E 7":',
    exampleLines: [
      '• Nếu KHUNG TRÊN sáng (Luật SỐ — So với 5): chỉ nhìn số 7 → 7 lớn hơn 5 → Bấm → (Phải).',
      '• Nếu KHUNG DƯỚI sáng (Luật CHỮ — Nguyên/Phụ âm): chỉ nhìn chữ E → E là Nguyên âm (A,E,I,O,U) → Bấm ← (Trái).',
    ],
    exampleVerdict: '⇒ Nhìn vị trí khung sáng (Trên = Số, Dưới = Chữ) giúp não chuyển trục nhanh gấp đôi!',
    proTip: 'Hệ thống tự tính Switch Cost = Thời gian lượt Đổi Khung trừ lượt Giữ Khung. Mục tiêu đẳng cấp: đưa Switch Cost dưới 180ms!',
    keys: [
      { key: '← / A', action: 'Chọn vế TRÁI (Nhỏ hơn 5 / Chẵn / Nguyên âm)' },
      { key: '→ / L', action: 'Chọn vế PHẢI (Lớn hơn 5 / Lẻ / Phụ âm)' },
      { key: 'P', action: 'Tạm dừng' },
    ],
  },
  LOGIC_MATRIX: {
    headline: 'Phá giải quy luật dãy số, ma trận Raven 3×3, xếp thứ tự & bẫy trực giác trong 90 giây!',
    formatTag: '90 Giây / Phiên • 5 họ câu hỏi • Giải thích chi tiết khi sai',
    steps: [
      'Mỗi câu thuộc 1 trong 5 dạng: Dãy số quy luật, Bảng ma trận 3×3 tìm ô "?", Xếp thứ tự 4 người, Logic điều kiện (Nếu A → B), hoặc Bẫy tỷ lệ thực chiến.',
      'Bấm phím 1–4 chọn đáp án chính xác nhất.',
      'Nếu lỡ làm sai, màn hình sẽ TẠM DỪNG hiện giải thích logic từng bước để bạn đọc hiểu gốc rễ rồi bấm Space/Enter đi tiếp.',
    ],
    exampleTitle: 'Ví dụ Ma trận số 3×3:',
    exampleLines: [
      '• Hàng 1: [ 4 , 6 , 10 ]  |  Hàng 2: [ 7 , 5 , 12 ]  |  Hàng 3: [ 9 , 8 , ? ]',
      '• Soi ngang: Cột 1 + Cột 2 = Cột 3 (4+6=10, 7+5=12).',
    ],
    exampleVerdict: '⇒ Hàng 3: 9 + 8 = 17!',
    proTip: 'Với dãy số, hãy nhẩm hiệu 2 số liền kề trước; nếu thấy tăng giảm bất thường, thử tách thành 2 dãy xen kẽ (vị trí lẻ & vị trí chẵn).',
    keys: [
      { key: '1 - 4', action: 'Chọn đáp án' },
      { key: 'Space / Enter', action: 'Sang câu tiếp sau khi xem giải thích' },
      { key: 'P', action: 'Tạm dừng' },
    ],
  },
  MEMORY_SPAN: {
    headline: 'Tập trung chụp ảnh không gian & đảo ngược dãy số trong đầu — 6 vòng liên hoàn không giới hạn thời gian trả lời!',
    formatTag: '6 Vòng Xen Kẽ / Phiên • Không gian Corsi + Đảo ngược chuỗi số',
    steps: [
      'Vòng lẻ (Ma trận không gian): Các ô xanh sẽ phát sáng khoảng 1.5 giây rồi tắt → hãy bấm chọn lại ĐÚNG các ô vừa sáng.',
      'Vòng chẵn (Đảo ngược dãy số): Một dãy 4–8 chữ số hiện ra rồi ẩn đi → hãy gõ lại dãy đó TỪ PHẢI SANG TRÁI (ngược hoàn toàn)!',
      'Không bị ép đồng hồ khi đang trả lời — hãy tập trung hít thở và tái hiện hình ảnh thật rõ trong đầu.',
    ],
    exampleTitle: 'Ví dụ Vòng Đảo Ngược Dãy Số:',
    exampleLines: [
      '• Màn hình hiện 2.5 giây:   4   8   2   9   (rồi ẩn đi)',
      '• Bạn cần đọc ngược từ cuối về đầu: 9 → 2 → 8 → 4.',
    ],
    exampleVerdict: '⇒ Gõ "9284" (vừa gõ đủ 4 số hệ thống tự chấm ngay)!',
    proTip: 'Với Ma trận ô sáng, hãy nối các ô thành 1 hình quen thuộc (chữ L, tam giác, dấu ngã...) thay vì nhớ rời từng tọa độ!',
    keys: [
      { key: 'Click chuột', action: 'Chọn các ô vừa phát sáng (Corsi)' },
      { key: '0 - 9', action: 'Gõ dãy số đảo ngược' },
      { key: 'P', action: 'Tạm dừng' },
    ],
  },
};

export const DAILY_CIRCUIT_GUIDE: BrainDrillGuide = {
  headline: 'Mạch tập cường độ cao 3 phút gồm 3 chặng nối tiếp — xóa sạch cảm giác "úng não" cực nhanh!',
  formatTag: '3 Phút (3 Chặng × 60s) • Có 3s thở chuyển chặng • Thắp chuỗi luyện não ngày',
  steps: [
    'Chặng 1 (60s): ⚡ Tính Nhẩm Siêu Tốc — đánh thức tốc độ nảy số (dùng phím 1–4 hoặc gõ số).',
    'Chặng 2 (60s): 🔀 Phản Xạ Chuyển Ngữ Cảnh — khung trên xét SỐ, khung dưới xét CHỮ (phím ← / →).',
    'Chặng 3 (60s): 🧩 Suy Luận Logic & Mẫu Hình — giải quy luật dãy số, ma trận 3×3 & tam đoạn luận (phím 1–4).',
  ],
  exampleTitle: 'Mẹo đạt điểm cao toàn mạch:',
  exampleLines: [
    '• Giữa mỗi chặng có 3 giây nghỉ chuyển đổi — thả lỏng vai và đặt tay sẵn lên phím mới.',
    '• Hoàn thành cả 3 chặng sẽ tự động thắp sáng chuỗi luyện não hôm nay & cộng phút vào Quỹ Lên Núi!',
  ],
  exampleVerdict: '⇒ Sẵn sàng cho 3 phút sắc bén nhất trong ngày chưa?',
  proTip: 'Nên chạy 1 mạch này ngay khi thấy đầu óc bắt đầu ì ạch hoặc trước khi bước vào phiên Pomodoro học tập/làm việc!',
  keys: [
    { key: '1 - 4', action: 'Chặng 1 (Tính nhẩm) & Chặng 3 (Logic)' },
    { key: '← / →', action: 'Chặng 2 (Chuyển ngữ cảnh)' },
    { key: 'P', action: 'Tạm dừng bất cứ lúc nào' },
  ],
};
