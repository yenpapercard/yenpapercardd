# frozen_string_literal: true

require 'webrick'
require 'json'
require 'securerandom'
require 'openssl'
require 'base64'
require 'time'
require 'cgi'
require_relative 'server/db'
require_relative 'server/excel'
require_relative 'server/seed'

ENV_DATA = YenSeed.run!
SESSION_SECRET = ENV['YEN_SESSION_SECRET'] || ENV_DATA['YEN_SESSION_SECRET']
PORT = (ENV['PORT'] || 8080).to_i
PUBLIC_DIR = File.expand_path(__dir__)
ALLOWED_PUBLIC_FILES = %w[
  index.html styles.css manifest.json sw.js yen-logo.jpg
  react.production.min.js react-dom.production.min.js htm.umd.js
  core.js pages-public.js page-invite.js page-ecosystem.js page-admin.js app.js
].freeze
ALLOWED_PUBLIC_DIRS = [].freeze

class YenApiError < StandardError
  attr_reader :status

  def initialize(status, message)
    super(message)
    @status = status
  end
end

module YenServerHelpers
  def self.json_response(res, status, payload)
    res.status = status
    res['Content-Type'] = 'application/json; charset=utf-8'
    res['Cache-Control'] = 'no-store'
    res['X-Content-Type-Options'] = 'nosniff'
    res.body = JSON.generate(payload)
  end

  def self.parse_json_body(req)
    raw = req.body.to_s.strip
    return {} if raw.empty?

    JSON.parse(raw)
  rescue JSON::ParserError
    raise YenApiError.new(400, 'Dữ liệu JSON không hợp lệ.')
  end

  def self.sign_token(raw_token)
    OpenSSL::HMAC.hexdigest('SHA256', SESSION_SECRET, raw_token)
  end

  def self.extract_cookie(req, name)
    req.cookies.each do |c|
      return CGI.unescape(c.value.to_s) if c.name == name
    end
    nil
  end

  def self.current_user(req)
    cookie_val = extract_cookie(req, 'yen_session')
    return nil if cookie_val.nil? || !cookie_val.include?('.')

    raw_token, sig = cookie_val.split('.', 2)
    expected_sig = sign_token(raw_token)
    return nil unless YenDB.secure_compare(sig.to_s, expected_sig)

    token_hash = OpenSSL::Digest::SHA256.hexdigest(raw_token)
    now_ts = Time.now.to_i
    row = YenDB.query_one_params(
      <<~SQL,
        SELECT u.id, u.username, u.full_name, u.role
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?
      SQL
      [token_hash, now_ts]
    )
    row
  end

  def self.require_auth!(req)
    user = current_user(req)
    raise YenApiError.new(401, 'Vui lòng đăng nhập để truy cập dữ liệu được bảo vệ.') unless user

    user
  end

  def self.require_admin!(req)
    user = require_auth!(req)
    raise YenApiError.new(403, 'Chỉ tài khoản quản trị viên được cấp quyền mới có thể truy cập trang dữ liệu kinh doanh.') unless user['role'] == 'admin'

    user
  end

  def self.require_event_access!(req, event_id)
    user = require_auth!(req)
    event = YenDB.query_one_params('SELECT * FROM events WHERE id = ?', [event_id.to_i])
    raise YenApiError.new(404, 'Không tìm thấy sự kiện.') unless event

    if user['role'] != 'admin' && event['owner_id'].to_i != user['id'].to_i
      raise YenApiError.new(403, 'Bạn không có quyền xem hoặc chỉnh sửa sự kiện của chủ tiệc khác.')
    end

    [user, event]
  end

  def self.slugify(text)
    map = {
      'à' => 'a', 'á' => 'a', 'ả' => 'a', 'ã' => 'a', 'ạ' => 'a',
      'ă' => 'a', 'ằ' => 'a', 'ắ' => 'a', 'ẳ' => 'a', 'ẵ' => 'a', 'ặ' => 'a',
      'â' => 'a', 'ầ' => 'a', 'ấ' => 'a', 'ẩ' => 'a', 'ẫ' => 'a', 'ậ' => 'a',
      'đ' => 'd',
      'è' => 'e', 'é' => 'e', 'ẻ' => 'e', 'ẽ' => 'e', 'ẹ' => 'e',
      'ê' => 'e', 'ề' => 'e', 'ế' => 'e', 'ể' => 'e', 'ễ' => 'e', 'ệ' => 'e',
      'ì' => 'i', 'í' => 'i', 'ỉ' => 'i', 'ĩ' => 'i', 'ị' => 'i',
      'ò' => 'o', 'ó' => 'o', 'ỏ' => 'o', 'õ' => 'o', 'ọ' => 'o',
      'ô' => 'o', 'ồ' => 'o', 'ố' => 'o', 'ổ' => 'o', 'ỗ' => 'o', 'ộ' => 'o',
      'ơ' => 'o', 'ờ' => 'o', 'ớ' => 'o', 'ở' => 'o', 'ỡ' => 'o', 'ợ' => 'o',
      'ù' => 'u', 'ú' => 'u', 'ủ' => 'u', 'ũ' => 'u', 'ụ' => 'u',
      'ư' => 'u', 'ừ' => 'u', 'ứ' => 'u', 'ử' => 'u', 'ữ' => 'u', 'ự' => 'u',
      'ỳ' => 'y', 'ý' => 'y', 'ỷ' => 'y', 'ỹ' => 'y', 'ỵ' => 'y'
    }
    s = text.to_s.downcase.chars.map { |c| map[c] || c }.join
    s.gsub(/[^a-z0-9]+/, '-').gsub(/\A-+|-+\z/, '')
  end
end

server = WEBrick::HTTPServer.new(
  Port: PORT,
  BindAddress: '127.0.0.1',
  AccessLog: [],
  Logger: WEBrick::Log.new($stderr, WEBrick::Log::WARN)
)

MIME_TYPES = {
  '.html' => 'text/html; charset=utf-8',
  '.js' => 'application/javascript; charset=utf-8',
  '.css' => 'text/css; charset=utf-8',
  '.json' => 'application/json; charset=utf-8',
  '.jpg' => 'image/jpeg',
  '.jpeg' => 'image/jpeg',
  '.png' => 'image/png',
  '.svg' => 'image/svg+xml',
  '.ico' => 'image/x-icon'
}.freeze

server.mount_proc '/' do |req, res|
  req_path = CGI.unescape(req.path.to_s)
  req_path = '/index.html' if req_path == '/' || req_path.empty?
  clean_rel = req_path.sub(/\A\/+/, '')
  target = File.expand_path(clean_rel, PUBLIC_DIR)
  top_segment = clean_rel.split('/', 2).first
  allowed = ALLOWED_PUBLIC_FILES.include?(clean_rel) || ALLOWED_PUBLIC_DIRS.include?(top_segment)

  if !target.start_with?(PUBLIC_DIR + '/') && target != PUBLIC_DIR
    res.status = 403
    res.body = 'Forbidden'
  elsif allowed && File.file?(target)
    ext = File.extname(target).downcase
    data = File.binread(target)
    res.status = 200
    res['Content-Type'] = MIME_TYPES[ext] || 'application/octet-stream'
    res['Content-Length'] = data.bytesize.to_s
    res['X-Content-Type-Options'] = 'nosniff'
    res.body = data
  elsif clean_rel.start_with?('server', 'data', '.env', '.git') || clean_rel.end_with?('.rb', '.db', '.sh')
    res.status = 403
    res.body = 'Forbidden'
  else
    # Fallback to index.html for SPA routes
    index_data = File.binread(File.join(PUBLIC_DIR, 'index.html'))
    res.status = 200
    res['Content-Type'] = 'text/html; charset=utf-8'
    res['Content-Length'] = index_data.bytesize.to_s
    res.body = index_data
  end
end

server.mount_proc '/api' do |req, res|
  path = req.path.sub(/\A\/api/, '')
  path = '/' if path.empty?
  method = req.request_method

  begin
    # --- AUTH ---
    if method == 'POST' && path == '/auth/login'
      body = YenServerHelpers.parse_json_body(req)
      username = body['username'].to_s.strip.downcase
      password = body['password'].to_s
      user = YenDB.query_one_params('SELECT * FROM users WHERE LOWER(username) = ?', [username])
      unless user && YenDB.verify_password(password, user['password_hash'])
        raise YenApiError.new(401, 'Tên đăng nhập hoặc mật khẩu không chính xác.')
      end

      raw_token = SecureRandom.hex(32)
      token_hash = OpenSSL::Digest::SHA256.hexdigest(raw_token)
      expires_at = Time.now.to_i + (7 * 24 * 3600)
      YenDB.execute_params(
        'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
        [token_hash, user['id'].to_i, expires_at, Time.now.utc.iso8601]
      )
      cookie_val = "#{raw_token}.#{YenServerHelpers.sign_token(raw_token)}"
      res['Set-Cookie'] = "yen_session=#{CGI.escape(cookie_val)}; Path=/; Max-Age=#{7 * 24 * 3600}; HttpOnly; SameSite=Lax"
      YenServerHelpers.json_response(res, 200, {
        user: {
          id: user['id'],
          username: user['username'],
          full_name: user['full_name'],
          role: user['role']
        }
      })

    elsif method == 'POST' && path == '/auth/logout'
      cookie_val = YenServerHelpers.extract_cookie(req, 'yen_session')
      if cookie_val && cookie_val.include?('.')
        raw_token = cookie_val.split('.', 2).first
        token_hash = OpenSSL::Digest::SHA256.hexdigest(raw_token)
        YenDB.execute_params('DELETE FROM sessions WHERE token_hash = ?', [token_hash])
      end
      res['Set-Cookie'] = 'yen_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax'
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'GET' && path == '/auth/me'
      user = YenServerHelpers.current_user(req)
      YenServerHelpers.json_response(res, 200, { user: user })

    # --- PUBLIC TEMPLATES & PACKAGES ---
    elsif method == 'GET' && path == '/templates'
      templates = YenDB.query('SELECT * FROM templates ORDER BY featured DESC, id ASC')
      YenServerHelpers.json_response(res, 200, { templates: templates })

    elsif method == 'GET' && path == '/public/packages'
      YenServerHelpers.json_response(res, 200, {
        packages: [
          {
            code: 'basic',
            name: 'Gói Cơ bản (Freemium / Giá rẻ)',
            price_label: 'Từ 149.000đ (Thiệp số) / 500.000đ (Thiệp in)',
            features: [
              'Chọn từ thư viện mẫu thiệp có sẵn',
              'Tự thay đổi thông tin cô dâu, chú rể, ngày giờ, địa điểm',
              'Xuất link thiệp điện tử tối ưu Zalo & di động',
              'Biểu mẫu RSVP xác nhận tham dự cơ bản',
              'Thống kê số lượng khách tham dự cơ bản'
            ]
          },
          {
            code: 'premium',
            name: 'Gói Nâng cao (Premium All-in-One)',
            price_label: '249.000đ (Thiệp số) / 999.000đ (Combo Thiệp in + Số)',
            features: [
              'Thiết kế độc quyền theo phong cách riêng',
              'Cá nhân hóa tên từng khách mời tự động từ Excel',
              'Tích hợp bản đồ Google Maps & lịch trình sự kiện',
              'RSVP nâng cao (chống trùng lặp, cập nhật số người đi cùng)',
              'Quản lý danh sách khách mời, nhắc lịch trước tiệc & chốt số bàn',
              'Sổ tay tiền mừng, quà tặng & quản lý đáp lễ sau tiệc dài hạn',
              'Xuất toàn bộ báo cáo ra file Excel (.xlsx)'
            ]
          },
          {
            code: 'b2b',
            name: 'Hợp tác B2B (Đối tác Ngành Cưới & Sự kiện)',
            price_label: 'Chia sẻ doanh thu theo thỏa thuận',
            features: [
              'Dành cho Wedding Planner, Studio chụp ảnh cưới, Nhà hàng tiệc cưới',
              'Cấp mã giới thiệu riêng (Referral Code) cho từng đối tác',
              'Bảng thống kê đơn hàng & doanh thu từ nguồn giới thiệu',
              'Quy trình triển khai & chính sách hoa hồng linh hoạt theo thỏa thuận thực tế'
            ]
          }
        ]
      })

    # --- PUBLIC / DESIGN STUDIO ---
    elsif method == 'POST' && path == '/designs'
      body = YenServerHelpers.parse_json_body(req)
      user = YenServerHelpers.current_user(req)
      now = Time.now.utc.iso8601
      guest_names = body['guest_names'].is_a?(Array) ? body['guest_names'] : []

      YenDB.execute_params(
        <<~SQL,
          INSERT INTO designs (user_id, template_id, title, event_type, bride_name, groom_name, host_name, event_date, event_time, venue, maps_url, schedule_json, invitation_text, photo_data, color_theme, font_family, package_tier, guest_names_json, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        SQL
        [
          user ? user['id'] : nil,
          (body['template_id'] || 1).to_i,
          body['title'].to_s.strip.empty? ? 'Thiết kế thiệp YÊN' : body['title'].to_s.strip,
          body['event_type'].to_s.strip.empty? ? 'Thiệp cưới' : body['event_type'].to_s.strip,
          body['bride_name'].to_s.strip,
          body['groom_name'].to_s.strip,
          body['host_name'].to_s.strip,
          body['event_date'].to_s.strip,
          body['event_time'].to_s.strip,
          body['venue'].to_s.strip,
          body['maps_url'].to_s.strip,
          (body['schedule'] || []).to_json,
          body['invitation_text'].to_s.strip,
          body['photo_data'].to_s[0, 1_500_000],
          body['color_theme'].to_s.strip.empty? ? 'sage_cream' : body['color_theme'].to_s.strip,
          body['font_family'].to_s.strip.empty? ? 'serif_classic' : body['font_family'].to_s.strip,
          body['package_tier'].to_s.strip.empty? ? 'digital_premium' : body['package_tier'].to_s.strip,
          guest_names.to_json,
          now,
          now
        ]
      )
      design = YenDB.query_one('SELECT * FROM designs ORDER BY id DESC LIMIT 1')

      # If logged in, also optionally create a real manageable Event & Guest links from this design
      created_event = nil
      if body['create_event'] && user
        slug = "#{YenServerHelpers.slugify(design['title'])}-#{SecureRandom.hex(2)}"
        YenDB.execute_params(
          <<~SQL,
            INSERT INTO events (owner_id, slug, title, event_type, bride_name, groom_name, host_name, event_date, event_time, venue, maps_url, schedule_json, invitation_text, photo_data, color_theme, font_family, max_per_table, reserve_tables, is_demo, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 10, 2, 0, ?)
          SQL
          [
            user['id'].to_i, slug, design['title'], design['event_type'], design['bride_name'],
            design['groom_name'], design['host_name'], design['event_date'], design['event_time'],
            design['venue'], design['maps_url'], design['schedule_json'], design['invitation_text'],
            design['photo_data'], design['color_theme'], design['font_family'], now
          ]
        )
        created_event = YenDB.query_one('SELECT * FROM events ORDER BY id DESC LIMIT 1')
        ev_id = created_event['id'].to_i
        guest_names.each do |g|
          g_name = g.is_a?(Hash) ? g['name'].to_s.strip : g.to_s.strip
          next if g_name.empty?

          g_group = g.is_a?(Hash) && !g['guest_group'].to_s.strip.empty? ? g['guest_group'].to_s.strip : 'Khách mời'
          g_phone = g.is_a?(Hash) ? g['phone'].to_s.strip : ''
          YenDB.execute_params(
            'INSERT INTO guests (event_id, token, name, guest_group, phone, attendees_count, rsvp_status, updated_at, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)',
            [ev_id, "g-#{SecureRandom.hex(5)}", g_name, g_group, g_phone, 'pending', now, now]
          )
        end
        # Seed default demo-state reminders for the new event
        [
          ['2_days', 'Zalo ZNS', "YÊN kính nhắc: Còn 2 ngày nữa là đến #{design['title']} lúc #{design['event_time']} ngày #{design['event_date']} tại #{design['venue']}."],
          ['1_day', 'SMS', "Nhac lich: Ngay mai #{design['event_time']} (#{design['event_date']}) dien ra #{design['title']} tai #{design['venue']}."],
          ['1_day', 'Email', "Thư nhắc tham dự #{design['title']} – Kính mong Quý khách hiện diện."]
        ].each do |timing, chan, tmpl|
          YenDB.execute_params(
            'INSERT INTO reminders (event_id, timing_type, channel, message_template, integration_status, demo_log_status, sample_response) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [ev_id, timing, chan, tmpl, 'chua_tich_hop_api', 'Chưa tích hợp API thật (Giao diện demo)', 'Chờ cấu hình kênh gửi']
          )
        end
      end

      YenServerHelpers.json_response(res, 201, { design: design, event: created_event })

    elsif method == 'POST' && path == '/orders'
      body = YenServerHelpers.parse_json_body(req)
      user = YenServerHelpers.current_user(req)
      cust_name = body['customer_name'].to_s.strip
      cust_phone = body['customer_phone'].to_s.strip
      raise YenApiError.new(400, 'Vui lòng nhập họ tên và số điện thoại liên hệ.') if cust_name.empty? || cust_phone.empty?

      package_name = body['package_name'].to_s.strip
      total_price = body['total_price'].to_i
      raise YenApiError.new(400, 'Gói sản phẩm hoặc đơn giá không hợp lệ.') if package_name.empty? || total_price <= 0

      ref_code = body['referral_code'].to_s.strip.upcase
      order_code = "YEN-#{Time.now.strftime('%y%m%d')}-#{SecureRandom.hex(2).upcase}"
      now = Time.now.utc.iso8601

      YenDB.execute_params(
        <<~SQL,
          INSERT INTO orders (order_code, design_id, user_id, customer_name, customer_phone, customer_email, package_name, quantity, total_price, referral_code, notes, status, is_demo, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Mới tiếp nhận', 0, ?)
        SQL
        [
          order_code,
          body['design_id'] ? body['design_id'].to_i : nil,
          user ? user['id'].to_i : nil,
          cust_name,
          cust_phone,
          body['customer_email'].to_s.strip,
          package_name,
          [(body['quantity'] || 1).to_i, 1].max,
          total_price,
          ref_code,
          body['notes'].to_s.strip,
          now
        ]
      )

      unless ref_code.empty?
        partner = YenDB.query_one_params('SELECT id FROM partners WHERE UPPER(referral_code) = ?', [ref_code])
        if partner
          YenDB.execute_params(
            'UPDATE partners SET orders_count = orders_count + 1, total_revenue = total_revenue + ? WHERE id = ?',
            [total_price, partner['id'].to_i]
          )
        end
      end

      order = YenDB.query_one_params('SELECT * FROM orders WHERE order_code = ?', [order_code])
      YenServerHelpers.json_response(res, 201, { order: order })

    elsif method == 'POST' && path == '/partners/register'
      body = YenServerHelpers.parse_json_body(req)
      name = body['name'].to_s.strip
      ptype = body['partner_type'].to_s.strip
      phone = body['contact_phone'].to_s.strip
      raise YenApiError.new(400, 'Vui lòng nhập tên đơn vị và số điện thoại đối tác.') if name.empty? || phone.empty?

      code = "YEN-#{YenServerHelpers.slugify(name)[0, 6].upcase}#{rand(10..99)}"
      YenDB.execute_params(
        <<~SQL,
          INSERT INTO partners (name, partner_type, referral_code, contact_phone, commission_terms, orders_count, total_revenue, is_demo)
          VALUES (?, ?, ?, ?, 'Theo thỏa thuận', 0, 0, 0)
        SQL
        [name, ptype.empty? ? 'Wedding Planner' : ptype, code, phone]
      )
      partner = YenDB.query_one_params('SELECT * FROM partners WHERE referral_code = ?', [code])
      YenServerHelpers.json_response(res, 201, { partner: partner })

    # --- EXCEL PARSE (for Guest List Excel Import) ---
    elsif method == 'POST' && path == '/excel/parse'
      body = YenServerHelpers.parse_json_body(req)
      filename = body['filename'].to_s
      b64 = body['content_base64'].to_s
      raise YenApiError.new(400, 'Thiếu dữ liệu file Excel.') if b64.empty?

      raw_b64 = b64.include?(',') ? b64.split(',', 2).last : b64
      bytes = Base64.decode64(raw_b64)
      rows = YenExcel.parse_spreadsheet(bytes, filename)
      raise YenApiError.new(400, 'File không có dữ liệu khách mời.') if rows.empty?

      # Detect header row
      first_row = rows.first.map { |c| c.to_s.downcase.strip }
      has_header = first_row.any? { |c| c.include?('tên') || c.include?('ten') || c.include?('name') || c.include?('nhóm') || c.include?('stt') }
      data_rows = has_header ? rows.drop(1) : rows

      # Find columns flexibly
      name_idx = first_row.index { |c| c.include?('tên') || c.include?('ten') || c.include?('name') } if has_header
      group_idx = first_row.index { |c| c.include?('nhóm') || c.include?('nhom') || c.include?('group') } if has_header
      phone_idx = first_row.index { |c| c.include?('điện thoại') || c.include?('sđt') || c.include?('sdt') || c.include?('phone') } if has_header
      count_idx = first_row.index { |c| c.include?('số người') || c.include?('sl') || c.include?('count') } if has_header

      name_idx ||= (first_row.first&.match?(/\Astt/i) ? 1 : 0)
      group_idx ||= name_idx + 1
      phone_idx ||= name_idx + 2

      guests = data_rows.filter_map do |r|
        g_name = r[name_idx].to_s.strip
        next if g_name.empty?

        {
          name: g_name,
          guest_group: r[group_idx].to_s.strip.empty? ? 'Khách mời' : r[group_idx].to_s.strip,
          phone: r[phone_idx].to_s.strip,
          attendees_count: count_idx ? [[r[count_idx].to_i, 1].max, 10].min : 1
        }
      end
      YenServerHelpers.json_response(res, 200, { guests: guests, total: guests.length })

    elsif method == 'GET' && path == '/excel/sample-guests'
      xlsx = YenExcel.generate_xlsx(
        'DanhSachKhachMau',
        ['STT', 'Tên khách', 'Nhóm khách', 'Số điện thoại', 'Số người dự kiến'],
        [
          [1, 'Cô Tư Hồng', 'Gia đình Nhà Gái', '0909111222', 2],
          [2, 'Nguyễn Minh Khoa', 'Bạn Đại học Văn Lang', '0918222333', 1],
          [3, 'Lê Hoàng Yến', 'Đồng nghiệp', '0938333444', 2],
          [4, 'Anh Tuấn (Studio)', 'Đối tác', '0977444555', 1]
        ]
      )
      res.status = 200
      res['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      res['Content-Disposition'] = 'attachment; filename="yen-mau-danh-sach-khach.xlsx"'
      res.body = xlsx

    # --- PUBLIC PERSONALIZED INVITATION & RSVP (NO LOGIN REQUIRED, SINGLE GUEST ONLY) ---
    elsif method == 'GET' && path =~ %r{\A/invite/([^/]+)\z}
      token = CGI.unescape(Regexp.last_match(1))
      row = YenDB.query_one_params(
        <<~SQL,
          SELECT
            g.id AS guest_id, g.token, g.name AS guest_name, g.guest_group, g.phone AS guest_phone,
            g.attendees_count, g.rsvp_status, g.wishes, g.updated_at AS rsvp_updated_at,
            e.id AS event_id, e.slug, e.title, e.event_type, e.bride_name, e.groom_name, e.host_name,
            e.event_date, e.event_time, e.venue, e.maps_url, e.schedule_json, e.invitation_text,
            e.photo_data, e.color_theme, e.font_family, e.is_demo
          FROM guests g
          JOIN events e ON e.id = g.event_id
          WHERE g.token = ?
        SQL
        [token]
      )
      raise YenApiError.new(404, 'Không tìm thấy thiệp mời cá nhân hóa này.') unless row

      YenServerHelpers.json_response(res, 200, { invite: row })

    elsif method == 'POST' && path =~ %r{\A/invite/([^/]+)/rsvp\z}
      token = CGI.unescape(Regexp.last_match(1))
      body = YenServerHelpers.parse_json_body(req)
      guest = YenDB.query_one_params('SELECT * FROM guests WHERE token = ?', [token])
      raise YenApiError.new(404, 'Không tìm thấy thông tin khách mời cho đường dẫn này.') unless guest

      status = body['rsvp_status'].to_s.strip
      raise YenApiError.new(400, 'Trạng thái xác nhận không hợp lệ.') unless %w[attending declined].include?(status)

      count = status == 'attending' ? [[body['attendees_count'].to_i, 1].max, 20].min : 0
      wishes = body['wishes'].to_s.strip
      phone = body['phone'].to_s.strip
      now = Time.now.utc.iso8601

      # Update existing row directly -> prevents duplicate RSVP responses & lets guest update anytime
      YenDB.execute_params(
        <<~SQL,
          UPDATE guests
          SET rsvp_status = ?, attendees_count = ?, wishes = ?, phone = COALESCE(NULLIF(?, ''), phone), updated_at = ?
          WHERE id = ?
        SQL
        [status, count, wishes, phone, now, guest['id'].to_i]
      )
      updated = YenDB.query_one_params('SELECT id, token, name, attendees_count, rsvp_status, wishes, updated_at FROM guests WHERE id = ?', [guest['id'].to_i])
      YenServerHelpers.json_response(res, 200, {
        guest: updated,
        message: 'Đã ghi nhận xác nhận tham dự của bạn. Cảm ơn bạn rất nhiều!'
      })

    # --- PROTECTED EVENT ECOSYSTEM (HOST / ADMIN ONLY) ---
    elsif method == 'GET' && path == '/events'
      user = YenServerHelpers.require_auth!(req)
      events =
        if user['role'] == 'admin'
          YenDB.query('SELECT * FROM events ORDER BY is_demo DESC, id DESC')
        else
          YenDB.query_params('SELECT * FROM events WHERE owner_id = ? ORDER BY is_demo DESC, id DESC', [user['id'].to_i])
        end
      YenServerHelpers.json_response(res, 200, { events: events })

    elsif method == 'POST' && path == '/events'
      user = YenServerHelpers.require_auth!(req)
      body = YenServerHelpers.parse_json_body(req)
      title = body['title'].to_s.strip
      raise YenApiError.new(400, 'Vui lòng nhập tên sự kiện.') if title.empty?

      now = Time.now.utc.iso8601
      slug = "#{YenServerHelpers.slugify(title)}-#{SecureRandom.hex(2)}"
      YenDB.execute_params(
        <<~SQL,
          INSERT INTO events (owner_id, slug, title, event_type, bride_name, groom_name, host_name, event_date, event_time, venue, maps_url, schedule_json, invitation_text, photo_data, color_theme, font_family, max_per_table, reserve_tables, is_demo, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
        SQL
        [
          user['id'].to_i, slug, title,
          body['event_type'].to_s.strip.empty? ? 'Thiệp cưới' : body['event_type'].to_s.strip,
          body['bride_name'].to_s.strip, body['groom_name'].to_s.strip, body['host_name'].to_s.strip,
          body['event_date'].to_s.strip, body['event_time'].to_s.strip, body['venue'].to_s.strip,
          body['maps_url'].to_s.strip, (body['schedule'] || []).to_json,
          body['invitation_text'].to_s.strip, body['photo_data'].to_s[0, 1_500_000],
          body['color_theme'].to_s.strip.empty? ? 'sage_cream' : body['color_theme'].to_s.strip,
          body['font_family'].to_s.strip.empty? ? 'serif_classic' : body['font_family'].to_s.strip,
          [[(body['max_per_table'] || 10).to_i, 4].max, 20].min,
          [[(body['reserve_tables'] || 2).to_i, 0].max, 20].min,
          now
        ]
      )
      ev = YenDB.query_one('SELECT * FROM events ORDER BY id DESC LIMIT 1')
      ev_id = ev['id'].to_i
      [
        ['2_days', 'Zalo ZNS', "YÊN kính nhắc: Còn 2 ngày nữa là đến #{title}."],
        ['1_day', 'SMS', "Nhac hen ngay mai: #{title}."],
        ['1_day', 'Email', "Thư nhắc tham dự #{title}."]
      ].each do |timing, chan, tmpl|
        YenDB.execute_params(
          'INSERT INTO reminders (event_id, timing_type, channel, message_template, integration_status, demo_log_status, sample_response) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [ev_id, timing, chan, tmpl, 'chua_tich_hop_api', 'Chưa tích hợp API thật (Giao diện demo)', 'Chờ cấu hình kênh gửi']
        )
      end
      YenServerHelpers.json_response(res, 201, { event: ev })

    elsif method == 'DELETE' && path =~ %r{\A/events/(\d+)\z}
      event_id = Regexp.last_match(1).to_i
      _user, _event = YenServerHelpers.require_event_access!(req, event_id)
      YenDB.execute_params('DELETE FROM events WHERE id = ?', [event_id])
      YenServerHelpers.json_response(res, 200, { ok: true, deleted_event_id: event_id })

    elsif method == 'GET' && path =~ %r{\A/events/(\d+)/overview\z}
      event_id = Regexp.last_match(1).to_i
      _user, event = YenServerHelpers.require_event_access!(req, event_id)
      guests = YenDB.query_params('SELECT * FROM guests WHERE event_id = ? ORDER BY id ASC', [event_id])
      reminders = YenDB.query_params('SELECT * FROM reminders WHERE event_id = ? ORDER BY id ASC', [event_id])
      gifts = YenDB.query_params('SELECT * FROM gifts WHERE event_id = ? ORDER BY id DESC', [event_id])

      total_guests = guests.length
      attending_guests = guests.count { |g| g['rsvp_status'] == 'attending' }
      declined_guests = guests.count { |g| g['rsvp_status'] == 'declined' }
      pending_guests = guests.count { |g| g['rsvp_status'] == 'pending' }
      expected_attendees = guests.sum { |g| g['rsvp_status'] == 'attending' ? g['attendees_count'].to_i : 0 }
      pending_attendees = guests.sum { |g| g['rsvp_status'] == 'pending' ? g['attendees_count'].to_i : 0 }
      responded = attending_guests + declined_guests
      response_rate = total_guests.positive? ? ((responded.to_f / total_guests) * 100).round(1) : 0.0

      max_per_table = [event['max_per_table'].to_i, 1].max
      reserve_tables = [event['reserve_tables'].to_i, 0].max
      expected_tables = (expected_attendees.to_f / max_per_table).ceil
      suggested_tables = expected_tables + reserve_tables
      total_gift_cash = gifts.sum { |gf| gf['cash_amount'].to_i }

      YenServerHelpers.json_response(res, 200, {
        event: event,
        guests: guests,
        reminders: reminders,
        gifts: gifts,
        stats: {
          total_guests: total_guests,
          attending_guests: attending_guests,
          declined_guests: declined_guests,
          pending_guests: pending_guests,
          expected_attendees: expected_attendees,
          pending_attendees: pending_attendees,
          response_rate: response_rate,
          max_per_table: max_per_table,
          reserve_tables: reserve_tables,
          expected_tables: expected_tables,
          suggested_tables: suggested_tables,
          total_gift_cash: total_gift_cash
        }
      })

    elsif method == 'PUT' && path =~ %r{\A/events/(\d+)/tables\z}
      event_id = Regexp.last_match(1).to_i
      _user, _event = YenServerHelpers.require_event_access!(req, event_id)
      body = YenServerHelpers.parse_json_body(req)
      max_per = [[body['max_per_table'].to_i, 4].max, 20].min
      reserve = [[body['reserve_tables'].to_i, 0].max, 30].min
      YenDB.execute_params('UPDATE events SET max_per_table = ?, reserve_tables = ? WHERE id = ?', [max_per, reserve, event_id])
      YenServerHelpers.json_response(res, 200, { ok: true, max_per_table: max_per, reserve_tables: reserve })

    elsif method == 'POST' && path =~ %r{\A/events/(\d+)/guests\z}
      event_id = Regexp.last_match(1).to_i
      _user, _event = YenServerHelpers.require_event_access!(req, event_id)
      body = YenServerHelpers.parse_json_body(req)
      name = body['name'].to_s.strip
      raise YenApiError.new(400, 'Vui lòng nhập tên khách mời.') if name.empty?

      now = Time.now.utc.iso8601
      token = "g-#{SecureRandom.hex(5)}"
      status = %w[pending attending declined].include?(body['rsvp_status'].to_s) ? body['rsvp_status'].to_s : 'pending'
      count = status == 'declined' ? 0 : [[(body['attendees_count'] || 1).to_i, 1].max, 20].min
      YenDB.execute_params(
        <<~SQL,
          INSERT INTO guests (event_id, token, name, guest_group, phone, attendees_count, rsvp_status, wishes, notes, updated_at, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        SQL
        [
          event_id, token, name,
          body['guest_group'].to_s.strip.empty? ? 'Khách mời' : body['guest_group'].to_s.strip,
          body['phone'].to_s.strip, count, status, body['wishes'].to_s.strip, body['notes'].to_s.strip, now, now
        ]
      )
      guest = YenDB.query_one_params('SELECT * FROM guests WHERE token = ?', [token])
      YenServerHelpers.json_response(res, 201, { guest: guest })

    elsif method == 'POST' && path =~ %r{\A/events/(\d+)/guests/import\z}
      event_id = Regexp.last_match(1).to_i
      _user, _event = YenServerHelpers.require_event_access!(req, event_id)
      body = YenServerHelpers.parse_json_body(req)
      list = body['guests'].is_a?(Array) ? body['guests'] : []
      raise YenApiError.new(400, 'Danh sách nhập trống.') if list.empty?

      now = Time.now.utc.iso8601
      inserted = 0
      list.each do |item|
        name = item['name'].to_s.strip
        next if name.empty?

        YenDB.execute_params(
          <<~SQL,
            INSERT INTO guests (event_id, token, name, guest_group, phone, attendees_count, rsvp_status, wishes, notes, updated_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'pending', '', 'Nhập từ Excel', ?, ?)
          SQL
          [
            event_id, "g-#{SecureRandom.hex(5)}", name,
            item['guest_group'].to_s.strip.empty? ? 'Khách mời' : item['guest_group'].to_s.strip,
            item['phone'].to_s.strip, [[(item['attendees_count'] || 1).to_i, 1].max, 20].min,
            now, now
          ]
        )
        inserted += 1
      end
      YenServerHelpers.json_response(res, 201, { imported: inserted })

    elsif method == 'PUT' && path =~ %r{\A/guests/(\d+)\z}
      guest_id = Regexp.last_match(1).to_i
      existing = YenDB.query_one_params('SELECT * FROM guests WHERE id = ?', [guest_id])
      raise YenApiError.new(404, 'Không tìm thấy khách mời.') unless existing

      YenServerHelpers.require_event_access!(req, existing['event_id'])
      body = YenServerHelpers.parse_json_body(req)
      status = %w[pending attending declined].include?(body['rsvp_status'].to_s) ? body['rsvp_status'].to_s : existing['rsvp_status']
      count = status == 'declined' ? 0 : [[(body['attendees_count'] || existing['attendees_count']).to_i, 1].max, 20].min

      YenDB.execute_params(
        <<~SQL,
          UPDATE guests
          SET name = ?, guest_group = ?, phone = ?, attendees_count = ?, rsvp_status = ?, notes = ?, updated_at = ?
          WHERE id = ?
        SQL
        [
          body['name'].to_s.strip.empty? ? existing['name'] : body['name'].to_s.strip,
          body['guest_group'].to_s.strip.empty? ? existing['guest_group'] : body['guest_group'].to_s.strip,
          body.key?('phone') ? body['phone'].to_s.strip : existing['phone'],
          count,
          status,
          body.key?('notes') ? body['notes'].to_s.strip : existing['notes'],
          Time.now.utc.iso8601,
          guest_id
        ]
      )
      updated = YenDB.query_one_params('SELECT * FROM guests WHERE id = ?', [guest_id])
      YenServerHelpers.json_response(res, 200, { guest: updated })

    elsif method == 'DELETE' && path =~ %r{\A/guests/(\d+)\z}
      guest_id = Regexp.last_match(1).to_i
      existing = YenDB.query_one_params('SELECT * FROM guests WHERE id = ?', [guest_id])
      raise YenApiError.new(404, 'Không tìm thấy khách mời.') unless existing

      YenServerHelpers.require_event_access!(req, existing['event_id'])
      YenDB.execute_params('DELETE FROM guests WHERE id = ?', [guest_id])
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'PUT' && path =~ %r{\A/reminders/(\d+)\z}
      rem_id = Regexp.last_match(1).to_i
      existing = YenDB.query_one_params('SELECT * FROM reminders WHERE id = ?', [rem_id])
      raise YenApiError.new(404, 'Không tìm thấy cấu hình nhắc lịch.') unless existing

      YenServerHelpers.require_event_access!(req, existing['event_id'])
      body = YenServerHelpers.parse_json_body(req)
      tmpl = body['message_template'].to_s.strip
      tmpl = existing['message_template'] if tmpl.empty?
      now = Time.now.utc.iso8601
      # Always explicitly report unintegrated demo status, NEVER fake real sending
      demo_status = body['test_log'] ? 'Đã lưu nhật ký thử nghiệm (Chưa gửi thật – chưa tích hợp API)' : existing['demo_log_status']
      YenDB.execute_params(
        'UPDATE reminders SET message_template = ?, demo_log_status = ?, logged_at = ? WHERE id = ?',
        [tmpl, demo_status, body['test_log'] ? now : existing['logged_at'], rem_id]
      )
      updated = YenDB.query_one_params('SELECT * FROM reminders WHERE id = ?', [rem_id])
      YenServerHelpers.json_response(res, 200, { reminder: updated })

    elsif method == 'POST' && path =~ %r{\A/events/(\d+)/gifts\z}
      event_id = Regexp.last_match(1).to_i
      YenServerHelpers.require_event_access!(req, event_id)
      body = YenServerHelpers.parse_json_body(req)
      guest_name = body['guest_name'].to_s.strip
      raise YenApiError.new(400, 'Vui lòng nhập tên khách mừng.') if guest_name.empty?

      now = Time.now.utc.iso8601
      r_status = %w[chua_dap_le da_dap_le khong_can].include?(body['return_status'].to_s) ? body['return_status'].to_s : 'chua_dap_le'
      YenDB.execute_params(
        <<~SQL,
          INSERT INTO gifts (event_id, guest_name, relationship, cash_amount, gift_item, notes, return_status, return_occasion, return_reminder_date, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        SQL
        [
          event_id, guest_name,
          body['relationship'].to_s.strip.empty? ? 'Bạn bè' : body['relationship'].to_s.strip,
          [body['cash_amount'].to_i, 0].max,
          body['gift_item'].to_s.strip,
          body['notes'].to_s.strip,
          r_status,
          body['return_occasion'].to_s.strip,
          body['return_reminder_date'].to_s.strip,
          now, now
        ]
      )
      gift = YenDB.query_one('SELECT * FROM gifts ORDER BY id DESC LIMIT 1')
      YenServerHelpers.json_response(res, 201, { gift: gift })

    elsif method == 'PUT' && path =~ %r{\A/gifts/(\d+)\z}
      gift_id = Regexp.last_match(1).to_i
      existing = YenDB.query_one_params('SELECT * FROM gifts WHERE id = ?', [gift_id])
      raise YenApiError.new(404, 'Không tìm thấy mục tiền mừng.') unless existing

      YenServerHelpers.require_event_access!(req, existing['event_id'])
      body = YenServerHelpers.parse_json_body(req)
      r_status = %w[chua_dap_le da_dap_le khong_can].include?(body['return_status'].to_s) ? body['return_status'].to_s : existing['return_status']

      YenDB.execute_params(
        <<~SQL,
          UPDATE gifts
          SET guest_name = ?, relationship = ?, cash_amount = ?, gift_item = ?, notes = ?,
              return_status = ?, return_occasion = ?, return_reminder_date = ?, updated_at = ?
          WHERE id = ?
        SQL
        [
          body['guest_name'].to_s.strip.empty? ? existing['guest_name'] : body['guest_name'].to_s.strip,
          body['relationship'].to_s.strip.empty? ? existing['relationship'] : body['relationship'].to_s.strip,
          body.key?('cash_amount') ? [body['cash_amount'].to_i, 0].max : existing['cash_amount'].to_i,
          body.key?('gift_item') ? body['gift_item'].to_s.strip : existing['gift_item'],
          body.key?('notes') ? body['notes'].to_s.strip : existing['notes'],
          r_status,
          body.key?('return_occasion') ? body['return_occasion'].to_s.strip : existing['return_occasion'],
          body.key?('return_reminder_date') ? body['return_reminder_date'].to_s.strip : existing['return_reminder_date'],
          Time.now.utc.iso8601,
          gift_id
        ]
      )
      updated = YenDB.query_one_params('SELECT * FROM gifts WHERE id = ?', [gift_id])
      YenServerHelpers.json_response(res, 200, { gift: updated })

    elsif method == 'DELETE' && path =~ %r{\A/gifts/(\d+)\z}
      gift_id = Regexp.last_match(1).to_i
      existing = YenDB.query_one_params('SELECT * FROM gifts WHERE id = ?', [gift_id])
      raise YenApiError.new(404, 'Không tìm thấy mục tiền mừng.') unless existing

      YenServerHelpers.require_event_access!(req, existing['event_id'])
      YenDB.execute_params('DELETE FROM gifts WHERE id = ?', [gift_id])
      YenServerHelpers.json_response(res, 200, { ok: true })

    # --- PROTECTED EXCEL EXPORTS FOR EVENT ---
    elsif method == 'GET' && path =~ %r{\A/excel/export/guests/(\d+)\z}
      event_id = Regexp.last_match(1).to_i
      _user, event = YenServerHelpers.require_event_access!(req, event_id)
      guests = YenDB.query_params('SELECT * FROM guests WHERE event_id = ? ORDER BY id ASC', [event_id])
      status_map = { 'attending' => 'Tham dự', 'declined' => 'Không tham dự', 'pending' => 'Chưa phản hồi' }
      rows = guests.each_with_index.map do |g, idx|
        [idx + 1, g['name'], g['guest_group'], g['phone'], g['attendees_count'].to_i, status_map[g['rsvp_status']] || g['rsvp_status'], g['wishes'], g['notes']]
      end
      xlsx = YenExcel.generate_xlsx('DanhSachKhachMoi', ['STT', 'Tên khách', 'Nhóm khách', 'Số điện thoại', 'Số người tham dự', 'Trạng thái RSVP', 'Lời chúc', 'Ghi chú'], rows)
      res.status = 200
      res['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      res['Content-Disposition'] = "attachment; filename=\"yen-khach-moi-#{event['slug']}.xlsx\""
      res.body = xlsx

    elsif method == 'GET' && path =~ %r{\A/excel/export/gifts/(\d+)\z}
      event_id = Regexp.last_match(1).to_i
      _user, event = YenServerHelpers.require_event_access!(req, event_id)
      gifts = YenDB.query_params('SELECT * FROM gifts WHERE event_id = ? ORDER BY id ASC', [event_id])
      r_map = { 'chua_dap_le' => 'Chưa đáp lễ', 'da_dap_le' => 'Đã đáp lễ', 'khong_can' => 'Không cần đáp lễ' }
      rows = gifts.each_with_index.map do |gf, idx|
        [idx + 1, gf['guest_name'], gf['relationship'], gf['cash_amount'].to_i, gf['gift_item'], r_map[gf['return_status']] || gf['return_status'], gf['return_occasion'], gf['return_reminder_date'], gf['notes']]
      end
      xlsx = YenExcel.generate_xlsx('SoTayTienMung', ['STT', 'Tên khách', 'Mối quan hệ', 'Tiền mừng (VNĐ)', 'Quà tặng', 'Trạng thái đáp lễ', 'Dịp đáp lễ', 'Ngày nhắc', 'Ghi chú'], rows)
      res.status = 200
      res['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      res['Content-Disposition'] = "attachment; filename=\"yen-so-tay-tien-mung-#{event['slug']}.xlsx\""
      res.body = xlsx

    # --- PRIVATE ADMIN BUSINESS & FINANCIAL DASHBOARD (ADMIN ONLY) ---
    elsif method == 'GET' && path == '/admin/business'
      YenServerHelpers.require_admin!(req)
      settings = YenDB.query_one('SELECT * FROM finance_settings WHERE id = 1')
      products = YenDB.query('SELECT * FROM finance_products ORDER BY id ASC')
      fixed_costs = YenDB.query('SELECT * FROM finance_fixed_costs ORDER BY id ASC')
      capital_alloc = YenDB.query('SELECT * FROM finance_capital_allocation ORDER BY id ASC')
      partners = YenDB.query('SELECT * FROM partners ORDER BY id ASC')
      orders = YenDB.query('SELECT * FROM orders ORDER BY id DESC')

      monthly_fixed_total = fixed_costs.sum { |c| c['monthly_amount'].to_i }
      annual_fixed_total = monthly_fixed_total * 12

      YenServerHelpers.json_response(res, 200, {
        settings: settings,
        monthly_fixed_total: monthly_fixed_total,
        annual_fixed_total: annual_fixed_total,
        products: products,
        fixed_costs: fixed_costs,
        capital_allocation: capital_alloc,
        partners: partners,
        orders: orders
      })

    elsif method == 'PUT' && path =~ %r{\A/admin/business/product/(\d+)\z}
      YenServerHelpers.require_admin!(req)
      pid = Regexp.last_match(1).to_i
      body = YenServerHelpers.parse_json_body(req)
      sell = [body['sell_price'].to_i, 0].max
      cost = [body['cost_price'].to_i, 0].max
      gross = sell - cost
      YenDB.execute_params('UPDATE finance_products SET sell_price = ?, cost_price = ?, gross_profit = ? WHERE id = ?', [sell, cost, gross, pid])
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'PUT' && path =~ %r{\A/admin/business/fixed-cost/(\d+)\z}
      YenServerHelpers.require_admin!(req)
      cid = Regexp.last_match(1).to_i
      body = YenServerHelpers.parse_json_body(req)
      amount = [body['monthly_amount'].to_i, 0].max
      YenDB.execute_params('UPDATE finance_fixed_costs SET monthly_amount = ? WHERE id = ?', [amount, cid])
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'PUT' && path =~ %r{\A/admin/business/capital/(\d+)\z}
      YenServerHelpers.require_admin!(req)
      aid = Regexp.last_match(1).to_i
      body = YenServerHelpers.parse_json_body(req)
      pct = [[body['percentage'].to_i, 0].max, 100].min
      amount = [body['amount'].to_i, 0].max
      YenDB.execute_params('UPDATE finance_capital_allocation SET percentage = ?, amount = ? WHERE id = ?', [pct, amount, aid])
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'PUT' && path == '/admin/business/settings'
      YenServerHelpers.require_admin!(req)
      body = YenServerHelpers.parse_json_body(req)
      cap = [body['initial_capital'].to_i, 0].max
      note = body['break_even_note'].to_s.strip
      YenDB.execute_params(
        'UPDATE finance_settings SET initial_capital = ?, break_even_note = ?, updated_at = ? WHERE id = 1',
        [cap, note.empty? ? 'khoảng 22–25 đơn/tháng' : note, Time.now.utc.iso8601]
      )
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'PUT' && path =~ %r{\A/admin/orders/(\d+)\z}
      YenServerHelpers.require_admin!(req)
      oid = Regexp.last_match(1).to_i
      body = YenServerHelpers.parse_json_body(req)
      YenDB.execute_params('UPDATE orders SET status = ? WHERE id = ?', [body['status'].to_s.strip, oid])
      YenServerHelpers.json_response(res, 200, { ok: true })

    elsif method == 'POST' && path == '/admin/partners'
      YenServerHelpers.require_admin!(req)
      body = YenServerHelpers.parse_json_body(req)
      name = body['name'].to_s.strip
      raise YenApiError.new(400, 'Vui lòng nhập tên đối tác.') if name.empty?

      code = body['referral_code'].to_s.strip.upcase
      code = "YEN-#{SecureRandom.hex(3).upcase}" if code.empty?
      YenDB.execute_params(
        'INSERT INTO partners (name, partner_type, referral_code, contact_phone, commission_terms, orders_count, total_revenue, is_demo) VALUES (?, ?, ?, ?, ?, 0, 0, 0)',
        [name, body['partner_type'].to_s.strip, code, body['contact_phone'].to_s.strip, 'Theo thỏa thuận']
      )
      YenServerHelpers.json_response(res, 201, { ok: true })

    elsif method == 'GET' && path == '/admin/excel/export-business'
      YenServerHelpers.require_admin!(req)
      settings = YenDB.query_one('SELECT * FROM finance_settings WHERE id = 1')
      products = YenDB.query('SELECT * FROM finance_products ORDER BY id ASC')
      fixed_costs = YenDB.query('SELECT * FROM finance_fixed_costs ORDER BY id ASC')
      capital_alloc = YenDB.query('SELECT * FROM finance_capital_allocation ORDER BY id ASC')
      monthly_fixed = fixed_costs.sum { |c| c['monthly_amount'].to_i }

      rows = []
      rows << ['TỔNG QUAN TÀI CHÍNH YÊN PAPER & CARD', '', '', '']
      rows << ['Vốn đầu tư đề xuất (VNĐ)', settings['initial_capital'].to_i, '', '']
      rows << ['Chi phí cố định / tháng (VNĐ)', monthly_fixed, '', '']
      rows << ['Chi phí cố định / năm (VNĐ)', monthly_fixed * 12, '', '']
      rows << ['Điểm hòa vốn', settings['break_even_note'], '', '']
      rows << ['', '', '', '']
      rows << ['BẢNG GIÁ & LÃI GỘP SẢN PHẨM', 'Giá bán (VNĐ)', 'Giá vốn (VNĐ)', 'Lãi gộp (VNĐ)']
      products.each { |p| rows << [p['name'], p['sell_price'].to_i, p['cost_price'].to_i, p['gross_profit'].to_i] }
      rows << ['', '', '', '']
      rows << ['CHI PHÍ CỐ ĐỊNH HÀNG THÁNG', 'Số tiền / tháng (VNĐ)', 'Số tiền / năm (VNĐ)', '']
      fixed_costs.each { |c| rows << [c['category'], c['monthly_amount'].to_i, c['monthly_amount'].to_i * 12, ''] }
      rows << ['', '', '', '']
      rows << ['PHÂN BỔ VỐN ĐẦU TƯ', 'Tỷ lệ (%)', 'Số tiền (VNĐ)', '']
      capital_alloc.each { |a| rows << [a['category'], a['percentage'].to_i, a['amount'].to_i, ''] }

      xlsx = YenExcel.generate_xlsx('BaoCaoTaiChinhYEN', ['Hạng mục', 'Giá trị 1', 'Giá trị 2', 'Giá trị 3'], rows)
      res.status = 200
      res['Content-Type'] = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      res['Content-Disposition'] = 'attachment; filename="yen-bao-cao-tai-chinh.xlsx"'
      res.body = xlsx

    else
      YenServerHelpers.json_response(res, 404, { error: 'Endpoint không tồn tại.' })
    end
  rescue YenApiError => e
    YenServerHelpers.json_response(res, e.status, { error: e.message })
  rescue StandardError => e
    warn "[API ERROR] #{e.class}: #{e.message}\n#{e.backtrace.first(5).join("\n")}"
    YenServerHelpers.json_response(res, 500, { error: 'Lỗi máy chủ nội bộ. Vui lòng thử lại.' })
  end
end

trap('INT') { server.shutdown }
trap('TERM') { server.shutdown }

puts "YÊN Paper & Card Server running at http://127.0.0.1:#{PORT}"
server.start
