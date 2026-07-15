const https = require('https');

let tokenCache = { token: null, expiresAt: 0 };

async function request(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'open.larksuite.com',
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(data && { 'Content-Length': Buffer.byteLength(data) }),
      },
    };
    const req = https.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); } catch { resolve({ raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function getTenantToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) return tokenCache.token;
  const res = await request('/open-apis/auth/v3/tenant_access_token/internal', 'POST', {
    app_id: process.env.LARK_APP_ID,
    app_secret: process.env.LARK_APP_SECRET,
  });
  tokenCache = { token: res.tenant_access_token, expiresAt: Date.now() + (res.expire - 60) * 1000 };
  return tokenCache.token;
}

async function sendMessage(receiveId, receiveIdType, content) {
  const token = await getTenantToken();
  return request('/open-apis/im/v1/messages?receive_id_type=' + receiveIdType, 'POST', {
    receive_id: receiveId,
    msg_type: 'text',
    content: JSON.stringify({ text: content }),
  }, token);
}

// Tìm kiếm bản ghi — fetch toàn bộ rồi filter client-side
// vì "Tên mã chính" là Select field, không hỗ trợ partial contains qua API
async function searchRecords(keyword) {
  const token = await getTenantToken();
  const appToken = process.env.LARK_BASE_APP_TOKEN;
  const tableId = process.env.LARK_TABLE_ID_MAIN;
  const kw = keyword.toLowerCase();

  const allItems = [];
  let pageToken = undefined;

  do {
    const body = { page_size: 500 };
    if (pageToken) body.page_token = pageToken;

    const res = await request(
      `/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records/search`,
      'POST',
      body,
      token,
    );

    if (!res || res.code !== 0) break;
    allItems.push(...(res.data?.items || []));
    pageToken = res.data?.has_more ? res.data.page_token : undefined;
  } while (pageToken);

  const matched = allItems.filter((item) => {
    const f = item.fields || {};
    const tenMa = (f['Tên mã chính'] || '').toLowerCase();
    const tenNVL = JSON.stringify(f['Tên NVL'] || '').toLowerCase();
    const tenNVLdc = JSON.stringify(f['Tên NVL điều chỉnh'] || '').toLowerCase();
    return tenMa.includes(kw) || tenNVL.includes(kw) || tenNVLdc.includes(kw);
  });

  return { code: 0, data: { items: matched.slice(0, 20) } };
}

// Tạo bản ghi mới
async function createRecord(fields) {
  const token = await getTenantToken();
  const appToken = process.env.LARK_BASE_APP_TOKEN;
  const tableId = process.env.LARK_TABLE_ID_MAIN;
  return request(
    `/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`,
    'POST',
    { fields },
    token,
  );
}

module.exports = { sendMessage, searchRecords, createRecord };
