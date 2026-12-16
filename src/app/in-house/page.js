'use client';

import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import {
  PackageCheck,
  Plus,
  Search,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  ShieldCheck,
  X,
  RotateCcw,
  Tag
} from 'lucide-react';
import { filterByPeriod, formatEntryDate, matchesDateFilter, toLocalDateKey } from '@/lib/dateUtils';

const CUSTODIAN_ROLES = [
  'CRO',
  'Account & Inventory Officer',
  'Manager',
  'Director',
  'Other Staff'
];

const BORROWER_ROLES = ['Staff', 'Student', 'Apprentice', 'Intern', 'Other'];

const ITEM_CATEGORIES = [
  'Charger / Adapter',
  'Cable / Dongle',
  'Laptop',
  'Peripheral',
  'Audio / Mic',
  'Storage / Drive',
  'Tool / Kit',
  'Other Accessory'
];

const DEFAULT_CUSTODIAN_NAMES = {
  'CRO': 'Afolabi Damilola',
  'Account & Inventory Officer': 'Account & Inventory Officer',
  'Manager': 'Adebayo Ishaq',
  'Director': '',
  'Other Staff': ''
};

export default function InHousePage() {
  const { user } = useApp();
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('BORROWED'); // 'BORROWED' | 'OVERDUE' | 'RETURNED' | 'ALL'
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [customDate, setCustomDate] = useState('');
  const [custodianFilter, setCustodianFilter] = useState('ALL');
  const [borrowerRoleFilter, setBorrowerRoleFilter] = useState('ALL');
  const [bannerMsg, setBannerMsg] = useState(null);

  // New Borrowing Modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({
    item_name: '',
    item_category: 'Charger / Adapter',
    serial_or_asset_tag: '',
    quantity: '1',
    borrower_name: '',
    borrower_role: 'Staff',
    borrower_phone: '',
    custodian_role: 'CRO',
    custodian_name: DEFAULT_CUSTODIAN_NAMES['CRO'],
    borrowed_date: toLocalDateKey(new Date()),
    expected_return_date: '',
    purpose: '',
    notes: ''
  });
  const [savingNew, setSavingNew] = useState(false);

  // Return Modal
  const [returningItem, setReturningItem] = useState(null);
  const [returnForm, setReturnForm] = useState({
    returned_to: '',
    return_condition: 'Good / Intact',
    notes: ''
  });
  const [savingReturn, setSavingReturn] = useState(false);

  useEffect(() => {
    fetchBorrowings();
  }, []);

  const fetchBorrowings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/in-house');
      const data = await res.json();
      if (data.success) {
        setBorrowings(data.borrowings || []);
      }
    } catch (e) {
      console.error('Failed to fetch in-house borrowings:', e);
    } finally {
      setLoading(false);
    }
  };

  const todayStr = toLocalDateKey(new Date());

  const isOverdueRecord = (item) => {
    if (item.status !== 'BORROWED' || !item.expected_return_date) return false;
    const expKey = toLocalDateKey(item.expected_return_date);
    return Boolean(expKey) && expKey < todayStr;
  };

  const currentlyOut = borrowings.filter(b => b.status === 'BORROWED');
  const overdueItems = borrowings.filter(isOverdueRecord);
  const returnedItems = borrowings.filter(b => b.status === 'RETURNED');

  const openNewModal = () => {
    const defaultRole = user?.role_id === 'in_house_officer' ? 'Account & Inventory Officer' : 'CRO';
    setNewForm({
      item_name: '',
      item_category: 'Charger / Adapter',
      serial_or_asset_tag: '',
      quantity: '1',
      borrower_name: '',
      borrower_role: 'Staff',
      borrower_phone: '',
      custodian_role: defaultRole,
      custodian_name: DEFAULT_CUSTODIAN_NAMES[defaultRole] || '',
      borrowed_date: toLocalDateKey(new Date()),
      expected_return_date: '',
      purpose: '',
      notes: ''
    });
    setShowNewModal(true);
  };

  const handleCustodianRoleChange = (role) => {
    setNewForm(prev => ({
      ...prev,
      custodian_role: role,
      custodian_name: DEFAULT_CUSTODIAN_NAMES[role] !== undefined ? DEFAULT_CUSTODIAN_NAMES[role] : prev.custodian_name
    }));
  };

  const handleCreateBorrowing = async (e) => {
    e.preventDefault();
    if (!newForm.item_name.trim() || !newForm.borrower_name.trim()) {
      alert('Please specify the item name and borrower name.');
      return;
    }

    setSavingNew(true);
    setBannerMsg(null);
    try {
      const todayKey = toLocalDateKey(new Date());
      // Keep full timestamp when logged for today; preserve chosen YYYY-MM-DD when backdated
      const borrowedAtValue = newForm.borrowed_date && newForm.borrowed_date !== todayKey
        ? newForm.borrowed_date
        : new Date().toISOString();

      const res = await fetch('/api/in-house', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user?.user_id || 'SYSTEM'
        },
        body: JSON.stringify({
          item_name: newForm.item_name,
          item_category: newForm.item_category,
          serial_or_asset_tag: newForm.serial_or_asset_tag,
          quantity: newForm.quantity,
          borrower_name: newForm.borrower_name,
          borrower_role: newForm.borrower_role,
          borrower_phone: newForm.borrower_phone,
          custodian_role: newForm.custodian_role,
          custodian_name: newForm.custodian_name,
          borrowed_at: borrowedAtValue,
          expected_return_date: newForm.expected_return_date,
          purpose: newForm.purpose,
          notes: newForm.notes
        })
      });

      const data = await res.json();
      if (data.success) {
        setShowNewModal(false);
        setBannerMsg(`Logged ${data.borrowing.display_id}: ${data.borrowing.quantity}x ${data.borrowing.item_name} borrowed by ${data.borrowing.borrower_name}.`);
        await fetchBorrowings();
      } else {
        alert(data.error || 'Failed to log borrowing record.');
      }
    } catch (err) {
      alert('Network error saving borrowing record.');
    } finally {
      setSavingNew(false);
    }
  };

  const openReturnModal = (item) => {
    setReturningItem(item);
    const defaultReceiver = item.custodian_name
      ? `${item.custodian_role} (${item.custodian_name})`
      : item.custodian_role || 'Account & Inventory Officer';
    setReturnForm({
      returned_to: defaultReceiver,
      return_condition: 'Good / Intact',
      notes: ''
    });
  };

  const handleMarkReturned = async (e) => {
    e.preventDefault();
    if (!returningItem) return;
    setSavingReturn(true);
    setBannerMsg(null);

    try {
      const res = await fetch('/api/in-house/return', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user?.user_id || 'SYSTEM'
        },
        body: JSON.stringify({
          borrowingId: returningItem.borrowing_id,
          returnData: returnForm
        })
      });

      const data = await res.json();
      if (data.success) {
        setBannerMsg(`Marked ${returningItem.display_id} (${returningItem.item_name}) as returned.`);
        setReturningItem(null);
        await fetchBorrowings();
      } else {
        alert(data.error || 'Failed to mark item as returned.');
      }
    } catch (err) {
      alert('Network error marking item returned.');
    } finally {
      setSavingReturn(false);
    }
  };

  // Apply tab -> period -> date -> dropdowns -> search
  const tabFiltered = statusTab === 'BORROWED'
    ? currentlyOut
    : statusTab === 'OVERDUE'
      ? overdueItems
      : statusTab === 'RETURNED'
        ? returnedItems
        : borrowings;

  const periodFiltered = filterByPeriod(tabFiltered, periodFilter, (item) => item.borrowed_at || item.created_at);

  const filteredList = periodFiltered.filter(item => {
    const entryDateVal = item.borrowed_at || item.created_at;
    if (!matchesDateFilter(entryDateVal, customDate)) return false;
    if (custodianFilter !== 'ALL' && item.custodian_role !== custodianFilter) return false;
    if (borrowerRoleFilter !== 'ALL' && item.borrower_role !== borrowerRoleFilter) return false;

    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (item.display_id || '').toLowerCase().includes(q) ||
      (item.item_name || '').toLowerCase().includes(q) ||
      (item.item_category || '').toLowerCase().includes(q) ||
      (item.serial_or_asset_tag || '').toLowerCase().includes(q) ||
      (item.borrower_name || '').toLowerCase().includes(q) ||
      (item.borrower_role || '').toLowerCase().includes(q) ||
      (item.custodian_role || '').toLowerCase().includes(q) ||
      (item.custodian_name || '').toLowerCase().includes(q) ||
      (item.purpose || '').toLowerCase().includes(q)
    );
  });

  const hasActiveFilters = Boolean(search || customDate || periodFilter !== 'ALL' || custodianFilter !== 'ALL' || borrowerRoleFilter !== 'ALL');

  return (
    <div>
      {/* Header */}
      <div className="header-bar">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <PackageCheck style={{ color: 'var(--accent-color)' }} /> In-House Item Tracker
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Track accessories &amp; gadgets borrowed by staff, students, and apprentices for full accountability.
          </p>
        </div>
        <button onClick={openNewModal} className="btn btn-primary" style={{ gap: 8 }}>
          <Plus size={16} /> Log Borrowed Item
        </button>
      </div>

      {bannerMsg && (
        <div style={{
          backgroundColor: 'rgba(40, 167, 69, 0.1)',
          color: 'var(--color-success)',
          padding: 14,
          borderRadius: 12,
          marginBottom: 20,
          fontSize: 14,
          border: '1px solid rgba(40, 167, 69, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckCircle2 size={18} />
            <span>{bannerMsg}</span>
          </div>
          <button type="button" onClick={() => setBannerMsg(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary Status Cards */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        <div
          className="card"
          onClick={() => setStatusTab('BORROWED')}
          style={{
            textAlign: 'center',
            cursor: 'pointer',
            borderColor: statusTab === 'BORROWED' ? 'var(--accent-color)' : undefined
          }}
        >
          <Clock size={22} style={{ color: 'var(--accent-color)', marginBottom: 4 }} />
          <h2 style={{ fontSize: 24 }}>{currentlyOut.length}</h2>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>CURRENTLY OUT</span>
        </div>

        <div
          className="card"
          onClick={() => setStatusTab('OVERDUE')}
          style={{
            textAlign: 'center',
            cursor: 'pointer',
            borderColor: statusTab === 'OVERDUE' ? 'var(--color-danger)' : undefined
          }}
        >
          <AlertTriangle size={22} style={{ color: overdueItems.length > 0 ? 'var(--color-danger)' : 'var(--text-tertiary)', marginBottom: 4 }} />
          <h2 style={{ fontSize: 24, color: overdueItems.length > 0 ? 'var(--color-danger)' : 'inherit' }}>{overdueItems.length}</h2>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>OVERDUE RETURNS</span>
        </div>

        <div
          className="card"
          onClick={() => setStatusTab('RETURNED')}
          style={{
            textAlign: 'center',
            cursor: 'pointer',
            borderColor: statusTab === 'RETURNED' ? 'var(--color-success)' : undefined
          }}
        >
          <CheckCircle2 size={22} style={{ color: 'var(--color-success)', marginBottom: 4 }} />
          <h2 style={{ fontSize: 24 }}>{returnedItems.length}</h2>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>RETURNED</span>
        </div>
      </div>

      {/* Period Filter Pills + All toggle */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 12, alignItems: 'center' }}>
        {[
          { key: 'ALL', label: 'All Dates' },
          { key: 'TODAY', label: 'Today' },
          { key: 'WEEK', label: 'This Week' },
          { key: 'MONTH', label: 'This Month' },
          { key: 'LAST_MONTH', label: 'Last Month' },
          { key: 'YEAR', label: 'This Year' }
        ].map(p => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPeriodFilter(p.key)}
            className="btn btn-secondary"
            style={{
              height: 32,
              fontSize: 12,
              padding: '0 14px',
              borderRadius: 20,
              backgroundColor: periodFilter === p.key ? 'var(--accent-color)' : 'transparent',
              color: periodFilter === p.key ? '#fff' : 'var(--text-secondary)',
              borderColor: periodFilter === p.key ? 'var(--accent-color)' : 'var(--border-color)',
              fontWeight: periodFilter === p.key ? 700 : 500
            }}
          >
            {p.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setStatusTab(statusTab === 'ALL' ? 'BORROWED' : 'ALL')}
          className="btn btn-secondary"
          style={{
            height: 32,
            fontSize: 12,
            padding: '0 14px',
            borderRadius: 20,
            backgroundColor: statusTab === 'ALL' ? 'var(--text-primary)' : 'transparent',
            color: statusTab === 'ALL' ? '#fff' : 'var(--text-secondary)',
            borderColor: statusTab === 'ALL' ? 'var(--text-primary)' : 'var(--border-color)'
          }}
        >
          {statusTab === 'ALL' ? 'Showing All Statuses' : 'View All History'}
        </button>

        <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
          Showing <strong>{filteredList.length}</strong> record{filteredList.length === 1 ? '' : 's'}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCustomDate('');
                setPeriodFilter('ALL');
                setCustodianFilter('ALL');
                setBorrowerRoleFilter('ALL');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-color)',
                cursor: 'pointer',
                fontSize: 12,
                marginLeft: 8,
                textDecoration: 'underline'
              }}
            >
              Reset
            </button>
          )}
        </span>
      </div>

      {/* Search, Specific Date & Role Filters */}
      <div className="card" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search item, borrower, custodian, serial/tag, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 36, height: 40 }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              style={{ position: 'absolute', right: 10, top: 10, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <input
          type="date"
          className="form-control"
          value={customDate}
          onChange={(e) => setCustomDate(e.target.value)}
          style={{ width: 155, height: 40, fontSize: 13 }}
          title="Filter by date borrowed"
          aria-label="Filter borrowings by date"
        />

        <select
          className="form-control"
          value={custodianFilter}
          onChange={(e) => setCustodianFilter(e.target.value)}
          style={{ width: 185, height: 40, fontSize: 13 }}
          aria-label="Filter by custodian role"
        >
          <option value="ALL">Borrowed From: All</option>
          {CUSTODIAN_ROLES.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>

        <select
          className="form-control"
          value={borrowerRoleFilter}
          onChange={(e) => setBorrowerRoleFilter(e.target.value)}
          style={{ width: 155, height: 40, fontSize: 13 }}
          aria-label="Filter by borrower role"
        >
          <option value="ALL">Borrower: All</option>
          {BORROWER_ROLES.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      </div>

      {/* Borrowings List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>Loading in-house records…</div>
      ) : filteredList.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
          <PackageCheck size={34} style={{ marginBottom: 10, color: 'var(--text-tertiary)' }} />
          <p style={{ marginBottom: 14 }}>No borrowing records match your current filter.</p>
          <button onClick={openNewModal} className="btn btn-primary" style={{ gap: 6, height: 38, fontSize: 13 }}>
            <Plus size={15} /> Log Borrowed Item
          </button>
        </div>
      ) : (
        <div className="grid-1">
          {filteredList.map(item => {
            const overdue = isOverdueRecord(item);
            const isReturned = item.status === 'RETURNED';
            const borrowedDateVal = item.borrowed_at || item.created_at;

            return (
              <div
                key={item.borrowing_id}
                className="card"
                style={{
                  borderLeft: `4px solid ${overdue ? 'var(--color-danger)' : isReturned ? 'var(--color-success)' : 'var(--accent-color)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 14
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>{item.display_id}</span>
                    {isReturned ? (
                      <span className="badge badge-won">RETURNED</span>
                    ) : overdue ? (
                      <span className="badge badge-lost">OVERDUE</span>
                    ) : (
                      <span className="badge badge-contacted">BORROWED / OUT</span>
                    )}
                    <span className="badge badge-pending">{item.item_category || 'Accessory'}</span>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>
                    {item.quantity && Number(item.quantity) > 1 ? `${item.quantity}x ` : ''}{item.item_name}
                    {item.serial_or_asset_tag && (
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginLeft: 8 }}>
                        <Tag size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                        {item.serial_or_asset_tag}
                      </span>
                    )}
                  </h3>

                  <div style={{
                    backgroundColor: 'rgba(244, 246, 244, 0.85)',
                    padding: 12,
                    borderRadius: 10,
                    fontSize: 13,
                    marginTop: 8,
                    marginBottom: 10,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 8,
                    border: '1px solid rgba(29, 29, 31, 0.05)'
                  }}>
                    <div>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 11, fontWeight: 700, display: 'block' }}>BORROWED BY</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                        <User size={13} style={{ color: 'var(--accent-color-deep)' }} />
                        {item.borrower_name}
                      </span>{' '}
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>({item.borrower_role})</span>
                      {item.borrower_phone && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{item.borrower_phone}</div>
                      )}
                    </div>

                    <div>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 11, fontWeight: 700, display: 'block' }}>TAKEN FROM (CUSTODIAN)</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                        <ShieldCheck size={13} style={{ color: 'var(--accent-color-deep)' }} />
                        {item.custodian_role}
                      </span>
                      {item.custodian_name && (
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{item.custodian_name}</div>
                      )}
                    </div>
                  </div>

                  {(item.purpose || item.notes) && (
                    <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 8 }}>
                      {item.purpose && <div><strong>Purpose:</strong> {item.purpose}</div>}
                      {item.notes && <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{item.notes}</div>}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Calendar size={13} />
                      <span>Borrowed: <strong>{formatEntryDate(borrowedDateVal)}</strong></span>
                    </span>
                    {item.expected_return_date && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: overdue ? 'var(--color-danger)' : 'inherit', fontWeight: overdue ? 700 : 400 }}>
                        <Clock size={13} />
                        <span>Expected Return: <strong>{formatEntryDate(item.expected_return_date)}</strong></span>
                      </span>
                    )}
                    {isReturned && item.returned_at && (
                      <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                        Returned: {formatEntryDate(item.returned_at)}
                        {item.returned_to ? ` to ${item.returned_to}` : ''}
                        {item.return_condition ? ` (${item.return_condition})` : ''}
                      </span>
                    )}
                  </div>
                </div>

                {!isReturned && (
                  <div style={{ display: 'flex', alignItems: 'center', alignSelf: 'center' }}>
                    <button
                      type="button"
                      onClick={() => openReturnModal(item)}
                      className="btn btn-primary"
                      style={{ height: 38, fontSize: 12, gap: 6 }}
                    >
                      <RotateCcw size={14} /> Mark Returned
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* LOG BORROWED ITEM MODAL */}
      {showNewModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="card" style={{ maxWidth: 540, width: '100%', maxHeight: '92vh', overflowY: 'auto', margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Log Borrowed Item</h3>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Date Entered: {formatEntryDate(new Date())}
                </span>
              </div>
              <button type="button" onClick={() => setShowNewModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateBorrowing}>
              <div className="form-group">
                <label className="form-label">Item / Gadget / Accessory Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. HP 65W USB-C Charger, HDMI Cable, MacBook Pro"
                  value={newForm.item_name}
                  onChange={(e) => setNewForm({ ...newForm, item_name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={newForm.item_category}
                    onChange={(e) => setNewForm({ ...newForm, item_category: e.target.value })}
                  >
                    {ITEM_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={newForm.quantity}
                    onChange={(e) => setNewForm({ ...newForm, quantity: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Serial Number / Asset Tag (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. SN-44912 or GIH-TAG-08"
                  value={newForm.serial_or_asset_tag}
                  onChange={(e) => setNewForm({ ...newForm, serial_or_asset_tag: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Who Borrowed It? *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Full name of staff / student"
                    value={newForm.borrower_name}
                    onChange={(e) => setNewForm({ ...newForm, borrower_name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Borrower Role *</label>
                  <select
                    className="form-control"
                    value={newForm.borrower_role}
                    onChange={(e) => setNewForm({ ...newForm, borrower_role: e.target.value })}
                  >
                    {BORROWER_ROLES.map(role => <option key={role} value={role}>{role}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Borrower Phone (Optional)</label>
                <input
                  type="tel"
                  className="form-control"
                  placeholder="e.g. 08012345678"
                  value={newForm.borrower_phone}
                  onChange={(e) => setNewForm({ ...newForm, borrower_phone: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Borrowed From (Custodian Role) *</label>
                  <select
                    className="form-control"
                    value={newForm.custodian_role}
                    onChange={(e) => handleCustodianRoleChange(e.target.value)}
                    required
                  >
                    {CUSTODIAN_ROLES.map(role => <option key={role} value={role}>{role}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Custodian Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Name of officer / staff"
                    value={newForm.custodian_name}
                    onChange={(e) => setNewForm({ ...newForm, custodian_name: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Date Borrowed *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newForm.borrowed_date}
                    onChange={(e) => setNewForm({ ...newForm, borrowed_date: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Expected Return Date (Optional)</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newForm.expected_return_date}
                    onChange={(e) => setNewForm({ ...newForm, expected_return_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Purpose / Where It Is Being Used</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Training class lab setup, client laptop testing"
                  value={newForm.purpose}
                  onChange={(e) => setNewForm({ ...newForm, purpose: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Additional Notes (Optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  style={{ minHeight: 72 }}
                  placeholder="Condition at handoff, included cables, etc."
                  value={newForm.notes}
                  onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 12 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} disabled={savingNew}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingNew}>
                  {savingNew ? 'Saving…' : 'Record Borrowed Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MARK RETURNED MODAL */}
      {returningItem && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="card" style={{ maxWidth: 460, width: '100%', margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 800 }}>Confirm Item Return</h3>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {returningItem.display_id} • {returningItem.item_name}
                </span>
              </div>
              <button type="button" onClick={() => setReturningItem(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ backgroundColor: 'rgba(244, 246, 244, 0.9)', padding: 12, borderRadius: 10, fontSize: 13, marginBottom: 16 }}>
              <div><strong>Borrower:</strong> {returningItem.borrower_name} ({returningItem.borrower_role})</div>
              <div style={{ marginTop: 2 }}>
                <strong>Originally Taken From:</strong> {returningItem.custodian_role}
                {returningItem.custodian_name ? ` (${returningItem.custodian_name})` : ''}
              </div>
            </div>

            <form onSubmit={handleMarkReturned}>
              <div className="form-group">
                <label className="form-label">Returned To (Receiving Custodian) *</label>
                <input
                  type="text"
                  className="form-control"
                  value={returnForm.returned_to}
                  onChange={(e) => setReturnForm({ ...returnForm, returned_to: e.target.value })}
                  placeholder="e.g. Account & Inventory Officer, CRO (Afolabi Damilola)"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Condition Upon Return *</label>
                <select
                  className="form-control"
                  value={returnForm.return_condition}
                  onChange={(e) => setReturnForm({ ...returnForm, return_condition: e.target.value })}
                >
                  <option value="Good / Intact">Good / Intact</option>
                  <option value="Minor Wear">Minor Wear</option>
                  <option value="Damaged / Faulty">Damaged / Faulty</option>
                  <option value="Missing Accessory">Missing Part / Accessory</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Return Notes (Optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  style={{ minHeight: 70 }}
                  placeholder="Any remarks on condition or completeness..."
                  value={returnForm.notes}
                  onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setReturningItem(null)} style={{ flex: 1 }} disabled={savingReturn}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={savingReturn}>
                  {savingReturn ? 'Updating…' : 'Confirm Returned'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
