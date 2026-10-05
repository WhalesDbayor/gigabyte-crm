import { NextResponse } from 'next/server';
import { getMonthlyReportsData } from '@/services/crmService';
import { getCredentials } from '@/lib/google-sheets';

export async function GET() {
  try {
    const creds = getCredentials();
    if (!creds) {
      return NextResponse.json({
        success: false,
        notConfigured: true,
        error: 'Google Sheets integration is not configured.'
      });
    }

    const data = await getMonthlyReportsData();

    return NextResponse.json({
      success: true,
      monthlyBreakdown: data.monthlyBreakdown,
      totals: data.totals
    });
  } catch (error) {
    console.error('Reports API Error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Failed to fetch reports data.'
    }, { status: 500 });
  }
}
