import {
  ExerciseDifficulty,
  ExerciseEquipment,
  ExerciseMovementPattern,
  FitnessExercise,
  MuscleGroupId,
  WeeklySplitDayPlan,
} from '../types/models';

export interface MuscleSubPart {
  id: string;
  nameVi: string;
  nameEn: string;
  location: string;
  role: string;
  keyTip: string;
  keyExerciseIds: string[];
}

export interface MuscleInsightCallout {
  kind: 'GOLD' | 'BIOMECHANICS' | 'MISTAKE' | 'INJURY';
  title: string;
  content: string;
}

export interface MuscleGroupSpec {
  id: MuscleGroupId;
  order: number; // 1..11 đúng thứ tự trong video
  nameVi: string;
  nameEn: string;
  latinName: string;
  color: string;
  colorGlow: string;
  badgeTag?: string; // VD: "👑 Lớn nhất cơ thể", "⚡ Chiếm 2/3 bắp tay"
  shortTagline: string;
  bodyRegion: 'UPPER_PUSH' | 'UPPER_PULL' | 'ARMS' | 'CORE' | 'LOWER';
  viewPriority: 'FRONT' | 'BACK' | 'BOTH';
  biomechanicalFunction: string;
  aestheticImpact: string;
  recommendedFrequency: string;
  defaultWeeklyTargetSets: number; // Số hiệp tối ưu/tuần (MEV-MAV)
  optimalSetsRange: string;
  subParts: MuscleSubPart[];
  insights: MuscleInsightCallout[];
  goldenRule: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  subtitle: string;
  splitGroup: 'PPL' | 'UPPER_LOWER' | 'FULL_BODY' | 'HOME';
  estimatedMins: number;
  targetMuscles: MuscleGroupId[];
  exercises: Array<{
    exerciseId: string;
    defaultSets: number;
    defaultReps: number;
    defaultWeightKg: number;
  }>;
}

export interface WeeklySplitPreset {
  id: string;
  name: string;
  subtitle: string;
  daysPerWeek: number;
  bestFor: string;
  days: WeeklySplitDayPlan[];
}

export const EQUIPMENT_META: Record<
  ExerciseEquipment,
  { label: string; icon: string; color: string }
> = {
  BARBELL: { label: 'Tạ đòn (Barbell)', icon: '🏋️', color: '#60A5FA' },
  DUMBBELL: { label: 'Tạ đơn (Dumbbell)', icon: '💪', color: '#FACC15' },
  CABLE: { label: 'Máy cáp (Cable)', icon: '⛓️', color: '#38BDF8' },
  MACHINE: { label: 'Máy tập (Machine)', icon: '⚙️', color: '#A78BFA' },
  BODYWEIGHT: { label: 'Trọng lượng cơ thể / Xà', icon: '🤸', color: '#4ADE80' },
};

export const PATTERN_META: Record<
  ExerciseMovementPattern,
  { label: string; color: string }
> = {
  PUSH: { label: 'Đẩy (Push)', color: '#F87171' },
  PULL: { label: 'Kéo (Pull)', color: '#60A5FA' },
  LEGS_HIP: { label: 'Chân & Hông (Lower)', color: '#E879F9' },
  CORE_ISO: { label: 'Core & Cô lập', color: '#38BDF8' },
};

export const DIFFICULTY_META: Record<
  ExerciseDifficulty,
  { label: string; color: string }
> = {
  BEGINNER: { label: 'Cơ bản', color: '#4ADE80' },
  INTERMEDIATE: { label: 'Trung cấp', color: '#FACC15' },
  ADVANCED: { label: 'Nâng cao', color: '#FB7185' },
};

export const MUSCLE_GROUPS_11: MuscleGroupSpec[] = [
  {
    id: 'shoulders',
    order: 1,
    nameVi: 'Vai (Cơ Delta)',
    nameEn: 'Shoulders',
    latinName: 'Deltoid (3 Heads)',
    color: '#A78BFA',
    colorGlow: 'rgba(167, 139, 250, 0.42)',
    badgeTag: '📐 Tạo bờ vai rộng 3D',
    shortTagline: 'Cơ tròn bọc đỉnh vai gồm 3 bó (Trước • Giữa • Sau) quyết định độ rộng & vẻ đẹp 3D từ mọi góc nhìn.',
    bodyRegion: 'UPPER_PUSH',
    viewPriority: 'BOTH',
    biomechanicalFunction:
      'Nâng cánh tay về phía trước (Delta trước), dang tay sang ngang (Delta giữa) và kéo cánh tay ra phía sau (Delta sau).',
    aestheticImpact:
      'Tạo bờ vai ngang vạm vỡ, làm vòng eo trông nhỏ lại rõ rệt (hiệu ứng chữ V). Muốn vai tròn đẹp ở cả góc nhìn trước, ngang và sau thì bắt buộc tập đủ cả 3 bó.',
    recommendedFrequency: '2 – 3 buổi / tuần',
    defaultWeeklyTargetSets: 12,
    optimalSetsRange: '10 – 16 hiệp/tuần',
    subParts: [
      {
        id: 'front-delt',
        nameVi: 'Delta Trước (Front Delt)',
        nameEn: 'Anterior Deltoid',
        location: 'Mặt trước khớp vai',
        role: 'Nâng cánh tay lên về phía trước.',
        keyTip: 'Đã được kích hoạt rất nhiều trong mọi bài đẩy ngực (Bench Press) và đẩy vai (Shoulder Press), không cần quá tải riêng.',
        keyExerciseIds: ['ex-ohp-db', 'ex-bench-flat', 'ex-incline-press'],
      },
      {
        id: 'side-delt',
        nameVi: 'Delta Giữa (Side Delt)',
        nameEn: 'Lateral Deltoid',
        location: 'Mặt ngoài bả vai',
        role: 'Dang cánh tay sang ngang cơ thể.',
        keyTip: 'Đây là bó cơ QUAN TRỌNG NHẤT tạo cảm giác bờ vai rộng ngang! Ưu tiên Lateral Raise đều đặn.',
        keyExerciseIds: ['ex-lateral-raise', 'ex-cable-lateral-raise'],
      },
      {
        id: 'rear-delt',
        nameVi: 'Delta Sau (Rear Delt)',
        nameEn: 'Posterior Deltoid',
        location: 'Mặt sau vai, nối liền lưng trên',
        role: 'Kéo cánh tay ra phía sau và xoay ngoài khớp vai.',
        keyTip: 'Bó cơ bị nhiều người QUÊN NHẤT! Tập đều bằng Reverse Fly & Face Pull để vai tròn 3D và chống gù lưng.',
        keyExerciseIds: ['ex-reverse-fly', 'ex-face-pull'],
      },
    ],
    insights: [
      {
        kind: 'GOLD',
        title: 'Bí mật của bờ vai rộng (Wide Shoulders)',
        content:
          'Delta trước nhận rất nhiều khối lượng gián tiếp khi đẩy ngực. Độ rộng ngang thực sự của khung vai đến từ Delta Giữa — hãy đặt Lateral Raise làm bài chủ lực!',
      },
      {
        kind: 'MISTAKE',
        title: 'Bỏ quên Delta Sau khiến vai mất cân đối',
        content:
          'Chỉ tập đẩy mà quên Delta Sau sẽ khiến vai bị kéo chúi về trước (gù vai) và nhìn từ góc ngang/sau bị xẹp. Luôn thêm Reverse Fly hoặc Face Pull mỗi tuần.',
      },
      {
        kind: 'BIOMECHANICS',
        title: '3 bó cơ = 3 góc vận động khác nhau',
        content:
          'Press đánh mạnh Delta Trước + Giữa; Lateral Raise cô lập Delta Giữa; Reverse Fly cô lập Delta Sau. Phối hợp cả 3 để vai đẹp từ mọi góc độ.',
      },
    ],
    goldenRule: 'Đừng chỉ đẩy vai (Press) — hãy luôn ghép Lateral Raise (vai rộng) + Reverse Fly (vai sau 3D).',
  },
  {
    id: 'chest',
    order: 2,
    nameVi: 'Ngực (Cơ Ngực Lớn)',
    nameEn: 'Chest',
    latinName: 'Pectoralis Major (3 Fiber Angles)',
    color: '#F87171',
    colorGlow: 'rgba(248, 113, 113, 0.42)',
    badgeTag: '🛡️ Thớ cơ 3 góc độ',
    shortTagline: 'Một khối cơ duy nhất nhưng các thớ cơ chạy theo 3 hướng (Trên • Giữa • Dưới) nên cần đa dạng góc đẩy.',
    bodyRegion: 'UPPER_PUSH',
    viewPriority: 'FRONT',
    biomechanicalFunction:
      'Đẩy vật nặng ra xa cơ thể (như đẩy một cánh cửa nặng) và ép/khép cánh tay ngang qua trước ngực.',
    aestheticImpact:
      'Tạo khuôn ngực vuông vức, dày dặn từ xương đòn xuống chân ngực — điểm nhấn quyền lực nhất ở mặt trước thân trên.',
    recommendedFrequency: '2 buổi / tuần',
    defaultWeeklyTargetSets: 12,
    optimalSetsRange: '10 – 16 hiệp/tuần',
    subParts: [
      {
        id: 'upper-chest',
        nameVi: 'Ngực Trên (Upper Chest)',
        nameEn: 'Clavicular Head',
        location: 'Sát xương đòn, phần trên khuôn ngực',
        role: 'Đẩy theo phương chếch lên trên (~30°).',
        keyTip: 'Yếu tố tạo dáng ngực đầy đặn sang trọng nhất — cần Incline Press đều đặn!',
        keyExerciseIds: ['ex-incline-press'],
      },
      {
        id: 'middle-chest',
        nameVi: 'Ngực Giữa (Middle Chest)',
        nameEn: 'Sternal Head',
        location: 'Trung tâm khối cơ ngực',
        role: 'Đẩy ngang vuông góc thân người và ép ngang.',
        keyTip: 'Xây nền tảng độ dày và sức mạnh đẩy tổng thể bằng Flat Bench Press & Push-Ups.',
        keyExerciseIds: ['ex-bench-flat', 'ex-push-up', 'ex-cable-fly'],
      },
      {
        id: 'lower-chest',
        nameVi: 'Ngực Dưới (Lower Chest)',
        nameEn: 'Costal Fibers',
        location: 'Đường viền chân ngực dưới',
        role: 'Đẩy chếch xuống dưới và ép xuống.',
        keyTip: 'Chest Dips (hơi đổ người về trước) cắt sắc nét đường chân ngực cực tốt.',
        keyExerciseIds: ['ex-chest-dips'],
      },
    ],
    insights: [
      {
        kind: 'MISTAKE',
        title: 'Tại sao nhiều người đẩy ngực mãi nhưng Ngực Trên vẫn lép?',
        content:
          'Rất nhiều người CHỈ tập đẩy ghế ngang (Flat Bench Press) rồi thắc mắc sao phần sát xương đòn không phát triển. Do các thớ cơ ngực chạy theo 3 hướng khác nhau, bạn BẮT BUỘC phải có góc ghế dốc lên (Incline 30°)!',
      },
      {
        kind: 'BIOMECHANICS',
        title: 'Công thức 3 góc chuẩn không cần phức tạp',
        content:
          'Giữ Flat Press cho ngực giữa + Thêm Incline Press cho ngực trên + Thêm Dips cho ngực dưới. Đủ cả 3 góc là khuôn ngực nở đều toàn diện.',
      },
    ],
    goldenRule: 'Đừng chỉ đẩy ngang (Flat) — kết hợp đủ Incline Press (Trên) + Flat Press (Giữa) + Dips (Dưới).',
  },
  {
    id: 'back',
    order: 3,
    nameVi: 'Lưng (Xô • Cầu Vai • Giữa & Dưới Lưng)',
    nameEn: 'Back',
    latinName: 'Lats • Traps • Rhomboids • Erector Spinae',
    color: '#60A5FA',
    colorGlow: 'rgba(96, 165, 250, 0.42)',
    badgeTag: '🦅 Dáng chữ V + Độ dày 3D',
    shortTagline: 'Tổ hợp nhiều cơ lớn phối hợp cùng nhau — hướng kéo (Dọc vs Ngang) quyết định lưng RỘNG hay DÀY.',
    bodyRegion: 'UPPER_PULL',
    viewPriority: 'BACK',
    biomechanicalFunction:
      'Làm nhiệm vụ ĐỐI LẬP với ngực: KÉO vật nặng về phía cơ thể (kéo từ trên xuống & kéo ngang vào bụng) và giữ thẳng cột sống.',
    aestheticImpact:
      'Cơ xô (Lats) bung rộng như đôi cánh tạo dáng chữ V (V-taper); cơ cầu vai & cơ trám tạo độ dày nổi khối 3D cực ngầu khi nhìn từ phía sau và góc nghiêng.',
    recommendedFrequency: '2 buổi / tuần',
    defaultWeeklyTargetSets: 14,
    optimalSetsRange: '12 – 18 hiệp/tuần',
    subParts: [
      {
        id: 'lats',
        nameVi: 'Cơ Xô (Lats)',
        nameEn: 'Latissimus Dorsi',
        location: 'Trải rộng dưới nách dọc hai bên lưng như đôi cánh',
        role: 'Kéo cánh tay từ trên xuống và áp sát thân người.',
        keyTip: 'Cơ lớn nhất vùng lưng — quyết định ĐỘ RỘNG và dáng chữ V! Đánh bằng Pull-Up & Lat Pulldown.',
        keyExerciseIds: ['ex-pull-up', 'ex-lat-pulldown'],
      },
      {
        id: 'traps',
        nameVi: 'Cơ Cầu Vai (Traps)',
        nameEn: 'Trapezius',
        location: 'Chạy từ cổ xuống giữa lưng hình cánh diều',
        role: 'Nâng, kéo lùi và ổn định xương bả vai.',
        keyTip: 'Được xây rất dày qua các bài kéo ngang nặng (Row) và Deadlift.',
        keyExerciseIds: ['ex-db-row', 'ex-seated-cable-row', 'ex-deadlift'],
      },
      {
        id: 'rhomboids',
        nameVi: 'Cơ Trám / Giữa Lưng (Rhomboids)',
        nameEn: 'Rhomboids & Mid-Back',
        location: 'Nằm sâu giữa 2 xương bả vai',
        role: 'Ép 2 xương bả vai lại gần nhau, chống gù lưng.',
        keyTip: 'Tạo ĐỘ DÀY trung tâm lưng (Mid-Back) khi tập Row kéo về phía bụng.',
        keyExerciseIds: ['ex-db-row', 'ex-seated-cable-row'],
      },
      {
        id: 'lower-back',
        nameVi: 'Lưng Dưới (Lower Back)',
        nameEn: 'Erector Spinae',
        location: 'Dọc 2 bên cột sống thắt lưng',
        role: 'Giữ cột sống thẳng vững chắc khi gập người & nâng tạ.',
        keyTip: 'Tăng cường qua Back Extension, RDL và Deadlift với form lưng thẳng tuyệt đối.',
        keyExerciseIds: ['ex-back-extension', 'ex-rdl', 'ex-deadlift'],
      },
    ],
    insights: [
      {
        kind: 'BIOMECHANICS',
        title: 'Hướng kéo thay đổi hoàn toàn vùng cơ phát triển',
        content:
          'Kéo DỌC từ trên xuống (Pull-up, Lat Pulldown) xây Cơ Xô làm lưng RỘNG hơn (Wider). Kéo NGANG vào bụng (Rows) xây Giữa Lưng làm lưng DÀY hơn (Thicker). Bạn cần TẬP CẢ HAI!',
      },
      {
        kind: 'GOLD',
        title: 'Cảnh báo kinh điển: Mid-Back = 0 sets!',
        content:
          'Nhiều người chỉ kéo xà/kéo xô mà bỏ qua bài chèo tạ ngang (Row), khiến giữa lưng (Mid-Back) bị lõm và mỏng khi nhìn nghiêng.',
      },
    ],
    goldenRule: 'Kéo Dọc (Pull-Up / Pulldown) để RỘNG xô + Kéo Ngang (Rows) để DÀY lưng — luôn tập đủ cả 2 hướng.',
  },
  {
    id: 'biceps',
    order: 4,
    nameVi: 'Tay Trước (Cơ Nhị Đầu)',
    nameEn: 'Biceps',
    latinName: 'Biceps Brachii (2 Heads) + Brachialis',
    color: '#FACC15',
    colorGlow: 'rgba(250, 204, 21, 0.42)',
    badgeTag: '💪 2 đầu + Cơ ẩn Brachialis',
    shortTagline: '"Bi" = 2 đầu (Dài & Ngắn) gập khuỷu và xoay ngửa lòng bàn tay; kết hợp cơ ẩn Brachialis đẩy bắp tay dày lên.',
    bodyRegion: 'ARMS',
    viewPriority: 'FRONT',
    biomechanicalFunction:
      'Hai nhiệm vụ: (1) Gập khớp khuỷu tay, và (2) Xoay ngửa lòng bàn tay hướng lên trên (Supination).',
    aestheticImpact:
      'Tạo đỉnh chuột tay (biceps peak) sắc nét và bề dày cánh tay đầy uy lực khi gập tay hoặc mặc áo thun.',
    recommendedFrequency: '2 – 3 buổi / tuần',
    defaultWeeklyTargetSets: 10,
    optimalSetsRange: '8 – 14 hiệp/tuần',
    subParts: [
      {
        id: 'biceps-long-head',
        nameVi: 'Đầu Dài (Long Head)',
        nameEn: 'Outer / Long Head',
        location: 'Mặt ngoài bắp tay trước',
        role: 'Tạo chiều cao đỉnh chuột (peak) của bắp tay.',
        keyTip: 'Kích hoạt cực mạnh khi khuỷu tay đặt hơi lùi sau thân (Incline Dumbbell Curl).',
        keyExerciseIds: ['ex-incline-curl', 'ex-regular-curl'],
      },
      {
        id: 'biceps-short-head',
        nameVi: 'Đầu Ngắn (Short Head)',
        nameEn: 'Inner / Short Head',
        location: 'Mặt trong bắp tay trước',
        role: 'Tạo độ đầy và bề rộng bắp tay khi nhìn trực diện.',
        keyTip: 'Đánh tốt bằng Regular Curl ngửa lòng bàn tay & Preacher/Concentration Curl.',
        keyExerciseIds: ['ex-regular-curl', 'ex-preacher-curl'],
      },
      {
        id: 'brachialis',
        nameVi: 'Cơ Cánh Tay Ẩn (Brachialis)',
        nameEn: 'Brachialis',
        location: 'Nằm ngay BÊN DƯỚI cơ nhị đầu',
        role: 'Gập khuỷu tay cực khỏe khi lòng bàn tay hướng vào nhau.',
        keyTip: 'Khi Brachialis to lên, nó ĐẨY Biceps nhô cao lên và làm toàn bộ cánh tay trông dày hơn hẳn! Tập bằng Hammer Curl.',
        keyExerciseIds: ['ex-hammer-curl'],
      },
    ],
    insights: [
      {
        kind: 'BIOMECHANICS',
        title: 'Xoay cổ tay đổi hẳn nhóm cơ tác động',
        content:
          'Cuốn tạ thường (lòng bàn tay NGỬA lên) đánh sâu vào 2 đầu Biceps (nhờ chức năng xoay ngửa). Hammer Curl (lòng bàn tay ÚP VÀO NHAU) đánh mạnh vào Brachialis bên dưới để đẩy bắp tay dày ra.',
      },
      {
        kind: 'GOLD',
        title: 'Combo tối ưu cho tay trước đầy đặn',
        content:
          'Chỉ cần duy trì đều cả 2 kiểu: Regular Curl (lòng bàn tay ngửa) + Hammer Curl (kiểu búa) là kích thích trọn vẹn từ đỉnh chuột đến chiều dày cánh tay.',
      },
    ],
    goldenRule: 'Luôn tập đủ cả 2 kiểu: Regular Curl (ngửa tay) + Hammer Curl (đánh Brachialis làm dày tay).',
  },
  {
    id: 'triceps',
    order: 5,
    nameVi: 'Tay Sau (Cơ Tam Đầu)',
    nameEn: 'Triceps',
    latinName: 'Triceps Brachii (3 Heads)',
    color: '#FB923C',
    colorGlow: 'rgba(251, 146, 60, 0.42)',
    badgeTag: '⚡ Chiếm 2/3 kích thước bắp tay!',
    shortTagline: '"Tri" = 3 đầu ở mặt sau cánh tay — chiếm tới 2/3 chu vi bắp tay! Đầu Dài chỉ giãn hết khi giơ tay QUA ĐẦU.',
    bodyRegion: 'ARMS',
    viewPriority: 'BACK',
    biomechanicalFunction:
      'Duỗi thẳng khớp khuỷu tay (đối nghịch với Biceps). Riêng Đầu Dài còn vắt qua khớp vai nên tham gia duỗi vai.',
    aestheticImpact:
      'Chiếm ~66% (2/3) tổng kích thước cánh tay trên! Nếu muốn bắp tay to vạm vỡ và có đường móng ngựa rõ nét, tay sau quan trọng HƠN CẢ tay trước.',
    recommendedFrequency: '2 – 3 buổi / tuần',
    defaultWeeklyTargetSets: 10,
    optimalSetsRange: '8 – 14 hiệp/tuần',
    subParts: [
      {
        id: 'triceps-long-head',
        nameVi: 'Đầu Dài (Long Head) — Lớn nhất',
        nameEn: 'Long Head',
        location: 'Mặt trong-sau cánh tay, bó cơ lớn nhất trong 3 đầu',
        role: 'Duỗi khuỷu và vắt qua khớp vai.',
        keyTip: 'CHỈ được kéo giãn tối đa khi cánh tay đưa LÊN QUA ĐẦU! Bắt buộc có Overhead Tricep Extension.',
        keyExerciseIds: ['ex-overhead-tricep-ext', 'ex-skull-crusher'],
      },
      {
        id: 'triceps-lateral-head',
        nameVi: 'Đầu Ngoài (Lateral Head)',
        nameEn: 'Lateral Head',
        location: 'Mặt ngoài sau cánh tay (tạo hình móng ngựa)',
        role: 'Tạo lực duỗi khuỷu sắc nét khi tay xuôi thân.',
        keyTip: 'Cable Pushdown và Diamond Push-Ups kích hoạt cực đã.',
        keyExerciseIds: ['ex-tricep-pushdown', 'ex-diamond-pushup'],
      },
      {
        id: 'triceps-medial-head',
        nameVi: 'Đầu Trong (Medial Head)',
        nameEn: 'Medial Head',
        location: 'Nằm sâu sát khớp khuỷu',
        role: 'Hoạt động bền bỉ ở mọi bài duỗi khuỷu và đẩy.',
        keyTip: 'Đánh tốt với Pushdown, Close-Grip Bench và Dips.',
        keyExerciseIds: ['ex-tricep-pushdown', 'ex-diamond-pushup'],
      },
    ],
    insights: [
      {
        kind: 'GOLD',
        title: 'Sự thật ít người để ý: Tay sau chiếm 2/3 bắp tay!',
        content:
          'Rất nhiều người muốn tay to lại chỉ suốt ngày cuốn Biceps. Thực tế Triceps chiếm gần 2/3 thể tích cánh tay trên — muốn tay to nhanh, hãy đầu tư nghiêm túc cho Triceps!',
      },
      {
        kind: 'BIOMECHANICS',
        title: 'Tại sao chỉ kéo cáp Pushdown là CHƯA ĐỦ?',
        content:
          'Đầu Dài (bó lớn nhất của Triceps) là đầu DUY NHẤT vắt qua khớp vai. Khi tay xuôi xuống (Pushdown), nó không giãn hết được. Hãy thêm Overhead Extension (tay giơ qua đầu) để giãn tối đa Đầu Dài!',
      },
    ],
    goldenRule: 'Kết hợp Pushdown (Đầu ngoài & trong) + Overhead Extension (giãn tối đa Đầu Dài lớn nhất).',
  },
  {
    id: 'forearms',
    order: 6,
    nameVi: 'Cẳng Tay (Gập & Duỗi Cổ Tay)',
    nameEn: 'Forearms',
    latinName: 'Wrist Flexors & Extensors',
    color: '#F472B6',
    colorGlow: 'rgba(244, 114, 182, 0.42)',
    badgeTag: '✊ Hoàn thiện vẻ đẹp cả cánh tay',
    shortTagline: 'Gồm nhiều cơ nhỏ gom thành 2 nhóm chính (Gập mặt trong • Duỗi mặt ngoài) — cẳng tay khỏe giúp cả cánh tay "chốt hạ" hoàn hảo.',
    bodyRegion: 'ARMS',
    viewPriority: 'BOTH',
    biomechanicalFunction:
      'Nhóm Gập (Flexors) siết chặt lực nắm & cuốn cổ tay vào; Nhóm Duỗi (Extensors) kéo ngửa cổ tay và ổn định khớp cổ tay khi nâng nặng.',
    aestheticImpact:
      'Cẳng tay nở nang, nổi gân khiến toàn bộ cánh tay trông cân đối, "hoàn thiện" (finished) ngay cả khi mặc áo sơ mi xắn tay hay áo phông thường ngày — đồng thời tăng lực nắm cho Deadlift & Pull-Up!',
    recommendedFrequency: '2 – 4 buổi / tuần',
    defaultWeeklyTargetSets: 8,
    optimalSetsRange: '6 – 12 hiệp/tuần',
    subParts: [
      {
        id: 'forearm-flexors',
        nameVi: 'Nhóm Cơ Gập (Flexors)',
        nameEn: 'Inside of Forearm',
        location: 'Mặt trong cẳng tay (phía lòng bàn tay)',
        role: 'Siết lực nắm tay (Grip) và gập cổ tay về phía trong.',
        keyTip: 'Tập trực tiếp bằng Wrist Curl và Farmer’s Walk / Dead Hang.',
        keyExerciseIds: ['ex-wrist-curl', 'ex-farmers-walk'],
      },
      {
        id: 'forearm-extensors',
        nameVi: 'Nhóm Cơ Duỗi (Extensors & Brachioradialis)',
        nameEn: 'Outside of Forearm',
        location: 'Mặt ngoài/trên cẳng tay (phía mu bàn tay)',
        role: 'Kéo ngửa mu bàn tay lên và tạo bề dày phần trên cẳng tay.',
        keyTip: 'Reverse Curl (cuốn tạ úp tay) là bài vua cho mặt ngoài cẳng tay!',
        keyExerciseIds: ['ex-reverse-curl', 'ex-hammer-curl'],
      },
    ],
    insights: [
      {
        kind: 'GOLD',
        title: 'Đừng chỉ chờ cẳng tay "tự to" khi cầm tạ!',
        content:
          'Cẳng tay có hoạt động phụ khi cầm tạ, nhưng nếu muốn chúng THỰC SỰ nổi khối và không bị bé hơn bắp tay trên, hãy tập trực tiếp bằng Wrist Curl + Reverse Curl.',
      },
      {
        kind: 'BIOMECHANICS',
        title: 'Lực nắm mạnh mở khóa toàn bộ các bài lưng & chân',
        content:
          'Rất nhiều người bỏ dở hiệp Pull-Up hay Deadlift vì mỏi tay nắm trước khi lưng/đùi kịp mỏi. Cẳng tay khỏe là bệ phóng sức mạnh cho cả cơ thể.',
      },
    ],
    goldenRule: 'Tập trực tiếp cả mặt trong (Wrist Curl) lẫn mặt ngoài (Reverse Curl) để cánh tay trông hoàn chỉnh.',
  },
  {
    id: 'abs',
    order: 7,
    nameVi: 'Bụng & Lõi Core',
    nameEn: 'Abs & Core',
    latinName: 'Rectus • Obliques • Transverse Abdominis',
    color: '#38BDF8',
    colorGlow: 'rgba(56, 189, 248, 0.42)',
    badgeTag: '💎 Đai lưng tự nhiên + 6 múi',
    shortTagline: 'Xây độ dày múi bằng tập luyện, và làm lộ múi bằng giảm mỡ cơ thể (Body Fat). Core giữ vững cột sống trong mọi bài tạ nặng!',
    bodyRegion: 'CORE',
    viewPriority: 'FRONT',
    biomechanicalFunction:
      'Nhiệm vụ số 1 là giữ CỘT SỐNG ỔN ĐỊNH (anti-extension/anti-rotation) trong mọi bài Squat, Deadlift, Overhead Press; đồng thời gập thân và xoay eo.',
    aestheticImpact:
      'Vòng eo săn gọn, 6 múi sâu sắc nét và đường V-line cơ liên sườn là dấu ấn đỉnh cao của một hình thể thẩm mỹ.',
    recommendedFrequency: '2 – 4 buổi / tuần',
    defaultWeeklyTargetSets: 10,
    optimalSetsRange: '8 – 14 hiệp/tuần',
    subParts: [
      {
        id: 'rectus-abdominis',
        nameVi: 'Cơ Bụng Thẳng — 6 Múi (Rectus Abdominis)',
        nameEn: 'Six-Pack Muscle',
        location: 'Chính giữa thành bụng (thực chất là 1 khối cơ duy nhất chia ngăn bởi dải gân)',
        role: 'Gập thân trước và nâng xương chậu (cuộn bụng dưới).',
        keyTip: 'Tập có kháng lực tăng dần (Weighted/Cable Crunch + Hanging Leg Raise) để các múi dày và sâu hơn.',
        keyExerciseIds: ['ex-cable-crunch', 'ex-hanging-leg-raise'],
      },
      {
        id: 'obliques',
        nameVi: 'Cơ Liên Sườn / Chéo Bụng (Obliques)',
        nameEn: 'Side Core',
        location: 'Chạy dọc 2 bên hông sườn',
        role: 'Xoay thân và chống nghiêng/xoắn cột sống.',
        keyTip: 'Russian Twist, Pallof Press hoặc Bicycle Crunch giúp eo gọn và rõ đường cắt 2 bên.',
        keyExerciseIds: ['ex-russian-twist'],
      },
      {
        id: 'transverse-abdominis',
        nameVi: 'Cơ Bụng Ngang Sâu (Transverse Abdominis)',
        nameEn: 'Deep Natural Weight Belt',
        location: 'Lớp sâu nhất bọc ngang quanh vòng eo',
        role: 'Siết chặt tạo áp lực ổ bụng như một chiếc ĐAI LƯNG TẬP GYM TỰ NHIÊN bảo vệ cột sống!',
        keyTip: 'Plank chuẩn (gồng bụng, cuộn nhẹ hông, không võng lưng) và hít nén hơi (bracing) khi Squat/Deadlift.',
        keyExerciseIds: ['ex-plank'],
      },
    ],
    insights: [
      {
        kind: 'GOLD',
        title: 'Ai cũng có 6 múi — vấn đề là lớp mỡ phủ bên trên!',
        content:
          'Công thức bất biến: TẬP LUYỆN (Crunches, Leg Raises, Planks) để XÂY múi cơ dày lên, và GIẢM MỠ (thâm hụt calo / dinh dưỡng sạch) để LÀM LỘ chúng ra!',
      },
      {
        kind: 'BIOMECHANICS',
        title: 'Lõi Core hoạt động trong mọi bài tạ đa khớp',
        content:
          'Mỗi lần bạn Squat, Deadlift hay đẩy Overhead Press, lớp cơ Transverse Abdominis sâu bên trong đang làm việc hết công suất để khóa chặt cột sống không bị gãy gập.',
      },
    ],
    goldenRule: 'Xây múi bằng gập bụng/nâng chân/Plank + Lộ múi bằng siết mỡ cơ thể (theo dõi cân nặng & vòng eo).',
  },
  {
    id: 'glutes',
    order: 8,
    nameVi: 'Cơ Mông (Glutes)',
    nameEn: 'Glutes',
    latinName: 'Gluteus Maximus • Medius • Minimus',
    color: '#E879F9',
    colorGlow: 'rgba(232, 121, 249, 0.45)',
    badgeTag: '👑 CƠ LỚN NHẤT CƠ THỂ!',
    shortTagline: 'Cơ LỚN NHẤT & KHỎE NHẤT toàn bộ cơ thể người! Mông yếu khiến lưng dưới phải gánh thay → nguy cơ chấn thương cao.',
    bodyRegion: 'LOWER',
    viewPriority: 'BACK',
    biomechanicalFunction:
      'Đẩy hông về phía trước (Hip Extension — như khi đứng lên từ Squat hoặc khóa hông Deadlift) và ổn định xương chậu khi bước đi/chạy.',
    aestheticImpact:
      'Tạo nền móng thân dưới cân đối, khỏe khoắn khi nhìn nghiêng & nhìn sau, giúp mặc quần đứng dáng cực đẹp và tăng sức bật thể thao.',
    recommendedFrequency: '2 – 3 buổi / tuần',
    defaultWeeklyTargetSets: 12,
    optimalSetsRange: '10 – 16 hiệp/tuần',
    subParts: [
      {
        id: 'glute-maximus',
        nameVi: 'Cơ Mông Lớn (Gluteus Maximus)',
        nameEn: 'Primary Hip Extensor',
        location: 'Khối cơ chính lớn nhất vùng mông',
        role: 'Đẩy hông bùng nổ về trước khi đứng dậy, chạy nước rút, nâng tạ.',
        keyTip: 'Hip Thrust, Deep Squat, Deadlift & Lunges kích hoạt cực đại!',
        keyExerciseIds: ['ex-hip-thrust', 'ex-squat', 'ex-deadlift', 'ex-lunges'],
      },
      {
        id: 'glute-medius',
        nameVi: 'Cơ Mông Nhỡ & Bé (Gluteus Medius/Minimus)',
        nameEn: 'Hip Stabilizers',
        location: 'Phần trên-ngoài hông',
        role: 'Giữ hông thăng bằng khi đứng 1 chân và ngăn gối đổ vào trong.',
        keyTip: 'Các bài 1 chân như Lunges / Bulgarian Split Squat rèn sự ổn định khớp hông cực tốt.',
        keyExerciseIds: ['ex-lunges', 'ex-hip-thrust'],
      },
    ],
    insights: [
      {
        kind: 'GOLD',
        title: '👑 Bật mí từ video: Cơ LỚN NHẤT cơ thể không phải Ngực hay Lưng!',
        content:
          'Rất nhiều người đoán nhầm là Ngực, Lưng hay Đùi trước — nhưng thực tế Cơ Mông (Glutes) mới là khối cơ đơn lớn nhất trong toàn bộ cơ thể bạn!',
      },
      {
        kind: 'INJURY',
        title: '⚠️ Cảnh báo: Mông yếu → Lưng dưới phải gánh thay → Chấn thương!',
        content:
          'Cơ mông khỏe không chỉ để đẹp. Khi cơ mông yếu hoặc bị "ngủ quên" do ngồi nhiều, cột sống thắt lưng (Lower Back) phải gánh thay lực đẩy hông mỗi khi cúi nâng vật nặng — đó là nguồn cơn hàng đầu gây đau & thoát vị lưng dưới.',
      },
    ],
    goldenRule: 'Đừng ngại tập mông (Hip Thrust, Squat, Deadlift, Lunge) — đó là động cơ lớn nhất bảo vệ cột sống của bạn!',
  },
  {
    id: 'quads',
    order: 9,
    nameVi: 'Đùi Trước (Cơ Tứ Đầu Đùi)',
    nameEn: 'Quads',
    latinName: 'Quadriceps Femoris (4 Heads)',
    color: '#818CF8',
    colorGlow: 'rgba(129, 140, 248, 0.42)',
    badgeTag: '🦵 4 bó cơ • Xuống sâu mới ăn!',
    shortTagline: '"Quad" = 4 đầu cơ lớn mặt trước đùi, chuyên duỗi khớp gối. Độ sâu biên độ (Deep ROM) quyết định độ phát triển!',
    bodyRegion: 'LOWER',
    viewPriority: 'FRONT',
    biomechanicalFunction:
      'Duỗi thẳng khớp gối (như khi đạp bàn đạp, đứng lên từ Squat hoặc đá chân về trước).',
    aestheticImpact:
      'Xây đôi chân trụ vững chãi, đường cong đùi ngoài (sweep) và giọt nước trên gối sắc nét — chấm dứt nỗi ám ảnh "chân que tăm" (skip leg day).',
    recommendedFrequency: '2 buổi / tuần',
    defaultWeeklyTargetSets: 12,
    optimalSetsRange: '10 – 16 hiệp/tuần',
    subParts: [
      {
        id: 'quad-rectus',
        nameVi: 'Cơ Thẳng Đùi (Rectus Femoris)',
        nameEn: 'Middle Quad',
        location: 'Chạy dọc chính giữa mặt trước đùi (vắt qua cả khớp hông)',
        role: 'Duỗi gối và gập hông — cần Leg Extension để kích thích tối đa.',
        keyTip: 'Squat ít kích thích trọn vẹn cơ thẳng đùi bằng Leg Extension — hãy phối hợp cả 2!',
        keyExerciseIds: ['ex-leg-extension', 'ex-squat'],
      },
      {
        id: 'quad-vasti',
        nameVi: '3 Cơ Rộng (Vastus Lateralis • Medialis • Intermedius)',
        nameEn: 'Outer Sweep & Teardrop VMO',
        location: 'Bọc ngoài, trong (hình giọt nước gần gối) và sâu mặt trước đùi',
        role: 'Sinh lực duỗi gối chủ lực khi xuống sâu Squat / Leg Press.',
        keyTip: 'Càng xuống SÂU (đùi song song hoặc thấp hơn mặt sàn), 3 cơ rộng càng phải gánh lực nhiều hơn!',
        keyExerciseIds: ['ex-squat', 'ex-leg-press', 'ex-lunges'],
      },
    ],
    insights: [
      {
        kind: 'MISTAKE',
        title: '⚠️ Bỏ thói quen "Ego Lifting" — chất tạ nặng rồi nhún vài phân!',
        content:
          'Nếu bạn lắp tạ thật nặng rồi chỉ nhún xuống vài cm (half squat), đùi trước bị mất phần lớn kích thích tăng cơ. Xuống SÂU hết biên độ với mức tạ bạn kiểm soát hoàn toàn mới là chìa khóa tăng trưởng thực sự!',
      },
      {
        kind: 'BIOMECHANICS',
        title: 'Kết hợp Đa khớp sâu + Cô lập Leg Extension',
        content:
          'Squat / Leg Press / Lunge xây nền tảng toàn khối đùi trước; Leg Extension hoàn thiện riêng cơ Rectus Femoris chính giữa đùi.',
      },
    ],
    goldenRule: 'Giảm cái tôi, hạ tạ vừa sức và xuống SÂU hết biên độ — độ sâu là thức ăn của cơ đùi trước!',
  },
  {
    id: 'hamstrings',
    order: 10,
    nameVi: 'Đùi Sau (Cơ Gân Khoeo)',
    nameEn: 'Hamstrings',
    latinName: 'Biceps Femoris • Semitendinosus • Semimembranosus',
    color: '#F59E0B',
    colorGlow: 'rgba(245, 158, 11, 0.42)',
    badgeTag: '⚖️ 2 chức năng • Bảo vệ khớp gối',
    shortTagline: 'Mặt sau đùi có ĐÚNG 2 NHIỆM VỤ riêng biệt (Gập gối & Duỗi hông). Bỏ quên đùi sau so với đùi trước sẽ gây đau khớp gối!',
    bodyRegion: 'LOWER',
    viewPriority: 'BACK',
    biomechanicalFunction:
      'Gồm 2 chức năng rõ rệt: (1) Gập khớp gối (Knee Flexion), và (2) Phối hợp với cơ mông duỗi thẳng khớp hông (Hip Hinge) khi đứng dậy từ tư thế cúi.',
    aestheticImpact:
      'Tạo đường cong đùi sau dày khỏe khi nhìn từ góc ngang và phía sau, giúp cặp chân cân đối thẩm mỹ thay vì chỉ phồng mỗi mặt trước.',
    recommendedFrequency: '2 buổi / tuần',
    defaultWeeklyTargetSets: 10,
    optimalSetsRange: '8 – 14 hiệp/tuần',
    subParts: [
      {
        id: 'ham-knee-flex',
        nameVi: 'Chức năng 1: Gập Khớp Gối (Knee Flexion)',
        nameEn: 'Leg Curl Pattern',
        location: 'Kích hoạt toàn bộ 4 đầu cơ đùi sau (kể cả đầu ngắn Biceps Femoris)',
        role: 'Kéo gót chân gập về phía mông.',
        keyTip: 'Bắt buộc có Leg Curl (nằm hoặc ngồi máy móc đùi sau, hoặc bóng/khăn trượt tại nhà).',
        keyExerciseIds: ['ex-leg-curl', 'ex-sliding-ham-curl'],
      },
      {
        id: 'ham-hip-hinge',
        nameVi: 'Chức năng 2: Duỗi Hông (Hip Hinge)',
        nameEn: 'Romanian Deadlift Pattern',
        location: 'Kéo giãn cực sâu các sợi cơ đùi sau ở vùng gần hông',
        role: 'Đẩy hông về sau rồi kéo thẳng thân đứng dậy.',
        keyTip: 'Romanian Deadlift (RDL) với lưng thẳng, gối hơi chùng là bài vua xây độ dày đùi sau!',
        keyExerciseIds: ['ex-rdl'],
      },
    ],
    insights: [
      {
        kind: 'BIOMECHANICS',
        title: '1 bài không bao giờ là đủ cho Đùi Sau!',
        content:
          'Leg Curl tập chức năng 1 (Gập gối). Romanian Deadlift (RDL) tập chức năng 2 (Duỗi hông). Để phát triển 100% cơ đùi sau, bạn cần tập ĐỦ CẢ HAI dạng chuyển động!',
      },
      {
        kind: 'INJURY',
        title: '⚠️ Mất cân bằng Đùi Trước / Đùi Sau → Đau & Chấn Thương Gối!',
        content:
          'Đa số người tập chăm Đùi Trước (Squat/Leg Press) nhưng tập Đùi Sau ít hơn rất nhiều. Sự lệch tỷ lệ lực này kéo căng dây chằng và dễ dẫn tới đau khớp gối lâu dài.',
      },
    ],
    goldenRule: 'Luôn ghép 1 bài Gập gối (Leg Curl) + 1 bài Gập hông (RDL) và giữ cân bằng với khối lượng tập Đùi Trước.',
  },
  {
    id: 'calves',
    order: 11,
    nameVi: 'Bắp Chân (Cơ Bụng Chân & Cơ Dép)',
    nameEn: 'Calves',
    latinName: 'Gastrocnemius & Soleus',
    color: '#FB7185',
    colorGlow: 'rgba(251, 113, 133, 0.42)',
    badgeTag: '💎 Hình kim cương • Tập nhiều buổi/tuần',
    shortTagline: 'Gồm 2 lớp cơ (Bụng chân hình kim cương & Cơ dép bên dưới) — Gối thẳng vs Gối gập tác động 2 cơ khác nhau! Cần tập thường xuyên 3+ buổi/tuần.',
    bodyRegion: 'LOWER',
    viewPriority: 'BACK',
    biomechanicalFunction:
      'Duỗi cổ chân / chúi mũi bàn chân xuống dưới (nhón gót — Plantar Flexion) giúp đẩy cơ thể tiến lên khi đi, chạy, bật nhảy.',
    aestheticImpact:
      'Đôi bắp chân cắt nét hình viên kim cương giúp thân dưới khỏe khoắn khi mặc quần short — chi tiết nhỏ nhưng tách biệt người tập chuyên nghiệp với người mới.',
    recommendedFrequency: '3 – 4 buổi / tuần (Tần suất cao)',
    defaultWeeklyTargetSets: 12,
    optimalSetsRange: '10 – 16 hiệp/tuần',
    subParts: [
      {
        id: 'gastrocnemius',
        nameVi: 'Cơ Bụng Chân (Gastrocnemius)',
        nameEn: 'Diamond-Shaped Upper Calf',
        location: 'Lớp cơ hình viên kim cương lớn nổi rõ phía trên bắp chân',
        role: 'Chạy qua CẢ khớp gối và cổ chân — hoạt động mạnh nhất khi CHÂN THẲNG.',
        keyTip: 'Tập bằng Standing Calf Raise (nhón gót đứng thẳng gối), dừng 1-2 giây ở đáy giãn sâu!',
        keyExerciseIds: ['ex-standing-calf-raise', 'ex-single-leg-calf-raise'],
      },
      {
        id: 'soleus',
        nameVi: 'Cơ Dép (Soleus)',
        nameEn: 'Deep Lower Calf',
        location: 'Nằm sâu bên dưới Gastrocnemius, tạo bề dày phần dưới cẳng chân',
        role: 'Chỉ vắt qua cổ chân — nhận phần lớn tải khi GỐI GẬP 90°.',
        keyTip: 'Tập bằng Seated Calf Raise (ngồi gập gối đặt tạ trên đùi rồi nhón gót)!',
        keyExerciseIds: ['ex-seated-calf-raise'],
      },
    ],
    insights: [
      {
        kind: 'BIOMECHANICS',
        title: 'Góc khớp gối thay đổi hoàn toàn cơ bắp chân nào hoạt động',
        content:
          'Thẳng gối (Standing Calf Raise) đánh vào Cơ Bụng Chân (Gastrocnemius). Gập gối 90° (Seated Calf Raise) chuyển tải sang Cơ Dép bên dưới (Soleus). Hãy tập cả 2 để bắp chân dày và sắc nét!',
      },
      {
        kind: 'GOLD',
        title: 'Bí quyết đánh thức "bắp chân lì đòn": Tập tần suất cao!',
        content:
          'Vì bắp chân quen gánh trọng lượng cơ thể cả ngày nên hồi phục rất nhanh và phản hồi cực tốt với TẦN SUẤT CAO — hãy tập bắp chân 3 buổi/tuần (VD: T2 • T4 • T6) thay vì chỉ tập 1 lần rồi bỏ quên!',
      },
    ],
    goldenRule: 'Đừng nhấp nhanh nảy gân! Hạ sâu kéo giãn đáy 1–2s, tập đủ Đứng (thẳng gối) + Ngồi (gập gối), 3 buổi/tuần.',
  },
];

export const MUSCLE_GROUP_MAP: Record<MuscleGroupId, MuscleGroupSpec> = MUSCLE_GROUPS_11.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MuscleGroupId, MuscleGroupSpec>
);

export const BUILT_IN_EXERCISES: FitnessExercise[] = [
  // ==================== 1. SHOULDERS ====================
  {
    id: 'ex-ohp-db',
    nameVi: 'Đẩy Vai Tạ Đơn Ngồi / Đứng',
    nameEn: 'Dumbbell Shoulder Press',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['triceps', 'abs'],
    subPartLabel: 'Delta Trước & Giữa',
    equipment: 'DUMBBELL',
    pattern: 'PUSH',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 8–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Xây dựng khối lượng tổng thể và sức mạnh đẩy thẳng đứng cho Delta Trước + Delta Giữa, đồng thời huy động lõi Core giữ thẳng cột sống.',
    formCues: [
      'Đưa khuỷu tay hơi chếch về phía trước ~30° (mặt phẳng xương bả vai), không mở bành 90° gây kẹt khớp vai.',
      'Gồng chặt bụng, không ưỡn cong lưng dưới khi đẩy tạ lên đỉnh.',
      'Hạ tạ có kiểm soát xuống ngang tai rồi đẩy thẳng lên gần chạm nhau.',
    ],
    commonMistakes: [
      'Ưỡn quá mức lưng dưới biến bài đẩy vai thành đẩy ngực dốc.',
      'Mở khuỷu tay ngang hàng 180° dễ gây đau chóp xoay khớp vai.',
    ],
    breathingCue: 'Hít sâu gồng bụng trước khi đẩy, thở ra khi đẩy tạ vượt điểm nặng nhất.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-lateral-raise',
    nameVi: 'Dang Vai Ngang Tạ Đơn',
    nameEn: 'Dumbbell Lateral Raise',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Delta Giữa (Vai Rộng)',
    equipment: 'DUMBBELL',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 12–18 reps',
    restSeconds: 60,
    whyItWorks:
      'Bài tập số 1 trong video để đánh thẳng vào Delta Giữa (Side Delt) — tạo chiều rộng khung vai V-taper rõ rệt nhất.',
    formCues: [
      'Hơi đổ người về trước 10°, khuỷu tay hơi mềm không khóa cứng.',
      'Nghĩ cảm giác "đẩy nắm tạ sang 2 bức tường hai bên" thay vì nhún cầu vai lên.',
      'Nâng tay ngang tầm vai, dừng 0.5 giây rồi hạ chậm 2–3 giây kiểm soát.',
    ],
    commonMistakes: [
      'Chọn tạ quá nặng rồi lắc hông lấy đà, khiến cầu vai gánh hết lực.',
      'Nhấc cao tạ quá đầu hoặc gồng cổ vai lên tai.',
    ],
    breathingCue: 'Thở ra khi dang tạ lên ngang vai, hít vào khi hạ chậm.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-cable-lateral-raise',
    nameVi: 'Dang Vai Ngang Với Cáp',
    nameEn: 'Cable Lateral Raise',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Delta Giữa (Căng Liên Tục)',
    equipment: 'CABLE',
    pattern: 'CORE_ISO',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 12–15 reps/bên',
    restSeconds: 60,
    whyItWorks:
      'Khác với tạ đơn bị nhẹ ở điểm đáy, máy cáp giữ lực căng cao ngay cả khi cơ Delta Giữa đang giãn sâu nhất.',
    formCues: [
      'Chỉnh ròng rọc ngang cổ tay/đùi trên thay vì sát đất để khớp lực sinh học.',
      'Đứng nghiêng 1 tay bám khung máy giữ thân cố định, tay kia kéo ngang mượt mà.',
    ],
    commonMistakes: ['Kéo giật mạnh bằng lưng hoặc xoay thân theo dây cáp.'],
    breathingCue: 'Thở ra khi kéo cáp sang ngang, hít vào khi trả về chậm.',
  },
  {
    id: 'ex-reverse-fly',
    nameVi: 'Dang Vai Sau Gập Người',
    nameEn: 'Bent-Over Reverse Fly',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['back'],
    subPartLabel: 'Delta Sau (Bó Hay Bị Quên)',
    equipment: 'DUMBBELL',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 12–16 reps',
    restSeconds: 60,
    whyItWorks:
      'Đánh chuẩn vào Delta Sau (Rear Delt) — bó cơ bị bỏ quên nhiều nhất trong video, giúp vai tròn 3D và cải thiện tư thế.',
    formCues: [
      'Gập hông lưng thẳng gần song song mặt sàn (hoặc nằm úp ngực lên ghế dốc).',
      'Kéo tạ mở vòng cung rộng sang hai bên thay vì ép chặt 2 xương bả vai như bài Row.',
      'Dùng mức tạ nhẹ–vừa để cảm nhận rõ mặt sau vai nóng rát.',
    ],
    commonMistakes: ['Dùng tạ quá nặng rồi nhún thân trên lấy đà.', 'Kéo khuỷu tay sát sườn khiến cơ xô làm thay.'],
    breathingCue: 'Thở ra khi mở rộng cánh tay, hít vào khi hạ xuống có kiểm soát.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-face-pull',
    nameVi: 'Kéo Dây Thừng Về Mặt',
    nameEn: 'Cable Face Pull',
    primaryMuscle: 'shoulders',
    secondaryMuscles: ['back'],
    subPartLabel: 'Delta Sau & Chóp Xoay Vai',
    equipment: 'CABLE',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 15–20 reps',
    restSeconds: 60,
    whyItWorks:
      'Vừa xây Delta Sau + Cầu vai giữa, vừa tăng sức khỏe cơ xoay ngoài bảo vệ khớp vai lâu dài khỏi chấn thương đẩy ngực.',
    formCues: [
      'Đặt ròng rọc ngang mặt/ngực trên, cầm 2 đầu dây thừng ngón cái hướng về phía mình.',
      'Kéo dây về phía trán đồng thời tách rộng 2 bàn tay ra sau (xoay ngoài khớp vai).',
    ],
    commonMistakes: ['Ngả người ra sau kéo như Rowing thay vì giữ thân thẳng và xoay ngoài vai.'],
    breathingCue: 'Thở ra khi kéo mở dây về ngang trán, giữ 1 giây rồi hít vào trả dây.',
  },

  // ==================== 2. CHEST ====================
  {
    id: 'ex-bench-flat',
    nameVi: 'Đẩy Ngực Ngang Tạ Đòn / Tạ Đơn',
    nameEn: 'Flat Bench Press',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders', 'triceps'],
    subPartLabel: 'Ngực Giữa (Nền Tảng)',
    equipment: 'BARBELL',
    pattern: 'PUSH',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3–4 hiệp × 6–10 reps',
    restSeconds: 120,
    whyItWorks:
      'Bài đẩy nền tảng tốt nhất để xây độ dày Ngực Giữa và tăng tiến mức tạ (Progressive Overload) bền vững.',
    formCues: [
      'Ép nhẹ 2 xương bả vai xuống ghế, ưỡn ngực tự nhiên, bàn chân đạp vững xuống sàn.',
      'Hạ thanh tạ chạm nhẹ vùng chân ngực, góc khuỷu tay mở ~45°–60° (không bành 90°).',
      'Đẩy bùng nổ lên vị trí trên vai mà không nhấc vai rời khỏi ghế.',
    ],
    commonMistakes: [
      'Nảy tạ vào xương ức để ăn gian lực đẩy.',
      'Mở khuỷu tay 90° ngang vai dễ gây đau vai trước.',
    ],
    breathingCue: 'Hít sâu giữ hơi (Valsalva) khi hạ tạ, thở ra khi đẩy qua nửa hành trình lên.',
    isVideoFeatured: true,
  },
  {
    id: 'ex-incline-press',
    nameVi: 'Đẩy Ngực Ghế Dốc Lên 30°',
    nameEn: 'Incline Dumbbell Press',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders', 'triceps'],
    subPartLabel: 'Ngực Trên (Chìa Khóa Dày Đều)',
    equipment: 'DUMBBELL',
    pattern: 'PUSH',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 8–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Khắc phục điểm yếu lớn nhất video cảnh báo: kích thích mạnh các thớ cơ chéo Ngực Trên sát xương đòn mà Flat Bench khó làm trọn vẹn.',
    formCues: [
      'Chỉnh ghế dốc khoảng 30° (dốc quá 45° sẽ chuyển nhiều lực sang vai trước).',
      'Hạ tạ sâu ngang ngực trên để cảm nhận cơ ngực giãn rõ ràng rồi ép đẩy lên.',
    ],
    commonMistakes: ['Chỉnh ghế quá đứng 45–60°.', 'Hạ tạ nửa vời không đủ độ giãn.'],
    breathingCue: 'Hít vào khi hạ tạ sâu, thở ra khi đẩy lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-chest-dips',
    nameVi: 'Xà Kép Đẩy Ngực Dưới',
    nameEn: 'Chest Dips',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders'],
    subPartLabel: 'Ngực Dưới (Cắt Viền Chân Ngực)',
    equipment: 'BODYWEIGHT',
    pattern: 'PUSH',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 8–15 reps',
    restSeconds: 90,
    whyItWorks:
      'Góc đẩy chếch xuống dưới khi hơi đổ người về trước đánh cực mạnh vào thớ Ngực Dưới và kéo giãn ngực sâu.',
    formCues: [
      'Hơi nghiêng thân trên về trước 20°–30° và gập nhẹ chân ra sau để dồn lực vào ngực.',
      'Hạ sâu đến khi bắp tay song song sàn (không để vai rụt lên tai) rồi đẩy lên.',
    ],
    commonMistakes: ['Giữ lưng quá thẳng đứng (khi đó lực ăn chủ yếu vào tay sau thay vì ngực dưới).'],
    breathingCue: 'Hít vào khi hạ người chậm, thở ra khi đẩy thân lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-push-up',
    nameVi: 'Chống Đẩy Chuẩn Form',
    nameEn: 'Push-Ups',
    primaryMuscle: 'chest',
    secondaryMuscles: ['triceps', 'shoulders', 'abs'],
    subPartLabel: 'Toàn Bộ Ngực (Tại Nhà)',
    equipment: 'BODYWEIGHT',
    pattern: 'PUSH',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 12–25 reps',
    restSeconds: 60,
    whyItWorks:
      'Bài tập ngực kinh điển không cần dụng cụ — có thể biến thể Kê chân cao (Decline) để đánh Ngực Trên cực hiệu quả tại nhà!',
    formCues: [
      'Giữ đầu–lưng–mông–gót chân thành 1 đường thẳng, siết bụng & mông không võng lưng.',
      'Đặt bàn tay rộng hơn vai một chút, khuỷu tay tạo góc ~45° so với thân.',
      'Hạ ngực gần chạm sàn (dùng 2 cục kê tay nếu muốn giãn sâu hơn).',
    ],
    commonMistakes: ['Võng thắt lưng hoặc nâng mông quá cao.', 'Hạ nửa chừng không đủ biên độ.'],
    breathingCue: 'Hít vào khi hạ ngực xuống, thở ra khi đẩy thân lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-cable-fly',
    nameVi: 'Ép Ngực Với Cáp / Tạ Đơn',
    nameEn: 'Cable / Dumbbell Chest Fly',
    primaryMuscle: 'chest',
    secondaryMuscles: ['shoulders'],
    subPartLabel: 'Ngực Giữa & Khe Ngực',
    equipment: 'CABLE',
    pattern: 'PUSH',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 12–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Cô lập chức năng khép cánh tay ngang ngực của cơ ngực lớn, cho độ căng siết cực cao ở điểm đỉnh mà không bị mỏi tay sau trước.',
    formCues: [
      'Giữ khuỷu tay hơi cong cố định như ôm một thân cây lớn.',
      'Ưỡn ngực, mở tay giãn sâu vừa phải rồi ép hai cổ tay chạm nhẹ trước ngực.',
    ],
    commonMistakes: ['Gập khuỷu biến bài ép ngực thành bài đẩy.', 'Cúi gù vai khi ép vào.'],
    breathingCue: 'Hít vào khi mở tay giãn ngực, thở ra khi ép vào siết 1 giây.',
  },

  // ==================== 3. BACK ====================
  {
    id: 'ex-pull-up',
    nameVi: 'Hít Xà Đơn Rộng Tay',
    nameEn: 'Pull-Ups',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'forearms', 'abs'],
    subPartLabel: 'Cơ Xô (Lưng Rộng V-Shape)',
    equipment: 'BODYWEIGHT',
    pattern: 'PULL',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3–4 hiệp × 6–12 reps',
    restSeconds: 120,
    whyItWorks:
      'Bài kéo dọc số 1 xây dựng Cơ Xô rộng như đôi cánh — tạo khung lưng chữ V đầy uy lực (có thể dùng dây kháng lực trợ lực nếu mới bắt đầu).',
    formCues: [
      'Cầm xà rộng hơn vai 1 chút, hạ vai xa tai trước khi kéo (ép bả vai xuống).',
      'Nghĩ cảm giác "kéo 2 khuỷu tay xuống túi quần" và đưa ngực hướng lên thanh xà.',
      'Hạ chậm duỗi gần hết cánh tay để kéo giãn trọn vẹn cơ xô.',
    ],
    commonMistakes: ['Đá chân giật đà (kipping).', 'Chỉ kéo cằm lên một nửa rồi thả rơi tự do.'],
    breathingCue: 'Thở ra khi kéo thân lên qua xà, hít vào khi hạ chậm.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-lat-pulldown',
    nameVi: 'Kéo Xô Máy Từ Trên Xuống',
    nameEn: 'Lat Pulldown',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'forearms'],
    subPartLabel: 'Cơ Xô (Rộng Lưng Kiểm Soát)',
    equipment: 'CABLE',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Tương tự Pull-Up theo phương kéo dọc (Vertical Pull) nhưng cho phép điều chỉnh chính xác từng kg tạ để siết cơ xô sạch tuyệt đối.',
    formCues: [
      'Khóa chặt đùi dưới đệm, hơi ngả thân sau ~15°, ưỡn nhẹ lồng ngực.',
      'Kéo thanh đòn xuống vùng ngực trên, giữ khuỷu tay đi thẳng xuống dưới.',
    ],
    commonMistakes: ['Ngả ngửa lưng gần nằm ngang để giật tạ nặng.', 'Kéo thanh ra sau gáy dễ chấn thương cổ vai.'],
    breathingCue: 'Thở ra khi kéo thanh xuống ngực trên, hít vào khi trả lên giãn hết xô.',
    isVideoFeatured: true,
  },
  {
    id: 'ex-db-row',
    nameVi: 'Chèo Tạ Gập Người (Tạ Đơn / Tạ Đòn)',
    nameEn: 'Bent-Over Row',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'forearms', 'shoulders'],
    subPartLabel: 'Giữa Lưng & Cơ Trám (Lưng Dày)',
    equipment: 'DUMBBELL',
    pattern: 'PULL',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3–4 hiệp × 8–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Bài kéo ngang chủ lực (Horizontal Pull) trong video để làm DÀY trung tâm lưng (Rhomboids, Mid-Traps) và phần dưới cơ xô.',
    formCues: [
      'Đẩy hông ra sau, giữ cột sống thẳng hoàn toàn, thân nghiêng khoảng 45°.',
      'Kéo tạ hướng về phía hông/bụng dưới đồng thời ép chặt 2 xương bả vai lại ở đỉnh.',
      'Hạ tạ thẳng xuống hết biên độ để kéo giãn vùng giữa lưng.',
    ],
    commonMistakes: ['Cong lưng dưới như lưng tôm.', 'Dựng thân quá thẳng rồi giật cổ tay thay vì kéo bằng khuỷu tay.'],
    breathingCue: 'Hít sâu giữ cứng core, thở ra khi kéo tạ về hông.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-seated-cable-row',
    nameVi: 'Kéo Cáp Ngồi Giữa Lưng',
    nameEn: 'Seated Cable Row',
    primaryMuscle: 'back',
    secondaryMuscles: ['biceps', 'forearms'],
    subPartLabel: 'Giữa Lưng (Mid-Back Thickness)',
    equipment: 'CABLE',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–14 reps',
    restSeconds: 90,
    whyItWorks:
      'Giải tỏa áp lực lên lưng dưới so với gập người, cho phép tập trung 100% vào độ dày vùng giữa lưng (Mid-Back) mà video nhắc đừng để 0 sets!',
    formCues: [
      'Ngồi lưng thẳng, gối hơi mềm, vươn vai về trước ở điểm đầu để giãn cơ trám.',
      'Kéo tay cầm về ngang rốn, mở ngực và ép bả vai lại giữ 1 giây.',
    ],
    commonMistakes: ['Đung đưa thân trên ra trước – sau liên tục lấy đà.'],
    breathingCue: 'Thở ra khi kéo về bụng, hít vào khi trả cáp giãn vai.',
  },
  {
    id: 'ex-back-extension',
    nameVi: 'Gập Lưng Dưới / Superman',
    nameEn: 'Back Extension / Hyperextension',
    primaryMuscle: 'back',
    secondaryMuscles: ['glutes', 'hamstrings'],
    subPartLabel: 'Lưng Dưới (Dựng Cột Sống)',
    equipment: 'BODYWEIGHT',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 12–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Củng cố nhóm cơ Erector Spinae giữ cột sống thẳng khỏe và giảm mỏi lưng khi ngồi máy tính lâu hoặc tập nặng.',
    formCues: [
      'Đặt đệm ngang nếp gấp hông (không tì lên bụng), gập thân xuống kiểm soát.',
      'Nâng thân lên vừa ĐÚNG đường thẳng tự nhiên của cột sống (không ưỡn ngửa quá mức).',
    ],
    commonMistakes: ['Ưỡn quá mức cột sống thắt lưng ở điểm cao nhất gây chèn ép đĩa đệm.'],
    breathingCue: 'Hít vào khi hạ người, thở ra khi nâng lưng thẳng hàng.',
    isHomeFriendly: true,
  },

  // ==================== 4. BICEPS ====================
  {
    id: 'ex-regular-curl',
    nameVi: 'Cuốn Tạ Đơn Ngửa Lòng Bàn Tay',
    nameEn: 'Regular Dumbbell Curl',
    primaryMuscle: 'biceps',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Đầu Dài & Đầu Ngắn (Ngửa Tay)',
    equipment: 'DUMBBELL',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–12 reps',
    restSeconds: 60,
    whyItWorks:
      'Khai thác trọn vẹn CẢ 2 chức năng của Biceps: gập khuỷu tay + xoay ngửa lòng bàn tay hướng lên trên (Supination).',
    formCues: [
      'Khóa cố định 2 khuỷu tay sát hông, không vung vai đánh võng lưng.',
      'Khi cuốn lên, chủ động xoay nhẹ ngón út lên cao để siết căng đỉnh cơ nhị đầu.',
      'Hạ chậm 2–3 giây cho đến khi tay duỗi gần thẳng.',
    ],
    commonMistakes: ['Đánh lắc thân trên lấy đà.', 'Đẩy khuỷu tay vọt quá xa về trước.'],
    breathingCue: 'Thở ra khi cuốn tạ lên, hít vào khi hạ chậm.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-hammer-curl',
    nameVi: 'Cuốn Tạ Kiểu Búa (Hammer Curl)',
    nameEn: 'Dumbbell Hammer Curl',
    primaryMuscle: 'biceps',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Brachialis + Biceps (Tay Dày)',
    equipment: 'DUMBBELL',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–14 reps',
    restSeconds: 60,
    whyItWorks:
      'Bài trọng điểm trong video: lòng bàn tay hướng vào nhau đánh trực tiếp vào cơ Brachialis nằm DƯỚI Biceps, đẩy bắp tay nhô cao và dày hơn hẳn!',
    formCues: [
      'Cầm tạ dọc sao cho 2 lòng bàn tay hướng vào nhau (ngón cái hướng lên trần).',
      'Giữ cổ tay thẳng cứng, gập khuỷu cuốn tạ lên ngang vai rồi hạ chậm.',
    ],
    commonMistakes: ['Xoay cổ tay giữa chừng.', 'Thả rơi tạ quá nhanh bỏ qua pha hạ cơ.'],
    breathingCue: 'Thở ra khi cuốn lên, hít vào khi hạ có kiểm soát.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-incline-curl',
    nameVi: 'Cuốn Tạ Ghế Dốc (Kéo Giãn Đầu Dài)',
    nameEn: 'Incline Dumbbell Curl',
    primaryMuscle: 'biceps',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Đầu Dài (Tạo Đỉnh Chuột)',
    equipment: 'DUMBBELL',
    pattern: 'PULL',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 10–12 reps',
    restSeconds: 60,
    whyItWorks:
      'Tựa lưng ghế dốc 45°–60° đưa cánh tay lùi ra sau thân, kéo giãn Đầu Dài (Long Head) tối đa ngay từ điểm bắt đầu.',
    formCues: [
      'Tựa sát lưng và đầu lên ghế dốc, thả 2 cánh tay vuông góc sàn nhà.',
      'Giữ khuỷu tay cố định phía sau thân trong suốt lúc cuốn lên và hạ xuống.',
    ],
    commonMistakes: ['Kéo khuỷu tay trượt về trước làm mất độ giãn đầu dài.'],
    breathingCue: 'Thở ra khi cuốn lên, hít sâu khi duỗi hết tay ở đáy.',
    isHomeFriendly: true,
  },
  {
    id: 'ex-preacher-curl',
    nameVi: 'Cuốn Tạ Cô Lập / Tập Trung',
    nameEn: 'Preacher / Concentration Curl',
    primaryMuscle: 'biceps',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Đầu Ngắn (Siết Cô Lập 100%)',
    equipment: 'DUMBBELL',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 10–14 reps',
    restSeconds: 60,
    whyItWorks:
      'Tì bắp tay lên đệm ghế (hoặc mặt trong đùi khi tập tại nhà) triệt tiêu hoàn toàn lực đà, cô lập tuyệt đối đầu ngắn cơ nhị đầu.',
    formCues: ['Tì chắc mặt sau cánh tay, siết mạnh 1 giây ở đỉnh và hạ chậm không giật khớp khuỷu ở đáy.'],
    commonMistakes: ['Nhấc khuỷu rời khỏi điểm tựa khi tạ nặng.'],
    breathingCue: 'Thở ra khi cuốn siết, hít vào khi hạ chậm.',
    isHomeFriendly: true,
  },

  // ==================== 5. TRICEPS ====================
  {
    id: 'ex-tricep-pushdown',
    nameVi: 'Kéo Cáp Tay Sau (Pushdown)',
    nameEn: 'Cable Tricep Pushdown',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Đầu Ngoài & Đầu Trong',
    equipment: 'CABLE',
    pattern: 'PUSH',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Bài kinh điển xây Đầu Ngoài hình móng ngựa và Đầu Trong tay sau cực an toàn cho khớp khuỷu.',
    formCues: [
      'Khóa chặt khuỷu tay bên hông, chỉ chuyển động phần cẳng tay.',
      'Ấn thẳng xuống đến khi tay duỗi hoàn toàn, tách nhẹ 2 đầu dây thừng ra ngoài ở đáy để siết tối đa.',
    ],
    commonMistakes: ['Đè cả trọng lượng vai & ngực đè dây cáp xuống thay vì dùng tay sau.'],
    breathingCue: 'Thở ra khi duỗi thẳng tay xuống, hít vào khi thả lên ngang ngực.',
    isVideoFeatured: true,
  },
  {
    id: 'ex-overhead-tricep-ext',
    nameVi: 'Duỗi Tay Sau Qua Đầu (Overhead Extension)',
    nameEn: 'Overhead Dumbbell / Cable Extension',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['abs'],
    subPartLabel: 'Đầu Dài (Lớn Nhất — Bắt Buộc!)',
    equipment: 'DUMBBELL',
    pattern: 'PUSH',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–14 reps',
    restSeconds: 60,
    whyItWorks:
      'Bí kíp vàng trong video: Đầu Dài là bó LỚN NHẤT của tay sau và vắt qua khớp vai nên CHỈ được kéo giãn hoàn toàn khi tay đưa LÊN QUA ĐẦU!',
    formCues: [
      'Cầm 1 tạ đơn bằng 2 tay (hoặc từng tay) đưa thẳng lên qua đầu, khép khuỷu tay hướng lên trần.',
      'Hạ tạ sâu ra sau gáy để cảm nhận mặt sau cánh tay căng giãn hết cỡ, rồi duỗi thẳng lên.',
    ],
    commonMistakes: ['Bành 2 khuỷu tay sang ngang quá rộng.', 'Võng lưng dưới để đỡ tạ nặng.'],
    breathingCue: 'Hít vào khi hạ tạ sâu sau đầu, thở ra khi duỗi thẳng lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-skull-crusher',
    nameVi: 'Ép Tay Sau Nằm Ghế (Skull Crusher)',
    nameEn: 'Lying Tricep Extension',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Cả 3 Đầu Tay Sau',
    equipment: 'DUMBBELL',
    pattern: 'PUSH',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 10–12 reps',
    restSeconds: 75,
    whyItWorks:
      'Giữ cánh tay hơi nghiêng nhẹ ra sau đầu tạo độ giãn mạnh cho Đầu Dài cùng áp lực lớn lên cả 3 đầu tam đầu.',
    formCues: [
      'Nằm ngửa trên ghế/sàn, hơi ngả cánh tay lùi về sau đầu ~15° thay vì dựng vuông góc.',
      'Gập khuỷu hạ tạ về hai bên đỉnh đầu rồi duỗi thẳng có kiểm soát.',
    ],
    commonMistakes: ['Hạ tạ thẳng vào trán quá nhanh không kiểm soát.', 'Đánh khuỷu ra vào quá nhiều.'],
    breathingCue: 'Hít vào khi hạ tạ sau đầu, thở ra khi duỗi lên.',
    isHomeFriendly: true,
  },
  {
    id: 'ex-diamond-pushup',
    nameVi: 'Chống Đẩy Kim Cương (Tại Nhà)',
    nameEn: 'Diamond Push-Ups',
    primaryMuscle: 'triceps',
    secondaryMuscles: ['chest', 'shoulders', 'abs'],
    subPartLabel: 'Đầu Ngoài & Trong (Không Dụng Cụ)',
    equipment: 'BODYWEIGHT',
    pattern: 'PUSH',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 10–20 reps',
    restSeconds: 60,
    whyItWorks:
      'Một trong những bài bodyweight kích hoạt tay sau cao nhất — lý tưởng cho người tập tại nhà.',
    formCues: [
      'Chụm ngón trỏ và ngón cái 2 bàn tay tạo hình tam giác/kim cương dưới giữa ngực.',
      'Khép khuỷu tay xuôi theo thân người khi hạ xuống, giữ thân thẳng.',
    ],
    commonMistakes: ['Đặt tay quá cao ngang mặt gây đau cổ tay và vai.'],
    breathingCue: 'Hít vào khi hạ xuống, thở ra khi đẩy thẳng khuỷu tay.',
    isHomeFriendly: true,
  },

  // ==================== 6. FOREARMS ====================
  {
    id: 'ex-wrist-curl',
    nameVi: 'Cuốn Cổ Tay Ngửa (Wrist Curl)',
    nameEn: 'Seated Dumbbell Wrist Curl',
    primaryMuscle: 'forearms',
    secondaryMuscles: [],
    subPartLabel: 'Cơ Gập Mặt Trong (Flexors)',
    equipment: 'DUMBBELL',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 15–20 reps',
    restSeconds: 45,
    whyItWorks:
      'Bài trực tiếp từ video đánh thẳng vào nhóm cơ gập mặt trong cẳng tay, giúp cẳng tay dày và lực nắm cực chắc.',
    formCues: [
      'Ngồi tựa cẳng tay lên đùi/ghế, lòng bàn tay ngửa, phần cổ tay thò ra ngoài mép.',
      'Để tạ lăn nhẹ xuống đầu ngón tay rồi nắm chặt và cuốn cổ tay lên hết biên độ.',
    ],
    commonMistakes: ['Nhấc cả cẳng tay lên khỏi đùi.', 'Cuốn quá nhanh thiếu kiểm soát.'],
    breathingCue: 'Thở ra khi cuốn cổ tay lên, hít vào khi mở giãn xuống.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-reverse-curl',
    nameVi: 'Cuốn Tạ Ngược Tay (Reverse Curl)',
    nameEn: 'Barbell / Dumbbell Reverse Curl',
    primaryMuscle: 'forearms',
    secondaryMuscles: ['biceps'],
    subPartLabel: 'Cơ Duỗi Mặt Ngoài & Brachioradialis',
    equipment: 'BARBELL',
    pattern: 'PULL',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 12–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Bài thứ 2 cho cẳng tay trong video: cầm úp lòng bàn tay kích hoạt mạnh mặt ngoài cẳng tay và cơ Brachioradialis làm cẳng tay to đều rõ rệt.',
    formCues: [
      'Cầm thanh tạ (hoặc tạ đơn) với mu bàn tay hướng lên trên (úp lòng bàn tay).',
      'Giữ cổ tay thẳng không bị gập gãy xuống, cuốn khuỷu tay lên ngang ngực rồi hạ chậm.',
    ],
    commonMistakes: ['Chọn tạ quá nặng làm cổ tay bị bẻ gập xuống.', 'Vung thân lấy đà.'],
    breathingCue: 'Thở ra khi cuốn lên, hít vào khi hạ chậm.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-farmers-walk',
    nameVi: 'Xách Tạ Đi Bộ / Treo Xà Giữ Lực Nắm',
    nameEn: "Farmer's Walk / Dead Hang",
    primaryMuscle: 'forearms',
    secondaryMuscles: ['back', 'abs', 'shoulders'],
    subPartLabel: 'Sức Nắm & Toàn Cẳng Tay',
    equipment: 'DUMBBELL',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 40–60 giây',
    restSeconds: 60,
    whyItWorks:
      'Rèn độ bền gân cơ cẳng tay, cầu vai và lõi core đồng thời tăng sức nắm đáng kể cho Deadlift & Hít xà.',
    formCues: [
      'Cầm 2 tạ nặng (hoặc treo người trên thanh xà), ưỡn ngực, kéo vai xuống xa tai, bước đều kiểm soát.',
    ],
    commonMistakes: ['Gù vai, bước xiêu vẹo sang 2 bên.'],
    breathingCue: 'Hít thở đều ngắn nhịp trong khi siết chặt bụng.',
    isHomeFriendly: true,
  },

  // ==================== 7. ABS & CORE ====================
  {
    id: 'ex-cable-crunch',
    nameVi: 'Gập Bụng Kháng Lực (Cable / Weighted Crunch)',
    nameEn: 'Weighted / Cable Crunch',
    primaryMuscle: 'abs',
    secondaryMuscles: [],
    subPartLabel: '6 Múi (Rectus Abdominis)',
    equipment: 'CABLE',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 12–18 reps',
    restSeconds: 60,
    whyItWorks:
      'Khác với gập bụng không tạ làm hàng trăm cái, gập bụng có kháng lực cho phép tăng tạ dần để 6 múi THỰC SỰ DÀY VÀ NỔI SÂU.',
    formCues: [
      'Quỳ giữ hông cố định (không ngồi tụt mông ra sau), nghĩ động tác CUỘN xương ức tiến về phía xương mu.',
      'Thở sạch hơi ở điểm cuộn sâu nhất để siết chặt toàn bộ thành bụng.',
    ],
    commonMistakes: ['Gập thẳng lưng ở khớp hông (khiến cơ gập hông làm thay cơ bụng).'],
    breathingCue: 'Thở mạnh hết hơi khi cuộn bụng xuống, hít vào khi mở giãn lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-hanging-leg-raise',
    nameVi: 'Treo Xà Nâng Chân (Hoặc Nằm Nâng Chân)',
    nameEn: 'Hanging / Lying Leg Raise',
    primaryMuscle: 'abs',
    secondaryMuscles: ['forearms'],
    subPartLabel: 'Toàn Bụng & Bụng Dưới',
    equipment: 'BODYWEIGHT',
    pattern: 'CORE_ISO',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3–4 hiệp × 10–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Tác động cực mạnh vào phần dưới cơ bụng thẳng khi bạn thực sự CUỘN XƯƠNG CHẬU lên trên chứ không chỉ đá chân.',
    formCues: [
      'Treo xà vững không lắc người (người mới có thể co gối nâng cao hoặc nằm trên sàn).',
      'Bí quyết: cuộn phần mông/xương chậu hướng lên trần ở cuối động tác — đó mới là lúc bụng dưới ăn hết lực!',
    ],
    commonMistakes: ['Chỉ đá chân tới 90° mà không cuộn xương chậu.', 'Đung đưa thân người lấy đà.'],
    breathingCue: 'Thở ra khi cuộn chân & hông lên, hít vào khi hạ chậm kiểm soát.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-plank',
    nameVi: 'Plank Siết Lõi Core',
    nameEn: 'Forearm Plank (RKC Style)',
    primaryMuscle: 'abs',
    secondaryMuscles: ['shoulders', 'glutes'],
    subPartLabel: 'Cơ Bụng Ngang Sâu (Đai Lưng Tự Nhiên)',
    equipment: 'BODYWEIGHT',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 45–60 giây',
    restSeconds: 45,
    whyItWorks:
      'Kích hoạt mạnh nhất lớp cơ sâu Transverse Abdominis — chiếc "đai lưng sinh học" bảo vệ cột sống vững vàng.',
    formCues: [
      'Chống khuỷu ngay dưới vai, cuộn nhẹ xương chậu (siết mông), kéo nhẹ khuỷu tay hướng về mũi chân tạo lực căng cực đại.',
      'Thân trên – hông – chân tạo một đường thẳng tắp, không sập võng lưng dưới.',
    ],
    commonMistakes: ['Võng thắt lưng xuống đất gây đau lưng.', 'Chổng mông quá cao làm mất lực vào bụng.'],
    breathingCue: 'Hít thở đều, chậm qua mũi–miệng trong khi vẫn giữ cứng thành bụng.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-russian-twist',
    nameVi: 'Xoay Người Cơ Liên Sườn / Pallof Press',
    nameEn: 'Russian Twist / Cable Woodchopper',
    primaryMuscle: 'abs',
    secondaryMuscles: [],
    subPartLabel: 'Cơ Liên Sườn 2 Bên (Obliques)',
    equipment: 'BODYWEIGHT',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 20 reps (10/bên)',
    restSeconds: 45,
    whyItWorks:
      'Xây dựng cơ chéo bụng hai bên hông, tăng lực xoay thân và hoàn thiện khung eo chữ V.',
    formCues: [
      'Ngồi ngả thân ~45° giữ lưng thẳng (không gù cong), xoay cả phần vai & lồng ngực sang 2 bên chứ không chỉ vẩy tay.',
    ],
    commonMistakes: ['Gù tròn lưng dưới và chỉ đánh tay qua lại thật nhanh.'],
    breathingCue: 'Thở nhẹ ra mỗi nhịp xoay siết sang 1 bên.',
    isHomeFriendly: true,
  },

  // ==================== 8. GLUTES (👑 BIGGEST MUSCLE) ====================
  {
    id: 'ex-hip-thrust',
    nameVi: 'Đẩy Hông Tạ Đòn / Tạ Đơn (Hip Thrust)',
    nameEn: 'Barbell / Glute Bridge Hip Thrust',
    primaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings', 'quads', 'abs'],
    subPartLabel: 'Cơ Mông Lớn (Kích Hoạt #1)',
    equipment: 'BARBELL',
    pattern: 'LEGS_HIP',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 8–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Bài tập cô lập cơ mông hiệu quả nhất thế giới — đánh chuẩn vào chức năng đẩy hông về phía trước mà không gây quá tải lên cột sống!',
    formCues: [
      'Tựa phần dưới xương bả vai lên ghế, đặt tạ có đệm ngang nếp gấp hông.',
      'Khi đẩy lên đỉnh, cẳng chân vuông góc mặt sàn, cằm hơi cúi nhìn về trước, siết chặt mông 1 giây.',
      'KHÔNG ưỡn ngửa lưng dưới — hãy nghĩ "cuộn hông lên bằng cơ mông".',
    ],
    commonMistakes: ['Ngửa đầu và ưỡn quá mức lưng dưới ở điểm đỉnh.', 'Đặt chân quá xa hoặc quá gần ghế.'],
    breathingCue: 'Hít vào khi hạ hông xuống, thở mạnh ra khi đẩy & siết mông ở đỉnh.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-deadlift',
    nameVi: 'Kéo Tạ Chết (Conventional Deadlift)',
    nameEn: 'Barbell Deadlift',
    primaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings', 'back', 'forearms', 'abs', 'quads'],
    subPartLabel: 'Toàn Chuỗi Sau • Mông & Lưng',
    equipment: 'BARBELL',
    pattern: 'LEGS_HIP',
    difficulty: 'ADVANCED',
    recommendedSetsReps: '3 hiệp × 5–8 reps',
    restSeconds: 150,
    whyItWorks:
      'Vua của các bài tập chuỗi sau (Posterior Chain): phối hợp sức mạnh bùng nổ của Cơ Mông, Đùi Sau, Toàn bộ Lưng, Lõi Core và Lực nắm.',
    formCues: [
      'Đứng thanh tạ cắt ngang chính giữa bàn chân, nắm chắc thanh đòn, kéo căng thanh (pull slack) và siết nách khóa cơ xô.',
      'Giữ cột sống thẳng trung lập tuyệt đối, đạp mạnh sàn bằng chân rồi đẩy hông về trước khóa thẳng người.',
    ],
    commonMistakes: ['Cong lưng dưới khi nhấc tạ khỏi sàn.', 'Đứng dậy rồi ưỡn ngửa lưng quá mức ra sau.'],
    breathingCue: 'Hít đầy hơi gồng chặt ổ bụng trước khi nhấc; chỉ xả hơi khi đã hạ tạ chạm sàn.',
    isVideoFeatured: true,
  },

  // ==================== 9. QUADS ====================
  {
    id: 'ex-squat',
    nameVi: 'Squat Xuống Sâu (Back / Goblet Squat)',
    nameEn: 'Deep Barbell / Goblet Squat',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'abs', 'back'],
    subPartLabel: 'Toàn 4 Đầu Đùi Trước & Mông',
    equipment: 'BARBELL',
    pattern: 'LEGS_HIP',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3–4 hiệp × 6–10 reps',
    restSeconds: 120,
    whyItWorks:
      'Vua xây dựng thân dưới! Như video nhấn mạnh: càng xuống SÂU đúng kỹ thuật, cơ đùi trước & mông càng làm việc mạnh mẽ gấp bội.',
    formCues: [
      'Đặt chân rộng bằng hoặc hơn vai nhẹ, mũi chân mở chữ V tự nhiên ~15–30°.',
      'Hít sâu nén bụng, mở gối đi theo hướng mũi chân, hạ sâu ít nhất đùi song song sàn (hoặc sâu hơn nếu độ linh hoạt cho phép).',
      'Chọn mức tạ bạn kiểm soát hoàn toàn 100% biên độ — tuyệt đối không nhún nông nửa vời!',
    ],
    commonMistakes: ['Chất tạ quá nặng rồi chỉ hạ xuống vài phân (half squat).', 'Hai đầu gối chụm đổ vào trong khi đứng dậy.'],
    breathingCue: 'Hít sâu nén bụng ở đỉnh trước khi xuống, giữ cứng qua điểm đáy, thở ra ở nửa cuối khi đứng lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-leg-press',
    nameVi: 'Đạp Đùi Máy (Leg Press)',
    nameEn: '45° Leg Press',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes'],
    subPartLabel: 'Đùi Trước (Tải Nặng An Toàn)',
    equipment: 'MACHINE',
    pattern: 'LEGS_HIP',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Cho phép đặt tải nặng và xuống thật sâu để kích thích 4 đầu cơ đùi trước mà không bị giới hạn bởi sức mỏi lưng dưới.',
    formCues: [
      'Đặt bàn chân thấp-giữa bàn đạp để tăng gập gối đánh tối đa vào Quads.',
      'Hạ sâu hết mức có thể nhưng GIỮ MÔNG & LƯNG DƯỚI dính chặt vào đệm (không bị cuộn nhấc mông).',
      'Đạp lên không khóa thẳng cứng khớp gối 100%.',
    ],
    commonMistakes: ['Khóa thẳng khớp gối ở đỉnh.', 'Nhấc mông rời khỏi đệm khi hạ quá sâu gây chấn thương thắt lưng.'],
    breathingCue: 'Hít vào khi hạ bàn đạp sâu, thở ra khi đạp mạnh lên.',
    isVideoFeatured: true,
  },
  {
    id: 'ex-lunges',
    nameVi: 'Chùng Chân / Bulgarian Split Squat',
    nameEn: 'Walking Lunges / Bulgarian Split Squat',
    primaryMuscle: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings', 'abs'],
    subPartLabel: 'Đùi Trước + Mông (Cân Bằng 2 Chân)',
    equipment: 'DUMBBELL',
    pattern: 'LEGS_HIP',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 10–12 reps/chân',
    restSeconds: 75,
    whyItWorks:
      'Sửa lệch sức mạnh giữa chân trái và chân phải, đồng thời kéo giãn & kích thích cực sâu cả Đùi Trước lẫn Cơ Mông (rất tuyệt khi tập tại nhà!).',
    formCues: [
      'Bước vừa phải, hạ thẳng hông xuống cho gối sau gần chạm sàn.',
      'Giữ thân thẳng (ưu tiên Quads) hoặc hơi đổ thân trước 15° (ưu tiên thêm Glutes), đạp mạnh bằng cả bàn chân trước.',
    ],
    commonMistakes: ['Bước chân trên 1 đường thẳng dễ mất thăng bằng (hãy bước rộng ngang như 2 đường ray tàu).'],
    breathingCue: 'Hít vào khi hạ gối xuống, thở ra khi đạp đứng dậy.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-leg-extension',
    nameVi: 'Đá Đùi Trước Máy (Leg Extension)',
    nameEn: 'Seated Leg Extension',
    primaryMuscle: 'quads',
    secondaryMuscles: [],
    subPartLabel: 'Cô Lập 4 Đầu Đùi (Đặc Biệt Rectus Femoris)',
    equipment: 'MACHINE',
    pattern: 'CORE_ISO',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 12–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Đánh thẳng vào chức năng duy nhất của Quads (duỗi thẳng gối) — và là cách tốt nhất để kích hoạt trọn vẹn cơ Rectus Femoris chính giữa đùi.',
    formCues: [
      'Chỉnh trục xoay máy thẳng hàng với khớp gối, đệm tì ngay trên mu cổ chân.',
      'Nắm chặt tay cầm giữ mông dính ghế, đá lên duỗi thẳng siết cơ đùi 1 giây rồi hạ chậm.',
    ],
    commonMistakes: ['Đá giật mạnh bằng đà khiến khớp gối chịu lực sốc.'],
    breathingCue: 'Thở ra khi đá duỗi gối, hít vào khi hạ chậm.',
    isVideoFeatured: true,
  },

  // ==================== 10. HAMSTRINGS ====================
  {
    id: 'ex-leg-curl',
    nameVi: 'Móc Đùi Sau Máy (Nằm / Ngồi)',
    nameEn: 'Lying / Seated Leg Curl',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['calves'],
    subPartLabel: 'Chức Năng 1: Gập Khớp Gối',
    equipment: 'MACHINE',
    pattern: 'LEGS_HIP',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 10–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Đánh chuẩn Chức năng #1 của đùi sau trong video (Bend Your Knee) — bảo vệ khớp gối và cân bằng lực với Đùi Trước.',
    formCues: [
      'Ép chặt hông dính xuống ghế (không nhổng mông lên khi móc tạ).',
      'Móc gót chân sâu hết biên độ, giữ siết 1 giây rồi trả chậm 2–3 giây.',
    ],
    commonMistakes: ['Nhấc hông rời khỏi đệm khi móc nặng khiến lưng dưới bị võng.'],
    breathingCue: 'Thở ra khi móc đùi sau lên, hít vào khi duỗi ra chậm.',
    isVideoFeatured: true,
  },
  {
    id: 'ex-rdl',
    nameVi: 'Romanian Deadlift (RDL Tạ Đòn / Tạ Đơn)',
    nameEn: 'Romanian Deadlift (RDL)',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['glutes', 'back', 'forearms'],
    subPartLabel: 'Chức Năng 2: Duỗi Hông (Kéo Giãn Sâu)',
    equipment: 'BARBELL',
    pattern: 'LEGS_HIP',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3–4 hiệp × 8–12 reps',
    restSeconds: 90,
    whyItWorks:
      'Đánh chuẩn Chức năng #2 của đùi sau trong video (Straighten Your Hips) — kéo giãn cơ đùi sau dưới tải nặng giúp tăng cơ cực nhanh!',
    formCues: [
      'Gối hơi chùng nhẹ và GIỮ CỐ ĐỊNH góc gối suốt bài, giữ thanh tạ trượt sát dọc cẳng chân.',
      'Đẩy mông thẳng ra sau như muốn chạm tường phía sau cho đến khi cảm thấy đùi sau căng hết cỡ (thường dưới gối 1 chút) rồi siết mông/đùi sau đứng thẳng dậy.',
    ],
    commonMistakes: ['Cong gù lưng dưới để cố hạ tạ chạm sàn.', 'Chùng gối quá nhiều biến thành Squat.'],
    breathingCue: 'Hít sâu gồng bụng khi đẩy hông hạ tạ, thở ra khi đứng thẳng lên.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-sliding-ham-curl',
    nameVi: 'Trượt Gót Móc Đùi Sau / Nordic Curl (Tại Nhà)',
    nameEn: 'Sliding Floor Leg Curl',
    primaryMuscle: 'hamstrings',
    secondaryMuscles: ['glutes', 'abs'],
    subPartLabel: 'Gập Gối Không Cần Máy (Tại Nhà)',
    equipment: 'BODYWEIGHT',
    pattern: 'LEGS_HIP',
    difficulty: 'INTERMEDIATE',
    recommendedSetsReps: '3 hiệp × 10–15 reps',
    restSeconds: 60,
    whyItWorks:
      'Giải pháp tập Chức năng #1 (gập gối) cho đùi sau cực cháy ngay tại nhà chỉ với 1 chiếc khăn hoặc tất trượt trên nền gạch!',
    formCues: [
      'Nằm ngửa đặt gót chân lên khăn/tất, nâng hông lên cao thành cầu (Glute Bridge).',
      'Trượt chậm chân duỗi dài ra rồi kéo mạnh gót chân gập về phía mông trong khi giữ hông cao.',
    ],
    commonMistakes: ['Thả sập mông xuống đất trong lúc kéo chân về.'],
    breathingCue: 'Hít vào khi trượt chân duỗi ra, thở ra khi kéo mạnh gót về.',
    isHomeFriendly: true,
  },

  // ==================== 11. CALVES ====================
  {
    id: 'ex-standing-calf-raise',
    nameVi: 'Nhón Gót Đứng Thẳng Gối',
    nameEn: 'Standing Calf Raise',
    primaryMuscle: 'calves',
    secondaryMuscles: [],
    subPartLabel: 'Cơ Bụng Chân (Gastrocnemius — Hình Kim Cương)',
    equipment: 'MACHINE',
    pattern: 'LEGS_HIP',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 12–18 reps',
    restSeconds: 45,
    whyItWorks:
      'Như video giải thích: giữ CHÂN THẲNG khi nhón gót đánh trực tiếp vào cơ Gastrocnemius hình kim cương lớn nổi bật nhất của bắp chân.',
    formCues: [
      'Đặt phần ức bàn chân lên bục cao, giữ đầu gối thẳng tự nhiên.',
      'Hạ gót chân SÂU xuống thấp hơn bục, DỪNG 1–2 GIÂY triệt tiêu độ nảy gân Achilles rồi nhón cao hết cỡ siết chặt!',
    ],
    commonMistakes: ['Nhún nảy thật nhanh như lò xo (chỉ dùng độ đàn hồi gân chứ cơ bắp chân không làm việc).'],
    breathingCue: 'Thở ra khi nhón cao siết đỉnh, hít vào khi hạ sâu kéo giãn.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-seated-calf-raise',
    nameVi: 'Nhón Gót Ngồi Gập Gối',
    nameEn: 'Seated Calf Raise',
    primaryMuscle: 'calves',
    secondaryMuscles: [],
    subPartLabel: 'Cơ Dép Bên Dưới (Soleus)',
    equipment: 'DUMBBELL',
    pattern: 'LEGS_HIP',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3–4 hiệp × 15–20 reps',
    restSeconds: 45,
    whyItWorks:
      'Như video chỉ rõ: khi GẬP GỐI 90°, Gastrocnemius bị chùng bớt và tải trọng chuyển sang đánh dày lớp Cơ Dép (Soleus) bên dưới — có thể tập bằng máy hoặc ngồi ghế đặt tạ đơn lên đầu gối!',
    formCues: [
      'Ngồi gối gập 90°, đặt mũi bàn chân lên bục/đĩa tạ, đặt tạ đơn (hoặc đệm máy) lên ngay sát trên đầu gối.',
      'Hạ gót sâu hết cỡ dừng 1 giây rồi đẩy cao hết biên độ.',
    ],
    commonMistakes: ['Biên độ quá ngắn, không hạ gót xuống thấp hơn mặt bục.'],
    breathingCue: 'Thở ra khi nhón lên, hít vào khi hạ giãn sâu.',
    isHomeFriendly: true,
    isVideoFeatured: true,
  },
  {
    id: 'ex-single-leg-calf-raise',
    nameVi: 'Nhón Gót 1 Chân Trên Bậc Thềm (Tại Nhà)',
    nameEn: 'Single-Leg Calf Raise',
    primaryMuscle: 'calves',
    secondaryMuscles: [],
    subPartLabel: 'Cơ Bụng Chân (Tại Nhà — Kháng Lực Cao)',
    equipment: 'BODYWEIGHT',
    pattern: 'LEGS_HIP',
    difficulty: 'BEGINNER',
    recommendedSetsReps: '3 hiệp × 12–20 reps/chân',
    restSeconds: 45,
    whyItWorks:
      'Gấp đôi trọng lượng cơ thể lên từng bên bắp chân mà không cần máy móc, dễ dàng tập 3–4 buổi/tuần ngay tại cầu thang nhà.',
    formCues: ['1 tay vịn nhẹ tường/lan can giữ thăng bằng, hạ gót sâu dừng 1–2s rồi nhón thẳng lên hết cỡ.'],
    commonMistakes: ['Dùng tay vịn kéo người lên phụ thay vì chỉ giữ thăng bằng.'],
    breathingCue: 'Thở ra khi nhón lên, hít vào khi hạ sâu.',
    isHomeFriendly: true,
  },
];

export const WORKOUT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'tpl-ppl-push',
    name: 'Push Day (Ngực • Vai • Tay Sau)',
    subtitle: 'Phủ đủ 3 góc ngực, vai rộng & đầu dài tay sau qua đầu',
    splitGroup: 'PPL',
    estimatedMins: 55,
    targetMuscles: ['chest', 'shoulders', 'triceps'],
    exercises: [
      { exerciseId: 'ex-incline-press', defaultSets: 4, defaultReps: 10, defaultWeightKg: 20 },
      { exerciseId: 'ex-bench-flat', defaultSets: 3, defaultReps: 8, defaultWeightKg: 40 },
      { exerciseId: 'ex-chest-dips', defaultSets: 3, defaultReps: 10, defaultWeightKg: 0 },
      { exerciseId: 'ex-lateral-raise', defaultSets: 4, defaultReps: 15, defaultWeightKg: 8 },
      { exerciseId: 'ex-overhead-tricep-ext', defaultSets: 3, defaultReps: 12, defaultWeightKg: 14 },
      { exerciseId: 'ex-tricep-pushdown', defaultSets: 3, defaultReps: 12, defaultWeightKg: 20 },
    ],
  },
  {
    id: 'tpl-ppl-pull',
    name: 'Pull Day (Lưng • Vai Sau • Tay Trước • Cẳng Tay)',
    subtitle: 'Đủ kéo dọc rộng xô + kéo ngang dày lưng + Hammer Curl + Cẳng tay',
    splitGroup: 'PPL',
    estimatedMins: 55,
    targetMuscles: ['back', 'shoulders', 'biceps', 'forearms'],
    exercises: [
      { exerciseId: 'ex-pull-up', defaultSets: 4, defaultReps: 8, defaultWeightKg: 0 },
      { exerciseId: 'ex-db-row', defaultSets: 4, defaultReps: 10, defaultWeightKg: 20 },
      { exerciseId: 'ex-reverse-fly', defaultSets: 3, defaultReps: 15, defaultWeightKg: 6 },
      { exerciseId: 'ex-regular-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 10 },
      { exerciseId: 'ex-hammer-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 10 },
      { exerciseId: 'ex-wrist-curl', defaultSets: 3, defaultReps: 16, defaultWeightKg: 8 },
    ],
  },
  {
    id: 'tpl-ppl-legs',
    name: 'Legs & Core (Mông • Đùi Trước • Đùi Sau • Bắp Chân • Bụng)',
    subtitle: 'Cân bằng Quads/Hamstrings bảo vệ gối + 👑 Cơ Mông + Bắp chân 2 góc',
    splitGroup: 'PPL',
    estimatedMins: 60,
    targetMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'],
    exercises: [
      { exerciseId: 'ex-squat', defaultSets: 4, defaultReps: 8, defaultWeightKg: 50 },
      { exerciseId: 'ex-rdl', defaultSets: 3, defaultReps: 10, defaultWeightKg: 40 },
      { exerciseId: 'ex-hip-thrust', defaultSets: 3, defaultReps: 10, defaultWeightKg: 50 },
      { exerciseId: 'ex-leg-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 30 },
      { exerciseId: 'ex-standing-calf-raise', defaultSets: 3, defaultReps: 15, defaultWeightKg: 30 },
      { exerciseId: 'ex-seated-calf-raise', defaultSets: 3, defaultReps: 15, defaultWeightKg: 20 },
      { exerciseId: 'ex-hanging-leg-raise', defaultSets: 3, defaultReps: 12, defaultWeightKg: 0 },
    ],
  },
  {
    id: 'tpl-ul-upper-a',
    name: 'Upper A (Thân Trên Trọng Tâm Đẩy & Vai 3D)',
    subtitle: 'Ngực trên/giữa + Lưng kéo dọc/ngang + Vai rộng + Tay sau qua đầu',
    splitGroup: 'UPPER_LOWER',
    estimatedMins: 55,
    targetMuscles: ['chest', 'back', 'shoulders', 'triceps', 'biceps'],
    exercises: [
      { exerciseId: 'ex-incline-press', defaultSets: 3, defaultReps: 10, defaultWeightKg: 20 },
      { exerciseId: 'ex-lat-pulldown', defaultSets: 3, defaultReps: 10, defaultWeightKg: 45 },
      { exerciseId: 'ex-bench-flat', defaultSets: 3, defaultReps: 8, defaultWeightKg: 40 },
      { exerciseId: 'ex-seated-cable-row', defaultSets: 3, defaultReps: 12, defaultWeightKg: 40 },
      { exerciseId: 'ex-lateral-raise', defaultSets: 4, defaultReps: 15, defaultWeightKg: 8 },
      { exerciseId: 'ex-overhead-tricep-ext', defaultSets: 3, defaultReps: 12, defaultWeightKg: 14 },
      { exerciseId: 'ex-regular-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 10 },
    ],
  },
  {
    id: 'tpl-ul-upper-b',
    name: 'Upper B (Thân Trên Trọng Tâm Kéo & Tay/Cẳng Tay)',
    subtitle: 'Lưng rộng/dày + Ngực dưới Dips + Vai sau + Hammer Curl + Cẳng tay',
    splitGroup: 'UPPER_LOWER',
    estimatedMins: 55,
    targetMuscles: ['back', 'chest', 'shoulders', 'biceps', 'triceps', 'forearms'],
    exercises: [
      { exerciseId: 'ex-pull-up', defaultSets: 3, defaultReps: 8, defaultWeightKg: 0 },
      { exerciseId: 'ex-ohp-db', defaultSets: 3, defaultReps: 10, defaultWeightKg: 16 },
      { exerciseId: 'ex-db-row', defaultSets: 3, defaultReps: 10, defaultWeightKg: 20 },
      { exerciseId: 'ex-chest-dips', defaultSets: 3, defaultReps: 10, defaultWeightKg: 0 },
      { exerciseId: 'ex-reverse-fly', defaultSets: 3, defaultReps: 15, defaultWeightKg: 6 },
      { exerciseId: 'ex-hammer-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 10 },
      { exerciseId: 'ex-tricep-pushdown', defaultSets: 3, defaultReps: 12, defaultWeightKg: 20 },
      { exerciseId: 'ex-reverse-curl', defaultSets: 3, defaultReps: 14, defaultWeightKg: 15 },
    ],
  },
  {
    id: 'tpl-ul-lower-a',
    name: 'Lower A (Thân Dưới + Core & Bắp Chân Đứng)',
    subtitle: 'Squat sâu + RDL + Hip Thrust + Bắp chân thẳng gối + Bụng',
    splitGroup: 'UPPER_LOWER',
    estimatedMins: 55,
    targetMuscles: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'],
    exercises: [
      { exerciseId: 'ex-squat', defaultSets: 4, defaultReps: 8, defaultWeightKg: 50 },
      { exerciseId: 'ex-rdl', defaultSets: 3, defaultReps: 10, defaultWeightKg: 40 },
      { exerciseId: 'ex-hip-thrust', defaultSets: 3, defaultReps: 12, defaultWeightKg: 50 },
      { exerciseId: 'ex-leg-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 30 },
      { exerciseId: 'ex-standing-calf-raise', defaultSets: 4, defaultReps: 15, defaultWeightKg: 30 },
      { exerciseId: 'ex-cable-crunch', defaultSets: 3, defaultReps: 15, defaultWeightKg: 20 },
    ],
  },
  {
    id: 'tpl-ul-lower-b',
    name: 'Lower B (Mông/Đùi Sau Nặng + Bắp Chân Ngồi + Plank)',
    subtitle: 'Deadlift / Lunges + Leg Extension + Leg Curl + Soleus + Plank',
    splitGroup: 'UPPER_LOWER',
    estimatedMins: 55,
    targetMuscles: ['glutes', 'hamstrings', 'quads', 'calves', 'abs'],
    exercises: [
      { exerciseId: 'ex-deadlift', defaultSets: 3, defaultReps: 6, defaultWeightKg: 60 },
      { exerciseId: 'ex-lunges', defaultSets: 3, defaultReps: 10, defaultWeightKg: 12 },
      { exerciseId: 'ex-leg-extension', defaultSets: 3, defaultReps: 14, defaultWeightKg: 35 },
      { exerciseId: 'ex-leg-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 30 },
      { exerciseId: 'ex-seated-calf-raise', defaultSets: 4, defaultReps: 16, defaultWeightKg: 20 },
      { exerciseId: 'ex-plank', defaultSets: 3, defaultReps: 60, defaultWeightKg: 0 },
    ],
  },
  {
    id: 'tpl-fullbody-11',
    name: 'Full Body Phủ Toàn Bộ 11 Nhóm Cơ',
    subtitle: 'Tập toàn thân thông minh — mỗi buổi chạm đều các nhóm cơ trụ cột',
    splitGroup: 'FULL_BODY',
    estimatedMins: 60,
    targetMuscles: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'biceps', 'triceps', 'glutes', 'calves', 'abs'],
    exercises: [
      { exerciseId: 'ex-squat', defaultSets: 3, defaultReps: 8, defaultWeightKg: 45 },
      { exerciseId: 'ex-incline-press', defaultSets: 3, defaultReps: 10, defaultWeightKg: 18 },
      { exerciseId: 'ex-pull-up', defaultSets: 3, defaultReps: 8, defaultWeightKg: 0 },
      { exerciseId: 'ex-rdl', defaultSets: 3, defaultReps: 10, defaultWeightKg: 35 },
      { exerciseId: 'ex-lateral-raise', defaultSets: 3, defaultReps: 15, defaultWeightKg: 8 },
      { exerciseId: 'ex-hammer-curl', defaultSets: 2, defaultReps: 12, defaultWeightKg: 10 },
      { exerciseId: 'ex-overhead-tricep-ext', defaultSets: 2, defaultReps: 12, defaultWeightKg: 12 },
      { exerciseId: 'ex-standing-calf-raise', defaultSets: 3, defaultReps: 15, defaultWeightKg: 20 },
      { exerciseId: 'ex-plank', defaultSets: 3, defaultReps: 60, defaultWeightKg: 0 },
    ],
  },
  {
    id: 'tpl-home-upper',
    name: 'Tại Nhà — Thân Trên (Tạ Đơn & Xà Đơn)',
    subtitle: 'Không cần phòng Gym vẫn đủ Ngực • Lưng • Vai 3D • Tay • Cẳng Tay',
    splitGroup: 'HOME',
    estimatedMins: 45,
    targetMuscles: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms'],
    exercises: [
      { exerciseId: 'ex-push-up', defaultSets: 4, defaultReps: 15, defaultWeightKg: 0 },
      { exerciseId: 'ex-pull-up', defaultSets: 4, defaultReps: 8, defaultWeightKg: 0 },
      { exerciseId: 'ex-db-row', defaultSets: 3, defaultReps: 12, defaultWeightKg: 14 },
      { exerciseId: 'ex-lateral-raise', defaultSets: 3, defaultReps: 15, defaultWeightKg: 6 },
      { exerciseId: 'ex-reverse-fly', defaultSets: 3, defaultReps: 15, defaultWeightKg: 5 },
      { exerciseId: 'ex-overhead-tricep-ext', defaultSets: 3, defaultReps: 12, defaultWeightKg: 12 },
      { exerciseId: 'ex-hammer-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 10 },
      { exerciseId: 'ex-wrist-curl', defaultSets: 3, defaultReps: 16, defaultWeightKg: 6 },
    ],
  },
  {
    id: 'tpl-home-lower',
    name: 'Tại Nhà — Thân Dưới & 6 Múi (Tạ Đơn / Bodyweight)',
    subtitle: 'Đủ Mông 👑 • Đùi Trước sâu • Đùi Sau 2 chức năng • Bắp Chân 2 góc • Core',
    splitGroup: 'HOME',
    estimatedMins: 45,
    targetMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'],
    exercises: [
      { exerciseId: 'ex-squat', defaultSets: 4, defaultReps: 12, defaultWeightKg: 16 },
      { exerciseId: 'ex-rdl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 16 },
      { exerciseId: 'ex-hip-thrust', defaultSets: 3, defaultReps: 15, defaultWeightKg: 16 },
      { exerciseId: 'ex-lunges', defaultSets: 3, defaultReps: 10, defaultWeightKg: 10 },
      { exerciseId: 'ex-sliding-ham-curl', defaultSets: 3, defaultReps: 12, defaultWeightKg: 0 },
      { exerciseId: 'ex-single-leg-calf-raise', defaultSets: 3, defaultReps: 15, defaultWeightKg: 0 },
      { exerciseId: 'ex-seated-calf-raise', defaultSets: 3, defaultReps: 16, defaultWeightKg: 14 },
      { exerciseId: 'ex-hanging-leg-raise', defaultSets: 3, defaultReps: 12, defaultWeightKg: 0 },
      { exerciseId: 'ex-plank', defaultSets: 3, defaultReps: 60, defaultWeightKg: 0 },
    ],
  },
];

export const WEEKLY_SPLIT_PRESETS: WeeklySplitPreset[] = [
  {
    id: 'split-upper-lower-4',
    name: 'Upper / Lower (4 buổi/tuần — Cân bằng vàng)',
    subtitle: 'Tập mỗi nhóm cơ 2 lần/tuần, dư ngày hồi phục — cực hợp cho người đi làm/học tập',
    daysPerWeek: 4,
    bestFor: 'Người bận rộn muốn body đẹp toàn diện & không kiệt sức',
    days: [
      { dayOfWeek: 1, title: 'Upper A — Đẩy & Vai 3D', templateId: 'tpl-ul-upper-a', focusMuscles: ['chest', 'back', 'shoulders', 'triceps', 'biceps'] },
      { dayOfWeek: 2, title: 'Lower A — Squat, Mông & Bắp Chân', templateId: 'tpl-ul-lower-a', focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'] },
      { dayOfWeek: 3, title: 'Nghỉ chủ động / Đi bộ & Giãn cơ', focusMuscles: [], isRestDay: true },
      { dayOfWeek: 4, title: 'Upper B — Kéo, Tay & Cẳng Tay', templateId: 'tpl-ul-upper-b', focusMuscles: ['back', 'chest', 'shoulders', 'biceps', 'triceps', 'forearms'] },
      { dayOfWeek: 5, title: 'Lower B — Deadlift, Đùi Sau & Soleus', templateId: 'tpl-ul-lower-b', focusMuscles: ['glutes', 'hamstrings', 'quads', 'calves', 'abs'] },
      { dayOfWeek: 6, title: 'Nghỉ / Bổ sung Bắp Chân & Cẳng Tay (15p)', focusMuscles: ['calves', 'forearms'], isRestDay: true },
      { dayOfWeek: 0, title: 'Nghỉ hoàn toàn hồi phục cơ', focusMuscles: [], isRestDay: true },
    ],
  },
  {
    id: 'split-ppl-6',
    name: 'Push / Pull / Legs (6 buổi/tuần — Tối đa tăng cơ)',
    subtitle: 'Phủ 100% cả 11 nhóm cơ × 2 vòng/tuần chuẩn khoa học thể hình thẩm mỹ',
    daysPerWeek: 6,
    bestFor: 'Người có thời gian & muốn tăng khối cơ nhanh, đều mọi góc',
    days: [
      { dayOfWeek: 1, title: 'Push 1 (Ngực • Vai • Tay Sau)', templateId: 'tpl-ppl-push', focusMuscles: ['chest', 'shoulders', 'triceps'] },
      { dayOfWeek: 2, title: 'Pull 1 (Lưng • Vai Sau • Biceps • Cẳng Tay)', templateId: 'tpl-ppl-pull', focusMuscles: ['back', 'shoulders', 'biceps', 'forearms'] },
      { dayOfWeek: 3, title: 'Legs 1 (Quads • Mông • Đùi Sau • Bắp Chân • Bụng)', templateId: 'tpl-ppl-legs', focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'] },
      { dayOfWeek: 4, title: 'Push 2 (Ngực • Vai • Tay Sau)', templateId: 'tpl-ppl-push', focusMuscles: ['chest', 'shoulders', 'triceps'] },
      { dayOfWeek: 5, title: 'Pull 2 (Lưng • Vai Sau • Biceps • Cẳng Tay)', templateId: 'tpl-ppl-pull', focusMuscles: ['back', 'shoulders', 'biceps', 'forearms'] },
      { dayOfWeek: 6, title: 'Legs 2 (Quads • Mông • Đùi Sau • Bắp Chân • Bụng)', templateId: 'tpl-ppl-legs', focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'] },
      { dayOfWeek: 0, title: 'Nghỉ hoàn toàn hồi phục', focusMuscles: [], isRestDay: true },
    ],
  },
  {
    id: 'split-home-4',
    name: 'Home Aesthetic (4 buổi/tuần tại nhà)',
    subtitle: 'Chỉ cần cặp Tạ đơn + Xà đơn (hoặc bodyweight) vẫn đủ toàn bộ 11 nhóm cơ',
    daysPerWeek: 4,
    bestFor: 'Tập tại nhà tiết kiệm thời gian di chuyển',
    days: [
      { dayOfWeek: 1, title: 'Home Upper 1', templateId: 'tpl-home-upper', focusMuscles: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms'] },
      { dayOfWeek: 2, title: 'Home Lower & Core 1', templateId: 'tpl-home-lower', focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'] },
      { dayOfWeek: 3, title: 'Nghỉ hồi phục', focusMuscles: [], isRestDay: true },
      { dayOfWeek: 4, title: 'Home Upper 2', templateId: 'tpl-home-upper', focusMuscles: ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms'] },
      { dayOfWeek: 5, title: 'Home Lower & Core 2', templateId: 'tpl-home-lower', focusMuscles: ['quads', 'glutes', 'hamstrings', 'calves', 'abs'] },
      { dayOfWeek: 6, title: 'Nghỉ / Bắp chân & Core nhẹ', focusMuscles: ['calves', 'abs'], isRestDay: true },
      { dayOfWeek: 0, title: 'Nghỉ hoàn toàn', focusMuscles: [], isRestDay: true },
    ],
  },
  {
    id: 'split-fullbody-3',
    name: 'Full Body 11 Nhóm Cơ (3 buổi/tuần — Tối giản)',
    subtitle: 'Chỉ 3 buổi/tuần (T2 • T4 • T6) nhưng vẫn kích thích đều cả 11 nhóm cơ',
    daysPerWeek: 3,
    bestFor: 'Người mới bắt đầu hoặc lịch làm ca dày đặc',
    days: [
      { dayOfWeek: 1, title: 'Full Body A (Toàn thân 11 nhóm)', templateId: 'tpl-fullbody-11', focusMuscles: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'biceps', 'triceps', 'glutes', 'calves', 'abs'] },
      { dayOfWeek: 2, title: 'Nghỉ / Đi bộ', focusMuscles: [], isRestDay: true },
      { dayOfWeek: 3, title: 'Full Body B (Toàn thân + Cẳng tay)', templateId: 'tpl-fullbody-11', focusMuscles: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'forearms', 'glutes', 'calves', 'abs'] },
      { dayOfWeek: 4, title: 'Nghỉ / Giãn cơ', focusMuscles: [], isRestDay: true },
      { dayOfWeek: 5, title: 'Full Body C (Toàn thân 11 nhóm)', templateId: 'tpl-fullbody-11', focusMuscles: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'biceps', 'triceps', 'glutes', 'calves', 'abs'] },
      { dayOfWeek: 6, title: 'Nghỉ hồi phục', focusMuscles: [], isRestDay: true },
      { dayOfWeek: 0, title: 'Nghỉ hoàn toàn', focusMuscles: [], isRestDay: true },
    ],
  },
];

export const DEFAULT_CHECKLIST_EXERCISES: Record<MuscleGroupId, string[]> = {
  shoulders: ['ex-lateral-raise', 'ex-reverse-fly', 'ex-ohp-db'],
  chest: ['ex-incline-press', 'ex-bench-flat', 'ex-chest-dips'],
  back: ['ex-pull-up', 'ex-db-row'],
  biceps: ['ex-regular-curl', 'ex-hammer-curl'],
  triceps: ['ex-overhead-tricep-ext', 'ex-tricep-pushdown'],
  forearms: ['ex-wrist-curl', 'ex-reverse-curl'],
  abs: ['ex-cable-crunch', 'ex-hanging-leg-raise', 'ex-plank'],
  glutes: ['ex-hip-thrust', 'ex-squat'],
  quads: ['ex-squat', 'ex-leg-extension'],
  hamstrings: ['ex-leg-curl', 'ex-rdl'],
  calves: ['ex-standing-calf-raise', 'ex-seated-calf-raise'],
};
