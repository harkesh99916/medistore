import QRCode from "qrcode";

export async function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 600,
    margin: 2,
    errorCorrectionLevel: "M",
  });
}
