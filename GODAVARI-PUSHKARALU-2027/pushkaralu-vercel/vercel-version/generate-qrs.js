// Printable QR sheet. Usage: FROM=1 TO=200 node generate-qrs.js  -> qr-sheet.html (open and print)
const QR = require('qrcode'), fs = require('fs');
(async () => {
  const from = +process.env.FROM || 1, to = +process.env.TO || 100; let html = '<style>body{font:12px sans-serif}div{display:inline-block;text-align:center;margin:6px;width:130px}</style>';
  for (let i = from; i <= to; i++) { const code = 'QR-' + String(i).padStart(4, '0'); html += `<div><img src="${await QR.toDataURL(code, { width: 120 })}"><br>${code}</div>`; }
  fs.writeFileSync('qr-sheet.html', html); console.log('qr-sheet.html created');
})();
