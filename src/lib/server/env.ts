import 'server-only';

// Biến môi trường (Phụ lục L.1). Đọc khi dùng để build không cần đủ biến.
function need(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Thiếu biến môi trường ${name}`);
  return v;
}

export const env = {
  databaseUrl: () => need('DATABASE_URL'),
  adminPassword: () => need('ADMIN_PASSWORD'),
  adminSecret: () => need('ADMIN_SECRET'),
  cronSecret: () => process.env.CRON_SECRET ?? '',
  // Thông tin nhận tiền do nhóm trưởng tự nhập trên Vercel; thiếu thì trang đơn báo chưa cấu hình
  bank: () => {
    const accountNo = process.env.BANK_ACCOUNT_NO;
    const accountName = process.env.BANK_ACCOUNT_NAME;
    if (!accountNo || !accountName) return null;
    return { bin: process.env.BANK_BIN || '970423', bankName: 'TPBank', accountNo, accountName };
  },
};
