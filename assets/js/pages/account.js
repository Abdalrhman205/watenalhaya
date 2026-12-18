import { requireRole, api, logout, getSession, ROLE_LABEL, isExpired } from '../auth.js';
import { $, fmtDate, toast } from '../ui.js';

const session = requireRole(['manager', 'merch', 'sales', 'pharmacy']);

function render(data) {
  if (!data) return;
  const user = data.user || session.user || {};
  $('#accountName').textContent = user.name || user.username || '—';
  $('#usernameValue').textContent = user.username || '—';
  $('#roleBadge').textContent = ROLE_LABEL[user.role] || user.role || '—';
  $('#roleValue').textContent = ROLE_LABEL[user.role] || user.role || '—';
  $('#pharmacyValue').textContent = user.pharmacyId || '—';
  $('#expiryValue').textContent = session && session.exp ? fmtDate(session.exp, true) : '—';
}

render({ user: session.user });
if (isExpired(session)) logout();

$('#refreshBtn').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const result = await api('me');
    render(result);
    toast('تم تحديث البيانات');
  } catch (error) {
    toast(error.code === 'auth' ? 'انتهت الجلسة، سجّل الدخول من جديد' : 'تعذّر التحديث');
    if (error.code === 'auth') logout();
  } finally {
    button.disabled = false;
  }
});

$('#logoutBtn').addEventListener('click', () => logout());
$('#logoutBtn2').addEventListener('click', () => logout());

// تحقق من الجلسة مع الخادم عند الفتح.
api('me').then(render).catch(error => {
  if (error.code === 'auth' || error.code === 'forbidden') logout();
});
