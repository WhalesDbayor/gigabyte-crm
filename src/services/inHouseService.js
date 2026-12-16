import { readSheet, appendRow, updateRow, ensureSheetExists } from '../lib/google-sheets';

const SHEET_NAME = '18_InHouseBorrowings';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function generateNextDisplayId() {
  try {
    const rows = await readSheet(SHEET_NAME);
    let maxNum = 0;
    const regex = /^INH-(\d+)$/;

    rows.forEach(row => {
      const match = String(row.display_id || '').match(regex);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });

    return `INH-${String(maxNum + 1).padStart(6, '0')}`;
  } catch (error) {
    console.error('Failed to generate INH display ID:', error);
    return 'INH-000001';
  }
}

async function writeAuditTrail({ userId, action, entityId, oldValue, newValue }) {
  try {
    await appendRow('16_AuditLogs', {
      audit_id: generateUUID(),
      user_id: userId || 'SYSTEM',
      action,
      entity_type: 'InHouseBorrowing',
      entity_id: entityId,
      field_changed: '',
      old_value: oldValue || '',
      new_value: newValue || '',
      timestamp: new Date().toISOString(),
      ip_device_reference: 'CRM-InHouse'
    });
  } catch (e) {
    console.warn('Could not write in-house audit log:', e.message);
  }
}

export async function getBorrowings() {
  await ensureSheetExists(SHEET_NAME);
  const rows = await readSheet(SHEET_NAME);

  // Return newest entries first so active/recent borrowings appear at the top
  return [...rows].sort((a, b) => {
    const aTime = new Date(a.created_at || a.borrowed_at || 0).getTime() || 0;
    const bTime = new Date(b.created_at || b.borrowed_at || 0).getTime() || 0;
    return bTime - aTime;
  });
}

export async function createBorrowing(data, userId) {
  if (!data?.item_name || !String(data.item_name).trim()) {
    throw new Error('Item name is required.');
  }
  if (!data?.borrower_name || !String(data.borrower_name).trim()) {
    throw new Error('Borrower name is required.');
  }
  if (!data?.custodian_role || !String(data.custodian_role).trim()) {
    throw new Error('Custodian role (who the item was borrowed from) is required.');
  }

  await ensureSheetExists(SHEET_NAME);

  const borrowingId = generateUUID();
  const displayId = await generateNextDisplayId();
  const now = new Date().toISOString();

  // Preserve chosen borrow date if supplied, otherwise stamp current timestamp
  const borrowedAt = data.borrowed_at && String(data.borrowed_at).trim()
    ? String(data.borrowed_at).trim()
    : now;

  const newRecord = {
    borrowing_id: borrowingId,
    display_id: displayId,
    item_name: String(data.item_name).trim(),
    item_category: String(data.item_category || 'Accessory').trim(),
    serial_or_asset_tag: String(data.serial_or_asset_tag || '').trim(),
    quantity: String(Math.max(1, parseInt(data.quantity || '1', 10) || 1)),
    borrower_name: String(data.borrower_name).trim(),
    borrower_role: String(data.borrower_role || 'Staff').trim(),
    borrower_phone: String(data.borrower_phone || '').trim(),
    custodian_role: String(data.custodian_role).trim(),
    custodian_name: String(data.custodian_name || '').trim(),
    purpose: String(data.purpose || '').trim(),
    borrowed_at: borrowedAt,
    expected_return_date: String(data.expected_return_date || '').trim(),
    status: 'BORROWED',
    returned_at: '',
    returned_to: '',
    return_condition: '',
    notes: String(data.notes || '').trim(),
    logged_by_user_id: userId || 'SYSTEM',
    created_at: now,
    updated_at: now
  };

  await appendRow(SHEET_NAME, newRecord);

  await writeAuditTrail({
    userId,
    action: 'IN_HOUSE_BORROWED',
    entityId: borrowingId,
    newValue: `${displayId}: ${newRecord.borrower_name} (${newRecord.borrower_role}) borrowed ${newRecord.quantity}x ${newRecord.item_name} from ${newRecord.custodian_role}${newRecord.custodian_name ? ` (${newRecord.custodian_name})` : ''}.`
  });

  return newRecord;
}

export async function markBorrowingReturned(borrowingId, returnData, userId) {
  if (!borrowingId) {
    throw new Error('borrowingId is required.');
  }

  await ensureSheetExists(SHEET_NAME);
  const rows = await readSheet(SHEET_NAME);
  const record = rows.find(r => r.borrowing_id === borrowingId);
  if (!record) {
    throw new Error('Borrowing record not found.');
  }
  if (record.status === 'RETURNED') {
    throw new Error('This item has already been marked as returned.');
  }

  const now = new Date().toISOString();
  const returnNote = returnData?.notes ? String(returnData.notes).trim() : '';
  const combinedNotes = returnNote
    ? [record.notes, `Return note: ${returnNote}`].filter(Boolean).join('\n')
    : record.notes || '';

  const returnedTo = String(
    returnData?.returned_to || record.custodian_name || record.custodian_role || ''
  ).trim();

  const returnCondition = String(returnData?.return_condition || 'Good / Intact').trim();

  const updated = await updateRow(SHEET_NAME, 'borrowing_id', borrowingId, {
    status: 'RETURNED',
    returned_at: now,
    returned_to: returnedTo,
    return_condition: returnCondition,
    notes: combinedNotes,
    updated_at: now
  });

  await writeAuditTrail({
    userId,
    action: 'IN_HOUSE_RETURNED',
    entityId: borrowingId,
    oldValue: 'BORROWED',
    newValue: `${record.display_id}: ${record.item_name} returned by ${record.borrower_name} to ${returnedTo} (${returnCondition}).`
  });

  return updated;
}
