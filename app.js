(function () {
  const { useState, useEffect, useCallback } = React;
  const {
    html, AppContext, ZALO_URL, PHONE_DISPLAY, apiFetch, isStaticMode, getStaticDemoCode,
    PublicPages, InvitePage, EcosystemPage, AdminDashboardPage
  } = window.Yen;

  function parseRouteFromHash() {
    const raw = (window.location.hash || '#/home').replace(/^#\/?/, '');
    if (!raw || raw === 'home') return { page: 'home', param: '' };
    if (raw.startsWith('invite/')) return { page: 'invite', param: raw.slice('invite/'.length) };
    if (['templates', 'designer', 'guide', 'ecosystem', 'admin'].includes(raw)) {
      return { page: raw, param: '' };
    }
    return { page: 'home', param: '' };
  }

  function App() {
    const [route, setRoute] = useState(parseRouteFromHash);
    const [user, setUser] = useState(null);
    const [templates, setTemplates] = useState([]);
    const [activeTemplate, setActiveTemplate] = useState(null);
    const [toast, setToast] = useState(null);
    const [loginOpen, setLoginOpen] = useState(false);
    const [loginHint, setLoginHint] = useState('');
    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [loginErr, setLoginErr] = useState('');
    const [privacyOpen, setPrivacyOpen] = useState(false);
    const [mobileMenu, setMobileMenu] = useState(false);

    const showToast = useCallback((message, isError = false) => {
      setToast({ message, isError });
      setTimeout(() => setToast((curr) => (curr && curr.message === message ? null : curr)), 4000);
    }, []);

    const navigate = useCallback((target) => {
      window.location.hash = '#/' + target;
      setMobileMenu(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    useEffect(() => {
      const onHash = () => setRoute(parseRouteFromHash());
      window.addEventListener('hashchange', onHash);
      return () => window.removeEventListener('hashchange', onHash);
    }, []);

    useEffect(() => {
      apiFetch('/auth/me').then((res) => setUser(res.user)).catch(() => {});
      apiFetch('/templates').then((res) => setTemplates(res.templates || [])).catch(() => {});
      if (window.location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      }
    }, []);

    function selectTemplateForDesigner(tpl) {
      setActiveTemplate(tpl);
      navigate('designer');
    }

    function openLogin(hint = '') {
      setLoginHint(hint);
      setLoginErr('');
      setLoginOpen(true);
    }

    async function submitLogin(payload) {
      setLoginErr('');
      try {
        const res = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setUser(res.user);
        setLoginForm({ username: '', password: '' });
        setLoginOpen(false);
        showToast(`Xin chào ${res.user.full_name}!`);
        if (res.user.role === 'admin') {
          navigate('admin');
        } else {
          navigate('ecosystem');
        }
      } catch (err) {
        setLoginErr(err.message);
      }
    }

    function handleLogin(e) {
      e.preventDefault();
      submitLogin(loginForm);
    }

    async function handleLogout() {
      await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
      setUser(null);
      showToast('Đã đăng xuất an toàn.');
      if (route.page === 'admin' || route.page === 'ecosystem') {
        navigate('home');
      }
    }

    const ctxValue = {
      route, user, templates, activeTemplate, setActiveTemplate,
      navigate, selectTemplateForDesigner, openLogin, handleLogout, showToast
    };

    const { HomePage, TemplatesPage, DesignerPage, GuidePage } = PublicPages;
    const staticDemo = isStaticMode();
    const demoCode = staticDemo ? getStaticDemoCode() : '';

    return html`
      <${AppContext.Provider} value=${ctxValue}>
        <header className="site-header">
          <div className="container header-inner">
            <div className="brand-lockup" onClick=${() => navigate('home')}>
              <img className="brand-logo" src="./yen-logo.jpg" alt="YÊN Paper & Card Logo" />
              <div>
                <div className="brand-title">YÊN PAPER & CARD</div>
                <div className="brand-sub">All-in-One Event Ecosystem</div>
              </div>
            </div>

            <nav className=${'main-nav ' + (mobileMenu ? 'open' : '')}>
              <button className=${'nav-link ' + (route.page === 'home' ? 'active' : '')} onClick=${() => navigate('home')}>
                Trang chủ
              </button>
              <button className=${'nav-link ' + (route.page === 'templates' ? 'active' : '')} onClick=${() => navigate('templates')}>
                Mẫu thiệp
              </button>
              <button className=${'nav-link ' + (route.page === 'designer' ? 'active' : '')} onClick=${() => navigate('designer')}>
                Tự thiết kế
              </button>
              <button className=${'nav-link ' + (route.page === 'guide' ? 'active' : '')} onClick=${() => navigate('guide')}>
                Hướng dẫn
              </button>
            </nav>

            <div className="header-actions">
              <a className="phone-pill" href=${'tel:' + PHONE_DISPLAY}>
                ☎ ${PHONE_DISPLAY}
              </a>
              <a className="zalo-pill" href=${ZALO_URL} target="_blank" rel="noreferrer">
                Zalo
              </a>
              ${user ? html`
                <div style=${{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button className="btn btn-secondary btn-sm" onClick=${() => navigate('ecosystem')}>
                    Sự kiện
                  </button>
                  ${user.role === 'admin' ? html`
                    <button className="btn btn-primary btn-sm" onClick=${() => navigate('admin')}>
                      Tài chính
                    </button>
                  ` : null}
                  <button className="btn btn-danger btn-sm" onClick=${handleLogout}>Thoát</button>
                </div>
              ` : html`
                <button className="btn btn-secondary btn-sm" onClick=${() => openLogin()}>
                  Đăng nhập quản trị
                </button>
              `}
              <button className="mobile-menu-btn" onClick=${() => setMobileMenu(!mobileMenu)}>
                ${mobileMenu ? '✕' : '☰'}
              </button>
            </div>
          </div>
        </header>

        <main style=${{ minHeight: '72vh' }}>
          ${route.page === 'home' ? html`<${HomePage} />` : null}
          ${route.page === 'templates' ? html`<${TemplatesPage} />` : null}
          ${route.page === 'designer' ? html`<${DesignerPage} />` : null}
          ${route.page === 'guide' ? html`<${GuidePage} />` : null}
          ${route.page === 'invite' ? html`<${InvitePage} token=${route.param} />` : null}
          ${route.page === 'ecosystem' ? html`<${EcosystemPage} />` : null}
          ${route.page === 'admin' ? html`<${AdminDashboardPage} />` : null}
        </main>

        <footer className="site-footer">
          <div className="container">
            <div className="footer-grid">
              <div>
                <div style=${{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <img src="./yen-logo.jpg" alt="YÊN Logo" style=${{ width: '54px', height: '54px', borderRadius: '50%', border: '1.5px solid var(--gold)', objectFit: 'cover' }} />
                  <div>
                    <div className="serif" style=${{ fontSize: '22px', fontWeight: 700, color: 'var(--sage-deep)' }}>YÊN Paper & Card</div>
                    <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>Lưu giữ khoảnh khắc, gửi trao lời yêu thương</div>
                  </div>
                </div>
                <p style=${{ fontSize: '13.5px', color: 'var(--muted)', maxWidth: '380px', margin: 0 }}>
                  Nền tảng thiệp mời điện tử, thiệp giấy mỹ thuật và quản lý sự kiện All-in-One – Dự án khởi nghiệp của sinh viên Đại học Văn Lang.
                </p>
              </div>

              <div>
                <h4 className="serif" style=${{ fontSize: '20px', margin: '0 0 10px', color: 'var(--sage-deep)' }}>Điều hướng</h4>
                <div style=${{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px' }}>
                  <a href="#/home" onClick=${(e) => { e.preventDefault(); navigate('home'); }}>Trang chủ</a>
                  <a href="#/templates" onClick=${(e) => { e.preventDefault(); navigate('templates'); }}>Mẫu thiệp</a>
                  <a href="#/designer" onClick=${(e) => { e.preventDefault(); navigate('designer'); }}>Tự thiết kế</a>
                  <a href="#/guide" onClick=${(e) => { e.preventDefault(); navigate('guide'); }}>Hướng dẫn & FAQ</a>
                  <button
                    style=${{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'var(--sage)', fontWeight: 600, cursor: 'pointer' }}
                    onClick=${() => setPrivacyOpen(true)}
                  >
                    Chính sách quyền riêng tư & Bảo mật
                  </button>
                </div>
              </div>

              <div>
                <h4 className="serif" style=${{ fontSize: '20px', margin: '0 0 10px', color: 'var(--sage-deep)' }}>Liên hệ chính thức</h4>
                <div style=${{ fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>Điện thoại / Zalo: <strong>${PHONE_DISPLAY}</strong></div>
                  <div>
                    <a className="zalo-pill" href=${ZALO_URL} target="_blank" rel="noreferrer">
                      Nhắn Zalo ${PHONE_DISPLAY}
                    </a>
                  </div>
                  <div style=${{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
                    Kênh liên hệ duy nhất của YÊN qua Zalo & Hotline ${PHONE_DISPLAY}.
                  </div>
                </div>
              </div>
            </div>

            <div style=${{ borderTop: '1px solid var(--beige-border)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', fontSize: '12.5px', color: 'var(--muted)' }}>
              <span>© 2026 YÊN Paper & Card • Dự án khởi nghiệp SV ĐH Văn Lang</span>
              <span>Phân tách rõ Dữ liệu mẫu thuyết trình & Dữ liệu sự kiện thực tế</span>
            </div>
          </div>
        </footer>

        ${loginOpen ? html`
          <div className="modal-backdrop" onClick=${() => setLoginOpen(false)}>
            <div className="modal-card" style=${{ maxWidth: '480px' }} onClick=${(e) => e.stopPropagation()}>
              <div style=${{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <img src="./yen-logo.jpg" alt="YÊN" style=${{ width: '44px', height: '44px', borderRadius: '50%', border: '1px solid var(--gold)' }} />
                <div>
                  <h3 className="serif" style=${{ fontSize: '25px', margin: 0, color: 'var(--sage-deep)' }}>Đăng nhập Quản trị & Chủ tiệc</h3>
                  <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>
                    ${staticDemo ? 'Chế độ Demo Tĩnh (lưu dữ liệu mẫu trên trình duyệt)' : 'Xác thực phiên làm việc bảo mật phía máy chủ'}
                  </div>
                </div>
              </div>

              ${staticDemo ? html`
                <div style=${{ padding: '12px 14px', borderRadius: '12px', background: 'var(--gold-soft)', border: '1px solid var(--gold)', fontSize: '13px', marginBottom: '14px' }}>
                  <div style=${{ fontWeight: 700, color: 'var(--sage-deep)', marginBottom: '4px' }}>
                    Truy cập Demo trên bản tĩnh (Vercel / GitHub Pages):
                  </div>
                  <div>• Email Admin: <code>admin@yenpaper.vn</code></div>
                  <div>• Email Chủ tiệc mẫu: <code>host@yenpaper.vn</code></div>
                  <div>• Mã truy cập trình duyệt này: <strong><code>${demoCode}</code></strong></div>
                  <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick=${() => submitLogin({ username: 'admin@yenpaper.vn', password: demoCode, demo_quick: true })}
                    >
                      Vào nhanh Demo Quản trị
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick=${() => submitLogin({ username: 'host@yenpaper.vn', password: demoCode, demo_quick: true })}
                    >
                      Vào nhanh Demo Chủ tiệc
                    </button>
                  </div>
                </div>
              ` : null}

              ${loginHint ? html`
                <div style=${{ padding: '10px 12px', borderRadius: '10px', background: 'var(--sage-soft)', fontSize: '13px', marginBottom: '12px' }}>
                  ${loginHint}
                </div>
              ` : null}

              ${loginErr ? html`
                <div style=${{ padding: '10px 12px', borderRadius: '10px', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: '13px', marginBottom: '12px' }}>
                  ${loginErr}
                </div>
              ` : null}

              <form onSubmit=${handleLogin}>
                <div className="field">
                  <label>Email / Tên đăng nhập</label>
                  <input
                    className="input"
                    required
                    value=${loginForm.username}
                    onInput=${(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                    placeholder="admin@yenpaper.vn hoặc host@yenpaper.vn"
                  />
                </div>
                <div className="field">
                  <label>${staticDemo ? 'Mã truy cập bản tĩnh' : 'Mật khẩu'}</label>
                  <input
                    type="password"
                    className="input"
                    required
                    value=${loginForm.password}
                    onInput=${(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder=${staticDemo ? `Nhập mã ${demoCode}` : 'Nhập mật khẩu trong .env.local'}
                  />
                </div>
                ${!staticDemo ? html`
                  <div style=${{ fontSize: '12px', color: 'var(--muted)', marginBottom: '14px' }}>
                    Bảo mật: Mật khẩu khởi tạo cục bộ được lưu riêng trong tệp <code>.env.local</code> trên máy chủ (không nhúng trong mã nguồn công khai).
                  </div>
                ` : null}
                <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick=${() => setLoginOpen(false)}>Đóng</button>
                  <button type="submit" className="btn btn-primary">Đăng nhập</button>
                </div>
              </form>
            </div>
          </div>
        ` : null}

        ${privacyOpen ? html`
          <div className="modal-backdrop" onClick=${() => setPrivacyOpen(false)}>
            <div className="modal-card" onClick=${(e) => e.stopPropagation()}>
              <h3 className="serif" style=${{ fontSize: '26px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                Chính sách Quyền riêng tư & Bảo mật YÊN Paper & Card
              </h3>
              <ul style=${{ paddingLeft: '18px', fontSize: '14px', color: 'var(--ink)' }}>
                <li><strong>Không công khai dữ liệu riêng tư:</strong> Danh sách khách mời, số điện thoại, số tiền mừng và quà tặng chỉ hiển thị cho chủ sự kiện đã đăng nhập và được xác thực quyền phía máy chủ.</li>
                <li><strong>Link thiệp cá nhân hóa:</strong> Mỗi khách mời chỉ xem được lời mời dành riêng cho mình và cập nhật trạng thái RSVP của chính mình, không truy cập được thông tin khách khác.</li>
                <li><strong>Kiểm soát toàn quyền dữ liệu:</strong> Chủ sự kiện có quyền xuất toàn bộ dữ liệu ra file Excel (.xlsx/.csv) hoặc xóa vĩnh viễn dữ liệu sự kiện bất cứ lúc nào.</li>
                <li><strong>Bảo mật xác thực:</strong> Khi chạy máy chủ cục bộ, mật khẩu được băm PBKDF2-SHA256 kèm salt ngẫu nhiên và cookie HttpOnly ký HMAC-SHA256; không đưa mật khẩu hay API key vào mã nguồn công khai.</li>
              </ul>
              <div style=${{ textAlign: 'right', marginTop: '14px' }}>
                <button className="btn btn-primary" onClick=${() => setPrivacyOpen(false)}>Đã hiểu</button>
              </div>
            </div>
          </div>
        ` : null}

        ${toast ? html`
          <div className=${'toast ' + (toast.isError ? 'error' : '')}>
            ${toast.message}
          </div>
        ` : null}
      </${AppContext.Provider}>
    `;
  }

  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(html`<${App} />`);
})();
