import { HuayuCategoryId, HuayuSongItem } from '../types/models';

export type HuayuMethodPillar = 'MEMORY' | 'INPUT' | 'OUTPUT' | 'SYSTEM' | 'HABIT';

export interface HuayuMethodPillarMeta {
  id: HuayuMethodPillar | 'ALL';
  label: string;
  icon: string;
  shortDesc: string;
}

export const HUAYU_METHOD_PILLARS: HuayuMethodPillarMeta[] = [
  { id: 'ALL', label: 'Tất cả', icon: '📚', shortDesc: 'Toàn bộ 16 phương pháp thực nghiệm' },
  { id: 'MEMORY', label: 'Trí Nhớ & Nhận Thức', icon: '🧠', shortDesc: 'SRS, Active Recall, Mã hóa kép, Đan xen' },
  { id: 'INPUT', label: 'Hấp Thụ Tự Nhiên (Input)', icon: '👂', shortDesc: 'i+1, Đọc mở rộng, Âm nhạc, Phim song ngữ' },
  { id: 'OUTPUT', label: 'Nói & Phản Xạ (Output)', icon: '🗣️', shortDesc: 'Shadowing, Chorusing, Output, Pimsleur' },
  { id: 'SYSTEM', label: 'Hệ Thống & Chữ Hán', icon: '🧩', shortDesc: '4 Trụ cột Paul Nation, Chữ Hình Thanh' },
  { id: 'HABIT', label: 'Giấc Ngủ & Thói Quen', icon: '⚡', shortDesc: 'Củng cố giấc ngủ, Feynman, Giảm lo âu' },
];

export interface HuayuBrainMethod {
  id: string;
  pillar: HuayuMethodPillar;
  icon: string;
  badge: string;
  evidenceLevel: 'GOLD' | 'STRONG';
  title: string;
  subtitle: string;
  researchCitation: string;
  empiricalResult: string;
  retentionBoost: string;
  bestFor: string;
  brainScience: string;
  steps: string[];
  proWarning?: string;
  linkedResourceIds: string[];
  linkedCategory?: HuayuCategoryId;
  openSongStudio?: boolean;
}

export interface HuayuMethodCombo {
  id: string;
  icon: string;
  title: string;
  target: string;
  schedule: string;
  methodIds: string[];
  whyWorks: string;
}

export const HUAYU_METHOD_COMBOS: HuayuMethodCombo[] = [
  {
    id: 'combo-beginner',
    icon: '🌱',
    title: 'Combo Người Mới — Không Nản, Nhớ Siêu Lâu',
    target: 'Từ số 0 → HSK 2–3 (30 phút/ngày)',
    schedule: '10p Hát/Nhạc & Thanh điệu + 10p Comprehensible Input + 10p SRS Anki trước khi ngủ',
    methodIds: ['song-earworm', 'comprehensible-input', 'srs-ebbinghaus', 'sleep-consolidation'],
    whyWorks: 'Âm nhạc & truyện tranh giữ hứng thú cao (hạ bộ lọc cảm xúc), còn SRS + giấc ngủ khóa cứng từ vựng vào trí nhớ dài hạn.',
  },
  {
    id: 'combo-speaking',
    icon: '🔥',
    title: 'Combo Phá Băng Nghe–Nói Phản Xạ',
    target: 'Hiểu mặt chữ nhưng nghe nhanh bị trôi / ngại mở miệng',
    schedule: '15p Shadowing 3 tốc độ + 10p Phim song ngữ lặp câu + 3p Độc thoại tự thuật',
    methodIds: ['shadowing-3speed', 'dual-sub-drama', 'chorusing-kjellin', 'swain-output'],
    whyWorks: 'Kết hợp luyện vòng lặp âm vị (Shadowing/Chorusing) với ép não sản xuất câu thật (Output Hypothesis) giúp phản xạ bật miệng nhanh gấp nhiều lần.',
  },
  {
    id: 'combo-hanzi-master',
    icon: '🏔️',
    title: 'Combo Chinh Phục 3.000 Chữ Hán & Đường Dài',
    target: 'HSK 3 → HSK 6+ & áp dụng được cho mọi ngoại ngữ',
    schedule: '25% Đọc mở rộng + 25% Output + 25% Chữ Hình Thanh/Mã hóa kép + 25% Luyện trôi chảy',
    methodIds: ['four-strands-nation', 'hanzi-movie', 'tone-color', 'extensive-reading'],
    whyWorks: 'Áp dụng chuẩn khung khoa học 4 trụ cột của GS. Paul Nation, cân bằng hoàn hảo giữa tốc độ nhớ chữ và khả năng đọc-nói thực chiến.',
  },
];

export const HUAYU_BRAIN_METHODS: HuayuBrainMethod[] = [
  // =========================================================================
  // TRỤ CỘT 1: KHOA HỌC TRÍ NHỚ & NHẬN THỨC (MEMORY)
  // =========================================================================
  {
    id: 'srs-ebbinghaus',
    pillar: 'MEMORY',
    icon: '📈',
    badge: 'ĐỨNG #1 VỀ TRÍ NHỚ',
    evidenceLevel: 'GOLD',
    title: 'Spaced Repetition (SRS) — Lặp Lại Ngắt Quãng Theo Đường Cong Quên',
    subtitle: 'Ôn lại đúng khoảnh khắc não sắp quên thay vì cày dồn trong 1 ngày',
    researchCitation: 'Hermann Ebbinghaus (1885) • Piotr Wozniak (SuperMemo, 1987) • Meta-analysis Cepeda et al. (2006, 254 nghiên cứu)',
    empiricalResult:
      'Phân tích tổng hợp 254 thực nghiệm chứng minh học giãn cách (spaced practice) giúp nhớ dài hạn cao hơn 200%–400% so với học dồn (cramming) trong cùng tổng số phút học.',
    retentionBoost: 'Nhớ dài hạn 90%+ chỉ với 10–15 phút/ngày',
    bestFor: 'Mọi ngoại ngữ — đặc biệt là từ vựng, chữ Hán và mẫu câu cốt lõi',
    brainScience:
      'Não bộ xóa nhanh thông tin không dùng tới theo hàm mũ (Đường cong quên lãng). Mỗi lần bạn ôn lại ngay trước khi ký ức mờ hẳn (1 ngày → 3 ngày → 7 ngày → 21 ngày → 60 ngày), độ dốc đường cong phẳng dần cho tới khi trở thành trí nhớ vĩnh viễn.',
    steps: [
      'Dùng phần mềm có thuật toán SRS (Anki, Pleco Flashcards, Hack Chinese) thay vì tự lật vở ôn tràn lan.',
      'Giới hạn 15–20 thẻ mới mỗi ngày để không bị "vỡ nợ" thẻ ôn sau 2 tuần.',
      'Ưu tiên tạo thẻ có CẢ CÂU VÍ DỤ + AUDIO thay vì thẻ chỉ có 1 từ đơn lẻ khô khan.',
      'Duy trì kỷ luật dọn sạch thẻ đến hạn mỗi ngày (chỉ tốn 10 phút lúc chờ cơm hoặc sáng sớm).',
    ],
    proWarning:
      'Sai lầm phổ biến: nạp quá nhiều thẻ mới (50–100 từ/ngày) rồi bỏ bẵng vài ngày dẫn đến tồn 500 thẻ và nản bỏ cuộc. Ít nhưng đều 100% mỗi ngày mới là bí quyết của SRS!',
    linkedResourceIds: ['anki-chinese', 'hack-chinese', 'pleco'],
    linkedCategory: 'vocab',
  },
  {
    id: 'active-recall',
    pillar: 'MEMORY',
    icon: '⚡',
    badge: 'XẾP HẠNG HIGH UTILITY',
    evidenceLevel: 'GOLD',
    title: 'Active Recall & Testing Effect — Chủ Động Gợi Nhớ',
    subtitle: 'Gấp sách lại và tự "rặn" câu trả lời ra khỏi đầu thay vì đọc đi đọc lại',
    researchCitation: 'Roediger & Karpicke (2006, Psychological Science) • Dunlosky et al. (2013, 10 kỹ thuật học)',
    empiricalResult:
      'Trong thí nghiệm kinh điển của Roediger & Karpicke, nhóm chỉ đọc 1 lần rồi tự kiểm tra trí nhớ nhớ nhiều hơn ~50% sau 1 tuần so với nhóm đọc đi đọc lại tới 4 lần. Dunlosky (2013) xếp Active Recall & SRS là 2 phương pháp duy nhất đạt mức hiệu quả CAO NHẤT.',
    retentionBoost: 'Hiệu quả ghi nhớ cao hơn đọc lại thụ động ~50%',
    bestFor: 'Ôn từ vựng, ngữ pháp, nhớ mặt chữ Hán và lời bài hát/bài khóa',
    brainScience:
      'Đọc lướt lại tài liệu tạo ra "ảo giác quen thuộc" (Illusion of Competence) khiến bạn tưởng mình đã thuộc nhưng khi nói lại quên sạch. Ngược lại, nỗ lực chủ động truy xuất ký ức (Retrieval Practice) trực tiếp củng cố các khớp nối thần kinh.',
    steps: [
      'Khi học bài khóa hoặc lời bài hát, chuyển sang chế độ "Ẩn Pinyin" hoặc "Đục lỗ đoán chữ (Cloze Quiz)" để tự nhớ lại trước khi xem đáp án.',
      'Sau khi đọc xong 1 truyện ngắn hoặc nghe 1 podcast, gấp lại và tự tóm tắt 3 ý chính bằng tiếng Trung.',
      'Làm thẻ 2 chiều: nhìn Nghĩa Việt → tự nhớ âm đọc & hình dáng Chữ Hán (khó hơn nhưng nhớ gấp đôi chiều ngược lại).',
      'Chấp nhận cảm giác "hơi căng não khi cố nhớ" — đó chính là lúc não đang xây cơ bắp trí nhớ!',
    ],
    linkedResourceIds: ['anki-chinese', 'du-chinese', 'langbeats', 'migii-hsk'],
    linkedCategory: 'vocab',
    openSongStudio: true,
  },
  {
    id: 'hanzi-movie',
    pillar: 'MEMORY',
    icon: '🎬',
    badge: 'MÃ HÓA KÉP',
    evidenceLevel: 'GOLD',
    title: 'Dual-Coding & Visual Mnemonics (Mã Hóa Kép & Đóng Phim Chữ Hán)',
    subtitle: 'Ghép hình ảnh kỳ quái, không gian quen thuộc & âm thanh để khóa cứng chữ khó',
    researchCitation: 'Allan Paivio (1971, Dual-Coding Theory) • Atkinson (1975, Keyword Method) • Heisig / Mandarin Blueprint',
    empiricalResult:
      'Học thuyết Mã Hóa Kép chứng minh thông tin được lưu đồng thời ở cả kênh Ngôn từ (Verbal) và kênh Hình ảnh/Không gian (Visual-Spatial) có xác suất gợi nhớ cao gấp 2–3 lần so với học văn bản thuần túy.',
    retentionBoost: 'Nhớ 20–30 chữ Hán mới/ngày không cần chép phạt',
    bestFor: 'Ghi nhớ chữ Hán tượng hình/hội ý, từ vựng trừu tượng của mọi ngoại ngữ',
    brainScience:
      'Não người tiến hóa hàng triệu năm để nhớ địa điểm, khuôn mặt và câu chuyện giàu cảm xúc — không phải để nhớ các nét gạch rời rạc. Biến bộ thủ thành diễn viên/đạo cụ tạo ra đường dẫn ký ức tức thì.',
    steps: [
      'Tách chữ Hán thành 2–3 mảnh bộ thủ có nghĩa bằng HanziCraft / Dong Chinese (VD: 休 = người 亻 tựa gốc cây 木 → nghỉ ngơi).',
      'Dựng 1 cảnh phim ngắn 3 giây thật sống động hoặc hài hước nối các mảnh đó với nghĩa tiếng Việt.',
      'Nâng cao (Hanzi Movie Method): gán 4 thanh điệu vào 4 căn phòng quen thuộc trong nhà bạn để nhớ luôn thanh điệu.',
      'Với từ vựng tiếng Anh/Nhật/Trung trừu tượng, dùng tranh minh họa (Chineasy) hoặc liên tưởng từ khóa âm thanh (Keyword Method).',
    ],
    linkedResourceIds: ['chineasy', 'mandarin-blueprint', 'dong-chinese', 'hanzicraft'],
    linkedCategory: 'brainhack',
  },
  {
    id: 'interleaving-context',
    pillar: 'MEMORY',
    icon: '🔀',
    badge: 'NGỮ CẢNH THỰC',
    evidenceLevel: 'STRONG',
    title: 'Sentence Mining & Interleaving (Học Từ Trong Câu & Luyện Đan Xen)',
    subtitle: 'Đào cả câu hoàn chỉnh thay vì học bảng từ rời xếp cùng chủ đề dễ gây lẫn',
    researchCitation: 'Paul Nation (2000, Semantic Interference) • Rohrer & Taylor (2007) • Kornell & Bjork (2008)',
    empiricalResult:
      'Thực nghiệm của Tinkham (1993) & Nation (2000) chỉ ra học danh sách các từ quá giống nhau cùng lúc (VD: 10 màu sắc hoặc trái nghĩa trái/phải) làm chậm tốc độ nhớ 20%–35% do nhiễu ngữ nghĩa. Học theo câu ngữ cảnh & đan xen giúp vận dụng thực tế cao hơn 40%–60%.',
    retentionBoost: 'Nhớ luôn cách dùng từ + ngữ pháp tự nhiên 1 công đôi việc',
    bestFor: 'Vượt qua cảnh "biết nghĩa từng từ nhưng không biết ghép thành câu tự nhiên"',
    brainScience:
      'Từ vựng không tồn tại cô lập trong não mà nằm trong mạng lưới kết hợp (Collocations). Khi bạn học nguyên câu có đúng 1 từ mới (Sentence Mining i+1), não hấp thụ luôn cả giới từ, vị trí và sắc thái cảm xúc của từ đó.',
    steps: [
      'Khi gặp câu hay trong phim, bài hát hoặc truyện mà bạn hiểu hết trừ đúng 1 từ mới → lưu NGUYÊN CÂU đó (không tách mỗi từ lẻ).',
      'Tránh học 15 từ gần nghĩa trong cùng 1 buổi (VD: phân biệt 看/见/望/瞧 nên học rải rác trong ngữ cảnh thật).',
      'Luyện đan xen trong 1 tuần: xen kẽ nhiều chủ đề và tình huống để não học cách phân biệt lúc nào dùng mẫu câu nào.',
    ],
    linkedResourceIds: ['migaku', 'language-reactor', 'anki-chinese'],
    linkedCategory: 'brainhack',
  },

  // =========================================================================
  // TRỤ CỘT 2: HẤP THỤ NGÔN NGỮ TỰ NHIÊN (INPUT & ACQUISITION)
  // =========================================================================
  {
    id: 'comprehensible-input',
    pillar: 'INPUT',
    icon: '👂',
    badge: 'NỀN TẢNG SLA HIỆN ĐẠI',
    evidenceLevel: 'GOLD',
    title: 'Comprehensible Input — Giả Thuyết Đầu Vào i + 1',
    subtitle: 'Tiếp thu ngoại ngữ tự nhiên như trẻ nhỏ qua nội dung bạn hiểu sẵn 80–90%',
    researchCitation: 'GS. Stephen Krashen (1982, 1985 — Input Hypothesis) • Beniko Mason (Story-Listening Research)',
    empiricalResult:
      'Hàng trăm nghiên cứu thụ đắc ngôn ngữ thứ hai (SLA) xác nhận: người học tiếp xúc khối lượng lớn đầu vào hiểu được (i+1) phát triển trực giác ngữ pháp tự nhiên, nghe hiểu và tốc độ đọc vượt xa nhóm chỉ làm bài tập chia ngữ pháp truyền thống.',
    retentionBoost: 'Bỏ hẳn thói quen dịch ngầm sang tiếng Việt trong đầu',
    bestFor: 'Mọi giai đoạn từ số 0 đến nâng cao — cốt lõi để đạt cảm giác "tự nhiên"',
    brainScience:
      'Krashen phân biệt rõ "Học có ý thức" (Learning — nhớ luật ngữ pháp chậm chạp) và "Thụ đắc tự nhiên" (Acquisition — não tự rút quy luật ngầm). Thụ đắc chỉ kích hoạt khi nội dung đủ dễ để hiểu ý chính qua hình ảnh/ngữ cảnh và đủ thú vị để quên mất mình đang học.',
    steps: [
      'Chọn tài liệu ở ngưỡng i+1: bạn hiểu sẵn ~80% nội dung (Lazy Chinese, Little Fox, TeaTime Chinese, M Mandarin).',
      'Tập trung hoàn toàn vào Ý NGHĨA câu chuyện — đừng dừng lại phân tích ngữ pháp từng chữ nhỏ.',
      'Bỏ qua từ mới xuất hiện thoáng qua 1 lần; chỉ bấm tra nhanh những từ lặp lại nhiều lần gây khó hiểu mạch truyện.',
      'Tích lũy giờ tiếp xúc đều đặn (tối thiểu 20–30 phút/ngày) — khối lượng đầu vào quyết định độ tự nhiên của đầu ra.',
    ],
    linkedResourceIds: ['lazy-chinese', 'little-fox-chinese', 'teatime-chinese', 'm-mandarin'],
    linkedCategory: 'brainhack',
  },
  {
    id: 'extensive-reading',
    pillar: 'INPUT',
    icon: '📖',
    badge: 'CHỨNG MINH QUA 40 NĂM',
    evidenceLevel: 'GOLD',
    title: 'Extensive Reading & Narrow Reading (Đọc Mở Rộng & Đọc Hẹp 1 Chủ Đề)',
    subtitle: 'Đọc thật nhiều truyện phân cấp dễ (hiểu 95–98%) thay vì gặm 1 trang báo quá khó',
    researchCitation: 'Paul Nation (2015) • Day & Bamford (1998) • Krashen (2004, The Power of Reading) • Jeon & Day (2016 meta-analysis)',
    empiricalResult:
      'Phân tích tổng hợp 49 thực nghiệm (Jeon & Day, 2016) cho thấy Đọc Mở Rộng (Graded Readers) cải thiện mạnh mẽ đồng thời tốc độ đọc, vốn từ vựng thụ động, ngữ pháp và thậm chí cả kỹ năng viết mà không cần học thuộc lòng.',
    retentionBoost: 'Gặp lại 1 từ 8–12 lần tự nhiên → nhớ sâu không cần Flashcard',
    bestFor: 'Mở rộng vốn từ từ 1.000 → 5.000+ từ và luyện tốc độ đọc HSK 4–6',
    brainScience:
      'Để não tự đoán được nghĩa từ mới mà không đứt dòng mạch đọc, bạn cần hiểu sẵn 95%–98% số từ trong trang (tức mỗi 50 chữ chỉ có 1–2 từ mới). Với Narrow Reading (đọc 10 bài liên tiếp về 1 chủ đề bạn mê như công nghệ, ẩm thực, truyện trinh thám), bộ từ vựng chuyên biệt sẽ lặp lại dày đặc giúp bạn thuộc vèo vèo.',
    steps: [
      'Dùng Graded Readers phân đúng cấp độ (Du Chinese, The Chairman\'s Bao, My Chinese Reading, truyện tranh M Mandarin).',
      'Bật chế độ ẨN PINYIN để mắt đọc thẳng chữ Hán, chỉ chạm khi thực sự bị tắc.',
      'Áp dụng Narrow Reading: chọn 1 series truyện nhiều chương hoặc 1 chủ đề bạn cực thích trên Zhihu/Bilibili và đọc liền 1 tuần.',
      'Đọc để tận hưởng nội dung — nếu 1 bài có quá 5 từ mới/đoạn, hãy hạ xuống 1 cấp độ dễ hơn ngay!',
    ],
    linkedResourceIds: ['du-chinese', 'the-chairmans-bao', 'm-mandarin', 'my-chinese-reading'],
    linkedCategory: 'reading',
  },
  {
    id: 'song-earworm',
    pillar: 'INPUT',
    icon: '🎵',
    badge: 'THỰC NGHIỆM ĐH EDINBURGH',
    evidenceLevel: 'STRONG',
    title: 'Listen-and-Sing & Earworm Effect (Học Ngoại Ngữ Qua Giai Điệu & Bài Hát)',
    subtitle: 'Hát theo lời bài hát kích hoạt cả 2 bán cầu não giúp nhớ cụm từ nhanh vượt trội',
    researchCitation: 'Karen Ludke, Fernanda Ferreira & Katie Overy (2014, Memory & Cognition, Đại học Edinburgh)',
    empiricalResult:
      'Thí nghiệm có đối chứng tại ĐH Edinburgh (2014) cho thấy nhóm học cụm từ ngoại ngữ mới bằng cách nghe & hát theo giai điệu đạt điểm nhớ lại và phát âm CAO GẤP ĐÔI nhóm chỉ đọc lặp bình thường!',
    retentionBoost: 'Nhớ cụm từ & cảm xúc ngữ cảnh nhanh gấp ~2× học đọc chay',
    bestFor: 'Mọi ngoại ngữ — tạo dopamine, phá tan sự chán nản và thuộc cụm từ cực nhanh',
    brainScience:
      'Giai điệu và tiết tấu đóng vai trò "giàn giáo cấu trúc" (rhythmic scaffolding) giúp chia nhỏ chuỗi âm thanh dài thành cụm dễ nuốt, đồng thời kích hoạt vùng cảm xúc & hiệu ứng Earworm (giai điệu tự phát lại trong đầu suốt cả ngày).',
    steps: [
      'Bước 1: Nghe 1–2 lần ca khúc chậm, rõ lời để cảm nhận giai điệu (Phòng Hát & Học ngay tại đây hoặc Chintonic/LyricLantern).',
      'Bước 2: Đọc Chữ Hán + Pinyin tô màu thanh điệu + Nghĩa Việt từng câu để hiểu câu chuyện bài hát.',
      'Bước 3: Dùng tốc độ 0.75x và chế độ Lặp câu (Loop) hát nhẩm theo thành tiếng.',
      'Bước 4: Chuyển sang chế độ "Ẩn Pinyin" hoặc "Đục lỗ đoán chữ (Cloze Quiz)" để kiểm tra trí nhớ chủ động.',
    ],
    proWarning:
      'Lưu ý khoa học riêng cho tiếng Trung: Trong nhạc, cao độ giai điệu đôi khi làm biến đổi 4 thanh điệu gốc. Luôn kết hợp bấm loa 🔊 nghe giọng nói thường từng câu ngay trong Phòng Hát & Học để giữ chuẩn thanh điệu khi giao tiếp!',
    linkedResourceIds: ['chintonic-karaoke', 'lyriclantern', 'langbeats', 'yt-songs-pinyin-vi'],
    linkedCategory: 'music',
    openSongStudio: true,
  },
  {
    id: 'dual-sub-drama',
    pillar: 'INPUT',
    icon: '🍿',
    badge: 'META-ANALYSIS 2013',
    evidenceLevel: 'STRONG',
    title: 'Active Video Immersion & L2 Captions (Tắm Phim Có Phụ Đề Ngôn Ngữ Đích)',
    subtitle: 'Xem phim/vlog có phụ đề chữ Hán tương tác giúp tai tách âm bản xứ cực nhanh',
    researchCitation: 'Montero Perez et al. (2013, Language Learning Meta-Analysis) • Robert Vanderplank (1988, 2016)',
    empiricalResult:
      'Phân tích tổng hợp 18 nghiên cứu của Montero Perez (2013) khẳng định xem video có phụ đề NGÔN NGỮ ĐÍCH (L2 Captions) tạo ra bước tiến vượt trội về cả nghe hiểu và tiếp thu từ mới so với xem không phụ đề hoặc chỉ xem phụ đề tiếng mẹ đẻ (L1).',
    retentionBoost: 'Tai quen khẩu âm bản xứ + học khẩu ngữ đời thực không có trong sách',
    bestFor: 'Trung cấp trở lên hoặc người mới kết hợp Language Reactor / Language Player',
    brainScience:
      'Khi chỉ bật phụ đề tiếng Việt, não sẽ lười và đọc tiếng Việt bỏ qua âm thanh tiếng Trung. Ngược lại, phụ đề tiếng Trung (L2) buộc não khớp trực tiếp luồng âm thanh nhanh của diễn viên với từng từ cụ thể (Speech Segmentation).',
    steps: [
      'Cài Language Reactor (Chrome/Edge) cho Netflix/YouTube hoặc dùng Language Player / Yabla.',
      'Chế độ chuẩn: Hiện phụ đề Chữ Hán (L2), làm mờ phụ đề tiếng Việt/Anh và chỉ hiện khi rê chuột hoặc bấm nút.',
      'Chọn 1 trích đoạn 3–5 phút yêu thích, bật "Tự dừng cuối câu" (Auto-Pause) để nghe kỹ & nhại lại.',
      'Tập trung xem thể loại đời sống hiện đại (Slice-of-life, Vlog, Talkshow) trước khi xem phim cổ trang (nhiều cổ ngữ).',
    ],
    linkedResourceIds: ['language-reactor', 'language-player', 'yabla-chinese', 'bilibili'],
    linkedCategory: 'music',
  },

  // =========================================================================
  // TRỤ CỘT 3: LUYỆN NÓI, PHÁT ÂM & PHẢN XẠ ĐẦU RA (OUTPUT)
  // =========================================================================
  {
    id: 'shadowing-3speed',
    pillar: 'OUTPUT',
    icon: '🗣️',
    badge: 'THỰC NGHIỆM NHẬT BẢN',
    evidenceLevel: 'GOLD',
    title: 'Shadowing — Kỹ Thuật Nói Nhại Đuổi Sát Giọng Bản Xứ',
    subtitle: 'Nghe tới đâu bật miệng nhại đuổi sát sau 0.5 giây để rèn đồng thời Tai & Miệng',
    researchCitation: 'Yo Hamada (2016, Language Teaching Research) • Shuhei Kadota (2007) • GS. Alexander Arguelles',
    empiricalResult:
      'Các nghiên cứu thực nghiệm của Hamada (2016) & Kadota chứng minh luyện Shadowing chỉ 10–15 phút/ngày trong 4 tuần cải thiện đáng kể khả năng nghe bắt âm tốc độ cao (bottom-up listening) và độ trôi chảy phát âm rõ rệt.',
    retentionBoost: 'Mở rộng trí nhớ âm thanh & phá vỡ cảm giác người bản xứ nói quá nhanh',
    bestFor: 'Luyện nghe bắt âm, chỉnh ngữ điệu tự nhiên và phản xạ cơ miệng',
    brainScience:
      'Shadowing huấn luyện trực tiếp "Vòng lặp âm vị" (Phonological Loop) trong trí nhớ làm việc, ép hệ thống thính giác kết nối thẳng với hệ vận động phát âm mà không đi vòng qua bước dịch nghĩa chậm chạp.',
    steps: [
      'Chọn đoạn audio 30–60 giây đã hiểu rõ 90% nội dung (YouGlish, Speechling, TeaTime Chinese, Mandarin Corner).',
      'Vòng 1 (0.75x — có transcript): Đọc nhại đuổi sát sau người nói 0.5 giây, chú ý thanh điệu & ngắt nghỉ.',
      'Vòng 2 (1.0x — bỏ nhìn chữ): Bắt chước y hệt cảm xúc, độ nhấn và nhịp thở của người bản xứ.',
      'Vòng 3 (1.25x — Overspeed): Nghe & đuổi theo tốc độ nhanh 2 lượt rồi hạ về 1.0x — bạn sẽ thấy giọng gốc chậm rõ bất ngờ!',
    ],
    linkedResourceIds: ['youglish-chinese', 'speechling', 'teatime-chinese', 'mandarin-corner'],
    linkedCategory: 'speaking',
  },
  {
    id: 'chorusing-kjellin',
    pillar: 'OUTPUT',
    icon: '🎙️',
    badge: 'CHUẨN HÓA PHÁT ÂM',
    evidenceLevel: 'STRONG',
    title: 'Chorusing — Lặp Đồng Ca Chuẩn Hóa Thanh Điệu & Ngữ Điệu',
    subtitle: 'Nghe lặp 1 câu ngắn 20–30 lần và nói đè trùng khớp 100% lên giọng mẫu',
    researchCitation: 'TS. Olle Kjellin (1999, Accent Addition — Neuro-phonetic Prosody Training)',
    empiricalResult:
      'Nghiên cứu ngữ âm học thần kinh của TS. Kjellin chứng minh lặp đồng ca trên 1 câu chuẩn ngắn giúp người trưởng thành khắc phục "giọng ngoại lai cứng" và định hình ngữ điệu gần bản xứ nhanh hơn gấp nhiều lần việc giáo viên sửa lẻ từng lỗi.',
    retentionBoost: 'Sửa tận gốc lỗi thanh điệu & âm cong lưỡi nhờ trí nhớ cơ bắp',
    bestFor: 'Người mới muốn phát âm hay ngay từ đầu, hoặc người cũ muốn sửa giọng lơ lớ',
    brainScience:
      'Khi bạn nói đè song song lên cùng 1 câu lặp lại liên tục, não tự động dò sai lệch cao độ (pitch) giống như cách ca sĩ tự chỉnh giọng khi hát hòa âm — chuyển phát âm thành phản xạ cơ bắp tự động.',
    steps: [
      'Chọn ĐÚNG 1 câu ngắn tự nhiên dài 2–4 giây (trên Forvo, YouGlish, Speechling hoặc nút 🔁 Lặp câu trong Phòng Hát & Học).',
      'Bật lặp liên tục: 5 lần đầu chỉ nhắm mắt nghe kỹ đường đi lên xuống của 4 thanh điệu.',
      '15–20 lần tiếp theo: Nói đè đồng thời TRÙNG KHỚP NHỊP với giọng mẫu cho tới khi 2 giọng hòa làm một.',
      'Tự ghi âm 1 lần trên điện thoại hoặc Speechling rồi nghe đối chiếu ngay — bạn sẽ giật mình vì độ tiến bộ!',
    ],
    linkedResourceIds: ['speechling', 'yoyo-chinese-pinyin', 'forvo-chinese', 'youglish-chinese'],
    linkedCategory: 'speaking',
    openSongStudio: true,
  },
  {
    id: 'swain-output',
    pillar: 'OUTPUT',
    icon: '💬',
    badge: 'GIẢ THUYẾT ĐẦU RA',
    evidenceLevel: 'GOLD',
    title: 'Comprehensible Output & Self-Talk (Ép Bật Đầu Ra & Độc Thoại)',
    subtitle: 'Chủ động nói & viết mới phát hiện đúng lỗ hổng kiến thức mà nghe/đọc không bao giờ thấy',
    researchCitation: 'GS. Merrill Swain (1985, 1995 — Output Hypothesis, Đại học Toronto)',
    empiricalResult:
      'Nghiên cứu trên học sinh đắm chìm ngôn ngữ ở Canada của GS. Swain chỉ ra: học sinh nghe/đọc gần như bản xứ vẫn mắc nhiều lỗi ngữ pháp khi nói nếu thiếu đầu ra. Việc tự nói/viết kích hoạt "Chức năng nhận diện lỗ hổng" (Noticing Function) giúp tiến bộ nhảy vọt.',
    retentionBoost: 'Biến từ vựng thụ động (nhìn biết) thành chủ động (bật miệng nói được)',
    bestFor: 'Người hiểu nhiều nhưng khi cần nói/viết lại bị "đứng hình"',
    brainScience:
      'Khi nghe/đọc, bạn chỉ cần nắm vài từ khóa là đoán được nghĩa. Nhưng khi tự nói hoặc viết, não bắt buộc phải xử lý trọn vẹn cú pháp, lượng từ và chọn từ chính xác — ngay giây phút bạn "khựng lại vì thiếu từ", não lập tức ở trạng thái khao khát học nhất!',
    steps: [
      'Mỗi ngày dành 3 phút Độc thoại (Self-talk): khi tắm, pha cà phê hoặc đi đường, tự tường thuật mình đang làm gì bằng tiếng Trung.',
      'Gặp ý nào bị tắc không biết diễn đạt? Tra đúng 1 cụm đó trên Hanzii/Pleco rồi lặp lại nguyên câu 3 lần.',
      'Viết nhật ký siêu ngắn 3–5 câu mỗi tối bằng ngoại ngữ đang học (có thể kết hợp MindVault Alt+4!).',
      'Nâng cấp: vào Voice Room hoặc chat ngắn trên HelloTalk/Tandem nhờ người bản xứ sửa tự nhiên.',
    ],
    linkedResourceIds: ['hellotalk', 'hanzii', 'pleco'],
    linkedCategory: 'speaking',
  },
  {
    id: 'pimsleur-recall',
    pillar: 'OUTPUT',
    icon: '🎧',
    badge: 'PHẢN XẠ BẰNG TAI',
    evidenceLevel: 'STRONG',
    title: 'Graduated-Interval Oral Recall (Phản Xạ Hỏi–Đáp Ngắt Quãng Pimsleur)',
    subtitle: 'Luyện nghe tình huống → tự bật câu trả lời trong 3 giây theo nhịp 5s → 25s → 2p → 10p',
    researchCitation: 'TS. Paul Pimsleur (1967, A Memory Schedule — The Modern Language Journal)',
    empiricalResult:
      'Lịch trình gợi nhớ miệng ngắt quãng của TS. Pimsleur chứng minh người học hoàn toàn không cần nhìn sách vẫn có thể làm chủ 500 từ cốt lõi + phát âm chuẩn và bật phản xạ hội thoại tức thì chỉ qua luyện tai & miệng.',
    retentionBoost: 'Phá bỏ thói quen "phải nhìn chữ mới nói được"',
    bestFor: 'Luyện lúc di chuyển, đi bộ, dọn nhà — rèn phản xạ bật câu tự động',
    brainScience:
      'Kết hợp đồng thời 4 nguyên tắc: Học qua thính giác trước (Auditory-first), Dự đoán phản hồi (Anticipation), Từ vựng lõi tần suất cao và Nhắc lại ngắt quãng ngắn ngay trong buổi học.',
    steps: [
      'Khi nghe hội thoại/podcast (Speechling, Mandarin Corner, TeaTime), bấm DỪNG sau mỗi câu hỏi của nhân vật và tự trả lời to trong 3 giây.',
      'Dùng thẻ Anki kiểu Audio-only (mặt trước phát âm thanh hoặc câu hỏi tiếng Việt → bạn phải nói to tiếng Trung trước khi lật thẻ).',
      'Tập trung cực sâu vào 500–800 từ tần suất cao nhất trước — chúng chiếm tới ~75% mọi hội thoại đời thường!',
    ],
    linkedResourceIds: ['speechling', 'mandarin-corner', 'anki-chinese'],
    linkedCategory: 'listening',
  },

  // =========================================================================
  // TRỤ CỘT 4: HỆ THỐNG HÓA & PHƯƠNG PHÁP ĐẶC THÙ CHỮ HÁN (SYSTEM)
  // =========================================================================
  {
    id: 'four-strands-nation',
    pillar: 'SYSTEM',
    icon: '⚖️',
    badge: 'KHUNG CHUẨN THẾ KỶ 21',
    evidenceLevel: 'GOLD',
    title: 'Four Strands — Quy Tắc Cân Bằng 4 Trụ Cột (25% × 4) Của Paul Nation',
    subtitle: 'Bản đồ phân bổ thời gian khoa học nhất tránh học lệch (đọc giỏi mà không nói được)',
    researchCitation: 'GS. Paul Nation (2007, Innovation in Language Learning and Teaching — Victoria University)',
    empiricalResult:
      'Tổng hợp hơn 50 năm nghiên cứu thực nghiệm học ngoại ngữ, GS. Paul Nation chứng minh chương trình học đạt hiệu suất cao nhất khi chia đều tổng thời gian thành đúng 4 phần 25% — đặc biệt là nhánh thứ 4 (Luyện Trôi Chảy) mà 90% người tự học thường bỏ quên!',
    retentionBoost: 'Tiến bộ đồng đều cả 4 kỹ năng Nghe – Nói – Đọc – Viết, không bị chững trình',
    bestFor: 'Xây dựng lịch tự học dài hạn cho tiếng Trung, tiếng Anh hoặc bất kỳ ngôn ngữ nào',
    brainScience:
      'Mỗi nhánh kích hoạt 1 mạch thần kinh khác nhau: Input tạo dữ liệu, Output tạo kết nối sản xuất, Học chủ đích sửa lỗi chính xác, và Luyện trôi chảy (Fluency) tăng tốc độ xử lý myelin giúp ngôn ngữ trở nên tự động.',
    steps: [
      '25% Đầu vào tập trung ý nghĩa (Meaning-focused Input): Đọc truyện phân cấp, nghe Podcast/Nhạc/Phim hiểu 80–95%.',
      '25% Đầu ra tập trung truyền đạt (Meaning-focused Output): Nói chuyện, độc thoại, viết nhật ký diễn đạt ý thật của bạn.',
      '25% Học sâu chủ đích (Language-focused Learning): Ôn Anki, tra ngữ pháp AllSet Wiki, luyện phát âm 4 thanh điệu.',
      '25% Luyện độ trôi chảy (Fluency Development — BÍ QUYẾT BỊ QUÊN!): Đọc lại/nghe lại/nói lại tài liệu CỰC DỄ (0% từ mới) nhưng ở tốc độ nhanh hơn (VD: kỹ thuật 4-3-2 phút kể cùng 1 câu chuyện rút ngắn dần thời gian)!',
    ],
    linkedResourceIds: ['du-chinese', 'allset-grammar-wiki', 'speechling', 'anki-chinese'],
    linkedCategory: 'reading',
  },
  {
    id: 'tone-color',
    pillar: 'SYSTEM',
    icon: '🧩',
    badge: 'ĐẶC THÙ CHỮ HÁN',
    evidenceLevel: 'STRONG',
    title: 'Giải Phẫu Chữ Hình Thanh (80% Chữ Hán) & Tô Màu 4 Thanh Điệu',
    subtitle: 'Nhìn bộ chỉ ý + bộ chỉ âm kết hợp mã hóa 4 màu thanh điệu để đoán chữ siêu tốc',
    researchCitation: 'Zhou (1978) • Shu, Chen, Anderson, Wu & Xuan (2003, Child Development) • Dummitt (2008, Tone Colors)',
    empiricalResult:
      'Nghiên cứu ngôn ngữ học cho thấy hơn 80% chữ Hán hiện đại là chữ Hình Thanh (1 nửa chỉ nghĩa + 1 nửa gợi âm đọc). Kết hợp nhận diện bộ thủ hình thanh với mã hóa 4 màu thanh điệu giảm hơn 60% lỗi nhầm lẫn chữ và thanh.',
    retentionBoost: 'Học 1 chữ gốc suy ra được cả họ 5–10 chữ liên quan',
    bestFor: 'Tăng tốc học chữ Hán từ HSK 2 lên HSK 5–6 mà không bị choáng ngợp',
    brainScience:
      'Vỏ não thị giác nhận diện mẫu hình lặp lại (pattern recognition) và màu sắc nhanh hơn nhiều so với ghi nhớ ngẫu nhiên. Ví dụ từ chữ 青 (qīng): 清 (nước trong), 晴 (trời nắng), 请 (lời nói → mời), 情 (trái tim → tình cảm) đều mang âm qīng/qíng/qǐng!',
    steps: [
      'Mỗi khi gặp chữ Hán mới, dành 5 giây tra trên HanziCraft hoặc Dong Chinese xem đâu là bộ chỉ Nghĩa, đâu là bộ chỉ Âm.',
      'Học theo "gia đình chữ" (Character Families) chung bộ chỉ âm thay vì học rời rạc.',
      'Thống nhất 1 bảng màu 4 thanh điệu ở mọi công cụ bạn dùng: Phòng Hát & Học (tích hợp sẵn), Pleco Tone Colors, Zhongwen Popup & Language Player.',
    ],
    linkedResourceIds: ['hanzicraft', 'dong-chinese', 'zhongwen-popup', 'pleco'],
    linkedCategory: 'dictionary',
    openSongStudio: true,
  },

  // =========================================================================
  // TRỤ CỘT 5: TÂM LÝ HỌC HÀNH VI, GIẤC NGỦ & ĐƯỜNG DÀI (HABIT)
  // =========================================================================
  {
    id: 'sleep-consolidation',
    pillar: 'HABIT',
    icon: '🌙',
    badge: 'KHOA HỌC GIẤC NGỦ',
    evidenceLevel: 'GOLD',
    title: 'Sleep Consolidation — Củng Cố Từ Vựng Qua Giấc Ngủ Sâu',
    subtitle: 'Ôn nhẹ 15 phút ngay trước khi ngủ giúp não tự "phát lại & ghi đĩa cứng" cả đêm',
    researchCitation: 'Gais, Lucas & Born (2006, Learning & Memory) • Schreiner & Rasch (2015, Cerebral Cortex) • Matthew Walker',
    empiricalResult:
      'Thực nghiệm của Gais (2006) & Schreiner (2015) trên người học từ vựng ngoại ngữ chứng minh: nhóm ôn từ vựng trước khi đi ngủ nhớ cao hơn đáng kể so với nhóm ôn buổi sáng (bị thông tin cả ngày chen ngang), vì giấc ngủ sâu SWS trực tiếp tái phát và củng cố từ mới.',
    retentionBoost: 'Tăng 20%–40% tỷ lệ giữ từ vựng mới hoàn toàn "miễn phí" lúc ngủ',
    bestFor: 'Mọi người học bận rộn — tận dụng 15 phút trước ngủ thay vì lướt mạng',
    brainScience:
      'Ban ngày, từ vựng mới chỉ được lưu tạm ở vùng Hải mã (Hippocampus — dung lượng nhỏ, dễ bị ghi đè). Khi bạn ngủ sâu 7–8 tiếng, não thực hiện quá trình chuyển dữ liệu (Systems Consolidation) sang Vỏ não mới (Neocortex) để lưu vĩnh viễn.',
    steps: [
      '15–20 phút trước khi tắt đèn ngủ: KHÔNG lướt video ngắn rác — thay bằng ôn 15 thẻ Anki, đọc 1 truyện ngắn Du Chinese hoặc đọc nhẩm 1 bài hát.',
      'Đọc/nghe xong là đi ngủ ngay để tránh thông tin mới chen vào làm nhiễu (Retroactive Interference).',
      'Ngủ đủ 7–8 tiếng (kết hợp Máy Tính Chu Kỳ Giấc Ngủ 90p bên Alt+3!) — thức khuya học nhồi nhét phá hủy chính quá trình lưu trí nhớ của đêm đó.',
    ],
    linkedResourceIds: ['du-chinese', 'anki-chinese', 'teatime-chinese'],
    linkedCategory: 'reading',
  },
  {
    id: 'feynman-affective-habit',
    pillar: 'HABIT',
    icon: '🧭',
    badge: 'TÂM LÝ HỌC ĐƯỜNG DÀI',
    evidenceLevel: 'STRONG',
    title: 'Hạ Bộ Lọc Cảm Xúc (Low Affective Filter), Feynman & Habit Stacking',
    subtitle: 'Giữ não vui vẻ không áp lực, giải thích lại bằng lời mình & ghép học vào thói quen nhỏ',
    researchCitation: 'Stephen Krashen (Affective Filter Hypothesis) • Richard Feynman • BJ Fogg (Tiny Habits) & James Clear',
    empiricalResult:
      'Nghiên cứu tâm lý học giáo dục & SLA chỉ ra yếu tố dự báo thành công lớn nhất không phải IQ mà là tính bền bỉ đường dài: giữ lo âu thấp (Low Affective Filter) + thói quen siêu nhỏ hằng ngày tạo ra hiệu ứng lãi kép đánh bại mọi đợt học dồn.',
    retentionBoost: 'Duy trì chuỗi học nhiều năm không bị kiệt sức hay bỏ ngang',
    bestFor: 'Người hay bị bùng nổ học 3 ngày rồi bỏ 2 tuần vì đặt mục tiêu quá nặng',
    brainScience:
      'Khi bạn căng thẳng, sợ nói sai hoặc thấy chán, hạch hạnh nhân (Amygdala) kích hoạt "Bộ lọc cảm xúc" chặn đứng quá trình thụ đắc ngôn ngữ. Ngược lại, dùng kỹ thuật Feynman (tự giải thích lại 1 điểm ngữ pháp khó như đang dạy trẻ con) + game/nhạc giúp dopamine duy trì đều đặn.',
    steps: [
      'Hạ ngưỡng tối thiểu xuống mức "không thể lười nổi": mỗi ngày chỉ cam kết tối thiểu 10 phút (1 bài hát hoặc 10 thẻ Anki). Hứng lên thì học thêm, mệt thì đúng 10 phút vẫn tính hoàn thành!',
      'Habit Stacking: gắn ngoại ngữ vào việc bạn CHẮC CHẮN làm mỗi ngày (pha cà phê → nghe 5p podcast; tắm → độc thoại 3p; chờ cơm → chơi 5p mini-game Ninchanese/Games to Learn Chinese).',
      'Áp dụng Kỹ thuật Feynman khi gặp ngữ pháp khó (VD: câu chữ 把, 被, 了): tự viết giải thích thật ngắn gọn bằng tiếng Việt kèm 2 ví dụ đời thật của riêng mình.',
    ],
    linkedResourceIds: ['ninchanese', 'games-learn-chinese', 'allset-grammar-wiki', 'chinese-boost-grammar'],
    linkedCategory: 'brainhack',
  },
];

export const HUAYU_CURATED_SONGS: HuayuSongItem[] = [
  {
    id: 'song-yueliang',
    titleHanzi: '月亮代表我的心',
    titlePinyin: 'Yuèliàng Dàibiǎo Wǒ de Xīn',
    titleVi: 'Ánh Trăng Nói Hộ Lòng Tôi',
    artist: 'Đặng Lệ Quân (邓丽君)',
    level: 'beginner',
    bpmFeel: 'Chậm rãi • Rõ từng chữ',
    moodTags: ['Kinh điển', 'HSK 1-2', 'Dễ hát nhất'],
    youtubeUrl: 'https://www.youtube.com/results?search_query=%E6%9C%88%E4%BA%AE%E4%BB%A3%E8%A1%A8%E6%88%91%E7%9A%84%E5%BF%83+pinyin+lyrics',
    whyGreat:
      'Bài hát "quốc dân" số 1 cho người mới học tiếng Trung! Tốc độ cực chậm, phát âm chuẩn mực, từ vựng lặp đi lặp lại toàn từ cốt lõi HSK 1–2 (问, 爱, 深, 月亮, 代表, 心, 轻轻, 吻...).',
    lines: [
      {
        hanzi: '你问我爱你有多深，我爱你有几分？',
        pinyin: 'Nǐ wèn wǒ ài nǐ yǒu duō shēn, wǒ ài nǐ yǒu jǐ fēn?',
        meaning: 'Em hỏi anh yêu em sâu đậm đến nhường nào, yêu em được mấy phần?',
        clozeTarget: '多深',
      },
      {
        hanzi: '我的情也真，我的爱也真，',
        pinyin: 'Wǒ de qíng yě zhēn, wǒ de ài yě zhēn,',
        meaning: 'Tình của anh cũng thật, yêu thương của anh cũng chân thành,',
        clozeTarget: '真',
      },
      {
        hanzi: '月亮代表我的心。',
        pinyin: 'Yuèliàng dàibiǎo wǒ de xīn.',
        meaning: 'Ánh trăng kia chính là đại diện cho trái tim anh.',
        clozeTarget: '代表',
      },
      {
        hanzi: '你问我爱你有多深，我爱你有几分？',
        pinyin: 'Nǐ wèn wǒ ài nǐ yǒu duō shēn, wǒ ài nǐ yǒu jǐ fēn?',
        meaning: 'Em hỏi anh yêu em sâu bao nhiêu, tình yêu này mấy phần?',
        clozeTarget: '几分',
      },
      {
        hanzi: '我的情不移，我的爱不变，',
        pinyin: 'Wǒ de qíng bù yí, wǒ de ài bù biàn,',
        meaning: 'Tình anh không dời đổi, yêu thương chẳng đổi thay,',
        clozeTarget: '不变',
      },
      {
        hanzi: '月亮代表我的心。',
        pinyin: 'Yuèliàng dàibiǎo wǒ de xīn.',
        meaning: 'Ánh trăng nói hộ tấm lòng anh.',
        clozeTarget: '月亮',
      },
      {
        hanzi: '轻轻的一个吻，已经打动我的心，',
        pinyin: 'Qīngqīng de yī gè wěn, yǐjīng dǎdòng wǒ de xīn,',
        meaning: 'Một nụ hôn thật khẽ đã làm rung động trái tim anh,',
        clozeTarget: '打动',
      },
      {
        hanzi: '深深的一段情，叫我思念到如今。',
        pinyin: 'Shēnshēn de yī duàn qíng, jiào wǒ sīniàn dào rújīn.',
        meaning: 'Một đoạn tình sâu nặng khiến anh nhung nhớ mãi đến tận hôm nay.',
        clozeTarget: '思念',
      },
      {
        hanzi: '你去想一想，你去看一看，',
        pinyin: 'Nǐ qù xiǎng yī xiǎng, nǐ qù kàn yī kàn,',
        meaning: 'Em hãy thử nghĩ xem, em hãy thử nhìn xem,',
        clozeTarget: '想一想',
      },
      {
        hanzi: '月亮代表我的心。',
        pinyin: 'Yuèliàng dàibiǎo wǒ de xīn.',
        meaning: 'Vầng trăng sáng kia thay lời trái tim anh.',
        clozeTarget: '我的心',
      },
    ],
    vocab: [
      { hanzi: '月亮', pinyin: 'yuèliàng', meaning: 'Mặt trăng, ánh trăng' },
      { hanzi: '代表', pinyin: 'dàibiǎo', meaning: 'Đại diện, thay mặt cho' },
      { hanzi: '多深', pinyin: 'duō shēn', meaning: 'Sâu đến mức nào' },
      { hanzi: '不变', pinyin: 'bù biàn', meaning: 'Không thay đổi' },
      { hanzi: '轻轻地', pinyin: 'qīngqīng de', meaning: 'Nhẹ nhàng, khe khẽ' },
      { hanzi: '打动', pinyin: 'dǎdòng', meaning: 'Làm rung động, cảm động' },
      { hanzi: '思念', pinyin: 'sīniàn', meaning: 'Nhớ nhung, tưởng nhớ' },
      { hanzi: '如今', pinyin: 'rújīn', meaning: 'Đến tận ngày nay, bây giờ' },
    ],
  },
  {
    id: 'song-tianmimi',
    titleHanzi: '甜蜜蜜',
    titlePinyin: 'Tián Mì Mì',
    titleVi: 'Ngọt Ngào',
    artist: 'Đặng Lệ Quân (邓丽君)',
    level: 'beginner',
    bpmFeel: 'Vui tươi • Điệp khúc gây nghiện',
    moodTags: ['HSK 1-2', 'Ngọt ngào', 'Cấu trúc 在哪里'],
    youtubeUrl: 'https://www.youtube.com/results?search_query=%E7%94%9C%E8%9C%9C%E8%9C%9C+pinyin+lyrics',
    whyGreat:
      'Thuộc lòng bài này là bạn thuộc luôn toàn bộ mẫu câu hỏi địa điểm/thời gian "在哪里见过你" (Đã gặp bạn ở đâu?), "笑得多甜蜜" (Cười ngọt ngào biết bao) và trợ từ bổ ngữ trình độ 得!',
    lines: [
      {
        hanzi: '甜蜜蜜，你笑得甜蜜蜜，',
        pinyin: 'Tián mì mì, nǐ xiào de tián mì mì,',
        meaning: 'Ngọt ngào ơi là ngọt, em cười thật ngọt ngào,',
        clozeTarget: '笑得',
      },
      {
        hanzi: '好像花儿开在春风里，开在春风里。',
        pinyin: 'Hǎoxiàng huār kāi zài chūnfēng lǐ, kāi zài chūnfēng lǐ.',
        meaning: 'Tựa như đóa hoa nở rộ trong làn gió xuân.',
        clozeTarget: '好像',
      },
      {
        hanzi: '在哪里，在哪里见过你？',
        pinyin: 'Zài nǎlǐ, zài nǎlǐ jiànguò nǐ?',
        meaning: 'Ở nơi đâu, ta đã từng gặp em ở nơi đâu rồi nhỉ?',
        clozeTarget: '见过',
      },
      {
        hanzi: '你的笑容这样熟悉，我一时想不起。',
        pinyin: 'Nǐ de xiàoróng zhèyàng shúxī, wǒ yīshí xiǎng bù qǐ.',
        meaning: 'Nụ cười của em quen thuộc đến thế, mà nhất thời anh chưa nhớ ra.',
        clozeTarget: '熟悉',
      },
      {
        hanzi: '啊，在梦里！',
        pinyin: 'À, zài mèng lǐ!',
        meaning: 'À, là ở trong giấc mơ!',
        clozeTarget: '梦里',
      },
      {
        hanzi: '梦里梦里见过你，甜蜜笑得多甜蜜。',
        pinyin: 'Mèng lǐ mèng lǐ jiànguò nǐ, tiánmì xiào de duō tiánmì.',
        meaning: 'Trong mơ đã từng gặp em rồi, nụ cười ngọt ngào biết bao.',
        clozeTarget: '甜蜜',
      },
      {
        hanzi: '是你，是你，梦见的就是你！',
        pinyin: 'Shì nǐ, shì nǐ, mèngjiàn de jiùshì nǐ!',
        meaning: 'Chính là em, người anh mơ thấy chính là em!',
        clozeTarget: '梦见',
      },
    ],
    vocab: [
      { hanzi: '甜蜜', pinyin: 'tiánmì', meaning: 'Ngọt ngào, dịu ngọt' },
      { hanzi: '好像', pinyin: 'hǎoxiàng', meaning: 'Dường như, giống như' },
      { hanzi: '春风', pinyin: 'chūnfēng', meaning: 'Gió xuân' },
      { hanzi: '见过', pinyin: 'jiànguò', meaning: 'Đã từng gặp qua' },
      { hanzi: '笑容', pinyin: 'xiàoróng', meaning: 'Nụ cười, gương mặt tươi cười' },
      { hanzi: '熟悉', pinyin: 'shúxī', meaning: 'Quen thuộc' },
      { hanzi: '想不起', pinyin: 'xiǎng bù qǐ', meaning: 'Không nhớ nổi ra' },
      { hanzi: '梦见', pinyin: 'mèngjiàn', meaning: 'Mơ thấy' },
    ],
  },
  {
    id: 'song-laoshu-aidami',
    titleHanzi: '老鼠爱大米',
    titlePinyin: 'Lǎoshǔ Ài Dàmǐ',
    titleVi: 'Chuột Yêu Gạo',
    artist: 'Dương Thần Cương (杨臣刚)',
    level: 'beginner',
    bpmFeel: 'Nhịp vừa • Quen tai người Việt',
    moodTags: ['Huyền thoại 8x-9x', 'HSK 2', 'Mẫu câu điều kiện'],
    youtubeUrl: 'https://www.youtube.com/results?search_query=%E8%80%81%E9%BC%A0%E7%88%B1%E5%A4%A7%E7%B1%B3+pinyin+lyrics',
    whyGreat:
      'Giai điệu mà hầu như người Việt nào cũng từng nghe qua! Cực đỉnh để nhớ cấu trúc ngữ pháp đời sống: 不管...都... (Cho dù... đều...), 只要...就... (Chỉ cần... là...), 像...一样 (Giống như...).',
    lines: [
      {
        hanzi: '我听见你的声音，有种特别的感觉，',
        pinyin: 'Wǒ tīngjiàn nǐ de shēngyīn, yǒu zhǒng tèbié de gǎnjué,',
        meaning: 'Anh nghe thấy giọng nói của em, có một cảm giác thật đặc biệt,',
        clozeTarget: '特别',
      },
      {
        hanzi: '让我不断想，不敢再忘记你。',
        pinyin: 'Ràng wǒ bùduàn xiǎng, bù gǎn zài wàngjì nǐ.',
        meaning: 'Khiến anh không ngừng nghĩ đến, chẳng dám quên em nữa.',
        clozeTarget: '忘记',
      },
      {
        hanzi: '我记得有一个人，永远留在我心中，',
        pinyin: 'Wǒ jìde yǒu yī gè rén, yǒngyuǎn liú zài wǒ xīnzhōng,',
        meaning: 'Anh nhớ có một người mãi mãi ở lại trong trái tim anh,',
        clozeTarget: '永远',
      },
      {
        hanzi: '哪怕只能够这样的想你。',
        pinyin: 'Nǎpà zhǐ nénggòu zhèyàng de xiǎng nǐ.',
        meaning: 'Dẫu cho chỉ có thể lặng lẽ nhớ em như thế này thôi.',
        clozeTarget: '哪怕',
      },
      {
        hanzi: '如果真的有一天，爱情理想会实现，',
        pinyin: 'Rúguǒ zhēnde yǒu yī tiān, àiqíng lǐxiǎng huì shíxiàn,',
        meaning: 'Nếu thật sự có một ngày, lý tưởng tình yêu thành hiện thực,',
        clozeTarget: '实现',
      },
      {
        hanzi: '我会加倍努力好好对你，永远不改变。',
        pinyin: 'Wǒ huì jiābèi nǔlì hǎohāo duì nǐ, yǒngyuǎn bù gǎibiàn.',
        meaning: 'Anh sẽ nỗ lực gấp bội để đối xử thật tốt với em, mãi không đổi thay.',
        clozeTarget: '努力',
      },
      {
        hanzi: '不管路有多么远，一定会让它实现，',
        pinyin: 'Bùguǎn lù yǒu duōme yuǎn, yīdìng huì ràng tā shíxiàn,',
        meaning: 'Cho dù đường có xa đến đâu, nhất định sẽ biến nó thành sự thật,',
        clozeTarget: '不管',
      },
      {
        hanzi: '我爱你，爱着你，就像老鼠爱大米！',
        pinyin: 'Wǒ ài nǐ, ài zhe nǐ, jiù xiàng lǎoshǔ ài dàmǐ!',
        meaning: 'Anh yêu em, cứ yêu em mãi, giống như chuột yêu gạo vậy!',
        clozeTarget: '老鼠爱大米',
      },
    ],
    vocab: [
      { hanzi: '声音', pinyin: 'shēngyīn', meaning: 'Âm thanh, giọng nói' },
      { hanzi: '感觉', pinyin: 'gǎnjué', meaning: 'Cảm giác' },
      { hanzi: '不断', pinyin: 'bùduàn', meaning: 'Không ngừng, liên tục' },
      { hanzi: '永远', pinyin: 'yǒngyuǎn', meaning: 'Mãi mãi, vĩnh viễn' },
      { hanzi: '实现', pinyin: 'shíxiàn', meaning: 'Thực hiện, trở thành hiện thực' },
      { hanzi: '加倍努力', pinyin: 'jiābèi nǔlì', meaning: 'Nỗ lực gấp bội' },
      { hanzi: '不管', pinyin: 'bùguǎn', meaning: 'Cho dù, bất kể' },
      { hanzi: '老鼠 / 大米', pinyin: 'lǎoshǔ / dàmǐ', meaning: 'Con chuột / Hạt gạo' },
    ],
  },
  {
    id: 'song-tonghua',
    titleHanzi: '童话',
    titlePinyin: 'Tónghuà',
    titleVi: 'Đồng Thoại',
    artist: 'Quang Lương (光良)',
    level: 'intermediate',
    bpmFeel: 'Ballad Piano • Cảm xúc sâu',
    moodTags: ['HSK 2-3', 'Quốc dân', 'Điệp khúc dễ thuộc'],
    youtubeUrl: 'https://www.youtube.com/results?search_query=%E5%85%89%E8%89%AF+%E7%AB%A5%E8%AF%9D+pinyin+lyrics',
    whyGreat:
      'Đoạn điệp khúc "我要变成童话里，你爱的那个天使" là siêu phẩm luyện câu phức, bổ ngữ và từ vựng giàu cảm xúc (忘记, 害怕, 愿意, 变成, 幸福, 相信, 结局).',
    lines: [
      {
        hanzi: '忘了有多久，再没听到你，',
        pinyin: 'Wàng le yǒu duō jiǔ, zài méi tīng dào nǐ,',
        meaning: 'Quên mất đã bao lâu rồi, chẳng còn nghe thấy em,',
        clozeTarget: '多久',
      },
      {
        hanzi: '对我说你最爱的故事。',
        pinyin: 'Duì wǒ shuō nǐ zuì ài de gùshi.',
        meaning: 'Kể cho anh nghe câu chuyện em yêu thích nhất.',
        clozeTarget: '故事',
      },
      {
        hanzi: '我想了很久，我开始慌了，',
        pinyin: 'Wǒ xiǎng le hěn jiǔ, wǒ kāishǐ huāng le,',
        meaning: 'Anh đã suy nghĩ rất lâu, rồi bắt đầu hoảng loạn,',
        clozeTarget: '开始',
      },
      {
        hanzi: '是不是我又做错了什么？',
        pinyin: 'Shì bù shì wǒ yòu zuò cuò le shénme?',
        meaning: 'Có phải anh lại làm sai điều gì nữa rồi không?',
        clozeTarget: '做错',
      },
      {
        hanzi: '你哭着对我说，童话里都是骗人的，',
        pinyin: 'Nǐ kū zhe duì wǒ shuō, tónghuà lǐ dōu shì piàn rén de,',
        meaning: 'Em vừa khóc vừa nói với anh, trong cổ tích toàn là chuyện lừa dối,',
        clozeTarget: '骗人',
      },
      {
        hanzi: '我愿变成童话里，你爱的那个天使，',
        pinyin: 'Wǒ yuàn biànchéng tónghuà lǐ, nǐ ài de nàge tiānshǐ,',
        meaning: 'Anh nguyện hóa thành thiên sứ em yêu trong câu chuyện cổ tích ấy,',
        clozeTarget: '天使',
      },
      {
        hanzi: '张开双手变成翅膀守护你。',
        pinyin: 'Zhāngkāi shuāngshǒu biànchéng chìbǎng shǒuhù nǐ.',
        meaning: 'Giang rộng đôi tay hóa thành đôi cánh che chở cho em.',
        clozeTarget: '守护',
      },
      {
        hanzi: '你要相信，相信我们会像童话故事里，',
        pinyin: 'Nǐ yào xiāngxìn, xiāngxìn wǒmen huì xiàng tónghuà gùshi lǐ,',
        meaning: 'Em hãy tin nhé, tin rằng chúng ta sẽ giống như trong truyện cổ tích,',
        clozeTarget: '相信',
      },
      {
        hanzi: '幸福和快乐是结局。',
        pinyin: 'Xìngfú hé kuàilè shì jiéjú.',
        meaning: 'Hạnh phúc và niềm vui chính là cái kết cuối cùng.',
        clozeTarget: '结局',
      },
    ],
    vocab: [
      { hanzi: '童话', pinyin: 'tónghuà', meaning: 'Truyện cổ tích, đồng thoại' },
      { hanzi: '故事', pinyin: 'gùshi', meaning: 'Câu chuyện' },
      { hanzi: '骗人', pinyin: 'piàn rén', meaning: 'Lừa người, dối gạt' },
      { hanzi: '变成', pinyin: 'biànchéng', meaning: 'Biến thành, trở thành' },
      { hanzi: '天使', pinyin: 'tiānshǐ', meaning: 'Thiên sứ' },
      { hanzi: '翅膀', pinyin: 'chìbǎng', meaning: 'Đôi cánh' },
      { hanzi: '守护', pinyin: 'shǒuhù', meaning: 'Bảo vệ, che chở' },
      { hanzi: '结局', pinyin: 'jiéjú', meaning: 'Kết cục, cái kết' },
    ],
  },
  {
    id: 'song-xiaoxingyun',
    titleHanzi: '小幸运',
    titlePinyin: 'Xiǎo Xìngyùn',
    titleVi: 'May Mắn Nhỏ Nhoi',
    artist: 'Điền Phức Chân (田馥甄 Hebe)',
    level: 'intermediate',
    bpmFeel: 'Nhạc thanh xuân • Giàu cảm xúc',
    moodTags: ['HSK 3', 'Thanh xuân', 'OST Thời Đại Thiếu Nữ'],
    youtubeUrl: 'https://www.youtube.com/results?search_query=%E5%B0%8F%E5%B9%B8%E8%BF%90+pinyin+lyrics',
    whyGreat:
      'Kho từ vựng thanh xuân siêu đẹp và cực kỳ dùng nhiều trong đời sống: 青春 (thanh xuân), 幸运 (may mắn), 遇见 (gặp gỡ), 原来 (hóa ra), 勇敢 (dũng cảm), 决定 (quyết định).',
    lines: [
      {
        hanzi: '我听见雨滴落在青青草地，',
        pinyin: 'Wǒ tīngjiàn yǔdī luò zài qīngqīng cǎodì,',
        meaning: 'Em nghe thấy giọt mưa rơi trên thảm cỏ xanh mướt,',
        clozeTarget: '雨滴',
      },
      {
        hanzi: '我听见远方下课钟声响起，',
        pinyin: 'Wǒ tīngjiàn yuǎnfāng xiàkè zhōngshēng xiǎngqǐ,',
        meaning: 'Em nghe thấy tiếng chuông tan học vang lên từ phương xa,',
        clozeTarget: '下课',
      },
      {
        hanzi: '可是我没有听见你的声音，认真呼唤我姓名。',
        pinyin: 'Kěshì wǒ méiyǒu tīngjiàn nǐ de shēngyīn, rènzhēn hūhuàn wǒ xìngmíng.',
        meaning: 'Nhưng em chẳng nghe thấy giọng anh chân thành gọi tên em.',
        clozeTarget: '认真',
      },
      {
        hanzi: '原来你是我最想留住的幸运，',
        pinyin: 'Yuánlái nǐ shì wǒ zuì xiǎng liúzhù de xìngyùn,',
        meaning: 'Hóa ra anh chính là điều may mắn em muốn giữ lại nhất,',
        clozeTarget: '原来',
      },
      {
        hanzi: '原来我们和爱情曾经靠得那么近。',
        pinyin: 'Yuánlái wǒmen hé àiqíng céngjīng kào de nàme jìn.',
        meaning: 'Hóa ra chúng ta và tình yêu từng ở gần nhau đến thế.',
        clozeTarget: '曾经',
      },
      {
        hanzi: '与你相遇，好幸运！',
        pinyin: 'Yǔ nǐ xiāngyù, hǎo xìngyùn!',
        meaning: 'Được gặp gỡ anh, thật sự quá may mắn!',
        clozeTarget: '相遇',
      },
      {
        hanzi: '可我也失去为你泪流满面的权利，',
        pinyin: 'Kě wǒ yě shīqù wèi nǐ lèi liú mǎnmiàn de quánlì,',
        meaning: 'Nhưng em cũng đánh mất quyền được rơi lệ vì anh rồi,',
        clozeTarget: '失去',
      },
      {
        hanzi: '但愿在我看不到的天际，你张开了双翼，',
        pinyin: 'Dànyuàn zài wǒ kàn bù dào de tiānjì, nǐ zhāngkāi le shuāngyì,',
        meaning: 'Chỉ mong ở chân trời em chẳng thể thấy, anh đã dang rộng đôi cánh,',
        clozeTarget: '但愿',
      },
      {
        hanzi: '遇见你的注定，她会有多幸运。',
        pinyin: 'Yùjiàn nǐ de zhùdìng, tā huì yǒu duō xìngyùn.',
        meaning: 'Gặp được định mệnh của anh, cô ấy hẳn sẽ may mắn biết bao.',
        clozeTarget: '注定',
      },
    ],
    vocab: [
      { hanzi: '幸运', pinyin: 'xìngyùn', meaning: 'May mắn' },
      { hanzi: '原来', pinyin: 'yuánlái', meaning: 'Hóa ra, vốn dĩ' },
      { hanzi: '留住', pinyin: 'liúzhù', meaning: 'Giữ lại, níu giữ' },
      { hanzi: '曾经', pinyin: 'céngjīng', meaning: 'Đã từng' },
      { hanzi: '相遇', pinyin: 'xiāngyù', meaning: 'Gặp gỡ nhau' },
      { hanzi: '失去', pinyin: 'shīqù', meaning: 'Đánh mất' },
      { hanzi: '但愿', pinyin: 'dànyuàn', meaning: 'Chỉ mong, ước gì' },
      { hanzi: '注定', pinyin: 'zhùdìng', meaning: 'Định mệnh, số phận an bài' },
    ],
  },
  {
    id: 'song-qifengle',
    titleHanzi: '起风了',
    titlePinyin: 'Qǐ Fēng Le',
    titleVi: 'Gió Nổi Rồi',
    artist: 'Mãi Lạt Tiêu Dã Dụng Khoán (买辣椒也用券)',
    level: 'advanced',
    bpmFeel: 'Sâu lắng → Bùng nổ • Siêu viral',
    moodTags: ['HSK 3-4', 'Viral TikTok/FB', 'Mỹ từ đẹp'],
    youtubeUrl: 'https://www.youtube.com/results?search_query=%E8%B5%B7%E9%A3%8E%E4%BA%86+pinyin+lyrics',
    whyGreat:
      'Một trong những bài hát Hoa ngữ viral nhất trên Facebook & TikTok! Lời văn siêu giàu hình ảnh, nâng cấp vốn từ HSK 4–5 cực nhanh: 岁月 (năm tháng), 勇敢 (dũng cảm), 翻涌 (cuộn trào), 青春 (thanh xuân).',
    lines: [
      {
        hanzi: '这一路上走走停停，顺着少年漂流的痕迹，',
        pinyin: 'Zhè yī lù shàng zǒuzǒu tíngtíng, shùn zhe shàonián piāoliú de hénjì,',
        meaning: 'Trên chặng đường này đi đi dừng dừng, lần theo dấu vết tuổi thiếu niên trôi dạt,',
        clozeTarget: '痕迹',
      },
      {
        hanzi: '迈出车站的前一刻，竟有些犹豫。',
        pinyin: 'Mài chū chēzhàn de qián yī kè, jìng yǒuxiē yóuyù.',
        meaning: 'Khoảnh khắc ngay trước khi bước ra khỏi nhà ga, lại thoáng chút do dự.',
        clozeTarget: '犹豫',
      },
      {
        hanzi: '不禁笑这近乡情怯，仍无可避免，',
        pinyin: 'Bùjīn xiào zhè jìn xiāng qíng qiè, réng wúkě bìmiǎn,',
        meaning: 'Bất giác bật cười nỗi hồi hộp khi gần quê nhà, vẫn chẳng thể tránh khỏi,',
        clozeTarget: '避免',
      },
      {
        hanzi: '而长野的天，依旧那么暖，风吹起了从前。',
        pinyin: 'Ér Chángyě de tiān, yījiù nàme nuǎn, fēng chuī qǐ le cóngqián.',
        meaning: 'Còn bầu trời Trường Dã vẫn ấm áp như xưa, gió thổi ùa về ngày cũ.',
        clozeTarget: '从前',
      },
      {
        hanzi: '我曾难自拔于世界之大，也沉溺于其中梦话，',
        pinyin: 'Wǒ céng nán zìbá yú shìjiè zhī dà, yě chénnì yú qízhōng mènghuà,',
        meaning: 'Tôi từng khó dứt ra khỏi thế giới rộng lớn, cũng từng đắm chìm trong mộng mơ nơi ấy,',
        clozeTarget: '世界',
      },
      {
        hanzi: '不得真假，不做挣扎，不惧笑话。',
        pinyin: 'Bù dé zhēnjiǎ, bù zuò zhēngzhá, bù jù xiàohua.',
        meaning: 'Chẳng màng thật giả, chẳng còn giằng co, chẳng sợ người đời chê cười.',
        clozeTarget: '挣扎',
      },
      {
        hanzi: '我曾将青春翻涌成她，也曾指尖弹出盛夏，',
        pinyin: 'Wǒ céng jiāng qīngchūn fānyǒng chéng tā, yě céng zhǐjiān tán chū shèngxià,',
        meaning: 'Tôi từng dệt cả thanh xuân cuộn trào thành bóng hình ấy, từng gảy lên mùa hạ rực rỡ đầu ngón tay,',
        clozeTarget: '青春',
      },
      {
        hanzi: '心之所动，且就随缘去吧！',
        pinyin: 'Xīn zhī suǒ dòng, qiě jiù suíyuán qù ba!',
        meaning: 'Lòng đã rung động rồi, thôi thì cứ thuận theo duyên đi thôi!',
        clozeTarget: '随缘',
      },
    ],
    vocab: [
      { hanzi: '起风了', pinyin: 'qǐ fēng le', meaning: 'Gió nổi lên rồi' },
      { hanzi: '犹豫', pinyin: 'yóuyù', meaning: 'Do dự, chần chừ' },
      { hanzi: '依旧', pinyin: 'yījiù', meaning: 'Vẫn như cũ, vẫn vậy' },
      { hanzi: '从前', pinyin: 'cóngqián', meaning: 'Trước kia, ngày xưa' },
      { hanzi: '沉溺', pinyin: 'chénnì', meaning: 'Đắm chìm, say mê' },
      { hanzi: '挣扎', pinyin: 'zhēngzhá', meaning: 'Vùng vẫy, giằng co' },
      { hanzi: '青春', pinyin: 'qīngchūn', meaning: 'Tuổi thanh xuân' },
      { hanzi: '随缘', pinyin: 'suíyuán', meaning: 'Tùy duyên, thuận theo tự nhiên' },
    ],
  },
];
