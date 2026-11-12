/** "01712345995" -> "01*****995", like the order page (TRACK-ORDER.md section 6). */
export function maskPhone(phone: string): string {
  return phone.length === 11 ? `${phone.slice(0, 2)}*****${phone.slice(-3)}` : phone;
}
