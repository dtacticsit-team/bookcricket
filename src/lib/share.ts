export type ShareOutcome = "sent" | "cancelled" | "failed";

export function canShareNatively(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

/**
 * Opens the phone's share sheet.
 *
 * The link travels inside the text rather than in the separate `url` field,
 * because several apps keep only one of the two and drop the other.
 */
export async function shareNatively(title: string, text: string, files?: File[]): Promise<ShareOutcome> {
  try {
    if (files?.length && navigator.canShare?.({ files })) {
      await navigator.share({ title, text, files });
    } else {
      await navigator.share({ title, text });
    }
    return "sent";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
  }
}

export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function copyText(text: string, within: HTMLElement = document.body): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, insecure origins and some in-app browsers land here.
  }
  // An open <dialog> makes everything outside it inert, so the helper field
  // has to live inside whatever element asked for the copy.
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
  within.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  return copied;
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 20_000);
}
