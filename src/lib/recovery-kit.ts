import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface RecoveryKitInput {
  accountEmail: string;
  createdAt: string;
  recoveryCode: string;
}

export async function generateRecoveryKitPdf(input: RecoveryKitInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  const { width, height } = page.getSize();
  const margin = 56;
  let y = height - margin;

  const draw = (text: string, opts?: { size?: number; font?: any; color?: any; lineHeight?: number }) => {
    const size = opts?.size ?? 11;
    const f = opts?.font ?? font;
    const color = opts?.color ?? rgb(0.11, 0.1, 0.09);
    const lineHeight = opts?.lineHeight ?? size * 1.5;
    page.drawText(text, { x: margin, y, size, font: f, color });
    y -= lineHeight;
  };

  draw("Plasmer Recovery Kit", { size: 24, font: bold, color: rgb(0.49, 0.13, 0.81) });
  y -= 4;
  draw("Keep this document in a safe place. It helps you recover your account.", { size: 11, color: rgb(0.34, 0.33, 0.31) });
  y -= 10;
  draw(`Account: ${input.accountEmail}`, { size: 11, font: bold });
  draw(`Created: ${input.createdAt}`, { size: 10, color: rgb(0.34, 0.33, 0.31) });
  y -= 10;
  draw("Recovery code", { size: 12, font: bold });
  y -= 2;
  draw(input.recoveryCode, { size: 11, font: mono, lineHeight: 18 });
  y -= 10;
  draw("What this is for", { size: 12, font: bold });
  draw("- Use this code during account recovery if you lose your password or passkey.", { size: 10, lineHeight: 15 });
  draw("- Anyone with this code may be able to recover your account. Store it offline.", { size: 10, lineHeight: 15 });
  draw("- Plasmer support cannot read your encrypted data.", { size: 10, lineHeight: 15 });
  y -= 8;
  draw("Security notes", { size: 12, font: bold });
  draw("- Print on paper and store securely, or save in a trusted password manager.", { size: 10, lineHeight: 15 });
  draw("- If you think this code was exposed, generate a new recovery kit from Account Settings.", { size: 10, lineHeight: 15 });

  page.drawRectangle({ x: margin, y: 52, width: width - margin * 2, height: 1, color: rgb(0.84, 0.83, 0.82) });
  page.drawText("Plasmer", { x: margin, y: 38, size: 9, font, color: rgb(0.34, 0.33, 0.31) });

  return await pdf.save();
}
