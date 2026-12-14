// Mini-App #7 — Trò Chơi #7: 🕵️ Thám Tử Phá Án (Conan-Style Deduction & Rapid Reasoning)
// Gồm 20 vụ án trinh thám thủ công sắc bén (Mâu thuẫn lời khai, Bằng chứng ngoại phạm,
// Mật mã hấp hối, Hiện trường kín & Tâm lý hung thủ) + Bộ sinh vụ án loại trừ & lệch thời gian thủ tục vô hạn!

export type DetectiveCaseCategory =
  | 'ALIBI_TRAP'       // Bẫy bằng chứng ngoại phạm & thời gian
  | 'CONTRADICTION'    // Soi mâu thuẫn lời khai / lỡ miệng
  | 'DYING_MESSAGE'    // Mật mã & thông điệp hấp hối kiểu Conan
  | 'CRIME_SCENE'      // Hiện trường kín & vật lý đời thực
  | 'DEDUCTION_GRID';  // Suy luận loại trừ đa ràng buộc

export interface DetectiveClueCard {
  label: string;       // VD: "Nghi phạm A — Quản gia Minh" hoặc "Vật chứng #1"
  role?: string;       // VD: "Chủ nhà", "Bác sĩ", "Vật chứng"
  text: string;        // Lời khai hoặc mô tả chi tiết
  highlight?: string;  // Từ khóa/mốc giờ nổi bật
}

export interface DetectiveCaseQuestion {
  id: string;
  caseCode: string;
  category: DetectiveCaseCategory;
  categoryLabel: string;
  difficulty: 1 | 2 | 3; // 1 = Cơ bản, 2 = Sắc bén, 3 = Đẳng cấp Conan
  title: string;
  sceneBrief: string;
  clues: DetectiveClueCard[];
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;            // Gợi ý "Kính Lúp Conan"
  keyClueSummary: string;  // Chi tiết đắt giá chốt hạ vụ án
  deductionSteps: string[];// Chuỗi suy luận 3 bước kiểu "Sự thật chỉ có một!"
}

export const DETECTIVE_CATEGORY_META: Record<
  DetectiveCaseCategory,
  { label: string; badgeColor: string; icon: string }
> = {
  ALIBI_TRAP: { label: 'Phá Bằng Chứng Ngoại Phạm', badgeColor: '#38bdf8', icon: '⏱️' },
  CONTRADICTION: { label: 'Soi Kẽ Hở Lời Khai', badgeColor: '#f43f5e', icon: '🗣️' },
  DYING_MESSAGE: { label: 'Giải Mật Mã Hấp Hối', badgeColor: '#a78bfa', icon: '🔐' },
  CRIME_SCENE: { label: 'Hiện Trường & Vật Lý', badgeColor: '#f59e0b', icon: '🔍' },
  DEDUCTION_GRID: { label: 'Suy Luận Loại Trừ', badgeColor: '#10b981', icon: '🧩' },
};

/* =========================================================================
   PHẦN 1: 20 VỤ ÁN THỦ CÔNG PHONG CÁCH THÁM TỬ LỪNG DANH CONAN
   ========================================================================= */

export const HANDCRAFTED_DETECTIVE_CASES: DetectiveCaseQuestion[] = [
  {
    id: 'conan-01',
    caseCode: 'HỒ SƠ #01',
    category: 'CONTRADICTION',
    categoryLabel: 'Soi Kẽ Hở Lời Khai',
    difficulty: 1,
    title: 'Chiếc Ô Khô Trong Cơn Mưa Tầm Tã',
    sceneBrief:
      '21:30 tối mưa lớn kéo dài liên tục từ 19:00. Chiếc đồng hồ cổ trong phòng đọc tầng 2 biệt thự bị đánh cắp khoảng 21:00–21:15. Chỉ có 4 người trong nhà.',
    clues: [
      {
        label: 'Huy (Cháu trai)',
        role: 'Lời khai',
        text: '"Từ 20:30 tôi chơi game online với bạn trong phòng ngủ tầng 1, có lịch sử trận đấu liên tục."',
        highlight: 'Lịch sử trận đấu liên tục',
      },
      {
        label: 'Lan (Thư ký)',
        role: 'Lời khai',
        text: '"Tôi ra tiệm thuốc gần ngã tư mua thuốc cảm lúc 20:50, vừa đi bộ về tới sảnh lúc 21:20, chiếc ô gập của tôi còn đang dựng ở giá ngoài cửa."',
        highlight: 'Đi bộ ngoài mưa lớn về lúc 21:20',
      },
      {
        label: 'Ông Hùng (Quản gia)',
        role: 'Lời khai',
        text: '"Tôi lau bếp ở tầng trệt cùng đầu bếp suốt từ 20:45 tới khi nghe tiếng báo động."',
        highlight: 'Có đầu bếp làm chứng',
      },
      {
        label: 'Hiện trường sảnh trước',
        role: 'Vật chứng',
        text: 'Trên giá để ô trước sảnh có đúng 1 chiếc ô gập của Lan — nhưng thân ô và nền gạch xung quanh khô ráo hoàn toàn, không hề có giọt nước nào.',
        highlight: 'Ô và nền gạch khô ráo hoàn toàn',
      },
    ],
    question: 'Ai là người đã dựng chuyện ngoại phạm và đánh cắp chiếc đồng hồ?',
    options: [
      'Lan (Thư ký)',
      'Huy (Cháu trai)',
      'Ông Hùng (Quản gia)',
      'Đầu bếp trong nhà',
    ],
    correctIndex: 0,
    hint: 'Hãy kiểm tra lại tình trạng chiếc ô ở sảnh trước so với thời tiết bên ngoài lúc 20:50–21:20!',
    keyClueSummary: 'Trời mưa tầm tã suốt từ 19:00, nếu Lan vừa đi bộ về lúc 21:20 thì chiếc ô không thể khô cong chỉ sau 10 phút!',
    deductionSteps: [
      'Mưa lớn liên tục từ 19:00 → ai đi bộ ra ngoài lúc 20:50–21:20 chắc chắn làm ướt ô và đọng nước dưới sàn.',
      'Ô của Lan trên giá lại khô ráo hoàn toàn lúc 21:30 → cô ta KHÔNG hề rời khỏi biệt thự.',
      'Huy có log trận đấu, ông Hùng có đầu bếp xác nhận → Lan là người duy nhất nói dối để che giấu thời điểm trộm lúc 21:00–21:15.',
    ],
  },
  {
    id: 'conan-02',
    caseCode: 'HỒ SƠ #02',
    category: 'CONTRADICTION',
    categoryLabel: 'Soi Kẽ Hở Lời Khai',
    difficulty: 1,
    title: 'Câu Nói Lỡ Miệng Của Kẻ Đột Nhập',
    sceneBrief:
      'Ông chủ tiệm vàng bị đánh ngất trong văn phòng riêng lúc 22:00, két sắt bị mở lấy mất hộp trang sức. Cảnh sát CHƯA hề công bố chi tiết hung khí hay hiện trường bên trong cho nhân viên biết.',
    clues: [
      {
        label: 'Tuấn (Bảo vệ)',
        role: 'Lời khai',
        text: '"Tôi đang tuần tra sân sau thì nghe chuông báo động. Chạy vào thấy cửa văn phòng khóa, phải lấy chìa dự phòng mở ra."',
      },
      {
        label: 'Mai (Kế toán)',
        role: 'Lời khai',
        text: '"Tôi về nhà từ 21:00. Nghe tin chú ấy bị đánh tôi vội quay lại, tội nghiệp chú bị đập gãy kính bằng tượng đồng trên bàn!"',
        highlight: 'Nói chi tiết tượng đồng & kính vỡ',
      },
      {
        label: 'Khánh (Nhân viên kho)',
        role: 'Lời khai',
        text: '"Tôi ở dưới hầm kiểm kê hàng với camera quay thẳng góc, không hề lên tầng."',
      },
      {
        label: 'Ghi chú Cảnh sát',
        role: 'Vật chứng',
        text: 'Khi gọi điện báo nhân viên quay lại, cảnh sát CHỈ nói ngắn gọn: "Ông chủ gặp sự cố tại tiệm, mời mọi người lên phối hợp."',
        highlight: 'Chưa hề tiết lộ hung khí hay kính vỡ',
      },
    ],
    question: 'Chi tiết nào lật tẩy hung thủ thật sự?',
    options: [
      'Mai — cô biết chính xác hung khí là tượng đồng và ông chủ bị vỡ kính dù cảnh sát chưa công bố',
      'Tuấn — vì anh ta có chìa khóa dự phòng',
      'Khánh — vì ở dưới hầm một mình',
      'Không đủ dữ kiện để kết luận',
    ],
    correctIndex: 0,
    hint: 'Trong Conan, hung thủ hay mắc 1 lỗi kinh điển nhất: biết thông tin mà người ngoài KHÔNG THỂ biết!',
    keyClueSummary: 'Cảnh sát chỉ báo "gặp sự cố", tuyệt đối chưa nói chuyện tượng đồng hay vỡ kính — chỉ người có mặt tại hiện trường mới biết!',
    deductionSteps: [
      'Kiểm tra nguồn thông tin: Cảnh sát không tiết lộ hung khí hay vết thương qua điện thoại.',
      'Mai vừa tới đã thốt ra chính xác "bị đập gãy kính bằng tượng đồng trên bàn".',
      'Nguyên tắc "Kiến thức độc quyền của thủ phạm" (Guilty Knowledge) → Mai chính là hung thủ.',
    ],
  },
  {
    id: 'conan-03',
    caseCode: 'HỒ SƠ #03',
    category: 'CRIME_SCENE',
    categoryLabel: 'Hiện Trường & Vật Lý',
    difficulty: 1,
    title: 'Ly Trà Đá Tố Cáo Thời Điểm Nói Dối',
    sceneBrief:
      'Một doanh nhân bị đầu độc trong quán cà phê riêng lúc 14:30. Hung thủ là 1 trong 3 đối tác vừa ngồi bàn đối diện rời đi trước đó.',
    clues: [
      {
        label: 'Vật chứng trên bàn',
        role: 'Hiện trường lúc 14:35',
        text: 'Ly trà đá của vị khách ngồi đối diện vẫn còn đầy hơn 2/3 viên đá chưa tan, thành ly đọng nhiều giọt nước lạnh ngắt.',
        highlight: 'Đá còn hơn 2/3, thành ly lạnh ngắt',
      },
      {
        label: 'Minh (Đối tác #1)',
        role: 'Lời khai',
        text: '"Tôi gặp anh ấy uống cà phê nóng lúc 13:00 và rời đi từ 13:20 rồi."',
      },
      {
        label: 'Quang (Đối tác #2)',
        role: 'Lời khai',
        text: '"Tôi gọi trà đá lúc 13:30, nói chuyện 10 phút rồi rời đi lúc 13:40."',
        highlight: 'Khai gọi trà đá và đi từ 13:40',
      },
      {
        label: 'Hải (Đối tác #3)',
        role: 'Lời khai',
        text: '"Tôi hẹn gặp lúc 14:40, tôi vừa mới bước vào cửa lúc 14:35 thì thấy cảnh sát."',
      },
    ],
    question: 'Ai đã nói dối về thời gian rời khỏi bàn?',
    options: [
      'Quang — trà đá không thể còn 2/3 viên đá nguyên vẹn sau gần 1 tiếng trong phòng thường',
      'Minh — vì anh ta gặp đầu tiên',
      'Hải — vì đến sát giờ phát hiện vụ án',
      'Nhân viên pha chế',
    ],
    correctIndex: 0,
    hint: 'Từ 13:30 đến 14:35 là hơn 65 phút — hãy nghĩ xem đá viên trong ly nước sau 1 tiếng trông thế nào!',
    keyClueSummary: 'Ly trà đá gọi từ 13:30 không thể nào còn hơn 2/3 đá viên lúc 14:35 — Quang thực tế mới rời bàn chỉ vài phút trước lúc 14:30!',
    deductionSteps: [
      'Minh uống cà phê nóng, Hải mới tới lúc 14:35 → chủ nhân ly trà đá trên bàn chắc chắn là Quang.',
      'Nếu Quang gọi trà từ 13:30 và đi lúc 13:40 thì sau 65 phút đá đã tan sạch hoặc gần hết.',
      'Đá vẫn còn 2/3 lúc 14:35 chứng tỏ Quang vừa ngồi đó ngay lúc 14:20–14:30 → chính là hung thủ đầu độc.',
    ],
  },
  {
    id: 'conan-04',
    caseCode: 'HỒ SƠ #04',
    category: 'DYING_MESSAGE',
    categoryLabel: 'Giải Mật Mã Hấp Hối',
    difficulty: 1,
    title: 'Thông Điệp 3 Con Số Trên Màn Hình Điện Thoại',
    sceneBrief:
      'Trước khi bất tỉnh vì bị đẩy ngã ở văn phòng, ông trưởng phòng kịp bấm 3 phím số "6 - 2 - 4" trên bàn phím quay số điện thoại bàn cổ điển (có chữ cái ABC trên mỗi phím số) rồi ngất đi.',
    clues: [
      {
        label: 'Bàn phím số chuẩn',
        role: 'Gợi ý kỹ thuật',
        text: '2 = ABC | 3 = DEF | 4 = GHI | 5 = JKL | 6 = MNO | 7 = PQRS | 8 = TUV | 9 = WXYZ.',
        highlight: '6 (MNO) - 2 (ABC) - 4 (GHI)',
      },
      {
        label: 'Danh sách 4 nghi phạm',
        role: 'Nhân sự ở lại tăng ca',
        text: 'Chỉ có 4 người ở lại tầng làm việc tối đó: NAM, MAI, LAN, HUY.',
        highlight: 'NAM • MAI • LAN • HUY',
      },
    ],
    question: 'Thông điệp hấp hối "6 - 2 - 4" chỉ thẳng vào hung thủ nào?',
    options: ['MAI', 'NAM', 'LAN', 'HUY'],
    correctIndex: 0,
    hint: 'Ghép lần lượt 1 chữ cái trên phím 6 (M/N/O), phím 2 (A/B/C), phím 4 (G/H/I)!',
    keyClueSummary: '6 = M, 2 = A, 4 = I → ghép lại chính xác thành tên hung thủ: MAI!',
    deductionSteps: [
      'Phím 6 chứa M, N, O → lọc còn NAM hoặc MAI.',
      'Phím 2 chứa A, B, C → chữ thứ 2 là A (cả NAM và MAI đều khớp).',
      'Phím 4 chứa G, H, I → chữ thứ 3 phải là I (M không nằm trên phím 4) → chính xác là MAI!',
    ],
  },
  {
    id: 'conan-05',
    caseCode: 'HỒ SƠ #05',
    category: 'CRIME_SCENE',
    categoryLabel: 'Hiện Trường & Vật Lý',
    difficulty: 2,
    title: 'Vụ Tự Tử Giả Của Người Thuận Tay Trái',
    sceneBrief:
      'Một nhà văn nổi tiếng được phát hiện ngã gục bên bàn làm việc, bên cạnh có thư tuyệt mệnh và cây bút máy bị rơi. Cảnh sát ban đầu nghi tự tử, nhưng thám tử soi ra điểm bất thường chết người.',
    clues: [
      {
        label: 'Bàn làm việc',
        role: 'Hiện trường',
        text: 'Chuột máy tính nằm bên TRÁI bàn phím, quai cốc cà phê quay sang TRÁI, đồng hồ đeo tay nằm ở cổ tay PHẢI.',
        highlight: 'Chuột bên trái • Cốc quay trái • Đồng hồ cổ tay phải',
      },
      {
        label: 'Tư thế nạn nhân',
        role: 'Hiện trường',
        text: 'Hung thủ đặt khẩu súng ngắn nằm gọn trong bàn tay PHẢI nạn nhân, vết thương ở thái dương bên PHẢI.',
        highlight: 'Cầm vật bên tay PHẢI',
      },
      {
        label: 'Thư tuyệt mệnh',
        role: 'Vật chứng',
        text: 'Viết bằng bút mực nhưng nét mực hoàn toàn sạch sẽ, không hề bị lem dù giấy là loại thấm chậm.',
      },
    ],
    question: 'Vì sao thám tử khẳng định ngay đây là án mạng dàn dựng chứ KHÔNG phải tự tử?',
    options: [
      'Nạn nhân thuận tay TRÁI (chuột trái, cốc quay trái, đeo đồng hồ tay phải) nên không thể tự hành động bằng tay phải',
      'Nạn nhân không bao giờ uống cà phê buổi tối',
      'Bàn làm việc quá gọn gàng so với nhà văn',
      'Vì có thư tuyệt mệnh viết bằng bút mực',
    ],
    correctIndex: 0,
    hint: 'Quan sát cách sắp xếp chuột máy tính, quai cốc và vị trí đeo đồng hồ của nạn nhân!',
    keyClueSummary: '3 thói quen vô thức (chuột trái, quai cốc trái, đồng hồ cổ tay phải) chứng minh 100% nạn nhân thuận tay trái — hung thủ thuận tay phải đã vô tình dàn dựng theo thói quen của chính mình!',
    deductionSteps: [
      'Chuột đặt bên trái + quai cốc quay sang trái + đeo đồng hồ ở tay không thuận (tay phải) → nạn nhân thuận tay TRÁI.',
      'Một người thuận tay trái khi tự hành động theo phản xạ tuyệt đối sẽ dùng tay trái, không dùng tay phải.',
      'Kẻ dàn dựng (thuận tay phải) đã vô thức đặt đồ vào tay phải nạn nhân → để lộ dấu vết dàn dựng.',
    ],
  },
  {
    id: 'conan-06',
    caseCode: 'HỒ SƠ #06',
    category: 'ALIBI_TRAP',
    categoryLabel: 'Phá Bằng Chứng Ngoại Phạm',
    difficulty: 2,
    title: 'Bức Ảnh Tự Sướng "Vô Tình" Lật Tẩy Thời Gian',
    sceneBrief:
      'Kho hàng công ty bị mất cắp thiết bị lúc 09:00 sáng (mặt trời chiếu từ hướng Đông). Dũng là nghi phạm số 1 nhưng đưa ra 1 tấm ảnh selfie ngoài công viên với đồng hồ quảng trường chỉ đúng 09:00 để chứng minh ngoại phạm.',
    clues: [
      {
        label: 'Lời khai của Dũng',
        role: 'Bằng chứng ngoại phạm',
        text: '"09:00 sáng tôi đang chạy bộ ở công viên cách công ty 15km, đây là ảnh chụp cùng đồng hồ quảng trường chỉ đúng 9 giờ!"',
        highlight: 'Đồng hồ kim chỉ 9:00',
      },
      {
        label: 'Quan sát bức ảnh',
        role: 'Soi chi tiết',
        text: 'Bầu trời trong ảnh tối đen, đèn đường công viên bật sáng trưng, mặt đồng hồ kim chỉ đúng số 9 và số 12.',
        highlight: 'Trời tối đen & đèn đường bật sáng',
      },
      {
        label: 'Thời tiết sáng nay',
        role: 'Xác minh',
        text: '09:00 sáng nay trời nắng rực rỡ, nhiệt độ 31°C.',
      },
    ],
    question: 'Bức ảnh selfie đã tố cáo điều gì về lời khai của Dũng?',
    options: [
      'Ảnh chụp lúc 21:00 tối (9 giờ tối) hôm trước chứ không phải 09:00 sáng — đồng hồ kim 12h không phân biệt sáng/tối',
      'Đồng hồ quảng trường bị hỏng chạy sai 30 phút',
      'Dũng đi xe máy nên kịp quay lại công ty',
      'Camera điện thoại bị lỗi cân bằng sáng',
    ],
    correctIndex: 0,
    hint: 'Đồng hồ kim 12 số hiển thị 9:00 sáng và 9:00 tối GIỐNG HỆT NHAU — hãy nhìn phông nền bức ảnh!',
    keyClueSummary: 'Đồng hồ kim chỉ 9:00 nhưng bầu trời tối đen & đèn đường sáng trưng → ảnh chụp lúc 21:00 (9 giờ tối), hoàn toàn vô giá trị cho sáng 09:00!',
    deductionSteps: [
      'Đối chiếu bối cảnh thật: 09:00 sáng trời nắng rực 31°C.',
      'Soi nền ảnh: trời tối đen + đèn đường bật → thời điểm chụp chắc chắn là 21:00 tối (9 PM).',
      'Dũng lợi dụng đồng hồ kim không hiện AM/PM để ngụy tạo ngoại phạm → bị lật tẩy ngay lập tức.',
    ],
  },
  {
    id: 'conan-07',
    caseCode: 'HỒ SƠ #07',
    category: 'DYING_MESSAGE',
    categoryLabel: 'Giải Mật Mã Hấp Hối',
    difficulty: 2,
    title: 'Mật Mã Gương Phản Chiếu "8108"',
    sceneBrief:
      'Trong phòng tắm kính của khách sạn, nạn nhân bị tấn công bất ngờ. Trước lúc gục xuống, ông viết vội lên mặt gương đọng hơi nước chuỗi ký tự trông giống con số "8108" rồi chỉ vào tấm gương.',
    clues: [
      {
        label: 'Vị trí thông điệp',
        role: 'Hiện trường',
        text: 'Chuỗi "8108" được viết trực tiếp trên mặt gương — khi nhìn chữ phản chiếu hoặc lật 180°/đọc dạng chữ cái sẽ ra tên một người.',
        highlight: 'Viết trên gương: 8 1 0 8 → đọc ngược/chữ cái giống số',
      },
      {
        label: '4 vị khách cùng đoàn',
        role: 'Danh sách nghi phạm',
        text: 'Đoàn gồm 4 doanh nhân nước ngoài: ALEX, BOB, JOHN, KEVIN.',
        highlight: 'ALEX • BOB • JOHN • KEVIN',
      },
      {
        label: 'Chi tiết nét vẽ',
        role: 'Vật chứng',
        text: 'Nạn nhân viết 3 ký tự "8 - 0 - 8" (hoặc tay run gạch thêm 1 nét dọc gần số 0 tạo thành 8108) — chữ B viết vội bằng ngón tay trên gương mờ trông hệt số 8.',
      },
    ],
    question: 'Thông điệp "8 - 0 - 8" trên gương ám chỉ nghi phạm nào?',
    options: ['BOB', 'ALEX', 'JOHN', 'KEVIN'],
    correctIndex: 0,
    hint: 'Trong phông chữ số điện tử / chữ viết vội bằng ngón tay: số 8 giống chữ gì, số 0 giống chữ gì?',
    keyClueSummary: '8 = B, 0 = O, 8 = B → "808" chính là tên đối xứng BOB (đọc xuôi hay soi gương đều giống hệt nhau)!',
    deductionSteps: [
      'Nhận diện hình dạng ký tự khi viết vội bằng ngón tay trên hơi nước: 8 ↔ B, 0 ↔ O.',
      'Tên BOB có tính đối xứng hoàn hảo (B-O-B) nên nạn nhân viết cực nhanh chỉ bằng 3 nét.',
      'Đối chiếu 4 nghi phạm → chỉ duy nhất BOB khớp tuyệt đối.',
    ],
  },
  {
    id: 'conan-08',
    caseCode: 'HỒ SƠ #08',
    category: 'CRIME_SCENE',
    categoryLabel: 'Hiện Trường & Vật Lý',
    difficulty: 2,
    title: 'Chiếc Điều Hòa & Căn Phòng Kín Nhiệt Độ',
    sceneBrief:
      'Bức tranh quý trong phòng trưng bày kín bị tráo giả trong đêm. Hệ thống an ninh ghi nhận phòng đóng kín từ 22:00 tối đến 08:00 sáng. Quản lý khẳng định không có ai vào phòng suốt 10 tiếng qua.',
    clues: [
      {
        label: 'Thiết lập điều hòa',
        role: 'Kỹ thuật tòa nhà',
        text: 'Điều hòa phòng trưng bày luôn cài tự động 20°C vào ban ngày và tự TẮT lúc 22:00 đêm. Nhiệt độ hành lang bên ngoài là 30°C.',
        highlight: 'Điều hòa tắt từ 22:00 • Ngoài trời 30°C',
      },
      {
        label: 'Hiện trường lúc 08:00 sáng',
        role: 'Kiểm tra trực tiếp',
        text: 'Khi mở cửa lúc 08:00, mặt kính khung tranh đọng lớp sương ẩm nhẹ, nhiệt kế phòng chỉ 19°C và cửa gió điều hòa vẫn còn phả hơi lạnh buốt.',
        highlight: 'Nhiệt độ phòng 19°C & cửa gió còn lạnh buốt lúc 08:00',
      },
      {
        label: '4 người giữ thẻ từ',
        role: 'Nhân sự',
        text: 'Chỉ kỹ sư điện Lâm là người duy nhất vào phòng lúc 07:30 sáng với lý do "kiểm tra bóng đèn 2 phút rồi ra ngay, không đụng công tắc nào".',
      },
    ],
    question: 'Kẽ hở vật lý nào chứng minh Lâm đã ở trong phòng rất lâu để tráo tranh?',
    options: [
      'Điều hòa đã tắt từ 22:00 mà 08:00 sáng phòng vẫn lạnh 19°C → Lâm đã bật điều hòa và ở trong phòng rất lâu chứ không phải 2 phút',
      'Bức tranh quá nặng nên 1 người không bê nổi',
      'Nhiệt độ hành lang 30°C làm hỏng thẻ từ',
      'Đèn phòng trưng bày không thể hỏng cùng lúc',
    ],
    correctIndex: 0,
    hint: 'Nếu điều hòa tắt từ 22:00 đêm trong khi bên ngoài 30°C, sau 10 tiếng nhiệt độ phòng lúc 8h sáng không thể còn 19°C và cửa gió lạnh buốt!',
    keyClueSummary: 'Cửa gió điều hòa còn lạnh buốt & nhiệt độ phòng 19°C lúc 08:00 chứng tỏ ai đó vừa bật điều hòa chạy suốt thời gian dài sáng sớm — chính là Lâm!',
    deductionSteps: [
      'Điều hòa tự ngắt lúc 22:00, nhiệt độ ngoài 30°C → sau 10 tiếng phòng phải ấm dần lên ~26–28°C.',
      '08:00 sáng phòng lại lạnh 19°C và cửa gió còn buốt → điều hòa chắc chắn vừa được bật thủ công rồi mới tắt sát giờ mở cửa.',
      'Lâm là người duy nhất vào phòng lúc 07:30 nhưng lại nói dối "chỉ kiểm tra đèn 2 phút, không chạm công tắc" → Lâm đã ở lại tráo tranh!',
    ],
  },
  {
    id: 'conan-09',
    caseCode: 'HỒ SƠ #09',
    category: 'ALIBI_TRAP',
    categoryLabel: 'Phá Bằng Chứng Ngoại Phạm',
    difficulty: 2,
    title: 'Cuộc Gọi Tự Động Từ Nhà Riêng',
    sceneBrief:
      'Khoảng 20:15, nhà kho ở ngoại ô bị phóng hỏa (cách nhà nghi phạm Bình đúng 35 phút lái xe). Bình khẳng định 20:00 anh đang ở nhà và đã gọi vào máy bàn công ty để hỏi giấy tờ.',
    clues: [
      {
        label: 'Tổng đài công ty',
        role: 'Log hệ thống',
        text: 'Đúng 20:00 có 1 cuộc gọi từ số điện thoại bàn nhà Bình gọi đến, nói một mạch 25 giây rồi cúp máy — không chờ lễ tân trả lời.',
        highlight: 'Nói 1 mạch 25 giây, không tương tác',
      },
      {
        label: 'Lễ tân trực đêm',
        role: 'Nhân chứng',
        text: '"Tôi hỏi lại tên mã hồ sơ 2 lần nhưng đầu dây bên kia vẫn cứ đọc đều đều câu tiếp theo, cuối cuộc gọi còn nghe tiếng \'tách\' cơ học."',
        highlight: 'Không phản hồi câu hỏi + tiếng tách cơ học',
      },
      {
        label: 'Khám xét nhà Bình',
        role: 'Vật chứng',
        text: 'Bên cạnh điện thoại bàn có 1 chiếc máy ghi âm hẹn giờ gắn sát ống nghe và chế độ quay số tự động.',
      },
    ],
    question: 'Bình đã tạo bằng chứng ngoại phạm giả bằng thủ thuật nào?',
    options: [
      'Ghi âm sẵn giọng nói phát qua hẹn giờ để gọi tự động lúc 20:00, còn bản thân đã lái xe tới nhà kho từ trước đó',
      'Nhờ hàng xóm giả giọng gọi thay',
      'Chỉnh đồng hồ tổng đài công ty chạy lùi 35 phút',
      'Lái xe vượt tốc độ để đi 35 phút chỉ trong 5 phút',
    ],
    correctIndex: 0,
    hint: 'Tại sao giọng nói bên kia không hề dừng lại khi lễ tân đặt câu hỏi chen ngang?',
    keyClueSummary: 'Cuộc gọi đọc liền mạch không phản ứng trước câu hỏi trực tiếp + tiếng "tách" kết thúc băng ghi âm = thủ thuật hẹn giờ phát âm thanh kinh điển trong Conan!',
    deductionSteps: [
      'Người thật nói chuyện sẽ dừng lại hoặc đáp lời khi lễ tân hỏi chen ngang 2 lần.',
      'Âm thanh phát đều đều không tương tác + tiếng "tách" cơ học chứng tỏ đó là bản thu sẵn.',
      'Bình đã rời nhà từ ~19:35 để kịp phóng hỏa lúc 20:15, dùng máy ghi âm hẹn giờ 20:00 tạo ngoại phạm.',
    ],
  },
  {
    id: 'conan-10',
    caseCode: 'HỒ SƠ #10',
    category: 'CONTRADICTION',
    categoryLabel: 'Soi Kẽ Hở Lời Khai',
    difficulty: 2,
    title: 'Chiếc Chìa Khóa Trong Mất Điện Toàn Tòa Nhà',
    sceneBrief:
      '20:40 cả khu chung cư bị cúp điện đột ngột 20 phút do sự cố trạm biến áp. Lợi dụng bóng tối, két tiền ở phòng quản lý tầng 8 bị trộm sạch.',
    clues: [
      {
        label: 'Hưng (Nhân viên trực)',
        role: 'Lời khai',
        text: '"Lúc cúp điện lúc 20:40, tôi đang ở tầng 1. Tôi bấm thang máy lên tầng 8 kiểm tra ngay lúc 20:45 nhưng thấy cửa phòng quản lý đã mở toang!"',
        highlight: 'Bấm thang máy lên tầng 8 lúc 20:45 giữa lúc cúp điện',
      },
      {
        label: 'Kỹ thuật tòa nhà',
        role: 'Xác minh',
        text: 'Tòa nhà cũ không có máy phát dự phòng cho thang máy; từ 20:40 đến 21:00 toàn bộ thang máy ngừng hoạt động hoàn toàn.',
        highlight: 'Thang máy ngừng hoàn toàn 20:40–21:00',
      },
      {
        label: 'Bà Hoa (Cư dân tầng 8)',
        role: 'Nhân chứng',
        text: '"Khoảng 20:45 tôi soi đèn pin ra hành lang thấy bóng một người đàn ông đi bộ từ cầu thang bộ ra phía phòng quản lý."',
      },
    ],
    question: 'Mâu thuẫn chí mạng trong lời khai của Hưng là gì?',
    options: [
      'Không thể bấm thang máy lên tầng 8 lúc 20:45 khi toàn tòa nhà mất điện và không có máy phát cho thang máy',
      'Hưng không được phép lên tầng 8 vào buổi tối',
      'Bà Hoa không nhìn rõ mặt vì trời tối',
      'Thời gian cúp điện chỉ có 20 phút là quá ngắn',
    ],
    correctIndex: 0,
    hint: 'Đọc thật kỹ hành động của Hưng lúc 20:45 so với thông báo của kỹ thuật tòa nhà!',
    keyClueSummary: 'Cúp điện toàn tòa nhà từ 20:40–21:00 không có điện dự phòng thang máy → Hưng KHÔNG THỂ bấm thang máy lúc 20:45! Anh ta bịa lời khai để che giấu việc lẻn lên bằng cầu thang bộ.',
    deductionSteps: [
      'Mốc cúp điện: 20:40–21:00, thang máy tắt hoàn toàn.',
      'Hưng khai đã "bấm thang máy lên tầng 8 lúc 20:45" → mâu thuẫn 100% với thực tế kỹ thuật.',
      'Khớp với nhân chứng bà Hoa thấy người đi từ cầu thang bộ lúc 20:45 → Hưng chính là kẻ trộm.',
    ],
  },
  {
    id: 'conan-11',
    caseCode: 'HỒ SƠ #11',
    category: 'DYING_MESSAGE',
    categoryLabel: 'Giải Mật Mã Hấp Hối',
    difficulty: 2,
    title: 'Chiếc Đồng Hồ Bị Bẻ Kim Chỉ 3 Giờ 20 Phút',
    sceneBrief:
      'Một nhà sưu tầm đồng hồ bị tấn công lúc 10:00 sáng. Trước khi ngất, ông dùng hết sức xoay đồng hồ treo tường dừng hẳn ở vị trí 12 số với ký hiệu gạch chân dưới các số: "4 - 21 - 14 - 7".',
    clues: [
      {
        label: 'Quy ước bảng chữ cái A=1..Z=26',
        role: 'Gợi ý giải mã',
        text: 'A=1, B=2, C=3, D=4, E=5, F=6, G=7, H=8 ... N=14 ... U=21.',
        highlight: '4 = D • 21 = U • 14 = N • 7 = G',
      },
      {
        label: '4 người có mặt tại buổi đấu giá',
        role: 'Danh sách nghi phạm',
        text: 'DŨNG, HÙNG, TÙNG, LONG.',
      },
    ],
    question: 'Dãy số mật mã "4 - 21 - 14 - 7" giải ra tên hung thủ nào?',
    options: ['DŨNG', 'HÙNG', 'TÙNG', 'LONG'],
    correctIndex: 0,
    hint: 'Đổi trực tiếp từng số theo thứ tự bảng chữ cái tiếng Anh (A=1, B=2, C=3, D=4...)',
    keyClueSummary: '4 = D, 21 = U, 14 = N, 7 = G → D-U-N-G (DŨNG)!',
    deductionSteps: [
      'Chỉ cần đổi số đầu tiên: 4 = chữ cái thứ 4 là D.',
      'Kiểm tra toàn bộ 4 số: 4=D, 21=U, 14=N, 7=G → ghép thành DUNG.',
      'Trong 4 nghi phạm, duy nhất DŨNG khớp hoàn hảo.',
    ],
  },
  {
    id: 'conan-12',
    caseCode: 'HỒ SƠ #12',
    category: 'CRIME_SCENE',
    categoryLabel: 'Hiện Trường & Vật Lý',
    difficulty: 3,
    title: 'Bí Ẩn Tờ Lịch Rách & Chiếc Xe Nóng Máy',
    sceneBrief:
      'Khu nghỉ dưỡng vùng núi vừa xảy ra vụ phá hoại trạm phát điện lúc 01:00 rạng sáng (nhiệt độ ngoài trời lạnh buốt 8°C). 4 nhân viên ở 4 căn chòi đều khẳng định mình đã ngủ say từ 22:00 và không lái xe ra ngoài.',
    clues: [
      {
        label: 'Kiểm tra bãi đỗ xe lúc 01:15',
        role: 'Hiện trường thực tế',
        text: 'Trời có sương muối dày đặc phủ trắng xóa nắp capo của 3 chiếc xe máy. Riêng chiếc xe biển 29-K4 có nắp ống xả còn ấm và mặt đồng hồ xe KHÔNG đọng sương.',
        highlight: '3 xe phủ sương trắng • Xe 29-K4 không sương & bô còn ấm',
      },
      {
        label: 'Chủ sở hữu xe',
        role: 'Hồ sơ quản lý',
        text: 'Xe 29-K1 của Sơn • Xe 29-K2 của Đạt • Xe 29-K4 của Khôi • Xe 29-K8 của Phong.',
      },
      {
        label: 'Lời khai của Khôi',
        role: 'Nghi phạm',
        text: '"Tôi để xe ở bãi ngoài trời từ 18:00 chiều nay, không hề đụng tới."',
      },
    ],
    question: 'Bằng chứng vật lý nào khóa chặt thủ phạm?',
    options: [
      'Khôi — nhiệt từ động cơ vừa chạy làm tan sạch sương muối và giữ ống xả ấm lúc 01:15',
      'Sơn — vì xe đậu gần cổng nhất',
      'Đạt — vì trời 8°C dễ làm hỏng xe',
      'Phong — vì biển số xe lớn nhất',
    ],
    correctIndex: 0,
    hint: 'Trong thời tiết 8°C có sương muối, một chiếc xe đứng im từ 18:00 chiều sẽ trông thế nào so với xe vừa chạy 15 phút trước?',
    keyClueSummary: 'Xe đứng im từ 18:00 chắc chắn lạnh ngắt và phủ sương trắng như 3 xe còn lại — riêng xe Khôi (29-K4) còn ấm bô & sạch sương chứng tỏ vừa chạy về!',
    deductionSteps: [
      'Nhiệt độ 8°C + sương muối khiến mọi vật thể ngoài trời phủ sương đều nhau sau vài giờ.',
      'Xe 29-K4 là chiếc duy nhất không có sương và ống xả còn ấm lúc 01:15 → vừa vận hành đúng khung 01:00.',
      'Đối chiếu chủ xe 29-K4 → Khôi đã nói dối và chính là kẻ phá hoại.',
    ],
  },
  {
    id: 'conan-13',
    caseCode: 'HỒ SƠ #13',
    category: 'ALIBI_TRAP',
    categoryLabel: 'Phá Bằng Chứng Ngoại Phạm',
    difficulty: 3,
    title: 'Chuyến Tàu Hỏa & Chiếc Vé Không Bấm Lỗ',
    sceneBrief:
      'Một bản thiết kế mật bị đánh cắp tại công ty lúc 19:30. Bảo vệ chỉ thấy 1 bóng người cao lớn ra cửa sau. Nghi phạm Tài khẳng định anh đi tàu hỏa liên tỉnh chuyến 18:30–20:30 và đưa ra tấm vé giấy mua ở ga.',
    clues: [
      {
        label: 'Tấm vé tàu của Tài',
        role: 'Vật chứng',
        text: 'Vé in đúng chuyến 18:30 ngày hôm nay, còn phẳng phiu nguyên vẹn, mã QR/góc vé CHƯA có dấu kiểm soát bấm lỗ của nhân viên soát vé.',
        highlight: 'Vé chưa có dấu soát vé / chưa quét cổng',
      },
      {
        label: 'Quy định nhà ga',
        role: 'Xác minh',
        text: 'Mọi hành khách lên tàu đều BẮT BUỘC phải quét mã QR qua cổng tự động và bị bấm lỗ trên tàu sau 15 phút tàu chạy.',
        highlight: '100% hành khách đi tàu đều có log quét cổng + bấm lỗ',
      },
      {
        label: 'Hệ thống nhà ga',
        role: 'Dữ liệu điện tử',
        text: 'Mã vé của Tài có ghi nhận giao dịch MUA lúc 17:45 nhưng trạng thái sử dụng là "CHƯA QUA CỔNG" (Unused).',
      },
    ],
    question: 'Tài đã dùng mánh khóe gì để đánh lừa điều tra viên?',
    options: [
      'Mua vé tàu lúc 17:45 để lấy chứng từ ngoại phạm rồi KHÔNG lên tàu, quay lại công ty trộm lúc 19:30',
      'Nhảy tàu giữa chừng khi tàu chạy chậm',
      'Mua nhầm vé ngày hôm sau',
      'Hệ thống nhà ga bị mất điện',
    ],
    correctIndex: 0,
    hint: 'Mua một chiếc vé KHÔNG đồng nghĩa với việc bạn thực sự bước lên chuyến tàu đó!',
    keyClueSummary: 'Vé mua lúc 17:45 nhưng trạng thái "CHƯA QUA CỔNG" và chưa bấm lỗ → Tài chỉ mua vé làm bình phong chứ chưa từng lên tàu!',
    deductionSteps: [
      'Phân biệt 2 sự kiện khác nhau: "Mua vé" ≠ "Đi tàu".',
      'Trạng thái vé "CHƯA QUA CỔNG" + không có dấu bấm lỗ bác bỏ hoàn toàn việc Tài có mặt trên tàu.',
      'Mánh khóe mua vé tàu/vé xem phim làm ngoại phạm giả bị bóc trần hoàn toàn.',
    ],
  },
  {
    id: 'conan-14',
    caseCode: 'HỒ SƠ #14',
    category: 'DYING_MESSAGE',
    categoryLabel: 'Giải Mật Mã Hấp Hối',
    difficulty: 3,
    title: 'Mật Mã Dịch Phím QWERTY Kinh Điển',
    sceneBrief:
      'Một lập trình viên bị trộm mã nguồn và đánh ngất ngay trước máy tính. Trước khi gục, tay anh bị lệch sang PHẢI đúng 1 phím trên bàn phím máy tính QWERTY và gõ vội dòng chữ vô nghĩa: "LOMJ".',
    clues: [
      {
        label: 'Hàng phím QWERTY',
        role: 'Bàn phím chuẩn',
        text: 'Hàng trên: Q W E R T Y U I O P  |  Hàng giữa: A S D F G H J K L  |  Hàng dưới: Z X C V B N M',
        highlight: 'Tay bị lệch sang PHẢI 1 phím → dịch TRÁI 1 phím!',
      },
      {
        label: 'Chuỗi ký tự để lại',
        role: 'Vật chứng trên màn hình',
        text: 'L - O - M - J  (mỗi chữ cái bị bấm lệch sang phải đúng 1 phím so với chữ thật).',
        highlight: 'L → ? | O → ? | M → ? | J → ?',
      },
      {
        label: '4 đồng nghiệp cùng phòng',
        role: 'Nghi phạm',
        text: 'LINH, MINH, KINH, BINH.',
      },
    ],
    question: 'Dịch ngược sang TRÁI 1 phím trên bàn phím QWERTY, "LOMJ" là tên ai?',
    options: ['KINH', 'LINH', 'MINH', 'BINH'],
    correctIndex: 0,
    hint: 'Nhìn bàn phím ngay trước mặt bạn! Bên trái phím L là gì? Bên trái O là gì? Bên trái M là gì? Bên trái J là gì?',
    keyClueSummary: 'Bên trái L = K • Bên trái O = I • Bên trái M = N • Bên trái J = H → ghép chính xác thành KINH!',
    deductionSteps: [
      'Xác định hướng dịch chuyển: Bị lệch sang PHẢI 1 phím → muốn giải mã phải dịch sang TRÁI 1 phím.',
      'Tra từng phím trên QWERTY: L→K, O→I, M→N, J→H.',
      'Ghép 4 chữ cái → KINH chính là kẻ đánh cắp mã nguồn!',
    ],
  },
  {
    id: 'conan-15',
    caseCode: 'HỒ SƠ #15',
    category: 'CONTRADICTION',
    categoryLabel: 'Soi Kẽ Hở Lời Khai',
    difficulty: 2,
    title: 'Tờ Báo Hôm Qua Trong Phòng Đọc Sách',
    sceneBrief:
      'Sáng thứ Hai, giám đốc phát hiện hợp đồng gốc trong phòng làm việc bị mất. Hung thủ chắc chắn đã lấy vào tối Chủ Nhật (từ 19:00 đến 22:00). Nghi phạm Sơn khẳng định mình ở nhà đọc sách cả tối Chủ Nhật.',
    clues: [
      {
        label: 'Lời khai của Sơn',
        role: 'Nghi phạm',
        text: '"Tối Chủ Nhật tôi không hề ra khỏi nhà. Sáng nay tôi tới công ty lúc 08:00 thấy tờ báo giấy trên bàn giám đốc để úp mặt, tôi không đụng gì vào phòng."',
      },
      {
        label: 'Tờ báo trong phòng giám đốc',
        role: 'Vật chứng',
        text: 'Sáng thứ Hai, cô tạp vụ phát hiện tờ tạp chí trên bàn bị rách góc và nằm lẫn 1 chiếc kẹp cà vạt bạc khắc chữ S ở dưới gầm tủ két.',
      },
      {
        label: 'Camera hành lang',
        role: 'Dữ liệu bổ sung',
        text: 'Sáng thứ Hai lúc 08:00 phòng giám đốc bị khóa trái, đến 08:30 giám đốc tới mới là người đầu tiên mở cửa phòng!',
        highlight: '08:00 cửa phòng KHÓA KÍN • 08:30 giám đốc mới mở',
      },
    ],
    question: 'Điểm bất hợp lý nào cho thấy Sơn đã đột nhập vào phòng từ tối Chủ Nhật?',
    options: [
      '08:00 sáng cửa phòng còn khóa kín nên Sơn không thể nhìn thấy "tờ báo để úp mặt trên bàn giám đốc" vào sáng thứ Hai — anh ta chỉ thấy nó tối Chủ Nhật',
      'Chiếc kẹp cà vạt có thể do người khác đánh rơi',
      'Sơn hay đi làm sớm lúc 08:00',
      'Tạp vụ dọn phòng quá muộn',
    ],
    correctIndex: 0,
    hint: 'Cửa phòng khóa kín cho đến 08:30 — vậy làm sao lúc 08:00 Sơn biết được tờ báo trên bàn đang "để úp mặt"?',
    keyClueSummary: 'Phòng khóa kín tới tận 08:30 mới mở, nên lúc 08:00 Sơn không thể thấy tình trạng tờ báo trên bàn — anh ta nhớ nhầm chi tiết từ lúc đột nhập tối Chủ Nhật!',
    deductionSteps: [
      'Xác minh thời gian mở cửa phòng: 08:30 giám đốc mới mở khóa.',
      'Sơn lại mô tả chi tiết trạng thái tờ báo trên bàn lúc "08:00 sáng" → điều bất khả thi.',
      'Kết hợp kẹp cà vạt khắc chữ S dưới gầm két → Sơn đã ở trong phòng tối Chủ Nhật.',
    ],
  },
  {
    id: 'conan-16',
    caseCode: 'HỒ SƠ #16',
    category: 'CRIME_SCENE',
    categoryLabel: 'Hiện Trường & Vật Lý',
    difficulty: 3,
    title: 'Đám Cháy Phòng Kho & Cánh Cửa Không Tróc Sơn',
    sceneBrief:
      'Một nhà kho bị kẻ gian đột nhập lấy hàng rồi đốt góc phòng để xóa dấu vết. Chủ kho khẳng định kẻ trộm đã dùng xà beng cạy khóa từ BÊN NGOÀI để đột nhập.',
    clues: [
      {
        label: 'Ổ khóa và khung cửa gỗ',
        role: 'Giám định hiện trường',
        text: 'Các vết cạy sâu, mùn gỗ và mảnh sơn tróc lại rơi vãi toàn bộ ở PHÍA TRONG kho, chốt cửa bị bẻ cong hướng ra NGOÀI.',
        highlight: 'Mùn gỗ rơi phía TRONG • Chốt cong ra NGOÀI',
      },
      {
        label: 'Cửa sổ thông gió',
        role: 'Giám định',
        text: 'Toàn bộ cửa sổ lắp song sắt hàn chết không có vết cắt.',
      },
      {
        label: 'Tình hình tài chính',
        role: 'Hồ sơ điều tra',
        text: 'Chủ kho vừa mua gói bảo hiểm cháy nổ giá trị cao cách đây 2 tuần và đang nợ quá hạn.',
      },
    ],
    question: 'Dấu vết vật lý trên khung cửa tiết lộ sự thật gây sốc nào?',
    options: [
      'Cửa bị cạy giả từ BÊN TRONG ra để dàn dựng hiện trường trộm đột nhập (chính người trong nhà / chủ kho tự làm)',
      'Kẻ trộm đứng từ ngoài dùng nam châm hút chốt cửa',
      'Ngọn lửa làm cong chốt cửa hướng ra ngoài',
      'Kẻ trộm quên đóng cửa trước khi đốt',
    ],
    correctIndex: 0,
    hint: 'Khi dùng lực cạy một cánh cửa từ bên ngoài đẩy vào, mảnh gỗ và chốt cong sẽ đi theo chiều nào?',
    keyClueSummary: 'Cạy từ ngoài vào thì chốt phải cong vào trong — ngược lại chốt cong ra ngoài + vết cạy phía trong chứng minh 100% vụ đột nhập là màn dàn dựng từ bên trong!',
    deductionSteps: [
      'Nguyên lý lực cơ học: Tác động cạy từ ngoài đẩy vào sẽ làm chốt cửa biến dạng hướng vào trong.',
      'Thực tế chốt cửa lại cong ra ngoài và vết trầy tập trung ở mặt trong → thao tác cạy diễn ra từ BÊN TRONG.',
      'Kết hợp động cơ bảo hiểm cháy nổ → đây là vụ tự dàn dựng trộm cắp để trục lợi bảo hiểm.',
    ],
  },
  {
    id: 'conan-17',
    caseCode: 'HỒ SƠ #17',
    category: 'ALIBI_TRAP',
    categoryLabel: 'Phá Bằng Chứng Ngoại Phạm',
    difficulty: 2,
    title: 'Bẫy Múi Giờ Của Cuộc Gọi Video Quốc Tế',
    sceneBrief:
      'Một thương vụ gian lận chuyển tiền xảy ra tại Hà Nội (UTC+7) lúc 15:00 chiều. Nghi phạm Vũ khẳng định 15:00 anh đang gọi video trực tiếp với đối tác ở Tokyo (UTC+9, nhanh hơn Việt Nam 2 tiếng) và khoe đồng hồ treo tường sau lưng đối tác chỉ 15:00.',
    clues: [
      {
        label: 'Múi giờ chuẩn',
        role: 'Kiến thức địa lý',
        text: 'Tokyo (UTC+9) luôn nhanh hơn Hà Nội (UTC+7) đúng 2 tiếng. Khi Hà Nội là 15:00 thì Tokyo phải là 17:00!',
        highlight: 'Hà Nội 15:00 = Tokyo 17:00',
      },
      {
        label: 'Ảnh chụp màn hình của Vũ',
        role: 'Bằng chứng nộp ra',
        text: 'Trên ảnh chụp cuộc gọi video, đồng hồ tường sau lưng đối tác ở Tokyo chỉ đúng 15:00 (3 giờ chiều).',
        highlight: 'Đồng hồ Tokyo chỉ 15:00',
      },
    ],
    question: 'Cuộc gọi video trong ảnh thực chất diễn ra vào mấy giờ theo giờ Hà Nội?',
    options: [
      '13:00 chiều giờ Hà Nội (trước vụ gian lận 2 tiếng) — Vũ không hề có ngoại phạm lúc 15:00!',
      '17:00 chiều giờ Hà Nội',
      '15:00 chiều giờ Hà Nội — ngoại phạm hoàn toàn hợp lệ',
      '11:00 trưa giờ Hà Nội',
    ],
    correctIndex: 0,
    hint: 'Tokyo nhanh hơn Hà Nội 2 tiếng: Tokyo = 15:00 thì Hà Nội = 15:00 − 2 tiếng!',
    keyClueSummary: 'Đồng hồ Tokyo chỉ 15:00 tương ứng đúng 13:00 giờ Hà Nội! Vũ lấy ảnh cuộc gọi lúc 13:00 để đánh lừa thời điểm 15:00.',
    deductionSteps: [
      'Công thức múi giờ: Giờ Hà Nội = Giờ Tokyo − 2 tiếng.',
      'Đồng hồ tường Tokyo hiện 15:00 → thời điểm thật ở Hà Nội là 13:00.',
      '15:00 giờ Hà Nội Vũ hoàn toàn rảnh tay để thực hiện gian lận!',
    ],
  },
  {
    id: 'conan-18',
    caseCode: 'HỒ SƠ #18',
    category: 'DEDUCTION_GRID',
    categoryLabel: 'Suy Luận Loại Trừ',
    difficulty: 2,
    title: 'Vụ Mất Nhẫn Kim Cương Trên Chuyến Tàu Đêm',
    sceneBrief:
      'Chiếc nhẫn kim cương ở toa VIP biến mất. Qua phân tích 3 manh mối hiện trường, cảnh sát khẳng định kẻ trộm là 1 trong 4 hành khách: An, Bình, Cường, Dũng.',
    clues: [
      {
        label: 'Manh mối #1 (Sợi vải)',
        role: 'Vật chứng',
        text: 'Cửa toa vướng sợi len ĐỎ → kẻ trộm chắc chắn mặc áo ĐỎ. Chỉ có An, Bình, Dũng mang áo đỏ (Cường chỉ mặc áo xanh).',
      },
      {
        label: 'Manh mối #2 (Dấu giày)',
        role: 'Vật chứng',
        text: 'Dấu giày bùn size 42 — người chân nhỏ hơn size 41 loại trừ ngay. An đi giày size 39.',
      },
      {
        label: 'Manh mối #3 (Ngoại phạm)',
        role: 'Nhân chứng',
        text: 'Tiếp viên xác nhận đúng giờ mất nhẫn, Bình đang ngồi ăn tối tại toa nhà hàng suốt 40 phút không rời ghế.',
      },
    ],
    question: 'Loại trừ lần lượt 3 manh mối, ai là kẻ trộm nhẫn kim cương?',
    options: ['Dũng', 'An', 'Bình', 'Cường'],
    correctIndex: 0,
    hint: 'Gạch tên từng người bị loại theo 3 manh mối: (1) Không mặc áo đỏ → loại? (2) Size <41 → loại? (3) Có nhân chứng ở toa ăn → loại?',
    keyClueSummary: 'Loại Cường (áo xanh), loại An (giày size 39), loại Bình (có nhân chứng ở toa ăn) → chỉ còn duy nhất Dũng!',
    deductionSteps: [
      'Manh mối #1 (áo đỏ): Loại Cường.',
      'Manh mối #2 (giày size 42): Loại An (size 39).',
      'Manh mối #3 (ngoại phạm toa ăn): Loại Bình → Hung thủ duy nhất là Dũng!',
    ],
  },
  {
    id: 'conan-19',
    caseCode: 'HỒ SƠ #19',
    category: 'DYING_MESSAGE',
    categoryLabel: 'Giải Mật Mã Hấp Hối',
    difficulty: 3,
    title: 'Mật Mã Dịch Chuyển Caesar (+1)',
    sceneBrief:
      'Chuyên gia mật mã bị kẻ phản bội đánh cắp USB chứa khóa bí mật. Trước khi mất ý thức, anh ghi lên giấy note cụm mật mã ngắn: "O B N" cùng ký hiệu mũi tên "← 1" (lùi 1 chữ cái trong bảng chữ cái).',
    clues: [
      {
        label: 'Mảnh giấy mật mã',
        role: 'Vật chứng',
        text: 'Dòng chữ:  O - B - N   (Ký hiệu: lùi 1 chữ cái ← 1).',
        highlight: 'O lùi 1 = ? • B lùi 1 = ? • N lùi 1 = ?',
      },
      {
        label: 'Bảng chữ cái tham chiếu',
        role: 'Gợi ý',
        text: 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z',
      },
      {
        label: '4 thành viên trong nhóm dự án',
        role: 'Nghi phạm',
        text: 'NAM, LAM, TAM, HAO.',
      },
    ],
    question: 'Giải mã "O - B - N" bằng cách lùi 1 chữ cái ra tên kẻ phản bội nào?',
    options: ['NAM', 'LAM', 'TAM', 'HAO'],
    correctIndex: 0,
    hint: 'Đứng ngay trước chữ O là chữ gì? Trước B là gì? Trước N là gì?',
    keyClueSummary: 'O → N, B → A, N → M → Ghép lại chính xác thành NAM!',
    deductionSteps: [
      'Ký hiệu ← 1 là mật mã Caesar lùi 1 bước.',
      'Dịch từng chữ: O lùi 1 thành N • B lùi 1 thành A • N lùi 1 thành M.',
      'Đáp án chính xác 100%: NAM.',
    ],
  },
  {
    id: 'conan-20',
    caseCode: 'HỒ SƠ #20',
    category: 'CONTRADICTION',
    categoryLabel: 'Soi Kẽ Hở Lời Khai',
    difficulty: 3,
    title: 'Bức Thư Viết Dưới Ánh Nến & Cuốn Sách Trang Chẵn Lẻ',
    sceneBrief:
      'Một tờ séc giá trị lớn kẹp trong cuốn tiểu thuyết dày trong thư viện bị biến mất. Nghi phạm Tùng khai rằng lúc dọn sách giúp ông chủ, anh thấy tờ séc bị kẹp kẹt giữa trang 145 và trang 146 nên đã báo ngay.',
    clues: [
      {
        label: 'Lời khai của Tùng',
        role: 'Nghi phạm',
        text: '"Tôi vô tình làm rơi cuốn sách, mở ra thấy tờ séc kẹp gọn giữa trang 145 và trang 146, rồi tôi gấp lại để nguyên lên kệ!"',
        highlight: 'Kẹp giữa trang 145 và trang 146',
      },
      {
        label: 'Cấu trúc in sách tiêu chuẩn',
        role: 'Kiến thức đời thực',
        text: 'Trong mọi cuốn sách xuất bản chuẩn, trang lẻ (1, 3, 5... 145) nằm ở mặt trước và trang chẵn liền sau (2, 4, 6... 146) nằm ở mặt SAU CỦA CÙNG MỘT TỜ GIẤY!',
        highlight: 'Trang 145 & 146 là 2 mặt của CÙNG 1 tờ giấy',
      },
    ],
    question: 'Vì sao thám tử nhận ra ngay lời khai của Tùng 100% bịa đặt?',
    options: [
      'Trang 145 và 146 là hai mặt trước–sau của CÙNG MỘT TỜ GIẤY — không thể kẹp bất kỳ vật gì ở giữa chúng!',
      'Cuốn tiểu thuyết quá mỏng không có tới trang 145',
      'Tờ séc quá to không nhét vừa trang sách',
      'Làm rơi sách sẽ khiến tờ séc bay ra ngoài ngay lập tức',
    ],
    correctIndex: 0,
    hint: 'Hãy hình dung một tờ giấy sách thật: mặt trước là trang 1, lật sang mặt sau là trang 2! Vậy giữa trang 145 và 146 có khe hở không?',
    keyClueSummary: 'Trang lẻ (145) và trang chẵn liền sau (146) là 2 mặt của CÙNG 1 tờ giấy — không tồn tại khoảng trống ở giữa để kẹp tờ séc! Chỉ có thể kẹp giữa trang chẵn và lẻ (vd: 144 và 145)!',
    deductionSteps: [
      'Quy luật đánh số trang mọi cuốn sách: (1|2), (3|4) ... (145|146) luôn nằm trên 2 mặt của cùng 1 tờ giấy.',
      'Khoảng trống để kẹp giấy chỉ tồn tại giữa trang chẵn và trang lẻ tiếp theo (như 144–145 hoặc 146–147).',
      'Tùng bịa ra con số 145–146 → lật tẩy lời khai giả mạo ngay trong 1 giây!',
    ],
  },
];

/* =========================================================================
   PHẦN 2: BỘ SINH VỤ ÁN THỦ TỤC VÔ HẠN (LOẠI TRỪ, LỆCH THỜI GIAN & MẬT MÃ)
   ========================================================================= */

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: readonly T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

const SUSPECT_POOL = [
  { name: 'Khánh', role: 'Kỹ sư' },
  { name: 'Tuấn', role: 'Quản lý kho' },
  { name: 'Hoàng', role: 'Kế toán' },
  { name: 'Phong', role: 'Bảo vệ' },
  { name: 'Minh', role: 'Thư ký' },
  { name: 'Đạt', role: 'Tài xế' },
  { name: 'Hùng', role: 'Đầu bếp' },
  { name: 'Quân', role: 'Chuyên viên IT' },
  { name: 'Long', role: 'Nhân viên kinh doanh' },
  { name: 'Sơn', role: 'Thiết kế' },
] as const;

const OBJECTS_POOL = [
  'chiếc USB chứa hợp đồng mật',
  'bức tượng ngọc cổ',
  'hộp đồng hồ phiên bản giới hạn',
  'chìa khóa két sắt chính',
  'tập tài liệu đấu thầu',
] as const;

const CIPHER_NAMES = ['AN', 'BINH', 'DUNG', 'HAI', 'HUY', 'LAN', 'LINH', 'LONG', 'MAI', 'MINH', 'NAM', 'SON', 'TAM', 'TUNG'] as const;

function generateProceduralDeductionCase(level: number): DetectiveCaseQuestion {
  const roll = Math.random();
  const serial = Math.floor(100 + Math.random() * 899);
  const id = `proc-conan-${Date.now()}-${serial}`;

  // TYPE A: 4-Suspect Multi-Constraint Elimination (Deduction Grid)
  if (roll < 0.4) {
    const picked = shuffle(SUSPECT_POOL).slice(0, 4);
    const culprit = picked[0];
    const innocent1 = picked[1];
    const innocent2 = picked[2];
    const innocent3 = picked[3];
    const stolenObj = pickOne(OBJECTS_POOL);
    const crimeHour = pickOne(['20:15', '21:10', '21:45', '22:20']);

    const clues: DetectiveClueCard[] = shuffle([
      {
        label: 'Vật chứng #1 (Camera hành lang)',
        role: 'Bằng chứng hình ảnh',
        text: `Hung thủ đi vào lúc ${crimeHour} mặc áo khoác tối màu. Lúc đó ${innocent1.name} (${innocent1.role}) mặc áo sơ mi trắng sáng rực.`,
        highlight: `Loại ${innocent1.name} (áo trắng)`,
      },
      {
        label: 'Vật chứng #2 (Dấu vân tay & tay thuận)',
        role: 'Giám định hiện trường',
        text: `Ổ khóa két bị mở bằng tay TRÁI rất thành thạo. Trong 4 người, ${innocent2.name} bị bó bột tay trái từ tuần trước.`,
        highlight: `${innocent2.name} đang bó bột tay trái`,
      },
      {
        label: 'Vật chứng #3 (Nhật ký quẹt thẻ)',
        role: 'Hệ thống ra vào',
        text: `Đúng ${crimeHour}, thẻ từ của ${innocent3.name} ghi nhận đang quẹt mua nước tại sảnh tầng 1 có nhân viên thu ngân xác nhận.`,
        highlight: `${innocent3.name} có ngoại phạm tầng 1 lúc ${crimeHour}`,
      },
    ]);

    const optionNames = shuffle(picked.map((p) => `${p.name} (${p.role})`));
    const culpritLabel = `${culprit.name} (${culprit.role})`;

    return {
      id,
      caseCode: `HỒ SƠ #${serial}`,
      category: 'DEDUCTION_GRID',
      categoryLabel: 'Suy Luận Loại Trừ',
      difficulty: level >= 5 ? 3 : 2,
      title: `Truy Tìm Thủ Phạm Đánh Cắp ${stolenObj.charAt(0).toUpperCase() + stolenObj.slice(1)}`,
      sceneBrief: `Đúng ${crimeHour}, ${stolenObj} trong phòng bảo mật tầng 5 bị đánh cắp. Chỉ có 4 nhân sự ở lại tòa nhà tối nay. Hãy ghép nhanh 3 manh mối để khoanh vùng hung thủ duy nhất!`,
      clues,
      question: 'Dựa vào 3 bằng chứng loại trừ, ai là thủ phạm duy nhất?',
      options: optionNames,
      correctIndex: optionNames.indexOf(culpritLabel),
      hint: 'Đọc tên 3 người lần lượt bị loại ở 3 thẻ vật chứng — người KHÔNG bị loại chính là hung thủ!',
      keyClueSummary: `Loại ${innocent1.name} (áo trắng), loại ${innocent2.name} (bó bột tay trái), loại ${innocent3.name} (ở tầng 1 lúc ${crimeHour}) → chỉ còn ${culpritLabel}!`,
      deductionSteps: [
        `Lọc nhanh bằng chứng #1: loại ${innocent1.name}.`,
        `Lọc nhanh bằng chứng #2: loại ${innocent2.name}.`,
        `Lọc nhanh bằng chứng #3: loại ${innocent3.name} → Thủ phạm chắc chắn là ${culpritLabel}!`,
      ],
    };
  }

  // TYPE B: Procedural Alibi Distance / Time Math Trap
  if (roll < 0.72) {
    const picked = shuffle(SUSPECT_POOL).slice(0, 4);
    const culprit = picked[0];
    const distKm = pickOne([12, 18, 24, 30]);
    const speedKmh = pickOne([36, 48, 60]); // clean division!
    const travelMins = Math.round((distKm / speedKmh) * 60);
    const leaveMin = pickOne([5, 10, 15]);
    const crimeMin = leaveMin + travelMins + pickOne([10, 15]); // plenty of time to arrive!
    const fmt = (m: number) => `20:${String(m).padStart(2, '0')}`;
    const stolenObj = pickOne(OBJECTS_POOL);

    const clues: DetectiveClueCard[] = [
      {
        label: `Lời khai của ${culprit.name}`,
        role: 'Bằng chứng ngoại phạm',
        text: `"Tôi vừa rời quán cà phê cách công ty ${distKm} km lúc ${fmt(leaveMin)}. Không thể nào kịp tới công ty lúc ${fmt(crimeMin)} để lấy ${stolenObj}!"`,
        highlight: `${distKm} km từ ${fmt(leaveMin)} → ${fmt(crimeMin)}`,
      },
      {
        label: 'Xác minh giao thông',
        role: 'Cảnh sát giao thông',
        text: `Đoạn đường ${distKm} km buổi tối thông thoáng, xe chạy tốc độ trung bình ${speedKmh} km/h. 3 người còn lại đều ở chung phòng họp có camera ghi hình liên tục.`,
        highlight: `Tốc độ TB ${speedKmh} km/h`,
      },
    ];

    const correctOpt = `${culprit.name} nói dối — đi ${distKm} km với ${speedKmh} km/h chỉ tốn ${travelMins} phút (tới từ ${fmt(leaveMin + travelMins)}), thừa thời gian gây án lúc ${fmt(crimeMin)}!`;
    const wrong1 = `${culprit.name} hoàn toàn vô tội vì đi ${distKm} km phải mất ít nhất ${travelMins + 35} phút`;
    const wrong2 = `Camera phòng họp của 3 người kia bị giả mạo`;
    const wrong3 = `Khoảng cách ${distKm} km không thể tính ra thời gian di chuyển`;
    const options = shuffle([correctOpt, wrong1, wrong2, wrong3]);

    return {
      id,
      caseCode: `HỒ SƠ #${serial}`,
      category: 'ALIBI_TRAP',
      categoryLabel: 'Phá Bằng Chứng Ngoại Phạm',
      difficulty: level >= 4 ? 3 : 2,
      title: `Phá Vỡ Ngoại Phạm Quãng Đường ${distKm} km`,
      sceneBrief: `Vụ mất ${stolenObj} xảy ra đúng ${fmt(crimeMin)}. ${culprit.name} dùng khoảng cách ${distKm} km để khẳng định mình không thể kịp có mặt. Hãy tính nhẩm cực nhanh để phá bẫy!`,
      clues,
      question: 'Kết luận điều tra chính xác nhất là gì?',
      options,
      correctIndex: options.indexOf(correctOpt),
      hint: `Tính nhanh thời gian di chuyển: (${distKm} ÷ ${speedKmh}) × 60 phút, rồi cộng vào mốc ${fmt(leaveMin)}!`,
      keyClueSummary: `${distKm} km ÷ ${speedKmh} km/h = ${travelMins} phút → ${culprit.name} tới công ty từ ${fmt(leaveMin + travelMins)}, thừa ${crimeMin - (leaveMin + travelMins)} phút trước vụ trộm lúc ${fmt(crimeMin)}!`,
      deductionSteps: [
        `Tính thời gian di chuyển: ${distKm} / ${speedKmh} giờ = ${travelMins} phút.`,
        `Cộng vào mốc xuất phát ${fmt(leaveMin)} → đến nơi lúc ${fmt(leaveMin + travelMins)}.`,
        `Vụ việc xảy ra lúc ${fmt(crimeMin)} (sau đó ${crimeMin - (leaveMin + travelMins)} phút) → Ngoại phạm của ${culprit.name} hoàn toàn bị phá vỡ!`,
      ],
    };
  }

  // TYPE C: Procedural Dying Message Cipher (Caesar +1 or +2)
  const shift = level >= 5 ? 2 : 1;
  const suspects4 = shuffle(CIPHER_NAMES).slice(0, 4);
  const targetName = suspects4[0];
  const encoded = targetName
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0) - 65;
      return String.fromCharCode(((code + shift) % 26) + 65);
    })
    .join(' - ');

  const options = shuffle([...suspects4]);

  return {
    id,
    caseCode: `HỒ SƠ #${serial}`,
    category: 'DYING_MESSAGE',
    categoryLabel: 'Giải Mật Mã Hấp Hối',
    difficulty: shift === 2 ? 3 : 2,
    title: `Giải Mã Thông Điệp Hấp Hối Dịch ${shift} Bước`,
    sceneBrief: `Trước khi bị khống chế, nạn nhân kịp khắc lên mặt bàn mật mã "${encoded}" kèm mũi tên "← ${shift}" (mỗi chữ cái đã bị tiến lên ${shift} bậc trong bảng chữ cái A–Z).`,
    clues: [
      {
        label: 'Ký tự để lại',
        role: 'Mật mã hiện trường',
        text: `${encoded}  (Quy tắc giải: lùi mỗi chữ cái về trước đúng ${shift} vị trí!)`,
        highlight: `${encoded}  (← ${shift})`,
      },
      {
        label: '4 nghi phạm trong tòa nhà',
        role: 'Danh sách',
        text: suspects4.join(' • '),
      },
    ],
    question: `Lùi mỗi ký tự trong "${encoded}" đúng ${shift} chữ cái, tên thủ phạm là ai?`,
    options,
    correctIndex: options.indexOf(targetName),
    hint: `Chỉ cần giải chữ cái đầu tiên "${encoded.split(' - ')[0]}" lùi ${shift} bước là khoanh vùng được ngay!`,
    keyClueSummary: `Lùi mỗi chữ cái trong "${encoded}" đi ${shift} bậc → ghép chính xác thành ${targetName}!`,
    deductionSteps: [
      `Áp dụng quy tắc lùi ${shift} chữ cái trong bảng chữ cái A–Z.`,
      `Dịch từng ký tự: ${encoded} → ${targetName.split('').join(' - ')}.`,
      `Đối chiếu danh sách nghi phạm → Hung thủ là ${targetName}!`,
    ],
  };
}

/**
 * Lấy 1 bộ N vụ án (mặc định 5 vụ) phong cách Conan cho 1 phiên chơi,
 * ưu tiên các vụ án thủ công người dùng CHƯA từng giải, kết hợp vụ án sinh thủ tục
 * và xáo trộn thứ tự đáp án sao cho không thể học thuộc vị trí A/B/C/D!
 */
export function generateDetectiveCaseDeck(
  level: number,
  solvedIds: string[] = [],
  count = 5,
  difficultyTier: 'EASY' | 'MEDIUM' | 'HARD' = 'MEDIUM'
): DetectiveCaseQuestion[] {
  const solvedSet = new Set(solvedIds);
  const rankDiff = (c: DetectiveCaseQuestion): number => {
    if (difficultyTier === 'EASY') return c.difficulty === 1 ? 0 : c.difficulty === 2 ? 1 : 2;
    if (difficultyTier === 'HARD') return c.difficulty === 3 ? 0 : c.difficulty === 2 ? 1 : 2;
    return 0;
  };
  const sortByTier = (list: DetectiveCaseQuestion[]) =>
    shuffle(list).sort((a, b) => rankDiff(a) - rankDiff(b));

  const unsolved = sortByTier(HANDCRAFTED_DETECTIVE_CASES.filter((c) => !solvedSet.has(c.id)));
  const solved = sortByTier(HANDCRAFTED_DETECTIVE_CASES.filter((c) => solvedSet.has(c.id)));

  // Pick 3-4 handcrafted cases + 1-2 procedural cases so every session feels fresh & infinite!
  const handcraftedTarget = Math.min(count - 1, Math.max(3, count - 2));
  const pool = [...unsolved, ...solved].slice(0, handcraftedTarget);

  const deck: DetectiveCaseQuestion[] = pool.map((c) => {
    const correctText = c.options[c.correctIndex];
    const shuffledOptions = shuffle(c.options);
    return {
      ...c,
      options: shuffledOptions,
      correctIndex: shuffledOptions.indexOf(correctText),
    };
  });

  const procLvl = difficultyTier === 'EASY' ? 1 : difficultyTier === 'HARD' ? Math.max(6, level) : level;
  while (deck.length < count) {
    deck.push(generateProceduralDeductionCase(procLvl));
  }

  return shuffle(deck);
}
