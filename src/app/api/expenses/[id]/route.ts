import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Expense from '@/models/Expense';
import JournalEntry from '@/models/JournalEntry';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const expense = await Expense.findByIdAndUpdate(id, body, { new: true, runValidators: true });
    if (!expense) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ expense });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const expense = await Expense.findById(id);
    if (!expense) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Also delete the linked journal entry
    if (expense.journalEntryRef) {
      await JournalEntry.deleteOne({ reference: expense.journalEntryRef });
    }
    await expense.deleteOne();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
