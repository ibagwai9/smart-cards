import React from 'react';
import QRCode from 'qrcode';

interface IDCardData {
  studentName: string;
  studentId: string;
  class: string;
  gender?: string;
  photo: string;
  schoolName: string;
  schoolLogo: string;
  schoolAddress?: string;
  schoolId?: string;
  branchId?: string;
}

interface TemplateConfig {
  id: string;
  name: string;
  style: 'modern' | 'classic' | 'minimal' | 'corporate';
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  backgroundColor: string;
  borderRadius: number;
  layout: 'vertical' | 'horizontal';
  orientation: 'portrait' | 'landscape';
  photoShape: 'rectangle' | 'circle';
  cardTitle: string;
  emergencyContact?: string;
  validUntil?: string;
}

export interface PrintLayout {
  preset: 'id-card-2up' | 'a4-5up' | 'a4-manual';
}

// CR80: 243pt × 153pt (85.6mm × 54mm)
const CR80_W = 243;
const CR80_H = 153;
const A4_W = 595;
const A4_H = 842;

const chunk = <T,>(arr: T[], n: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '');
  if (h.length !== 6) return { r: 0, g: 0, b: 0 };
  return { r: parseInt(h.substr(0,2),16), g: parseInt(h.substr(2,2),16), b: parseInt(h.substr(4,2),16) };
};

const lightBg = (primary: string, bg: string) => {
  if (bg !== '#ffffff') return bg;
  const { r, g, b } = hexToRgb(primary);
  return `rgb(${Math.round(r*0.1+255*0.9)},${Math.round(g*0.1+255*0.9)},${Math.round(b*0.1+255*0.9)})`;
};

const headerTextColor = (primary: string) => {
  const { r, g, b } = hexToRgb(primary);
  return ((r*299)+(g*587)+(b*114))/1000 > 155 ? '#1a1a1a' : '#ffffff';
};

const makeQR = (studentId: string, textColor: string) =>
  QRCode.toDataURL(JSON.stringify({ t: 'st', admNo: studentId }), {
    width: 120, margin: 1, color: { dark: textColor, light: '#FFFFFF' }
  });

// ─── Card components factories ──────────────────────────────────────────────

const createCards = (pdf: any) => {
  const { View, Text, Image } = pdf;
  
  const CardFront = ({ d, tc, w, h }: { d: IDCardData; tc: TemplateConfig; w: number; h: number }) => {
    const hdrH  = h * 0.15;
    const ftrH  = h * 0.10;
    const bodyH = h - hdrH - ftrH;
    const photoW = w * 0.25;
    const photoH = photoW * (4 / 3);
    const htc   = headerTextColor(tc.primaryColor);
    const bg    = lightBg(tc.primaryColor, tc.backgroundColor);

    return (
      <View style={{ width: w, height: h, backgroundColor: bg, borderWidth: 1, borderColor: tc.primaryColor, borderStyle: 'solid', flexDirection: 'column' }}>
        <View style={{ width: w, height: hdrH, backgroundColor: tc.primaryColor, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: htc, fontSize: 5, fontWeight: 'bold', textAlign: 'center' }}>
            {(d.schoolName || 'School').substring(0, 25)}
          </Text>
        </View>

        <View style={{ width: w, height: bodyH, flexDirection: 'column', alignItems: 'center', padding: 3 }}>
          {d.photo
            ? <Image src={d.photo} style={{ width: photoW, height: photoH, borderWidth: 0.5, borderColor: tc.primaryColor, borderStyle: 'solid', marginBottom: 2 } as any} />
            : <View style={{ width: photoW, height: photoH, borderWidth: 0.5, borderColor: tc.primaryColor, borderStyle: 'solid', backgroundColor: '#f5f5f5', marginBottom: 2 }} />
          }
          <View style={{ flex: 1, flexDirection: 'column', alignItems: 'center' }}>
            <View style={{ marginBottom: 1 }}>
              <Text style={{ fontSize: 4, color: tc.primaryColor, fontWeight: 'bold' }}>Student Name</Text>
              <Text style={{ fontSize: 5, fontWeight: 'bold', color: tc.textColor, textAlign: 'center' }}>{(d.studentName || 'Student').substring(0, 20)}</Text>
            </View>
            <View style={{ marginBottom: 1 }}>
              <Text style={{ fontSize: 4, color: tc.primaryColor, fontWeight: 'bold' }}>Admission No</Text>
              <Text style={{ fontSize: 5, fontWeight: 'bold', color: tc.textColor, textAlign: 'center' }}>{d.studentId || 'ADM001'}</Text>
            </View>
            <View>
              <Text style={{ fontSize: 4, color: tc.primaryColor, fontWeight: 'bold' }}>Class</Text>
              <Text style={{ fontSize: 5, fontWeight: 'bold', color: tc.textColor, textAlign: 'center' }}>{d.class || 'Class'}</Text>
            </View>
          </View>
        </View>

        <View style={{ width: w, height: ftrH, borderTopWidth: 0.5, borderTopColor: tc.primaryColor, borderTopStyle: 'solid', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 4, color: tc.primaryColor }}>{new Date().getFullYear()} Academic Session</Text>
        </View>
      </View>
    );
  };

  const CardBack = ({ d, tc, qrUrl, w, h }: { d: IDCardData; tc: TemplateConfig; qrUrl: string; w: number; h: number }) => {
    const hdrH  = h * 0.16;
    const ftrH  = h * 0.08;
    const bodyH = h - hdrH - ftrH;
    const qrSize = Math.min(w * 0.25, bodyH * 0.8);
    const htc   = headerTextColor(tc.primaryColor);
    const bg    = lightBg(tc.primaryColor, tc.backgroundColor);

    return (
      <View style={{ width: w, height: h, backgroundColor: bg, borderWidth: 1, borderColor: tc.primaryColor, borderStyle: 'solid', flexDirection: 'column' }}>
        <View style={{ width: w, height: hdrH, backgroundColor: tc.primaryColor, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: htc, fontSize: 6, fontWeight: 'bold' }}>{tc.cardTitle || 'ID CARD'}</Text>
        </View>
        <View style={{ width: w, height: bodyH, flexDirection: 'row', paddingHorizontal: 3, paddingVertical: 2 }}>
          <View style={{ flex: 2, flexDirection: 'column' }}>
            <View style={{ marginBottom: 2 }}>
              <Text style={{ fontSize: 4, color: tc.primaryColor, fontWeight: 'bold' }}>EMERGENCY</Text>
              <Text style={{ fontSize: 4, color: tc.textColor }}>Contact Office</Text>
            </View>
            <View>
              <Text style={{ fontSize: 4, color: tc.primaryColor, fontWeight: 'bold' }}>VALID UNTIL</Text>
              <Text style={{ fontSize: 4, color: tc.textColor }}>{new Date().getFullYear() + 1}</Text>
            </View>
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            {qrUrl && <Image src={qrUrl} style={{ width: qrSize, height: qrSize, borderWidth: 0.5, borderColor: tc.primaryColor, borderStyle: 'solid' }} />}
          </View>
        </View>
        <View style={{ width: w, height: ftrH, borderTopWidth: 0.5, borderTopColor: tc.primaryColor, borderTopStyle: 'solid', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 3, color: tc.primaryColor }}>Return to office if found</Text>
        </View>
      </View>
    );
  };

  return { CardFront, CardBack };
};

// ─── Main export ──────────────────────────────────────────────────────────────

export const generateBulkPDF = async (
  cardsData: IDCardData[],
  templateConfig: TemplateConfig,
  printLayout: PrintLayout = { preset: 'a4-5up' },
  onProgress?: (pct: number) => void
): Promise<Blob> => {
  const qrUrls = await Promise.all(cardsData.map(d => makeQR(d.studentId, templateConfig.textColor)));
  onProgress?.(15);

  const tc = templateConfig;

  // ── id-card-2up: CR80 page per student ────────────────────────────────────
  if (printLayout.preset === 'id-card-2up') {
    const pdf = await import('@react-pdf/renderer');
    const { Document, Page, StyleSheet } = pdf;
    const { CardFront, CardBack } = createCards(pdf);
    
    const s = StyleSheet.create({
      page: { padding: 0 },
    });
    
    const PDFDoc = () => (
      <Document>
        {cardsData.map((d, i) => (
          <React.Fragment key={i}>
            <Page size={{ width: CR80_W, height: CR80_H }} style={s.page} wrap={false}>
              <CardFront d={d} tc={tc} w={CR80_W} h={CR80_H} />
            </Page>
            <Page size={{ width: CR80_W, height: CR80_H }} style={s.page} wrap={false}>
              <CardBack d={d} tc={tc} qrUrl={qrUrls[i]} w={CR80_W} h={CR80_H} />
            </Page>
          </React.Fragment>
        ))}
      </Document>
    );

    onProgress?.(50);
    const blob = await pdf.pdf(<PDFDoc />).toBlob();
    onProgress?.(100);
    return blob;

  // ── a4-5up: jsPDF — 5 fronts top, 5 backs bottom rotated 90° CW ──────────
  } else if (printLayout.preset === 'a4-5up') {
    const { default: jsPDF } = await import('jspdf');

    // CR80: 85.6 × 54 mm. Portrait slot: 54w×85.6h. Landscape slot: 85.6w×54h.
    const isLandscape = tc.orientation === 'landscape';
    const CARD_W = isLandscape ? 85.6 : 54;
    const CARD_H = isLandscape ? 54   : 85.6;
    const COLS   = isLandscape ? 3    : 5;   // 3 landscape cards fit across A4 landscape
    const ROWS   = isLandscape ? 2    : 2;   // 2 rows per A4 page
    const CUT    = 5;
    const PAD    = (297 - COLS * CARD_W - (COLS - 1) * CUT) / 2;
    const VPAD   = (210 - 2 * CARD_H - CUT) / 2;
    const cw = CARD_W, ch = CARD_H;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // ── watermark decorations ──
    const drawDecorations = (x: number, y: number, w: number, h: number) => {
      const p = tc.primaryColor, s = tc.secondaryColor;
      const wm = (hex: string, ratio = 0.08) => {
        const h2 = hex.replace('#', '');
        const r = parseInt(h2.slice(0,2),16), g = parseInt(h2.slice(2,4),16), b = parseInt(h2.slice(4,6),16);
        return [Math.round(r*ratio+255*(1-ratio)), Math.round(g*ratio+255*(1-ratio)), Math.round(b*ratio+255*(1-ratio))] as [number,number,number];
      };
      const clampedCircle = (rx2: number, ry2: number, r: number, col: string) => {
        const cx2 = x + Math.min(Math.max(w * rx2, r), w - r);
        const cy2 = y + Math.min(Math.max(h * ry2, r), h - r);
        const [cr,cg,cb] = wm(col);
        doc.setFillColor(cr,cg,cb); doc.setDrawColor(cr,cg,cb);
        (doc as any).circle(cx2, cy2, r, 'F');
      };

      if (tc.style === 'modern') {
        clampedCircle(0.88, 0.22, 5.5, p);
        clampedCircle(0.14, 0.65, 4.0, s);
        clampedCircle(0.70, 0.40, 3.0, p);
        clampedCircle(0.10, 0.80, 4.5, s);
        clampedCircle(0.40, 0.12, 2.5, p);
        clampedCircle(0.80, 0.80, 3.5, s);
      }
    };

    const bgColor = lightBg(tc.primaryColor, tc.backgroundColor);

    const hdrTextColorVal = (() => {
      const h2 = tc.primaryColor.replace('#', '');
      const r = parseInt(h2.slice(0,2),16), g = parseInt(h2.slice(2,4),16), b = parseInt(h2.slice(4,6),16);
      return ((r*299)+(g*587)+(b*114))/1000 > 155 ? '#1a1a1a' : '#ffffff';
    })();

    const circleClip = (imgData: string, ix: number, iy: number, iSize: number) => {
      const MM2PT = 72 / 25.4;
      const cx2 = (ix + iSize/2)*MM2PT, cy2 = (doc.internal.pageSize.getHeight()-(iy+iSize/2))*MM2PT;
      const r = (iSize/2)*MM2PT, k = r*0.5523;
      (doc as any).internal.write('q');
      (doc as any).internal.write(
        `${cx2} ${cy2+r} m ${cx2+k} ${cy2+r} ${cx2+r} ${cy2+k} ${cx2+r} ${cy2} c `+
        `${cx2+r} ${cy2-k} ${cx2+k} ${cy2-r} ${cx2} ${cy2-r} c `+
        `${cx2-k} ${cy2-r} ${cx2-r} ${cy2-k} ${cx2-r} ${cy2} c `+
        `${cx2-r} ${cy2+k} ${cx2-k} ${cy2+r} ${cx2} ${cy2+r} c W n`
      );
      doc.addImage(imgData, 'PNG', ix, iy, iSize, iSize);
      (doc as any).internal.write('Q');
    };

    const drawFrontCard = (d: IDCardData, x: number, y: number, w: number, h: number) => {
      const isLS = tc.orientation === 'landscape';
      const hdrH = isLS ? h * 0.18 : h * 0.15;
      const ftrH = h * 0.10;
      doc.setFillColor(bgColor); doc.rect(x, y, w, h, 'F');
      doc.setDrawColor(tc.primaryColor); doc.setLineWidth(0.3); doc.rect(x, y, w, h);
      drawDecorations(x, y, w, h);
      doc.setFillColor(tc.primaryColor); doc.rect(x, y, w, hdrH, 'F');
      const logoSize = hdrH * 0.75;
      const logoX = x + 2, logoY = y + (hdrH - logoSize) / 2;
      if (d.schoolLogo) {
        try { circleClip(d.schoolLogo, logoX, logoY, logoSize); } catch (_) {}
      }
      doc.setFontSize(6); doc.setTextColor(hdrTextColorVal);
      doc.text((d.schoolName||'School').substring(0,22), x + logoSize + 4, y + hdrH*0.65, { align: 'left' });

      if (isLS) {
        const bodyY = y + hdrH, bodyH2 = h - hdrH - ftrH;
        const photoW = w * 0.30, photoH = Math.min(photoW * (4/3), bodyH2 - 4);
        const photoX = x + 3, photoY = bodyY + (bodyH2 - photoH) / 2;
        if (d.photo) {
          try { doc.addImage(d.photo, 'JPEG', photoX, photoY, photoW, photoH); } catch (_) {}
        }
        const infoX = x + photoW + 6;
        let ty = bodyY + 4;
        doc.setFontSize(4.5); doc.setTextColor(tc.primaryColor); doc.text('Student Name', infoX, ty); ty += 2.5;
        doc.setFontSize(6); doc.setTextColor(tc.textColor); doc.text((d.studentName||'').substring(0,18), infoX, ty); ty += 3.5;
        doc.setFontSize(4.5); doc.setTextColor(tc.primaryColor); doc.text('Admission No', infoX, ty); ty += 2.5;
        doc.setFontSize(6); doc.setTextColor(tc.textColor); doc.text((d.studentId||'').substring(0,18), infoX, ty); ty += 3.5;
      } else {
        const photoW = w * 0.45, photoH = photoW * (4/3);
        const photoX = x + (w-photoW)/2, photoY = y + hdrH + 2;
        if (d.photo) {
          try { doc.addImage(d.photo, 'JPEG', photoX, photoY, photoW, photoH); } catch (_) {}
        }
        let ty = photoY + photoH + 3;
        doc.setFontSize(5); doc.setTextColor(tc.primaryColor); doc.text('Student Name', x+w/2, ty, { align: 'center' }); ty += 2.5;
        doc.setFontSize(6.5); doc.setTextColor(tc.textColor); doc.text((d.studentName||'').substring(0,20), x+w/2, ty, { align: 'center' }); ty += 3.5;
      }
      const fy = y+h-ftrH; doc.setDrawColor(tc.primaryColor); doc.setLineWidth(0.2); doc.line(x, fy, x+w, fy);
      doc.setFontSize(5); doc.setTextColor(tc.primaryColor); doc.text(`${new Date().getFullYear()} Session`, x+w/2, fy+ftrH*0.6, { align: 'center' });
    };

    const drawBackCard = (d: IDCardData, qrUrl: string, x: number, y: number, w: number, h: number) => {
      const hdrH = h*0.16, ftrH = h*0.09, bodyH = h-hdrH-ftrH;
      doc.setFillColor(bgColor); doc.rect(x, y, w, h, 'F');
      doc.setDrawColor(tc.primaryColor); doc.setLineWidth(0.3); doc.rect(x, y, w, h);
      doc.setFillColor(tc.primaryColor); doc.rect(x, y, w, hdrH, 'F');
      doc.setFontSize(7); doc.setTextColor(hdrTextColorVal); doc.text(tc.cardTitle||'ID CARD', x+w/2, y+hdrH*0.65, { align: 'center' });
      const leftW = w * 0.58, qrSize = Math.min(w * 0.34, bodyH * 0.80);
      const lx = x + 3, qrX = x + leftW + 2;
      let ty = y + hdrH + 3.5;
      doc.setFontSize(5); doc.setTextColor(tc.primaryColor); doc.text('EMERGENCY', lx, ty); ty += 3;
      doc.setFontSize(4.5); doc.setTextColor(tc.textColor); doc.text(tc.emergencyContact || 'Office', lx, ty); ty += 4;
      if (qrUrl) { try { doc.addImage(qrUrl, 'PNG', qrX, y + hdrH + (bodyH - qrSize) / 2, qrSize, qrSize); } catch (_) {} }
      const fy = y + h - ftrH; doc.setFontSize(4); doc.setTextColor(tc.primaryColor); doc.text('Return if found', x + w / 2, fy + ftrH * 0.6, { align: 'center' });
    };

    const groups = chunk(cardsData, 5);
    for (let pi = 0; pi < groups.length; pi++) {
      if (pi > 0) doc.addPage('a4', 'landscape');
      const group = groups[pi];
      for (let ci = 0; ci < group.length; ci++) {
        const d = group[ci];
        const sx = 10 + ci * 55;
        drawFrontCard(d, sx, 10, 50, 80);
        drawBackCard(d, qrUrls[pi * 5 + ci], sx, 100, 50, 80);
      }
    }
    onProgress?.(100);
    return new Blob([doc.output('arraybuffer')], { type: 'application/pdf' });

  // ── a4-manual ────────────────────────────────────────────────────────────
  } else {
    const pdf = await import('@react-pdf/renderer');
    const { Document, Page, View, StyleSheet } = pdf;
    const { CardFront, CardBack } = createCards(pdf);
    
    const PAD  = 54;
    const COLS = 2;
    const cellW = (A4_W - PAD * 2 - 16) / COLS;
    const cellH = A4_H - PAD * 2;
    const scale = Math.min(cellW / CR80_W, cellH / CR80_H);
    const cw = CR80_W * scale;
    const ch = CR80_H * scale;

    const s = StyleSheet.create({
      page: { padding: PAD, flexDirection: 'row', alignItems: 'center' },
      cell: { width: cellW, height: cellH, alignItems: 'center', justifyContent: 'center' },
    });

    const PDFDoc = () => (
      <Document>
        {chunk(cardsData.map((d, i) => ({ d, i })), COLS).map((group, pi) => (
          <React.Fragment key={pi}>
            <Page size={{ width: A4_W, height: A4_H }} style={s.page} wrap={false}>
              {group.map(({ d, i }, ci) => (
                <View key={i} style={[s.cell, { marginLeft: ci > 0 ? 16 : 0 }]}>
                  <CardFront d={d} tc={tc} w={cw} h={ch} />
                </View>
              ))}
            </Page>
            <Page size={{ width: A4_W, height: A4_H }} style={s.page} wrap={false}>
              {group.map(({ d, i }, ci) => (
                <View key={i} style={[s.cell, { marginLeft: ci > 0 ? 16 : 0 }]}>
                  <CardBack d={d} tc={tc} qrUrl={qrUrls[i]} w={cw} h={ch} />
                </View>
              ))}
            </Page>
          </React.Fragment>
        ))}
      </Document>
    );

    onProgress?.(50);
    const blob = await pdf.pdf(<PDFDoc />).toBlob();
    onProgress?.(100);
    return blob;
  }
};

export default () => null;
