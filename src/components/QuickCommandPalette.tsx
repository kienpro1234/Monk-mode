import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Brain,
  CornerDownLeft,
  Dumbbell,
  Flame,
  Globe,
  Lightbulb,
  Mountain,
  PieChart,
  Scale,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  BrainDrillId,
  BrainSubTab,
  DailyStrikeTodoEntity,
  MonkDatabaseSchema,
  MuscleGroupId,
  SIDE_QUEST_GOAL_ID,
  SparkCaptureSubTab,
  TranslateLangCode,
  TranslateSourceLang,
  UtilityToolId,
} from '../types/models';
import { MUSCLE_GROUPS_11 } from '../data/fitnessData';
import { BRAIN_DRILL_IDS, BRAIN_DRILLS_META } from '../services/brainGymEngine';
import { SPARK_KIND_META } from '../services/sparkCaptureEngine';

export interface QuickCommandTarget {
  id: string;
  group:
    | 'TAB'
    | 'MOUNTAIN'
    | 'STRIKE'
    | 'OPT_NOTE'
    | 'BOOK'
    | 'NOTE'
    | 'FITNESS'
    | 'BRAIN'
    | 'CAPTURE'
    | 'TRANSLATE';
  title: string;
  subtitle: string;
  shortcut?: string;
  onSelect: () => void;
}

interface QuickCommandPaletteProps {
  isOpen: boolean;
  db: MonkDatabaseSchema;
  onClose: () => void;
  onSelectOuterTab: (
    tab:
      | 'GOALS_LIST'
      | 'UNIFIED_TASKS'
      | 'AI_SCHEDULE'
      | 'TIME_AUDIT'
      | 'READING_LIBRARY'
      | 'SIDE_QUESTS'
      | 'RITUALS'
      | 'LAWS'
      | 'TANG_KINH_CAC'
      | 'SETTINGS'
  ) => void;
  onOpenToolsHub?: (toolId?: UtilityToolId) => void;
  onOpenNotesHub?: (subTab?: 'OVERVIEW' | 'DIARY' | 'MINDSET' | 'HACKS') => void;
  onOpenPasswordVault?: () => void;
  onOpenFitnessHub?: (
    subTab?: 'ANATOMY' | 'EXERCISES' | 'WORKOUT' | 'AUDIT' | 'PROGRESS',
    muscleId?: MuscleGroupId
  ) => void;
  onOpenBrainGym?: (
    subTab?: BrainSubTab,
    launch?: { mode: 'SINGLE' | 'DAILY_CIRCUIT'; drillId: BrainDrillId }
  ) => void;
  onOpenCaptureHub?: (subTab?: SparkCaptureSubTab) => void;
  onOpenTranslateHub?: (pair?: {
    sourceLang: TranslateSourceLang;
    targetLang: TranslateLangCode;
  }) => void;
  onSelectGoal: (goalId: string) => void;
  onEnterFocusStrike: (strike: DailyStrikeTodoEntity) => void;
  onOpenReflectionJournal?: () => void;
  onOpenSleepModal?: () => void;
  onHardRefreshApp?: () => void;
}

export const QuickCommandPalette: React.FC<QuickCommandPaletteProps> = ({
  isOpen,
  db,
  onClose,
  onSelectOuterTab,
  onOpenToolsHub,
  onOpenNotesHub,
  onOpenPasswordVault,
  onOpenFitnessHub,
  onOpenBrainGym,
  onOpenCaptureHub,
  onOpenTranslateHub,
  onSelectGoal,
  onEnterFocusStrike,
  onOpenReflectionJournal,
  onOpenSleepModal,
  onHardRefreshApp,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const allItems = useMemo<QuickCommandTarget[]>(() => {
    const items: QuickCommandTarget[] = [
      ...(onHardRefreshApp
        ? [
            {
              id: 'action-hard-refresh',
              group: 'TAB' as const,
              title: '🔄 Làm Mới App & Nạp Phiên Bản Mới Nhất Ngay',
              subtitle: 'Xóa cache và tải lại giao diện mới nhất ngay lập tức không cần tắt mở lại app',
              shortcut: 'F5',
              onSelect: onHardRefreshApp,
            },
          ]
        : []),
      ...(onOpenReflectionJournal
        ? [
            {
              id: 'action-reflection',
              group: 'TAB' as const,
              title: '✍️ Viết Tự Vấn Hôm Nay (Mở thẳng trang Tự Vấn)',
              subtitle: 'Tự động chọn đúng Đỉnh Núi có công phá hôm nay để viết Tự Vấn ngay',
              onSelect: onOpenReflectionJournal,
            },
          ]
        : []),
      ...(onOpenSleepModal
        ? [
            {
              id: 'action-sleep',
              group: 'TAB' as const,
              title: '🛏️ Chỉnh Thời Gian Ngủ (Hôm nay & Mặc định)',
              subtitle: 'Sửa nhanh số tiếng/phút ngủ hoặc giờ ngủ → dậy mà không cần vào Lịch AI',
              onSelect: onOpenSleepModal,
            },
          ]
        : []),
      {
        id: 'tab-goals',
        group: 'TAB',
        title: '1. Các Đỉnh Núi (Goals Hub)',
        subtitle: 'Chuyển tới màn hình tổng quan các Đỉnh Núi',
        shortcut: 'Ctrl+1',
        onSelect: () => onSelectOuterTab('GOALS_LIST'),
      },
      {
        id: 'tab-unified',
        group: 'TAB',
        title: '2. ⚡ Bảng Việc Tập Trung (Công Phá + Việc Vặt)',
        subtitle: 'Làm Công Phá mọi ngọn núi & Việc Vặt tại 1 chỗ — click là chiến ngay',
        shortcut: 'Ctrl+2',
        onSelect: () => onSelectOuterTab('UNIFIED_TASKS'),
      },
      {
        id: 'tab-ai',
        group: 'TAB',
        title: '3. Lịch Trình AI',
        subtitle: 'Xem lịch hôm nay, sửa tuần Auto-Cascade & cài đặt ca',
        shortcut: 'Ctrl+3',
        onSelect: () => onSelectOuterTab('AI_SCHEDULE'),
      },
      {
        id: 'tab-audit',
        group: 'TAB',
        title: '4. Quỹ Thời Gian & Hiệu Suất',
        subtitle: 'Kiểm toán thời gian tận dụng, lãng phí & Báo Cáo Tuần',
        shortcut: 'Ctrl+4',
        onSelect: () => onSelectOuterTab('TIME_AUDIT'),
      },
      {
        id: 'tab-reading',
        group: 'TAB',
        title: '5. 📚 Thư Phòng Sách (Đang Đọc & Đọc Sau)',
        subtitle: 'Lưu sách đang đọc, sách đọc sau, ghi chú trích dẫn & chuỗi ngày đọc',
        shortcut: 'Ctrl+5',
        onSelect: () => onSelectOuterTab('READING_LIBRARY'),
      },
      {
        id: 'tab-side',
        group: 'TAB',
        title: '6. Việc Vặt',
        subtitle: 'Tắm rửa, giặt đồ, dọn nhà kèm Pomodoro',
        shortcut: 'Ctrl+6',
        onSelect: () => onSelectOuterTab('SIDE_QUESTS'),
      },
      {
        id: 'tab-rituals',
        group: 'TAB',
        title: '7. Nghi Thức',
        subtitle: 'Checklist thói quen cố định hằng ngày',
        shortcut: 'Ctrl+7',
        onSelect: () => onSelectOuterTab('RITUALS'),
      },
      {
        id: 'tab-laws',
        group: 'TAB',
        title: '8. Luật Núi',
        subtitle: 'Kiểm tra vi phạm, xin nghỉ phép & đổi giờ vào ca',
        shortcut: 'Ctrl+8',
        onSelect: () => onSelectOuterTab('LAWS'),
      },
      {
        id: 'tab-scrolls',
        group: 'TAB',
        title: '9. Tàng Kinh Các',
        subtitle: 'Cuộn chứng nhận & Bản đồ nhiệt kỷ luật',
        shortcut: 'Ctrl+9',
        onSelect: () => onSelectOuterTab('TANG_KINH_CAC'),
      },
      {
        id: 'tab-settings',
        group: 'TAB',
        title: '10. Cài Đặt & Nền',
        subtitle: 'Daemon, dọn dữ liệu, sao lưu JSON/ảnh & Reset',
        shortcut: 'Ctrl+0',
        onSelect: () => onSelectOuterTab('SETTINGS'),
      },
      ...(onOpenToolsHub
        ? [
            {
              id: 'app-tools-currency',
              group: 'TAB' as const,
              title: '💱 Tiện Ích: Chuyển Đổi Tiền Tệ & Biểu Đồ Tỷ Giá',
              subtitle: 'Quy đổi USD, VND, CNY, EUR, JPY, BTC... theo thời gian thực + Biểu đồ lịch sử 1D→2Y',
              shortcut: 'Alt+3',
              onSelect: () => onOpenToolsHub('CURRENCY'),
            },
            {
              id: 'app-tools-pro-calc',
              group: 'TAB' as const,
              title: '🧮 Tiện Ích: Máy Tính Khoa Học VIP (Casio Pro + Giải PT + Đồ Thị)',
              subtitle: 'S⇔D phân số, DEG/RAD, Giải PT bậc 2-3, Hệ PT, HEX/BIN Bitwise, Vẽ đồ thị f(x) & Thống kê',
              onSelect: () => onOpenToolsHub('PRO_CALC'),
            },
            {
              id: 'app-tools-unit-clock',
              group: 'TAB' as const,
              title: '📏 Tiện Ích: Quy Đổi Đơn Vị & Đồng Hồ Thế Giới',
              subtitle: 'Đổi độ dài, cân nặng/vàng, diện tích, dữ liệu & so sánh múi giờ VN/CN/US/EU/JP',
              onSelect: () => onOpenToolsHub('UNIT_CLOCK'),
            },
            {
              id: 'app-tools-lunar',
              group: 'TAB' as const,
              title: '📅 Tiện Ích: Lịch Âm–Dương Việt Nam & Đếm Ngược',
              subtitle: 'Đổi ngày Dương ↔ Âm, Can Chi, tính khoảng cách ngày & đếm ngược Tết/HSK',
              onSelect: () => onOpenToolsHub('LUNAR_DATE'),
            },
            {
              id: 'app-tools-salary-calc',
              group: 'TAB' as const,
              title: '💰 Tiện Ích: Tính Lương Thực Nhận Công Ty (OT 150% / 200% / 390%, Ca Đêm)',
              subtitle: 'Tính Lương CB + Phụ cấp (nhà ở, hiệu suất, chuyên cần...) + Tăng ca + Ca đêm − Khấu trừ',
              onSelect: () => onOpenToolsHub('SALARY_CALC'),
            },
            {
              id: 'app-tools-ambient',
              group: 'TAB' as const,
              title: '🎧 Tiện Ích: Bàn Trộn Âm Thanh Tập Trung (Offline)',
              subtitle: 'Phối trộn mưa, biển, lửa trại, Brown Noise, sóng Alpha 10Hz chống ồn',
              onSelect: () => onOpenToolsHub('AMBIENT'),
            },
            {
              id: 'app-tools-wellness',
              group: 'TAB' as const,
              title: '😴 Tiện Ích: Chu Kỳ Giấc Ngủ 90p, Nhịp Thở & BMI/TDEE',
              subtitle: 'Tính giờ ngủ/dậy tỉnh táo, thở 4-4-4-4 / 4-7-8, nghỉ mắt 20-20-20',
              onSelect: () => onOpenToolsHub('WELLNESS'),
            },
            {
              id: 'app-tools-scratchpad',
              group: 'TAB' as const,
              title: '📋 Tiện Ích: Sổ Nháp Tạm, Dọn Văn Bản & So Sánh Diff',
              subtitle: 'Đếm từ Việt/Chữ Hán, lọc dòng trùng, xóa rác copy web & so sánh 2 văn bản',
              onSelect: () => onOpenToolsHub('SCRATCHPAD'),
            },
            {
              id: 'app-tools-qr',
              group: 'TAB' as const,
              title: '🖼️ Tiện Ích: Tạo Mã QR / VietQR & Nén/Đổi Đuôi Ảnh Offline',
              subtitle: 'Tạo mã VietQR chuyển khoản 20+ ngân hàng VN, Wi-Fi & nén WebP/JPG cục bộ',
              onSelect: () => onOpenToolsHub('QR_IMAGE'),
            },
            {
              id: 'app-tools-chinese',
              group: 'TAB' as const,
              title: '🇨🇳 Tiện Ích: Chữ Hán Nhanh (Giản↔Phồn, Đọc zh-CN, Sổ Từ)',
              subtitle: 'Đổi Giản thể ↔ Phồn thể, tách câu luyện nghe, đếm chữ Hán & xuất TSV Anki',
              onSelect: () => onOpenToolsHub('CHINESE_TOOLS'),
            },
            {
              id: 'app-tools-wheel',
              group: 'TAB' as const,
              title: '🎲 Tiện Ích: Vòng Quay Quyết Định, Đồng Xu & Số Ngẫu Nhiên',
              subtitle: 'Quay ngẫu nhiên đỡ phân vân việc nhỏ',
              onSelect: () => onOpenToolsHub('WHEEL'),
            },
            {
              id: 'app-tools-tarot',
              group: 'TAB' as const,
              title: '🔮 Tiện Ích: Bói Bài Tarot 78 Lá Rider-Waite (Trải Bài 3D & Luận Giải)',
              subtitle: '6 kiểu trải bài (Ngày mới, Có/Không, 3 lá, Tình yêu, Chữ thập 5 lá), Nhật ký & Thư viện 78 lá',
              onSelect: () => onOpenToolsHub('TAROT'),
            },
          ]
        : []),
      ...(onOpenNotesHub
        ? [
            {
              id: 'app-notes-overview',
              group: 'NOTE' as const,
              title: '🧠 MindVault: Sổ Ghi Chú, Nhật Ký & Tư Duy',
              subtitle: 'Mở mini-app Ghi Chú (Nhật ký • Kho Tư duy • Mẹo, Bí kíp & Ý tưởng)',
              shortcut: 'Alt+4',
              onSelect: () => onOpenNotesHub('OVERVIEW'),
            },
            {
              id: 'app-notes-diary',
              group: 'NOTE' as const,
              title: '📖 Viết Nhật Ký Đời Sống (MindVault)',
              subtitle: 'Mở thẳng kho Nhật ký kèm lịch tâm trạng & mẫu viết nhanh',
              onSelect: () => onOpenNotesHub('DIARY'),
            },
            {
              id: 'app-notes-mindset',
              group: 'NOTE' as const,
              title: '🧠 Kho Tư Duy & Ngộ Ra (MindVault)',
              subtitle: 'Ghi nhận & ôn tập tư duy đắt giá từ trải nghiệm, sách và người khác',
              onSelect: () => onOpenNotesHub('MINDSET'),
            },
            {
              id: 'app-notes-hacks',
              group: 'OPT_NOTE' as const,
              title: '💡 Kho Mẹo, Bí Kíp & Ý Tưởng (MindVault)',
              subtitle: 'Toàn bộ bí kíp tối ưu, trick cuộc sống & 1 công đôi việc',
              onSelect: () => onOpenNotesHub('HACKS'),
            },
          ]
        : []),
      ...(onOpenPasswordVault
        ? [
            {
              id: 'app-password-vault',
              group: 'TAB' as const,
              title: '🔐 Két Mật Khẩu Zero-Knowledge (AES-256-GCM)',
              subtitle: 'Quản lý tài khoản, 2FA TOTP, tự điền trình duyệt Chrome/Edge & Auto-Type',
              shortcut: 'Alt+5',
              onSelect: onOpenPasswordVault,
            },
          ]
        : []),
      ...(onOpenFitnessHub
        ? [
            {
              id: 'app-fitness-anatomy',
              group: 'FITNESS' as const,
              title: '💪 Thể Hình 11 Nhóm Cơ (Body Forge — Bản Đồ Giải Phẫu & Insight)',
              subtitle: 'Bản đồ cơ thể 2 mặt, giải phẫu 11 nhóm cơ, bản đồ nhiệt hiệp tuần & 44+ bài tập',
              shortcut: 'Alt+6',
              onSelect: () => onOpenFitnessHub('ANATOMY'),
            },
            {
              id: 'app-fitness-workout',
              group: 'FITNESS' as const,
              title: '🔥 Thể Hình: Phòng Tập & Ghi Hiệp Trực Tiếp',
              subtitle: 'Chọn giáo án Push/Pull/Legs, Upper/Lower, Tại Nhà hoặc Cứu Trợ nhóm cơ bỏ quên',
              onSelect: () => onOpenFitnessHub('WORKOUT'),
            },
            {
              id: 'app-fitness-audit',
              group: 'FITNESS' as const,
              title: '📋 Thể Hình: Bảng Kiểm Toán 11 Nhóm Cơ & Lịch Tuần',
              subtitle: 'Phát hiện nhóm cơ bị bỏ quên (0 hiệp), cảnh báo lệch Đùi Trước/Đùi Sau & lịch chia buổi',
              onSelect: () => onOpenFitnessHub('AUDIT'),
            },
            {
              id: 'app-fitness-exercises',
              group: 'FITNESS' as const,
              title: '🏋️ Thể Hình: Thư Viện 44+ Bài Tập (Gym & Tại Nhà)',
              subtitle: 'Tra cứu kỹ thuật chuẩn Form Cues, lỗi sai cần tránh & bài tập cho từng bó cơ',
              onSelect: () => onOpenFitnessHub('EXERCISES'),
            },
            ...MUSCLE_GROUPS_11.map((m) => ({
              id: `app-fitness-muscle-${m.id}`,
              group: 'FITNESS' as const,
              title: `🧬 Nhóm Cơ #${m.order}: ${m.nameVi} (${m.nameEn})`,
              subtitle: m.goldenRule,
              onSelect: () => onOpenFitnessHub('ANATOMY', m.id),
            })),
          ]
        : []),
      ...(onOpenBrainGym
        ? [
            {
              id: 'app-brain-arena',
              group: 'BRAIN' as const,
              title: '🧠 Luyện Não Khoa Học (MindSharp — Phòng Tập 7 Bài & Phá Án Conan)',
              subtitle: 'Thám tử Conan phá án, Tính nhẩm siêu tốc, Dual N-Back, Stroop, Chuyển ngữ cảnh, Logic & Trí nhớ',
              shortcut: 'Alt+7',
              onSelect: () => onOpenBrainGym('ARENA'),
            },
            {
              id: 'app-brain-sprint-3m',
              group: 'BRAIN' as const,
              title: '🔥 Luyện Não: Khởi Động Não 3 Phút (3 Chặng Liên Hoàn)',
              subtitle: 'Vào tập ngay 60s Tính nhẩm → 60s Chuyển ngữ cảnh → 60s Logic để xóa úng não',
              onSelect: () =>
                onOpenBrainGym('ARENA', { mode: 'DAILY_CIRCUIT', drillId: 'SPEED_MATH' }),
            },
            {
              id: 'app-brain-profile',
              group: 'BRAIN' as const,
              title: '📊 Luyện Não: Hồ Sơ & Biểu Đồ Radar 5 Trụ Cột',
              subtitle: 'Xem Brain Index, tốc độ phản xạ (ms), Switch Cost & lịch sử phiên luyện',
              onSelect: () => onOpenBrainGym('PROFILE'),
            },
            {
              id: 'app-brain-science',
              group: 'BRAIN' as const,
              title: '🔬 Luyện Não: 6 Bí Kíp Tính Nhẩm & Khoa Học Thần Kinh',
              subtitle: 'Công thức tách số nhanh từ trái sang phải, ghép phần trăm & chống úng não',
              onSelect: () => onOpenBrainGym('SCIENCE'),
            },
            ...BRAIN_DRILL_IDS.map((drillId) => {
              const dm = BRAIN_DRILLS_META[drillId];
              return {
                id: `app-brain-drill-${drillId}`,
                group: 'BRAIN' as const,
                title: `${dm.icon} Tập Ngay: ${dm.title}`,
                subtitle: dm.benefit,
                onSelect: () => onOpenBrainGym('ARENA', { mode: 'SINGLE', drillId }),
              };
            }),
          ]
        : []),
      ...(onOpenCaptureHub
        ? [
            {
              id: 'app-capture-stream',
              group: 'CAPTURE' as const,
              title: '⚡ Hộp Bắt Sóng — Lưu Nhanh Thay Zalo (SparkStream)',
              subtitle: 'Dán ảnh Ctrl+V, quăng link Facebook/YouTube, lưu câu chuyện & tư duy trong 2 giây',
              shortcut: 'Alt+8',
              onSelect: () => onOpenCaptureHub('STREAM'),
            },
            {
              id: 'app-capture-flashback',
              group: 'CAPTURE' as const,
              title: '✨ Hộp Bắt Sóng: Góc Nhớ Lại & Ôn Ngấm',
              subtitle: 'Đọc lại ngẫu nhiên các ghi chú cũ đắt giá để ngấm thật, không bị trôi như Zalo',
              onSelect: () => onOpenCaptureHub('FLASHBACK'),
            },
            {
              id: 'app-capture-inbox',
              group: 'CAPTURE' as const,
              title: '📥 Hộp Bắt Sóng: Hộp Chờ Dọn (Triage)',
              subtitle: 'Gắn đúc kết, đánh dấu Đã ngấm hoặc thăng hạng ghi chú mới sang MindVault',
              onSelect: () => onOpenCaptureHub('INBOX'),
            },
          ]
        : []),
      ...(onOpenTranslateHub
        ? [
            {
              id: 'app-translate-main',
              group: 'TRANSLATE' as const,
              title: '🌐 Dịch Nhanh — Google Dịch 5 Ngôn Ngữ (Trung • Anh • Việt • Nhật • Hàn)',
              subtitle: 'Dịch tức thì, tự phát hiện ngôn ngữ, Pinyin/Romaji, Từ điển & Nghe phát âm chuẩn',
              shortcut: 'Alt+9',
              onSelect: () => onOpenTranslateHub(),
            },
            {
              id: 'app-translate-zh-vi',
              group: 'TRANSLATE' as const,
              title: '🇨🇳 Dịch Nhanh: Tiếng Trung → Tiếng Việt (Kèm Pinyin)',
              subtitle: 'Mở thẳng cặp Trung → Việt để tra từ, câu thoại hoặc đoạn văn',
              onSelect: () => onOpenTranslateHub({ sourceLang: 'zh-CN', targetLang: 'vi' }),
            },
            {
              id: 'app-translate-en-vi',
              group: 'TRANSLATE' as const,
              title: '🇬🇧 Dịch Nhanh: Tiếng Anh → Tiếng Việt',
              subtitle: 'Mở thẳng cặp Anh → Việt kèm từ điển đa nghĩa & ví dụ',
              onSelect: () => onOpenTranslateHub({ sourceLang: 'en', targetLang: 'vi' }),
            },
            {
              id: 'app-translate-ja-vi',
              group: 'TRANSLATE' as const,
              title: '🇯🇵 Dịch Nhanh: Tiếng Nhật → Tiếng Việt (Kèm Romaji)',
              subtitle: 'Mở thẳng cặp Nhật → Việt',
              onSelect: () => onOpenTranslateHub({ sourceLang: 'ja', targetLang: 'vi' }),
            },
            {
              id: 'app-translate-ko-vi',
              group: 'TRANSLATE' as const,
              title: '🇰🇷 Dịch Nhanh: Tiếng Hàn → Tiếng Việt (Kèm Phiên âm)',
              subtitle: 'Mở thẳng cặp Hàn → Việt',
              onSelect: () => onOpenTranslateHub({ sourceLang: 'ko', targetLang: 'vi' }),
            },
          ]
        : []),
    ];

    (db.peakGoals || []).forEach((g, idx) => {
      items.push({
        id: `goal-${g.id}`,
        group: 'MOUNTAIN',
        title: `Núi #${idx + 1}: ${g.title}`,
        subtitle: `${g.category || 'Mục tiêu'} • Tiến độ ${g.progressPct}%`,
        onSelect: () => onSelectGoal(g.id),
      });
    });

    const goalsMap = new Map((db.peakGoals || []).map((g) => [g.id, g.title]));
    (db.dailyStrikes || [])
      .filter((s) => s.status !== 'COMPLETED')
      .slice(0, 40)
      .forEach((s) => {
        const gTitle =
          s.goalId === SIDE_QUEST_GOAL_ID ? 'Việc Vặt' : goalsMap.get(s.goalId) || 'Đỉnh Núi';
        items.push({
          id: `strike-${s.id}`,
          group: 'STRIKE',
          title: `Chiến Pomodoro: ${s.title}`,
          subtitle: `${gTitle} • ${s.requiredPomodoroMins}p (Đã chạy ${s.completedPomodoroMins || 0}p)`,
          onSelect: () => onEnterFocusStrike(s),
        });
      });

    (db.books || []).forEach((b) => {
      items.push({
        id: `book-${b.id}`,
        group: 'BOOK',
        title: `Sách: ${b.title}`,
        subtitle: `${b.author || 'Thư Phòng'} • ${b.currentPage}/${b.totalPages} trang (${
          b.status === 'READING'
            ? 'Đang đọc'
            : b.status === 'WANT_TO_READ'
            ? 'Đọc sau'
            : b.status === 'COMPLETED'
            ? 'Đã xong'
            : 'Tạm dừng'
        })`,
        onSelect: () => onSelectOuterTab('READING_LIBRARY'),
      });
    });

    (db.optimizationNotes || []).forEach((n) => {
      items.push({
        id: `opt-${n.id}`,
        group: 'OPT_NOTE',
        title: `Bí Kíp: ${n.title}`,
        subtitle: `${n.timeSavedHint || 'Mẹo tối ưu'} • Đã áp dụng ${n.appliedCount || 0} lần`,
        onSelect: () => (onOpenNotesHub ? onOpenNotesHub('HACKS') : onSelectOuterTab('GOALS_LIST')),
      });
    });

    (db.notesHub?.mindsetNotes || []).slice(0, 40).forEach((m) => {
      items.push({
        id: `mind-${m.id}`,
        group: 'NOTE',
        title: `Tư Duy: ${m.title}`,
        subtitle: `${m.sourceName || 'Kho Tư Duy'} • ${m.coreQuote.slice(0, 60)}`,
        onSelect: () => (onOpenNotesHub ? onOpenNotesHub('MINDSET') : onSelectOuterTab('GOALS_LIST')),
      });
    });

    (db.notesHub?.diaryEntries || []).slice(0, 30).forEach((d) => {
      items.push({
        id: `diary-${d.id}`,
        group: 'NOTE',
        title: `Nhật Ký (${d.date}): ${d.title}`,
        subtitle: (d.tags || []).map((t) => `#${t}`).join(' ') || 'Nhật ký đời sống',
        onSelect: () => (onOpenNotesHub ? onOpenNotesHub('DIARY') : onSelectOuterTab('GOALS_LIST')),
      });
    });

    (db.captureHub?.items || []).slice(0, 40).forEach((sp) => {
      const km = SPARK_KIND_META[sp.kind] || SPARK_KIND_META.MINDSET;
      const previewTitle = (
        sp.title ||
        sp.takeaway ||
        sp.content.split('\n')[0] ||
        sp.link?.title ||
        sp.link?.platformLabel ||
        'Ghi chú hình ảnh'
      ).slice(0, 68);
      items.push({
        id: `spark-${sp.id}`,
        group: 'CAPTURE',
        title: `${km.icon} Bắt Sóng: ${previewTitle}`,
        subtitle: `${sp.date}${sp.tags.length ? ` • ${sp.tags.map((t) => `#${t}`).join(' ')}` : ''}${
          sp.link?.domain ? ` • ${sp.link.domain}` : ''
        }`,
        onSelect: () => (onOpenCaptureHub ? onOpenCaptureHub('STREAM') : onSelectOuterTab('GOALS_LIST')),
      });
    });

    (db.translateHub?.saved || []).slice(0, 30).forEach((tr) => {
      items.push({
        id: `tr-saved-${tr.id}`,
        group: 'TRANSLATE',
        title: `⭐ Sổ Từ Dịch: ${tr.sourceText.slice(0, 44)} → ${tr.translatedText.slice(0, 44)}`,
        subtitle: tr.sourceTranslit || tr.targetTranslit || 'Đã lưu trong Dịch Nhanh (Alt+9)',
        onSelect: () => (onOpenTranslateHub ? onOpenTranslateHub() : onSelectOuterTab('GOALS_LIST')),
      });
    });

    return items;
  }, [
    db.peakGoals,
    db.dailyStrikes,
    db.books,
    db.optimizationNotes,
    db.notesHub,
    db.captureHub,
    db.translateHub,
    onSelectOuterTab,
    onOpenNotesHub,
    onOpenPasswordVault,
    onOpenFitnessHub,
    onOpenBrainGym,
    onOpenCaptureHub,
    onOpenTranslateHub,
    onSelectGoal,
    onEnterFocusStrike,
    onOpenReflectionJournal,
    onOpenSleepModal,
    onHardRefreshApp,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter(
        (it) => it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const renderIcon = (item: QuickCommandTarget) => {
    if (item.group === 'MOUNTAIN') return <Mountain size={16} color="#5BAE93" />;
    if (item.group === 'STRIKE') return <Swords size={16} color="#f0c878" />;
    if (item.group === 'FITNESS') return <Dumbbell size={16} color="#FF9F43" />;
    if (item.group === 'BRAIN') return <Brain size={16} color="#38bdf8" />;
    if (item.group === 'CAPTURE') return <Zap size={16} color="#fbbf24" />;
    if (item.group === 'TRANSLATE') return <Globe size={16} color="#60a5fa" />;
    if (item.group === 'BOOK' || item.id === 'tab-reading') return <BookOpen size={16} color="#7DBFA8" />;
    if (item.group === 'OPT_NOTE') return <Lightbulb size={16} color="#ffca28" />;
    if (item.id === 'tab-audit') return <PieChart size={16} color="#4dd0e1" />;
    if (item.id === 'tab-ai') return <Bot size={16} color="#A8D8C6" />;
    if (item.id === 'tab-rituals') return <Flame size={16} color="#ffb74d" />;
    if (item.id === 'tab-laws') return <Scale size={16} color="#ff8a80" />;
    if (item.id === 'tab-scrolls') return <ScrollText size={16} color="#f0c878" />;
    if (item.id === 'tab-settings') return <Settings size={16} color="#B8B4A9" />;
    return <Sparkles size={16} color="#A8D8C6" />;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].onSelect();
      onClose();
    }
  };

  return (
    <div className="cmd-palette-backdrop" onClick={onClose}>
      <div className="cmd-palette-modal" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className="cmd-palette-search-row">
          <Search size={18} color="#5BAE93" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-palette-input"
            placeholder="Tìm nhanh Đỉnh Núi, Todo đang chờ, Bí kíp, hoặc Tab (VD: hsk, guitar, quỹ thời gian...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="cmd-palette-list">
          {filtered.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', color: '#9E9A8E', fontSize: 13 }}>
              Không tìm thấy mục nào khớp với "{query}".
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`cmd-palette-item ${idx === selectedIndex ? 'active' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  item.onSelect();
                  onClose();
                }}
              >
                <div className="cmd-palette-item-left">
                  {renderIcon(item)}
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div className="cmd-palette-title">{item.title}</div>
                    <div className="cmd-palette-sub">{item.subtitle}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {item.shortcut && <span className="cmd-palette-kbd">{item.shortcut}</span>}
                  {idx === selectedIndex && <CornerDownLeft size={14} color="#5BAE93" />}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="cmd-palette-footer">
          <span>↑↓ Di chuyển</span>
          <span>Enter để mở thẳng</span>
          <span>Esc đóng</span>
          <span>Phím tắt: Ctrl+K • Ctrl+1..9, Ctrl+0</span>
        </div>
      </div>
    </div>
  );
};
