import { getSku } from './catalog';
import { config } from './config';
import { createPrintfulOrder, Recipient } from './printful';
import { Order, saveOrder } from './orders';

// Routes a paid order to the right supplier. GearLaunch has no public order API, so tiles go to a manual queue.
export async function fulfill(order: Order, recipient: Recipient | null): Promise<Order> {
  const sku = getSku(order.skuId);
  const fileUrl = `${config.baseUrl}/api/file/${order.previewId}`;
  try {
    if (sku.supplier === 'digital') {
      order.status = 'delivered-digital';
      order.fulfillment = { mode: 'digital', note: `Download at ${fileUrl}` };
    } else if (sku.supplier === 'gearlaunch') {
      order.status = 'needs-manual-fulfillment';
      order.fulfillment = { mode: 'manual', note: 'Place GearLaunch tile order by hand.' };
    } else if (!recipient) {
      order.status = 'needs-manual-fulfillment';
      order.fulfillment = { mode: 'manual', note: 'No shipping address on the session.' };
    } else {
      const r = await createPrintfulOrder(order.id, sku.id, fileUrl, recipient);
      order.status = r.mode === 'manual' || r.mode === 'mock' ? 'needs-manual-fulfillment' : 'fulfillment-requested';
      order.fulfillment = r;
    }
  } catch (e) {
    order.status = 'failed';
    order.fulfillment = { mode: 'error', note: (e as Error).message.slice(0, 300) };
  }
  await saveOrder(order);
  return order;
}
