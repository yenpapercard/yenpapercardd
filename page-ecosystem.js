(function () {
  const { useState, useEffect, useContext, useMemo } = React;
  const {
    html, AppContext, apiFetch, formatVND, DoughnutChart
  } = window.Yen;

  function EcosystemPage() {
    const { user, openLogin, showToast, navigate } = useContext(AppContext);
    const [events, setEvents] = useState([]);
    const [activeEventId, setActiveEventId] = useState(null);
    const [overview, setOverview] = useState(null);
    const [stageTab, setStageTab] = useState('pre_event');
    const [loading, setLoading] = useState(false);

    // Modals & filters
    const [guestSearch, setGuestSearch] = useState('');
    const [guestGroupFilter, setGuestGroupFilter] = useState('Tất cả');
    const [guestModal, setGuestModal] = useState(null); // null or { mode: 'add'|'edit', data }
    const [giftSearch, setGiftSearch] = useState('');
    const [giftGroupFilter, setGiftGroupFilter] = useState('Tất cả');
    const [giftModal, setGiftModal] = useState(null);
    const [newEventModal, setNewEventModal] = useState(false);
    const [newEventForm, setNewEventForm] = useState({
      title: '', event_type: 'Thiệp cưới', bride_name: '', groom_name: '',
      event_date: '2026-12-28', event_time: '18:00', venue: '', invitation_text: 'Trân trọng kính mời Quý vị đến chung vui.'
    });
    const [extraWalkin, setExtraWalkin] = useState(4);
    const [tableMax, setTableMax] = useState(10);
    const [tableReserve, setTableReserve] = useState(2);

    async function loadEvents() {
      if (!user) return;
      try {
        const res = await apiFetch('/events');
        setEvents(res.events || []);
        if (res.events?.length > 0 && !activeEventId) {
          setActiveEventId(res.events[0].id);
        }
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function loadOverview(evId) {
      if (!evId || !user) return;
      setLoading(true);
      try {
        const res = await apiFetch('/events/' + evId + '/overview');
        setOverview(res);
        setTableMax(Number(res.event.max_per_table || 10));
        setTableReserve(Number(res.event.reserve_tables || 2));
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setLoading(false);
      }
    }

    useEffect(() => {
      if (user) loadEvents();
    }, [user]);

    useEffect(() => {
      if (activeEventId && user) loadOverview(activeEventId);
    }, [activeEventId, user]);

    if (!user) {
      return html`
        <div className="container section">
          <div className="surface-card" style=${{ maxWidth: '580px', margin: '0 auto', textAlign: 'center', padding: '40px 28px' }}>
            <span className="pill-badge">Khu vực bảo mật chủ sự kiện</span>
            <h2 className="serif" style=${{ fontSize: '32px', color: 'var(--sage-deep)', margin: '12px 0' }}>
              Đăng nhập để quản lý Hệ sinh thái Sự kiện
            </h2>
            <p style=${{ color: 'var(--muted)', marginBottom: '22px' }}>
              Để bảo vệ quyền riêng tư theo quy định của YÊN, danh sách khách mời, số điện thoại và sổ tay tiền mừng không hiển thị công khai. Chỉ chủ tiệc hoặc quản trị viên được cấp quyền mới có thể truy cập.
            </p>
            <button className="btn btn-primary btn-lg" onClick=${() => openLogin()}>
              Đăng nhập tài khoản Chủ tiệc / Quản trị
            </button>
          </div>
        </div>
      `;
    }

    const ev = overview?.event;
    const guests = overview?.guests || [];
    const reminders = overview?.reminders || [];
    const gifts = overview?.gifts || [];
    const stats = overview?.stats || {};

    const guestGroups = useMemo(() => ['Tất cả', ...Array.from(new Set(guests.map((g) => g.guest_group)))], [guests]);
    const filteredGuests = useMemo(() => {
      const q = guestSearch.trim().toLowerCase();
      return guests.filter((g) => {
        const okGroup = guestGroupFilter === 'Tất cả' || g.guest_group === guestGroupFilter;
        const okQ = !q || g.name.toLowerCase().includes(q) || g.phone.toLowerCase().includes(q);
        return okGroup && okQ;
      });
    }, [guests, guestSearch, guestGroupFilter]);

    const giftGroups = useMemo(() => ['Tất cả', ...Array.from(new Set(gifts.map((g) => g.relationship)))], [gifts]);
    const filteredGifts = useMemo(() => {
      const q = giftSearch.trim().toLowerCase();
      return gifts.filter((gf) => {
        const okGroup = giftGroupFilter === 'Tất cả' || gf.relationship === giftGroupFilter;
        const okQ = !q || gf.guest_name.toLowerCase().includes(q) || gf.gift_item.toLowerCase().includes(q);
        return okGroup && okQ;
      });
    }, [gifts, giftSearch, giftGroupFilter]);

    const rsvpChartData = [
      { label: 'Đã xác nhận tham dự', value: stats.attending_guests || 0, displayValue: `${stats.attending_guests || 0} khách`, color: '#4A6355' },
      { label: 'Chưa phản hồi', value: stats.pending_guests || 0, displayValue: `${stats.pending_guests || 0} khách`, color: '#BFA16A' },
      { label: 'Không tham dự', value: stats.declined_guests || 0, displayValue: `${stats.declined_guests || 0} khách`, color: '#D7989A' }
    ];

    // Live table calculation
    const confirmedWithWalkin = Number(stats.expected_attendees || 0) + Number(extraWalkin || 0);
    const calcExpectedTables = Math.ceil(Number(stats.expected_attendees || 0) / Math.max(1, tableMax));
    const calcSuggestedWithWalkin = Math.ceil(confirmedWithWalkin / Math.max(1, tableMax)) + Number(tableReserve || 0);
    const hasTableWarning = Number(stats.pending_attendees || 0) > 0 || calcSuggestedWithWalkin !== (calcExpectedTables + Number(tableReserve || 0));

    async function handleSaveGuest(e) {
      e.preventDefault();
      try {
        if (guestModal.mode === 'add') {
          await apiFetch('/events/' + activeEventId + '/guests', {
            method: 'POST',
            body: JSON.stringify(guestModal.data)
          });
          showToast('Đã thêm khách mời & tạo link cá nhân hóa!');
        } else {
          await apiFetch('/guests/' + guestModal.data.id, {
            method: 'PUT',
            body: JSON.stringify(guestModal.data)
          });
          showToast('Đã cập nhật thông tin khách mời!');
        }
        setGuestModal(null);
        loadOverview(activeEventId);
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleDeleteGuest(id) {
      if (!confirm('Bạn có chắc muốn xóa khách mời này khỏi danh sách?')) return;
      try {
        await apiFetch('/guests/' + id, { method: 'DELETE' });
        showToast('Đã xóa khách mời.');
        loadOverview(activeEventId);
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleExcelGuestUpload(e) {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = await apiFetch('/excel/parse', {
            method: 'POST',
            body: JSON.stringify({ filename: file.name, content_base64: String(reader.result || '') })
          });
          const imp = await apiFetch('/events/' + activeEventId + '/guests/import', {
            method: 'POST',
            body: JSON.stringify({ guests: parsed.guests })
          });
          showToast(`Đã nhập thành công ${imp.imported} khách mời từ Excel!`);
          loadOverview(activeEventId);
        } catch (err) {
          showToast(err.message, true);
        }
      };
      reader.readAsDataURL(file);
    }

    async function handleSaveTableConfig() {
      try {
        await apiFetch('/events/' + activeEventId + '/tables', {
          method: 'PUT',
          body: JSON.stringify({ max_per_table: tableMax, reserve_tables: tableReserve })
        });
        showToast('Đã lưu cấu hình số bàn!');
        loadOverview(activeEventId);
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleReminderSave(rem, testLog) {
      try {
        await apiFetch('/reminders/' + rem.id, {
          method: 'PUT',
          body: JSON.stringify({ message_template: rem.message_template, test_log: testLog })
        });
        showToast(testLog
          ? 'Đã lưu nhật ký demo (Lưu ý: Chưa tích hợp API thật để gửi tin nhắn).'
          : 'Đã lưu nội dung nhắc lịch.');
        loadOverview(activeEventId);
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleSaveGift(e) {
      e.preventDefault();
      try {
        if (giftModal.mode === 'add') {
          await apiFetch('/events/' + activeEventId + '/gifts', {
            method: 'POST',
            body: JSON.stringify(giftModal.data)
          });
          showToast('Đã ghi nhận tiền mừng / quà tặng vào sổ tay bảo mật!');
        } else {
          await apiFetch('/gifts/' + giftModal.data.id, {
            method: 'PUT',
            body: JSON.stringify(giftModal.data)
          });
          showToast('Đã cập nhật sổ tay tiền mừng & đáp lễ!');
        }
        setGiftModal(null);
        loadOverview(activeEventId);
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleDeleteGift(id) {
      if (!confirm('Xóa mục tiền mừng này?')) return;
      try {
        await apiFetch('/gifts/' + id, { method: 'DELETE' });
        showToast('Đã xóa mục khỏi sổ tay.');
        loadOverview(activeEventId);
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleCreateEvent(e) {
      e.preventDefault();
      try {
        const res = await apiFetch('/events', {
          method: 'POST',
          body: JSON.stringify(newEventForm)
        });
        setNewEventModal(false);
        setActiveEventId(res.event.id);
        showToast('Đã tạo sự kiện mới!');
        loadEvents();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    async function handleDeleteEvent() {
      if (!ev) return;
      if (!confirm(`Xác nhận XÓA TOÀN BỘ DỮ LIỆU sự kiện "${ev.title}" (bao gồm khách mời và tiền mừng)?`)) return;
      try {
        await apiFetch('/events/' + ev.id, { method: 'DELETE' });
        showToast('Đã xóa dữ liệu sự kiện khỏi máy chủ.');
        setActiveEventId(null);
        setOverview(null);
        loadEvents();
      } catch (err) {
        showToast(err.message, true);
      }
    }

    const upcomingReturns = gifts.filter((gf) => gf.return_status === 'chua_dap_le' && gf.return_reminder_date);

    return html`
      <div className="container section-tight">
        <!-- HEADER BAR -->
        <div className="surface-card" style=${{ marginBottom: '22px' }}>
          <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div>
              <div style=${{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="pill-badge">Hệ sinh thái quản lý sự kiện All-in-One</span>
                ${ev && Number(ev.is_demo) === 1 ? html`<span className="pill-badge gold">Dữ liệu mẫu thuyết trình</span>` : html`<span className="pill-badge">Dữ liệu thật</span>`}
              </div>
              <h2 className="serif" style=${{ fontSize: '30px', margin: '6px 0 2px', color: 'var(--sage-deep)' }}>
                ${ev ? ev.title : 'Chưa có sự kiện'}
              </h2>
              ${ev ? html`<div style=${{ fontSize: '13.5px', color: 'var(--muted)' }}>${ev.event_time} • ${ev.event_date} • ${ev.venue}</div>` : null}
            </div>

            <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              ${events.length > 0 ? html`
                <select className="select" style=${{ width: 'auto' }} value=${activeEventId || ''} onChange=${(e) => setActiveEventId(Number(e.target.value))}>
                  ${events.map((item) => html`<option key=${item.id} value=${item.id}>${item.title}</option>`)}
                </select>
              ` : null}
              <button className="btn btn-primary btn-sm" onClick=${() => setNewEventModal(true)}>+ Tạo sự kiện mới</button>
              ${ev ? html`<button className="btn btn-danger btn-sm" onClick=${handleDeleteEvent}>Xóa dữ liệu sự kiện</button>` : null}
            </div>
          </div>
        </div>

        ${loading && !overview ? html`<div className="surface-card">Đang tải dữ liệu bảo mật của sự kiện...</div>` : null}

        ${ev ? html`
          <!-- STAGE TABS -->
          <div className="tab-bar">
            <button className=${'tab-btn ' + (stageTab === 'pre_event' ? 'active' : '')} onClick=${() => setStageTab('pre_event')}>
              1. Trước tiệc (Pre-Event • Khách mời & RSVP)
            </button>
            <button className=${'tab-btn ' + (stageTab === 'pre_check' ? 'active' : '')} onClick=${() => setStageTab('pre_check')}>
              2. Sát ngày tiệc (Pre-Check • Nhắc lịch & Số bàn)
            </button>
            <button className=${'tab-btn ' + (stageTab === 'post_event' ? 'active' : '')} onClick=${() => setStageTab('post_event')}>
              3. Sau tiệc (Post-Event • Tiền mừng & Đáp lễ)
            </button>
          </div>

          <!-- ==========================================
               TAB 1: PRE-EVENT
          =========================================== -->
          ${stageTab === 'pre_event' ? html`
            <div>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Tổng khách mời (Thiệp)</div>
                  <div className="kpi-value">${stats.total_guests || 0}</div>
                  <div className="kpi-sub">Tỷ lệ phản hồi: <strong>${stats.response_rate || 0}%</strong></div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Đã xác nhận tham dự</div>
                  <div className="kpi-value" style=${{ color: '#2F6F4E' }}>${stats.attending_guests || 0}</div>
                  <div className="kpi-sub">Tổng người dự kiến: <strong>${stats.expected_attendees || 0} người</strong></div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Không tham dự</div>
                  <div className="kpi-value" style=${{ color: '#A45156' }}>${stats.declined_guests || 0}</div>
                  <div className="kpi-sub">Đã báo vắng mặt</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Chưa phản hồi</div>
                  <div className="kpi-value" style=${{ color: '#9C6A1F' }}>${stats.pending_guests || 0}</div>
                  <div className="kpi-sub">Dự kiến ~${stats.pending_attendees || 0} người chưa chốt</div>
                </div>
              </div>

              <div className="grid-2" style=${{ marginBottom: '22px' }}>
                <${DoughnutChart}
                  title="Biểu đồ Trạng thái RSVP"
                  data=${rsvpChartData}
                  centerLabel="Tỷ lệ phản hồi"
                  centerValue=${(stats.response_rate || 0) + '%'}
                />
                <div className="surface-card" style=${{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h4 className="serif" style=${{ fontSize: '20px', margin: '0 0 10px', color: 'var(--sage-deep)' }}>
                      Công cụ Danh sách Khách mời & Excel
                    </h4>
                    <p style=${{ fontSize: '13.5px', color: 'var(--muted)', marginBottom: '14px' }}>
                      Mỗi khách mời đều có một đường link cá nhân hóa riêng. Khi khách nhấn THAM DỰ hoặc KHÔNG THAM DỰ, bảng này tự động cập nhật ngay lập tức.
                    </p>
                  </div>
                  <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick=${() => setGuestModal({ mode: 'add', data: { name: '', guest_group: 'Bạn bè', phone: '', attendees_count: 1, rsvp_status: 'pending', notes: '' } })}
                    >
                      + Thêm khách mời
                    </button>
                    <label className="btn btn-secondary btn-sm" style=${{ cursor: 'pointer' }}>
                      Nhập từ Excel (.xlsx / .csv)
                      <input type="file" accept=".xlsx,.csv" style=${{ display: 'none' }} onChange=${handleExcelGuestUpload} />
                    </label>
                    <a className="btn btn-secondary btn-sm" href="/api/excel/sample-guests">Tải file Excel mẫu</a>
                    <a className="btn btn-pink btn-sm" href=${'/api/excel/export/guests/' + ev.id}>Xuất danh sách Excel (.xlsx)</a>
                  </div>
                </div>
              </div>

              <div className="surface-card">
                <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <h4 className="serif" style=${{ fontSize: '22px', margin: 0, color: 'var(--sage-deep)' }}>
                    Bảng quản lý khách mời (${filteredGuests.length})
                  </h4>
                  <div style=${{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <input className="input" style=${{ width: '210px' }} placeholder="Tìm tên hoặc SĐT..." value=${guestSearch} onInput=${(e) => setGuestSearch(e.target.value)} />
                    <select className="select" style=${{ width: '180px' }} value=${guestGroupFilter} onChange=${(e) => setGuestGroupFilter(e.target.value)}>
                      ${guestGroups.map((gr) => html`<option key=${gr} value=${gr}>${gr}</option>`)}
                    </select>
                  </div>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>STT</th>
                        <th>Tên khách</th>
                        <th>Nhóm khách</th>
                        <th>Số điện thoại</th>
                        <th>Số người</th>
                        <th>Trạng thái RSVP</th>
                        <th>Ghi chú / Lời chúc</th>
                        <th>Thiệp cá nhân & Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filteredGuests.map((g, idx) => html`
                        <tr key=${g.id}>
                          <td>${idx + 1}</td>
                          <td><strong>${g.name}</strong></td>
                          <td>${g.guest_group}</td>
                          <td>${g.phone || '—'}</td>
                          <td><strong>${g.attendees_count}</strong></td>
                          <td>
                            <span className=${'pill-badge ' + (g.rsvp_status === 'attending' ? '' : g.rsvp_status === 'declined' ? 'danger' : 'warning')}>
                              ${g.rsvp_status === 'attending' ? 'Tham dự' : g.rsvp_status === 'declined' ? 'Không tham dự' : 'Chưa phản hồi'}
                            </span>
                          </td>
                          <td style=${{ maxWidth: '210px', fontSize: '12.5px', color: 'var(--muted)' }}>
                            ${g.wishes ? html`<div>“${g.wishes}”</div>` : null}
                            ${g.notes ? html`<div><em>${g.notes}</em></div>` : null}
                          </td>
                          <td>
                            <div style=${{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button className="btn btn-secondary btn-sm" onClick=${() => navigate('invite/' + g.token)}>Mở thiệp</button>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick=${() => {
                                  const link = window.location.origin + '/#/invite/' + g.token;
                                  navigator.clipboard?.writeText(link).then(() => showToast('Đã sao chép link riêng của ' + g.name));
                                }}
                              >
                                Copy link
                              </button>
                              <button className="btn btn-secondary btn-sm" onClick=${() => setGuestModal({ mode: 'edit', data: { ...g } })}>Sửa</button>
                              <button className="btn btn-danger btn-sm" onClick=${() => handleDeleteGuest(g.id)}>Xóa</button>
                            </div>
                          </td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ` : null}

          <!-- ==========================================
               TAB 2: PRE-CHECK
          =========================================== -->
          ${stageTab === 'pre_check' ? html`
            <div className="grid-2" style=${{ alignItems: 'start' }}>
              <!-- TABLE MANAGEMENT -->
              <div className="surface-card">
                <span className="pill-badge">Quản lý số bàn tiệc</span>
                <h3 className="serif" style=${{ fontSize: '26px', margin: '10px 0 14px', color: 'var(--sage-deep)' }}>
                  Tính toán bàn dự kiến & bàn dự phòng
                </h3>

                ${hasTableWarning ? html`
                  <div style=${{ padding: '12px 14px', borderRadius: '12px', background: 'var(--warning-soft)', color: 'var(--warning)', fontSize: '13.5px', marginBottom: '16px', border: '1px solid #efd8ad' }}>
                    <strong>Cảnh báo biến động số khách:</strong> Hiện còn <strong>${stats.pending_guests}</strong> khách (${stats.pending_attendees} người) chưa phản hồi và ${extraWalkin} khách phát sinh dự kiến. Hãy cân nhắc giữ thêm bàn dự phòng khi chốt với nhà hàng!
                  </div>
                ` : null}

                <div className="grid-2" style=${{ gap: '12px', marginBottom: '16px' }}>
                  <div className="kpi-card">
                    <div className="kpi-label">Khách đã xác nhận</div>
                    <div className="kpi-value">${stats.expected_attendees || 0} người</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Khách chưa xác nhận</div>
                    <div className="kpi-value" style=${{ color: '#9C6A1F' }}>${stats.pending_attendees || 0} người</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Số bàn dự kiến (Chính thức)</div>
                    <div className="kpi-value">${calcExpectedTables} bàn</div>
                  </div>
                  <div className="kpi-card" style=${{ background: 'var(--sage-soft)', borderColor: 'var(--sage)' }}>
                    <div className="kpi-label">Tổng bàn đề xuất chốt</div>
                    <div className="kpi-value">${calcSuggestedWithWalkin} bàn</div>
                    <div className="kpi-sub">Bao gồm ${tableReserve} bàn dự phòng</div>
                  </div>
                </div>

                <div className="grid-3" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Số người tối đa / bàn</label>
                    <input type="number" min="4" max="20" className="input" value=${tableMax} onInput=${(e) => setTableMax(Number(e.target.value || 10))} />
                  </div>
                  <div className="field">
                    <label>Số bàn dự phòng</label>
                    <input type="number" min="0" max="20" className="input" value=${tableReserve} onInput=${(e) => setTableReserve(Number(e.target.value || 0))} />
                  </div>
                  <div className="field">
                    <label>Khách phát sinh dự tính</label>
                    <input type="number" min="0" max="100" className="input" value=${extraWalkin} onInput=${(e) => setExtraWalkin(Number(e.target.value || 0))} />
                  </div>
                </div>

                <button className="btn btn-primary" onClick=${handleSaveTableConfig}>
                  Lưu cấu hình số bàn
                </button>
              </div>

              <!-- REMINDER SCHEDULER -->
              <div className="surface-card">
                <span className="pill-badge warning">Nhắc lịch trước tiệc (2 ngày & 1 ngày)</span>
                <h3 className="serif" style=${{ fontSize: '26px', margin: '10px 0 10px', color: 'var(--sage-deep)' }}>
                  Cấu hình nhắc lịch Zalo ZNS / SMS / Email
                </h3>
                <div style=${{ padding: '12px 14px', borderRadius: '12px', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: '13px', marginBottom: '16px', border: '1px solid #ecc6c6' }}>
                  <strong>Trạng thái tích hợp:</strong> Chưa kết nối API Zalo ZNS / SMS / SMTP thật. Chức năng này đang hiển thị <strong>giao diện Demo</strong> để soạn nội dung và lưu nhật ký thử nghiệm, không gửi tin nhắn thật ra ngoài.
                </div>

                <div style=${{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  ${reminders.map((rem, idx) => html`
                    <div key=${rem.id} style=${{ padding: '14px', borderRadius: '12px', background: 'var(--cream)', border: '1px solid var(--beige-border)' }}>
                      <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                        <strong>${rem.channel} • ${rem.timing_type === '2_days' ? 'Trước 2 ngày' : 'Trước 1 ngày'}</strong>
                        <span className="pill-badge warning">${rem.demo_log_status}</span>
                      </div>
                      <textarea
                        className="textarea"
                        style=${{ minHeight: '66px', fontSize: '13px', marginBottom: '8px' }}
                        value=${rem.message_template}
                        onInput=${(e) => {
                          const updated = reminders.map((r, i) => i === idx ? { ...r, message_template: e.target.value } : r);
                          setOverview({ ...overview, reminders: updated });
                        }}
                      />
                      <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span style=${{ fontSize: '12px', color: 'var(--muted)' }}>
                          ${rem.logged_at ? `Nhật ký demo gần nhất: ${rem.logged_at.slice(0, 16).replace('T', ' ')}` : rem.sample_response}
                        </span>
                        <div style=${{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-secondary btn-sm" onClick=${() => handleReminderSave(rem, false)}>Lưu mẫu chữ</button>
                          <button className="btn btn-pink btn-sm" onClick=${() => handleReminderSave(rem, true)}>Lưu nhật ký Demo</button>
                        </div>
                      </div>
                    </div>
                  `)}
                </div>
              </div>
            </div>
          ` : null}

          <!-- ==========================================
               TAB 3: POST-EVENT
          =========================================== -->
          ${stageTab === 'post_event' ? html`
            <div>
              <div style=${{ padding: '12px 16px', borderRadius: '12px', background: 'var(--sage-soft)', color: 'var(--sage-deep)', fontSize: '13.5px', marginBottom: '18px' }}>
                <strong>Bảo mật riêng tư tuyệt đối:</strong> Toàn bộ thông tin tiền mừng và quà tặng chỉ tài khoản Chủ sự kiện hoặc Quản trị viên được cấp quyền mới xem và xuất Excel được.
              </div>

              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">Tổng tiền mừng ghi nhận</div>
                  <div className="kpi-value">${formatVND(stats.total_gift_cash || 0)}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Số lượt mừng & quà</div>
                  <div className="kpi-value">${gifts.length}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Cần đáp lễ (Chưa xong)</div>
                  <div className="kpi-value" style=${{ color: '#9C6A1F' }}>
                    ${gifts.filter((g) => g.return_status === 'chua_dap_le').length}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Đã hoàn tất đáp lễ</div>
                  <div className="kpi-value" style=${{ color: '#2F6F4E' }}>
                    ${gifts.filter((g) => g.return_status === 'da_dap_le').length}
                  </div>
                </div>
              </div>

              ${upcomingReturns.length > 0 ? html`
                <div className="surface-card" style=${{ marginBottom: '20px', background: 'var(--warning-soft)', borderColor: '#ebd4a2' }}>
                  <strong style=${{ color: 'var(--warning)' }}>Nhắc lịch đáp lễ sắp tới (${upcomingReturns.length} mục chưa đáp lễ):</strong>
                  <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '10px' }}>
                    ${upcomingReturns.map((u) => html`
                      <span key=${u.id} className="pill-badge gold">
                        ${u.guest_name} • ${u.return_occasion || 'Dịp sắp tới'} (${u.return_reminder_date})
                      </span>
                    `)}
                  </div>
                </div>
              ` : null}

              <div className="surface-card">
                <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                  <h4 className="serif" style=${{ fontSize: '23px', margin: 0, color: 'var(--sage-deep)' }}>
                    Sổ tay tiền mừng, quà tặng & Quản lý đáp lễ
                  </h4>
                  <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input className="input" style=${{ width: '190px' }} placeholder="Tìm tên khách / quà..." value=${giftSearch} onInput=${(e) => setGiftSearch(e.target.value)} />
                    <select className="select" style=${{ width: '165px' }} value=${giftGroupFilter} onChange=${(e) => setGiftGroupFilter(e.target.value)}>
                      ${giftGroups.map((gr) => html`<option key=${gr} value=${gr}>${gr}</option>`)}
                    </select>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick=${() => setGiftModal({ mode: 'add', data: { guest_name: '', relationship: 'Bạn bè', cash_amount: 1000000, gift_item: '', notes: '', return_status: 'chua_dap_le', return_occasion: '', return_reminder_date: '' } })}
                    >
                      + Thêm tiền mừng
                    </button>
                    <a className="btn btn-pink btn-sm" href=${'/api/excel/export/gifts/' + ev.id}>Xuất Excel (.xlsx)</a>
                  </div>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Tên khách</th>
                        <th>Mối quan hệ</th>
                        <th>Tiền mừng</th>
                        <th>Quà tặng</th>
                        <th>Ghi chú</th>
                        <th>Dịp đáp lễ & Ngày nhắc</th>
                        <th>Trạng thái đáp lễ</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${filteredGifts.map((gf) => html`
                        <tr key=${gf.id}>
                          <td><strong>${gf.guest_name}</strong></td>
                          <td>${gf.relationship}</td>
                          <td><strong>${formatVND(gf.cash_amount)}</strong></td>
                          <td>${gf.gift_item || '—'}</td>
                          <td style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>${gf.notes || '—'}</td>
                          <td style=${{ fontSize: '12.5px' }}>
                            <div>${gf.return_occasion || '—'}</div>
                            ${gf.return_reminder_date ? html`<div style=${{ color: 'var(--sage)' }}>Nhắc: ${gf.return_reminder_date}</div>` : null}
                          </td>
                          <td>
                            <span className=${'pill-badge ' + (gf.return_status === 'da_dap_le' ? '' : gf.return_status === 'chua_dap_le' ? 'warning' : 'pink')}>
                              ${gf.return_status === 'da_dap_le' ? 'Đã đáp lễ' : gf.return_status === 'chua_dap_le' ? 'Chưa đáp lễ' : 'Không cần'}
                            </span>
                          </td>
                          <td>
                            <div style=${{ display: 'flex', gap: '6px' }}>
                              <button className="btn btn-secondary btn-sm" onClick=${() => setGiftModal({ mode: 'edit', data: { ...gf } })}>Sửa</button>
                              <button className="btn btn-danger btn-sm" onClick=${() => handleDeleteGift(gf.id)}>Xóa</button>
                            </div>
                          </td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ` : null}
        ` : null}

        <!-- GUEST MODAL -->
        ${guestModal ? html`
          <div className="modal-backdrop" onClick=${() => setGuestModal(null)}>
            <div className="modal-card" onClick=${(e) => e.stopPropagation()}>
              <h3 className="serif" style=${{ fontSize: '25px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                ${guestModal.mode === 'add' ? 'Thêm khách mời mới' : 'Chỉnh sửa khách mời'}
              </h3>
              <form onSubmit=${handleSaveGuest}>
                <div className="field">
                  <label>Tên khách mời *</label>
                  <input className="input" required value=${guestModal.data.name} onInput=${(e) => setGuestModal({ ...guestModal, data: { ...guestModal.data, name: e.target.value } })} />
                </div>
                <div className="grid-2" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Nhóm khách</label>
                    <input className="input" value=${guestModal.data.guest_group} onInput=${(e) => setGuestModal({ ...guestModal, data: { ...guestModal.data, guest_group: e.target.value } })} />
                  </div>
                  <div className="field">
                    <label>Số điện thoại</label>
                    <input className="input" value=${guestModal.data.phone} onInput=${(e) => setGuestModal({ ...guestModal, data: { ...guestModal.data, phone: e.target.value } })} />
                  </div>
                </div>
                <div className="grid-2" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Trạng thái RSVP</label>
                    <select className="select" value=${guestModal.data.rsvp_status} onChange=${(e) => setGuestModal({ ...guestModal, data: { ...guestModal.data, rsvp_status: e.target.value } })}>
                      <option value="pending">Chưa phản hồi</option>
                      <option value="attending">Tham dự</option>
                      <option value="declined">Không tham dự</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Số người dự kiến</label>
                    <input type="number" min="0" max="20" className="input" value=${guestModal.data.attendees_count} onInput=${(e) => setGuestModal({ ...guestModal, data: { ...guestModal.data, attendees_count: Number(e.target.value || 1) } })} />
                  </div>
                </div>
                <div className="field">
                  <label>Ghi chú</label>
                  <input className="input" value=${guestModal.data.notes} onInput=${(e) => setGuestModal({ ...guestModal, data: { ...guestModal.data, notes: e.target.value } })} />
                </div>
                <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick=${() => setGuestModal(null)}>Hủy</button>
                  <button type="submit" className="btn btn-primary">Lưu thông tin</button>
                </div>
              </form>
            </div>
          </div>
        ` : null}

        <!-- GIFT MODAL -->
        ${giftModal ? html`
          <div className="modal-backdrop" onClick=${() => setGiftModal(null)}>
            <div className="modal-card" onClick=${(e) => e.stopPropagation()}>
              <h3 className="serif" style=${{ fontSize: '25px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                ${giftModal.mode === 'add' ? 'Ghi nhận tiền mừng & Đáp lễ' : 'Cập nhật mục tiền mừng & Đáp lễ'}
              </h3>
              <form onSubmit=${handleSaveGift}>
                <div className="grid-2" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Tên khách *</label>
                    <input className="input" required value=${giftModal.data.guest_name} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, guest_name: e.target.value } })} />
                  </div>
                  <div className="field">
                    <label>Mối quan hệ / Nhóm</label>
                    <input className="input" value=${giftModal.data.relationship} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, relationship: e.target.value } })} />
                  </div>
                </div>
                <div className="grid-2" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Tiền mừng (VNĐ)</label>
                    <input type="number" min="0" step="50000" className="input" value=${giftModal.data.cash_amount} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, cash_amount: Number(e.target.value || 0) } })} />
                  </div>
                  <div className="field">
                    <label>Quà tặng (nếu có)</label>
                    <input className="input" value=${giftModal.data.gift_item} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, gift_item: e.target.value } })} />
                  </div>
                </div>
                <div className="grid-3" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Trạng thái đáp lễ</label>
                    <select className="select" value=${giftModal.data.return_status} onChange=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, return_status: e.target.value } })}>
                      <option value="chua_dap_le">Chưa đáp lễ</option>
                      <option value="da_dap_le">Đã đáp lễ</option>
                      <option value="khong_can">Không cần đáp lễ</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Dịp cần đáp lễ</label>
                    <input className="input" value=${giftModal.data.return_occasion} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, return_occasion: e.target.value } })} placeholder="Đám cưới / Tân gia..." />
                  </div>
                  <div className="field">
                    <label>Ngày nhắc đáp lễ</label>
                    <input type="date" className="input" value=${giftModal.data.return_reminder_date} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, return_reminder_date: e.target.value } })} />
                  </div>
                </div>
                <div className="field">
                  <label>Ghi chú</label>
                  <input className="input" value=${giftModal.data.notes} onInput=${(e) => setGiftModal({ ...giftModal, data: { ...giftModal.data, notes: e.target.value } })} />
                </div>
                <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick=${() => setGiftModal(null)}>Hủy</button>
                  <button type="submit" className="btn btn-primary">Lưu vào sổ tay</button>
                </div>
              </form>
            </div>
          </div>
        ` : null}

        <!-- NEW EVENT MODAL -->
        ${newEventModal ? html`
          <div className="modal-backdrop" onClick=${() => setNewEventModal(false)}>
            <div className="modal-card" onClick=${(e) => e.stopPropagation()}>
              <h3 className="serif" style=${{ fontSize: '25px', margin: '0 0 12px', color: 'var(--sage-deep)' }}>
                Tạo sự kiện mới trong Hệ sinh thái
              </h3>
              <form onSubmit=${handleCreateEvent}>
                <div className="field">
                  <label>Tên sự kiện *</label>
                  <input className="input" required value=${newEventForm.title} onInput=${(e) => setNewEventForm({ ...newEventForm, title: e.target.value })} placeholder="VD: Lễ Thành Hôn Gia Bảo & Ngọc Hân" />
                </div>
                <div className="grid-2" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Cô dâu</label>
                    <input className="input" value=${newEventForm.bride_name} onInput=${(e) => setNewEventForm({ ...newEventForm, bride_name: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Chú rể</label>
                    <input className="input" value=${newEventForm.groom_name} onInput=${(e) => setNewEventForm({ ...newEventForm, groom_name: e.target.value })} />
                  </div>
                </div>
                <div className="grid-2" style=${{ gap: '10px' }}>
                  <div className="field">
                    <label>Ngày tổ chức</label>
                    <input type="date" className="input" value=${newEventForm.event_date} onInput=${(e) => setNewEventForm({ ...newEventForm, event_date: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Giờ đón khách</label>
                    <input type="time" className="input" value=${newEventForm.event_time} onInput=${(e) => setNewEventForm({ ...newEventForm, event_time: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Địa điểm</label>
                  <input className="input" value=${newEventForm.venue} onInput=${(e) => setNewEventForm({ ...newEventForm, venue: e.target.value })} />
                </div>
                <div style=${{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick=${() => setNewEventModal(false)}>Hủy</button>
                  <button type="submit" className="btn btn-primary">Khởi tạo sự kiện</button>
                </div>
              </form>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  window.Yen.EcosystemPage = EcosystemPage;
})();
