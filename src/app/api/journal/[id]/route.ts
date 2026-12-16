import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import JournalEntry from '@/models/JournalEntry';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const entry = await JournalEntry.findById(id);
    if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ entry });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const entry = await JournalEntry.findById(id);
    if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (entry.source !== 'manual') {
      return NextResponse.json({ error: 'Only manual entries can be deleted' }, { status: 400 });
    }
    await entry.deleteOne();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
