// app/api/phrases/[phraseId]/practice/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensureDbUser } from '@/lib/ensureUser';
import { auth } from '@clerk/nextjs/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ phraseId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { correct = true } = body;
    const { phraseId } = await params;

    const user = await ensureDbUser(userId);

    // Upsert progress - utworz lub zaktualizuj
    const progress = await prisma.userPhraseProgress.upsert({
      where: {
        userId_phraseId: {
          userId: user.id,
          phraseId: phraseId
        }
      },
      update: {
        practiced: true,
        correct: correct,
        lastPracticedAt: new Date(),
        practiceCount: {
          increment: 1
        }
      },
      create: {
        userId: user.id,
        phraseId: phraseId,
        practiced: true,
        correct: correct,
        lastPracticedAt: new Date(),
        practiceCount: 1
      }
    });

    return NextResponse.json({
      success: true,
      progress: progress
    });

  } catch (error) {
    console.error('Error updating phrase progress:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}