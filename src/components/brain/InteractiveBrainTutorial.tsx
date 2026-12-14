import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Pin,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { BrainDrillId } from '../../types/models';
import { BRAIN_DRILLS_META, STROOP_COLORS } from '../../services/brainGymEngine';
import { soundEngine } from '../../utils/soundEngine';

interface InteractiveBrainTutorialProps {
  drillId: BrainDrillId;
  soundEnabled: boolean;
  onStartRealGame: () => void;
  onBackToBriefing: () => void;
}

interface TutorialStepSpec {
  id: string;
  targetId: string; // matches data-tut-target="..."
  mode: 'EXPLAIN' | 'TRY_ACTION';
  badge: string;
  title: string;
  body: string;
  actionPrompt?: string;
  wrongFeedback?: string;
  successFeedback?: string;
  preferredSide?: 'bottom' | 'top' | 'right' | 'left';
}

const TUTORIAL_STEPS: Record<BrainDrillId, TutorialStepSpec[]> = {
  DUAL_N_BACK: [
    {
      id: 'nb-1',
      targetId: 'nb-board',
      mode: 'EXPLAIN',
      badge: 'LƯỢT 1 • GHI NHỚ',
      title: '1 ô sáng lên + 1 chữ cái phát âm',
      body: 'Lượt 1: Ô Góc Trái Trên (Ô 1) sáng lên CÙNG LÚC quả cầu bên phải hiện chữ "K" (kèm nốt nhạc). Ở 2 lượt đầu (khi chơi N=2), bạn CHỈ CẦN NHÌN & NHỚ — chưa bấm gì!',
      preferredSide: 'bottom',
    },
    {
      id: 'nb-2',
      targetId: 'nb-memory',
      mode: 'EXPLAIN',
      badge: 'LƯỢT 2 • NẠP RAM',
      title: 'Não giữ 2 lượt gần nhất như thanh RAM',
      body: 'Lượt 2: Ô Giữa (Ô 5) sáng + chữ "R". Lúc này trong đầu bạn đang giữ 2 ký ức: [Lượt 1: Ô 1 + K] và [Lượt 2: Ô 5 + R]. Từ Lượt 3 mới bắt đầu so sánh!',
      preferredSide: 'bottom',
    },
    {
      id: 'nb-3',
      targetId: 'nb-btn-pos',
      mode: 'TRY_ACTION',
      badge: 'LƯỢT 3 • THỰC HÀNH NGAY!',
      title: 'Trùng VỊ TRÍ cách 2 bước → Bấm A!',
      body: 'Lượt 3 sáng Ô 1 + chữ "T". So với 2 bước trước (Lượt 1: Ô 1 + K) → VỊ TRÍ Ô 1 TRÙNG HỆT! (Chữ T ≠ K nên không bấm L).',
      actionPrompt: '👇 Bấm trực tiếp nút [A • Trùng Vị Trí] (hoặc phím A) để thử!',
      wrongFeedback: 'Khoan đã! Chữ "T" khác chữ "K" ở Lượt 1 — lần này chỉ trùng VỊ TRÍ ô sáng thôi, hãy bấm nút A nhé!',
      successFeedback: '✨ Chuẩn đét! Đúng là trùng VỊ TRÍ cách 2 bước!',
      preferredSide: 'top',
    },
    {
      id: 'nb-4',
      targetId: 'nb-btn-aud',
      mode: 'TRY_ACTION',
      badge: 'LƯỢT 4 • THỰC HÀNH NGAY!',
      title: 'Trùng ÂM / CHỮ cách 2 bước → Bấm L!',
      body: 'Lượt 4 sáng Ô 9 + chữ "R". So với 2 bước trước (Lượt 2: Ô 5 + R) → Vị trí khác, nhưng chữ "R" TRÙNG HỆT!',
      actionPrompt: '👇 Bấm ngay nút [L • Trùng Âm/Chữ] (hoặc phím L) nhé!',
      wrongFeedback: 'Ô 9 khác Ô 5 ở Lượt 2! Lần này trùng CHỮ "R" — hãy bấm nút L!',
      successFeedback: '🔥 Tuyệt vời! Não bạn đã bắt được nhịp 2-Back rồi đấy!',
      preferredSide: 'top',
    },
    {
      id: 'nb-5',
      targetId: 'nb-controls',
      mode: 'EXPLAIN',
      badge: 'QUY TẮC HOÀN CHỈNH',
      title: 'Trùng cả 2 thì bấm CẢ A & L — Không trùng thì bỏ qua!',
      body: 'Nếu vừa trùng Vị trí vừa trùng Chữ so với N bước trước → bấm CẢ 2 nút A và L! Nếu chẳng trùng gì → cứ giữ im tay chờ lượt tiếp theo. Đơn giản thế thôi!',
      preferredSide: 'top',
    },
  ],

  DETECTIVE_CASE: [
    {
      id: 'dt-1',
      targetId: 'dt-scene',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 1 • ĐỌC HIỆN TRƯỜNG',
      title: 'Bắt ngay Mốc Giờ & Bối Cảnh đắt giá',
      body: 'Thám tử không đọc lướt! Ở đây chi tiết vàng là: "Trời mưa tầm tã liên tục từ 19:00 đến 21:30". Ghi nhớ mốc này trong đầu.',
      preferredSide: 'bottom',
    },
    {
      id: 'dt-2',
      targetId: 'dt-clue-suspect',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 2 • GHIM NGHI PHẠM',
      title: 'Phát hiện mâu thuẫn → Bấm ghim thẻ!',
      body: 'Lan khai vừa đi bộ ngoài mưa về lúc 21:20, nhưng thẻ Vật Chứng lại ghi "Ô của Lan khô ráo hoàn toàn"! Bấm vào thẻ của Lan để ghim 📌 đánh dấu kẻ nói dối.',
      actionPrompt: '👇 Click trực tiếp vào thẻ lời khai của Lan để ghim nghi ngờ!',
      wrongFeedback: 'Thẻ đó không phải của Lan — bấm vào thẻ "Lan (Thư ký)" đang phát sáng nhé!',
      successFeedback: '📌 Đã ghim nghi phạm Lan! Đúng phong cách bảng điều tra Conan!',
      preferredSide: 'bottom',
    },
    {
      id: 'dt-3',
      targetId: 'dt-hint-btn',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 3 • KÍNH LÚP CONAN',
      title: 'Bí manh mối? Soi ngay Kính Lúp!',
      body: 'Khi gặp vụ hóc búa (mật mã hay phòng kín), bạn không cần đoán bừa — bấm Kính Lúp (phím H) để nhận câu hỏi dẫn hướng cực sắc.',
      actionPrompt: '👇 Bấm thử nút [🔍 Kính Lúp Gợi Ý] (hoặc phím H) ngay!',
      successFeedback: '🔍 Đã mở gợi ý! Không tiết lộ đáp án thô, chỉ chỉ đúng điểm cần soi!',
      preferredSide: 'bottom',
    },
    {
      id: 'dt-4',
      targetId: 'dt-opt-correct',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 4 • CHỐT HẠ PHÁ ÁN',
      title: 'Chỉ mặt hung thủ thật sự!',
      body: 'Mọi chứng cứ đã khép kín. Hãy chọn kết luận đúng để lật mở màn "⚡ Sự thật chỉ có một!"',
      actionPrompt: '👇 Bấm vào đáp án [1. Lan (Thư ký)] (hoặc phím 1)!',
      wrongFeedback: 'Thử lại nhé! Người khai đi bộ dưới mưa nhưng ô lại khô cong chính là Lan!',
      successFeedback: '🎯 PHÁ ÁN THÀNH CÔNG! Xem ngay 3 bước suy luận bên dưới!',
      preferredSide: 'top',
    },
    {
      id: 'dt-5',
      targetId: 'dt-reveal',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 5 • HỌC TƯ DUY CONAN',
      title: 'Lật mở chân tướng sau MỖI vụ án',
      body: 'Mỗi phiên gồm 5 vụ án (không bị cắt giờ lúc đang đọc). Xong mỗi vụ đều có Chi Tiết Chốt Hạ + 3 bước suy luận để rèn trực giác phá án siêu nhanh!',
      preferredSide: 'top',
    },
  ],

  STROOP_SWITCH: [
    {
      id: 'st-1',
      targetId: 'st-rule',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 1 • NHÌN LUẬT TRƯỚC',
      title: 'Thanh Luật quyết định tất cả!',
      body: 'Trước khi đọc chữ to ở giữa, mắt bạn PHẢI liếc thanh này trước: hiện đang là "🎨 CHỌN MÀU MỰC" (bỏ qua nghĩa chữ).',
      preferredSide: 'bottom',
    },
    {
      id: 'st-2',
      targetId: 'st-btn-blue',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 2 • VƯỢT BẪY MÀU MỰC',
      title: 'Chữ viết "ĐỎ" nhưng mực màu XANH DƯƠNG!',
      body: 'Não sẽ có phản xạ đọc chữ "ĐỎ" — hãy ức chế nó! Theo luật MÀU MỰC, đáp án đúng là XANH DƯƠNG.',
      actionPrompt: '👇 Bấm ngay nút [2 • XANH DƯƠNG] (hoặc phím 2 / S)!',
      wrongFeedback: 'Suýt dính bẫy Stroop! Thanh luật là MÀU MỰC — chữ đang tô màu XANH DƯƠNG (phím 2)!',
      successFeedback: '⚡ Quá nhạy! Bạn vừa thắng phản xạ tự động của não!',
      preferredSide: 'top',
    },
    {
      id: 'st-3',
      targetId: 'st-btn-green',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 3 • ⚡ ĐỔI LUẬT ĐỘT NGỘT!',
      title: 'Luật vừa lật sang "📝 CHỌN NGHĨA TỪ"!',
      body: 'Nhìn nhãn đỏ "⚡ ĐỔI LUẬT!" ở trên: giờ phải chọn NGHĨA của từ ("XANH LÁ"), bất chấp mực đang tô màu VÀNG!',
      actionPrompt: '👇 Bấm ngay nút [3 • XANH LÁ] (hoặc phím 3 / D)!',
      wrongFeedback: 'Nhìn kỹ thanh luật vừa đổi sang NGHĨA TỪ! Chữ viết là "XANH LÁ" (phím 3)!',
      successFeedback: '🔥 Đỉnh cao! Đổi luật không hề bị lừa — sẵn sàng chiến 60 giây!',
      preferredSide: 'top',
    },
  ],

  TASK_SWITCH: [
    {
      id: 'ts-1',
      targetId: 'ts-zones',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 1 • 2 KHUNG ĐỘC LẬP',
      title: 'Khung TRÊN = Luật SỐ • Khung DƯỚI = Luật CHỮ',
      body: 'Mỗi lượt chỉ có đúng 1 khung phát sáng kèm 1 cặp Chữ + Số (VD: "E 7"). Bạn chỉ cần nhìn ký tự in TRẮNG ĐẬM trong khung đang sáng!',
      preferredSide: 'bottom',
    },
    {
      id: 'ts-2',
      targetId: 'ts-btn-right',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 2 • KHUNG TRÊN SÁNG',
      title: 'Khung TRÊN sáng → Chỉ nhìn số 7!',
      body: 'Luật đang là "So với 5": số 7 lớn hơn 5 (bỏ qua chữ E mờ). Chọn vế PHẢI!',
      actionPrompt: '👇 Bấm nút [→ • Lớn hơn 5] (hoặc phím → / L)!',
      wrongFeedback: 'Số 7 lớn hơn 5 — hãy bấm nút bên PHẢI (→)!',
      successFeedback: '⚡ Chuẩn! Giờ xem não xoay trục nhanh cỡ nào ở bước kế...',
      preferredSide: 'top',
    },
    {
      id: 'ts-3',
      targetId: 'ts-btn-left',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 3 • ⚡ ĐỔI KHUNG DƯỚI!',
      title: 'Khung DƯỚI sáng → Bỏ số 7, chỉ nhìn chữ E!',
      body: 'Khung Vàng bật sáng: Luật Chữ (Nguyên âm A,E,I,O,U bên TRÁI • Phụ âm bên PHẢI). Chữ "E" là Nguyên âm!',
      actionPrompt: '👇 Bấm ngay nút [← • Nguyên âm] (hoặc phím ← / A)!',
      wrongFeedback: 'Chữ E nằm trong bộ Nguyên âm (A, E, I, O, U) — bấm nút bên TRÁI (←)!',
      successFeedback: '🔥 Xoay trục cực mượt! Đây chính là cách luyện giảm độ trễ Switch Cost!',
      preferredSide: 'top',
    },
  ],

  SPEED_MATH: [
    {
      id: 'sm-1',
      targetId: 'sm-prompt',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 1 • MẸO TÁCH SỐ SIÊU TỐC',
      title: 'Tính từ TRÁI sang PHẢI — nhanh gấp đôi!',
      body: 'Gặp "48 + 37": đừng nhớ hàng đơn vị. Tách hàng chục trước: (48 + 30) = 78 → cộng nốt 7 = 85! Mọi câu sai đều hiện mẹo tách số như thế này.',
      preferredSide: 'bottom',
    },
    {
      id: 'sm-2',
      targetId: 'sm-btn-ans',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 2 • THỬ NẢY SỐ NGAY',
      title: 'Chọn nhanh bằng chuột hoặc phím 1–4',
      body: 'Đặt sẵn ngón tay lên phím 1-2-3-4 để tốc độ phản xạ tụt xuống dưới 1.5 giây/câu và ăn Combo 🔥 liên hoàn!',
      actionPrompt: '👇 Bấm thử đáp án [2 • 85] (hoặc phím 2)!',
      wrongFeedback: 'Nhẩm lại nào: (48 + 30) + 7 = 78 + 7 = 85 (ô số 2)!',
      successFeedback: '⚡ BÙM! +115 điểm • Combo đã kích hoạt!',
      preferredSide: 'top',
    },
    {
      id: 'sm-3',
      targetId: 'sm-mode-pill',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 3 • CHẾ ĐỘ HARDCORE',
      title: 'Muốn khó hơn? Đổi sang Gõ Số Trực Tiếp!',
      body: 'Trên thanh HUD có nút chuyển giữa "4 đáp án" và "⌨️ Gõ số". Ở chế độ Gõ số, bạn chỉ cần gõ đúng "85" là hệ thống tự chấm tức thì không cần ấn Enter!',
      preferredSide: 'bottom',
    },
  ],

  LOGIC_MATRIX: [
    {
      id: 'lg-1',
      targetId: 'lg-matrix',
      mode: 'EXPLAIN',
      badge: 'BƯỚC 1 • SOI QUY LUẬT MA TRẬN',
      title: 'Tìm mối liên hệ theo từng hàng ngang',
      body: 'Nhìn 2 hàng đầu đang phát sáng: Hàng 1 (4 + 6 = 10), Hàng 2 (7 + 5 = 12). Quy luật rõ ràng: Cột 1 + Cột 2 = Cột 3!',
      preferredSide: 'bottom',
    },
    {
      id: 'lg-2',
      targetId: 'lg-opt-ans',
      mode: 'TRY_ACTION',
      badge: 'BƯỚC 2 • ĐIỀN Ô "?"',
      title: 'Áp dụng cho Hàng 3: 9 + 8 = ?',
      body: 'Chọn đáp án đúng cho ô "?" bằng chuột hoặc phím 1–4. Nếu lỡ chọn sai trong trận thật, đồng hồ sẽ TỰ DỪNG để hiện giải thích chi tiết cho bạn!',
      actionPrompt: '👇 Bấm thử đáp án [3 • 17] (hoặc phím 3)!',
      wrongFeedback: 'Hàng 3 có 9 + 8 = 17 — bấm vào ô [3 • 17] nhé!',
      successFeedback: '🧩 Chuẩn xác! Ngoài Ma trận còn có Dãy số, Xếp thứ tự & Logic điều kiện!',
      preferredSide: 'top',
    },
  ],

  MEMORY_SPAN: [
    {
      id: 'ms-1',
      targetId: 'ms-corsi',
      mode: 'EXPLAIN',
      badge: 'VÒNG LẺ • CHỤP ẢNH KHÔNG GIAN',
      title: 'Ghi nhớ hình khối các ô sáng (1.5 giây)',
      body: 'Đừng nhớ tọa độ từng ô rời rạc — hãy nối 3 ô sáng thành 1 hình chữ L quen thuộc ở góc trên trái! Xong 1.5 giây các ô sẽ tắt đi.',
      preferredSide: 'bottom',
    },
    {
      id: 'ms-2',
      targetId: 'ms-corsi-target',
      mode: 'TRY_ACTION',
      badge: 'VÒNG LẺ • THỬ BẤM NHỚ LẠI',
      title: 'Bấm chọn lại đúng các ô vừa sáng!',
      body: 'Khi các ô tắt, bạn có thoải mái thời gian để click lại toàn bộ các ô vừa phát sáng (không bị ép đồng hồ).',
      actionPrompt: '👇 Click thử vào ô góc trên trái đang phát sáng viền để trải nghiệm!',
      wrongFeedback: 'Bấm đúng ô góc trên trái đang được mũi tên chỉ vào nhé!',
      successFeedback: '🎯 Chính xác! Đánh đúng đủ các ô là qua vòng ngay!',
      preferredSide: 'bottom',
    },
    {
      id: 'ms-3',
      targetId: 'ms-reverse',
      mode: 'EXPLAIN',
      badge: 'VÒNG CHẴN • ĐẢO NGƯỢC DÃY SỐ',
      title: 'Đọc ngược hoàn toàn từ PHẢI sang TRÁI!',
      body: 'Vòng chẵn hiện dãy số như [4 · 8 · 2 · 9] rồi ẩn đi → bạn gõ ngược lại thành "9284"! Vừa gõ đủ số là tự chấm điểm luôn.',
      preferredSide: 'bottom',
    },
  ],
};

export const InteractiveBrainTutorial: React.FC<InteractiveBrainTutorialProps> = ({
  drillId,
  soundEnabled,
  onStartRealGame,
  onBackToBriefing,
}) => {
  const meta = BRAIN_DRILLS_META[drillId];
  const steps = TUTORIAL_STEPS[drillId];
  const [stepIdx, setStepIdx] = useState(0);
  const [actionDone, setActionDone] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ERR' | 'OK'; text: string } | null>(null);

  // Interactive simulated board states
  const [dtPinned, setDtPinned] = useState(false);
  const [dtHintOpen, setDtHintOpen] = useState(false);
  const [dtSolved, setDtSolved] = useState(false);
  const [corsiHit, setCorsiHit] = useState(false);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const boardPaneRef = useRef<HTMLDivElement | null>(null);
  const coachCardRef = useRef<HTMLDivElement | null>(null);

  const [spotRect, setSpotRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);

  const [arrowCoords, setArrowCoords] = useState<{
    w: number;
    h: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const currentStep = steps[stepIdx] || steps[0];
  const isLastStep = stepIdx >= steps.length - 1;
  const canContinue = currentStep.mode === 'EXPLAIN' || actionDone;

  // Reset per-step status & play authentic cues (e.g. Dual N-Back marimba notes!)
  useEffect(() => {
    setActionDone(false);
    setStatusMessage(null);
    if (drillId === 'DUAL_N_BACK' && soundEnabled) {
      const freqs = [329.63, 523.25, 659.25, 523.25, 329.63]; // K, R, T, R, K
      soundEngine.playBrainTone(freqs[stepIdx] || 440, 0.42);
    }
    if (drillId === 'DETECTIVE_CASE') {
      setDtPinned(stepIdx >= 2);
      setDtHintOpen(stepIdx >= 3);
      setDtSolved(stepIdx >= 4);
    }
    if (drillId === 'MEMORY_SPAN') {
      setCorsiHit(stepIdx >= 2);
    }
  }, [drillId, stepIdx, soundEnabled]);

  // Measure spotlight rect relative to board pane AND curved SVG pointer relative to workspace
  const updateSpotlightRect = useCallback(() => {
    const boardPane = boardPaneRef.current;
    const workspace = workspaceRef.current;
    const coachCard = coachCardRef.current;
    if (!boardPane || !currentStep) return;

    const el = boardPane.querySelector(`[data-tut-target="${currentStep.targetId}"]`) as HTMLElement | null;
    if (!el) {
      setSpotRect(null);
      setArrowCoords(null);
      return;
    }

    const bRect = boardPane.getBoundingClientRect();
    const tRect = el.getBoundingClientRect();
    setSpotRect({
      top: tRect.top - bRect.top,
      left: tRect.left - bRect.left,
      width: tRect.width,
      height: tRect.height,
    });

    if (workspace && coachCard) {
      const wRect = workspace.getBoundingClientRect();
      const cRect = coachCard.getBoundingClientRect();
      // Only draw horizontal curved pointer when side-by-side (desktop 2-column layout)
      if (cRect.left > tRect.right + 16) {
        setArrowCoords({
          w: wRect.width,
          h: wRect.height,
          x1: cRect.left - wRect.left,
          y1: cRect.top - wRect.top + Math.min(82, cRect.height * 0.35),
          x2: tRect.right - wRect.left + 12,
          y2: tRect.top - wRect.top + tRect.height / 2,
        });
      } else {
        setArrowCoords(null);
      }
    }
  }, [currentStep]);

  useLayoutEffect(() => {
    updateSpotlightRect();
    const raf = window.requestAnimationFrame(updateSpotlightRect);
    const timer = window.setTimeout(updateSpotlightRect, 140);
    window.addEventListener('resize', updateSpotlightRect);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateSpotlightRect);
    };
  }, [updateSpotlightRect, dtHintOpen, dtSolved, actionDone]);

  const triggerStepSuccess = useCallback(
    (msg?: string) => {
      if (actionDone) return;
      setActionDone(true);
      setStatusMessage({
        kind: 'OK',
        text: msg || currentStep.successFeedback || '✨ Chính xác tuyệt đối!',
      });
      if (soundEnabled) soundEngine.playBrainHit(4, 0.48);
    },
    [actionDone, currentStep.successFeedback, soundEnabled]
  );

  const triggerStepWrong = useCallback(
    (msg?: string) => {
      setStatusMessage({
        kind: 'ERR',
        text: msg || currentStep.wrongFeedback || 'Chưa đúng chỗ đang sáng — thử lại nhé!',
      });
      if (soundEnabled) soundEngine.playBrainMiss(0.36);
    },
    [currentStep.wrongFeedback, soundEnabled]
  );

  const handleNext = useCallback(() => {
    if (!canContinue) return;
    if (isLastStep) {
      if (soundEnabled) soundEngine.playBrainLevelUp(0.45);
      onStartRealGame();
    } else {
      if (soundEnabled) soundEngine.playWoodenFish(0.35);
      setStepIdx((i) => Math.min(steps.length - 1, i + 1));
    }
  }, [canContinue, isLastStep, onStartRealGame, soundEnabled, steps.length]);

  const handlePrev = useCallback(() => {
    if (stepIdx > 0) {
      setStepIdx((i) => i - 1);
    }
  }, [stepIdx]);

  // Keyboard support inside visual tutorial (real keys work during TRY_ACTION!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBackToBriefing();
        return;
      }

      if (canContinue && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNext();
        return;
      }

      if (currentStep.mode !== 'TRY_ACTION' || actionDone) return;
      const k = e.key.toLowerCase();

      if (drillId === 'DUAL_N_BACK') {
        if (currentStep.id === 'nb-3') {
          if (k === 'a') {
            e.preventDefault();
            triggerStepSuccess();
          } else if (k === 'l') {
            e.preventDefault();
            triggerStepWrong();
          }
        } else if (currentStep.id === 'nb-4') {
          if (k === 'l') {
            e.preventDefault();
            triggerStepSuccess();
          } else if (k === 'a') {
            e.preventDefault();
            triggerStepWrong();
          }
        }
      } else if (drillId === 'STROOP_SWITCH') {
        if (currentStep.id === 'st-2') {
          if (k === '2' || k === 's') {
            e.preventDefault();
            triggerStepSuccess();
          } else if (['1', '3', '4', 'a', 'd', 'f'].includes(k)) {
            e.preventDefault();
            triggerStepWrong();
          }
        } else if (currentStep.id === 'st-3') {
          if (k === '3' || k === 'd') {
            e.preventDefault();
            triggerStepSuccess();
          } else if (['1', '2', '4', 'a', 's', 'f'].includes(k)) {
            e.preventDefault();
            triggerStepWrong();
          }
        }
      } else if (drillId === 'TASK_SWITCH') {
        if (currentStep.id === 'ts-2') {
          if (e.key === 'ArrowRight' || k === 'l' || k === 'd') {
            e.preventDefault();
            triggerStepSuccess();
          } else if (e.key === 'ArrowLeft' || k === 'a') {
            e.preventDefault();
            triggerStepWrong();
          }
        } else if (currentStep.id === 'ts-3') {
          if (e.key === 'ArrowLeft' || k === 'a') {
            e.preventDefault();
            triggerStepSuccess();
          } else if (e.key === 'ArrowRight' || k === 'l' || k === 'd') {
            e.preventDefault();
            triggerStepWrong();
          }
        }
      } else if (drillId === 'SPEED_MATH' && currentStep.id === 'sm-2') {
        if (k === '2') {
          e.preventDefault();
          triggerStepSuccess();
        } else if (['1', '3', '4'].includes(k)) {
          e.preventDefault();
          triggerStepWrong();
        }
      } else if (drillId === 'LOGIC_MATRIX' && currentStep.id === 'lg-2') {
        if (k === '3') {
          e.preventDefault();
          triggerStepSuccess();
        } else if (['1', '2', '4'].includes(k)) {
          e.preventDefault();
          triggerStepWrong();
        }
      } else if (drillId === 'DETECTIVE_CASE') {
        if (currentStep.id === 'dt-3' && k === 'h') {
          e.preventDefault();
          setDtHintOpen(true);
          triggerStepSuccess();
        } else if (currentStep.id === 'dt-4') {
          if (k === '1') {
            e.preventDefault();
            setDtSolved(true);
            triggerStepSuccess();
          } else if (['2', '3', '4'].includes(k)) {
            e.preventDefault();
            triggerStepWrong();
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    actionDone,
    canContinue,
    currentStep.id,
    currentStep.mode,
    drillId,
    handleNext,
    onBackToBriefing,
    triggerStepSuccess,
    triggerStepWrong,
  ]);

  /* =========================================================================
     RENDER SIMULATED LIVE GAME BOARD PER DRILL
     ========================================================================= */
  const renderSimulatedBoard = () => {
    // 1. DUAL N-BACK LIVE SIMULATION
    if (drillId === 'DUAL_N_BACK') {
      const turnData = [
        { turn: 1, pos: 0, letter: 'K', mem: ['Lượt 1: Ô 1 + K'], linkLabel: 'Ghi nhớ lượt 1' },
        { turn: 2, pos: 4, letter: 'R', mem: ['Lượt 1: Ô 1 + K', 'Lượt 2: Ô 5 + R'], linkLabel: 'Đã nạp đủ 2 bước vào RAM!' },
        { turn: 3, pos: 0, letter: 'T', mem: ['Lượt 1: Ô 1 + K', 'Lượt 2: Ô 5 + R', 'Lượt 3: Ô 1 + T'], linkLabel: '⚡ Ô 1 TRÙNG Lượt 1 (2 bước trước)!' },
        { turn: 4, pos: 8, letter: 'R', mem: ['Lượt 2: Ô 5 + R', 'Lượt 3: Ô 1 + T', 'Lượt 4: Ô 9 + R'], linkLabel: '⚡ Chữ R TRÙNG Lượt 2 (2 bước trước)!' },
        { turn: 5, pos: 0, letter: 'T', mem: ['Lượt 3: Ô 1 + T', 'Lượt 4: Ô 9 + R', 'Lượt 5: Ô 1 + T'], linkLabel: '🔥 CẢ Ô 1 & Chữ T trùng Lượt 3 → Bấm A + L!' },
      ][stepIdx] || { turn: 1, pos: 0, letter: 'K', mem: [], linkLabel: '' };

      return (
        <div className="bg-tut-sim-col">
          <div className="bg-tut-ram-strip" data-tut-target="nb-memory">
            <span className="bg-tut-ram-label">🧠 RAM não bộ (N = 2):</span>
            <div className="bg-tut-ram-chips">
              {turnData.mem.map((m, i) => (
                <span
                  key={i}
                  className={`bg-tut-ram-chip ${
                    i === turnData.mem.length - 1
                      ? 'is-now'
                      : stepIdx >= 2 && i === 0
                      ? 'is-target-match'
                      : ''
                  }`}
                >
                  {m}
                </span>
              ))}
            </div>
            <span className="bg-tut-ram-link">{turnData.linkLabel}</span>
          </div>

          <div className="bg-nback-visual-row bg-tut-target-wrap" data-tut-target="nb-board">
            <div className="bg-nback-grid">
              {Array.from({ length: 9 }, (_, c) => (
                <div
                  key={c}
                  className={`bg-nback-cell ${turnData.pos === c ? 'is-lit' : ''} ${
                    c === 4 ? 'is-center' : ''
                  }`}
                >
                  {turnData.pos === c ? (
                    <span className="bg-tut-cell-num">Ô {c + 1}</span>
                  ) : c === 4 ? (
                    <span className="bg-nback-cross">+</span>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="bg-nback-letter-orb is-lit">
              <span className="bg-nback-letter-label">LƯỢT {turnData.turn} • ÂM/CHỮ</span>
              <strong>{turnData.letter}</strong>
            </div>
          </div>

          <div className="bg-nback-controls bg-tut-target-wrap" data-tut-target="nb-controls">
            <button
              type="button"
              data-tut-target="nb-btn-pos"
              className={`bg-nback-btn ${
                currentStep.id === 'nb-3' && actionDone ? 'is-fb-hit' : ''
              } ${currentStep.id === 'nb-5' ? 'is-pressed' : ''}`}
              onClick={() => {
                if (currentStep.id === 'nb-3') triggerStepSuccess();
                else if (currentStep.id === 'nb-4') triggerStepWrong();
              }}
            >
              <span className="bg-key-cap">A</span>
              <span>📍 Trùng Vị Trí (2-Back)</span>
            </button>

            <button
              type="button"
              data-tut-target="nb-btn-aud"
              className={`bg-nback-btn ${
                currentStep.id === 'nb-4' && actionDone ? 'is-fb-hit' : ''
              } ${currentStep.id === 'nb-5' ? 'is-pressed' : ''}`}
              onClick={() => {
                if (currentStep.id === 'nb-4') triggerStepSuccess();
                else if (currentStep.id === 'nb-3') triggerStepWrong();
              }}
            >
              <span className="bg-key-cap">L</span>
              <span>🔊 Trùng Âm / Chữ (2-Back)</span>
            </button>
          </div>
        </div>
      );
    }

    // 2. DETECTIVE CONAN LIVE MINI-CASE SIMULATION
    if (drillId === 'DETECTIVE_CASE') {
      return (
        <div className="bg-detective-dossier bg-tut-dossier">
          <div className="bg-case-top-bar">
            <div className="bg-case-badges">
              <span className="bg-case-code">HỒ SƠ MẪU #00</span>
              <span className="bg-case-cat-pill" style={{ borderColor: '#f43f5e66', color: '#fda4af' }}>
                🗣️ Soi Kẽ Hở Lời Khai
              </span>
            </div>
            <button
              type="button"
              data-tut-target="dt-hint-btn"
              className={`bg-magnifying-btn ${dtHintOpen ? 'is-used' : ''}`}
              onClick={() => {
                setDtHintOpen(true);
                if (currentStep.id === 'dt-3') triggerStepSuccess();
              }}
            >
              <Search size={14} />
              <span>{dtHintOpen ? 'Đã soi Kính Lúp ✓' : 'Kính Lúp Gợi Ý (H)'}</span>
            </button>
          </div>

          <div className="bg-case-scene-box" data-tut-target="dt-scene">
            <span className="bg-scene-label">BỐI CẢNH HIỆN TRƯỜNG</span>
            <p>
              <strong>21:30 tối mưa lớn kéo dài liên tục từ 19:00.</strong> Đồng hồ cổ trên tầng 2 vừa bị đánh cắp khoảng 21:00–21:15.
            </p>
          </div>

          <div className="bg-clues-grid">
            <button
              type="button"
              data-tut-target="dt-clue-suspect"
              className={`bg-clue-card ${dtPinned ? 'is-pinned' : ''}`}
              onClick={() => {
                setDtPinned(true);
                if (currentStep.id === 'dt-2') triggerStepSuccess();
              }}
            >
              <div className="bg-clue-card-head">
                <strong>Lan (Thư ký)</strong>
                <div className="bg-clue-head-right">
                  <span className="bg-clue-role">Lời khai</span>
                  <Pin size={13} className={dtPinned ? 'is-pin-active' : 'is-pin-idle'} />
                </div>
              </div>
              <p className="bg-clue-text">
                "Tôi vừa đi bộ ngoài đường mưa lớn về lúc 21:20, chiếc ô của tôi dựng ngay ở giá sảnh!"
              </p>
              <span className="bg-clue-tag">🔎 Đi bộ ngoài mưa về lúc 21:20</span>
            </button>

            <div className="bg-clue-card" onClick={() => currentStep.id === 'dt-2' && triggerStepWrong()}>
              <div className="bg-clue-card-head">
                <strong>Vật chứng sảnh trước</strong>
                <span className="bg-clue-role">Hiện trường</span>
              </div>
              <p className="bg-clue-text">
                Chiếc ô của Lan trên giá <strong>khô ráo hoàn toàn</strong>, nền gạch xung quanh không hề có một giọt nước!
              </p>
              <span className="bg-clue-tag">🔎 Ô &amp; nền gạch khô cong</span>
            </div>
          </div>

          {dtHintOpen && (
            <div className="bg-detective-hint-box">
              <Search size={15} />
              <span>
                <strong>🔍 Kính Lúp Conan:</strong> Mưa lớn suốt từ 19:00 — nếu Lan vừa đi bộ ngoài mưa về lúc 21:20 thì chiếc ô có thể khô cong được không?
              </span>
            </div>
          )}

          <div className="bg-detective-options">
            <button
              type="button"
              data-tut-target="dt-opt-correct"
              className={`bg-logic-opt-btn ${dtSolved ? 'is-correct' : ''}`}
              onClick={() => {
                if (currentStep.id === 'dt-4') {
                  setDtSolved(true);
                  triggerStepSuccess();
                }
              }}
            >
              <span className="bg-key-cap">1</span>
              <span>Lan (Thư ký) — Dựng ngoại phạm giả</span>
            </button>
            <button
              type="button"
              className="bg-logic-opt-btn"
              onClick={() => currentStep.id === 'dt-4' && triggerStepWrong()}
            >
              <span className="bg-key-cap">2</span>
              <span>Ông Hùng (Quản gia)</span>
            </button>
          </div>

          {dtSolved && (
            <div className="bg-conan-reveal-box is-solved" data-tut-target="dt-reveal">
              <span className="bg-conan-tagline">⚡ SỰ THẬT CHỈ CÓ MỘT!</span>
              <div className="bg-conan-keyclue">
                <strong>🔑 Chi tiết chốt hạ:</strong> Mưa tầm tã từ 19:00 nhưng ô của Lan khô ráo → Lan chưa từng ra ngoài mà chính là thủ phạm trong nhà!
              </div>
            </div>
          )}
        </div>
      );
    }

    // 3. STROOP SWITCH LIVE SIMULATION
    if (drillId === 'STROOP_SWITCH') {
      const isStep3 = stepIdx >= 2;
      return (
        <div className="bg-tut-sim-col">
          <div
            data-tut-target="st-rule"
            className={`bg-rule-banner ${isStep3 ? 'is-rule-word' : 'is-rule-ink'}`}
          >
            {isStep3 && <span className="bg-switch-alert-pill">⚡ ĐỔI LUẬT!</span>}
            <strong>
              {isStep3
                ? '📝 CHỌN NGHĨA CỦA TỪ (Bỏ qua màu mực!)'
                : '🎨 CHỌN MÀU MỰC CỦA CHỮ (Bỏ qua nghĩa!)'}
            </strong>
          </div>

          <div
            className="bg-stroop-word"
            style={{ color: isStep3 ? '#facc15' : '#38bdf8' }}
          >
            {isStep3 ? 'XANH LÁ' : 'ĐỎ'}
          </div>

          <div className="bg-choice-grid-4">
            {STROOP_COLORS.map((c) => {
              const targetAttr =
                c.id === 'BLUE' ? 'st-btn-blue' : c.id === 'GREEN' ? 'st-btn-green' : undefined;
              const isHit =
                (currentStep.id === 'st-2' && c.id === 'BLUE' && actionDone) ||
                (currentStep.id === 'st-3' && c.id === 'GREEN' && actionDone);
              return (
                <button
                  key={c.id}
                  type="button"
                  data-tut-target={targetAttr}
                  className={`bg-stroop-btn ${isHit ? 'is-tut-hit' : ''}`}
                  style={{ borderColor: `${c.hex}77` }}
                  onClick={() => {
                    if (currentStep.id === 'st-2') {
                      if (c.id === 'BLUE') triggerStepSuccess();
                      else triggerStepWrong();
                    } else if (currentStep.id === 'st-3') {
                      if (c.id === 'GREEN') triggerStepSuccess();
                      else triggerStepWrong();
                    }
                  }}
                >
                  <span className="bg-key-cap">{c.keyHint}</span>
                  <span className="bg-color-dot" style={{ background: c.hex }} />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 4. TASK SWITCH LIVE SIMULATION
    if (drillId === 'TASK_SWITCH') {
      const isBottom = stepIdx >= 2;
      return (
        <div className="bg-tut-sim-col">
          <div className="bg-switch-rule-head">
            {isBottom ? (
              <span className="bg-switch-alert-pill">⚡ CHUYỂN NGỮ CẢNH!</span>
            ) : (
              <span className="bg-switch-stay-pill">Trục Số</span>
            )}
            <strong>{isBottom ? 'LUẬT CHỮ • NGUYÊN / PHỤ ÂM' : 'LUẬT SỐ • SO VỚI 5'}</strong>
          </div>

          <div className="bg-switch-zones" data-tut-target="ts-zones">
            <div className={`bg-switch-zone is-top ${!isBottom ? 'is-active' : ''}`}>
              <span className="bg-zone-label">TRỤC SỐ</span>
              {!isBottom ? (
                <div className="bg-stimulus-pair">
                  <span className="is-muted-char">E</span>
                  <span className="is-focus-char">7</span>
                </div>
              ) : (
                <span className="bg-zone-idle">• •</span>
              )}
            </div>

            <div className={`bg-switch-zone is-bottom ${isBottom ? 'is-active' : ''}`}>
              <span className="bg-zone-label">TRỤC CHỮ</span>
              {isBottom ? (
                <div className="bg-stimulus-pair">
                  <span className="is-focus-char">E</span>
                  <span className="is-muted-char">7</span>
                </div>
              ) : (
                <span className="bg-zone-idle">• •</span>
              )}
            </div>
          </div>

          <div className="bg-binary-actions">
            <button
              type="button"
              data-tut-target="ts-btn-left"
              className={`bg-binary-btn ${currentStep.id === 'ts-3' && actionDone ? 'is-tut-hit' : ''}`}
              onClick={() => {
                if (currentStep.id === 'ts-3') triggerStepSuccess();
                else if (currentStep.id === 'ts-2') triggerStepWrong();
              }}
            >
              <span className="bg-key-cap">← / A</span>
              <strong>{isBottom ? 'Nguyên âm (A,E,I,O,U)' : 'Nhỏ hơn 5'}</strong>
            </button>

            <button
              type="button"
              data-tut-target="ts-btn-right"
              className={`bg-binary-btn ${currentStep.id === 'ts-2' && actionDone ? 'is-tut-hit' : ''}`}
              onClick={() => {
                if (currentStep.id === 'ts-2') triggerStepSuccess();
                else if (currentStep.id === 'ts-3') triggerStepWrong();
              }}
            >
              <span className="bg-key-cap">→ / L</span>
              <strong>{isBottom ? 'Phụ âm' : 'Lớn hơn 5'}</strong>
            </button>
          </div>
        </div>
      );
    }

    // 5. SPEED MATH LIVE SIMULATION
    if (drillId === 'SPEED_MATH') {
      const choices = [75, 85, 95, 83];
      return (
        <div className="bg-tut-sim-col">
          <div className="bg-tut-mini-hud">
            <span className="bg-drill-tag">Cộng 2 chữ số • Phản xạ nhanh</span>
            <span className="bg-hud-icon-btn" data-tut-target="sm-mode-pill">
              ⌨️ Đổi: 4 đáp án ↔ Gõ số trực tiếp
            </span>
          </div>

          <div className="bg-tut-math-hero" data-tut-target="sm-prompt">
            <div className="bg-math-prompt">48 + 37 = ?</div>
            <div className="bg-tut-split-anim">
              <span>(48 + 30) = <strong>78</strong></span>
              <span>→</span>
              <span>78 + 7 = <strong style={{ color: '#6ee7b7' }}>85</strong></span>
            </div>
          </div>

          <div className="bg-choice-grid-4">
            {choices.map((val, idx) => (
              <button
                key={val}
                type="button"
                data-tut-target={val === 85 ? 'sm-btn-ans' : undefined}
                className={`bg-choice-btn ${val === 85 && actionDone ? 'is-tut-hit' : ''}`}
                onClick={() => {
                  if (currentStep.id === 'sm-2') {
                    if (val === 85) triggerStepSuccess();
                    else triggerStepWrong();
                  }
                }}
              >
                <span className="bg-key-cap">{idx + 1}</span>
                <span>{val}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 6. LOGIC MATRIX LIVE SIMULATION
    if (drillId === 'LOGIC_MATRIX') {
      const grid: Array<Array<string | number>> = [
        [4, 6, 10],
        [7, 5, 12],
        [9, 8, actionDone ? 17 : '?'],
      ];
      const opts = ['15', '16', '17', '19'];
      return (
        <div className="bg-tut-sim-col">
          <span className="bg-drill-tag">🧩 Ma Trận Số 3×3</span>
          <div className="bg-tut-matrix-wrap" data-tut-target="lg-matrix">
            <div className="bg-raven-grid">
              {grid.map((row, r) =>
                row.map((cell, c) => (
                  <div
                    key={`${r}-${c}`}
                    className={`bg-raven-cell ${cell === '?' ? 'is-missing' : ''} ${
                      r < 2 ? 'is-tut-rule-row' : ''
                    }`}
                  >
                    {cell}
                  </div>
                ))
              )}
            </div>
            <div className="bg-tut-matrix-legend">
              <span>Hàng 1: 4 + 6 = <strong>10</strong></span>
              <span>Hàng 2: 7 + 5 = <strong>12</strong></span>
              <span style={{ color: '#6ee7b7' }}>Hàng 3: 9 + 8 = <strong>?</strong></span>
            </div>
          </div>

          <div className="bg-logic-options">
            {opts.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                data-tut-target={opt === '17' ? 'lg-opt-ans' : undefined}
                className={`bg-logic-opt-btn ${opt === '17' && actionDone ? 'is-correct' : ''}`}
                onClick={() => {
                  if (currentStep.id === 'lg-2') {
                    if (opt === '17') triggerStepSuccess();
                    else triggerStepWrong();
                  }
                }}
              >
                <span className="bg-key-cap">{idx + 1}</span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 7. MEMORY SPAN LIVE SIMULATION (CORSI + REVERSE DIGITS)
    const isReverseStep = stepIdx >= 2;
    const sampleTargets = [0, 3, 4]; // L-shape on 3x3!
    return (
      <div className="bg-tut-sim-col">
        {!isReverseStep ? (
          <>
            <span className="bg-drill-tag">🎯 Vòng Lẻ: Ma Trận Không Gian 3×3</span>
            <div
              className="bg-corsi-grid"
              data-tut-target="ms-corsi"
              style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
            >
              {Array.from({ length: 9 }, (_, idx) => {
                const isLit = stepIdx === 0 && sampleTargets.includes(idx);
                const isTargetClick = stepIdx === 1 && idx === 0;
                const isHit = (corsiHit || actionDone) && idx === 0;
                return (
                  <button
                    key={idx}
                    type="button"
                    data-tut-target={isTargetClick ? 'ms-corsi-target' : undefined}
                    className={`bg-corsi-cell ${isLit ? 'is-lit' : ''} ${isHit ? 'is-hit' : ''}`}
                    onClick={() => {
                      if (currentStep.id === 'ms-2') {
                        if (idx === 0) {
                          setCorsiHit(true);
                          triggerStepSuccess();
                        } else {
                          triggerStepWrong();
                        }
                      }
                    }}
                  />
                );
              })}
            </div>
          </>
        ) : (
          <div className="bg-tut-reverse-demo" data-tut-target="ms-reverse">
            <span className="bg-drill-tag">🔄 Vòng Chẵn: Đảo Ngược Dãy Số</span>
            <div className="bg-reverse-digits-display">
              {['4', '8', '2', '9'].map((d, i) => (
                <span key={i} className="bg-digit-tile">
                  {d}
                </span>
              ))}
            </div>
            <div className="bg-tut-reverse-arrow">
              ⬅️ Đọc &amp; gõ ngược từ cuối về đầu: <strong>9 2 8 4</strong>
            </div>
          </div>
        )}
      </div>
    );
  };

  const isActionPending = currentStep.mode === 'TRY_ACTION' && !actionDone;
  const pointerColor = isActionPending ? '#fbbf24' : '#38bdf8';

  return (
    <div className="bg-arena-shell bg-tut-shell">
      {/* Top Walkthrough Header */}
      <div className="bg-tut-topbar">
        <div className="bg-tut-topbar-left">
          <span className="bg-tut-pill">
            <GraduationCap size={14} /> HƯỚNG DẪN TRỰC QUAN
          </span>
          <strong>
            {meta.icon} {meta.title}
          </strong>
        </div>

        <div className="bg-tut-progress-dots">
          {steps.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`bg-tut-dot ${i === stepIdx ? 'is-now' : i < stepIdx ? 'is-done' : ''}`}
              onClick={() => setStepIdx(i)}
              title={`Bước ${i + 1}: ${s.title}`}
            />
          ))}
          <span className="bg-tut-step-counter">
            Bước {stepIdx + 1}/{steps.length}
          </span>
        </div>

        <button type="button" className="bg-hud-back-btn" onClick={onBackToBriefing}>
          <X size={14} /> Đóng hướng dẫn
        </button>
      </div>

      {/* 2-Column Split Workspace: Left = 100% Unobstructed Game Board, Right = Docked Coach Panel */}
      <div className="bg-tut-workspace" ref={workspaceRef}>
        {/* Left Pane: Simulated Live Game Board + Non-blocking Spotlight */}
        <div className="bg-tut-board-pane" ref={boardPaneRef}>
          <div className="bg-tut-sim-board">{renderSimulatedBoard()}</div>

          {spotRect && (
            <div
              className={`bg-tut-spotlight-ring ${isActionPending ? 'is-action' : 'is-explain'}`}
              style={{
                top: Math.max(4, spotRect.top - 6),
                left: Math.max(4, spotRect.left - 6),
                width: spotRect.width + 12,
                height: spotRect.height + 12,
              }}
            />
          )}
        </div>

        {/* Dynamic Curved SVG Pointer connecting Coach Panel -> Active Spotlight */}
        {arrowCoords && (
          <svg
            className="bg-tut-connector-svg"
            width={arrowCoords.w}
            height={arrowCoords.h}
            viewBox={`0 0 ${arrowCoords.w} ${arrowCoords.h}`}
            aria-hidden="true"
          >
            <defs>
              <marker
                id="bgTutArrowHead"
                markerWidth="9"
                markerHeight="9"
                refX="7"
                refY="4.5"
                orient="auto"
              >
                <path d="M1,1 L8,4.5 L1,8 Z" fill={pointerColor} />
              </marker>
            </defs>
            <path
              d={`M ${arrowCoords.x1} ${arrowCoords.y1} C ${arrowCoords.x1 - 44} ${arrowCoords.y1}, ${
                arrowCoords.x2 + 44
              } ${arrowCoords.y2}, ${arrowCoords.x2} ${arrowCoords.y2}`}
              fill="none"
              stroke={pointerColor}
              strokeWidth="2.5"
              strokeDasharray="6 5"
              markerEnd="url(#bgTutArrowHead)"
            />
            <circle cx={arrowCoords.x1} cy={arrowCoords.y1} r="4.5" fill={pointerColor} />
          </svg>
        )}

        {/* Right Pane: Docked Coach Panel (NEVER Covers Any Game Element!) */}
        <aside className="bg-tut-coach-pane">
          <div
            ref={coachCardRef}
            className={`bg-tut-coach-card ${isActionPending ? 'is-action-mode' : ''}`}
          >
            <div className="bg-tut-coach-head">
              <span className="bg-tut-coach-badge">{currentStep.badge}</span>
              <span className="bg-tut-coach-step">
                Bước {stepIdx + 1}/{steps.length}
              </span>
            </div>

            <h4>{currentStep.title}</h4>
            <p className="bg-tut-coach-body">{currentStep.body}</p>

            {isActionPending && currentStep.actionPrompt && (
              <div className="bg-tut-action-prompt">👈 {currentStep.actionPrompt.replace(/^👇\s*/, '')}</div>
            )}

            {statusMessage && (
              <div className={`bg-tut-feedback ${statusMessage.kind === 'OK' ? 'is-ok' : 'is-err'}`}>
                {statusMessage.kind === 'OK' && <CheckCircle2 size={14} />}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <div className="bg-tut-coach-actions">
              <button
                type="button"
                className="bg-tut-nav-ghost"
                disabled={stepIdx === 0}
                onClick={handlePrev}
              >
                <ArrowLeft size={13} /> Trước
              </button>

              <button
                type="button"
                disabled={!canContinue}
                className={`bg-tut-next-btn ${isLastStep ? 'is-launch' : ''} ${
                  !canContinue ? 'is-locked' : ''
                }`}
                onClick={handleNext}
              >
                {!canContinue ? (
                  <span>← Hãy bấm thử bên trái</span>
                ) : isLastStep ? (
                  <>
                    <Play size={14} fill="currentColor" />
                    <span>Vào Chơi Thật Ngay!</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    <span>Hiểu rồi, tiếp theo</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Step Checklist Roadmap */}
          <div className="bg-tut-roadmap">
            <span className="bg-tut-roadmap-title">LỘ TRÌNH HƯỚNG DẪN</span>
            {steps.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`bg-tut-roadmap-item ${
                  i === stepIdx ? 'is-now' : i < stepIdx ? 'is-done' : ''
                }`}
                onClick={() => setStepIdx(i)}
              >
                <span className="bg-tut-roadmap-num">{i < stepIdx ? '✓' : i + 1}</span>
                <span className="bg-tut-roadmap-text">{s.title}</span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
