(function () {
  const { useState, createContext } = React;
  const html = htm.bind(React.createElement);

  const AppContext = createContext(null);

  const ZALO_URL = 'https://zalo.me/0985062006';
  const PHONE_DISPLAY = '0985062006';
  const STATIC_STORE_KEY = 'yen_static_store_v1';
  const STATIC_USER_KEY = 'yen_static_user_v1';
  const STATIC_CODE_KEY = 'yen_static_demo_code_v1';

  const PALETTES = {
    sage_cream: {
      name: 'Xanh Sage & Kem',
      bg: '#FAF7F2',
      surface: '#FFFDF9',
      accent: '#4A6355',
      secondary: '#BFA16A',
      text: '#243B2F',
      border: '#D7DFD8'
    },
    pastel_blush: {
      name: 'Hồng Pastel & Trắng Sữa',
      bg: '#FDF6F6',
      surface: '#FFFDFD',
      accent: '#B5777A',
      secondary: '#7B9384',
      text: '#4B2F32',
      border: '#EED6D6'
    },
    warm_beige: {
      name: 'Be Ấm & Vàng Nhạt',
      bg: '#F4EDE2',
      surface: '#FDF9F3',
      accent: '#8B6D4B',
      secondary: '#5A7463',
      text: '#3A2E21',
      border: '#DFD1BE'
    },
    luxury_ivory: {
      name: 'Trắng Ngà & Ánh Kim',
      bg: '#FCFBF7',
      surface: '#FFFFFF',
      accent: '#243B2F',
      secondary: '#BFA16A',
      text: '#1F2B24',
      border: '#D7C7A3'
    }
  };

  const FONTS = {
    serif_classic: { name: 'Cormorant Serif (Thanh lịch)', family: "'Cormorant Garamond', Georgia, serif" },
    serif_romantic: { name: 'Dancing Script & Serif (Lãng mạn)', family: "'Dancing Script', 'Cormorant Garamond', cursive" },
    sans_modern: { name: 'Be Vietnam Pro (Hiện đại, Dễ đọc)', family: "'Be Vietnam Pro', sans-serif" }
  };

  function formatVND(amount) {
    const n = Number(amount || 0);
    return n.toLocaleString('vi-VN') + ' VNĐ';
  }

  const PUBLIC_FALLBACK_TEMPLATES = [
    { id: 1, slug: 'an-nhien-sage', name: 'An Nhiên Lá Sage', category: 'Thiệp cưới', style: 'Minimalist', description: 'Thiết kế tối giản trên nền giấy mỹ thuật trắng kem, viền lá olive xanh sage thanh tao.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'sage_cream', default_font: 'serif_classic', motif: 'botanical_sage', paper_spec: 'Giấy mỹ thuật Conqueror 300gsm + Áo phủ giấy can', featured: 1 },
    { id: 2, slug: 'ngoc-lan-pastel', name: 'Ngọc Lan Hồng Phấn', category: 'Thiệp cưới', style: 'Pastel', description: 'Sắc hồng pastel dịu nhẹ kết hợp họa tiết hoa lan vẽ tay mềm mại và phông chữ bay bổng.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'pastel_blush', default_font: 'serif_romantic', motif: 'floral_peony', paper_spec: 'Giấy mỹ thuật Ý 320gsm ép nhũ vàng nhẹ', featured: 1 },
    { id: 3, slug: 'bach-hop-floral', name: 'Bách Hợp Khu Vườn', category: 'Thiệp cưới', style: 'Floral', description: 'Cảm hứng khu vườn mùa xuân với hoa bách hợp màu nước, phù hợp tiệc cưới ngoài trời.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'sage_cream', default_font: 'serif_romantic', motif: 'floral_garden', paper_spec: 'Giấy cotton 300gsm vân nổi tự nhiên', featured: 1 },
    { id: 4, slug: 'hoang-gia-gold', name: 'Hoàng Gia Khắc Vàng', category: 'Thiệp cưới', style: 'Luxury', description: 'Khung viền kép ánh kim cổ điển kết hợp chữ monogram tinh xảo dành cho tiệc cưới sang trọng.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'luxury_ivory', default_font: 'serif_classic', motif: 'gold_crest', paper_spec: 'Giấy nhung mỹ thuật 350gsm ép kim 2 mặt', featured: 1 },
    { id: 5, slug: 'hoai-niem-vintage', name: 'Hoài Niệm Giấy Dó', category: 'Thiệp cưới', style: 'Vintage', description: 'Tông màu be trầm ấm gợi nét cổ điển thập niên 80 cùng dấu sáp niêm phong tinh tế.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'warm_beige', default_font: 'serif_classic', motif: 'wax_seal', paper_spec: 'Giấy kraft mỹ thuật cao cấp 300gsm', featured: 0 },
    { id: 6, slug: 'tuoi-dep-pastel', name: 'Tuổi Đẹp Mây Hồng', category: 'Thiệp sinh nhật', style: 'Pastel', description: 'Bố cục nhẹ nhàng với dải màu hồng phấn – kem sữa, thích hợp tiệc sinh nhật ấm cúng.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'pastel_blush', default_font: 'sans_modern', motif: 'ribbon_pastel', paper_spec: 'Giấy couche mờ 300gsm bo góc tinh tế', featured: 1 },
    { id: 7, slug: 'binh-yen-minimal', name: 'Bình Yên Tối Giản', category: 'Thiệp sinh nhật', style: 'Minimalist', description: 'Typography hiện đại nổi bật giữa khoảng trắng thoáng rộng, dễ đọc cho mọi lứa tuổi.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'sage_cream', default_font: 'sans_modern', motif: 'arch_frame', paper_spec: 'Giấy mỹ thuật kem mịn 280gsm', featured: 0 },
    { id: 8, slug: 'hoa-cuc-vintage', name: 'Hương Cúc Mùa Thu', category: 'Thiệp sinh nhật', style: 'Vintage', description: 'Họa tiết hoa cúc dại mộc mạc cùng lịch trình tiệc thân mật bên gia đình và bạn bè.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'warm_beige', default_font: 'serif_romantic', motif: 'floral_garden', paper_spec: 'Giấy gân mỹ thuật 300gsm', featured: 0 },
    { id: 9, slug: 'thap-nien-ky-niem', name: 'Dấu Ấn Kỷ Niệm', category: 'Thiệp kỷ niệm', style: 'Luxury', description: 'Tôn vinh hành trình gắn bó với bố cục khung ảnh đôi và bảng timeline cột mốc đáng nhớ.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'luxury_ivory', default_font: 'serif_classic', motif: 'gold_crest', paper_spec: 'Giấy ánh ngọc trai 320gsm', featured: 1 },
    { id: 10, slug: 'mua-hoa-ky-niem', name: 'Mùa Hoa Bên Nhau', category: 'Thiệp kỷ niệm', style: 'Floral', description: 'Sắc hoa pastel thanh lịch dành cho lễ kỷ niệm ngày cưới, lễ đính hôn hoặc tiệc gia đình.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'pastel_blush', default_font: 'serif_romantic', motif: 'floral_peony', paper_spec: 'Giấy cotton nhập khẩu 300gsm', featured: 0 },
    { id: 11, slug: 'am-ap-ky-niem', name: 'Ấm Áp Sum Vầy', category: 'Thiệp kỷ niệm', style: 'Pastel', description: 'Gam màu kem – be dịu mắt, nút RSVP cỡ lớn thân thiện với người lớn tuổi trong gia đình.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'warm_beige', default_font: 'sans_modern', motif: 'botanical_sage', paper_spec: 'Giấy mỹ thuật kem 300gsm', featured: 0 },
    { id: 12, slug: 'khai-truong-thanh-dat', name: 'Khai Trương Khởi Sắc', category: 'Thiệp khai trương', style: 'Luxury', description: 'Trang trọng và hiện đại cho buổi lễ ra mắt cửa hàng, showroom, văn phòng doanh nghiệp.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'sage_cream', default_font: 'serif_classic', motif: 'gold_crest', paper_spec: 'Giấy mỹ thuật 350gsm ép kim logo', featured: 0 },
    { id: 13, slug: 'khoi-dau-minimal', name: 'Khởi Đầu Tinh Gọn', category: 'Thiệp khai trương', style: 'Minimalist', description: 'Bố cục rõ ràng gồm giờ đón khách, nghi thức cắt băng và bản đồ Google Maps chỉ đường.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'warm_beige', default_font: 'sans_modern', motif: 'arch_frame', paper_spec: 'Giấy mỹ thuật 300gsm', featured: 0 },
    { id: 14, slug: 'da-tiec-su-kien', name: 'Dạ Tiệc Tri Ân', category: 'Thiệp sự kiện', style: 'Luxury', description: 'Phù hợp Year End Party, Gala Dinner, hội thảo và sự kiện doanh nghiệp chuyên nghiệp.', price_digital: 249000, price_print: 850000, price_combo: 999000, default_palette: 'luxury_ivory', default_font: 'sans_modern', motif: 'gold_crest', paper_spec: 'Giấy mỹ thuật đen/kem ép nhũ', featured: 0 },
    { id: 15, slug: 'xanh-ben-vung', name: 'Gặp Mặt Mùa Hạ', category: 'Thiệp sự kiện', style: 'Floral', description: 'Họa tiết lá xanh nhẹ nhàng dành cho workshop, họp lớp và sự kiện cộng đồng Đại học Văn Lang.', price_digital: 149000, price_print: 500000, price_combo: 599000, default_palette: 'sage_cream', default_font: 'serif_romantic', motif: 'botanical_sage', paper_spec: 'Giấy tái chế mỹ thuật thân thiện môi trường', featured: 0 }
  ];

  let detectedStaticBackend = false;

  function isStaticMode() {
    if (detectedStaticBackend) return true;
    const h = window.location.hostname || '';
    return window.location.protocol === 'file:' || h.endsWith('.vercel.app') || h.endsWith('.github.io');
  }

  function getStaticDemoCode() {
    try {
      let code = localStorage.getItem(STATIC_CODE_KEY);
      if (!code) {
        code = 'YEN-' + Math.random().toString(36).slice(2, 6).toUpperCase();
        localStorage.setItem(STATIC_CODE_KEY, code);
      }
      return code;
    } catch (_) {
      return 'YEN-DEMO';
    }
  }

  function getInitialStaticStore() {
    return {
      nextId: 100,
      events: [
        {
          id: 1,
          owner_id: 2,
          slug: 'minh-anh-hoang-nam-demo',
          title: 'Lễ Thành Hôn Minh Anh & Hoàng Nam (Mẫu thuyết trình)',
          event_type: 'Thiệp cưới',
          bride_name: 'Nguyễn Minh Anh',
          groom_name: 'Trần Hoàng Nam',
          host_name: 'Gia đình Minh Anh & Hoàng Nam',
          event_date: '2026-12-20',
          event_time: '18:00',
          venue: 'Trung tâm Tiệc cưới Vườn Lan, 69/68 Đặng Thùy Trâm, P.13, Bình Thạnh, TP.HCM',
          maps_url: 'https://maps.google.com/?q=69/68+Dang+Thuy+Tram+Binh+Thanh+Ho+Chi+Minh',
          schedule_json: JSON.stringify([
            { time: '17:30', title: 'Đón khách & Chụp ảnh lưu niệm' },
            { time: '18:30', title: 'Nghi thức Lễ Thành Hôn' },
            { time: '19:00', title: 'Khai tiệc & Chung vui cùng gia đình' },
            { time: '20:30', title: 'Giao lưu & Tri ân khách mời' }
          ]),
          invitation_text: 'Trân trọng kính mời Quý vị đến chung vui cùng hai gia đình trong ngày trọng đại của chúng con.',
          photo_data: '',
          color_theme: 'sage_cream',
          font_family: 'serif_classic',
          max_per_table: 10,
          reserve_tables: 2,
          is_demo: 1
        }
      ],
      guests: [
        { id: 1, event_id: 1, token: 'guest-demo-01', name: 'Cô Ba Hương', guest_group: 'Gia đình Nhà Gái', phone: '0901234001', attendees_count: 2, rsvp_status: 'attending', wishes: 'Chúc hai cháu trăm năm hạnh phúc!', notes: 'Bàn ưu tiên gần sân khấu' },
        { id: 2, event_id: 1, token: 'guest-demo-02', name: 'Chú Tư Hùng', guest_group: 'Gia đình Nhà Gái', phone: '0901234002', attendees_count: 4, rsvp_status: 'attending', wishes: 'Gia đình chú sẽ có mặt đầy đủ.', notes: 'Đi cùng 2 cháu nhỏ' },
        { id: 3, event_id: 1, token: 'guest-demo-04', name: 'Dì Út Lan', guest_group: 'Gia đình Nhà Trai', phone: '0901234004', attendees_count: 2, rsvp_status: 'pending', wishes: '', notes: 'Cần gọi xác nhận trước 2 ngày' },
        { id: 4, event_id: 1, token: 'guest-demo-05', name: 'ThS. Lê Minh Tuấn', guest_group: 'Giảng viên Văn Lang', phone: '0901234005', attendees_count: 1, rsvp_status: 'attending', wishes: 'Chúc mừng dự án và ngày vui của hai bạn!', notes: 'Khách VIP' },
        { id: 5, event_id: 1, token: 'guest-demo-06', name: 'Nguyễn Thảo Vy', guest_group: 'Bạn Đại học Văn Lang', phone: '0901234006', attendees_count: 2, rsvp_status: 'attending', wishes: 'Quẩy hết mình nha Minh Anh ơi!', notes: '' },
        { id: 6, event_id: 1, token: 'guest-demo-08', name: 'Trần Ngọc Hân', guest_group: 'Bạn Đại học Văn Lang', phone: '0901234008', attendees_count: 0, rsvp_status: 'declined', wishes: 'Mình bận công tác Hà Nội đúng ngày đó, chúc mừng hai bạn nhé!', notes: 'Gửi quà sau' },
        { id: 7, event_id: 1, token: 'guest-demo-09', name: 'Võ Hoàng Khang', guest_group: 'Bạn Đại học Văn Lang', phone: '0901234009', attendees_count: 2, rsvp_status: 'pending', wishes: '', notes: '' }
      ],
      reminders: [
        { id: 1, event_id: 1, timing_type: '2_days', channel: 'Zalo ZNS', message_template: 'YÊN kính nhắc: Còn 2 ngày nữa là đến Lễ Thành Hôn Minh Anh & Hoàng Nam (18:00, 20/12/2026 tại Vườn Lan).', integration_status: 'chua_tich_hop_api', demo_log_status: 'Chưa tích hợp API Zalo ZNS thật (Giao diện demo)', logged_at: null, sample_response: 'Chưa kết nối tài khoản OA/ZNS' },
        { id: 2, event_id: 1, timing_type: '1_day', channel: 'SMS', message_template: 'Nhac hen ngay mai 18:00 (20/12/2026): Le Thanh Hon Minh Anh & Hoang Nam tai Vuon Lan.', integration_status: 'chua_tich_hop_api', demo_log_status: 'Chưa tích hợp cổng SMS thật (Giao diện demo)', logged_at: null, sample_response: 'Chưa cấu hình Brandname SMS' },
        { id: 3, event_id: 1, timing_type: '1_day', channel: 'Email', message_template: 'Thư nhắc lịch tham dự Lễ Thành Hôn Minh Anh & Hoàng Nam – Kèm bản đồ đường đi.', integration_status: 'chua_tich_hop_api', demo_log_status: 'Chưa cấu hình SMTP gửi thật (Giao diện demo)', logged_at: null, sample_response: 'Sẵn sàng kết nối SMTP khi triển khai thực tế' }
      ],
      gifts: [
        { id: 1, event_id: 1, guest_name: 'Cô Ba Hương', relationship: 'Gia đình Nhà Gái', cash_amount: 2000000, gift_item: 'Kiềng vàng kỷ niệm', notes: 'Mừng cưới từ sáng sớm', return_status: 'da_dap_le', return_occasion: 'Lễ Vu Quy em họ', return_reminder_date: '2027-02-15' },
        { id: 2, event_id: 1, guest_name: 'Chú Tư Hùng', relationship: 'Gia đình Nhà Gái', cash_amount: 3000000, gift_item: '', notes: 'Phong bì đỏ', return_status: 'chua_dap_le', return_occasion: 'Tân gia nhà chú Tư', return_reminder_date: '2027-03-10' },
        { id: 3, event_id: 1, guest_name: 'ThS. Lê Minh Tuấn', relationship: 'Giảng viên Văn Lang', cash_amount: 1000000, gift_item: 'Bộ ấm trà gốm', notes: 'Gửi tại bàn lễ tân', return_status: 'khong_can', return_occasion: 'Tri ân 20/11', return_reminder_date: '2027-11-20' },
        { id: 4, event_id: 1, guest_name: 'Nguyễn Thảo Vy', relationship: 'Bạn Đại học Văn Lang', cash_amount: 1000000, gift_item: '', notes: 'Chuyển khoản', return_status: 'chua_dap_le', return_occasion: 'Đám cưới Thảo Vy', return_reminder_date: '2027-05-22' }
      ],
      finance_settings: { id: 1, initial_capital: 50000000, break_even_note: 'khoảng 22–25 đơn/tháng' },
      finance_products: [
        { id: 1, name: 'Thiệp số Cơ bản', sell_price: 149000, cost_price: 25000, gross_profit: 124000 },
        { id: 2, name: 'Thiệp số Cao cấp', sell_price: 249000, cost_price: 55000, gross_profit: 194000 },
        { id: 3, name: 'Thiệp in Cơ bản (100 thiệp)', sell_price: 500000, cost_price: 390000, gross_profit: 110000 },
        { id: 4, name: 'Thiệp in Cao cấp (100 thiệp)', sell_price: 850000, cost_price: 580000, gross_profit: 270000 },
        { id: 5, name: 'Combo Cơ bản', sell_price: 599000, cost_price: 420000, gross_profit: 179000 },
        { id: 6, name: 'Combo Cao cấp', sell_price: 999000, cost_price: 620000, gross_profit: 379000 }
      ],
      finance_fixed_costs: [
        { id: 1, category: 'Tên miền', monthly_amount: 35150 },
        { id: 2, category: 'Hosting', monthly_amount: 220000 },
        { id: 3, category: 'Canva Pro', monthly_amount: 150000 },
        { id: 4, category: 'Marketing', monthly_amount: 1500000 },
        { id: 5, category: 'Internet', monthly_amount: 250000 },
        { id: 6, category: 'Nhân sự', monthly_amount: 1650000 },
        { id: 7, category: 'Hành chính', monthly_amount: 500000 }
      ],
      finance_capital_allocation: [
        { id: 1, category: 'Marketing & Ads', percentage: 40, amount: 20000000 },
        { id: 2, category: 'Công nghệ & Hosting', percentage: 30, amount: 15000000 },
        { id: 3, category: 'Nhân sự & Vận hành', percentage: 20, amount: 10000000 },
        { id: 4, category: 'Dự phòng', percentage: 10, amount: 5000000 }
      ],
      partners: [
        { id: 1, name: 'Lá & Hoa Wedding Planner', partner_type: 'Wedding Planner', referral_code: 'YEN-LAHOA', contact_phone: '0908112233', commission_terms: 'Theo thỏa thuận', orders_count: 8, total_revenue: 6450000, is_demo: 1 },
        { id: 2, name: 'Mơ Studio Bridal', partner_type: 'Studio chụp ảnh cưới', referral_code: 'YEN-MOSTUDIO', contact_phone: '0912334455', commission_terms: 'Theo thỏa thuận', orders_count: 11, total_revenue: 8240000, is_demo: 1 },
        { id: 3, name: 'White Lotus Riverside', partner_type: 'Nhà hàng tiệc cưới', referral_code: 'YEN-LOTUS', contact_phone: '0933556677', commission_terms: 'Theo thỏa thuận', orders_count: 6, total_revenue: 5190000, is_demo: 1 }
      ],
      orders: [
        { id: 1, order_code: 'YEN-2026-101', customer_name: 'Nguyễn Minh Anh', customer_phone: '0901234567', package_name: 'Combo Cao cấp', total_price: 999000, referral_code: 'YEN-LAHOA', status: 'Đã xác nhận (Mẫu)', is_demo: 1 },
        { id: 2, order_code: 'YEN-2026-102', customer_name: 'Trần Gia Huy', customer_phone: '0909888777', package_name: 'Thiệp số Cao cấp', total_price: 249000, referral_code: 'YEN-MOSTUDIO', status: 'Đang thiết kế (Mẫu)', is_demo: 1 },
        { id: 3, order_code: 'YEN-2026-103', customer_name: 'Lê Bảo Ngọc', customer_phone: '0938111222', package_name: 'Combo Cơ bản', total_price: 599000, referral_code: '', status: 'Hoàn tất (Mẫu)', is_demo: 1 }
      ],
      designs: []
    };
  }

  function loadStaticStore() {
    try {
      const raw = localStorage.getItem(STATIC_STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const init = getInitialStaticStore();
    try { localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(init)); } catch (_) {}
    return init;
  }

  function saveStaticStore(store) {
    try { localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(store)); } catch (_) {}
  }

  function getStaticUser() {
    try {
      const raw = localStorage.getItem(STATIC_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function setStaticUser(u) {
    try {
      if (u) localStorage.setItem(STATIC_USER_KEY, JSON.stringify(u));
      else localStorage.removeItem(STATIC_USER_KEY);
    } catch (_) {}
  }

  function requireStaticAuth() {
    const u = getStaticUser();
    if (!u) throw new Error('Vui lòng đăng nhập để truy cập dữ liệu chế độ Demo.');
    return u;
  }

  function downloadCsvBlob(filename, headers, rows) {
    const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleStaticExcelDownload(href) {
    const store = loadStaticStore();
    if (href.indexOf('/api/excel/sample-guests') === 0) {
      downloadCsvBlob(
        'yen-mau-danh-sach-khach.csv',
        ['STT', 'Tên khách', 'Nhóm khách', 'Số điện thoại', 'Số người dự kiến'],
        [
          [1, 'Cô Tư Hồng', 'Gia đình Nhà Gái', '0909111222', 2],
          [2, 'Nguyễn Minh Khoa', 'Bạn Đại học Văn Lang', '0918222333', 1],
          [3, 'Lê Hoàng Yến', 'Đồng nghiệp', '0938333444', 2]
        ]
      );
      return;
    }
    const guestMatch = href.match(/^\/api\/excel\/export\/guests\/(\d+)/);
    if (guestMatch) {
      const evId = Number(guestMatch[1]);
      const list = store.guests.filter((g) => Number(g.event_id) === evId);
      const map = { attending: 'Tham dự', declined: 'Không tham dự', pending: 'Chưa phản hồi' };
      downloadCsvBlob(
        'yen-khach-moi-demo.csv',
        ['STT', 'Tên khách', 'Nhóm khách', 'Số điện thoại', 'Số người tham dự', 'Trạng thái RSVP', 'Lời chúc', 'Ghi chú'],
        list.map((g, i) => [i + 1, g.name, g.guest_group, g.phone, g.attendees_count, map[g.rsvp_status] || g.rsvp_status, g.wishes, g.notes])
      );
      return;
    }
    const giftMatch = href.match(/^\/api\/excel\/export\/gifts\/(\d+)/);
    if (giftMatch) {
      const evId = Number(giftMatch[1]);
      const list = store.gifts.filter((gf) => Number(gf.event_id) === evId);
      const map = { chua_dap_le: 'Chưa đáp lễ', da_dap_le: 'Đã đáp lễ', khong_can: 'Không cần' };
      downloadCsvBlob(
        'yen-so-tay-tien-mung-demo.csv',
        ['STT', 'Tên khách', 'Mối quan hệ', 'Tiền mừng (VNĐ)', 'Quà tặng', 'Trạng thái đáp lễ', 'Dịp đáp lễ', 'Ngày nhắc', 'Ghi chú'],
        list.map((gf, i) => [i + 1, gf.guest_name, gf.relationship, gf.cash_amount, gf.gift_item, map[gf.return_status] || gf.return_status, gf.return_occasion, gf.return_reminder_date, gf.notes])
      );
      return;
    }
    if (href.indexOf('/api/admin/excel/export-business') === 0) {
      const monthly = store.finance_fixed_costs.reduce((s, c) => s + Number(c.monthly_amount), 0);
      const rows = [
        ['Vốn đầu tư đề xuất (VNĐ)', store.finance_settings.initial_capital, '', ''],
        ['Chi phí cố định / tháng (VNĐ)', monthly, '', ''],
        ['Chi phí cố định / năm (VNĐ)', monthly * 12, '', ''],
        ['Điểm hòa vốn', store.finance_settings.break_even_note, '', ''],
        ['--- BẢNG GIÁ SẢN PHẨM ---', 'Giá bán', 'Giá vốn', 'Lãi gộp'],
        ...store.finance_products.map((p) => [p.name, p.sell_price, p.cost_price, p.gross_profit]),
        ['--- CHI PHÍ CỐ ĐỊNH / THÁNG ---', 'Số tiền / tháng', 'Số tiền / năm', ''],
        ...store.finance_fixed_costs.map((c) => [c.category, c.monthly_amount, Number(c.monthly_amount) * 12, '']),
        ['--- PHÂN BỔ VỐN ---', 'Tỷ lệ (%)', 'Số tiền (VNĐ)', ''],
        ...store.finance_capital_allocation.map((a) => [a.category, a.percentage, a.amount, ''])
      ];
      downloadCsvBlob('yen-bao-cao-tai-chinh-demo.csv', ['Hạng mục', 'Giá trị 1', 'Giá trị 2', 'Giá trị 3'], rows);
    }
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', function (e) {
      const target = e.target && e.target.closest ? e.target.closest('a[href^="/api/excel/"], a[href^="/api/admin/excel/"]') : null;
      if (!target || !isStaticMode()) return;
      e.preventDefault();
      handleStaticExcelDownload(target.getAttribute('href'));
    });
  }

  async function staticFallback(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};
    const store = loadStaticStore();

    if (path === '/auth/me') return { user: getStaticUser() };

    if (path === '/auth/login' && method === 'POST') {
      const uname = String(body.username || '').trim().toLowerCase();
      const pass = String(body.password || '');
      const demoCode = getStaticDemoCode();
      const isQuickDemo = body.demo_quick === true;
      if (!isQuickDemo && pass !== demoCode) {
        throw new Error('Mã truy cập bản tĩnh không khớp. Vui lòng nhập đúng mã "' + demoCode + '" hoặc dùng nút vào nhanh Demo bên trên.');
      }
      if (uname === 'admin@yenpaper.vn') {
        const u = { id: 1, username: 'admin@yenpaper.vn', full_name: 'Quản trị viên YÊN (Demo tĩnh)', role: 'admin' };
        setStaticUser(u);
        return { user: u };
      }
      if (uname === 'host@yenpaper.vn') {
        const u = { id: 2, username: 'host@yenpaper.vn', full_name: 'Minh Anh & Hoàng Nam (Host Demo)', role: 'host' };
        setStaticUser(u);
        return { user: u };
      }
      throw new Error('Trên bản tĩnh Vercel, vui lòng dùng email admin@yenpaper.vn hoặc host@yenpaper.vn.');
    }

    if (path === '/auth/logout' && method === 'POST') {
      setStaticUser(null);
      return { ok: true };
    }

    if (path === '/templates') return { templates: PUBLIC_FALLBACK_TEMPLATES };

    if (path === '/excel/parse' && method === 'POST') {
      const b64 = String(body.content_base64 || '');
      const rawB64 = b64.includes(',') ? b64.split(',', 2)[1] : b64;
      const text = decodeURIComponent(escape(atob(rawB64))).replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const rows = lines.map((l) => l.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));
      const dataRows = rows.length > 1 && /tên|name|stt/i.test(rows[0].join(' ')) ? rows.slice(1) : rows;
      const guests = dataRows.map((r) => ({
        name: r[1] || r[0] || '',
        guest_group: r[2] || 'Khách mời',
        phone: r[3] || '',
        attendees_count: Math.max(1, Number(r[4] || 1))
      })).filter((g) => g.name);
      return { guests, total: guests.length };
    }

    let m = path.match(/^\/invite\/([^/]+)$/);
    if (m && method === 'GET') {
      const token = decodeURIComponent(m[1]);
      const g = store.guests.find((x) => x.token === token) || store.guests[0];
      const ev = store.events.find((e) => Number(e.id) === Number(g.event_id)) || store.events[0];
      return {
        invite: {
          guest_id: g.id, token: g.token, guest_name: g.name, guest_group: g.guest_group,
          guest_phone: g.phone, attendees_count: g.attendees_count, rsvp_status: g.rsvp_status, wishes: g.wishes,
          event_id: ev.id, slug: ev.slug, title: ev.title, event_type: ev.event_type,
          bride_name: ev.bride_name, groom_name: ev.groom_name, host_name: ev.host_name,
          event_date: ev.event_date, event_time: ev.event_time, venue: ev.venue,
          maps_url: ev.maps_url, schedule_json: ev.schedule_json, invitation_text: ev.invitation_text,
          photo_data: ev.photo_data, color_theme: ev.color_theme, font_family: ev.font_family, is_demo: 1
        }
      };
    }

    m = path.match(/^\/invite\/([^/]+)\/rsvp$/);
    if (m && method === 'POST') {
      const token = decodeURIComponent(m[1]);
      const g = store.guests.find((x) => x.token === token);
      if (!g) throw new Error('Không tìm thấy thiệp mời này.');
      g.rsvp_status = body.rsvp_status;
      g.attendees_count = body.rsvp_status === 'attending' ? Math.max(1, Number(body.attendees_count || 1)) : 0;
      g.wishes = body.wishes || '';
      if (body.phone) g.phone = body.phone;
      saveStaticStore(store);
      return { guest: g, message: 'Đã lưu xác nhận tham dự trên trình duyệt (Chế độ Demo Vercel)!' };
    }

    if (path === '/designs' && method === 'POST') {
      const id = ++store.nextId;
      const design = { id, ...body };
      store.designs.push(design);
      let createdEvent = null;
      const u = getStaticUser();
      if (body.create_event && u) {
        const evId = ++store.nextId;
        createdEvent = {
          id: evId, owner_id: u.id, slug: 'event-' + evId, title: body.title || 'Sự kiện mới',
          event_type: body.event_type || 'Thiệp cưới', bride_name: body.bride_name || '', groom_name: body.groom_name || '',
          host_name: body.host_name || '', event_date: body.event_date || '', event_time: body.event_time || '',
          venue: body.venue || '', maps_url: body.maps_url || '', schedule_json: '[]',
          invitation_text: body.invitation_text || '', photo_data: body.photo_data || '',
          color_theme: body.color_theme || 'sage_cream', font_family: body.font_family || 'serif_classic',
          max_per_table: 10, reserve_tables: 2, is_demo: 1
        };
        store.events.unshift(createdEvent);
        (body.guest_names || []).forEach((g) => {
          const gid = ++store.nextId;
          store.guests.push({
            id: gid, event_id: evId, token: 'g-demo-' + gid, name: g.name || String(g),
            guest_group: g.guest_group || 'Khách mời', phone: g.phone || '',
            attendees_count: 1, rsvp_status: 'pending', wishes: '', notes: ''
          });
        });
      }
      saveStaticStore(store);
      return { design, event: createdEvent };
    }

    if (path === '/orders' && method === 'POST') {
      const id = ++store.nextId;
      const order = {
        id, order_code: 'YEN-DEMO-' + id, customer_name: body.customer_name, customer_phone: body.customer_phone,
        package_name: body.package_name, total_price: Number(body.total_price || 0),
        referral_code: String(body.referral_code || '').toUpperCase(), status: 'Mới tiếp nhận (Demo tĩnh)', is_demo: 1
      };
      store.orders.unshift(order);
      if (order.referral_code) {
        const pt = store.partners.find((p) => p.referral_code.toUpperCase() === order.referral_code);
        if (pt) {
          pt.orders_count += 1;
          pt.total_revenue += order.total_price;
        }
      }
      saveStaticStore(store);
      return { order };
    }

    if (path === '/partners/register' && method === 'POST') {
      const id = ++store.nextId;
      const partner = {
        id, name: body.name, partner_type: body.partner_type || 'Wedding Planner',
        referral_code: 'YEN-B2B-' + id, contact_phone: body.contact_phone,
        commission_terms: 'Theo thỏa thuận', orders_count: 0, total_revenue: 0, is_demo: 1
      };
      store.partners.push(partner);
      saveStaticStore(store);
      return { partner };
    }

    if (path === '/events' && method === 'GET') {
      requireStaticAuth();
      return { events: store.events };
    }

    if (path === '/events' && method === 'POST') {
      const u = requireStaticAuth();
      const evId = ++store.nextId;
      const ev = {
        id: evId, owner_id: u.id, slug: 'ev-' + evId, ...body,
        schedule_json: '[]', max_per_table: 10, reserve_tables: 2, is_demo: 1
      };
      store.events.unshift(ev);
      store.reminders.push(
        { id: ++store.nextId, event_id: evId, timing_type: '2_days', channel: 'Zalo ZNS', message_template: 'YÊN kính nhắc: Còn 2 ngày nữa là đến ' + ev.title, integration_status: 'chua_tich_hop_api', demo_log_status: 'Chưa tích hợp API thật (Demo)', logged_at: null, sample_response: 'Chế độ Demo tĩnh' }
      );
      saveStaticStore(store);
      return { event: ev };
    }

    m = path.match(/^\/events\/(\d+)$/);
    if (m && method === 'DELETE') {
      requireStaticAuth();
      const evId = Number(m[1]);
      store.events = store.events.filter((e) => Number(e.id) !== evId);
      store.guests = store.guests.filter((g) => Number(g.event_id) !== evId);
      store.gifts = store.gifts.filter((gf) => Number(gf.event_id) !== evId);
      saveStaticStore(store);
      return { ok: true };
    }

    m = path.match(/^\/events\/(\d+)\/overview$/);
    if (m && method === 'GET') {
      requireStaticAuth();
      const evId = Number(m[1]);
      const event = store.events.find((e) => Number(e.id) === evId);
      if (!event) throw new Error('Không tìm thấy sự kiện.');
      const guests = store.guests.filter((g) => Number(g.event_id) === evId);
      const reminders = store.reminders.filter((r) => Number(r.event_id) === evId);
      const gifts = store.gifts.filter((gf) => Number(gf.event_id) === evId);
      const attending = guests.filter((g) => g.rsvp_status === 'attending');
      const declined = guests.filter((g) => g.rsvp_status === 'declined');
      const pending = guests.filter((g) => g.rsvp_status === 'pending');
      const expectedAttendees = attending.reduce((s, g) => s + Number(g.attendees_count || 0), 0);
      const pendingAttendees = pending.reduce((s, g) => s + Number(g.attendees_count || 0), 0);
      const responseRate = guests.length ? Math.round(((attending.length + declined.length) / guests.length) * 1000) / 10 : 0;
      const maxPer = Math.max(1, Number(event.max_per_table || 10));
      const reserve = Math.max(0, Number(event.reserve_tables || 2));
      const expectedTables = Math.ceil(expectedAttendees / maxPer);
      return {
        event, guests, reminders, gifts,
        stats: {
          total_guests: guests.length,
          attending_guests: attending.length,
          declined_guests: declined.length,
          pending_guests: pending.length,
          expected_attendees: expectedAttendees,
          pending_attendees: pendingAttendees,
          response_rate: responseRate,
          max_per_table: maxPer,
          reserve_tables: reserve,
          expected_tables: expectedTables,
          suggested_tables: expectedTables + reserve,
          total_gift_cash: gifts.reduce((s, gf) => s + Number(gf.cash_amount || 0), 0)
        }
      };
    }

    m = path.match(/^\/events\/(\d+)\/tables$/);
    if (m && method === 'PUT') {
      requireStaticAuth();
      const ev = store.events.find((e) => Number(e.id) === Number(m[1]));
      if (ev) {
        ev.max_per_table = Number(body.max_per_table || 10);
        ev.reserve_tables = Number(body.reserve_tables || 2);
        saveStaticStore(store);
      }
      return { ok: true };
    }

    m = path.match(/^\/events\/(\d+)\/guests$/);
    if (m && method === 'POST') {
      requireStaticAuth();
      const id = ++store.nextId;
      const g = {
        id, event_id: Number(m[1]), token: 'g-demo-' + id, name: body.name,
        guest_group: body.guest_group || 'Khách mời', phone: body.phone || '',
        attendees_count: Number(body.attendees_count || 1), rsvp_status: body.rsvp_status || 'pending',
        wishes: '', notes: body.notes || ''
      };
      store.guests.push(g);
      saveStaticStore(store);
      return { guest: g };
    }

    m = path.match(/^\/events\/(\d+)\/guests\/import$/);
    if (m && method === 'POST') {
      requireStaticAuth();
      const list = body.guests || [];
      list.forEach((item) => {
        const id = ++store.nextId;
        store.guests.push({
          id, event_id: Number(m[1]), token: 'g-demo-' + id, name: item.name,
          guest_group: item.guest_group || 'Khách mời', phone: item.phone || '',
          attendees_count: Number(item.attendees_count || 1), rsvp_status: 'pending', wishes: '', notes: 'Nhập từ Excel'
        });
      });
      saveStaticStore(store);
      return { imported: list.length };
    }

    m = path.match(/^\/guests\/(\d+)$/);
    if (m && method === 'PUT') {
      requireStaticAuth();
      const g = store.guests.find((x) => Number(x.id) === Number(m[1]));
      if (g) Object.assign(g, body);
      saveStaticStore(store);
      return { guest: g };
    }
    if (m && method === 'DELETE') {
      requireStaticAuth();
      store.guests = store.guests.filter((x) => Number(x.id) !== Number(m[1]));
      saveStaticStore(store);
      return { ok: true };
    }

    m = path.match(/^\/reminders\/(\d+)$/);
    if (m && method === 'PUT') {
      requireStaticAuth();
      const r = store.reminders.find((x) => Number(x.id) === Number(m[1]));
      if (r) {
        r.message_template = body.message_template || r.message_template;
        if (body.test_log) {
          r.demo_log_status = 'Đã lưu nhật ký thử nghiệm (Chưa gửi thật – chưa tích hợp API)';
          r.logged_at = new Date().toISOString();
        }
      }
      saveStaticStore(store);
      return { reminder: r };
    }

    m = path.match(/^\/events\/(\d+)\/gifts$/);
    if (m && method === 'POST') {
      requireStaticAuth();
      const id = ++store.nextId;
      const gf = { id, event_id: Number(m[1]), ...body, cash_amount: Number(body.cash_amount || 0) };
      store.gifts.unshift(gf);
      saveStaticStore(store);
      return { gift: gf };
    }

    m = path.match(/^\/gifts\/(\d+)$/);
    if (m && method === 'PUT') {
      requireStaticAuth();
      const gf = store.gifts.find((x) => Number(x.id) === Number(m[1]));
      if (gf) Object.assign(gf, body, { cash_amount: Number(body.cash_amount || 0) });
      saveStaticStore(store);
      return { gift: gf };
    }
    if (m && method === 'DELETE') {
      requireStaticAuth();
      store.gifts = store.gifts.filter((x) => Number(x.id) !== Number(m[1]));
      saveStaticStore(store);
      return { ok: true };
    }

    // --- ADMIN ROUTES ---
    if (path.indexOf('/admin/') === 0) {
      const u = requireStaticAuth();
      if (u.role !== 'admin') throw new Error('Chỉ tài khoản Quản trị viên (Admin) mới được truy cập dữ liệu kinh doanh.');

      if (path === '/admin/business') {
        const monthly = store.finance_fixed_costs.reduce((s, c) => s + Number(c.monthly_amount || 0), 0);
        return {
          settings: store.finance_settings,
          monthly_fixed_total: monthly,
          annual_fixed_total: monthly * 12,
          products: store.finance_products,
          fixed_costs: store.finance_fixed_costs,
          capital_allocation: store.finance_capital_allocation,
          partners: store.partners,
          orders: store.orders
        };
      }
      m = path.match(/^\/admin\/business\/product\/(\d+)$/);
      if (m && method === 'PUT') {
        const p = store.finance_products.find((x) => Number(x.id) === Number(m[1]));
        if (p) {
          p.sell_price = Number(body.sell_price || 0);
          p.cost_price = Number(body.cost_price || 0);
          p.gross_profit = p.sell_price - p.cost_price;
        }
        saveStaticStore(store);
        return { ok: true };
      }
      m = path.match(/^\/admin\/business\/fixed-cost\/(\d+)$/);
      if (m && method === 'PUT') {
        const c = store.finance_fixed_costs.find((x) => Number(x.id) === Number(m[1]));
        if (c) c.monthly_amount = Number(body.monthly_amount || 0);
        saveStaticStore(store);
        return { ok: true };
      }
      m = path.match(/^\/admin\/business\/capital\/(\d+)$/);
      if (m && method === 'PUT') {
        const a = store.finance_capital_allocation.find((x) => Number(x.id) === Number(m[1]));
        if (a) {
          a.percentage = Number(body.percentage || 0);
          a.amount = Number(body.amount || 0);
        }
        saveStaticStore(store);
        return { ok: true };
      }
      if (path === '/admin/business/settings' && method === 'PUT') {
        store.finance_settings.initial_capital = Number(body.initial_capital || 0);
        store.finance_settings.break_even_note = body.break_even_note || store.finance_settings.break_even_note;
        saveStaticStore(store);
        return { ok: true };
      }
      m = path.match(/^\/admin\/orders\/(\d+)$/);
      if (m && method === 'PUT') {
        const o = store.orders.find((x) => Number(x.id) === Number(m[1]));
        if (o) o.status = body.status;
        saveStaticStore(store);
        return { ok: true };
      }
      if (path === '/admin/partners' && method === 'POST') {
        const id = ++store.nextId;
        store.partners.push({
          id, name: body.name, partner_type: body.partner_type,
          referral_code: body.referral_code || ('YEN-B2B-' + id),
          contact_phone: body.contact_phone || '', commission_terms: 'Theo thỏa thuận',
          orders_count: 0, total_revenue: 0, is_demo: 1
        });
        saveStaticStore(store);
        return { ok: true };
      }
    }

    throw new Error('Không tìm thấy tài nguyên yêu cầu.');
  }

  async function apiFetch(path, options = {}) {
    if (isStaticMode()) {
      return staticFallback(path, options);
    }
    const opts = {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    };
    try {
      const res = await fetch('/api' + path, opts);
      if (res.status === 404) {
        detectedStaticBackend = true;
        return staticFallback(path, options);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || ('Lỗi HTTP ' + res.status));
      }
      return data;
    } catch (err) {
      if (err && err.name === 'TypeError') {
        detectedStaticBackend = true;
        return staticFallback(path, options);
      }
      throw err;
    }
  }

  function MotifIllustration({ motif, accent, secondary }) {
    if (motif === 'floral_peony' || motif === 'floral_garden') {
      return html`
        <svg viewBox="0 0 220 56" style=${{ width: '170px', height: '44px', margin: '0 auto' }}>
          <path d="M20 30 Q65 10 110 28 Q155 10 200 30" fill="none" stroke=${accent} stroke-width="1.3" opacity="0.65" />
          <circle cx="110" cy="26" r="11" fill=${secondary} opacity="0.22" />
          <circle cx="98" cy="24" r="8" fill=${accent} opacity="0.25" />
          <circle cx="122" cy="24" r="8" fill=${accent} opacity="0.25" />
          <circle cx="110" cy="22" r="6" fill=${secondary} opacity="0.55" />
          <path d="M72 28 Q82 18 90 26 M148 28 Q138 18 130 26" fill="none" stroke=${accent} stroke-width="1.2" />
        </svg>
      `;
    }
    if (motif === 'gold_crest' || motif === 'wax_seal') {
      return html`
        <svg viewBox="0 0 200 56" style=${{ width: '160px', height: '44px', margin: '0 auto' }}>
          <line x1="15" y1="28" x2="72" y2="28" stroke=${secondary} stroke-width="1.1" />
          <circle cx="100" cy="28" r="18" fill="none" stroke=${secondary} stroke-width="1.4" />
          <circle cx="100" cy="28" r="14" fill="none" stroke=${accent} stroke-width="0.9" stroke-dasharray="3 2" />
          <text x="100" y="33" text-anchor="middle" fill=${accent} font-size="13" font-family="Georgia, serif" font-weight="700">YÊN</text>
          <line x1="128" y1="28" x2="185" y2="28" stroke=${secondary} stroke-width="1.1" />
        </svg>
      `;
    }
    return html`
      <svg viewBox="0 0 220 56" style=${{ width: '170px', height: '44px', margin: '0 auto' }}>
        <path d="M25 32 Q70 28 100 18 Q130 28 195 32" fill="none" stroke=${accent} stroke-width="1.2" opacity="0.7" />
        <ellipse cx="86" cy="21" rx="8" ry="3.5" transform="rotate(-24 86 21)" fill=${accent} opacity="0.28" />
        <ellipse cx="102" cy="17" rx="7" ry="3.2" transform="rotate(14 102 17)" fill=${secondary} opacity="0.45" />
        <ellipse cx="118" cy="21" rx="8" ry="3.5" transform="rotate(24 118 21)" fill=${accent} opacity="0.28" />
        <circle cx="100" cy="28" r="3" fill=${secondary} />
      </svg>
    `;
  }

  function CardArtwork({
    title = 'Lễ Thành Hôn',
    eventType = 'Thiệp cưới',
    brideName = 'Minh Anh',
    groomName = 'Hoàng Nam',
    hostName = '',
    eventDate = '2026-12-20',
    eventTime = '18:00',
    venue = 'Trung tâm Tiệc cưới Vườn Lan, TP.HCM',
    invitationText = 'Trân trọng kính mời Quý vị đến chung vui cùng gia đình chúng tôi.',
    guestName = '',
    photoData = '',
    colorTheme = 'sage_cream',
    fontFamily = 'serif_classic',
    motif = 'botanical_sage',
    compact = false
  }) {
    const pal = PALETTES[colorTheme] || PALETTES.sage_cream;
    const fnt = FONTS[fontFamily] || FONTS.serif_classic;
    const isCouple = eventType === 'Thiệp cưới' || eventType === 'Thiệp kỷ niệm' || (brideName && groomName);
    const displayNames = isCouple
      ? `${brideName || 'Cô Dâu'} & ${groomName || 'Chú Rể'}`
      : (hostName || title);

    const formattedDate = eventDate
      ? eventDate.split('-').reverse().join(' / ')
      : '20 / 12 / 2026';

    return html`
      <div
        style=${{
          background: pal.surface,
          border: `1.5px solid ${pal.border}`,
          borderRadius: compact ? '14px' : '22px',
          padding: compact ? '18px 14px' : '32px 26px',
          width: '100%',
          maxWidth: compact ? '270px' : '440px',
          margin: '0 auto',
          position: 'relative',
          boxShadow: '0 14px 36px rgba(36, 59, 47, 0.08)',
          color: pal.text,
          textAlign: 'center',
          overflow: 'hidden'
        }}
      >
        <div
          style=${{
            border: `1px solid ${pal.secondary}`,
            borderRadius: compact ? '10px' : '16px',
            padding: compact ? '14px 12px' : '26px 20px',
            background: `linear-gradient(180deg, ${pal.bg} 0%, ${pal.surface} 100%)`
          }}
        >
          <div style=${{ fontSize: compact ? '10px' : '11.5px', letterSpacing: '0.18em', textTransform: 'uppercase', color: pal.accent, fontWeight: 700, marginBottom: '6px' }}>
            ${eventType} • YÊN PAPER & CARD
          </div>

          <${MotifIllustration} motif=${motif} accent=${pal.accent} secondary=${pal.secondary} />

          ${guestName ? html`
            <div style=${{
              margin: compact ? '6px auto' : '12px auto',
              padding: compact ? '4px 10px' : '7px 14px',
              background: pal.bg,
              border: `1px dashed ${pal.secondary}`,
              borderRadius: '999px',
              display: 'inline-block',
              fontSize: compact ? '11px' : '13px',
              fontWeight: 600,
              color: pal.accent
            }}>
              Trân trọng kính mời: <strong>${guestName}</strong>
            </div>
          ` : null}

          ${photoData && !compact ? html`
            <div style=${{ margin: '12px auto', width: '124px', height: '124px', borderRadius: '50%', overflow: 'hidden', border: `2px solid ${pal.secondary}`, boxShadow: '0 6px 18px rgba(0,0,0,0.08)' }}>
              <img src=${photoData} alt="Ảnh sự kiện" style=${{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ` : null}

          <div
            style=${{
              fontFamily: fnt.family,
              fontSize: compact ? '21px' : '32px',
              fontWeight: 700,
              lineHeight: 1.2,
              color: pal.text,
              margin: compact ? '8px 0 6px' : '12px 0 10px'
            }}
          >
            ${displayNames}
          </div>

          <div style=${{ fontSize: compact ? '11.5px' : '13.5px', color: pal.accent, fontWeight: 600, marginBottom: '10px' }}>
            ${title}
          </div>

          ${!compact ? html`
            <p style=${{ fontSize: '13.5px', color: '#56605a', margin: '0 auto 16px', maxWidth: '340px', lineHeight: 1.55 }}>
              ${invitationText}
            </p>
          ` : null}

          <div
            style=${{
              borderTop: `1px solid ${pal.border}`,
              borderBottom: `1px solid ${pal.border}`,
              padding: compact ? '8px 4px' : '12px 8px',
              margin: compact ? '8px 0' : '14px 0',
              fontSize: compact ? '11px' : '13px'
            }}
          >
            <div style=${{ fontWeight: 700, color: pal.text }}>
              ${eventTime || '18:00'} • Ngày ${formattedDate}
            </div>
            <div style=${{ color: '#5f6862', marginTop: '3px', fontSize: compact ? '10.5px' : '12.5px' }}>
              ${venue || 'Địa điểm tổ chức sự kiện'}
            </div>
          </div>

          <div style=${{ fontSize: compact ? '9.5px' : '11px', letterSpacing: '0.12em', color: pal.secondary, textTransform: 'uppercase', fontWeight: 700 }}>
            Lưu giữ khoảnh khắc • Gửi trao lời yêu thương
          </div>
        </div>
      </div>
    `;
  }

  function DoughnutChart({ data, title, centerLabel, centerValue }) {
    const [hovered, setHovered] = useState(null);
    const total = data.reduce((s, d) => s + Number(d.value || 0), 0);
    const radius = 72;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return html`
      <div className="surface-card">
        <h4 className="serif" style=${{ margin: '0 0 14px', fontSize: '20px', color: 'var(--sage-deep)' }}>${title}</h4>
        <div style=${{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '20px', justifyContent: 'center' }}>
          <div style=${{ position: 'relative', width: '190px', height: '190px' }}>
            <svg viewBox="0 0 200 200" style=${{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              ${total === 0 ? html`
                <circle cx="100" cy="100" r=${radius} fill="none" stroke="#efe8dc" stroke-width="26" />
              ` : data.map((item, idx) => {
                const val = Number(item.value || 0);
                const frac = val / total;
                const dash = frac * circumference;
                const currOffset = offset;
                offset += dash;
                return html`
                  <circle
                    key=${idx}
                    cx="100"
                    cy="100"
                    r=${radius}
                    fill="none"
                    stroke=${item.color}
                    stroke-width=${hovered === idx ? '30' : '25'}
                    stroke-dasharray=${`${dash} ${circumference - dash}`}
                    stroke-dashoffset=${-currOffset}
                    style=${{ transition: 'stroke-width 0.15s ease', cursor: 'pointer' }}
                    onMouseEnter=${() => setHovered(idx)}
                    onMouseLeave=${() => setHovered(null)}
                  />
                `;
              })}
            </svg>
            <div style=${{
              position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', textAlign: 'center', pointerEvents: 'none', padding: '18px'
            }}>
              <span style=${{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>
                ${hovered !== null && data[hovered] ? data[hovered].label : centerLabel}
              </span>
              <strong style=${{ fontSize: '15px', color: 'var(--sage-deep)', marginTop: '2px' }}>
                ${hovered !== null && data[hovered] ? data[hovered].displayValue : centerValue}
              </strong>
            </div>
          </div>

          <div style=${{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            ${data.map((item, idx) => html`
              <div
                key=${idx}
                onMouseEnter=${() => setHovered(idx)}
                onMouseLeave=${() => setHovered(null)}
                style=${{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
                  padding: '6px 10px', borderRadius: '8px',
                  background: hovered === idx ? 'var(--beige)' : 'transparent',
                  fontSize: '13px', cursor: 'pointer'
                }}
              >
                <span style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style=${{ width: '10px', height: '10px', borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                  <span>${item.label}</span>
                </span>
                <strong style=${{ color: 'var(--sage-deep)', whiteSpace: 'nowrap' }}>${item.displayValue}</strong>
              </div>
            `)}
          </div>
        </div>
      </div>
    `;
  }

  function BarComparisonChart({ items, title, primaryLabel, secondaryLabel }) {
    const maxVal = Math.max(1, ...items.flatMap((i) => [Number(i.primary || 0), Number(i.secondary || 0)]));
    return html`
      <div className="surface-card">
        <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
          <h4 className="serif" style=${{ margin: 0, fontSize: '20px', color: 'var(--sage-deep)' }}>${title}</h4>
          <div style=${{ display: 'flex', gap: '14px', fontSize: '12px' }}>
            <span style=${{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style=${{ width: '10px', height: '10px', background: '#4A6355', borderRadius: '2px' }} /> ${primaryLabel}
            </span>
            <span style=${{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style=${{ width: '10px', height: '10px', background: '#D7A9A9', borderRadius: '2px' }} /> ${secondaryLabel}
            </span>
          </div>
        </div>
        <div style=${{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          ${items.map((item, idx) => {
            const w1 = Math.round((Number(item.primary || 0) / maxVal) * 100);
            const w2 = Math.round((Number(item.secondary || 0) / maxVal) * 100);
            return html`
              <div key=${idx}>
                <div style=${{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
                  <strong>${item.label}</strong>
                  <span style=${{ color: 'var(--muted)' }}>
                    ${formatVND(item.primary)} / ${formatVND(item.secondary)}
                  </span>
                </div>
                <div style=${{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style=${{ background: '#f0ebe2', borderRadius: '6px', height: '10px', overflow: 'hidden' }}>
                    <div style=${{ width: w1 + '%', height: '100%', background: '#4A6355', borderRadius: '6px' }} />
                  </div>
                  <div style=${{ background: '#f0ebe2', borderRadius: '6px', height: '10px', overflow: 'hidden' }}>
                    <div style=${{ width: w2 + '%', height: '100%', background: '#D7A9A9', borderRadius: '6px' }} />
                  </div>
                </div>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  function HorizontalBarChart({ items, title, barColor = '#BFA16A' }) {
    const maxVal = Math.max(1, ...items.map((i) => Number(i.value || 0)));
    return html`
      <div className="surface-card">
        <h4 className="serif" style=${{ margin: '0 0 16px', fontSize: '20px', color: 'var(--sage-deep)' }}>${title}</h4>
        <div style=${{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          ${items.map((item, idx) => {
            const pct = Math.round((Number(item.value || 0) / maxVal) * 100);
            return html`
              <div key=${idx}>
                <div style=${{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span>${item.label}</span>
                  <strong style=${{ color: 'var(--sage-deep)' }}>${item.displayValue || formatVND(item.value)}</strong>
                </div>
                <div style=${{ background: '#f0ebe2', borderRadius: '999px', height: '12px', overflow: 'hidden' }}>
                  <div style=${{ width: pct + '%', height: '100%', background: item.color || barColor, borderRadius: '999px' }} />
                </div>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  function BreakEvenChart({ monthlyFixed, avgGrossProfit, breakEvenNote }) {
    const maxOrders = 40;
    const width = 540;
    const height = 220;
    const padL = 56;
    const padR = 20;
    const padT = 20;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxProfit = Math.max(monthlyFixed * 1.4, avgGrossProfit * maxOrders);

    const xFor = (orders) => padL + (orders / maxOrders) * plotW;
    const yFor = (val) => padT + plotH - (val / maxProfit) * plotH;

    const beOrders = avgGrossProfit > 0 ? (monthlyFixed / avgGrossProfit) : 23;
    const beX1 = xFor(22);
    const beX2 = xFor(25);

    return html`
      <div className="surface-card">
        <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          <h4 className="serif" style=${{ margin: 0, fontSize: '20px', color: 'var(--sage-deep)' }}>
            Biểu đồ Điểm Hòa Vốn (Tháng)
          </h4>
          <span className="pill-badge gold">Hòa vốn: ${breakEvenNote}</span>
        </div>
        <p style=${{ fontSize: '12.5px', color: 'var(--muted)', margin: '0 0 12px' }}>
          So sánh Lãi gộp tích lũy theo số đơn/tháng (trung bình ~${formatVND(avgGrossProfit)}/đơn) với Chi phí cố định (${formatVND(monthlyFixed)}/tháng).
        </p>
        <div style=${{ width: '100%', overflowX: 'auto' }}>
          <svg viewBox=${`0 0 ${width} ${height}`} style=${{ width: '100%', minWidth: '420px', height: 'auto' }}>
            <rect x=${beX1} y=${padT} width=${beX2 - beX1} height=${plotH} fill="#F5EDD9" opacity="0.85" />
            <line x1=${padL} y1=${padT + plotH} x2=${width - padR} y2=${padT + plotH} stroke="#cfc4b2" stroke-width="1.2" />
            <line x1=${padL} y1=${padT} x2=${padL} y2=${padT + plotH} stroke="#cfc4b2" stroke-width="1.2" />
            <line x1=${padL} y1=${yFor(monthlyFixed)} x2=${width - padR} y2=${yFor(monthlyFixed)} stroke="#B5777A" stroke-width="2" stroke-dasharray="6 4" />
            <text x=${padL + 6} y=${yFor(monthlyFixed) - 6} font-size="10.5" fill="#9a5256" font-weight="700">
              Chi phí cố định: ${formatVND(monthlyFixed)}
            </text>
            <line x1=${xFor(0)} y1=${yFor(0)} x2=${xFor(maxOrders)} y2=${yFor(avgGrossProfit * maxOrders)} stroke="#4A6355" stroke-width="2.6" />
            <circle cx=${xFor(Math.min(maxOrders, beOrders))} cy=${yFor(monthlyFixed)} r="5.5" fill="#BFA16A" stroke="#243B2F" stroke-width="1.5" />
            <text x=${xFor(23.5)} y=${padT + 14} text-anchor="middle" font-size="10.5" fill="#705525" font-weight="700">
              Vùng hòa vốn (22–25 đơn)
            </text>
            ${[0, 10, 20, 25, 30, 40].map((n) => html`
              <text key=${n} x=${xFor(n)} y=${padT + plotH + 18} text-anchor="middle" font-size="10.5" fill="#626c66">
                ${n} đơn
              </text>
            `)}
          </svg>
        </div>
      </div>
    `;
  }

  window.Yen = {
    html,
    AppContext,
    ZALO_URL,
    PHONE_DISPLAY,
    PALETTES,
    FONTS,
    formatVND,
    apiFetch,
    isStaticMode,
    getStaticDemoCode,
    CardArtwork,
    DoughnutChart,
    BarComparisonChart,
    HorizontalBarChart,
    BreakEvenChart
  };
})();
