(function () {
  const { useState, useEffect, useContext } = React;
  const { html, AppContext, apiFetch, CardArtwork } = window.Yen;

  function InvitePage({ token }) {
    const { showToast, navigate } = useContext(AppContext);
    const [invite, setInvite] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [status, setStatus] = useState('attending');
    const [count, setCount] = useState(1);
    const [phone, setPhone] = useState('');
    const [wishes, setWishes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [savedMsg, setSavedMsg] = useState('');

    useEffect(() => {
      let mounted = true;
      setLoading(true);
      apiFetch('/invite/' + encodeURIComponent(token))
        .then((res) => {
          if (!mounted) return;
          const inv = res.invite;
          setInvite(inv);
          setStatus(inv.rsvp_status === 'declined' ? 'declined' : 'attending');
          setCount(Math.max(1, Number(inv.attendees_count || 1)));
          setPhone(inv.guest_phone || '');
          setWishes(inv.wishes || '');
          setError('');
        })
        .catch((err) => {
          if (mounted) setError(err.message);
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
      return () => { mounted = false; };
    }, [token]);

    async function handleSubmit(chosenStatus) {
      const finalStatus = chosenStatus || status;
      setStatus(finalStatus);
      setSubmitting(true);
      try {
        const res = await apiFetch('/invite/' + encodeURIComponent(token) + '/rsvp', {
          method: 'POST',
          body: JSON.stringify({
            rsvp_status: finalStatus,
            attendees_count: finalStatus === 'attending' ? count : 0,
            phone,
            wishes
          })
        });
        setInvite((prev) => ({ ...prev, rsvp_status: res.guest.rsvp_status, attendees_count: res.guest.attendees_count, wishes: res.guest.wishes }));
        setSavedMsg(res.message);
        showToast(res.message);
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setSubmitting(false);
      }
    }

    function copyInviteLink() {
      const url = window.location.href;
      navigator.clipboard?.writeText(url).then(() => showToast('Đã sao chép đường link thiệp cá nhân hóa!'));
    }

    if (loading) {
      return html`<div className="invite-shell"><div className="surface-card" style=${{ textAlign: 'center' }}>Đang mở thiệp mời của bạn...</div></div>`;
    }

    if (error || !invite) {
      return html`
        <div className="invite-shell">
          <div className="surface-card" style=${{ textAlign: 'center' }}>
            <h2 className="serif" style=${{ color: 'var(--sage-deep)' }}>Không tìm thấy thiệp mời</h2>
            <p style=${{ color: 'var(--muted)' }}>${error}</p>
            <button className="btn btn-primary" onClick=${() => navigate('home')}>Về Trang chủ YÊN</button>
          </div>
        </div>
      `;
    }

    let schedule = [];
    try {
      schedule = JSON.parse(invite.schedule_json || '[]');
    } catch (_) {
      schedule = [];
    }

    const shareUrl = encodeURIComponent(window.location.href);

    return html`
      <div className="invite-shell">
        <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
          <span className="pill-badge">Thiệp điện tử cá nhân hóa • Không cần cài ứng dụng</span>
          ${Number(invite.is_demo) === 1 ? html`<span className="pill-badge gold">Dữ liệu mẫu thuyết trình</span>` : null}
        </div>

        <${CardArtwork}
          title=${invite.title}
          eventType=${invite.event_type}
          brideName=${invite.bride_name}
          groomName=${invite.groom_name}
          hostName=${invite.host_name}
          eventDate=${invite.event_date}
          eventTime=${invite.event_time}
          venue=${invite.venue}
          invitationText=${invite.invitation_text}
          guestName=${invite.guest_name}
          photoData=${invite.photo_data}
          colorTheme=${invite.color_theme}
          fontFamily=${invite.font_family}
          motif="botanical_sage"
        />

        <!-- MAPS & SCHEDULE -->
        <div className="grid-2" style=${{ marginTop: '24px' }}>
          <div className="surface-card">
            <h3 className="serif" style=${{ fontSize: '23px', margin: '0 0 10px', color: 'var(--sage-deep)' }}>
              Địa điểm & Chỉ đường
            </h3>
            <p style=${{ fontSize: '15px', margin: '0 0 14px' }}>
              <strong>${invite.venue}</strong><br />
              <span style=${{ color: 'var(--muted)' }}>Thời gian: ${invite.event_time} • Ngày ${invite.event_date?.split('-').reverse().join('/')}</span>
            </p>
            ${invite.maps_url ? html`
              <a className="btn btn-primary" style=${{ width: '100%' }} href=${invite.maps_url} target="_blank" rel="noreferrer">
                Mở bản đồ Google Maps ↗
              </a>
            ` : null}
          </div>

          <div className="surface-card">
            <h3 className="serif" style=${{ fontSize: '23px', margin: '0 0 10px', color: 'var(--sage-deep)' }}>
              Lịch trình sự kiện
            </h3>
            ${schedule.length > 0 ? html`
              <div style=${{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14.5px' }}>
                ${schedule.map((item, idx) => html`
                  <div key=${idx} style=${{ display: 'flex', gap: '12px', borderBottom: '1px dashed var(--beige-border)', paddingBottom: '6px' }}>
                    <strong style=${{ color: 'var(--sage)', minWidth: '52px' }}>${item.time}</strong>
                    <span>${item.title}</span>
                  </div>
                `)}
              </div>
            ` : html`<p style=${{ color: 'var(--muted)', margin: 0 }}>Đón khách lúc ${invite.event_time}.</p>`}
          </div>
        </div>

        <!-- SENIOR-FRIENDLY RSVP -->
        <div className="rsvp-senior-box">
          <div style=${{ textAlign: 'center', marginBottom: '14px' }}>
            <span className="pill-badge">Xác nhận tham dự (RSVP)</span>
            <h2 className="serif" style=${{ fontSize: '30px', margin: '8px 0 4px', color: 'var(--sage-deep)' }}>
              Kính mời ${invite.guest_name} xác nhận
            </h2>
            <p style=${{ margin: 0, color: 'var(--muted)', fontSize: '15px' }}>
              Trạng thái hiện tại:
              <strong style=${{ marginLeft: '6px', color: 'var(--sage-deep)' }}>
                ${invite.rsvp_status === 'attending'
                  ? `Đã xác nhận THAM DỰ (${invite.attendees_count} người)`
                  : invite.rsvp_status === 'declined'
                    ? 'Đã báo KHÔNG THAM DỰ'
                    : 'Chưa phản hồi'}
              </strong>
            </p>
          </div>

          <div className="rsvp-big-grid">
            <button
              type="button"
              className=${'rsvp-big-btn attend ' + (status === 'attending' ? 'selected' : '')}
              onClick=${() => setStatus('attending')}
            >
              <span>✓ THAM DỰ</span>
              <span style=${{ fontSize: '13px', fontWeight: 500 }}>Tôi sẽ đến chung vui</span>
            </button>
            <button
              type="button"
              className=${'rsvp-big-btn decline ' + (status === 'declined' ? 'selected' : '')}
              onClick=${() => setStatus('declined')}
            >
              <span>✕ KHÔNG THAM DỰ</span>
              <span style=${{ fontSize: '13px', fontWeight: 500 }}>Xin phép vắng mặt</span>
            </button>
          </div>

          ${status === 'attending' ? html`
            <div className="field" style=${{ background: 'var(--cream)', padding: '16px', borderRadius: '14px', border: '1px solid var(--beige-border)' }}>
              <label style=${{ fontSize: '16px', marginBottom: '10px' }}>Tổng số người tham dự (gồm cả bạn):</label>
              <div style=${{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style=${{ width: '54px', height: '54px', fontSize: '24px', padding: 0 }}
                  onClick=${() => setCount(Math.max(1, count - 1))}
                >
                  −
                </button>
                <strong style=${{ fontSize: '28px', minWidth: '42px', textAlign: 'center', color: 'var(--sage-deep)' }}>${count}</strong>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style=${{ width: '54px', height: '54px', fontSize: '24px', padding: 0 }}
                  onClick=${() => setCount(Math.min(20, count + 1))}
                >
                  +
                </button>
                <span style=${{ fontSize: '14px', color: 'var(--muted)' }}>người</span>
              </div>
            </div>
          ` : null}

          <div className="grid-2" style=${{ gap: '14px' }}>
            <div className="field">
              <label style=${{ fontSize: '15px' }}>Số điện thoại liên hệ (không bắt buộc)</label>
              <input
                className="input"
                style=${{ padding: '13px', fontSize: '16px' }}
                value=${phone}
                onInput=${(e) => setPhone(e.target.value)}
                placeholder="09xxxxxxxx"
              />
            </div>
            <div className="field">
              <label style=${{ fontSize: '15px' }}>Lời chúc gửi đến gia đình</label>
              <input
                className="input"
                style=${{ padding: '13px', fontSize: '16px' }}
                value=${wishes}
                onInput=${(e) => setWishes(e.target.value)}
                placeholder="Chúc hai bạn trăm năm hạnh phúc!"
              />
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style=${{ width: '100%', minHeight: '60px', fontSize: '18px', marginTop: '8px' }}
            disabled=${submitting}
            onClick=${() => handleSubmit(status)}
          >
            ${submitting ? 'Đang lưu phản hồi...' : 'GỬI XÁC NHẬN (CẬP NHẬT KHÔNG BỊ TRÙNG)'}
          </button>

          ${savedMsg ? html`
            <div style=${{ marginTop: '14px', padding: '14px', borderRadius: '12px', background: 'var(--sage-soft)', color: 'var(--sage-deep)', fontWeight: 600, textAlign: 'center' }}>
              ${savedMsg} Bạn có thể quay lại đường link này bất cứ lúc nào để chỉnh sửa lựa chọn.
            </div>
          ` : null}
        </div>

        <!-- SHARE INVITATION -->
        <div className="surface-card" style=${{ marginTop: '20px', textAlign: 'center' }}>
          <div style=${{ fontWeight: 600, marginBottom: '12px', color: 'var(--sage-deep)' }}>
            Chia sẻ đường link thiệp mời này
          </div>
          <div style=${{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <a className="zalo-pill" href=${`https://sp.zalo.me/share_inline?d=${shareUrl}`} target="_blank" rel="noreferrer">
              Chia sẻ qua Zalo
            </a>
            <a className="btn btn-pink btn-sm" href=${`fb-messenger://share/?link=${shareUrl}`} target="_blank" rel="noreferrer">
              Chia sẻ qua Messenger
            </a>
            <button type="button" className="btn btn-secondary btn-sm" onClick=${copyInviteLink}>
              Sao chép link thiệp riêng
            </button>
          </div>
        </div>
      </div>
    `;
  }

  window.Yen.InvitePage = InvitePage;
})();
