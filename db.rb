# frozen_string_literal: true

require 'json'
require 'open3'
require 'fileutils'
require 'securerandom'
require 'openssl'

module YenDB
  DB_PATH = File.expand_path('../data/yen_ecosystem.db', __dir__)

  def self.sql_literal(value)
    case value
    when nil
      'NULL'
    when Integer, Float
      value.to_s
    when TrueClass
      '1'
    when FalseClass
      '0'
    else
      "'#{value.to_s.gsub("'", "''")}'"
    end
  end

  def self.exec(sql)
    FileUtils.mkdir_p(File.dirname(DB_PATH))
    stdout, stderr, status = Open3.capture3('sqlite3', DB_PATH, stdin_data: sql)
    raise "SQLite Error: #{stderr}\nSQL: #{sql}" unless status.success?

    stdout
  end

  def self.query(sql)
    FileUtils.mkdir_p(File.dirname(DB_PATH))
    stdout, stderr, status = Open3.capture3('sqlite3', '-json', DB_PATH, stdin_data: sql)
    raise "SQLite Query Error: #{stderr}\nSQL: #{sql}" unless status.success?

    trimmed = stdout.strip
    return [] if trimmed.empty?

    JSON.parse(trimmed)
  end

  def self.query_one(sql)
    query(sql).first
  end

  def self.execute_params(sql_template, params = [])
    idx = 0
    compiled = sql_template.gsub('?') do
      val = params[idx]
      idx += 1
      sql_literal(val)
    end
    exec(compiled)
  end

  def self.query_params(sql_template, params = [])
    idx = 0
    compiled = sql_template.gsub('?') do
      val = params[idx]
      idx += 1
      sql_literal(val)
    end
    query(compiled)
  end

  def self.query_one_params(sql_template, params = [])
    query_params(sql_template, params).first
  end

  def self.hash_password(password, salt = nil)
    salt ||= SecureRandom.hex(16)
    dk = OpenSSL::PKCS5.pbkdf2_hmac(password, salt, 20_000, 32, OpenSSL::Digest::SHA256.new)
    "#{salt}:#{dk.unpack1('H*')}"
  end

  def self.secure_compare(a, b)
    a_str = a.to_s.b
    b_str = b.to_s.b
    return false unless a_str.bytesize == b_str.bytesize

    res = 0
    a_str.bytes.zip(b_str.bytes) { |x, y| res |= (x ^ y) }
    res.zero?
  end

  def self.verify_password(password, stored_hash)
    return false if stored_hash.nil? || !stored_hash.include?(':')

    salt, hex = stored_hash.split(':', 2)
    expected = hash_password(password, salt).split(':', 2).last
    secure_compare(hex, expected)
  rescue StandardError
    false
  end

  def self.init_schema!
    exec(<<~SQL)
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin', 'host', 'partner')),
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        style TEXT NOT NULL,
        description TEXT NOT NULL,
        price_digital INTEGER NOT NULL,
        price_print INTEGER NOT NULL,
        price_combo INTEGER NOT NULL,
        default_palette TEXT NOT NULL,
        default_font TEXT NOT NULL,
        motif TEXT NOT NULL,
        paper_spec TEXT NOT NULL,
        featured INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS designs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        template_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        event_type TEXT NOT NULL,
        bride_name TEXT NOT NULL DEFAULT '',
        groom_name TEXT NOT NULL DEFAULT '',
        host_name TEXT NOT NULL DEFAULT '',
        event_date TEXT NOT NULL,
        event_time TEXT NOT NULL,
        venue TEXT NOT NULL,
        maps_url TEXT NOT NULL DEFAULT '',
        schedule_json TEXT NOT NULL DEFAULT '[]',
        invitation_text TEXT NOT NULL,
        photo_data TEXT NOT NULL DEFAULT '',
        color_theme TEXT NOT NULL,
        font_family TEXT NOT NULL,
        package_tier TEXT NOT NULL DEFAULT 'digital_premium',
        guest_names_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_code TEXT UNIQUE NOT NULL,
        design_id INTEGER,
        user_id INTEGER,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_email TEXT NOT NULL DEFAULT '',
        package_name TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        total_price INTEGER NOT NULL,
        referral_code TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'Mới tiếp nhận',
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id INTEGER NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        event_type TEXT NOT NULL,
        bride_name TEXT NOT NULL DEFAULT '',
        groom_name TEXT NOT NULL DEFAULT '',
        host_name TEXT NOT NULL DEFAULT '',
        event_date TEXT NOT NULL,
        event_time TEXT NOT NULL,
        venue TEXT NOT NULL,
        maps_url TEXT NOT NULL DEFAULT '',
        schedule_json TEXT NOT NULL DEFAULT '[]',
        invitation_text TEXT NOT NULL,
        photo_data TEXT NOT NULL DEFAULT '',
        color_theme TEXT NOT NULL DEFAULT 'sage_cream',
        font_family TEXT NOT NULL DEFAULT 'serif_classic',
        max_per_table INTEGER NOT NULL DEFAULT 10,
        reserve_tables INTEGER NOT NULL DEFAULT 2,
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS guests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id INTEGER NOT NULL,
        token TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        guest_group TEXT NOT NULL DEFAULT 'Bạn bè',
        phone TEXT NOT NULL DEFAULT '',
        attendees_count INTEGER NOT NULL DEFAULT 1,
        rsvp_status TEXT NOT NULL DEFAULT 'pending' CHECK(rsvp_status IN ('pending', 'attending', 'declined')),
        wishes TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id INTEGER NOT NULL,
        timing_type TEXT NOT NULL CHECK(timing_type IN ('2_days', '1_day')),
        channel TEXT NOT NULL CHECK(channel IN ('Zalo ZNS', 'SMS', 'Email')),
        message_template TEXT NOT NULL,
        integration_status TEXT NOT NULL DEFAULT 'chua_tich_hop_api',
        demo_log_status TEXT NOT NULL DEFAULT 'Chưa gửi (Demo giao diện)',
        logged_at TEXT,
        sample_response TEXT NOT NULL DEFAULT '',
        FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS gifts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id INTEGER NOT NULL,
        guest_name TEXT NOT NULL,
        relationship TEXT NOT NULL DEFAULT 'Bạn bè',
        cash_amount INTEGER NOT NULL DEFAULT 0,
        gift_item TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        return_status TEXT NOT NULL DEFAULT 'chua_dap_le' CHECK(return_status IN ('chua_dap_le', 'da_dap_le', 'khong_can')),
        return_occasion TEXT NOT NULL DEFAULT '',
        return_reminder_date TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY(event_id) REFERENCES events(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS finance_settings (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        initial_capital INTEGER NOT NULL,
        break_even_note TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS finance_products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        sell_price INTEGER NOT NULL,
        cost_price INTEGER NOT NULL,
        gross_profit INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS finance_fixed_costs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        monthly_amount INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS finance_capital_allocation (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        percentage INTEGER NOT NULL,
        amount INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS partners (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        partner_type TEXT NOT NULL,
        referral_code TEXT UNIQUE NOT NULL,
        contact_phone TEXT NOT NULL,
        commission_terms TEXT NOT NULL DEFAULT 'Theo thỏa thuận',
        orders_count INTEGER NOT NULL DEFAULT 0,
        total_revenue INTEGER NOT NULL DEFAULT 0,
        is_demo INTEGER NOT NULL DEFAULT 1
      );
    SQL
  end
end
