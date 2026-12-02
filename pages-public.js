(function () {
  const { useState, useEffect, useContext, useMemo } = React;
  const {
    html, AppContext, ZALO_URL, PHONE_DISPLAY, PALETTES, FONTS,
    formatVND, apiFetch, CardArtwork
  } = window.Yen;

  const CATEGORIES = ['Tất cả', 'Thiệp cưới', 'Thiệp sinh nhật', 'Thiệp kỷ niệm', 'Thiệp khai trương', 'Thiệp sự kiện'];
  const STYLES = ['Tất cả', 'Minimalist', 'Floral', 'Luxury', 'Vintage', 'Pastel'];

  const DESIGNER_PACKAGES = [
    { code: 'Thiệp số Cơ bản', label: 'Thiệp số Cơ bản', price: 149000, desc: 'Thiệp điện tử mẫu có sẵn, RSVP & thống kê cơ bản.' },
    { code: 'Thiệp số Cao cấp', label: 'Thiệp số Cao cấp', price: 249000, desc: 'Cá nhân hóa từng khách từ Excel, bản đồ, quản lý bàn & tiền mừng.' },
    { code: 'Thiệp in Cơ bản (100 thiệp)', label: 'Thiệp in Cơ bản (100 thiệp)', price: 500000, desc: '100 thiệp giấy mỹ thuật in chuẩn sắc nét.' },
    { code: 'Thiệp in Cao cấp (100 thiệp)', label: 'Thiệp in Cao cấp (100 thiệp)', price: 850000, desc: '100 thiệp giấy mỹ thuật cao cấp 320gsm ép kim tinh tế.' },
    { code: 'Combo Cơ bản', label: 'Combo Cơ bản (In + Số)', price: 599000, desc: '100 thiệp in cơ bản kèm bộ thiệp điện tử RSVP.' },
    { code: 'Combo Cao cấp', label: 'Combo Cao cấp (In + Số All-in-One)', price: 999000, desc: '100 thiệp in cao cấp + Trọn bộ hệ sinh thái All-in-One.' }
  ];

  /* =========================================================
     1. TRANG CHỦ
  ========================================================= */
  function HomePage() {
    const { templates, navigate, selectTemplateForDesigner, user, openLogin, showToast } = useContext(AppContext);
    const [partnerModal, setPartnerModal] = useState(false);
    const [partnerForm, setPartnerForm] = useState({ name: '', partner_type: 'Wedding Planner', contact_phone: '' });
    const [createdPartner, setCreatedPartner] = useState(null);

    const featured = useMemo(() => templates.filter((t) => Number(t.featured) === 1).slice(0, 6), [templates]);

    async function handlePartnerSubmit(e) {
      e.preventDefault();
      try {
        const res = await apiFetch('/partners/register', {
          method: 'POST',
          body: JSON.stringify(partnerForm)
        });
        setCreatedPartner(res.partner);
        showToast('Đăng ký đối tác B2B thành công! Mã giới thiệu đã được cấp.');
      } catch (err) {
        showToast(err.message, true);
      }
    }

    return html`
      <div>
        <!-- HERO BANNER -->
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <span className="pill-badge">Dự án khởi nghiệp SV Đại học Văn Lang • All-in-One Event Ecosystem</span>
              <h1 className="hero-title">Lưu giữ khoảnh khắc, gửi trao lời yêu thương</h1>
              <p className="hero-desc">
                YÊN đồng hành cùng bạn trong hành trình tạo nên lời mời đặc biệt và quản lý ngày trọng đại một cách dễ dàng.
              </p>
              <div className="hero-ctas">
                <button className="btn btn-primary btn-lg" onClick=${() => navigate('templates')}>
                  Khám phá mẫu thiệp
                </button>
                <button className="btn btn-secondary btn-lg" onClick=${() => navigate('designer')}>
                  Tự thiết kế
                </button>
                <button className="btn btn-pink btn-lg" onClick=${() => navigate('invite/guest-demo-01')}>
                  Xem thử thiệp RSVP mẫu
                </button>
              </div>
              <div className="hero-highlights">
                <div className="hero-highlight-item">
                  <strong>Trước tiệc</strong>
                  <span>Thiệp cá nhân hóa & RSVP không cần tải app</span>
                </div>
                <div className="hero-highlight-item">
                  <strong>Sát ngày tiệc</strong>
                  <span>Nhắc lịch & tính số bàn sát thực tế</span>
                </div>
                <div className="hero-highlight-item">
                  <strong>Sau tiệc</strong>
                  <span>Sổ tay tiền mừng bảo mật & nhắc đáp lễ</span>
                </div>
              </div>
            </div>

            <div className="hero-visual-wrap">
              <${CardArtwork}
                title="Lễ Thành Hôn"
                eventType="Thiệp cưới"
                brideName="Minh Anh"
                groomName="Hoàng Nam"
                eventDate="2026-12-20"
                eventTime="18:00"
                venue="Trung tâm Tiệc cưới Vườn Lan, TP.HCM"
                guestName="ThS. Lê Minh Tuấn"
                invitationText="Trân trọng kính mời Quý vị đến chung vui cùng hai gia đình trong ngày hạnh phúc."
                colorTheme="sage_cream"
                fontFamily="serif_classic"
                motif="botanical_sage"
              />
              <div className="hero-float-badge">
                <div style=${{ fontWeight: 700, color: 'var(--sage-deep)', marginBottom: '2px' }}>
                  Cốt lõi khác biệt của YÊN
                </div>
                <div style=${{ color: 'var(--muted)' }}>
                  Từ thiệp giấy mỹ thuật đến nền tảng quản lý khách mời, số bàn & tiền mừng.
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- PROMINENT MESSAGE -->
        <section className="section-tight">
          <div className="container">
            <div className="quote-banner">
              <blockquote>
                “Không chỉ là một tấm thiệp – YÊN đồng hành cùng bạn trước, trong và sau ngày trọng đại.”
              </blockquote>
              <p>
                Chốt chuẩn số bàn tiệc, hạn chế chi phí phát sinh và quản lý tiền mừng không còn sai sót.
              </p>
            </div>
          </div>
        </section>

        <!-- BRAND INTRO -->
        <section className="section">
          <div className="container grid-2" style=${{ alignItems: 'center' }}>
            <div className="surface-card" style=${{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
              <img
                src="./yen-logo.jpg"
                alt="Logo YÊN Paper & Card"
                style=${{ width: '132px', height: '132px', borderRadius: '50%', border: '2px solid var(--gold)', objectFit: 'cover' }}
              />
              <div style=${{ flex: '1 1 240px' }}>
                <span className="pill-badge gold">Về YÊN Paper & Card</span>
                <h2 className="serif" style=${{ fontSize: '30px', margin: '8px 0', color: 'var(--sage-deep)' }}>
                  Tinh tế trên từng trang giấy, thông minh trong từng trải nghiệm số
                </h2>
                <p style=${{ margin: 0, color: 'var(--muted)', fontSize: '14.5px' }}>
                  Xuất phát từ dự án khởi nghiệp của sinh viên Đại học Văn Lang, YÊN Paper & Card kết hợp nghệ thuật giấy mỹ thuật pastel tối giản với hệ sinh thái quản lý sự kiện All-in-One, giúp chủ tiệc và cả người lớn tuổi sử dụng thuận tiện ngay trên trình duyệt.
                </p>
              </div>
            </div>

            <div className="surface-card" style=${{ background: 'linear-gradient(135deg, #fffdf9, #f6efe4)' }}>
              <span className="pill-badge pink">Thông điệp cốt lõi</span>
              <h3 className="serif" style=${{ fontSize: '26px', margin: '10px 0', color: 'var(--sage-deep)' }}>
                Chốt chuẩn số bàn tiệc, hạn chế chi phí phát sinh và quản lý tiền mừng không còn sai sót.
              </h3>
              <p style=${{ color: 'var(--muted)', fontSize: '14.5px', marginBottom: '18px' }}>
                Không cần cài ứng dụng, không lo bỏ sót khách mời. Dữ liệu xác nhận tham dự đồng bộ theo thời gian thực để bạn chủ động làm việc với nhà hàng.
              </p>
              <div style=${{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick=${() => user ? navigate('ecosystem') : openLogin('Vui lòng đăng nhập tài khoản Chủ tiệc hoặc Quản trị để mở Hệ sinh thái.')}
                >
                  Mở Hệ sinh thái quản lý
                </button>
                <a className="btn btn-secondary" href=${ZALO_URL} target="_blank" rel="noreferrer">
                  Tư vấn Zalo ${PHONE_DISPLAY}
                </a>
              </div>
            </div>
          </div>
        </section>

        <!-- FEATURED COLLECTION -->
        <section className="section-tight">
          <div className="container">
            <div className="section-heading">
              <span className="pill-badge">Bộ sưu tập nổi bật</span>
              <h2>Thiết kế thanh lịch cho mọi dịp trọng đại</h2>
              <p>Tông xanh sage, trắng kem, be ấm và hồng pastel sang trọng, dễ dàng tùy chỉnh theo dấu ấn riêng.</p>
            </div>
            <div className="grid-3">
              ${featured.map((tpl) => html`
                <div key=${tpl.id} className="template-card">
                  <div className="template-preview-box">
                    <${CardArtwork}
                      compact=${true}
                      title=${tpl.name}
                      eventType=${tpl.category}
                      brideName="Minh Anh"
                      groomName="Hoàng Nam"
                      hostName="Gia đình YÊN"
                      colorTheme=${tpl.default_palette}
                      fontFamily=${tpl.default_font}
                      motif=${tpl.motif}
                    />
                  </div>
                  <div className="template-body">
                    <div className="template-meta">
                      <span className="pill-badge">${tpl.category}</span>
                      <span className="pill-badge pink">${tpl.style}</span>
                    </div>
                    <h3 className="template-title">${tpl.name}</h3>
                    <p className="template-desc">${tpl.description}</p>
                    <div className="template-price">Từ ${formatVND(tpl.price_digital)}</div>
                    <div className="template-actions">
                      <button className="btn btn-secondary btn-sm" onClick=${() => navigate('templates')}>Xem thư viện</button>
                      <button className="btn btn-primary btn-sm" onClick=${() => selectTemplateForDesigner(tpl)}>Sử dụng mẫu</button>
                    </div>
                  </div>
                </div>
              `)}
            </div>
          </div>
        </section>

        <!-- ALL-IN-ONE ECOSYSTEM -->
        <section className="section">
          <div className="container">
            <div className="section-heading">
              <span className="pill-badge gold">Điểm khác biệt cốt lõi</span>
              <h2>Hệ sinh thái quản lý sự kiện 3 giai đoạn</h2>
              <p>Đồng hành trọn vẹn từ khâu gửi thiệp mời đến ngày tổ chức và tri ân sau tiệc.</p>
            </div>
            <div className="grid-3">
              <div className="surface-card">
                <span className="pill-badge">Giai đoạn 1 • Trước tiệc (Pre-Event)</span>
                <h3 className="serif" style=${{ fontSize: '24px', margin: '12px 0 8px', color: 'var(--sage-deep)' }}>
                  Thiệp cá nhân hóa & RSVP thông minh
                </h3>
                <ul style=${{ paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px', margin: 0 }}>
                  <li>Nhập danh sách từ Excel, tự động tạo link riêng hiển thị tên từng khách.</li>
                  <li>Chia sẻ nhanh qua Zalo & Messenger, khách không cần cài app.</li>
                  <li>RSVP hai nút lớn thân thiện người lớn tuổi, chống trùng lặp và cho phép cập nhật.</li>
                  <li>Thống kê tỷ lệ phản hồi theo thời gian thực & xuất Excel.</li>
                </ul>
              </div>
              <div className="surface-card">
                <span className="pill-badge pink">Giai đoạn 2 • Sát ngày tiệc (Pre-Check)</span>
                <h3 className="serif" style=${{ fontSize: '24px', margin: '12px 0 8px', color: 'var(--sage-deep)' }}>
                  Nhắc lịch & Chốt chuẩn số bàn
                </h3>
                <ul style=${{ paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px', margin: 0 }}>
                  <li>Thiết lập nội dung nhắc trước 2 ngày & 1 ngày qua Zalo ZNS, SMS, Email.</li>
                  <li>Theo dõi số khách đã xác nhận, chưa xác nhận và khách phát sinh.</li>
                  <li>Nhập số người/bàn và số bàn dự phòng để hệ thống tính bàn đề xuất.</li>
                  <li>Cảnh báo kịp thời khi lượng khách thay đổi để làm việc với nhà hàng.</li>
                </ul>
              </div>
              <div className="surface-card">
                <span className="pill-badge gold">Giai đoạn 3 • Sau tiệc (Post-Event)</span>
                <h3 className="serif" style=${{ fontSize: '24px', margin: '12px 0 8px', color: 'var(--sage-deep)' }}>
                  Sổ tay tiền mừng & Nhắc đáp lễ
                </h3>
                <ul style=${{ paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px', margin: 0 }}>
                  <li>Ghi nhận tiền mừng, quà tặng, mối quan hệ; tìm kiếm & lọc nhóm dễ dàng.</li>
                  <li>Bảo mật tuyệt đối: chỉ chủ tiệc được cấp quyền mới xem được dữ liệu.</li>
                  <li>Theo dõi trạng thái chưa/đã đáp lễ, dịp và ngày nhắc lịch trong tương lai.</li>
                  <li>Xuất toàn bộ sổ tay ra file Excel (.xlsx) lưu trữ lâu dài.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- 6 BENEFITS (I) -->
        <section className="section-tight">
          <div className="container">
            <div className="section-heading">
              <span className="pill-badge">Lợi ích khi lựa chọn YÊN</span>
              <h2>Mọi công việc tổ chức tiệc gọn gàng trong một nền tảng</h2>
            </div>
            <div className="grid-3">
              ${[
                ['Không bỏ sót khách mời', 'Quản lý danh sách tập trung từ Excel, phân nhóm rõ ràng Nhà Gái, Nhà Trai, Bạn bè, Đồng nghiệp.'],
                ['Xác nhận tham dự dễ dàng', 'Hai nút THAM DỰ / KHÔNG THAM DỰ cỡ lớn, chữ rõ ràng để ông bà, cha mẹ thao tác ngay trên điện thoại.'],
                ['Hạn chế thừa hoặc thiếu bàn', 'Tự động tính số bàn dự kiến & dự phòng dựa trên phản hồi RSVP thực tế trước ngày đãi tiệc.'],
                ['Quản lý tiền mừng rõ ràng', 'Sổ tay ghi chép tiền mừng & quà tặng phân quyền riêng tư, tổng hợp nhanh và xuất Excel.'],
                ['Không quên lịch đáp lễ', 'Đặt ngày nhắc lịch cho các dịp đám cưới, tân gia, thôi nôi của người thân bạn bè trong tương lai.'],
                ['Tất cả trong một nền tảng', 'Từ thiệp in mỹ thuật, thiệp số cá nhân hóa đến quản trị sự kiện đều đồng bộ tại YÊN Paper & Card.']
              ].map(([title, desc], i) => html`
                <div key=${i} className="surface-card">
                  <div style=${{ fontWeight: 700, color: 'var(--gold)', fontSize: '13px', marginBottom: '6px' }}>0${i + 1}</div>
                  <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 8px', color: 'var(--sage-deep)' }}>${title}</h4>
                  <p style=${{ margin: 0, color: 'var(--muted)', fontSize: '14px' }}>${desc}</p>
                </div>
              `)}
            </div>
          </div>
        </section>

        <!-- PACKAGES (F) -->
        <section className="section">
          <div className="container">
            <div className="section-heading">
              <span className="pill-badge pink">Các gói dịch vụ</span>
              <h2>Lựa chọn linh hoạt theo nhu cầu sự kiện</h2>
            </div>
            <div className="grid-3">
              <div className="surface-card" style=${{ display: 'flex', flexDirection: 'column' }}>
                <span className="pill-badge">Gói 1 • Cơ bản</span>
                <h3 className="serif" style=${{ fontSize: '26px', margin: '12px 0 4px', color: 'var(--sage-deep)' }}>Freemium / Giá rẻ</h3>
                <div style=${{ fontWeight: 700, color: 'var(--sage)', marginBottom: '14px' }}>Từ 149.000 VNĐ</div>
                <ul style=${{ paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px', flex: 1 }}>
                  <li>Sử dụng mẫu thiệp có sẵn</li>
                  <li>Thay đổi thông tin sự kiện</li>
                  <li>Thiệp điện tử tối ưu di động</li>
                  <li>RSVP xác nhận tham dự cơ bản</li>
                  <li>Thống kê tham dự cơ bản</li>
                </ul>
                <button className="btn btn-secondary" onClick=${() => navigate('designer')}>Bắt đầu thiết kế</button>
              </div>

              <div className="surface-card" style=${{ display: 'flex', flexDirection: 'column', border: '2px solid var(--sage)', background: '#fff' }}>
                <span className="pill-badge gold">Gói 2 • Nâng cao (Khuyên dùng)</span>
                <h3 className="serif" style=${{ fontSize: '26px', margin: '12px 0 4px', color: 'var(--sage-deep)' }}>Premium All-in-One</h3>
                <div style=${{ fontWeight: 700, color: 'var(--sage)', marginBottom: '14px' }}>249.000đ (Số) • 999.000đ (Combo)</div>
                <ul style=${{ paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px', flex: 1 }}>
                  <li>Thiết kế độc quyền & tích hợp bản đồ</li>
                  <li>Cá nhân hóa tên từng khách từ Excel</li>
                  <li>RSVP nâng cao & quản lý khách mời</li>
                  <li>Nhắc lịch trước tiệc & quản lý số bàn</li>
                  <li>Sổ tay tiền mừng, đáp lễ lâu dài & xuất Excel</li>
                </ul>
                <button className="btn btn-primary" onClick=${() => navigate('designer')}>Chọn gói Nâng cao</button>
              </div>

              <div className="surface-card" style=${{ display: 'flex', flexDirection: 'column' }}>
                <span className="pill-badge pink">Gói 3 • Hợp tác B2B</span>
                <h3 className="serif" style=${{ fontSize: '26px', margin: '12px 0 4px', color: 'var(--sage-deep)' }}>Đối tác Ngành Cưới</h3>
                <div style=${{ fontWeight: 700, color: 'var(--sage)', marginBottom: '14px' }}>Chia sẻ doanh thu theo thỏa thuận</div>
                <ul style=${{ paddingLeft: '18px', color: 'var(--muted)', fontSize: '14px', flex: 1 }}>
                  <li>Wedding Planner & Tổ chức sự kiện</li>
                  <li>Studio chụp ảnh cưới</li>
                  <li>Nhà hàng tiệc cưới</li>
                  <li>Cấp mã giới thiệu & bảng thống kê đơn hàng đối tác</li>
                  <li>Chính sách hợp tác trao đổi trực tiếp theo thỏa thuận</li>
                </ul>
                <button className="btn btn-pink" onClick=${() => setPartnerModal(true)}>Đăng ký mã đối tác B2B</button>
              </div>
            </div>
          </div>
        </section>

        <!-- PROCESS + TESTIMONIALS + PARTNERS -->
        <section className="section-tight">
          <div className="container grid-2">
            <div className="surface-card">
              <span className="pill-badge">Quy trình sử dụng</span>
              <h3 className="serif" style=${{ fontSize: '26px', margin: '10px 0 16px', color: 'var(--sage-deep)' }}>
                4 bước nhanh gọn để sẵn sàng đón khách
              </h3>
              <div style=${{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px' }}>
                <div><strong>1. Chọn mẫu & Tự thiết kế:</strong> Tùy biến thông tin, hình ảnh, màu sắc ngay trên web.</div>
                <div><strong>2. Nhập Excel khách mời:</strong> Tải lên danh sách khách để tạo link cá nhân hóa riêng.</div>
                <div><strong>3. Gửi qua Zalo & theo dõi RSVP:</strong> Khách nhấn Tham dự / Không tham dự không cần đăng nhập.</div>
                <div><strong>4. Chốt bàn & Quản lý sau tiệc:</strong> Cân đối bàn dự phòng và lưu sổ tay tiền mừng, đáp lễ.</div>
              </div>
              <div style=${{ marginTop: '18px' }}>
                <button className="btn btn-secondary btn-sm" onClick=${() => navigate('guide')}>Xem hướng dẫn chi tiết 8 bước →</button>
              </div>
            </div>

            <div className="surface-card">
              <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span className="pill-badge gold">Đánh giá khách hàng</span>
                <span style=${{ fontSize: '11.5px', color: 'var(--muted)' }}>*Dữ liệu minh họa thuyết trình</span>
              </div>
              <div style=${{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
                <div style=${{ padding: '12px 14px', background: 'var(--cream)', borderRadius: '12px', border: '1px solid var(--beige-border)' }}>
                  <p style=${{ margin: '0 0 6px', fontSize: '14px' }}>
                    “Ba mẹ hai bên rất thích vì chữ trên thiệp rõ ràng, chỉ cần bấm nút Tham Dự lớn là xong, không phải tải app.”
                  </p>
                  <strong style=${{ fontSize: '12.5px', color: 'var(--sage-deep)' }}>— Minh Anh & Hoàng Nam (Khách hàng mẫu TP.HCM)</strong>
                </div>
                <div style=${{ padding: '12px 14px', background: 'var(--cream)', borderRadius: '12px', border: '1px solid var(--beige-border)' }}>
                  <p style=${{ margin: '0 0 6px', fontSize: '14px' }}>
                    “Nhờ bảng tổng hợp bàn dự phòng và sổ tay tiền mừng xuất Excel, hai vợ chồng chốt số bàn với nhà hàng rất tự tin.”
                  </p>
                  <strong style=${{ fontSize: '12.5px', color: 'var(--sage-deep)' }}>— Gia Huy & Thảo Vy (Khách hàng mẫu)</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- PARTNERS -->
        <section className="section-tight">
          <div className="container surface-card" style=${{ textAlign: 'center' }}>
            <span className="pill-badge">Đối tác đồng hành</span>
            <h3 className="serif" style=${{ fontSize: '26px', margin: '10px 0 18px', color: 'var(--sage-deep)' }}>
              Kết nối Wedding Planner • Studio Cưới • Nhà hàng Tiệc cưới
            </h3>
            <div className="grid-3" style=${{ marginBottom: '20px' }}>
              <div style=${{ padding: '16px', background: 'var(--cream)', borderRadius: '12px', border: '1px solid var(--beige-border)' }}>
                <strong>Lá & Hoa Wedding Planner</strong>
                <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>Đối tác điều phối tiệc cưới (Mẫu)</div>
              </div>
              <div style=${{ padding: '16px', background: 'var(--cream)', borderRadius: '12px', border: '1px solid var(--beige-border)' }}>
                <strong>Mơ Studio Bridal</strong>
                <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>Studio chụp ảnh cưới (Mẫu)</div>
              </div>
              <div style=${{ padding: '16px', background: 'var(--cream)', borderRadius: '12px', border: '1px solid var(--beige-border)' }}>
                <strong>White Lotus Riverside</strong>
                <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>Nhà hàng tiệc cưới (Mẫu)</div>
              </div>
            </div>
            <button className="btn btn-secondary" onClick=${() => setPartnerModal(true)}>
              Đăng ký hợp tác B2B & Nhận mã giới thiệu
            </button>
          </div>
        </section>

        ${partnerModal ? html`
          <div className="modal-backdrop" onClick=${() => { setPartnerModal(false); setCreatedPartner(null); }}>
            <div className="modal-card" onClick=${(e) => e.stopPropagation()}>
              <h3 className="serif" style=${{ fontSize: '26px', margin: '0 0 8px', color: 'var(--sage-deep)' }}>
                Đăng ký Hợp tác Đối tác B2B
              </h3>
              <p style=${{ color: 'var(--muted)', fontSize: '14px', marginTop: 0 }}>
                Chính sách chia sẻ doanh thu sẽ được hai bên trao đổi và ký kết theo thỏa thuận thực tế.
              </p>
              ${createdPartner ? html`
                <div className="surface-card" style=${{ background: 'var(--sage-soft)', marginBottom: '14px' }}>
                  <strong>Đã cấp mã giới thiệu đối tác:</strong>
                  <div style=${{ fontSize: '22px', fontWeight: 700, color: 'var(--sage-deep)', margin: '6px 0' }}>${createdPartner.referral_code}</div>
                  <div style=${{ fontSize: '13px' }}>Điều khoản hoa hồng: <strong>${createdPartner.commission_terms}</strong></div>
                </div>
                <button className="btn btn-primary" onClick=${() => { setPartnerModal(false); setCreatedPartner(null); }}>Đóng</button>
              ` : html`
                <form onSubmit=${handlePartnerSubmit}>
                  <div className="field">
                    <label>Tên Studio / Wedding Planner / Nhà hàng *</label>
                    <input className="input" required value=${partnerForm.name} onInput=${(e) => setPartnerForm({ ...partnerForm, name: e.target.value })} placeholder="VD: Nắng Studio Bridal" />
                  </div>
                  <div className="field">
                    <label>Loại hình đối tác</label>
                    <select className="select" value=${partnerForm.partner_type} onChange=${(e) => setPartnerForm({ ...partnerForm, partner_type: e.target.value })}>
                      <option value="Wedding Planner">Wedding Planner</option>
                      <option value="Studio chụp ảnh cưới">Studio chụp ảnh cưới</option>
                      <option value="Nhà hàng tiệc cưới">Nhà hàng tiệc cưới</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Số điện thoại / Zalo liên hệ *</label>
                    <input className="input" required value=${partnerForm.contact_phone} onInput=${(e) => setPartnerForm({ ...partnerForm, contact_phone: e.target.value })} placeholder="09xxxxxxxx" />
                  </div>
                  <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary" onClick=${() => setPartnerModal(false)}>Hủy</button>
                    <button type="submit" className="btn btn-primary">Nhận mã giới thiệu</button>
                  </div>
                </form>
              `}
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  /* =========================================================
     2. TRANG MẪU THIỆP
  ========================================================= */
  function TemplatesPage() {
    const { templates, selectTemplateForDesigner } = useContext(AppContext);
    const [search, setSearch] = useState('');
    const [cat, setCat] = useState('Tất cả');
    const [styleFilter, setStyleFilter] = useState('Tất cả');
    const [detailTpl, setDetailTpl] = useState(null);

    const filtered = useMemo(() => {
      return templates.filter((t) => {
        const matchCat = cat === 'Tất cả' || t.category === cat;
        const matchStyle = styleFilter === 'Tất cả' || t.style === styleFilter;
        const q = search.trim().toLowerCase();
        const matchQ = !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.style.toLowerCase().includes(q);
        return matchCat && matchStyle && matchQ;
      });
    }, [templates, cat, styleFilter, search]);

    return html`
      <div className="container section-tight">
        <div className="section-heading">
          <span className="pill-badge">Thư viện ${templates.length} mẫu thiệp YÊN</span>
          <h2>Khám phá bộ sưu tập thiệp thanh lịch</h2>
          <p>Lọc theo dịp sự kiện, phong cách thẩm mỹ hoặc tìm kiếm trực tiếp.</p>
        </div>

        <div className="surface-card" style=${{ marginBottom: '26px' }}>
          <div className="grid-3" style=${{ gap: '14px' }}>
            <div className="field" style=${{ marginBottom: 0 }}>
              <label>Tìm kiếm mẫu thiệp</label>
              <input
                className="input"
                placeholder="Nhập tên mẫu, phong cách, chất liệu..."
                value=${search}
                onInput=${(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="field" style=${{ marginBottom: 0 }}>
              <label>Phân loại sự kiện</label>
              <select className="select" value=${cat} onChange=${(e) => setCat(e.target.value)}>
                ${CATEGORIES.map((c) => html`<option key=${c} value=${c}>${c}</option>`)}
              </select>
            </div>
            <div className="field" style=${{ marginBottom: 0 }}>
              <label>Phong cách thiết kế</label>
              <select className="select" value=${styleFilter} onChange=${(e) => setStyleFilter(e.target.value)}>
                ${STYLES.map((s) => html`<option key=${s} value=${s}>${s}</option>`)}
              </select>
            </div>
          </div>
          <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
            ${CATEGORIES.map((c) => html`
              <button key=${c} className=${'tab-btn ' + (cat === c ? 'active' : '')} onClick=${() => setCat(c)}>${c}</button>
            `)}
          </div>
        </div>

        <div style=${{ marginBottom: '16px', color: 'var(--muted)', fontSize: '13.5px' }}>
          Hiển thị <strong>${filtered.length}</strong> mẫu thiệp phù hợp.
        </div>

        <div className="grid-3">
          ${filtered.map((tpl) => html`
            <div key=${tpl.id} className="template-card">
              <div className="template-preview-box">
                <${CardArtwork}
                  compact=${true}
                  title=${tpl.name}
                  eventType=${tpl.category}
                  brideName="Minh Anh"
                  groomName="Hoàng Nam"
                  hostName="YÊN Studio"
                  colorTheme=${tpl.default_palette}
                  fontFamily=${tpl.default_font}
                  motif=${tpl.motif}
                />
              </div>
              <div className="template-body">
                <div className="template-meta">
                  <span className="pill-badge">${tpl.category}</span>
                  <span className="pill-badge pink">${tpl.style}</span>
                </div>
                <h3 className="template-title">${tpl.name}</h3>
                <p className="template-desc">${tpl.description}</p>
                <div className="template-price">
                  Thiệp số: ${formatVND(tpl.price_digital)} • Combo: ${formatVND(tpl.price_combo)}
                </div>
                <div className="template-actions">
                  <button className="btn btn-secondary btn-sm" onClick=${() => setDetailTpl(tpl)}>Xem chi tiết</button>
                  <button className="btn btn-primary btn-sm" onClick=${() => selectTemplateForDesigner(tpl)}>Sử dụng mẫu</button>
                </div>
              </div>
            </div>
          `)}
        </div>

        ${detailTpl ? html`
          <div className="modal-backdrop" onClick=${() => setDetailTpl(null)}>
            <div className="modal-card wide" onClick=${(e) => e.stopPropagation()}>
              <div className="grid-2" style=${{ alignItems: 'center' }}>
                <${CardArtwork}
                  title=${detailTpl.name}
                  eventType=${detailTpl.category}
                  brideName="Minh Anh"
                  groomName="Hoàng Nam"
                  hostName="Chủ sự kiện"
                  guestName="Quý khách mời"
                  colorTheme=${detailTpl.default_palette}
                  fontFamily=${detailTpl.default_font}
                  motif=${detailTpl.motif}
                />
                <div>
                  <div style=${{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                    <span className="pill-badge">${detailTpl.category}</span>
                    <span className="pill-badge pink">${detailTpl.style}</span>
                  </div>
                  <h3 className="serif" style=${{ fontSize: '30px', margin: '0 0 8px', color: 'var(--sage-deep)' }}>${detailTpl.name}</h3>
                  <p style=${{ color: 'var(--muted)' }}>${detailTpl.description}</p>
                  <div className="surface-card" style=${{ padding: '14px', marginBottom: '16px' }}>
                    <div style=${{ fontSize: '13px', marginBottom: '6px' }}><strong>Chất liệu thiệp in:</strong> ${detailTpl.paper_spec}</div>
                    <div style=${{ fontSize: '13px', marginBottom: '6px' }}><strong>Giá thiệp điện tử:</strong> ${formatVND(detailTpl.price_digital)}</div>
                    <div style=${{ fontSize: '13px', marginBottom: '6px' }}><strong>Giá 100 thiệp in:</strong> ${formatVND(detailTpl.price_print)}</div>
                    <div style=${{ fontSize: '13px' }}><strong>Giá Combo (In + Số):</strong> ${formatVND(detailTpl.price_combo)}</div>
                  </div>
                  <div style=${{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick=${() => { const t = detailTpl; setDetailTpl(null); selectTemplateForDesigner(t); }}>
                      Tùy chỉnh mẫu này ngay
                    </button>
                    <button className="btn btn-secondary" onClick=${() => setDetailTpl(null)}>Đóng</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  /* =========================================================
     3. TRANG TỰ THIẾT KẾ (3-COLUMN LIVE STUDIO)
  ========================================================= */
  function DesignerPage() {
    const { templates, activeTemplate, setActiveTemplate, user, showToast, navigate } = useContext(AppContext);

    const [form, setForm] = useState({
      template_id: activeTemplate ? activeTemplate.id : (templates[0]?.id || 1),
      title: 'Lễ Thành Hôn Minh Anh & Hoàng Nam',
      event_type: activeTemplate ? activeTemplate.category : 'Thiệp cưới',
      bride_name: 'Nguyễn Minh Anh',
      groom_name: 'Trần Hoàng Nam',
      host_name: 'Gia đình Minh Anh & Hoàng Nam',
      event_date: '2026-12-20',
      event_time: '18:00',
      venue: 'Trung tâm Tiệc cưới Vườn Lan, 69/68 Đặng Thùy Trâm, Bình Thạnh, TP.HCM',
      maps_url: 'https://maps.google.com/?q=69/68+Dang+Thuy+Tram+Binh+Thanh+TP+HCM',
      invitation_text: 'Trân trọng kính mời Quý vị đến chung vui cùng gia đình trong ngày trọng đại. Sự hiện diện của Quý vị là niềm vinh hạnh lớn nhất của chúng tôi.',
      photo_data: '',
      color_theme: activeTemplate ? activeTemplate.default_palette : 'sage_cream',
      font_family: activeTemplate ? activeTemplate.default_font : 'serif_classic',
      package_tier: 'Combo Cao cấp'
    });

    const [guestList, setGuestList] = useState([
      { name: 'Cô Ba Hương', guest_group: 'Gia đình Nhà Gái', phone: '0901234001' },
      { name: 'ThS. Lê Minh Tuấn', guest_group: 'Giảng viên Văn Lang', phone: '0901234005' }
    ]);
    const [previewGuestIdx, setPreviewGuestIdx] = useState(0);
    const [manualGuestName, setManualGuestName] = useState('');
    const [savedDesign, setSavedDesign] = useState(null);
    const [orderModal, setOrderModal] = useState(false);
    const [orderForm, setOrderForm] = useState({ customer_name: '', customer_phone: '', customer_email: '', referral_code: '', notes: '' });
    const [orderSuccess, setOrderSuccess] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
      if (activeTemplate) {
        setForm((prev) => ({
          ...prev,
          template_id: activeTemplate.id,
          event_type: activeTemplate.category,
          color_theme: activeTemplate.default_palette,
          font_family: activeTemplate.default_font
        }));
      }
    }, [activeTemplate]);

    const currentTemplate = useMemo(
      () => templates.find((t) => Number(t.id) === Number(form.template_id)) || templates[0],
      [templates, form.template_id]
    );

    const selectedPkg = useMemo(
      () => DESIGNER_PACKAGES.find((p) => p.code === form.package_tier) || DESIGNER_PACKAGES[1],
      [form.package_tier]
    );

    function handlePhotoUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1200000) {
        showToast('Vui lòng chọn ảnh dung lượng dưới 1.2MB.', true);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => setForm((prev) => ({ ...prev, photo_data: String(reader.result || '') }));
      reader.readAsDataURL(file);
    }

    async function handleExcelImport(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUrl = String(reader.result || '');
          const res = await apiFetch('/excel/parse', {
            method: 'POST',
            body: JSON.stringify({ filename: file.name, content_base64: dataUrl })
          });
          setGuestList(res.guests || []);
          setPreviewGuestIdx(0);
          showToast(`Đã nhập ${res.total} khách mời từ file ${file.name} để cá nhân hóa tên trên thiệp!`);
        } catch (err) {
          showToast(err.message, true);
        }
      };
      reader.readAsDataURL(file);
    }

    async function handleSaveDesign(createEvent = false) {
      setSaving(true);
      try {
        const res = await apiFetch('/designs', {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            guest_names: guestList,
            create_event: createEvent
          })
        });
        setSavedDesign(res);
        showToast(createEvent && res.event
          ? 'Đã lưu thiết kế và khởi tạo Sự kiện trong Hệ sinh thái quản lý!'
          : 'Đã lưu bản thiết kế thiệp thành công!');
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setSaving(false);
      }
    }

    async function handleOrderSubmit(e) {
      e.preventDefault();
      try {
        let designId = savedDesign?.design?.id || null;
        if (!designId) {
          const dRes = await apiFetch('/designs', {
            method: 'POST',
            body: JSON.stringify({ ...form, guest_names: guestList })
          });
          setSavedDesign(dRes);
          designId = dRes.design.id;
        }
        const oRes = await apiFetch('/orders', {
          method: 'POST',
          body: JSON.stringify({
            ...orderForm,
            design_id: designId,
            package_name: selectedPkg.code,
            quantity: 1,
            total_price: selectedPkg.price
          })
        });
        setOrderSuccess(oRes.order);
        showToast('Đơn đặt thiệp đã được ghi nhận vào hệ thống!');
      } catch (err) {
        showToast(err.message, true);
      }
    }

    const activeGuestName = guestList[previewGuestIdx]?.name || '';

    return html`
      <div className="container section-tight">
        <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
          <div>
            <span className="pill-badge">Trình thiết kế thiệp trực tiếp</span>
            <h2 className="serif" style=${{ fontSize: '34px', margin: '6px 0 4px', color: 'var(--sage-deep)' }}>
              Tự thiết kế & Cá nhân hóa thiệp mời YÊN
            </h2>
            <p style=${{ margin: 0, color: 'var(--muted)' }}>
              Chỉnh sửa nội dung, màu sắc, phông chữ, tải ảnh cá nhân và nhập danh sách Excel để xem trước theo thời gian thực.
            </p>
          </div>
          <a className="btn btn-secondary btn-sm" href="/api/excel/sample-guests">
            Tải file Excel khách mẫu (.xlsx)
          </a>
        </div>

        <div className="studio-layout">
          <!-- LEFT COLUMN: TOOLS -->
          <div className="studio-panel">
            <h4 className="serif" style=${{ fontSize: '21px', margin: '0 0 14px', color: 'var(--sage-deep)' }}>
              1. Mẫu & Nội dung thiệp
            </h4>
            <div className="field">
              <label>Chọn mẫu thiệp</label>
              <select
                className="select"
                value=${form.template_id}
                onChange=${(e) => {
                  const tpl = templates.find((t) => Number(t.id) === Number(e.target.value));
                  if (tpl) {
                    setActiveTemplate(tpl);
                    setForm({
                      ...form,
                      template_id: tpl.id,
                      event_type: tpl.category,
                      color_theme: tpl.default_palette,
                      font_family: tpl.default_font
                    });
                  }
                }}
              >
                ${templates.map((t) => html`<option key=${t.id} value=${t.id}>${t.name} (${t.category})</option>`)}
              </select>
            </div>

            <div className="field">
              <label>Loại thiệp / Tiêu đề sự kiện</label>
              <input className="input" value=${form.title} onInput=${(e) => setForm({ ...form, title: e.target.value })} />
            </div>

            ${(form.event_type === 'Thiệp cưới' || form.event_type === 'Thiệp kỷ niệm') ? html`
              <div className="grid-2" style=${{ gap: '10px' }}>
                <div className="field">
                  <label>Tên Cô dâu</label>
                  <input className="input" value=${form.bride_name} onInput=${(e) => setForm({ ...form, bride_name: e.target.value })} />
                </div>
                <div className="field">
                  <label>Tên Chú rể</label>
                  <input className="input" value=${form.groom_name} onInput=${(e) => setForm({ ...form, groom_name: e.target.value })} />
                </div>
              </div>
            ` : html`
              <div className="field">
                <label>Tên chủ sự kiện / Đơn vị</label>
                <input className="input" value=${form.host_name} onInput=${(e) => setForm({ ...form, host_name: e.target.value })} />
              </div>
            `}

            <div className="grid-2" style=${{ gap: '10px' }}>
              <div className="field">
                <label>Ngày tổ chức</label>
                <input type="date" className="input" value=${form.event_date} onInput=${(e) => setForm({ ...form, event_date: e.target.value })} />
              </div>
              <div className="field">
                <label>Giờ đón khách</label>
                <input type="time" className="input" value=${form.event_time} onInput=${(e) => setForm({ ...form, event_time: e.target.value })} />
              </div>
            </div>

            <div className="field">
              <label>Địa điểm tổ chức</label>
              <input className="input" value=${form.venue} onInput=${(e) => setForm({ ...form, venue: e.target.value })} />
            </div>

            <div className="field">
              <label>Link Google Maps</label>
              <input className="input" value=${form.maps_url} onInput=${(e) => setForm({ ...form, maps_url: e.target.value })} placeholder="https://maps.google.com/..." />
            </div>

            <div className="field">
              <label>Lời mời gửi khách</label>
              <textarea className="textarea" value=${form.invitation_text} onInput=${(e) => setForm({ ...form, invitation_text: e.target.value })} />
            </div>

            <div className="field">
              <label>Tải ảnh cá nhân / Ảnh cặp đôi</label>
              <input type="file" accept="image/*" className="input" onChange=${handlePhotoUpload} />
              ${form.photo_data ? html`
                <button type="button" className="btn btn-secondary btn-sm" style=${{ marginTop: '6px' }} onClick=${() => setForm({ ...form, photo_data: '' })}>
                  Xóa ảnh đã tải
                </button>
              ` : null}
            </div>

            <div className="grid-2" style=${{ gap: '10px' }}>
              <div className="field">
                <label>Bảng màu</label>
                <select className="select" value=${form.color_theme} onChange=${(e) => setForm({ ...form, color_theme: e.target.value })}>
                  ${Object.entries(PALETTES).map(([k, p]) => html`<option key=${k} value=${k}>${p.name}</option>`)}
                </select>
              </div>
              <div className="field">
                <label>Font chữ</label>
                <select className="select" value=${form.font_family} onChange=${(e) => setForm({ ...form, font_family: e.target.value })}>
                  ${Object.entries(FONTS).map(([k, f]) => html`<option key=${k} value=${k}>${f.name}</option>`)}
                </select>
              </div>
            </div>

            <div style=${{ borderTop: '1px solid var(--beige-border)', paddingTop: '14px', marginTop: '8px' }}>
              <label style=${{ fontSize: '13px', fontWeight: 700, color: 'var(--sage-deep)', display: 'block', marginBottom: '6px' }}>
                Cá nhân hóa tên khách từ Excel (.xlsx / .csv)
              </label>
              <input type="file" accept=".xlsx,.csv" className="input" onChange=${handleExcelImport} />
              <div style=${{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                <input
                  className="input"
                  placeholder="Hoặc thêm nhanh tên khách..."
                  value=${manualGuestName}
                  onInput=${(e) => setManualGuestName(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick=${() => {
                    if (!manualGuestName.trim()) return;
                    setGuestList([...guestList, { name: manualGuestName.trim(), guest_group: 'Khách mời', phone: '' }]);
                    setPreviewGuestIdx(guestList.length);
                    setManualGuestName('');
                  }}
                >
                  Thêm
                </button>
              </div>
            </div>
          </div>

          <!-- CENTER COLUMN: LIVE PREVIEW -->
          <div className="studio-canvas">
            <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '10px', flexWrap: 'wrap' }}>
              <span className="pill-badge">Xem trước thời gian thực</span>
              ${guestList.length > 0 ? html`
                <div style=${{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style=${{ fontSize: '12.5px', fontWeight: 600 }}>Tên khách trên thiệp:</span>
                  <select
                    className="select"
                    style=${{ width: 'auto', padding: '6px 10px', fontSize: '13px' }}
                    value=${previewGuestIdx}
                    onChange=${(e) => setPreviewGuestIdx(Number(e.target.value))}
                  >
                    ${guestList.map((g, idx) => html`<option key=${idx} value=${idx}>${g.name}</option>`)}
                  </select>
                </div>
              ` : null}
            </div>

            <${CardArtwork}
              title=${form.title}
              eventType=${form.event_type}
              brideName=${form.bride_name}
              groomName=${form.groom_name}
              hostName=${form.host_name}
              eventDate=${form.event_date}
              eventTime=${form.event_time}
              venue=${form.venue}
              invitationText=${form.invitation_text}
              guestName=${activeGuestName}
              photoData=${form.photo_data}
              colorTheme=${form.color_theme}
              fontFamily=${form.font_family}
              motif=${currentTemplate ? currentTemplate.motif : 'botanical_sage'}
            />

            ${form.maps_url ? html`
              <a className="btn btn-secondary btn-sm" href=${form.maps_url} target="_blank" rel="noreferrer">
                Xem vị trí trên Google Maps ↗
              </a>
            ` : null}
          </div>

          <!-- RIGHT COLUMN: PRICING & ORDER -->
          <div className="studio-panel">
            <h4 className="serif" style=${{ fontSize: '21px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
              2. Thông tin gói & Đặt hàng
            </h4>
            <div className="field">
              <label>Chọn gói sản phẩm</label>
              <select className="select" value=${form.package_tier} onChange=${(e) => setForm({ ...form, package_tier: e.target.value })}>
                ${DESIGNER_PACKAGES.map((p) => html`<option key=${p.code} value=${p.code}>${p.label} — ${formatVND(p.price)}</option>`)}
              </select>
            </div>

            <div className="surface-card" style=${{ background: 'var(--cream)', padding: '14px', marginBottom: '14px' }}>
              <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>${selectedPkg.desc}</div>
              ${currentTemplate ? html`
                <div style=${{ fontSize: '12.5px', marginTop: '8px', color: 'var(--sage-deep)' }}>
                  <strong>Chất liệu mẫu:</strong> ${currentTemplate.paper_spec}
                </div>
              ` : null}
              <div style=${{ fontSize: '12.5px', marginTop: '6px' }}>
                <strong>Khách mời cá nhân hóa:</strong> ${guestList.length} khách
              </div>
              <div style=${{ borderTop: '1px solid var(--beige-border)', marginTop: '10px', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style=${{ fontWeight: 600 }}>Chi phí dự kiến:</span>
                <strong style=${{ fontSize: '20px', color: 'var(--sage-deep)' }}>${formatVND(selectedPkg.price)}</strong>
              </div>
            </div>

            <div style=${{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button className="btn btn-secondary" disabled=${saving} onClick=${() => handleSaveDesign(false)}>
                ${saving ? 'Đang lưu...' : 'Lưu thiết kế'}
              </button>
              ${user ? html`
                <button className="btn btn-pink" disabled=${saving} onClick=${() => handleSaveDesign(true)}>
                  Lưu & Tạo sự kiện quản lý RSVP
                </button>
              ` : null}
              <button className="btn btn-primary" onClick=${() => { setOrderSuccess(null); setOrderModal(true); }}>
                Gửi yêu cầu đặt hàng
              </button>
              <a className="btn btn-secondary btn-sm" href=${ZALO_URL} target="_blank" rel="noreferrer">
                Tư vấn trực tiếp Zalo ${PHONE_DISPLAY}
              </a>
            </div>

            ${savedDesign ? html`
              <div className="surface-card" style=${{ marginTop: '14px', padding: '12px', background: 'var(--sage-soft)', fontSize: '13px' }}>
                <strong>Đã lưu bản thiết kế #${savedDesign.design.id}</strong>
                ${savedDesign.event ? html`
                  <div style=${{ marginTop: '6px' }}>
                    Đã tạo sự kiện trong Hệ sinh thái!
                    <button className="btn btn-primary btn-sm" style=${{ marginTop: '6px', width: '100%' }} onClick=${() => navigate('ecosystem')}>
                      Quản lý khách mời & RSVP →
                    </button>
                  </div>
                ` : null}
              </div>
            ` : null}
          </div>
        </div>

        ${orderModal ? html`
          <div className="modal-backdrop" onClick=${() => setOrderModal(false)}>
            <div className="modal-card" onClick=${(e) => e.stopPropagation()}>
              <h3 className="serif" style=${{ fontSize: '26px', margin: '0 0 8px', color: 'var(--sage-deep)' }}>
                Gửi yêu cầu đặt thiệp YÊN
              </h3>
              ${orderSuccess ? html`
                <div className="surface-card" style=${{ background: 'var(--sage-soft)', marginBottom: '14px' }}>
                  <strong>Đặt hàng thành công!</strong>
                  <div style=${{ fontSize: '20px', fontWeight: 700, margin: '6px 0', color: 'var(--sage-deep)' }}>
                    Mã đơn: ${orderSuccess.order_code}
                  </div>
                  <div style=${{ fontSize: '13.5px' }}>
                    Gói đã chọn: <strong>${orderSuccess.package_name}</strong> — <strong>${formatVND(orderSuccess.total_price)}</strong>
                  </div>
                  <p style=${{ fontSize: '13px', marginBottom: 0 }}>
                    Đội ngũ YÊN sẽ liên hệ xác nhận và hỗ trợ gửi link RSVP qua Zalo ${PHONE_DISPLAY}.
                  </p>
                </div>
                <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <a className="zalo-pill" href=${ZALO_URL} target="_blank" rel="noreferrer">Xác nhận nhanh qua Zalo</a>
                  <button className="btn btn-primary" onClick=${() => setOrderModal(false)}>Hoàn tất</button>
                </div>
              ` : html`
                <form onSubmit=${handleOrderSubmit}>
                  <div className="field">
                    <label>Gói dịch vụ & Giá tiền</label>
                    <input className="input" disabled value=${`${selectedPkg.label} — ${formatVND(selectedPkg.price)}`} />
                  </div>
                  <div className="field">
                    <label>Họ tên khách hàng *</label>
                    <input className="input" required value=${orderForm.customer_name} onInput=${(e) => setOrderForm({ ...orderForm, customer_name: e.target.value })} placeholder="Nguyễn Văn A" />
                  </div>
                  <div className="field">
                    <label>Số điện thoại / Zalo *</label>
                    <input className="input" required value=${orderForm.customer_phone} onInput=${(e) => setOrderForm({ ...orderForm, customer_phone: e.target.value })} placeholder="09xxxxxxxx" />
                  </div>
                  <div className="field">
                    <label>Email (tuỳ chọn)</label>
                    <input type="email" className="input" value=${orderForm.customer_email} onInput=${(e) => setOrderForm({ ...orderForm, customer_email: e.target.value })} placeholder="email@example.com" />
                  </div>
                  <div className="field">
                    <label>Mã giới thiệu đối tác B2B (nếu có)</label>
                    <input className="input" value=${orderForm.referral_code} onInput=${(e) => setOrderForm({ ...orderForm, referral_code: e.target.value })} placeholder="VD: YEN-LAHOA" />
                  </div>
                  <div className="field">
                    <label>Ghi chú thêm cho thiết kế</label>
                    <textarea className="textarea" value=${orderForm.notes} onInput=${(e) => setOrderForm({ ...orderForm, notes: e.target.value })} placeholder="Yêu cầu chất liệu giấy, thời gian nhận thiệp..." />
                  </div>
                  <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary" onClick=${() => setOrderModal(false)}>Hủy</button>
                    <button type="submit" className="btn btn-primary">Xác nhận gửi đơn</button>
                  </div>
                </form>
              `}
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  /* =========================================================
     4. TRANG HƯỚNG DẪN
  ========================================================= */
  function GuidePage() {
    const [openFaq, setOpenFaq] = useState(0);

    const steps = [
      ['1. Chọn mẫu thiệp', 'Truy cập trang Mẫu thiệp, lọc theo dịp sự kiện (cưới, sinh nhật, kỷ niệm, khai trương, sự kiện) và phong cách yêu thích.'],
      ['2. Tự thiết kế hoặc yêu cầu thiết kế riêng', 'Chỉnh sửa trực tiếp tên, ngày giờ, địa điểm, ảnh cá nhân, màu sắc và font chữ hoặc liên hệ Zalo để đội ngũ YÊN thiết kế độc quyền.'],
      ['3. Nhập thông tin sự kiện', 'Cập nhật lịch trình đón khách, nghi thức, khai tiệc và gắn link Google Maps để khách dễ dàng tìm đường.'],
      ['4. Thêm danh sách khách mời', 'Nhập thủ công hoặc tải lên file Excel (.xlsx / .csv) để hệ thống tự động tạo đường link thiệp cá nhân hóa cho từng người.'],
      ['5. Gửi thiệp qua Zalo hoặc Messenger', 'Sao chép link riêng hoặc nhấn chia sẻ trực tiếp qua Zalo, Messenger. Mỗi tấm thiệp sẽ hiển thị trang trọng tên người nhận.'],
      ['6. Theo dõi xác nhận tham dự', 'Khách nhấn THAM DỰ hoặc KHÔNG THAM DỰ không cần đăng nhập; số liệu tự động cập nhật về bảng thống kê và biểu đồ của chủ tiệc.'],
      ['7. Quản lý sự kiện sát ngày tiệc', 'Soạn nội dung nhắc lịch trước 2 ngày / 1 ngày và theo dõi bảng tính số bàn dự kiến, bàn dự phòng để chốt chuẩn với nhà hàng.'],
      ['8. Sử dụng sổ tay tiền mừng và đáp lễ', 'Sau tiệc, chủ tiệc đăng nhập để ghi nhận tiền mừng, quà tặng riêng tư, xuất Excel lưu trữ và đặt lịch nhắc đáp lễ trong tương lai.']
    ];

    const faqs = [
      ['Có được chỉnh sửa thiệp không?', 'Có. Bạn có thể tự chỉnh sửa nội dung, hình ảnh, màu sắc, font chữ theo thời gian thực tại trang Tự thiết kế hoặc cập nhật lại thông tin sự kiện bất cứ lúc nào.'],
      ['Có thể cá nhân hóa từng khách mời không?', 'Có. Chỉ cần nhập danh sách khách mời bằng Excel hoặc thêm trực tiếp, YÊN sẽ tạo đường link riêng hiển thị “Trân trọng kính mời: [Tên khách]” trên từng tấm thiệp.'],
      ['Có cần tải ứng dụng không?', 'Không. Cả chủ tiệc và khách mời (kể cả người lớn tuổi) đều sử dụng trực tiếp trên trình duyệt điện thoại, Zalo Webview hoặc máy tính như một Web-app/PWA.'],
      ['Làm sao để khách xác nhận tham dự?', 'Ngay trên thiệp điện tử có giao diện RSVP tối giản với hai nút lớn “THAM DỰ” và “KHÔNG THAM DỰ”, kèm số người đi cùng và lời chúc. Khách có thể cập nhật lại lựa chọn mà không bị ghi trùng.'],
      ['Có thể xuất danh sách khách ra Excel không?', 'Có. Hệ thống hỗ trợ xuất cả danh sách khách mời (kèm trạng thái RSVP) và sổ tay tiền mừng, đáp lễ ra file Excel (.xlsx) chuẩn mở được trên Microsoft Excel và Numbers.'],
      ['Có thể đặt thiệp in không?', 'Có. YÊN cung cấp cả Thiệp in Cơ bản, Thiệp in Cao cấp trên giấy mỹ thuật (theo quy cách 100 thiệp) và các gói Combo kết hợp thiệp in + thiệp số All-in-One.']
    ];

    return html`
      <div className="container section-tight">
        <div className="section-heading">
          <span className="pill-badge">Hướng dẫn sử dụng YÊN Paper & Card</span>
          <h2>8 bước làm chủ sự kiện từ trước tiệc đến sau tiệc</h2>
          <p>Quy trình đơn giản, thân thiện cho cả cặp đôi trẻ và phụ huynh lớn tuổi.</p>
        </div>

        <div className="grid-2" style=${{ marginBottom: '48px' }}>
          ${steps.map(([title, desc], idx) => html`
            <div key=${idx} className="surface-card">
              <div style=${{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <span className="pill-badge gold">Bước ${idx + 1}</span>
                <h3 className="serif" style=${{ margin: 0, fontSize: '22px', color: 'var(--sage-deep)' }}>${title.replace(/^\d+\.\s*/, '')}</h3>
              </div>
              <p style=${{ margin: 0, color: 'var(--muted)', fontSize: '14px' }}>${desc}</p>
            </div>
          `)}
        </div>

        <div style=${{ maxWidth: '860px', margin: '0 auto 48px' }}>
          <div className="section-heading" style=${{ marginBottom: '26px' }}>
            <span className="pill-badge pink">Câu hỏi thường gặp (FAQ)</span>
            <h2>Giải đáp thắc mắc phổ biến</h2>
          </div>
          <div style=${{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            ${faqs.map(([q, a], idx) => html`
              <div key=${idx} className="surface-card" style=${{ padding: '18px 22px', cursor: 'pointer' }} onClick=${() => setOpenFaq(openFaq === idx ? -1 : idx)}>
                <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <strong style=${{ fontSize: '16px', color: 'var(--sage-deep)' }}>${q}</strong>
                  <span style=${{ fontSize: '18px', color: 'var(--sage)' }}>${openFaq === idx ? '−' : '+'}</span>
                </div>
                ${openFaq === idx ? html`
                  <p style=${{ margin: '10px 0 0', color: 'var(--muted)', fontSize: '14.5px' }}>${a}</p>
                ` : null}
              </div>
            `)}
          </div>
        </div>

        <div className="surface-card" style=${{ textAlign: 'center', maxWidth: '720px', margin: '0 auto', background: 'linear-gradient(135deg, #fffdf9, #efe8dc)' }}>
          <img
            src="./yen-logo.jpg"
            alt="YÊN Paper & Card Logo"
            style=${{ width: '104px', height: '104px', borderRadius: '50%', margin: '0 auto 14px', border: '2px solid var(--gold)', objectFit: 'cover' }}
          />
          <h3 className="serif" style=${{ fontSize: '28px', margin: '0 0 8px', color: 'var(--sage-deep)' }}>
            Cần tư vấn thiết kế riêng hoặc hỗ trợ triển khai sự kiện?
          </h3>
          <p style=${{ color: 'var(--muted)', marginBottom: '20px' }}>
            Đội ngũ YÊN Paper & Card sẵn sàng hỗ trợ trực tiếp qua Zalo và điện thoại.
          </p>
          <a className="zalo-pill" style=${{ padding: '12px 24px', fontSize: '15px' }} href=${ZALO_URL} target="_blank" rel="noreferrer">
            Liên hệ Zalo ${PHONE_DISPLAY}
          </a>
        </div>
      </div>
    `;
  }

  window.Yen.PublicPages = { HomePage, TemplatesPage, DesignerPage, GuidePage };
})();
