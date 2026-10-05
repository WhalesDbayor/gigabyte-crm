'use client';

import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import Link from 'next/link';
import {
  BarChart3,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  Target,
  XCircle,
  HelpCircle,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Filter
} from 'lucide-react';

export default function ReportsPage() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('ALL');

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/reports');
      const json = await res.json();
      if (json.success) {
        setData(json);
      } else {
        setError(json.error || 'Failed to load report data');
      }
    } catch (e) {
      setError('Connection failure loading reports.');
    } finally {
      setLoading(false);
    }
  };

  const monthlyBreakdown = data?.monthlyBreakdown || [];
  const totals = data?.totals || {};

  // Find active month data or calculate aggregate for ALL
  const currentMonthData = selectedMonth === 'ALL'
    ? {
        monthLabel: 'All-Time Aggregate',
        walkIns: totals.totalWalkIns || 0,
        totalLeads: totals.totalLeads || 0,
        unqualifiedLeads: totals.totalUnqualifiedLeads || 0,
        qualifiedLeads: totals.totalQualifiedLeads || 0,
        successfulFollowups: totals.totalSuccessfulFollowups || 0,
        pendingFollowups: totals.totalPendingFollowups || 0,
        wonOpps: totals.totalWonOpps || 0,
        lostOpps: totals.totalLostOpps || 0,
        activeOpps: totals.totalActiveOpps || 0,
        monthlyRevenue: totals.totalRevenue || 0
      }
    : monthlyBreakdown.find(m => m.monthKey === selectedMonth) || {
        monthLabel: selectedMonth,
        walkIns: 0,
        totalLeads: 0,
        unqualifiedLeads: 0,
        qualifiedLeads: 0,
        successfulFollowups: 0,
        pendingFollowups: 0,
        wonOpps: 0,
        lostOpps: 0,
        activeOpps: 0,
        monthlyRevenue: 0
      };

  return (
    <div>
      {/* Header */}
      <div className="header-bar" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BarChart3 style={{ color: 'var(--accent-color)' }} /> Executive Performance Report
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Detailed breakdown of walk-ins, follow-up progress, won/lost opportunities, and lead conversion by month.
          </p>
        </div>

        {/* Month Picker Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={18} style={{ color: 'var(--text-secondary)' }} />
          <select
            className="form-control"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ minWidth: 200, height: 40, fontWeight: 600 }}
          >
            <option value="ALL">All Recorded Months (Lifetime)</option>
            {monthlyBreakdown.map(m => (
              <option key={m.monthKey} value={m.monthKey}>
                {m.monthLabel}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
          <Clock size={32} style={{ animation: 'spin 1.5s linear infinite', marginBottom: 12, color: 'var(--accent-color)' }} />
          <p>Compiling monthly analytics from spreadsheet…</p>
        </div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: 30, borderColor: 'var(--color-danger)' }}>
          <AlertTriangle size={32} style={{ color: 'var(--color-danger)', marginBottom: 8 }} />
          <p style={{ color: 'var(--color-danger)', fontWeight: 600 }}>{error}</p>
        </div>
      ) : (
        <>
          {/* Active Period Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(131, 195, 38, 0.15) 0%, rgba(131, 195, 38, 0.05) 100%)',
            border: '1px solid rgba(131, 195, 38, 0.3)',
            borderRadius: 12,
            padding: '16px 20px',
            marginBottom: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8, color: 'var(--accent-color)' }}>
                Reporting Window
              </span>
              <h2 style={{ fontSize: 22, fontWeight: 800, margin: '2px 0 0' }}>
                {currentMonthData.monthLabel}
              </h2>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Closed Revenue</span>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-color)' }}>
                ₦{Number(currentMonthData.monthlyRevenue || 0).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Key Metric Cards Requested by User */}
          <div className="grid-3" style={{ marginBottom: 24, gap: 16 }}>
            {/* 1. Total Walk-ins */}
            <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>TOTAL WALK-INS</span>
                  <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>
                    {currentMonthData.walkIns}
                  </h2>
                </div>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: 'rgba(0, 122, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-info)'
                }}>
                  <Users size={22} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                Walk-in physical customer visits (out of {currentMonthData.totalLeads} total leads captured)
              </p>
            </div>

            {/* 2. Successful Follow-ups */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-success)' }}>SUCCESSFUL FOLLOW-UPS</span>
                  <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: 'var(--color-success)' }}>
                    {currentMonthData.successfulFollowups}
                  </h2>
                </div>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: 'rgba(52, 199, 89, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-success)'
                }}>
                  <CheckCircle2 size={22} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                Calls, WhatsApp check-ins, and client meetings marked Completed
              </p>
            </div>

            {/* 3. Pending Follow-ups */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-warning)' }}>PENDING FOLLOW-UPS</span>
                  <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: 'var(--color-warning)' }}>
                    {currentMonthData.pendingFollowups}
                  </h2>
                </div>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: 'rgba(255, 149, 0, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-warning)'
                }}>
                  <Clock size={22} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                Active follow-up tasks currently scheduled and awaiting salesperson contact
              </p>
            </div>

            {/* 4. Won Opportunities / Pipelines */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-color)' }}>WON OPPORTUNITIES</span>
                  <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: 'var(--accent-color)' }}>
                    {currentMonthData.wonOpps}
                  </h2>
                </div>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: 'rgba(131, 195, 38, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-color)'
                }}>
                  <Target size={22} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                Deals successfully converted and signed off in the pipeline
              </p>
            </div>

            {/* 5. Lost Opportunities / Pipelines */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-danger)' }}>LOST OPPORTUNITIES</span>
                  <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: 'var(--color-danger)' }}>
                    {currentMonthData.lostOpps}
                  </h2>
                </div>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: 'rgba(255, 59, 48, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-danger)'
                }}>
                  <XCircle size={22} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                Pipeline opportunities closed as lost due to price, competitor, or budget
              </p>
            </div>

            {/* 6. Unqualified Leads */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#8e8e93' }}>UNQUALIFIED LEADS</span>
                  <h2 style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: '#8e8e93' }}>
                    {currentMonthData.unqualifiedLeads}
                  </h2>
                </div>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: 'rgba(142, 142, 147, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#8e8e93'
                }}>
                  <HelpCircle size={22} />
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                New inquiries still unassessed or dropped prior to pipeline creation
              </p>
            </div>
          </div>

          {/* Monthly Comparison Table */}
          <div className="card" style={{ marginTop: 24, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Month-By-Month Comparative Breakdown</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Historic trends across leads, conversions, and follow-ups.</p>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Month</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Walk-ins</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Unqualified Leads</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Successful Follow-ups</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Pending Follow-ups</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Won Opps</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Lost Opps</th>
                    <th style={{ padding: '12px 16px', fontWeight: 700 }}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: 30, textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No records recorded yet in the spreadsheet.
                      </td>
                    </tr>
                  ) : (
                    monthlyBreakdown.map((row) => {
                      const isSelected = selectedMonth === row.monthKey;
                      return (
                        <tr
                          key={row.monthKey}
                          onClick={() => setSelectedMonth(row.monthKey)}
                          style={{
                            borderBottom: '1px solid var(--border-color)',
                            backgroundColor: isSelected ? 'var(--accent-color-light)' : 'transparent',
                            cursor: 'pointer',
                            transition: 'background-color 0.2s ease'
                          }}
                        >
                          <td style={{ padding: '12px 16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                            {isSelected && <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--accent-color)' }} />}
                            {row.monthLabel}
                          </td>
                          <td style={{ padding: '12px 16px' }}>{row.walkIns}</td>
                          <td style={{ padding: '12px 16px', color: '#8e8e93' }}>{row.unqualifiedLeads}</td>
                          <td style={{ padding: '12px 16px', color: 'var(--color-success)', fontWeight: 600 }}>{row.successfulFollowups}</td>
                          <td style={{ padding: '12px 16px', color: 'var(--color-warning)' }}>{row.pendingFollowups}</td>
                          <td style={{ padding: '12px 16px', color: 'var(--accent-color)', fontWeight: 700 }}>{row.wonOpps}</td>
                          <td style={{ padding: '12px 16px', color: 'var(--color-danger)' }}>{row.lostOpps}</td>
                          <td style={{ padding: '12px 16px', fontWeight: 700 }}>₦{Number(row.monthlyRevenue || 0).toLocaleString()}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
