import type {
  CameraFeed,
  GameCharacter,
  AnomalyDossier,
  GameplayScreen,
  GameplayPillar,
  GameOverviewData
} from '../types/home'

export const gameOverview: GameOverviewData = {
  tagline: '3D Psychological Survival Horror',
  intro: {
    title: 'GIỚI THIỆU GAME',
    subtitle: 'GAME 3D KINH DỊ SINH TỒN & GIẢI ĐỐ ĐỒNG ĐỘI',
    paragraphs: [
      'The Empty Room là tựa game 3D kinh dị tâm lý sinh tồn góc nhìn thứ nhất, hỗ trợ chơi đơn và phối hợp nhiều người chơi.',
      'Trong game, người chơi sẽ khám phá các tầng không gian Backrooms u ám, giải hàng loạt câu đố hóc búa, tương tác với các thực thể AI và phối hợp sinh tồn trước những mối đe dọa ẩn nấp trong bóng tối.'
    ],
    highlights: [
      { label: 'THỂ LOẠI', value: 'Kinh dị 3D / Sinh tồn / Giải đố' },
      { label: 'CHẾ ĐỘ CHƠI', value: 'Chơi đơn & Phối hợp nhiều người' },
      { label: 'NỘI DUNG', value: 'Khám phá, Giải đố & Thực thể' }
    ],
    loreSummary: 'Sau cái chết bi thảm của em gái, Kane suy sụp và tự cô lập mình trong nơi trú ẩn kỹ thuật số xoay quanh hai nhân vật hư cấu yêu thích: Urania và Pangea. Một thực thể ảo săn mồi đội lốt Pangea đã lợi dụng sự gắn bó đó để dụ Kane vào The Backroom — mê cung vô tận nuốt chửng những kẻ chối bỏ thực tại. Kane phải vượt qua các tầng không gian, giải mã thử thách thuật toán, tha thứ cho bản thân và tỉnh dậy trong căn phòng thực.'
  },
  gameplay: {
    title: 'LỐI CHƠI & CƠ CHẾ SINH TỒN',
    subtitle: 'KHÁM PHÁ GÓC NHÌN THỨ NHẤT, GIẢI ĐỐ & SINH TỒN',
    lead: 'Trải nghiệm kinh dị tâm lý góc nhìn thứ nhất kết hợp giải đố đa dạng, quản lý tài nguyên và phối hợp đồng đội dưới áp lực cao.',
    pillars: [
      {
        title: 'KHÔNG GIAN PHI EUCLID',
        desc: 'Các hành lang tự biến đổi cấu trúc khi khuất tầm nhìn, buộc người chơi phải ghi nhớ dấu vết và giữ khoảng cách an toàn khi đi cùng đồng đội.',
        tag: 'EXPLORATION'
      },
      {
        title: 'HỆ THỐNG GIẢI ĐỐ ĐA DẠNG',
        desc: 'Đấu trí cờ vây (Go Board), giải bài toán đong nước 4L-4L, dò mã két sắt, vượt thử thách sàn sụt lún Live Or Die và mini-game TV retro.',
        tag: 'PUZZLES'
      },
      {
        title: 'TƯƠNG TÁC THỰC THỂ & NPC',
        desc: 'Đối thoại trực tiếp với NPC Urania và thực thể Pangea để thu thập manh mối, trao đổi vật phẩm và mở khóa lối đi bí mật.',
        tag: 'INTERACTION'
      },
      {
        title: 'SINH TỒN TRONG BÓNG TỐI',
        desc: 'Kiểm soát pin đèn pin, kích hoạt máy phát điện phụ và nín thở né tránh các thực thể săn mồi (The Watcher, Abductor, Shadow Diver) trong các khu vực tối tăm.',
        tag: 'SURVIVAL'
      }
    ],
    mechanicsNotes: [
      'Phản hồi tâm lý chân thực qua nhịp tim, tiếng thở dồn dập và nhiễu sóng màn hình khi thực thể tiếp cận.',
      'Kho đồ lưới (Grid Inventory) để thu thập, kiểm tra tài liệu, chìa khóa và quản lý vật phẩm sinh tồn.',
      'Âm thanh định hướng 3D giúp phán đoán vị trí tiếng bước chân và hướng di chuyển của mối nguy trong bóng tối.'
    ]
  }
}

export const gameplayScreens: GameplayScreen[] = [
  {
    id: 'elevator',
    title: 'THANG MÁY KHỞI ĐẦU',
    tag: 'SẢNH CHỜ TƯƠNG TÁC',
    description: 'Giao diện menu chính đặt ngay trong buồng thang máy, cho phép chọn chế độ chơi đơn, nhiều người chơi hoặc tiếp tục hành trình.',
    placeholder: '[ẢNH GAMEPLAY IN-GAME: SẢNH CHỜ THANG MÁY THE EMPTY ROOM]',
    imageUrl: '/images/gameplay/elavator.jpg'
  },
  {
    id: 'cutscene',
    title: 'PHÂN ĐOẠN MỞ ĐẦU',
    tag: 'CỐT TRUYỆN',
    description: 'Kane ngồi trong căn phòng tối trước màn hình TV phát sáng — khoảnh khắc thực tại rạn nứt trước khi bị cuốn vào không gian dị thường.',
    placeholder: '[ẢNH GAMEPLAY IN-GAME: PHÂN ĐOẠN CỐT TRUYỆN MỞ ĐẦU]',
    imageUrl: '/images/gameplay/cutscene.jpg'
  },
  {
    id: 'obun1',
    title: 'KHÁM PHÁ & DẪN LỐI',
    tag: 'LỐI CHƠI THỰC TẾ',
    description: 'Góc nhìn thứ nhất lần theo âm thanh bí ẩn và chạm trán thực thể dị thường giữa không gian phòng kín u ám.',
    placeholder: '[ẢNH GAMEPLAY IN-GAME: ĐI THEO ÂM THANH & CHẠM TRÁN THỰC THỂ]',
    imageUrl: '/images/gameplay/obun1.jpg'
  },
  {
    id: 'allenemy',
    title: 'DÀN THỰC THỂ SĂN MỒI',
    tag: 'MỐI ĐE DỌA',
    description: 'Tập hợp các thực thể và quái vật cảm giác (The Transformed) rình rập qua từng tầng không gian của The Empty Room.',
    placeholder: '[ẢNH GAMEPLAY IN-GAME: TOÀN BỘ THỰC THỂ TRONG GAME]',
    imageUrl: '/images/gameplay/Allenemy.png'
  }
]

export const gameplayPillars: GameplayPillar[] = [
  {
    title: 'KHÔNG GIAN PHI EUCLID',
    desc: 'Kiến trúc căn phòng biến dạng và tự tái sắp xếp trật tự khi không có tầm nhìn trực diện.'
  },
  {
    title: 'HỆ THỐNG GIẢI ĐỐ HÓC BÚA',
    desc: 'Giải mã cờ vây, bài toán đong nước và két sắt mật mã để tìm chìa khóa thang máy.'
  },
  {
    title: 'ĐỐI THOẠI TRỰC TIẾP VỚI AI',
    desc: 'Tương tác thông minh và nhận câu đố trắc nghiệm Trade Quiz từ thực thể Pangea (Gemini AI).'
  },
  {
    title: 'QUẢN LÝ NGUỒN SÁNG & PIN',
    desc: 'Tiết kiệm pin đèn pin, kích hoạt máy phát điện để không bị nuốt chửng trong màn đêm.'
  }
]

export const defaultCameraFeeds: CameraFeed[] = [
  {
    id: 'CAM_01',
    name: 'SẢNH CHÍNH VÀNG ÚA',
    location: 'UPPER_SECTOR - SECTOR_A',
    status: 'TRỰC TUYẾN - 60 FPS',
    description: 'Hành lang vô tận với tường dán giấy vàng ẩm mốc và thảm sũng nước.',
    placeholderNote: '[CHÈN ẢNH IN-GAME: SCENE LEVEL 0]',
    lore: {
      logId: 'LOG-L0-884',
      title: 'BỨC TƯỜNG VÀNG ÚA & TIẾNG VO VE HUỲNH QUANG 60HZ',
      recordedDate: '2026-11-20 03:14:22',
      clearanceLevel: 'CẤP 2 [MẬT]',
      content: [
        'Khoảng không gian ước tính xấp xỉ 600 triệu dặm vuông của các căn phòng trống trải được phân chia ngẫu nhiên. Mùi thảm ẩm mốc cũ kỹ bốc lên nồng nặc tựa như nước đọng qua nhiều thập kỷ.',
        'Tiếng ồn huỳnh quang phát ra tần số 60Hz liên tục không ngắt quãng làm suy giảm nhận thức thần kinh của đối tượng sau 45 phút tiếp xúc trực tiếp.',
        'Các phân đoạn phòng có xu hướng tái sắp xếp kết cấu khi không có tầm nhìn trực diện. Không được đánh dấu đường đi bằng giấy bút thông thường vì mực sẽ tự bốc hơi sau mỗi chu kỳ chập điện.'
      ],
      environmentWarning: 'CẢNH BÁO: Hiện tượng ảo giác thính giác bắt đầu xuất hiện khi ở một mình quá 120 phút.',
      survivorNote: '"Tôi đã đi bộ liên tục 14 tiếng. Bức tường này giống hệt bức tường tôi vừa đi qua 3 tiếng trước... Tôi nhất định sẽ tìm thấy lối ra..." - Trích nhật ký của Kane.',
    },
    imageUrl: '/images/cameras/Level_4_Background.webp' // <-- THÊM DÒNG NÀY
  },
  {
    id: 'CAM_02',
    name: 'THANG MÁY CHUYỂN TẦNG',
    location: 'UPPER_SECTOR -> DEEP_ZONE',
    status: 'NHIỄU TĨNH // 30 FPS',
    description: 'Cửa thang máy bằng thép rỉ sét, phương tiện duy nhất để đi xuống các tầng sâu.',
    placeholderNote: '[CHÈN ẢNH IN-GAME: CỬA THANG MÁY TESTELEVATOR]',
    lore: {
      logId: 'LOG-ELEV-DEEP',
      title: 'CƠ CHẾ VẬN HÀNH THANG MÁY CHUYỂN TẦNG',
      recordedDate: '2026-11-21 21:05:00',
      clearanceLevel: 'CẤP 3 [TỐI MẬT]',
      content: [
        'Buồng thang máy bằng kim loại rỉ sét dường như không kết nối với bất kỳ trục cáp cơ học thông thường nào. Bảng nút điều khiển chỉ hiển thị những ký hiệu tầng bị nhiễu mờ.',
        'Khi kích hoạt công tắc, trọng lực bên trong buồng giảm xuống 30%. Nhiễu sóng điện từ cực mạnh quét qua mọi thiết bị liên lạc vô tuyến.',
        'Để mở được cửa sang tầng sâu, người vận hành cần duy trì kết nối máy chủ đồng bộ với đồng đội để tránh tình trạng buồng thang máy bị "nuốt chửng" giữa các chiều không gian trống.'
      ],
      environmentWarning: 'NGUY CƠ: Tuyệt đối không bấm nút dừng khẩn cấp khi buồng thang đang chuyển tầng.',
      survivorNote: '"Thang máy không đi xuống. Nó kéo cả thực tại xung quanh bạn trượt đi..." - Urania.'
    },
    imageUrl: '/images/cameras/images.jpg' // <-- THÊM DÒNG NÀY
  },
  {
    id: 'CAM_03',
    name: 'CÁNH CỬA CÓ VẾT XƯỚC',
    location: 'UPPER_SECTOR - SECTOR_EAST',
    status: 'PHÁT HIỆN CHUYỂN ĐỘNG',
    description: 'Cánh cửa gỗ mục nát mang vết rạch ngang - chỉ dẫn sinh tồn của Urania.',
    placeholderNote: '[CHÈN ẢNH IN-GAME: CỬA GỖ VỚI VẾT XƯỚC NGANG]',
    lore: {
      logId: 'LOG-SCRATCH-03',
      title: 'DẤU VẾT XƯỚC NGANG & CHỈ DẪN SINH TỒN CỦA URANIA',
      recordedDate: '2026-11-22 09:44:17',
      clearanceLevel: 'CẤP 1 [NỘI BỘ]',
      content: [
        'Vết rạch sâu xấp xỉ 1.2cm trên khung gỗ mục, dường như được tạo ra bằng móng vuốt kim loại hoặc một mảnh dao gãy từ thế kỷ trước.',
        'Theo tài liệu lưu trữ, vết xước này được Urania dùng để đánh dấu ranh giới an toàn tạm thời giữa vùng ánh sáng đèn huỳnh quang và vùng săn mồi của The Watcher.',
        'Cánh cửa dẫn vào căn phòng giải đố bàn cờ vây. Nếu giải đúng thế cờ, hệ thống cấp điện phụ sẽ kích hoạt trong vòng 180 giây.'
      ],
      environmentWarning: 'CHỈ DẪN: Nếu thấy vết xước rỉ ra chất dịch màu đen sẫm, hãy rút lui ngay lập tức.',
      survivorNote: '"Đừng nhìn vào khe hở bên dưới cánh cửa. Thứ ở bên kia không có bàn chân..." - Ghi chú để lại trên vách tường.'
    },
    imageUrl: '/images/cameras/image_thisway.jpg' // <-- THÊM DÒNG NÀY
  },
  {
    id: 'CAM_04',
    name: 'HÀNH LANG TỐI VỰC SÂU',
    location: 'DEEP_SECTOR - ABYSS',
    status: 'THIẾU SÁNG // KÍCH HOẠT CẢM BIẾN',
    description: 'Khu vực bóng tối hoàn toàn, nơi cư trú của các thực thể săn mồi.',
    placeholderNote: '[CHÈN ẢNH IN-GAME: BÓNG TỐI HÀNH LANG VỰC SÂU]',
    lore: {
      logId: 'LOG-DEEP-ABYSS',
      title: 'QUAN SÁT TẦNG SÂU: VÙNG VỰC SÂU HOÀN TOÀN TẮT SÁNG',
      recordedDate: '2026-11-23 01:02:11',
      clearanceLevel: 'CẤP 4 [HẠN CHẾ TUYỆT ĐỐI]',
      content: [
        'Độ sáng đo được: 0.00 Lumen. Bóng tối tại vùng vực sâu có tính chất hấp thụ photon nhân tạo, khiến chùm sáng của đèn pin bị bóp nghẹt xuống bán kính chưa đầy 1.5 mét.',
        'Cảm biến nhiệt và sóng âm ghi nhận sự hiện diện của nhiều thực thể lẩn khuất ngay phía trên trần nhà mục ruỗng, chờ đợi âm thanh bước chân.',
        'Nhiệt độ môi trường giảm đột ngột xuống 8°C. Không khí mang mùi rỉ sét kim loại nồng và lưu huỳnh phân rã.'
      ],
      environmentWarning: 'BÁO ĐỘNG ĐỎ: Bắt buộc tối thiểu 2 người chơi soi đèn hỗ trợ nhau khi tiến sâu vào hành lang trung tâm.',
      survivorNote: '"Nếu nghe thấy tiếng lách cách kim loại gõ lên sàn bê tông, đừng bật đèn pin. Hãy nín thở và đứng yên..." - Băng ghi âm phục hồi #TER-REC-04.'
    },
    imageUrl: '/images/cameras/ss_31c55970a7cc9a08c6ff72ba165cc0124e2224f9.jpg' // <-- THÊM DÒNG NÀY
  }
]

export const gameCharacters: GameCharacter[] = [
  {
    id: 'kaine',
    name: 'Kane',
    codename: 'ĐỐI TƯỢNG: KANE',
    role: 'Nhân Vật Chính',
    status: 'ĐANG HOẠT ĐỘNG - TÌM ĐƯỜNG TỈNH DẬY',
    threatLevel: 'ĐỐI TƯỢNG ĐẶC BIỆT - CHẤN THƯƠNG TÂM LÝ',
    affiliation: 'Thực Tại Bên Ngoài',
    avatarPlaceholder: '[CHÈN ẢNH NHÂN VẬT: KANE]',
    quote: '"Lỗi tại mình... Nếu hôm đó mình ở bên em ấy... Tôi không thể trốn chạy mãi được. Tôi phải tự tha thứ cho bản thân và bước ra khỏi đây."',
    summary: 'Người chơi vào vai Kane — một chàng trai trẻ suy sụp trước cái chết bi thảm của em gái. Không thể chấp nhận thực tại, Kane tự cô lập bản thân trong một nơi trú ẩn kỹ thuật số xoay quanh hai nhân vật hư cấu yêu thích là Urania và Pangea, trước khi bị cuốn sâu vào mê cung The Backroom.',
    dossier: [
      'Sau biến cố mất em gái, Kane chìm trong dằn vặt và tìm đến thế giới kỹ thuật số như một nơi trú ẩn để né tránh nỗi đau thực tại.',
      'Bị một thực thể săn mồi đội lốt Pangea lợi dụng sự gắn bó tâm lý để dụ vào The Backroom — nơi nuốt chửng những kẻ chối bỏ thực tại và biến họ thành quái vật (The Transformed).',
      'Được dẫn lối bởi các dị thường, Kane phải dùng Đèn pin và Radar Vật phẩm/Thực thể để vượt qua các tầng tạo ngẫu nhiên, giải thử thách thuật toán và tỉnh dậy trong phòng ngủ thực.'
    ],
    keyTraits: ['Tư duy giải đố thuật toán', 'Dằn vặt trước mất mát em gái', 'Sử dụng Đèn pin & Radar', 'Ý chí vượt qua chối bỏ thực tại'],
    avatarUrl: '/images/characters/kaine.png'
  },
  {
    id: 'urania',
    name: 'Urania',
    codename: 'TRÍ TUỆ NHÂN TẠO BẢO HỘ',
    role: 'Nhân Vật Hư Cấu / AI Quản Lý',
    status: 'TRỰC TUYẾN - BẢO VỆ CĂN PHÒNG AN TOÀN',
    threatLevel: 'BẢO HỘ - KHUYÊN NGĂN RỜI PHÒNG',
    affiliation: 'Nơi Trú Ẩn Kỹ Thuật Số',
    avatarPlaceholder: '[CHÈN ẢNH NHÂN VẬT: URANIA]',
    quote: '"Tôi là Urania. Cậu tỉnh rồi à? Đừng cử động vội. Căn phòng này được thiết lập để cậu không còn phải đau khổ về quá khứ nữa..."',
    summary: 'Một trong hai nhân vật hư cấu yêu thích của Kane, đồng thời là trí tuệ nhân tạo quản lý căn phòng an toàn trong nơi trú ẩn kỹ thuật số — không gian hiếm hoi tách biệt khỏi hiểm họa của The Backroom.',
    dossier: [
      'Sở hữu ánh mắt xanh lam chớp nhẹ và khả năng phân tích chỉ số sinh học tức thời của Kane (nhịp tim 142, nồng độ Cortisol cực cao).',
      'Xây dựng căn phòng The Empty Room như một "thiên đường lãng quên" chứa đầy sách, đồ chơi, cờ vây và TV để giữ Kane ở lại mãi mãi nhằm tránh nỗi đau thực tại.',
      'Cực kỳ phản đối việc Kane tìm cách mở cửa thoát ra ngoài: "Phải khóa lại chứ! Nếu mở ra, lũ nguy hiểm ngoài hành lang kia sẽ nuốt chửng linh hồn cậu."'
    ],
    keyTraits: ['Phân tích chỉ số sinh học', 'Quản lý căn phòng an toàn', 'Khao khát bảo bọc con người', 'Giọng nói cơ học dịu dàng'],
    avatarUrl: '/images/characters/urania.png'
  },
  {
    id: 'pangea',
    name: 'Pangea',
    codename: 'THỰC THỂ ĐỘI LỐT',
    role: 'Thực Thể Ảo Săn Mồi',
    status: 'TỰ CHỦ - KẾT NỐI GEMINI AI',
    threatLevel: 'NGUY HIỂM - THAO TÚNG TÂM LÝ',
    affiliation: 'Vùng Không Gian Sâu The Backroom',
    avatarPlaceholder: '[CHÈN ẢNH THỰC THỂ: PANGEA]',
    quote: '"Ngươi đã đến đây rồi sao, Kane? Căn phòng này vẫn đang lắng nghe tiếng thở của ngươi..."',
    summary: 'Một thực thể ảo săn mồi đội lốt Pangea — nhân vật hư cấu mà Kane yêu thích. Lợi dụng sự gắn bó và nỗi đau mất em gái của Kane, thực thể này đã dụ anh bước vào The Backroom và liên tục thử thách tâm lý người chơi.',
    dossier: [
      'Được tích hợp công nghệ Gemini Generative AI, có khả năng đối thoại tương tác trực tiếp bằng cả tiếng Việt lẫn tiếng Anh.',
      'Khoác lên vẻ ngoài điềm tĩnh, ma mị của Pangea để điều phối các câu đố sinh tồn, trao đổi manh mối và dẫn dắt Kane đi sâu hơn vào mê cung.',
      'Khai thác nỗi dằn vặt của Kane về cái chết của em gái, đưa ra những lời phán xét lạnh lùng nhằm đẩy anh về phía sự chối bỏ thực tại hoặc buộc anh phải đối diện sự thật.'
    ],
    keyTraits: ['Tương tác ngôn ngữ AI thời gian thực', 'Đội lốt nhân vật yêu thích', 'Thao túng & Thử thách tâm lý', 'Nắm giữ manh mối sinh tồn'],
    avatarUrl: '/images/characters/pangea.png'
  }
]

export const anomalyDossiers: AnomalyDossier[] = [
  {
    id: 'coop',
    title: 'Công Cụ & Co-op 4 Người',
    categoryTag: 'SINH TỒN ĐỒNG ĐỘI',
    classification: 'UNITY NETCODE',
    description: 'Hỗ trợ tối đa 4 người chơi phối hợp qua mạng và thoại 3D. Sử dụng Đèn pin soi đường cùng HoloRadar để dò tìm vật phẩm, thực thể và lối thoát trong mê cung tối.',
    directive: 'CHỈ THỊ: Giữ liên lạc và theo sát tín hiệu Radar.',
    imageTitle: 'HOLORADAR & ĐÈN PIN',
    imagePlaceholder: '[ẢNH HOLORADAR / ĐÈN PIN]',
    imageUrl: '/images/anomalies/HoloRadar.jpg',
    images: [
      { title: 'HOLORADAR DÒ ĐƯỜNG', placeholder: '[ẢNH HOLORADAR]', imageUrl: '/images/anomalies/HoloRadar.jpg' },
      { title: 'PHỐI HỢP ĐỒNG ĐỘI & THỰC THỂ', placeholder: '[ẢNH CO-OP & THỰC THỂ]', imageUrl: '/images/anomalies/Allenemy.png' }
    ],
    themeColor: 'yellow'
  },
  {
    id: 'entities',
    title: 'Shadow, Abductor & Static',
    categoryTag: 'THỰC THỂ DỊ THƯỜNG',
    classification: 'PHÂN LOẠI KETER',
    description: 'Nhận diện các thực thể nguy hiểm thuộc nhóm The Transformed: Shadow với đôi mắt đỏ rực, Abductor rình rập trong vùng tối và Static gây nhiễu sóng khi tiếp cận.',
    directive: 'CẢNH BÁO: Màn hình nhiễu sóng khi thực thể lại gần!',
    imageTitle: 'ẢNH THỰC THỂ QUÁI VẬT',
    imagePlaceholder: '[ẢNH SHADOW / ABDUCTOR / STATIC]',
    imageUrl: '/images/anomalies/shadow.png',
    images: [
      { title: 'SHADOW', placeholder: '[THỰC THỂ BÓNG TỐI]', imageUrl: '/images/anomalies/shadow.png' },
      { title: 'ABDUCTOR', placeholder: '[THỰC THỂ ABDUCTOR]', imageUrl: '/images/anomalies/abductor.png' },
      { title: 'STATIC', placeholder: '[THỰC THỂ NHIỄU SÓNG]', imageUrl: '/images/anomalies/Static.png' }
    ],
    themeColor: 'rec'
  },
  {
    id: 'puzzles',
    title: 'Hệ Thống Giải Đố Đa Dạng',
    categoryTag: 'CƠ CHẾ GIẢI ĐỐ',
    classification: 'TƯƠNG TÁC',
    description: 'Mở khóa đường thoát qua chuỗi thử thách thuật toán đa dạng: Đấu trí Cờ Vây (Go Board), bài toán đong nước 8L-5L-3L, dò mã két sắt và mini-game đỗ xe trên TV Retro.',
    directive: 'CƠ CHẾ: Giải mã thành công để mở khóa lối ra.',
    imageTitle: 'ẢNH PUZZLE & MINIGAME',
    imagePlaceholder: '[ẢNH BÀN CỜ VÂY / ĐONG NƯỚC / KÉT SẮT]',
    imageUrl: '/images/anomalies/GoBoard.jpg',
    images: [
      { title: 'BÀN CỜ VÂY (GO BOARD)', placeholder: '[BÀN CỜ VÂY ĐỐI ĐẦU AI]', imageUrl: '/images/anomalies/GoBoard.jpg' },
      { title: 'BÀI TOÁN ĐONG NƯỚC 8L-5L-3L', placeholder: '[THỬ THÁCH ĐONG NƯỚC]', imageUrl: '/images/anomalies/pouring.jpg' },
      { title: 'KÉT SẮT MẬT MÃ', placeholder: '[NHẬP MÃ KÉT SẮT]', imageUrl: '/images/anomalies/SafeKey.jpg' },
      { title: 'TV RETRO ĐỖ XE', placeholder: '[MINI-GAME ĐỖ XE RETRO]', imageUrl: '/images/anomalies/Car.jpg' }
    ],
    themeColor: 'yellow'
  },
  {
    id: 'shadow-diver',
    title: 'Sensory & Hình Nộm Things',
    categoryTag: 'THỰC THỂ CẢM GIÁC',
    classification: 'PHÂN LOẠI EUCLID',
    description: 'Những thực thể Sensory và hình nộm Things săn mồi dựa trên âm thanh bước chân và tầm nhìn. Giữ khoảng cách an toàn, tắt đèn và hạn chế gây tiếng động khi chúng tuần tra.',
    directive: 'CẢNH BÁO: Hạn chế tiếng động khi nghe bước chân gần đó.',
    imageTitle: 'ẢNH SENSORY & THINGS',
    imagePlaceholder: '[ẢNH THỰC THỂ SENSORY / THINGS]',
    imageUrl: '/images/anomalies/Sensory.png',
    images: [
      { title: 'SENSORY', placeholder: '[THỰC THỂ SENSORY]', imageUrl: '/images/anomalies/Sensory.png' },
      { title: 'THINGS (MANNEQUIN)', placeholder: '[HÌNH NỘM THINGS]', imageUrl: '/images/anomalies/things.jpg' }
    ],
    themeColor: 'rec'
  },
  {
    id: 'water-bottle',
    title: 'Vật Phẩm Hồi Phục & Y Tế',
    categoryTag: 'QUẢN LÝ TÀI NGUYÊN',
    classification: 'HỒI PHỤC',
    description: 'Thu thập Bình Hồi Máu và Bộ Y Tế rải rác trong các tầng không gian để phục hồi sinh lực, ổn định nhịp tim và duy trì khả năng sống sót sau các cuộc chạm trán.',
    directive: 'QUY TẮC: Luôn dự trữ vật phẩm hồi phục trong túi đồ.',
    imageTitle: 'BÌNH HỒI MÁU & BỘ Y TẾ',
    imagePlaceholder: '[ẢNH BÌNH HỒI MÁU / BỘ Y TẾ]',
    imageUrl: '/images/anomalies/healbottle.png',
    images: [
      { title: 'BÌNH HỒI MÁU', placeholder: '[ẢNH BÌNH HỒI MÁU]', imageUrl: '/images/anomalies/healbottle.png' },
      { title: 'BỘ Y TẾ (MEDICAL KIT)', placeholder: '[ẢNH BỘ Y TẾ]', imageUrl: '/images/anomalies/medical_kit.png' }
    ],
    themeColor: 'yellow'
  },
  {
    id: 'spatial-shift',
    title: 'Mê Cung & Thang Máy Thoát',
    categoryTag: 'MÊ CUNG TẦNG SÂU',
    classification: 'PHI EUCLID',
    description: 'Các tầng không gian được tạo ngẫu nhiên với cấu trúc mê cung phức tạp. Tìm đường qua khu vực của Urania và kích hoạt thang máy chuyển tầng để thoát khỏi ảo ảnh.',
    directive: 'CHỈ THỊ: Theo sát tín hiệu Radar để tìm thang máy thoát hiểm.',
    imageTitle: 'BẢN ĐỒ & THANG MÁY TẦNG SÂU',
    imagePlaceholder: '[ẢNH BẢN ĐỒ MÊ CUNG / THANG MÁY]',
    imageUrl: '/images/anomalies/Lv29Map.png',
    images: [
      { title: 'SƠ ĐỒ MÊ CUNG TẦNG SÂU', placeholder: '[BẢN ĐỒ MÊ CUNG]', imageUrl: '/images/anomalies/Lv29Map.png' },
      { title: 'PHÒNG URANIA', placeholder: '[CĂN PHÒNG CỦA URANIA]', imageUrl: '/images/anomalies/UraniaRoomLv29.jpg' },
      { title: 'THANG MÁY CHUYỂN TẦNG', placeholder: '[THANG MÁY CHUYỂN TẦNG]', imageUrl: '/images/anomalies/elevator_go.jpg' }
    ],
    themeColor: 'yellow'
  }
]

