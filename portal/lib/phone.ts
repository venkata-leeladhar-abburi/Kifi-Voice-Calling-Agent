// Phones are stored as +91XXXXXXXXXX. Shown as "+91 98765 43210"; masked on lists as "98765 ••210".

export function tenDigits(phone: string): string | null {
  const d = phone.replace(/\D/g, "");
  const ten = d.length === 12 && d.startsWith("91") ? d.slice(2) : d.length === 11 && d.startsWith("0") ? d.slice(1) : d;
  return ten.length === 10 ? ten : null;
}

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const t = tenDigits(phone);
  return t ? `+91 ${t.slice(0, 5)} ${t.slice(5)}` : phone;
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const t = tenDigits(phone);
  return t ? `${t.slice(0, 5)} ••${t.slice(7)}` : "••••••";
}

export function telHref(phone: string): string {
  const t = tenDigits(phone);
  return t ? `tel:+91${t}` : `tel:${phone}`;
}
