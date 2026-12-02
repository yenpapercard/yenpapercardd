# frozen_string_literal: true

require 'zlib'
require 'rexml/document'
require 'cgi'
require 'csv'
require 'stringio'

module YenExcel
  # Generate a valid .xlsx (Office Open XML) binary string using only Ruby stdlib.
  def self.generate_xlsx(sheet_name, headers, rows)
    safe_sheet = sheet_name.to_s.gsub(/[\\\/?*\[\]:]/, '')[0, 31]
    safe_sheet = 'Sheet1' if safe_sheet.empty?

    shared_strings = []
    string_index = {}

    register_str = lambda do |s|
      str = s.to_s
      return string_index[str] if string_index.key?(str)

      idx = shared_strings.length
      shared_strings << str
      string_index[str] = idx
      idx
    end

    all_rows = [headers] + rows

    sheet_rows_xml = all_rows.each_with_index.map do |row, r_idx|
      row_num = r_idx + 1
      cells_xml = row.each_with_index.map do |val, c_idx|
        col_ref = col_letter(c_idx) + row_num.to_s
        style_attr = r_idx.zero? ? ' s="1"' : ''
        if val.is_a?(Integer) || val.is_a?(Float)
          %(<c r="#{col_ref}"#{style_attr}><v>#{val}</v></c>)
        else
          s_idx = register_str.call(val.to_s)
          %(<c r="#{col_ref}" t="s"#{style_attr}><v>#{s_idx}</v></c>)
        end
      end.join
      %(<row r="#{row_num}">#{cells_xml}</row>)
    end.join

    ss_items_xml = shared_strings.map do |s|
      escaped = CGI.escapeHTML(s)
      %(<si><t xml:space="preserve">#{escaped}</t></si>)
    end.join

    files = {
      '[Content_Types].xml' => <<~XML,
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
          <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
          <Default Extension="xml" ContentType="application/xml"/>
          <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
          <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
          <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.sharedStrings+xml"/>
          <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
        </Types>
      XML
      '_rels/.rels' => <<~XML,
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
        </Relationships>
      XML
      'xl/workbook.xml' => <<~XML,
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <sheets>
            <sheet name="#{CGI.escapeHTML(safe_sheet)}" sheetId="1" r:id="rId1"/>
          </sheets>
        </workbook>
      XML
      'xl/_rels/workbook.xml.rels' => <<~XML,
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
          <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
          <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
        </Relationships>
      XML
      'xl/styles.xml' => <<~XML,
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <fonts count="2">
            <font><sz val="11"/><name val="Calibri"/></font>
            <font><b/><sz val="11"/><color rgb="FF2F4538"/><name val="Calibri"/></font>
          </fonts>
          <fills count="3">
            <fill><patternFill patternType="none"/></fill>
            <fill><patternFill patternType="gray125"/></fill>
            <fill><patternFill patternType="solid"><fgColor rgb="FFEFE8DC"/></patternFill></fill>
          </fills>
          <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
          <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
          <cellXfs count="2">
            <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
            <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
          </cellXfs>
        </styleSheet>
      XML
      'xl/sharedStrings.xml' => <<~XML,
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="#{shared_strings.length}" uniqueCount="#{shared_strings.length}">
          #{ss_items_xml}
        </sst>
      XML
      'xl/worksheets/sheet1.xml' => <<~XML
        <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
        <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
          <sheetData>#{sheet_rows_xml}</sheetData>
        </worksheet>
      XML
    }

    build_zip(files)
  end

  # Parse uploaded .xlsx or .csv bytes into an array of row arrays.
  def self.parse_spreadsheet(bytes, filename = '')
    lower = filename.to_s.downcase
    if lower.end_with?('.xlsx') || bytes.start_with?("PK\x03\x04".b)
      parse_xlsx(bytes)
    else
      parse_csv(bytes)
    end
  end

  def self.parse_csv(bytes)
    text = bytes.dup.force_encoding('UTF-8')
    text = text.sub(/\A\xEF\xBB\xBF/, '')
    CSV.parse(text).reject { |r| r.compact.all? { |c| c.to_s.strip.empty? } }
  end

  def self.parse_xlsx(bytes)
    entries = extract_zip_entries(bytes)
    shared_strings = []
    if entries['xl/sharedStrings.xml']
      doc = REXML::Document.new(entries['xl/sharedStrings.xml'])
      doc.elements.each('sst/si') do |si|
        text_parts = []
        si.elements.each('.//t') { |t| text_parts << (t.text || '') }
        shared_strings << text_parts.join
      end
    end

    sheet_key = entries.keys.find { |k| k.start_with?('xl/worksheets/sheet') && k.end_with?('.xml') }
    raise 'Không tìm thấy sheet dữ liệu trong file Excel (.xlsx)' unless sheet_key

    sheet_doc = REXML::Document.new(entries[sheet_key])
    rows = []
    sheet_doc.elements.each('worksheet/sheetData/row') do |row_el|
      row_vals = []
      row_el.elements.each('c') do |c_el|
        ref = c_el.attributes['r'].to_s
        col_idx = ref_to_col_index(ref)
        col_idx = row_vals.length if col_idx.nil?
        while row_vals.length < col_idx
          row_vals << ''
        end

        c_type = c_el.attributes['t'].to_s
        val = ''
        if c_type == 's'
          v_el = c_el.elements['v']
          val = shared_strings[v_el.text.to_i].to_s if v_el && v_el.text
        elsif c_type == 'inlineStr'
          t_el = c_el.elements['is/t']
          val = t_el.text.to_s if t_el
        else
          v_el = c_el.elements['v']
          val = v_el.text.to_s if v_el && v_el.text
        end
        row_vals[col_idx] = val.strip
      end
      rows << row_vals unless row_vals.all?(&:empty?)
    end
    rows
  end

  def self.col_letter(index)
    str = +''
    n = index
    loop do
      str.prepend(((n % 26) + 65).chr)
      n = (n / 26) - 1
      break if n < 0
    end
    str
  end

  def self.ref_to_col_index(ref)
    letters = ref[/\A([A-Z]+)/i, 1]
    return nil unless letters

    letters.upcase.chars.reduce(0) { |acc, ch| (acc * 26) + (ch.ord - 64) } - 1
  end

  def self.build_zip(files)
    out = StringIO.new(+'', 'wb')
    central_dir = StringIO.new(+'', 'wb')
    offset = 0

    files.each do |name, content|
      name_b = name.encode('UTF-8').b
      raw = content.encode('UTF-8').b
      deflater = Zlib::Deflate.new(Zlib::DEFAULT_COMPRESSION, -Zlib::MAX_WBITS)
      compressed = deflater.deflate(raw, Zlib::FINISH)
      deflater.close
      crc = Zlib::crc32(raw)

      local_header = [
        0x04034B50, 20, 0x0800, 8, 0, 0,
        crc, compressed.bytesize, raw.bytesize,
        name_b.bytesize, 0
      ].pack('VvvvvvVVVvv')

      out.write(local_header)
      out.write(name_b)
      out.write(compressed)

      central_header = [
        0x02014B50, 20, 20, 0x0800, 8, 0, 0,
        crc, compressed.bytesize, raw.bytesize,
        name_b.bytesize, 0, 0, 0, 0, 0, offset
      ].pack('VvvvvvvVVVvvvvvVV')

      central_dir.write(central_header)
      central_dir.write(name_b)

      offset += local_header.bytesize + name_b.bytesize + compressed.bytesize
    end

    cd_bytes = central_dir.string
    eocd = [
      0x06054B50, 0, 0, files.size, files.size,
      cd_bytes.bytesize, offset, 0
    ].pack('VvvvvVVv')

    out.write(cd_bytes)
    out.write(eocd)
    out.string
  end

  def self.extract_zip_entries(bytes)
    data = bytes.b
    entries = {}
    eocd_idx = data.rindex("\x50\x4b\x05\x06".b)
    raise 'File .xlsx không hợp lệ (thiếu EOCD)' unless eocd_idx

    total_entries, _cd_size, cd_offset = data[eocd_idx + 10, 10].unpack('vVV')
    pos = cd_offset
    total_entries.times do
      sig = data[pos, 4].unpack1('V')
      break unless sig == 0x02014B50

      comp_method, _crc, comp_size, _uncomp_size, name_len, extra_len, comment_len, _disk, _iattr, _eattr, local_offset =
        data[pos + 10, 36].unpack('vxxVVVvvvvVV')
      # Actually parse standard central directory fields carefully:
      # offset +10: compression method (2), +12: time(2), +14: date(2), +16: crc(4), +20: comp_size(4), +24: uncomp_size(4)
      # +28: name_len(2), +30: extra_len(2), +32: comment_len(2), +34: disk(2), +36: iattr(2), +38: eattr(4), +42: local_offset(4)
      comp_method = data[pos + 10, 2].unpack1('v')
      comp_size = data[pos + 20, 4].unpack1('V')
      name_len = data[pos + 28, 2].unpack1('v')
      extra_len = data[pos + 30, 2].unpack1('v')
      comment_len = data[pos + 32, 2].unpack1('v')
      local_offset = data[pos + 42, 4].unpack1('V')
      name = data[pos + 46, name_len].force_encoding('UTF-8')

      l_name_len, l_extra_len = data[local_offset + 26, 4].unpack('vv')
      payload_start = local_offset + 30 + l_name_len + l_extra_len
      payload = data[payload_start, comp_size]

      content =
        if comp_method == 0
          payload
        elsif comp_method == 8
          Zlib::Inflate.new(-Zlib::MAX_WBITS).inflate(payload)
        else
          ''
        end
      entries[name] = content.force_encoding('UTF-8')
      pos += 46 + name_len + extra_len + comment_len
    end
    entries
  end
end
