import { QRCodeSVG } from "qrcode.react";

/// Renders a scannable QR code for a wallet address. Deliberately rendered
/// dark-on-white regardless of the app's dark theme -- inverted (light-on-
/// dark) QR codes are technically decodable but unreliable with many
/// real-world scanner apps, which assume standard polarity.
export function AddressQRCode({ value, size = 150 }: { value: string; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        margin: "0 auto 20px",
        background: "#fff",
        borderRadius: 14,
        padding: 12,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <QRCodeSVG
        value={value}
        size={size - 24}
        bgColor="#ffffff"
        fgColor="#0a0a0a"
        level="M"
        marginSize={0}
      />
    </div>
  );
}
