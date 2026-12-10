import { OrderRecord } from '../types';

export const downloadOrderReceipt = (order: OrderRecord) => {
  let itemsList: Array<{
    name: string;
    quantity: number;
    unit?: string;
    price: number;
  }> = [];

  try {
    if (Array.isArray(order.items) && order.items.length > 0) {
      itemsList = order.items;
    } else if (order.itemsJson) {
      itemsList = JSON.parse(order.itemsJson);
    }
  } catch {
    itemsList = [];
  }

  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : new Date().toLocaleString('en-IN');

  const rowsHtml = itemsList
    .map(
      (item, idx) => `
      <tr>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb;">${idx + 1}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; font-weight: 600;">${item.name}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity} ${item.unit || 'pcs'}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">₹${Number(item.price).toFixed(2)}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 700;">₹${(Number(item.price) * Number(item.quantity)).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const receiptHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Receipt - ${order.orderNumber || order.id}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            color: #1c1917;
            margin: 0;
            padding: 32px;
            background: #fff;
          }
          .invoice-box {
            max-width: 680px;
            margin: auto;
            border: 1px solid #e7e5e4;
            border-radius: 16px;
            padding: 32px;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #10b981;
            padding-bottom: 18px;
            margin-bottom: 22px;
          }
          .brand {
            font-size: 24px;
            font-weight: 900;
            color: #065f46;
            letter-spacing: -0.5px;
          }
          .badge {
            display: inline-block;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 800;
            background: #ecfdf5;
            color: #047857;
            border: 1px solid #a7f3d0;
          }
          .meta-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            background: #fafaf9;
            padding: 16px;
            border-radius: 12px;
            margin-bottom: 22px;
            font-size: 13px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
          }
          th {
            background: #f5f5f4;
            text-align: left;
            padding: 10px 8px;
            font-size: 11px;
            text-transform: uppercase;
            color: #57534e;
          }
          .totals {
            margin-top: 20px;
            margin-left: auto;
            width: 260px;
            font-size: 13px;
          }
          .totals-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
          }
          .grand-total {
            border-top: 2px solid #1c1917;
            margin-top: 6px;
            padding-top: 10px;
            font-size: 16px;
            font-weight: 900;
            color: #047857;
          }
          .footer {
            margin-top: 32px;
            padding-top: 16px;
            border-top: 1px dashed #d6d3d1;
            text-align: center;
            font-size: 12px;
            color: #78716c;
          }
          @media print {
            body { padding: 0; }
            .invoice-box { border: none; }
          }
        </style>
      </head>
      <body>
        <div class="invoice-box">
          <div class="header">
            <div>
              <div class="brand">ShelfCheck</div>
              <div style="font-size: 12px; color: #78716c; margin-top: 4px;">Hyperlocal Neighborhood Commerce Receipt</div>
              <div style="font-size: 13px; font-weight: 700; margin-top: 8px;">Store: ${order.shopName || 'Local Kirana Store'}</div>
            </div>
            <div style="text-align: right;">
              <div class="badge">${order.status || 'PENDING'}</div>
              <div style="font-family: monospace; font-weight: 800; font-size: 14px; margin-top: 8px;">${order.orderNumber || `ORD-${order.id}`}</div>
              <div style="font-size: 12px; color: #78716c; margin-top: 2px;">${formattedDate}</div>
            </div>
          </div>

          <div class="meta-grid">
            <div>
              <div style="font-size: 11px; color: #78716c; text-transform: uppercase; font-weight: 700;">Billed To</div>
              <div style="font-weight: 800; margin-top: 4px;">${order.customerName || 'Customer'}</div>
              <div style="font-family: monospace; margin-top: 2px;">+91 ${order.customerPhone || ''}</div>
            </div>
            <div>
              <div style="font-size: 11px; color: #78716c; text-transform: uppercase; font-weight: 700;">Delivery Address</div>
              <div style="margin-top: 4px; line-height: 1.4;">${order.deliveryAddress || 'Local Pickup'}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Item Description</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Rate</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || '<tr><td colspan="5" style="padding: 12px; text-align: center;">Order items</td></tr>'}
            </tbody>
          </table>

          <div class="totals">
            <div class="totals-row">
              <span>Subtotal</span>
              <span>₹${Number(order.totalAmount || 0).toFixed(2)}</span>
            </div>
            <div class="totals-row">
              <span>Local Delivery</span>
              <span style="color: #047857; font-weight: 700;">FREE</span>
            </div>
            <div class="totals-row grand-total">
              <span>Grand Total</span>
              <span>₹${Number(order.totalAmount || 0).toFixed(2)}</span>
            </div>
          </div>

          <div class="footer">
            Payment Mode: Cash on Delivery / UPI at Doorstep<br/>
            Thank you for shopping local with <strong>ShelfCheck</strong>!
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
    </html>
  `;

  const printWindow = window.open('', '_blank', 'width=800,height=900');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
  }
};
