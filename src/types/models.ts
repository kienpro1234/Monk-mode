export interface OfflineGapReport {
  detectedAt: number;
  lastActiveAt: number;
  evaluatedDates: string[];
  missedDates: string[];
  cleanDates: string[];
  missedDeadlineWhileOffline: boolean;
  clockRollbackDetected?: boolean;
  summary: string;
}

export interface AscentSessionEntity {
  id: string;
  title: string;
  startTime: number; // ms epoch
  initialDays: number;
  currentTargetEndTime: number; // ms epoch
  isMonkModeOn: boolean;
  currentStreak: number;
  longestStreak?: number; // Chuỗi ngày kỷ luật dài nhất từng đạt trong lịch sử
  violationCount: number;
  mottoText: string;
  whitelistedApps: WhitelistedAppItem[];
  processGuardEnabled: boolean;
  autoWallpaperEnabled: boolean;
  lastEvaluatedDate: string; // YYYY-MM-DD — ngày cuối cùng đã được Hệ thống Luật Núi xét duyệt
  lastActiveAt?: number; // Timestamp lần cuối app/daemon ghi nhận hoạt động
  maxObservedAt?: number; // Mốc thời gian lớn nhất từng quan sát (chống tua lùi giờ hệ thống)
  autoStartWithWindows?: boolean;
  autoOpenOnViolation?: boolean;
  pendingOfflineReport?: OfflineGapReport | null;
  lawsAcceptedAt?: number; // Thời điểm người dùng đọc & ký cam kết tuân thủ Luật Núi (luật chỉ có hiệu lực sau khi ký)
  lawConfig?: MountainLawConfig;
  restDays?: RestDayRecord[]; // Danh sách Ngày Nghỉ Có Phép đã đăng ký trước giờ chốt
  heatmapResetDate?: string; // YYYY-MM-DD — Mốc bắt đầu hiển thị lại Bản Đồ Nhiệt Kỷ Luật sau khi Reset Heatmap
  heatmapResetAt?: number; // Timestamp lần cuối Reset dữ liệu Heatmap
  reduceMotion?: boolean; // Tắt hiệu ứng sương mù chuyển động trên nền để tiết kiệm CPU/pin
  timeAuditConfig?: TimeAuditConfig; // Cấu hình ngân sách ngủ / đi làm / sinh hoạt nền 24h
  pomoIdleReminderConfig?: PomoIdleReminderConfig; // Cấu hình nhắc nhở vào Pomodoro sau khi tan ca / khi không chạy Pomodoro
  survivalDays?: SurvivalDayRecord[]; // Danh sách Ngày Sinh Tồn (MVD) khi tăng ca / kiệt sức
  activeTimerRecovery?: ActiveTimerRecoveryState | null; // Trạng thái bảo lưu phiên đang chạy khi sập nguồn/đóng đột ngột
}

export interface PomoIdleReminderConfig {
  enabled: boolean; // Bật/tắt tự động nhắc khi không dùng Pomodoro (mặc định true)
  intervalMins: number; // Khoảng thời gian không chạy Pomodoro thì nhắc (phút, mặc định 20)
  onlyAfterWorkReturn: boolean; // Chỉ nhắc sau khi đã đánh dấu Tan ca / Đi làm về hoặc Nghỉ làm hôm nay (mặc định true)
  showDesktopFloatingPopup: boolean; // Hiện thẻ nổi TopMost góc phải màn hình Windows đè lên mọi app khác (mặc định true)
  playSoundAlert: boolean; // Gõ chuông thiền nhẹ khi nhắc (mặc định true)
  snoozedUntilMs?: number; // Tạm hoãn nhắc nhở đến mốc timestamp (ms)
}

export type ViolationRootCause =
  | 'OVERTIME_EXHAUSTION'
  | 'SLEEP_DEPRIVATION'
  | 'PHONE_SOCIAL_SCROLL'
  | 'OVERAMBITIOUS_PLAN'
  | 'UNEXPECTED_EMERGENCY'
  | 'OTHER';

export interface SurvivalDayRecord {
  date: string; // YYYY-MM-DD
  reason: string;
  activatedAt: number;
}

export interface DailyBriefingRecord {
  date: string; // YYYY-MM-DD
  completedAt: number;
  mitStrikeId?: string;
  mitTitle?: string;
  moodEnergy?: 1 | 2 | 3 | 4 | 5;
  skipped?: boolean;
}

export interface ActiveTimerRecoveryState {
  strikeId: string;
  strikeTitle: string;
  timerMode: 'POMODORO' | 'FLOWTIME';
  running: boolean;
  pomoTotalSeconds: number;
  pomoSelectedMins: number;
  pomoEndTimeMs: number | null;
  pomoSecondsLeft: number;
  overtimeBaseSecs: number;
  overtimeStartMs: number | null;
  flowAccumulatedSecs: number;
  flowStartMs: number | null;
  savedAtMs: number;
}

/** Phân loại hoạt động của To-Do & Nhật ký thời gian để kiểm toán quỹ thời gian */
export type TodoActivityType =
  | 'STUDY'
  | 'DEEP_WORK'
  | 'HEALTH_REST'
  | 'CHORE'
  | 'WORK_SHIFT'
  | 'LEISURE';

/** Cấu hình ngân sách thời gian cố định hằng ngày (dùng tính thời gian rảnh thực tế & lãng phí) */
export interface TimeAuditConfig {
  sleepHoursPerDay?: number; // Mặc định 7.5 giờ/ngày
  workShiftHoursPerDay?: number; // Mặc định 8 giờ/ngày
  essentialRoutineHoursPerDay?: number; // Tắm rửa, ăn uống, di chuyển (Mặc định 1.5 giờ/ngày)
  dailyTargetProductiveMins?: number; // Mục tiêu thời gian tập trung cao mỗi ngày (Mặc định 180 phút)
}

/** Bản ghi từng phiên làm việc/tập trung thực tế theo thời gian (Pomodoro hoặc ghi nhận thủ công) */
export interface FocusSessionLogEntity {
  id: string;
  date: string; // YYYY-MM-DD theo ngày ca làm việc
  startedAt: number; // ms epoch
  endedAt: number; // ms epoch
  durationMins: number;
  activityType: TodoActivityType;
  goalId?: string;
  strikeId?: string;
  budgetSubTaskId?: string; // Gắn với Pomodoro con của Việc vặt (nếu có)
  title: string;
  source: 'POMODORO_FULL' | 'POMODORO_EARLY_FINISH' | 'MANUAL_LOG';
}

/** Hồ sơ Mẫu Lịch Tuần lưu theo ca (để chuyển nhanh 1 click giữa Ca Ngày / Ca Đêm / Giờ khác nhau) */
export interface SavedScheduleProfile {
  id: string;
  name: string;
  savedAt: number;
  shiftMode: WorkShiftMode;
  dayShiftStartTime: string;
  nightShiftStartTime: string;
  plan: AIClimbingSchedulePlan;
}

export interface RestDayRecord {
  date: string; // YYYY-MM-DD
  reason: string;
  registeredAt: number;
}

/** Chế độ ca làm việc: Ca Ngày (07:00 - 24:00) hoặc Ca Đêm (19:00 - 19:00 hôm sau) */
export type WorkShiftMode = 'DAY' | 'NIGHT';

/** Bật / tắt từng điều luật trong Bộ Luật Núi & cấu hình ca làm việc */
export interface MountainLawConfig {
  strikeLawEnabled: boolean; // Luật 1: Todo Công Phá phải hoàn thành trong ngày
  ritualLawEnabled: boolean; // Luật 2: Nghi Thức phải hoàn thành đạt ngưỡng tối thiểu mỗi ngày
  emptyDayLawEnabled: boolean; // Luật 3: Không được để ngày trống (không có Todo nào)
  journalLawEnabled: boolean; // Luật 4: Ngày có Công Phá phải viết Tự Vấn
  ritualPassThresholdPct?: number; // Ngưỡng % tối thiểu Luật 2 (mặc định 70 — trên 69% theo khoa học)
  ritualNeglectLawEnabled?: boolean; // Luật 2B: Bật chống bỏ sót lặp lại từng checkbox Nghi Thức (mặc định true)
  ritualMaxConsecutiveMisses?: number; // Số lần chốt ngày bỏ sót liên tiếp 1 checkbox bị tính vi phạm (mặc định 3; mốc N-1 sẽ nhắc "1 lần nữa không làm sẽ tính vi phạm")
  workShiftMode?: WorkShiftMode; // 'DAY' | 'NIGHT' (Mặc định 'DAY')
  dayShiftStartTime?: string; // Giờ bắt đầu đi làm Ca Ngày (mặc định "08:00", linh hoạt "07:00" / "08:00"...)
  nightShiftStartTime?: string; // Giờ bắt đầu đi làm Ca Đêm (mặc định "19:00", linh hoạt "19:00" / "20:00"...)
  nightShiftStartHour?: number; // Giờ bắt đầu ca đêm (legacy/fallback, mặc định 19)
  maxDailyTaskModifications?: number; // Hạn ngạch sửa/xóa Todo mỗi ngày (mặc định 3)
  maxMonthlyRestDays?: number; // Số Thẻ Ngày Nghỉ Có Phép tối đa mỗi tháng (mặc định 2)
  maxMonthlySurvivalDays?: number; // Số Thẻ Ngày Sinh Tồn (MVD) tối đa mỗi tháng (mặc định 4)
}

/** Nhật ký ghi nhận mỗi lần người dùng sửa tên hoặc xóa Todo (để kiểm soát kỷ luật) */
export interface TaskModificationLog {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: number;
  type: 'EDIT' | 'DELETE';
  goalId: string;
  goalTitle?: string;
  strikeId: string;
  oldTitle: string;
  newTitle?: string;
}

export interface WhitelistedAppItem {
  id: string;
  name: string;
  processName: string;
  category: 'SURVIVAL_COMM' | 'ESSENTIAL_FINANCE' | 'DECLARED_WORK_TOOL';
}

export interface MountainMilestoneItem {
  id: string;
  title: string;
  isCompleted: boolean;
  completedAt?: number;
}

/** Alias cho Checklist mục tiêu (giữ tương thích dữ liệu milestones cũ) */
export type GoalChecklistItem = MountainMilestoneItem;

export interface PeakGoalEntity {
  id: string;
  sessionId: string;
  title: string;
  description: string;
  futureSelfVow?: string; // Lời thề với bản thân tương lai ("Không để nói lời Giá như...")
  category?: string; // VD: "Ngoại Ngữ", "Sự Nghiệp", "Học Thuật", "Thể Chất"
  unit: string;
  targetMetric: number;
  currentMetric: number;
  progressPct: number; // 0..100
  targetDays?: number;
  targetEndTime?: number;
  milestones?: MountainMilestoneItem[];
  isCompleted: boolean;
  completedAt?: number;
  createdAt: number;
}

export interface ProofAnalysisResult {
  brightness: number; // 0..255
  sharpness: number; // Laplacian edge variance
  entropy: number; // 0..8
  isValid: boolean;
  reason?: string;
  source: 'UPLOAD' | 'CLIPBOARD' | 'WEBCAM' | 'SCREEN';
  capturedAt: number;
}

export interface RitualCheckItem {
  id: string;
  title: string;
  completedDates: Record<string, number>; // "YYYY-MM-DD" -> completedAt ms
  /** Ngày người dùng đánh dấu "Không phát sinh hôm nay (N/A)" — miễn tính vào danh sách cần check & không tính bỏ sót */
  skippedDates?: Record<string, { at: number; reason?: string }>;
  /** true = Nghi thức theo tình huống (VD: rửa bát sau khi ăn) — chỉ tính vào danh sách cần check khi hôm đó có phát sinh/kích hoạt */
  isConditional?: boolean;
  /** Ngày đã bấm "Có phát sinh hôm nay" cho nghi thức theo tình huống (YYYY-MM-DD -> timestamp) */
  activatedDates?: Record<string, number>;
  missedDates?: Record<string, number>; // "YYYY-MM-DD" -> timestamp chốt ngày mà bước này được lên lịch nhưng KHÔNG hoàn thành
  consecutiveMisses?: number; // Số ngày chốt liên tiếp gần nhất bị bỏ sót (đồng bộ khi chốt ngày)
  neglectViolationCount?: number; // Số lần bước này từng chạm mốc vi phạm do bỏ sót lặp lại
  lastNeglectViolationDate?: string; // YYYY-MM-DD — ngày gần nhất bị tính vi phạm Luật 2B cho bước này
  maxConsecutiveMissesOverride?: number; // Mốc riêng cho checkbox này (0 = miễn tính vi phạm riêng; 2..7 = số lần riêng)
  isCritical?: boolean; // Đánh dấu nghi thức sống còn (mặc định mốc 2 lần nếu không set override)
  createdAt?: number; // Dùng để Luật Núi không xử phạt thói quen vừa mới thêm vào
  daysOfWeek?: number[]; // 0=CN, 1=T2 ... 6=T7 (rỗng hoặc không có = mỗi ngày)
  estimatedMins?: number; // Thời lượng gợi ý khi chạy Routine Runner
}

export interface RitualGroupEntity {
  id: string;
  title: string; // VD: "Thói quen sau khi ngủ dậy", "Thói quen khi mới đi làm về", "Thói quen khi quyết định ngồi vào bàn học"
  subtitle?: string;
  iconType?: 'MORNING' | 'RETURN_HOME' | 'STUDY_DESK' | 'EVENING' | 'CUSTOM';
  items: RitualCheckItem[];
  createdAt: number;
}

export interface RitualDayCompletion {
  date: string; // YYYY-MM-DD
  completedAt: number;
  completedPomodoroMins: number;
  proofPhotoUri: string | null;
  proofAnalysis?: ProofAnalysisResult | null;
}

export interface RitualHabitEntity {
  id: string;
  goalId: string;
  title: string;
  timeWindowStart: string;
  timeWindowEnd: string;
  requiredPomodoroMins: number;
  requiresPhoto: boolean;
  completionsByDate: Record<string, RitualDayCompletion>;
  violatedDates: Record<string, boolean>;
}

export type StrikeStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'VIOLATED';

/**
 * goalId đặc biệt cho "Việc Vặt" (Side Quests) — các việc nhỏ không thuộc ngọn núi nào
 * (tắm rửa, giặt đồ, dọn nhà...). Dùng chung màn hình Tập Trung + Pomodoro nhưng
 * KHÔNG tính vào tiến độ / lịch sử của bất kỳ Đỉnh Núi nào và KHÔNG bị Luật Núi xử phạt.
 */
export const SIDE_QUEST_GOAL_ID = '__SIDE_QUESTS__';

export interface StrikeProofPhotoItem {
  id: string;
  uri: string;
  caption: string;
  capturedAt: number;
  pomodoroMins?: number;
}

export interface DailyStrikeTodoEntity {
  id: string;
  goalId: string; // Linked PeakGoalEntity.id
  date: string; // "YYYY-MM-DD"
  title: string;
  notes?: string; // Ghi chú chi tiết / các bước nhỏ khi tập trung làm Todo này
  activityType?: TodoActivityType; // Loại việc (Học tập / Công phá sâu / Việc vặt / Đi làm / Giải trí...)
  scheduledTime?: string;
  weightPct?: number;
  status: StrikeStatus;
  requiredPomodoroMins: number;
  completedPomodoroMins: number;
  pomodoroSessionsCount?: number;
  savedPomoSecondsLeft?: number | null;
  savedPomoTotalSeconds?: number | null;
  savedPomoSelectedMins?: number | null;
  requiresPhoto?: boolean; // Bật / Tắt Live PoW cho Todo này
  proofPhotoUri: string | null;
  proofPhotoCaption?: string;
  proofPhotosList?: StrikeProofPhotoItem[];
  proofAnalysis: ProofAnalysisResult | null;
  createdAt?: number;
  completedAt?: number;
  isMitToday?: boolean; // Nhiệm vụ quan trọng nhất bắt buộc xong trong ngày (MIT)
  linkedBookId?: string; // Gắn trực tiếp với quyển sách trong Thư Phòng Sách (nếu khởi chạy từ sách)
  budgetSubTaskId?: string; // Gắn trực tiếp với Pomodoro con trong mục Việc vặt của Quỹ ngày
}

export interface ReflectionJournalEntity {
  id: string;
  sessionId: string;
  goalId?: string; // Gắn với Ngọn Núi cụ thể
  date: string; // "YYYY-MM-DD"
  content: string;
  validWordCount: number;
  lexicalDiversityScore: number;
  submittedAt: number;
  focusRating: number; // 1..5
  repentanceNote: string;
  imageUris?: string[]; // Nhiều ảnh đính kèm (ảnh sổ tay, ảnh kết quả ngày...)
}

export type ViolationType =
  | 'DAILY_COMBINED'
  | 'MISSED_RITUAL'
  | 'REPEATED_RITUAL_SKIP'
  | 'UNFINISHED_STRIKE'
  | 'UNFINISHED_BUDGET'
  | 'MISSED_JOURNAL'
  | 'EMPTY_DAY'
  | 'POW_POMODORO_ABANDONED'
  | 'MANUAL_SIMULATION';

export interface ViolationSubLogItem {
  id: string;
  lawId?:
    | 'LAW_STRIKE'
    | 'LAW_RITUAL'
    | 'LAW_RITUAL_NEGLECT'
    | 'LAW_EMPTY_DAY'
    | 'LAW_JOURNAL'
    | 'OTHER';
  type: ViolationType;
  goalId?: string;
  goalTitle?: string;
  reason: string;
  details?: string[];
  timestamp?: number;
}

export interface ViolationRecord {
  id: string;
  sessionId: string;
  goalId?: string;
  goalTitle?: string;
  affectedGoalIds?: string[]; // Danh sách toàn bộ Đỉnh Núi có lỗi trong ngày vi phạm này
  timestamp: number;
  date: string;
  type: ViolationType;
  reason: string;
  previousStreak: number;
  newTargetEndTime: number;
  autoDetected?: boolean; // true = do Hệ thống Luật Núi tự động phát hiện
  details?: string[]; // Danh sách chi tiết tổng hợp các việc bị bỏ dở
  subLogs?: ViolationSubLogItem[]; // Nhật ký chi tiết từng lỗi đã mắc trong lần vi phạm ngày này (1 ngày = 1 vi phạm)
  errorCount?: number; // Tổng số lỗi cụ thể đã gộp trong ngày vi phạm này
  rootCause?: ViolationRootCause; // Nhãn khám nghiệm nguyên nhân (Post-Mortem)
  postMortemNote?: string; // Bài học rút ra để sửa hệ thống
}

export interface SacredScrollSnapshot {
  session: AscentSessionEntity;
  goals: PeakGoalEntity[];
  rituals: RitualHabitEntity[];
  ritualGroups?: RitualGroupEntity[];
  strikes: DailyStrikeTodoEntity[];
  journals: ReflectionJournalEntity[];
  violations: ViolationRecord[];
}

export interface SacredScrollEntity {
  id: string;
  sessionId: string;
  goalId?: string;
  title: string;
  mottoText: string;
  futureSelfVow?: string;
  sealedAt: number;
  totalDaysSpent: number;
  initialDaysCommitted: number;
  totalPomodoroHours: number;
  totalCompletedTodos?: number;
  totalProofPhotos?: number;
  totalJournals?: number;
  violationCount: number;
  sealHash: string;
  snapshotJson: string; // JSON string of SacredScrollSnapshot
  exportedPdfUri: string | null;
}

export type OptimizationCategory =
  | 'COMBO_TIME_SAVER'
  | 'LEARNING_HACK'
  | 'LIFE_TRICK'
  | 'IDEA_INSIGHT';

export type OptimizationStatus = 'NEW' | 'TESTING' | 'PROVEN';

export interface OptimizationNoteEntity {
  id: string;
  title: string;
  content: string;
  category: OptimizationCategory;
  goalId?: string;
  timeSavedHint?: string;
  isPinned?: boolean;
  appliedCount?: number;
  lastAppliedDate?: string;
  tags?: string[]; // Thẻ gắn kết liên app trong Sổ Ghi Chú & Tư Duy
  impactRating?: 1 | 2 | 3 | 4 | 5; // Độ đỉnh / Mức tác động
  status?: OptimizationStatus; // NEW | TESTING | PROVEN
  imageUris?: string[]; // Nhiều ảnh minh họa / sơ đồ / ảnh chụp mẹo tối ưu
  createdAt: number;
  updatedAt: number;
}

export type ScheduleSlotKind = 'CLIMB' | 'PREP_WORK' | 'SLEEP' | 'REST_ROUTINE' | 'BREAK_COMBO';

export interface DailyWorkShiftRecord {
  date: string; // Shift date YYYY-MM-DD
  shiftMode: WorkShiftMode;
  workStartTime: string; // HH:MM (mặc định theo giờ vào ca hiện tại, sửa tay được)
  workEndTime?: string; // HH:MM (tự điền khi bấm "Đã đi làm về" hoặc tự nhập)
  workStartMs?: number;
  workEndMs?: number;
  workDurationMins: number; // Tổng thời gian đi làm thực tế (phút)
  prepLockMins?: number; // Khóa cứng chuẩn bị trước ca (mặc định 60p, 0 nếu nghỉ làm)
  sleepOverrideMins?: number; // (Tùy chọn) Ghi đè số phút ngủ riêng cho ngày này
  isDayOffNoWork?: boolean; // true = hôm nay nghỉ làm (0p đi làm, 0p khóa chuẩn bị)
  confirmedAt: number;
}

export interface DailySleepRecord {
  date: string; // Shift date YYYY-MM-DD
  durationMins: number; // Tổng số phút ngủ thực tế của ngày này
  startTime?: string; // Tùy chọn: "22:30"
  endTime?: string; // Tùy chọn: "06:00"
  updatedAt: number;
}

export type ScheduleStrategyMode =
  | 'SMART_WEEKLY_ROTATION'
  | 'DAILY_ALL_PEAKS'
  | 'NEGLECTED_PRIORITY';

export interface ClimbingTimeSlotItem {
  id: string;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  kind: ScheduleSlotKind;
  goalId?: string;
  title: string;
  suggestedTask?: string;
  pomodoroMins: number;
  notes?: string;
}

export interface DayClimbingPlan {
  dayOfWeek: number; // 0=CN, 1=T2 ... 6=T7
  dayLabel: string;
  shiftMode: WorkShiftMode;
  slots: ClimbingTimeSlotItem[];
}

export type AIProviderType = 'GEMINI' | 'GROQ' | 'OPENROUTER';

export type AIEngineMode = 'INTERNAL_SMART' | 'EXTERNAL_LLM';

export interface AIClimbingSchedulePlan {
  id: string;
  createdAt: number;
  updatedAt: number;
  shiftMode: WorkShiftMode;
  strategyMode: ScheduleStrategyMode;
  dayWorkStartTime?: string; // e.g. "07:00" or "08:00" — Giờ vào làm Ca Ngày (để tự khóa 1 tiếng trước giờ làm)
  dayShiftClimbStart: string; // e.g. "20:00"
  dayShiftClimbEnd: string; // e.g. "24:00"
  nightReturnHomeTime: string; // e.g. "07:30"
  nightWakeUpTime: string; // e.g. "14:30"
  nightWorkStartTime: string; // e.g. "20:00"
  maxMountainsPerDay: number;
  aiReasoningSummary: string;
  aiCoachingTips?: string[];
  aiEngineMode?: AIEngineMode;
  aiProvider?: AIProviderType;
  aiModel?: string;
  aiResolvedModel?: string;
  customUserPrompt?: string;
  geminiApiKey?: string;
  externalApiKeys?: Partial<Record<AIProviderType, string>>;
  days: DayClimbingPlan[];
}

export type BookStatus = 'READING' | 'WANT_TO_READ' | 'COMPLETED' | 'PAUSED';

export interface BookHighlightNote {
  id: string;
  content: string;
  page?: number;
  imageUris?: string[]; // Nhiều ảnh chụp trang sách / sơ đồ tư duy đính kèm trích dẫn
  createdAt: number;
}

export interface BookReadingSessionLog {
  id: string;
  bookId: string;
  date: string; // YYYY-MM-DD (shift date)
  pagesRead: number;
  durationMins: number;
  note?: string;
  loggedAt: number;
}

export interface BookEntity {
  id: string;
  title: string;
  author?: string;
  category?: string;
  coverColor?: string;
  coverImageUri?: string; // Ảnh bìa tải lên (/api/books/files/..., data:, hoặc https://...)
  bookFileUri?: string; // File sách PDF / TXT / MD / HTML / EPUB lưu tại data/books/
  bookFileName?: string; // Tên gốc của tệp sách
  bookFileMime?: string; // MIME type tệp sách
  bookFileSizeBytes?: number; // Dung lượng tệp sách (bytes)
  readUrl?: string; // Link trang web đọc sách online
  status: BookStatus;
  totalPages: number;
  currentPage: number;
  linkedGoalId?: string;
  whyRead?: string;
  rating?: 1 | 2 | 3 | 4 | 5;
  highlights: BookHighlightNote[];
  startedAt?: number;
  completedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export type SuperAppId = 'MONK' | 'CHINESE' | 'TOOLS' | 'NOTES' | 'VAULT' | 'FITNESS' | 'BRAIN' | 'CAPTURE' | 'TRANSLATE';

export type CurrencyChartRange = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '2Y';

export type CurrencyNumberStyle = 'EU_VN' | 'US';

export interface CurrencyToolState {
  watchlist: string[];
  activeCurrency: string;
  baseAmountInput: string;
  chartBase: string;
  chartQuote: string;
  chartRange: CurrencyChartRange;
  numberStyle: CurrencyNumberStyle;
  splitDesktopMode?: boolean;
  cachedRatesUsd?: Record<string, number>;
  cachedRatesDate?: string;
  cachedRatesUpdatedAt?: number;
  cachedRatesSource?: string;
}

export type UtilityToolId =
  | 'CURRENCY'
  | 'PRO_CALC'
  | 'UNIT_CLOCK'
  | 'LUNAR_DATE'
  | 'SALARY_CALC'
  | 'SMART_CALC' // legacy alias normalized to SALARY_CALC
  | 'AMBIENT'
  | 'WELLNESS'
  | 'SCRATCHPAD'
  | 'QR_IMAGE'
  | 'CHINESE_TOOLS'
  | 'WHEEL'
  | 'TAROT';

export interface SalaryAllowanceItem {
  id: string;
  label: string;
  amount: number;
}

export interface UtilitySalaryConfig {
  baseSalary: number;
  standardWorkDays: number; // VD: 26, 24, 22
  hoursPerDay: number; // VD: 8
  actualWorkDays: number; // Mặc định = standardWorkDays
  useCustomHourlyRate?: boolean;
  customHourlyRate?: number;
  allowances: SalaryAllowanceItem[];
  ot150Hours: number;
  ot200Hours: number;
  ot390Hours: number;
  nightAllowanceMode: 'DIRECT' | 'BY_SHIFTS' | 'BY_HOURS_PCT';
  nightAllowanceDirect: number;
  nightShiftCount: number;
  nightShiftRate: number;
  nightHours: number;
  nightHourPct: number; // VD: 30 (%)
  deductInsurance: number;
  deductTax: number;
  deductOther: number;
}

export interface UtilitySalaryRecord {
  id: string;
  monthLabel: string; // VD: "12/2026"
  savedAt: number;
  baseSalaryActual: number;
  totalAllowances: number;
  totalOvertime: number;
  nightAllowance: number;
  grossTotal: number;
  totalDeductions: number;
  netTakeHome: number;
  otSummary: string;
  note?: string;
}

export interface DailyBudgetSubTask {
  id: string;
  title: string; // VD: "Tắm rửa", "Dọn phòng", "Giặt áo quần"
  targetMins: number; // VD: 15, 20, 30
  icon?: string;
  createdAt: number;
}

export interface DailyMountainBudgetAllocation {
  id: string;
  goalId: string; // PeakGoal id, SIDE_QUEST_GOAL_ID, hoặc custom bucket id
  title: string;
  icon: string;
  activityType: TodoActivityType;
  targetMins: number;
  subTasks?: DailyBudgetSubTask[]; // Danh sách Pomodoro con dành cho mục loại Việc vặt (CHORE)
  /** true = Nhiệm vụ tranh thủ làm thêm ngoài khung giờ quỹ chính thức (không trừ quỹ chính, không phạt Luật 1) */
  isBonusOffWindow?: boolean;
}

export interface DailyMountainBudgetPlan {
  date: string; // YYYY-MM-DD (shift date)
  returnHomeTime: string; // VD: "19:00"
  bedTime: string; // VD: "23:00"
  totalFreeMins: number; // VD: 240
  allocations: DailyMountainBudgetAllocation[];
  updatedAt: number;
}

export type TarotSpreadId =
  | 'DAILY'
  | 'YES_NO'
  | 'THREE_TIME'
  | 'DECISION'
  | 'LOVE'
  | 'CROSS_FIVE';

export type TarotTopicFocus = 'GENERAL' | 'LOVE' | 'CAREER' | 'FINANCE';

export interface UtilityTarotDrawnCard {
  cardId: string;
  positionLabel: string;
  reversed: boolean;
}

export interface UtilityTarotReading {
  id: string;
  timestamp: number;
  spreadId: TarotSpreadId;
  spreadTitle: string;
  topic: TarotTopicFocus;
  question: string;
  cards: UtilityTarotDrawnCard[];
  summary: string;
  personalNote?: string;
}

export interface UtilityCalcHistoryItem {
  id: string;
  expression: string;
  result: string;
  numericResult: number;
  note?: string;
  timestamp: number;
}

export interface UtilityCountdownItem {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  icon: string;
  color: string;
  note?: string;
}

export interface UtilityScratchpadTab {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface UtilityChineseVocabItem {
  id: string;
  hanzi: string;
  pinyin?: string;
  meaning?: string;
  createdAt: number;
}

export interface UtilityWheelPreset {
  id: string;
  title: string;
  options: string[];
}

export interface ToolsHubData {
  activeToolId: UtilityToolId;
  currency: CurrencyToolState;
  calcHistory?: UtilityCalcHistoryItem[];
  countdowns?: UtilityCountdownItem[];
  scratchpads?: UtilityScratchpadTab[];
  activeScratchpadId?: string;
  chineseVocabNotes?: UtilityChineseVocabItem[];
  wheelOptions?: string[];
  wheelPresets?: UtilityWheelPreset[];
  tarotReadings?: UtilityTarotReading[];
  salaryConfig?: UtilitySalaryConfig;
  salaryRecords?: UtilitySalaryRecord[];
}

export type VaultItemCategory = 'LOGIN' | 'CARD' | 'API_KEY' | 'SECURE_NOTE';

export interface VaultCustomField {
  id: string;
  label: string;
  value: string;
  hidden?: boolean;
}

/** Plaintext Vault Entry — ONLY exists in volatile RAM while Vault is unlocked. NEVER written plaintext to disk! */
export interface VaultEntry {
  id: string;
  category: VaultItemCategory;
  title: string;
  username?: string;
  password?: string;
  urls?: string[];
  totpSecret?: string;
  cardHolder?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  cardPin?: string;
  notes?: string;
  customFields?: VaultCustomField[];
  tags?: string[];
  isFavorite?: boolean;
  passwordUpdatedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface VaultDecryptedPayload {
  schemaVersion: 1;
  entries: VaultEntry[];
  updatedAt: number;
}

/** Zero-Knowledge AES-256-GCM Encrypted Envelope stored on disk inside db.passwordVault */
export interface EncryptedPasswordVaultEnvelope {
  version: 1;
  cipher: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  usesKeyFile: boolean;
  keyFileHint?: string;
  autoLockMins: number;
  clipboardClearSecs: number;
  lockOnWindowBlur?: boolean;
  browserBridgeEnabled?: boolean;
  itemCountHint?: number;
  createdAt: number;
  updatedAt: number;
}

export type DiaryMood = 'RADIANT' | 'CALM' | 'NEUTRAL' | 'TIRED' | 'STRESSED';

export interface DiaryNoteEntity {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  content: string; // Markdown rich notes
  mood: DiaryMood;
  energyLevel?: 1 | 2 | 3 | 4 | 5;
  gratitudeItems?: string[];
  highlightOfDay?: string;
  tags: string[];
  isPinned?: boolean;
  isFavorite?: boolean;
  imageUris?: string[];
  createdAt: number;
  updatedAt: number;
}

export type MindsetSourceType = 'SELF_INSIGHT' | 'BOOK' | 'PERSON' | 'MEDIA';

export type MindsetDomain =
  | 'SELF_PSYCHOLOGY'
  | 'CAREER_DISCIPLINE'
  | 'MONEY_WEALTH'
  | 'RELATIONSHIPS'
  | 'HEALTH_LIFESTYLE'
  | 'PHILOSOPHY';

export type MindsetMasteryStage = 'NEW' | 'PRACTICING' | 'INTERNALIZED';

export interface MindsetNoteEntity {
  id: string;
  title: string;
  coreQuote: string;
  elaboration: string;
  actionableTakeaway?: string;
  sourceType: MindsetSourceType;
  sourceName?: string;
  sourceUrl?: string;
  linkedBookId?: string;
  domain: MindsetDomain;
  masteryStage: MindsetMasteryStage;
  reviewCount: number;
  lastReviewedDate?: string;
  tags: string[];
  isPinned?: boolean;
  isFavorite?: boolean;
  imageUris?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface NotesHubData {
  diaryEntries: DiaryNoteEntity[];
  mindsetNotes: MindsetNoteEntity[];
  privacyDiaryBlur: boolean;
  customPrompts?: string[];
}

export type HuayuCategoryId =
  | 'all'
  | 'music'
  | 'brainhack'
  | 'listening'
  | 'speaking'
  | 'reading'
  | 'vocab'
  | 'grammar'
  | 'exam'
  | 'dictionary'
  | 'video';

export type HuayuLevel = 'all' | 'beginner' | 'intermediate' | 'advanced';

export interface HuayuResourceItem {
  id: string;
  title: string;
  url: string;
  category: Exclude<HuayuCategoryId, 'all'>;
  level: HuayuLevel;
  tags: string[];
  featured?: boolean;
  desc: string;
  tips?: string;
  pricing?: string;
  isCustom?: boolean;
  createdAt?: number;
}

export interface HuayuSongLine {
  hanzi: string;
  pinyin: string;
  meaning: string;
  clozeTarget?: string; // Key phrase blanked out in Cloze Quiz mode
}

export interface HuayuSongVocab {
  hanzi: string;
  pinyin: string;
  meaning: string;
  note?: string;
}

export interface HuayuSongItem {
  id: string;
  titleHanzi: string;
  titlePinyin: string;
  titleVi: string;
  artist: string;
  level: Exclude<HuayuLevel, 'all'>;
  bpmFeel: string;
  moodTags: string[];
  youtubeUrl: string;
  whyGreat: string;
  lines: HuayuSongLine[];
  vocab: HuayuSongVocab[];
  isCustom?: boolean;
  createdAt?: number;
}

export type HuayuMethodStatus = 'TRYING' | 'MASTERED';

export interface HuayuHubData {
  favorites: string[];
  customResources: HuayuResourceItem[];
  themeMode?: 'dark' | 'light';
  customSongs?: HuayuSongItem[];
  learnedSongIds?: string[];
  methodStatuses?: Record<string, HuayuMethodStatus>;
}

export type FinanceWalletType =
  | 'CASH'
  | 'BANK'
  | 'EWALLET'
  | 'CREDIT_CARD'
  | 'SAVINGS'
  | 'INVESTMENT';

export type FinanceTransactionType = 'EXPENSE' | 'INCOME' | 'TRANSFER';

export type FinanceBudgetGroup = 'NEEDS' | 'WANTS' | 'SAVINGS';

export type FinanceRecurringFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface FinanceWallet {
  id: string;
  name: string;
  type: FinanceWalletType;
  initialBalance: number; // VND (âm nếu thẻ tín dụng đang có dư nợ ban đầu)
  creditLimit?: number; // Hạn mức thẻ tín dụng (chỉ dùng cho CREDIT_CARD)
  color: string;
  icon: string;
  note?: string;
  includeInNetWorth: boolean;
  archived?: boolean;
  createdAt: number;
}

export interface FinanceCategory {
  id: string;
  name: string;
  type: 'EXPENSE' | 'INCOME';
  icon: string;
  color: string;
  budgetGroup?: FinanceBudgetGroup; // NEEDS (50%) | WANTS (30%) | SAVINGS (20%)
  isSystem?: boolean;
}

export interface FinanceTransaction {
  id: string;
  type: FinanceTransactionType;
  amount: number; // Số tiền dương (VND)
  date: string; // YYYY-MM-DD
  walletId: string; // Ví nguồn (EXPENSE/TRANSFER) hoặc ví đích (INCOME)
  toWalletId?: string; // Ví đích khi TRANSFER
  categoryId?: string; // Không bắt buộc khi TRANSFER
  note: string;
  tags?: string[];
  receiptImageUris?: string[]; // Ảnh hóa đơn / biên lai lưu ở /api/proofs
  recurringId?: string;
  debtId?: string;
  savingsGoalId?: string;
  createdAt: number;
}

export interface FinanceBudget {
  id: string;
  categoryId: string; // 'ALL_EXPENSE' (ngân sách tổng tháng) hoặc ID danh mục chi
  monthKey: string; // 'DEFAULT' (áp dụng mọi tháng) hoặc 'YYYY-MM'
  limitAmount: number;
}

export interface FinanceSavingsContribution {
  id: string;
  amount: number; // Dương = nạp, Âm = rút
  date: string; // YYYY-MM-DD
  note?: string;
  walletId?: string;
  transactionId?: string;
  createdAt: number;
}

export interface FinanceSavingsGoal {
  id: string;
  name: string;
  icon: string;
  color: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string; // YYYY-MM-DD
  linkedWalletId?: string;
  note?: string;
  isCompleted?: boolean;
  contributions: FinanceSavingsContribution[];
  createdAt: number;
}

export interface FinanceRecurringBill {
  id: string;
  title: string;
  type: 'EXPENSE' | 'INCOME';
  amount: number;
  walletId: string;
  categoryId: string;
  frequency: FinanceRecurringFrequency;
  nextDueDate: string; // YYYY-MM-DD
  active: boolean;
  note?: string;
  lastPaidDate?: string;
  createdAt: number;
}

export interface FinanceDebtPayment {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  walletId?: string;
  note?: string;
  transactionId?: string;
  createdAt: number;
}

export interface FinanceDebtRecord {
  id: string;
  direction: 'I_OWE' | 'OWED_TO_ME'; // I_OWE = Tôi đi vay (phải trả), OWED_TO_ME = Tôi cho vay (phải thu)
  personName: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string; // YYYY-MM-DD
  note?: string;
  isSettled: boolean;
  payments: FinanceDebtPayment[];
  createdAt: number;
}

export interface FinanceRule503020Config {
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
}

export interface FinanceHubData {
  currency: string; // Mặc định 'VND'
  privacyMode: boolean;
  rule503020: FinanceRule503020Config;
  wallets: FinanceWallet[];
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
  budgets: FinanceBudget[];
  savingsGoals: FinanceSavingsGoal[];
  recurringBills: FinanceRecurringBill[];
  debts: FinanceDebtRecord[];
}

export type MuscleGroupId =
  | 'shoulders'
  | 'chest'
  | 'back'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

export type ExerciseEquipment = 'BARBELL' | 'DUMBBELL' | 'CABLE' | 'MACHINE' | 'BODYWEIGHT';

export type ExerciseMovementPattern = 'PUSH' | 'PULL' | 'LEGS_HIP' | 'CORE_ISO';

export type ExerciseDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface FitnessExercise {
  id: string;
  nameVi: string;
  nameEn: string;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  subPartLabel: string;
  equipment: ExerciseEquipment;
  pattern: ExerciseMovementPattern;
  difficulty: ExerciseDifficulty;
  recommendedSetsReps: string;
  restSeconds: number;
  whyItWorks: string;
  formCues: string[];
  commonMistakes: string[];
  breathingCue: string;
  isHomeFriendly?: boolean;
  isVideoFeatured?: boolean;
  isCustom?: boolean;
  createdAt?: number;
}

export interface WorkoutSetLog {
  id: string;
  weightKg: number;
  reps: number;
  completed: boolean;
  isWarmup?: boolean;
}

export interface WorkoutExerciseLog {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroupId;
  sets: WorkoutSetLog[];
  note?: string;
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  templateId?: string;
  startedAt: number;
  finishedAt: number;
  durationMins: number;
  exercises: WorkoutExerciseLog[];
  totalVolumeKg: number;
  totalCompletedSets: number;
  xpEarned: number;
  musclesTrained: MuscleGroupId[];
  note?: string;
}

export interface ActiveWorkoutDraft {
  id: string;
  title: string;
  templateId?: string;
  startedAt: number;
  exercises: WorkoutExerciseLog[];
  note?: string;
}

export interface WeeklySplitDayPlan {
  dayOfWeek: number; // 1=T2 ... 6=T7, 0=CN
  title: string;
  templateId?: string;
  focusMuscles: MuscleGroupId[];
  isRestDay?: boolean;
}

export interface BodyMetricRecord {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg?: number;
  bodyFatPct?: number;
  waistCm?: number;
  note?: string;
  createdAt: number;
}

export interface FitnessHubData {
  weightUnit: 'kg' | 'lb';
  weeklyTargets?: Partial<Record<MuscleGroupId, number>>;
  checklistExercises?: Partial<Record<MuscleGroupId, string[]>>;
  workoutLogs: WorkoutSessionLog[];
  activeWorkout?: ActiveWorkoutDraft | null;
  customExercises?: FitnessExercise[];
  favoriteExerciseIds?: string[];
  selectedSplitPresetId?: string;
  weeklySplitPlan?: WeeklySplitDayPlan[];
  bodyMetrics?: BodyMetricRecord[];
  syncToMonkTimeAudit?: boolean;
}

/* =========================================================================
   MINI-APP #7: BRAIN GYM — LUYỆN NÃO KHOA HỌC (MINDSHARP)
   ========================================================================= */

export type BrainDrillId =
  | 'SPEED_MATH'
  | 'DUAL_N_BACK'
  | 'STROOP_SWITCH'
  | 'TASK_SWITCH'
  | 'LOGIC_MATRIX'
  | 'MEMORY_SPAN'
  | 'DETECTIVE_CASE';

export type BrainPillarId =
  | 'ARITHMETIC'
  | 'WORKING_MEMORY'
  | 'INHIBITION'
  | 'LOGIC'
  | 'AGILITY';

export type BrainSubTab = 'ARENA' | 'PROFILE' | 'SCIENCE';

export type BrainDifficultyTier = 'EASY' | 'MEDIUM' | 'HARD';

export interface BrainDrillProgress {
  level: number; // Adaptive difficulty level 1..10 (or N=1..5 for Dual N-Back)
  xp: number;
  bestScore: number;
  bestAccuracyPct: number;
  bestAvgReactionMs: number | null;
  bestSwitchCostMs?: number | null;
  sessionsCount: number;
  lastPlayedDate: string | null;
}

export interface BrainTrainingSessionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  drillId: BrainDrillId;
  difficultyTier?: BrainDifficultyTier;
  isDailyCircuit?: boolean;
  durationSecs: number;
  score: number;
  accuracyPct: number; // 0..100
  avgReactionMs: number;
  switchCostMs?: number | null; // For TASK_SWITCH & STROOP_SWITCH
  levelBefore: number;
  levelAfter: number;
  correctCount: number;
  totalCount: number;
  maxCombo: number;
  nBackLevel?: number;
  loggedAt: number;
}

export interface BrainHubData {
  drillProgress: Record<BrainDrillId, BrainDrillProgress>;
  sessions: BrainTrainingSessionRecord[];
  dailyGoalMins: number;
  dailyCircuitCompletedDates: string[];
  soundEnabled: boolean;
  mathInputMode: 'CHOICE' | 'TYPING';
  difficultyTier: BrainDifficultyTier;
  autoSyncToMonkAudit: boolean;
  skippedBriefingDrills?: BrainDrillId[];
  solvedDetectiveCaseIds?: string[];
}

/* =========================================================================
   MINI-APP #8: SPARKSTREAM — HỘP BẮT SÓNG & GHI NHỚ THÔNG MINH (THAY ZALO CLOUD)
   ========================================================================= */

export type SparkCaptureKind = 'VIDEO' | 'STORY' | 'MINDSET' | 'QUOTE' | 'IDEA' | 'LINK';

export type SparkCaptureStatus = 'INBOX' | 'REVIEWED' | 'MASTERED';

export type SparkLinkPlatform = 'FACEBOOK' | 'YOUTUBE' | 'TIKTOK' | 'INSTAGRAM' | 'X' | 'WEB';

export type SparkCaptureSubTab = 'STREAM' | 'FLASHBACK' | 'INBOX';

export type SparkViewLayout = 'CARDS' | 'ZALO_FEED';

export interface SparkLinkMeta {
  url: string;
  domain: string;
  platform: SparkLinkPlatform;
  platformLabel?: string;
  title?: string;
  description?: string;
  thumbnailUrl?: string;
  youtubeVideoId?: string;
  fetchedAt?: number;
}

export interface SparkFollowUpNote {
  id: string;
  text: string;
  createdAt: number;
}

export interface SparkCaptureItem {
  id: string;
  date: string; // YYYY-MM-DD
  kind: SparkCaptureKind;
  status: SparkCaptureStatus;
  title?: string;
  content: string;
  takeaway?: string;
  link?: SparkLinkMeta | null;
  imageUris?: string[];
  tags: string[];
  followUps?: SparkFollowUpNote[];
  isPinned?: boolean;
  isFavorite?: boolean;
  reviewCount: number;
  lastReviewedAt?: number;
  promotedToMindsetId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CaptureHubData {
  items: SparkCaptureItem[];
  viewLayout: SparkViewLayout;
  customTags: string[];
  dailyFlashbackReviewedDates: string[];
}

/* =========================================================================
   MINI-APP #9: GOOGLE DỊCH NHANH 5 NGÔN NGỮ (TRANSLATE)
   ========================================================================= */

export type TranslateLangCode = 'vi' | 'zh-CN' | 'en' | 'ja' | 'ko';
export type TranslateSourceLang = 'auto' | TranslateLangCode;

export interface TranslateDictEntry {
  word: string;
  reverseTranslations: string[];
}

export interface TranslateDictGroup {
  pos: string;
  terms: string[];
  entries: TranslateDictEntry[];
}

export interface TranslateDefinitionItem {
  gloss: string;
  example?: string;
}

export interface TranslateDefinitionGroup {
  pos: string;
  entries: TranslateDefinitionItem[];
}

export interface TranslateResultPayload {
  ok: boolean;
  translatedText: string;
  detectedSourceLang?: TranslateLangCode;
  sourceTranslit?: string;
  targetTranslit?: string;
  spellSuggestion?: string;
  alternatives?: string[];
  dict?: TranslateDictGroup[];
  definitions?: TranslateDefinitionGroup[];
  examples?: string[];
  engine?: 'google' | 'mymemory';
  error?: string;
}

export interface TranslateHistoryItem {
  id: string;
  sourceLang: TranslateSourceLang;
  targetLang: TranslateLangCode;
  detectedSourceLang?: TranslateLangCode;
  sourceText: string;
  translatedText: string;
  sourceTranslit?: string;
  targetTranslit?: string;
  createdAt: number;
}

export interface TranslateHubData {
  sourceLang: TranslateSourceLang;
  targetLang: TranslateLangCode;
  history: TranslateHistoryItem[];
  saved: TranslateHistoryItem[];
}

export interface MonkDatabaseSchema {
  session: AscentSessionEntity;
  peakGoals: PeakGoalEntity[];
  ritualGroups?: RitualGroupEntity[];
  ritualHabits: RitualHabitEntity[];
  dailyStrikes: DailyStrikeTodoEntity[];
  reflectionJournals: ReflectionJournalEntity[];
  sacredScrolls: SacredScrollEntity[];
  violations: ViolationRecord[];
  taskModificationLogs?: TaskModificationLog[];
  optimizationNotes?: OptimizationNoteEntity[];
  climbingSchedulePlan?: AIClimbingSchedulePlan | null;
  focusSessionLogs?: FocusSessionLogEntity[];
  savedScheduleProfiles?: SavedScheduleProfile[];
  dailyWorkShiftLogs?: Record<string, DailyWorkShiftRecord>;
  dailySleepLogs?: Record<string, DailySleepRecord>;
  dailyBriefings?: Record<string, DailyBriefingRecord>;
  dailyMountainBudgets?: Record<string, DailyMountainBudgetPlan>;
  lastMountainBudgetTemplate?: DailyMountainBudgetPlan | null;
  books?: BookEntity[];
  bookReadingLogs?: BookReadingSessionLog[];
  readingDailyGoalPages?: number;
  readingDailyGoalMins?: number;
  huayuHub?: HuayuHubData;
  toolsHub?: ToolsHubData;
  financeHub?: unknown; // Legacy preserved passively for backward compatibility
  notesHub?: NotesHubData;
  passwordVault?: EncryptedPasswordVaultEnvelope | null;
  fitnessHub?: FitnessHubData;
  brainHub?: BrainHubData;
  captureHub?: CaptureHubData;
  translateHub?: TranslateHubData;
}

export type ConfirmDeleteTarget =
  | { kind: 'GOAL'; id: string; title: string; strikeCount: number }
  | { kind: 'RITUAL_GROUP'; id: string; title: string; itemCount: number };

export interface ZoomedPhotoItem {
  id?: string;
  uri: string;
  title: string;
  caption: string;
  dateStr: string;
  strikeId?: string;
}

export interface ZoomedPhotoPayload {
  uri: string;
  title: string;
  caption: string;
  dateStr: string;
  items?: ZoomedPhotoItem[];
  activeIndex?: number;
  strikeId?: string;
  photoId?: string;
}
