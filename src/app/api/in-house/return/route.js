import { NextResponse } from 'next/server';
import { markBorrowingReturned } from '@/services/inHouseService';
import { getCredentials } from '@/lib/google-sheets';

export async function POST(request) {
  try {
    const creds = getCredentials();
    if (!creds) return NextResponse.json({ success: false, notConfigured: true }, { status: 400 });

    const body = await request.json();
    const { borrowingId, returnData } = body;
    const userId = request.headers.get('x-user-id') || 'SYSTEM';

    if (!borrowingId) {
      return NextResponse.json({ success: false, error: 'borrowingId is required.' }, { status: 400 });
    }

    const borrowing = await markBorrowingReturned(borrowingId, returnData || {}, userId);
    return NextResponse.json({ success: true, borrowing });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
