#!/usr/bin/env node
/**
 * Updates Price Point Outlet's live Google Business Profile categories and business description
 * via official Business Information API v1 (`locations.patch` with `updateMask=categories,profile`).
 *
 * Primary Category:
 *   - categories/gcid:discount_store (Discount store)
 * Additional Categories (7):
 *   - categories/gcid:outlet_store (Outlet store)
 *   - categories/gcid:thrift_store (Thrift store)
 *   - categories/gcid:liquidator (Liquidator)
 *   - categories/gcid:cash_and_carry_wholesaler (Cash and carry wholesaler)
 *   - categories/gcid:surplus_store (Surplus store)
 *   - categories/gcid:variety_store (Variety store)
 *   - categories/gcid:appliance_store (Appliance store)
 */
import fs from 'node:fs';
import path from 'node:path';

const DEV_VARS_PATH = path.join(process.cwd(), '.dev.vars');

function parseDevVars(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

const GBP_DESCRIPTION =
  "Price Point Outlet is Williamsburg's woman-owned discount outlet, bin store, and wholesale pallet liquidator at The Historic Candle Factory (7521-E Richmond Rd). Shop brand-new big-box overstock at thrift-store prices—40–70% below retail every day across 19 departments including plug-in tested kitchen appliances, power tools, electronics, LEGO & toys, bedding, home decor, everyday essentials, Amazon mystery boxes, and $4–$1 discount treasure bins in Suite E. Looking to buy wholesale liquidation pallets in Virginia? Our Suite 9 warehouse offers cash-and-carry overstock pallets and bulk reseller lots for small businesses, online sellers, and booth vendors across Hampton Roads and Richmond.";

async function main() {
  console.log(`Description length: ${GBP_DESCRIPTION.length} / 750 chars`);
  if (GBP_DESCRIPTION.length > 750) {
    throw new Error(`GBP description exceeds 750 characters (${GBP_DESCRIPTION.length})`);
  }

  const vars = parseDevVars(DEV_VARS_PATH);
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: vars.GBP_CLIENT_ID,
      client_secret: vars.GBP_CLIENT_SECRET,
      refresh_token: vars.GBP_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    })
  });
  const tokenJson = await tokenRes.json();
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(`OAuth refresh failed: ${tokenJson.error_description || tokenJson.error || tokenRes.status}`);
  }

  const shortLoc = vars.GBP_LOCATION_NAME.replace(/^accounts\/[^/]+\//, '');
  const patchUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${shortLoc}?updateMask=categories,profile.description`;

  const payload = {
    categories: {
      primaryCategory: { name: 'categories/gcid:discount_store' },
      additionalCategories: [
        { name: 'categories/gcid:outlet_store' },
        { name: 'categories/gcid:thrift_store' },
        { name: 'categories/gcid:liquidator' },
        { name: 'categories/gcid:cash_and_carry_wholesaler' },
        { name: 'categories/gcid:surplus_store' },
        { name: 'categories/gcid:variety_store' },
        { name: 'categories/gcid:appliance_store' }
      ]
    },
    profile: {
      description: GBP_DESCRIPTION
    }
  };

  const patchRes = await fetch(patchUrl, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenJson.access_token}`
    },
    body: JSON.stringify(payload)
  });

  const patchJson = await patchRes.json().catch(() => ({}));
  if (!patchRes.ok || patchJson.error) {
    throw new Error(`GBP PATCH HTTP ${patchRes.status}: ${JSON.stringify(patchJson.error || patchJson)}`);
  }

  const primary = patchJson.categories?.primaryCategory?.displayName || patchJson.categories?.primaryCategory?.name;
  const addl = (patchJson.categories?.additionalCategories || []).map((c) => c.displayName || c.name);
  console.log('Successfully updated Google Business Profile!');
  console.log('Primary Category:', primary);
  console.log('Additional Categories (' + addl.length + '):', addl.join(', '));
  console.log('Live Description (' + (patchJson.profile?.description || '').length + ' chars):', patchJson.profile?.description);
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
