# frozen_string_literal: true

require 'json'
require 'securerandom'
require 'time'
require_relative 'db'

module YenSeed
  ENV_FILE = File.expand_path('../.env.local', __dir__)

  def self.load_or_create_local_env!
    env = {}
    if File.exist?(ENV_FILE)
      File.readlines(ENV_FILE, chomp: true).each do |line|
        next if line.strip.empty? || line.strip.start_with?('#')

        k, v = line.split('=', 2)
        env[k.strip] = v.strip if k && v
      end
    end

    changed = false
    unless env['YEN_SESSION_SECRET'] && !env['YEN_SESSION_SECRET'].empty?
      env['YEN_SESSION_SECRET'] = SecureRandom.hex(32)
      changed = true
    end
    unless env['YEN_ADMIN_USERNAME'] && !env['YEN_ADMIN_USERNAME'].empty?
      env['YEN_ADMIN_USERNAME'] = 'admin@yenpaper.vn'
      changed = true
    end
    unless env['YEN_ADMIN_PASSWORD'] && !env['YEN_ADMIN_PASSWORD'].empty?
      env['YEN_ADMIN_PASSWORD'] = "YenAdmin!#{SecureRandom.hex(4)}"
      changed = true
    end
    unless env['YEN_HOST_USERNAME'] && !env['YEN_HOST_USERNAME'].empty?
      env['YEN_HOST_USERNAME'] = 'host@yenpaper.vn'
      changed = true
    end
    unless env['YEN_HOST_PASSWORD'] && !env['YEN_HOST_PASSWORD'].empty?
      env['YEN_HOST_PASSWORD'] = "YenHost!#{SecureRandom.hex(4)}"
      changed = true
    end

    if changed
      content = <<~ENV
        # YÊN Paper & Card - Local Runtime Credentials (Gitignored)
        YEN_SESSION_SECRET=#{env['YEN_SESSION_SECRET']}
        YEN_ADMIN_USERNAME=#{env['YEN_ADMIN_USERNAME']}
        YEN_ADMIN_PASSWORD=#{env['YEN_ADMIN_PASSWORD']}
        YEN_HOST_USERNAME=#{env['YEN_HOST_USERNAME']}
        YEN_HOST_PASSWORD=#{env['YEN_HOST_PASSWORD']}
      ENV
      File.write(ENV_FILE, content)
    end

    env.each { |k, v| ENV[k] ||= v }
    env
  end

  def self.run!
    env = load_or_create_local_env!
    YenDB.init_schema!
    now = Time.now.utc.iso8601

    seed_users!(env, now)
    seed_templates!
    seed_financials!(now)
    seed_partners!
    seed_demo_event_and_orders!(now)
    env
  end

  def self.seed_users!(env, now)
    admin_user = env['YEN_ADMIN_USERNAME']
    admin_pass = env['YEN_ADMIN_PASSWORD']
    host_user = env['YEN_HOST_USERNAME']
    host_pass = env['YEN_HOST_PASSWORD']

    admin_row = YenDB.query_one_params('SELECT id FROM users WHERE username = ?', [admin_user])
    if admin_row
      YenDB.execute_params('UPDATE users SET password_hash = ? WHERE id = ?', [YenDB.hash_password(admin_pass), admin_row['id'].to_i])
    else
      YenDB.execute_params(
        'INSERT INTO users (username, full_name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
        [admin_user, 'Quản trị viên YÊN (VLU Startup)', 'admin', YenDB.hash_password(admin_pass), now]
      )
    end

    host_row = YenDB.query_one_params('SELECT id FROM users WHERE username = ?', [host_user])
    if host_row
      YenDB.execute_params('UPDATE users SET password_hash = ? WHERE id = ?', [YenDB.hash_password(host_pass), host_row['id'].to_i])
    else
      YenDB.execute_params(
        'INSERT INTO users (username, full_name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
        [host_user, 'Minh Anh & Hoàng Nam (Chủ tiệc mẫu)', 'host', YenDB.hash_password(host_pass), now]
      )
    end
  end

  def self.seed_templates!
    count = YenDB.query_one('SELECT COUNT(*) AS cnt FROM templates')['cnt'].to_i
    return if count >= 15

    YenDB.exec('DELETE FROM templates')
    templates = [
      ['an-nhien-sage', 'An Nhiên Lá Sage', 'Thiệp cưới', 'Minimalist', 'Thiết kế tối giản trên nền giấy mỹ thuật trắng kem, viền lá olive xanh sage thanh tao.', 149_000, 500_000, 599_000, 'sage_cream', 'serif_classic', 'botanical_sage', 'Giấy mỹ thuật Conqueror 300gsm + Áo phủ giấy can', 1],
      ['ngoc-lan-pastel', 'Ngọc Lan Hồng Phấn', 'Thiệp cưới', 'Pastel', 'Sắc hồng pastel dịu nhẹ kết hợp họa tiết hoa lan vẽ tay mềm mại và phông chữ bay bổng.', 249_000, 850_000, 999_000, 'pastel_blush', 'serif_romantic', 'floral_peony', 'Giấy mỹ thuật Ý 320gsm ép nhũ vàng nhẹ', 1],
      ['bach-hop-floral', 'Bách Hợp Khu Vườn', 'Thiệp cưới', 'Floral', 'Cảm hứng khu vườn mùa xuân với hoa bách hợp màu nước, phù hợp tiệc cưới ngoài trời.', 249_000, 850_000, 999_000, 'sage_cream', 'serif_romantic', 'floral_garden', 'Giấy cotton 300gsm vân nổi tự nhiên', 1],
      ['hoang-gia-gold', 'Hoàng Gia Khắc Vàng', 'Thiệp cưới', 'Luxury', 'Khung viền kép ánh kim cổ điển kết hợp chữ monogram tinh xảo dành cho tiệc cưới sang trọng.', 249_000, 850_000, 999_000, 'luxury_ivory', 'serif_classic', 'gold_crest', 'Giấy nhung mỹ thuật 350gsm ép kim 2 mặt', 1],
      ['hoai-niem-vintage', 'Hoài Niệm Giấy Dó', 'Thiệp cưới', 'Vintage', 'Tông màu be trầm ấm gợi nét cổ điển thập niên 80 cùng dấu sáp niêm phong tinh tế.', 149_000, 500_000, 599_000, 'warm_beige', 'serif_classic', 'wax_seal', 'Giấy kraft mỹ thuật cao cấp 300gsm', 0],
      ['tuoi-dep-pastel', 'Tuổi Đẹp Mây Hồng', 'Thiệp sinh nhật', 'Pastel', 'Bố cục nhẹ nhàng với dải màu hồng phấn – kem sữa, thích hợp tiệc sinh nhật ấm cúng.', 149_000, 500_000, 599_000, 'pastel_blush', 'sans_modern', 'ribbon_pastel', 'Giấy couche mờ 300gsm bo góc tinh tế', 1],
      ['binh-yen-minimal', 'Bình Yên Tối Giản', 'Thiệp sinh nhật', 'Minimalist', 'Typography hiện đại nổi bật giữa khoảng trắng thoáng rộng, dễ đọc cho mọi lứa tuổi.', 149_000, 500_000, 599_000, 'sage_cream', 'sans_modern', 'arch_frame', 'Giấy mỹ thuật kem mịn 280gsm', 0],
      ['hoa-cuc-vintage', 'Hương Cúc Mùa Thu', 'Thiệp sinh nhật', 'Vintage', 'Họa tiết hoa cúc dại mộc mạc cùng lịch trình tiệc thân mật bên gia đình và bạn bè.', 149_000, 500_000, 599_000, 'warm_beige', 'serif_romantic', 'floral_garden', 'Giấy gân mỹ thuật 300gsm', 0],
      ['thap-nien-ky-niem', 'Dấu Ấn Kỷ Niệm', 'Thiệp kỷ niệm', 'Luxury', 'Tôn vinh hành trình gắn bó với bố cục khung ảnh đôi và bảng timeline cột mốc đáng nhớ.', 249_000, 850_000, 999_000, 'luxury_ivory', 'serif_classic', 'gold_crest', 'Giấy ánh ngọc trai 320gsm', 1],
      ['mua-hoa-ky-niem', 'Mùa Hoa Bên Nhau', 'Thiệp kỷ niệm', 'Floral', 'Sắc hoa pastel thanh lịch dành cho lễ kỷ niệm ngày cưới, lễ đính hôn hoặc tiệc gia đình.', 249_000, 850_000, 999_000, 'pastel_blush', 'serif_romantic', 'floral_peony', 'Giấy cotton nhập khẩu 300gsm', 0],
      ['am-ap-ky-niem', 'Ấm Áp Sum Vầy', 'Thiệp kỷ niệm', 'Pastel', 'Gam màu kem – be dịu mắt, nút RSVP cỡ lớn thân thiện với người lớn tuổi trong gia đình.', 149_000, 500_000, 599_000, 'warm_beige', 'sans_modern', 'botanical_sage', 'Giấy mỹ thuật kem 300gsm', 0],
      ['khai-truong-thanh-dat', 'Khai Trương Khởi Sắc', 'Thiệp khai trương', 'Luxury', 'Trang trọng và hiện đại cho buổi lễ ra mắt cửa hàng, showroom, văn phòng doanh nghiệp.', 249_000, 850_000, 999_000, 'sage_cream', 'serif_classic', 'gold_crest', 'Giấy mỹ thuật 350gsm ép kim logo', 0],
      ['khoi-dau-minimal', 'Khởi Đầu Tinh Gọn', 'Thiệp khai trương', 'Minimalist', 'Bố cục rõ ràng gồm giờ đón khách, nghi thức cắt băng và bản đồ Google Maps chỉ đường.', 149_000, 500_000, 599_000, 'warm_beige', 'sans_modern', 'arch_frame', 'Giấy mỹ thuật 300gsm', 0],
      ['da-tiec-su-kien', 'Dạ Tiệc Tri Ân', 'Thiệp sự kiện', 'Luxury', 'Phù hợp Year End Party, Gala Dinner, hội thảo và sự kiện doanh nghiệp chuyên nghiệp.', 249_000, 850_000, 999_000, 'luxury_ivory', 'sans_modern', 'gold_crest', 'Giấy mỹ thuật đen/kem ép nhũ', 0],
      ['xanh-ben-vung', 'Gặp Mặt Mùa Hạ', 'Thiệp sự kiện', 'Floral', 'Họa tiết lá xanh nhẹ nhàng dành cho workshop, họp lớp và sự kiện cộng đồng Đại học Văn Lang.', 149_000, 500_000, 599_000, 'sage_cream', 'serif_romantic', 'botanical_sage', 'Giấy tái chế mỹ thuật thân thiện môi trường', 0]
    ]

    templates.each do |t|
      YenDB.execute_params(
        <<~SQL,
          INSERT INTO templates (slug, name, category, style, description, price_digital, price_print, price_combo, default_palette, default_font, motif, paper_spec, featured)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        SQL
        t
      )
    end
  end

  def self.seed_financials!(now)
    unless YenDB.query_one('SELECT id FROM finance_settings WHERE id = 1')
      YenDB.execute_params(
        'INSERT INTO finance_settings (id, initial_capital, break_even_note, updated_at) VALUES (1, ?, ?, ?)',
        [50_000_000, 'khoảng 22–25 đơn/tháng', now]
      )
    end

    if YenDB.query_one('SELECT COUNT(*) AS cnt FROM finance_products')['cnt'].to_i.zero?
      products = [
        ['Thiệp số Cơ bản', 149_000, 25_000, 124_000],
        ['Thiệp số Cao cấp', 249_000, 55_000, 194_000],
        ['Thiệp in Cơ bản (100 thiệp)', 500_000, 390_000, 110_000],
        ['Thiệp in Cao cấp (100 thiệp)', 850_000, 580_000, 270_000],
        ['Combo Cơ bản', 599_000, 420_000, 179_000],
        ['Combo Cao cấp', 999_000, 620_000, 379_000]
      ]
      products.each do |p|
        YenDB.execute_params(
          'INSERT INTO finance_products (name, sell_price, cost_price, gross_profit) VALUES (?, ?, ?, ?)',
          p
        )
      end
    end

    if YenDB.query_one('SELECT COUNT(*) AS cnt FROM finance_fixed_costs')['cnt'].to_i.zero?
      # Exact sum: 35,150 + 220,000 + 150,000 + 1,500,000 + 250,000 + 1,650,000 + 500,000 = 4,305,150 VNĐ/tháng (51,661,800 VNĐ/năm)
      costs = [
        ['Tên miền', 35_150],
        ['Hosting', 220_000],
        ['Canva Pro', 150_000],
        ['Marketing', 1_500_000],
        ['Internet', 250_000],
        ['Nhân sự', 1_650_000],
        ['Hành chính', 500_000]
      ]
      costs.each do |c|
        YenDB.execute_params('INSERT INTO finance_fixed_costs (category, monthly_amount) VALUES (?, ?)', c)
      end
    end

    if YenDB.query_one('SELECT COUNT(*) AS cnt FROM finance_capital_allocation')['cnt'].to_i.zero?
      allocs = [
        ['Marketing & Ads', 40, 20_000_000],
        ['Công nghệ & Hosting', 30, 15_000_000],
        ['Nhân sự & Vận hành', 20, 10_000_000],
        ['Dự phòng', 10, 5_000_000]
      ]
      allocs.each do |a|
        YenDB.execute_params('INSERT INTO finance_capital_allocation (category, percentage, amount) VALUES (?, ?, ?)', a)
      end
    end
  end

  def self.seed_partners!
    return unless YenDB.query_one('SELECT COUNT(*) AS cnt FROM partners')['cnt'].to_i.zero?

    partners = [
      ['Lá & Hoa Wedding Planner', 'Wedding Planner', 'YEN-LAHOA', '0908112233', 'Theo thỏa thuận', 8, 6_450_000, 1],
      ['Mơ Studio Bridal', 'Studio chụp ảnh cưới', 'YEN-MOSTUDIO', '0912334455', 'Theo thỏa thuận', 11, 8_240_000, 1],
      ['White Lotus Riverside', 'Nhà hàng tiệc cưới', 'YEN-LOTUS', '0933556677', 'Theo thỏa thuận', 6, 5_190_000, 1]
    ]
    partners.each do |p|
      YenDB.execute_params(
        <<~SQL,
          INSERT INTO partners (name, partner_type, referral_code, contact_phone, commission_terms, orders_count, total_revenue, is_demo)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        SQL
        p
      )
    end
  end

  def self.seed_demo_event_and_orders!(now)
    host = YenDB.query_one_params('SELECT id FROM users WHERE role = ?', ['host'])
    return unless host

    host_id = host['id'].to_i

    unless YenDB.query_one_params('SELECT id FROM events WHERE slug = ?', ['minh-anh-hoang-nam-demo'])
      schedule = [
        { 'time' => '17:30', 'title' => 'Đón khách & Chụp ảnh lưu niệm' },
        { 'time' => '18:30', 'title' => 'Nghi thức Lễ Thành Hôn' },
        { 'time' => '19:00', 'title' => 'Khai tiệc & Chung vui cùng gia đình' },
        { 'time' => '20:30', 'title' => 'Giao lưu & Tri ân khách mời' }
      ].to_json

      YenDB.execute_params(
        <<~SQL,
          INSERT INTO events (owner_id, slug, title, event_type, bride_name, groom_name, host_name, event_date, event_time, venue, maps_url, schedule_json, invitation_text, photo_data, color_theme, font_family, max_per_table, reserve_tables, is_demo, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
        SQL
        [
          host_id,
          'minh-anh-hoang-nam-demo',
          'Lễ Thành Hôn Minh Anh & Hoàng Nam (Mẫu thuyết trình)',
          'Thiệp cưới',
          'Nguyễn Minh Anh',
          'Trần Hoàng Nam',
          'Gia đình Minh Anh & Hoàng Nam',
          '2026-12-20',
          '18:00',
          'Trung tâm Tiệc cưới Vườn Lan, 69/68 Đặng Thùy Trâm, P.13, Bình Thạnh, TP.HCM',
          'https://maps.google.com/?q=69/68+Dang+Thuy+Tram+Binh+Thanh+Ho+Chi+Minh',
          schedule,
          'Trân trọng kính mời Quý vị đến chung vui cùng hai gia đình trong ngày trọng đại của chúng con. Sự hiện diện của Quý vị là niềm vinh hạnh lớn nhất!',
          '',
          'sage_cream',
          'serif_classic',
          10,
          2,
          now
        ]
      )
    end

    event = YenDB.query_one_params('SELECT id FROM events WHERE slug = ?', ['minh-anh-hoang-nam-demo'])
    event_id = event['id'].to_i

    if YenDB.query_one_params('SELECT COUNT(*) AS cnt FROM guests WHERE event_id = ?', [event_id])['cnt'].to_i.zero?
      demo_guests = [
        ['guest-demo-01', 'Cô Ba Hương', 'Gia đình Nhà Gái', '0901234001', 2, 'attending', 'Chúc hai cháu trăm năm hạnh phúc!', 'Bàn ưu tiên gần sân khấu'],
        ['guest-demo-02', 'Chú Tư Hùng', 'Gia đình Nhà Gái', '0901234002', 4, 'attending', 'Gia đình chú sẽ có mặt đầy đủ.', 'Đi cùng 2 cháu nhỏ'],
        ['guest-demo-03', 'Bác Sáu Thành', 'Gia đình Nhà Trai', '0901234003', 2, 'attending', 'Chúc mừng hai cháu!', 'Ăn chay 1 suất'],
        ['guest-demo-04', 'Dì Út Lan', 'Gia đình Nhà Trai', '0901234004', 2, 'pending', '', 'Cần gọi xác nhận trước 2 ngày'],
        ['guest-demo-05', 'ThS. Lê Minh Tuấn', 'Giảng viên Văn Lang', '0901234005', 1, 'attending', 'Chúc mừng dự án và ngày vui của hai bạn!', 'Khách VIP'],
        ['guest-demo-06', 'Nguyễn Thảo Vy', 'Bạn Đại học Văn Lang', '0901234006', 2, 'attending', 'Quẩy hết mình nha Minh Anh ơi!', ''],
        ['guest-demo-07', 'Phạm Quốc Bảo', 'Bạn Đại học Văn Lang', '0901234007', 1, 'attending', 'Chúc mừng hai bạn!', ''],
        ['guest-demo-08', 'Trần Ngọc Hân', 'Bạn Đại học Văn Lang', '0901234008', 1, 'declined', 'Mình bận công tác Hà Nội đúng ngày đó, chúc mừng hai bạn nhiều nhé!', 'Gửi quà sau'],
        ['guest-demo-09', 'Võ Hoàng Khang', 'Bạn Đại học Văn Lang', '0901234009', 2, 'pending', '', ''],
        ['guest-demo-10', 'Lê Mỹ Duyên', 'Đồng nghiệp', '0901234010', 1, 'attending', 'Hẹn gặp tại Vườn Lan nhé!', ''],
        ['guest-demo-11', 'Đặng Tuấn Kiệt', 'Đồng nghiệp', '0901234011', 2, 'attending', 'Chúc đôi uyên ương mãi hạnh phúc.', ''],
        ['guest-demo-12', 'Huỳnh Gia Bảo', 'Đồng nghiệp', '0901234012', 1, 'pending', '', 'Chờ lịch trực'],
        ['guest-demo-13', 'Anh Minh (Lá & Hoa)', 'Đối tác B2B', '0908112233', 2, 'attending', 'Chúc mừng hạnh phúc!', 'Đối tác Wedding Planner'],
        ['guest-demo-14', 'Chị Linh (Mơ Studio)', 'Đối tác B2B', '0912334455', 1, 'attending', 'Hẹn chung vui cùng hai em!', ''],
        ['guest-demo-15', 'Cô Bảy Mai', 'Gia đình Nhà Gái', '0901234015', 2, 'attending', 'Chúc hai con sớm có tin vui.', 'Hỗ trợ chữ to cho người lớn tuổi'],
        ['guest-demo-16', 'Nguyễn Hải Đăng', 'Bạn thân Chú rể', '0901234016', 2, 'attending', 'Lên kèo sớm nhé Nam!', ''],
        ['guest-demo-17', 'Phan Thanh Trúc', 'Bạn thân Cô dâu', '0901234017', 1, 'declined', 'Xin lỗi vì bận lịch thi cuối kỳ.', ''],
        ['guest-demo-18', 'Cậu Mười Phước', 'Gia đình Nhà Trai', '0901234018', 3, 'pending', '', 'Nhà ở Bình Dương']
      ]
      demo_guests.each do |g|
        YenDB.execute_params(
          <<~SQL,
            INSERT INTO guests (event_id, token, name, guest_group, phone, attendees_count, rsvp_status, wishes, notes, updated_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          SQL
          [event_id, *g, now, now]
        )
      end
    end

    if YenDB.query_one_params('SELECT COUNT(*) AS cnt FROM reminders WHERE event_id = ?', [event_id])['cnt'].to_i.zero?
      reminders = [
        ['2_days', 'Zalo ZNS', 'YÊN kính nhắc: Còn 2 ngày nữa là đến Lễ Thành Hôn Minh Anh & Hoàng Nam (18:00, 20/12/2026 tại Vườn Lan). Kính mong Quý khách sắp xếp thời gian tham dự!', 'chua_tich_hop_api', 'Chưa tích hợp API Zalo ZNS thật (Giao diện demo)', nil, 'Chưa kết nối tài khoản OA/ZNS'],
        ['1_day', 'SMS', 'Nhac hen ngay mai 18:00 (20/12/2026): Le Thanh Hon Minh Anh & Hoang Nam tai Vuon Lan, 69/68 Dang Thuy Tram. Han hanh don tiep!', 'chua_tich_hop_api', 'Chưa tích hợp cổng SMS thật (Giao diện demo)', nil, 'Chưa cấu hình Brandname SMS'],
        ['1_day', 'Email', 'Thư nhắc lịch tham dự Lễ Thành Hôn Minh Anh & Hoàng Nam – Kèm bản đồ đường đi và lịch trình chi tiết.', 'chua_tich_hop_api', 'Chưa cấu hình SMTP gửi thật (Giao diện demo)', nil, 'Sẵn sàng kết nối SMTP khi triển khai thực tế']
      ]
      reminders.each do |r|
        YenDB.execute_params(
          <<~SQL,
            INSERT INTO reminders (event_id, timing_type, channel, message_template, integration_status, demo_log_status, logged_at, sample_response)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          SQL
          [event_id, *r]
        )
      end
    end

    if YenDB.query_one_params('SELECT COUNT(*) AS cnt FROM gifts WHERE event_id = ?', [event_id])['cnt'].to_i.zero?
      demo_gifts = [
        ['Cô Ba Hương', 'Gia đình Nhà Gái', 2_000_000, 'Kiềng vàng kỷ niệm', 'Mừng cưới từ sáng sớm', 'da_dap_le', 'Lễ Vu Quy em họ', '2027-02-15'],
        ['Chú Tư Hùng', 'Gia đình Nhà Gái', 3_000_000, '', 'Phong bì đỏ', 'chua_dap_le', 'Tân gia nhà chú Tư', '2027-03-10'],
        ['ThS. Lê Minh Tuấn', 'Giảng viên Văn Lang', 1_000_000, 'Bộ ấm trà gốm', 'Gửi trực tiếp tại bàn lễ tân', 'khong_can', 'Tri ân 20/11', '2027-11-20'],
        ['Nguyễn Thảo Vy', 'Bạn Đại học Văn Lang', 1_000_000, '', 'Chuyển khoản', 'chua_dap_le', 'Đám cưới Thảo Vy', '2027-05-22'],
        ['Trần Ngọc Hân', 'Bạn Đại học Văn Lang', 500_000, 'Khung ảnh handmade', 'Gửi trước tiệc vì bận công tác', 'chua_dap_le', 'Sinh nhật Ngọc Hân', '2027-01-18'],
        ['Đặng Tuấn Kiệt', 'Đồng nghiệp', 1_000_000, '', '', 'da_dap_le', 'Thôi nôi con anh Kiệt', '2026-12-28']
      ]
      demo_gifts.each do |gf|
        YenDB.execute_params(
          <<~SQL,
            INSERT INTO gifts (event_id, guest_name, relationship, cash_amount, gift_item, notes, return_status, return_occasion, return_reminder_date, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          SQL
          [event_id, *gf, now, now]
        )
      end
    end

    if YenDB.query_one('SELECT COUNT(*) AS cnt FROM orders')['cnt'].to_i.zero?
      demo_orders = [
        ['YEN-2026-101', nil, host_id, 'Nguyễn Minh Anh', '0901234567', 'minhanh@example.com', 'Combo Cao cấp', 1, 999_000, 'YEN-LAHOA', 'Demo đơn hàng mẫu Combo Cao cấp cho thuyết trình', 'Đã xác nhận (Mẫu)', 1],
        ['YEN-2026-102', nil, nil, 'Trần Gia Huy', '0909888777', 'giahuy@example.com', 'Thiệp số Cao cấp', 1, 249_000, 'YEN-MOSTUDIO', 'Đơn mẫu giới thiệu từ Mơ Studio', 'Đang thiết kế (Mẫu)', 1],
        ['YEN-2026-103', nil, nil, 'Lê Bảo Ngọc', '0938111222', 'baongoc@example.com', 'Combo Cơ bản', 1, 599_000, '', 'Mẫu thiệp An Nhiên Lá Sage', 'Hoàn tất (Mẫu)', 1]
      ]
      demo_orders.each do |o|
        YenDB.execute_params(
          <<~SQL,
            INSERT INTO orders (order_code, design_id, user_id, customer_name, customer_phone, customer_email, package_name, quantity, total_price, referral_code, notes, status, is_demo, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          SQL
          [*o, now]
        )
      end
    end
  end
end

if __FILE__ == $PROGRAM_NAME
  env = YenSeed.run!
  puts "YÊN Paper & Card DB initialized at #{YenDB::DB_PATH}"
  puts "Local credentials saved in #{YenSeed::ENV_FILE}"
  puts "Admin account: #{env['YEN_ADMIN_USERNAME']}"
  puts "Host account:  #{env['YEN_HOST_USERNAME']}"
end
