export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>حدث خطأ | SAHL — سهل</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#102b3f" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
    <style>
      body { font-family: "IBM Plex Sans Arabic", system-ui, sans-serif; background: #f7faf9; color: #173246; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; background: #ffffff; border: 1px solid #e4eeeb; border-radius: 20px; text-align: center; padding: 2.25rem; box-shadow: 0 15px 50px rgba(23, 57, 75, 0.06); }
      .mark { width: 48px; height: 48px; margin: 0 auto 1rem; border-radius: 14px; background: #0d9d91; color: #ffffff; display: grid; place-items: center; font-size: 28px; font-weight: 700; }
      h1 { font-size: 1.35rem; margin: 0 0 0.5rem; color: #17394b; }
      p { color: #6b8089; font-size: 0.95rem; line-height: 1.8; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.65rem 1.25rem; border-radius: 12px; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #07998e; color: #ffffff; }
      .primary:hover { background: #087e77; }
      .secondary { background: #ffffff; color: #17394b; border-color: #dce8e5; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="mark">س</div>
      <h1>تعذّر تحميل هذه الصفحة</h1>
      <p>حدث خطأ غير متوقع من جانبنا. يمكنك المحاولة مرة أخرى أو العودة إلى الرئيسية في سهل.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">إعادة المحاولة</button>
        <a class="secondary" href="/">العودة للرئيسية</a>
      </div>
    </div>
  </body>
</html>`;
}
