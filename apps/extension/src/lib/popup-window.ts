// chrome.windows.create's width/height set the OUTER window bounds, not the
// page's content viewport — on most platforms the window chrome (title bar,
// borders) eats into that, so the requested size renders smaller than asked
// and the shell's bottom nav/content gets clipped. We create the window,
// measure the actual tab viewport we got, and grow the window to compensate.
export async function openSizedPopupWindow(
  url: string,
  contentWidth: number,
  contentHeight: number,
): Promise<chrome.windows.Window> {
  const win = await chrome.windows.create({ url, type: "popup", width: contentWidth, height: contentHeight });
  if (win.id == null) return win;

  const [tab] = await chrome.tabs.query({ windowId: win.id });
  const widthDelta = tab?.width != null ? contentWidth - tab.width : 0;
  const heightDelta = tab?.height != null ? contentHeight - tab.height : 0;

  if (widthDelta > 0 || heightDelta > 0) {
    await chrome.windows.update(win.id, {
      width: contentWidth + Math.max(widthDelta, 0),
      height: contentHeight + Math.max(heightDelta, 0),
    });
  }

  return win;
}
