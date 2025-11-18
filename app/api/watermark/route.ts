// app/api/watermark/route.ts
import { NextResponse } from 'next/server';
import sharp from 'sharp';

export const runtime = 'nodejs'; // Ensure it runs in Node environment

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const watermarkText = (formData.get('text') as string) || '© My Watermark';

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Create text-based watermark as SVG (so you can render any text dynamically)
    const svgWatermark = `
      <svg width="500" height="100">
        <style>
          .title { fill: white; font-size: 48px; font-weight: bold; opacity: 0.6; }
        </style>
        <text x="0" y="50" class="title">${watermarkText}</text>
      </svg>
    `;

    const watermarkedBuffer = await sharp(buffer)
      .composite([
        {
          input: Buffer.from(svgWatermark),
          gravity: 'southeast', // bottom-right corner
        },
      ])
      .png()
      .toBuffer();

    return new NextResponse(watermarkedBuffer, {
      headers: {
        'Content-Type': 'image/png',
      },
    });
  } catch (error) {
    console.error('Error adding watermark:', error);
    return NextResponse.json({ error: 'Failed to process image' }, { status: 500 });
  }
}
