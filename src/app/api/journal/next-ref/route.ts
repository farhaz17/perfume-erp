import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import JournalEntry from '@/models/JournalEntry';

export async function GET() {
  try {
    await connectDB();
    const last = await JournalEntry.findOne().sort({ createdAt: -1 });
    if (!last) return NextResponse.json({ reference: 'JE-000001' });
    const num = parseInt(last.reference.replace('JE-', '')) + 1;
    return NextResponse.json({ reference: `JE-${String(num).padStart(6, '0')}` });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
