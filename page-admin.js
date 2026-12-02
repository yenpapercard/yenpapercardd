(function () {
  const { useState, useEffect, useContext, useMemo } = React;
  const {
    html, AppContext, apiFetch, formatVND,
    DoughnutChart, BarComparisonChart, HorizontalBarChart, BreakEvenChart
  } = window.Yen;

  function AdminDashboardPage() {
    const { user, openLogin, showToast, navigate } = useContext(AppContext);
    const [data, setData] = useState(null);
    const [tab, setTab] = useState('finance');
    const [loading, setLoading] = useState(false);
    const [newPartner, setNewPartner] = useState({ name: '', partner_type: 'Wedding Planner', referral_code: '', contact_phone: '' });

    async function loadBusiness() {
      setLoading(true);
      try {
        const res = await apiFetch('/admin/business');
        setData(res);
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setLoading(false);
      }
    }

    useEffect(() => {
      if (user && user.role === 'admin') {
        loadBusiness();
      }
    }, [user]);

    if (!user) {
      return html`
        <div className="container section">
          <div className="surface-card" style=${{ maxWidth: '560px', margin: '0 auto', textAlign: 'center', padding: '40px 28px' }}>
            <span className="pill-badge danger">Trang dữ liệu kinh doanh riêng tư</span>
            <h2 className="serif" style=${{ fontSize: '30px', color: 'var(--sage-deep)', margin: '12px 0' }}>
              Yêu cầu xác thực Quản trị viên
            </h2>
            <p style=${{ color: 'var(--muted)', marginBottom: '20px' }}>
              Số liệu tài chính, giá vốn, lãi gộp và danh sách đơn hàng thuộc khu vực bảo mật nội bộ của YÊN Paper & Card.
            </p>
            <button className="btn btn-primary" onClick=${() => openLogin()}>Đăng nhập quản trị</button>
          </div>
        </div>
      `;
    }

    if (user.role !== 'admin') {
      return html`
        <div className="container section">
          <div className="surface-card" style=${{ maxWidth: '560px', margin: '0 auto', textAlign: 'center', padding: '40px 28px' }}>
            <span className="pill-badge danger">403 • Không đủ quyền truy cập</span>
            <h2 className="serif" style=${{ fontSize: '28px', color: 'var(--sage-deep)', margin: '12px 0' }}>
              Chỉ tài khoản Quản trị viên (Admin) mới được xem dữ liệu kinh doanh
            </h2>
            <p style=${{ color: 'var(--muted)', marginBottom: '20px' }}>
              Tài khoản của bạn hiện có quyền <strong>${user.role}</strong>. Bạn có thể quản lý sự kiện của mình tại Hệ sinh thái sự kiện.
            </p>
            <button className="btn btn-primary" onClick=${() => navigate('ecosystem')}>Về Hệ sinh thái sự kiện</button>
          </div>
        </div>
      `;
    }

    if (loading && !data) {
      return html`<div className="container section"><div className="surface-card">Đang tải Dashboard tài chính...</div></div>`;
    }

    if (!data) return null;

    const { settings, monthly_fixed_total, annual_fixed_total, products, fixed_costs, capital_allocation, partners, orders } = data;

    const avgGrossProfit = products.length > 0
      ? Math.round(products.reduce((s, p) => s + Number(p.gross_profit || 0), 0) / products.length)
      : 190000;

    const capitalColors = ['#4A6355', '#BFA16A', '#D7989A', '#7E9888'];
    const capitalChartData = capital_allocation.map((a, idx) => ({
      label: `${a.category} (${a.percentage}%)`,
      value: Number(a.amount),
      displayValue: formatVND(a.amount),
      color: capitalColors[idx % capitalColors.length]
    }));

    const costColors = ['#243B2F', '#4A6355', '#6D8777', '#BFA16A', '#D7989A', '#8B6D4B', '#A3B5AA'];
    const fixedCostChartItems = fixed_costs.map((c, idx) => ({
      label: c.category,
      value: Number(c.monthly_amount),
      displayValue: formatVND(c.monthly_amount),
      color: costColors[idx % costColors.length]
    }));

    const priceVsCostItems = products.map((p) => ({
      label: p.name,
      primary: Number(p.sell_price),
      secondary: Number(p.cost_price)
    }));

    const grossProfitItems = products.map((p) => ({
      label: p.name,
      value: Number(p.gross_profit),
      displayValue: formatVND(p.gross_profit),
      color: '#4A6355'
    }));

    async function saveProduct(prod) {
      try {
        await apiFetch('/admin/business/product/' + prod.id, {
          method: 'PUT',
          body: JSON.stringify({ sell_price: Number(prod.sell_price), cost_price: Number(prod.cost_price) })
        });
        showToast(`Đã cập nhật giá & lãi gộp cho "${prod.name}".`);
        loadBusiness();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function saveFixedCost(cost) {
      try {
        await apiFetch('/admin/business/fixed-cost/' + cost.id, {
          method: 'PUT',
          body: JSON.stringify({ monthly_amount: Number(cost.monthly_amount) })
        });
        showToast(`Đã cập nhật chi phí "${cost.category}".`);
        loadBusiness();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function saveCapital(alloc) {
      try {
        await apiFetch('/admin/business/capital/' + alloc.id, {
          method: 'PUT',
          body: JSON.stringify({ percentage: Number(alloc.percentage), amount: Number(alloc.amount) })
        });
        showToast(`Đã cập nhật phân bổ vốn "${alloc.category}".`);
        loadBusiness();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function saveSettings() {
      try {
        await apiFetch('/admin/business/settings', {
          method: 'PUT',
          body: JSON.stringify({ initial_capital: Number(settings.initial_capital), break_even_note: settings.break_even_note })
        });
        showToast('Đã lưu thông số tổng quan.');
        loadBusiness();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function updateOrderStatus(orderId, status) {
      try {
        await apiFetch('/admin/orders/' + orderId, {
          method: 'PUT',
          body: JSON.stringify({ status })
        });
        showToast('Đã cập nhật trạng thái đơn hàng.');
        loadBusiness();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function addPartner(e) {
      e.preventDefault();
      try {
        await apiFetch('/admin/partners', {
          method: 'POST',
          body: JSON.stringify(newPartner)
        });
        setNewPartner({ name: '', partner_type: 'Wedding Planner', referral_code: '', contact_phone: '' });
        showToast('Đã thêm đối tác B2B!');
        loadBusiness();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    return html`
      <div className="container section-tight">
        <div className="surface-card" style=${{ marginBottom: '22px' }}>
          <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <span className="pill-badge gold">Trang Quản trị Riêng tư • Không hiển thị trên menu công khai</span>
              <h2 className="serif" style=${{ fontSize: '32px', margin: '6px 0 4px', color: 'var(--sage-deep)' }}>
                Dashboard Dữ liệu Kinh doanh & Tài chính YÊN
              </h2>
              <p style=${{ margin: 0, color: 'var(--muted)', fontSize: '13.5px' }}>
                Số liệu tài chính dự án khởi nghiệp ĐH Văn Lang, quản lý đơn hàng và đối tác B2B.
              </p>
            </div>
            <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button className="btn btn-secondary btn-sm" onClick=${() => navigate('ecosystem')}>Mở Hệ sinh thái sự kiện</button>
              <a className="btn btn-primary btn-sm" href="/api/admin/excel/export-business">Xuất báo cáo tài chính (.xlsx)</a>
            </div>
          </div>
        </div>

        <div className="tab-bar">
          <button className=${'tab-btn ' + (tab === 'finance' ? 'active' : '')} onClick=${() => setTab('finance')}>
            1. Tổng quan Tài chính & 5 Biểu đồ
          </button>
          <button className=${'tab-btn ' + (tab === 'edit' ? 'active' : '')} onClick=${() => setTab('edit')}>
            2. Cập nhật Bảng giá, Chi phí & Vốn
          </button>
          <button className=${'tab-btn ' + (tab === 'orders_b2b' ? 'active' : '')} onClick=${() => setTab('orders_b2b')}>
            3. Đơn hàng & Đối tác B2B (${orders.length})
          </button>
        </div>

        ${tab === 'finance' ? html`
          <div>
            <!-- 1. TỔNG QUAN -->
            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">Vốn đầu tư đề xuất</div>
                <div className="kpi-value">${formatVND(settings.initial_capital)}</div>
                <div className="kpi-sub">Phân bổ 4 hạng mục chiến lược</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Chi phí cố định / tháng</div>
                <div className="kpi-value">${formatVND(monthly_fixed_total)}</div>
                <div className="kpi-sub">7 hạng mục vận hành</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Chi phí cố định / năm</div>
                <div className="kpi-value">${formatVND(annual_fixed_total)}</div>
                <div className="kpi-sub">Tính theo 12 tháng</div>
              </div>
              <div className="kpi-card" style=${{ background: 'var(--gold-soft)', borderColor: 'var(--gold)' }}>
                <div className="kpi-label">Điểm hòa vốn</div>
                <div className="kpi-value" style=${{ fontSize: '23px' }}>${settings.break_even_note}</div>
                <div className="kpi-sub">Lãi gộp TB ~${formatVND(avgGrossProfit)}/đơn</div>
              </div>
            </div>

            <!-- 5 CHARTS -->
            <div className="grid-2" style=${{ marginBottom: '22px' }}>
              <${DoughnutChart}
                title="1. Phân bổ vốn đầu tư (50.000.000 VNĐ)"
                data=${capitalChartData}
                centerLabel="Tổng vốn"
                centerValue=${formatVND(settings.initial_capital)}
              />
              <${HorizontalBarChart}
                title="2. Cơ cấu chi phí cố định / tháng"
                items=${fixedCostChartItems}
                barColor="#B5777A"
              />
            </div>

            <div className="grid-2" style=${{ marginBottom: '22px' }}>
              <${BarComparisonChart}
                title="3. So sánh Giá bán và Giá vốn"
                items=${priceVsCostItems}
                primaryLabel="Giá bán"
                secondaryLabel="Giá vốn"
              />
              <${HorizontalBarChart}
                title="4. Lãi gộp từng sản phẩm"
                items=${grossProfitItems}
                barColor="#4A6355"
              />
            </div>

            <div style=${{ marginBottom: '22px' }}>
              <${BreakEvenChart}
                monthlyFixed=${monthly_fixed_total}
                avgGrossProfit=${avgGrossProfit}
                breakEvenNote=${settings.break_even_note}
              />
            </div>

            <!-- 2. BẢNG GIÁ SẢN PHẨM -->
            <div className="surface-card">
              <h4 className="serif" style=${{ fontSize: '23px', margin: '0 0 14px', color: 'var(--sage-deep)' }}>
                Bảng giá sản phẩm, Giá vốn & Lãi gộp (VNĐ)
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>Giá bán</th>
                      <th>Giá vốn</th>
                      <th>Lãi gộp</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${products.map((p) => html`
                      <tr key=${p.id}>
                        <td><strong>${p.name}</strong></td>
                        <td>${formatVND(p.sell_price)}</td>
                        <td>${formatVND(p.cost_price)}</td>
                        <td><strong style=${{ color: '#2F6F4E' }}>${formatVND(p.gross_profit)}</strong></td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : null}

        ${tab === 'edit' ? html`
          <div style=${{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div className="surface-card">
              <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                Thông số Tổng quan
              </h4>
              <div className="grid-3" style=${{ alignItems: 'end' }}>
                <div className="field" style=${{ marginBottom: 0 }}>
                  <label>Vốn đầu tư đề xuất (VNĐ)</label>
                  <input
                    type="number"
                    className="input"
                    value=${settings.initial_capital}
                    onInput=${(e) => setData({ ...data, settings: { ...settings, initial_capital: e.target.value } })}
                  />
                </div>
                <div className="field" style=${{ marginBottom: 0 }}>
                  <label>Điểm hòa vốn (Mô tả)</label>
                  <input
                    className="input"
                    value=${settings.break_even_note}
                    onInput=${(e) => setData({ ...data, settings: { ...settings, break_even_note: e.target.value } })}
                  />
                </div>
                <button className="btn btn-primary" onClick=${saveSettings}>Lưu tổng quan</button>
              </div>
            </div>

            <div className="surface-card">
              <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                Cập nhật Bảng giá Sản phẩm (Lãi gộp tự tính = Giá bán − Giá vốn)
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>Giá bán (VNĐ)</th>
                      <th>Giá vốn (VNĐ)</th>
                      <th>Lãi gộp</th>
                      <th>Lưu</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${products.map((p, idx) => html`
                      <tr key=${p.id}>
                        <td><strong>${p.name}</strong></td>
                        <td>
                          <input
                            type="number"
                            className="input"
                            style=${{ width: '140px' }}
                            value=${p.sell_price}
                            onInput=${(e) => {
                              const next = products.map((item, i) => i === idx ? { ...item, sell_price: e.target.value, gross_profit: Number(e.target.value) - Number(item.cost_price) } : item);
                              setData({ ...data, products: next });
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="input"
                            style=${{ width: '140px' }}
                            value=${p.cost_price}
                            onInput=${(e) => {
                              const next = products.map((item, i) => i === idx ? { ...item, cost_price: e.target.value, gross_profit: Number(item.sell_price) - Number(e.target.value) } : item);
                              setData({ ...data, products: next });
                            }}
                          />
                        </td>
                        <td><strong>${formatVND(p.gross_profit)}</strong></td>
                        <td><button className="btn btn-primary btn-sm" onClick=${() => saveProduct(p)}>Lưu</button></td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid-2">
              <div className="surface-card">
                <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                  Chi phí cố định / tháng (Tổng: ${formatVND(monthly_fixed_total)})
                </h4>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Hạng mục</th><th>Số tiền / tháng</th><th>Lưu</th></tr></thead>
                    <tbody>
                      ${fixed_costs.map((c, idx) => html`
                        <tr key=${c.id}>
                          <td><strong>${c.category}</strong></td>
                          <td>
                            <input
                              type="number"
                              className="input"
                              style=${{ width: '140px' }}
                              value=${c.monthly_amount}
                              onInput=${(e) => {
                                const next = fixed_costs.map((item, i) => i === idx ? { ...item, monthly_amount: e.target.value } : item);
                                setData({ ...data, fixed_costs: next });
                              }}
                            />
                          </td>
                          <td><button className="btn btn-primary btn-sm" onClick=${() => saveFixedCost(c)}>Lưu</button></td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="surface-card">
                <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                  Phân bổ vốn đầu tư
                </h4>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Hạng mục</th><th>Tỷ lệ (%)</th><th>Số tiền</th><th>Lưu</th></tr></thead>
                    <tbody>
                      ${capital_allocation.map((a, idx) => html`
                        <tr key=${a.id}>
                          <td><strong>${a.category}</strong></td>
                          <td>
                            <input
                              type="number"
                              className="input"
                              style=${{ width: '74px' }}
                              value=${a.percentage}
                              onInput=${(e) => {
                                const next = capital_allocation.map((item, i) => i === idx ? { ...item, percentage: e.target.value } : item);
                                setData({ ...data, capital_allocation: next });
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              className="input"
                              style=${{ width: '140px' }}
                              value=${a.amount}
                              onInput=${(e) => {
                                const next = capital_allocation.map((item, i) => i === idx ? { ...item, amount: e.target.value } : item);
                                setData({ ...data, capital_allocation: next });
                              }}
                            />
                          </td>
                          <td><button className="btn btn-primary btn-sm" onClick=${() => saveCapital(a)}>Lưu</button></td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ` : null}

        ${tab === 'orders_b2b' ? html`
          <div style=${{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div className="surface-card">
              <h4 className="serif" style=${{ fontSize: '23px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                Danh sách Đơn hàng đặt thiệp (Phân biệt Dữ liệu mẫu & Đơn thật)
              </h4>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Mã đơn</th>
                      <th>Phân loại</th>
                      <th>Khách hàng</th>
                      <th>Gói sản phẩm</th>
                      <th>Tổng tiền</th>
                      <th>Mã giới thiệu B2B</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${orders.map((o) => html`
                      <tr key=${o.id}>
                        <td><strong>${o.order_code}</strong></td>
                        <td>
                          <span className=${'pill-badge ' + (Number(o.is_demo) === 1 ? 'gold' : '')}>
                            ${Number(o.is_demo) === 1 ? 'Dữ liệu mẫu' : 'Đơn thật'}
                          </span>
                        </td>
                        <td>
                          <div><strong>${o.customer_name}</strong></div>
                          <div style=${{ fontSize: '12px', color: 'var(--muted)' }}>${o.customer_phone}</div>
                        </td>
                        <td>${o.package_name}</td>
                        <td><strong>${formatVND(o.total_price)}</strong></td>
                        <td>${o.referral_code || '—'}</td>
                        <td>
                          <select className="select" style=${{ width: '170px', padding: '6px 10px' }} value=${o.status} onChange=${(e) => updateOrderStatus(o.id, e.target.value)}>
                            <option value="Mới tiếp nhận">Mới tiếp nhận</option>
                            <option value="Đã xác nhận">Đã xác nhận</option>
                            <option value="Đang thiết kế">Đang thiết kế</option>
                            <option value="Hoàn tất">Hoàn tất</option>
                            <option value="Đã xác nhận (Mẫu)">Đã xác nhận (Mẫu)</option>
                            <option value="Đang thiết kế (Mẫu)">Đang thiết kế (Mẫu)</option>
                            <option value="Hoàn tất (Mẫu)">Hoàn tất (Mẫu)</option>
                          </select>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid-2" style=${{ alignItems: 'start' }}>
              <div className="surface-card">
                <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                  Thống kê Đối tác B2B & Mã giới thiệu
                </h4>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Đối tác</th>
                        <th>Mã giới thiệu</th>
                        <th>Đơn hàng</th>
                        <th>Doanh thu</th>
                        <th>Hoa hồng</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${partners.map((pt) => html`
                        <tr key=${pt.id}>
                          <td>
                            <strong>${pt.name}</strong>
                            <div style=${{ fontSize: '12px', color: 'var(--muted)' }}>${pt.partner_type} ${Number(pt.is_demo) === 1 ? '(Mẫu)' : ''}</div>
                          </td>
                          <td><span className="pill-badge gold">${pt.referral_code}</span></td>
                          <td><strong>${pt.orders_count}</strong></td>
                          <td>${formatVND(pt.total_revenue)}</td>
                          <td>${pt.commission_terms}</td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="surface-card">
                <h4 className="serif" style=${{ fontSize: '22px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                  Thêm đối tác B2B mới
                </h4>
                <form onSubmit=${addPartner}>
                  <div className="field">
                    <label>Tên đối tác *</label>
                    <input className="input" required value=${newPartner.name} onInput=${(e) => setNewPartner({ ...newPartner, name: e.target.value })} />
                  </div>
                  <div className="grid-2" style=${{ gap: '10px' }}>
                    <div className="field">
                      <label>Loại hình</label>
                      <select className="select" value=${newPartner.partner_type} onChange=${(e) => setNewPartner({ ...newPartner, partner_type: e.target.value })}>
                        <option value="Wedding Planner">Wedding Planner</option>
                        <option value="Studio chụp ảnh cưới">Studio chụp ảnh cưới</option>
                        <option value="Nhà hàng tiệc cưới">Nhà hàng tiệc cưới</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Số điện thoại</label>
                      <input className="input" value=${newPartner.contact_phone} onInput=${(e) => setNewPartner({ ...newPartner, contact_phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Mã giới thiệu (để trống để tự tạo)</label>
                    <input className="input" value=${newPartner.referral_code} onInput=${(e) => setNewPartner({ ...newPartner, referral_code: e.target.value })} placeholder="VD: YEN-PARTNER01" />
                  </div>
                  <button type="submit" className="btn btn-primary">Lưu đối tác (Hoa hồng: Theo thỏa thuận)</button>
                </form>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  window.Yen.AdminDashboardPage = AdminDashboardPage;
})();
