export interface WindowWithClock extends Window {
  clock?: number; // intervalID updating EvernostianNow once a minute; can be cleared and deleted by calling stopTime and recreated by calling startTime from time.ts
}

export const TIME_DELIBERATELY_SET_KEY = 'evernost:shared:timeDeliberatelySet';

export const FAVICON_LINK_IDS = {
  appleTouchIcon: 'apple-touch-icon',
  faviconMain: 'favicon',
  faviconMedium: 'icon-medium',
  faviconSmall: 'icon-small',
  webmanifest: 'webmanifest',
}