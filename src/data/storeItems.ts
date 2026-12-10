import type { StoreItem, BundlePack } from '../types/store'

// =========================================================================
// DANH MỤC TRANG PHỤC & SKINS NHÂN VẬT (CHARACTER SKINS ONLY)
// Dự án tập trung 100% vào việc mở khóa và trang bị skin ngoại hình nhân vật
// =========================================================================
export const defaultStoreItems: StoreItem[] = [
  {
    id: 'skin-01',
    itemKey: 'SKIN_PRIME_GOLD',
    name: 'Đồng Phục Hazmat Prime Mạ Vàng',
    category: 'outfit',
    rarity: 'legendary',
    price: 150000,
    description: 'Bộ đồ bảo hộ mạ vàng độc quyền dành cho các trưởng đoàn khảo sát khi bước chân vào buồng thang máy dẫn xuống lõi Level 29.',
    features: [
      'Thay đổi ngoại hình toàn diện sang bộ đồ Hazmat mạ vàng kim loại',
      'Mặt kính mũ bảo hộ tráng gương phản chiếu ánh sáng buồng phòng',
      'Hiệu ứng hào quang phát quang nhẹ khi bước vào khu vực tối',
      'Âm thanh bước chân kim loại đanh thép trên thảm ướt'
    ],
    owned: false,
    imagePlaceholderText: 'HAZMAT PRIME GOLD',
    imageUrl: '/images/store/prime_complete.jpg'
  },
  {
    id: 'skin-02',
    itemKey: 'SKIN_INVESTIGATOR_TRENCH',
    name: 'Áo Măng-tô Thám Tử Thập Niên 90',
    category: 'outfit',
    rarity: 'epic',
    price: 65000,
    description: 'Áo khoác dạ dài màu xám đen của các điều tra viên điều tra hiện tượng mất tích năm 1999.',
    features: [
      'Ngoại hình thám tử điều tra phong trần thập niên 90',
      'Hiệu ứng tà áo bay nhẹ theo nhịp chạy trốn trong hành lang',
      'Cổ áo dựng cao và khăn choàng dã chiến bụi bặm'
    ],
    owned: false,
    imagePlaceholderText: 'ÁO MĂNG-TÔ THÁM TỬ',
    imageUrl: '/images/store/skin_investigator_trench.jpg'
  },
  {
    id: 'skin-03',
    itemKey: 'SKIN_URANIA_OPERATOR',
    name: 'Trang Phục Khảo Sát Tiền Tuyến Urania',
    category: 'outfit',
    rarity: 'epic',
    price: 85000,
    description: 'Trang phục khảo sát viên độc lập được gia cố thêm đệm chống va đập và túi dụng cụ tiền tuyến.',
    features: [
      'Thiết kế áo khoác dù phối dây đai Molle chuyên nghiệp',
      'Găng tay bọc thép và đệm bảo vệ khớp gối linh hoạt',
      'Huy hiệu khảo sát viên phản quang trên cánh tay'
    ],
    owned: false,
    imagePlaceholderText: 'URANIA OPERATOR',
    imageUrl: '/images/store/prime_survivor.jpg'
  },
  {
    id: 'skin-04',
    itemKey: 'SKIN_HAZMAT_YELLOW',
    name: 'Đồng Phục Bảo Hộ Hazmat Vàng Cổ Điển',
    category: 'outfit',
    rarity: 'rare',
    price: 45000,
    description: 'Bộ đồ chống độc màu vàng đặc trưng của Backrooms, bảo vệ người mặc khỏi độ ẩm và không khí mốc.',
    features: [
      'Thay đổi ngoại hình nhân vật sang bộ đồ Hazmat vàng huyền thoại',
      'Mặt kính mũ bảo hộ phát sáng phản quang nhẹ trong bóng tối',
      'Hiệu ứng âm thanh thở qua màng lọc khí độc quyền'
    ],
    owned: false,
    imagePlaceholderText: 'BỘ ĐỒ HAZMAT VÀNG',
    imageUrl: '/images/store/skin_hazmat_yellow.jpg'
  },
  {
    id: 'skin-05',
    itemKey: 'SKIN_NIGHT_OPERATOR',
    name: 'Quân Phục Tác Chiến Ban Đêm',
    category: 'outfit',
    rarity: 'rare',
    price: 40000,
    description: 'Đồng phục chiến thuật vải dù màu rêu tối, hòa lẫn hoàn hảo vào bóng tối của các góc phòng.',
    features: [
      'Phong cách đặc nhiệm dã chiến ngụy trang bóng tối',
      'Khóa dán kim loại và quai đeo đèn trên ngực áo',
      'Giày dã chiến đệm khí giảm âm thanh tiếng chạy'
    ],
    owned: false,
    imagePlaceholderText: 'QUÂN PHỤC RÊU TỐI',
    imageUrl: '/images/store/skin_night_operator.jpg'
  },
  {
    id: 'skin-06',
    itemKey: 'SKIN_TACTICAL_VEST',
    name: 'Áo Giáp Tác Chiến Dã Ngoại Level 29',
    category: 'outfit',
    rarity: 'rare',
    price: 55000,
    description: 'Áo giáp chống cào xước kết hợp áo khoác nỉ xám chịu nhiệt, hỗ trợ sinh tồn lâu dài.',
    features: [
      'Áo giáp phiến ngực hiện đại với túi đạn và đàm liên lạc',
      'Băng tay phản quang hiển thị mã hiệu khảo sát viên',
      'Tạo hình cứng cáp, bền bỉ qua các buồng bẫy'
    ],
    owned: false,
    imagePlaceholderText: 'ÁO GIÁP TÁC CHIẾN',
    imageUrl: '/images/store/prime_weapons.jpg'
  },
  {
    id: 'skin-07',
    itemKey: 'SKIN_ANOMALY_RUNNER',
    name: 'Trang Phục Thợ Săn Dị Thường (Anomalous Runner)',
    category: 'outfit',
    rarity: 'anomalous',
    price: 180000,
    description: 'Bộ trang phục bị nhiễm từ tính dị thường, phát ra các xung huỳnh quang nhấp nháy màu tím.',
    features: [
      'Hiệu ứng tĩnh điện tím nhấp nháy dọc theo viền áo',
      'Tạo vệt sáng mờ ảo khi nhân vật xoay người hoặc chạy nhanh',
      'Âm thanh rè sóng radio analog khi đứng gần các bức tường vàng'
    ],
    owned: false,
    imagePlaceholderText: 'ANOMALOUS RUNNER',
    imageUrl: '/images/store/prime_accessories.jpg'
  },
  {
    id: 'skin-08',
    itemKey: 'SKIN_RETRO_SURVIVOR',
    name: 'Bộ Đồ Kỹ Thuật Viên Cơ Khí 1998',
    category: 'outfit',
    rarity: 'standard',
    price: 35000,
    description: 'Trang phục công nhân nhà máy điện thập niên 90 với quần yếm bò sờn cũ và áo sơ mi kẻ sọc.',
    features: [
      'Tạo hình mộc mạc mang đậm phong cách vintage analog 1998',
      'Túi áo cài bút chì và thước đo kim loại',
      'Phù hợp cho người chơi muốn trải nghiệm phong cách nguyên bản'
    ],
    owned: false,
    imagePlaceholderText: 'KỸ THUẬT VIÊN RETRO',
    imageUrl: '/images/store/bundle_survivor_pack.jpg'
  }
]

// Để đảm bảo tương thích ngược, các gói Bundle cũ được để rỗng
export const defaultPrimeAccessPacks: BundlePack[] = []
export const defaultExclusiveBundles: BundlePack[] = []
